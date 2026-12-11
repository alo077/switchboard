import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { SwitchboardDatabase } from '../src/main/db/database'
import { seedDefaultProviderCatalog } from '../src/main/providers/catalog'
import { parseQuotaError, QuotaLedger } from '../src/main/quota/quotaLedger'

describe('QuotaLedger & parseQuotaError (Phase 1)', () => {
  let db: SwitchboardDatabase
  let ledger: QuotaLedger

  beforeEach(() => {
    db = new SwitchboardDatabase(':memory:')
    db.runMigrations()
    seedDefaultProviderCatalog(db)
    ledger = new QuotaLedger(db)
  })

  afterEach(() => {
    db.close()
  })

  it('parses HTTP Retry-After headers and CLI limit messages accurately', () => {
    const now = 1_700_000_000_000

    const headerRes = parseQuotaError('HTTP 429 Too Many Requests', { 'retry-after': '45' }, now)
    expect(headerRes.isQuotaError).toBe(true)
    expect(headerRes.status).toBe('cooldown')
    expect(headerRes.resetAt).toBe(now + 45_000)

    const cliRes = parseQuotaError('Claude usage limit reached. Resets in 3h 20m.', undefined, now)
    expect(cliRes.isQuotaError).toBe(true)
    expect(cliRes.status).toBe('exhausted')
    expect(cliRes.resetAt).toBe(now + (3 * 60 + 20) * 60_000)

    const nonQuota = parseQuotaError('SyntaxError: unexpected token', undefined, now)
    expect(nonQuota.isQuotaError).toBe(false)
  })

  it('tracks RPM requests and transitions into cooldown when RPM cap is hit', () => {
    const modelKey = 'free-google-aistudio:gemini-4-neon' // rpmLimit = 5
    const baseTime = 1_700_000_000_000

    for (let i = 0; i < 5; i++) {
      ledger.recordRequest(modelKey, 500, 200, baseTime + i * 1000)
    }

    const duringCooldown = ledger.getSnapshot(baseTime + 10_000)
    const modelSnap = duringCooldown.models.find((m) => m.modelKey === modelKey)
    expect(modelSnap?.status).toBe('cooldown')
    expect(modelSnap?.rpmUsed).toBe(5)
    expect(modelSnap?.cooldownRemainingSec).toBeGreaterThan(0)

    // After 61 seconds, refreshExpiredCooldowns restores model to healthy
    const recoveredSnap = ledger.getSnapshot(baseTime + 66_000)
    const recoveredModel = recoveredSnap.models.find((m) => m.modelKey === modelKey)
    expect(recoveredModel?.status).toBe('healthy')
    expect(recoveredModel?.cooldownRemainingSec).toBe(0)
  })

  it('supports simulated 429 cooldown and manual reset', () => {
    const modelKey = 'cli-claude:claude-sonnet-5-5'
    const now = 1_700_000_000_000

    ledger.simulateCooldown(modelKey, 120, 'Simulated 429', now)
    let snap = ledger.getSnapshot(now + 1000)
    expect(snap.models.find((m) => m.modelKey === modelKey)?.status).toBe('cooldown')
    expect(snap.summary.cooldownOrExhausted).toBe(1)

    ledger.clearCooldown(modelKey, now + 2000)
    snap = ledger.getSnapshot(now + 2000)
    expect(snap.models.find((m) => m.modelKey === modelKey)?.status).toBe('healthy')
    expect(snap.summary.cooldownOrExhausted).toBe(0)
  })
})
