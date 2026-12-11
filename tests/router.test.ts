import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ArtificialAnalysisService } from '../src/main/artificial-analysis/aaService'
import { SwitchboardDatabase } from '../src/main/db/database'
import { seedDefaultProviderCatalog } from '../src/main/providers/catalog'
import { QuotaLedger } from '../src/main/quota/quotaLedger'
import { ModelRouter } from '../src/main/router/modelRouter'
import { classifyPrompt } from '../src/main/router/promptClassifier'
import type { SecretStore } from '../src/main/secrets/secretStore'

describe('Prompt Classifier & Artificial Analysis ModelRouter (Phase 1)', () => {
  let db: SwitchboardDatabase
  let ledger: QuotaLedger
  let router: ModelRouter

  beforeEach(() => {
    db = new SwitchboardDatabase(':memory:')
    db.runMigrations()
    seedDefaultProviderCatalog(db)
    const mockSecrets = {
      isEncryptionAvailable: () => true,
      getSecret: () => null
    } as unknown as SecretStore
    const aaService = new ArtificialAnalysisService(db, mockSecrets)
    aaService.ensureSeeded()
    ledger = new QuotaLedger(db)
    router = new ModelRouter(db, ledger)
  })

  afterEach(() => {
    db.close()
  })

  it('classifies light Q&A vs complex coding & deep reasoning prompts', () => {
    const light = classifyPrompt({ prompt: 'What is the capital of France?' })
    expect(light.taskType).toBe('quick_qa')
    expect(light.complexity).toBe('low')

    const code = classifyPrompt({
      prompt: 'Refactor this TypeScript async worker pool and fix the SQLite transaction bug in src/main/db/database.ts',
      mode: 'code'
    })
    expect(code.taskType).toBe('coding')
    expect(code.complexity).toBe('high')
    expect(code.requiresTools).toBe(true)

    const reasoning = classifyPrompt({
      prompt: 'Analyze the distributed consensus trade-offs and prove safety guarantees step by step across partitions.'
    })
    expect(reasoning.taskType).toBe('deep_reasoning')
    expect(reasoning.complexity).toBe('high')
  })

  it('conserves flagship subscription quota on light prompts and picks top AA models on hard coding prompts', () => {
    const lightDecision = router.selectRoute({
      prompt: 'What is 15 * 12?',
      profile: 'smart_stretcher'
    })
    expect(lightDecision.selected).not.toBeNull()
    expect(lightDecision.selected?.costTier).toMatch(/generous/)
    expect(lightDecision.selected?.modelKey).not.toBe('cli-claude:claude-fable-5-2')

    const hardDecision = router.selectRoute({
      prompt:
        'Design and refactor a multi-file TypeScript async scheduler with deadlock prevention and comprehensive tests.',
      profile: 'smart_stretcher',
      mode: 'code'
    })
    expect(hardDecision.selected).not.toBeNull()
    expect(hardDecision.selected?.codingIndex ?? 0).toBeGreaterThanOrEqual(60)
  })

  it('respects max_intelligence, fastest, and manual_pin with automatic cooldown failover', () => {
    const maxIntel = router.selectRoute({
      prompt: 'Hello there',
      profile: 'max_intelligence'
    })
    expect(maxIntel.selected?.modelKey).toBe('cli-claude:claude-fable-5-2')

    const fastest = router.selectRoute({
      prompt: 'Summarize this short paragraph',
      profile: 'fastest'
    })
    expect(fastest.selected?.modelKey).toContain('gemini-3.8-flash')

    // Pin Claude Sonnet 5.5, then simulate 429 cooldown and verify failover
    const pinnedHealthy = router.selectRoute({
      prompt: 'Explain closures',
      profile: 'manual_pin',
      pinnedModelKey: 'cli-claude:claude-sonnet-5-5'
    })
    expect(pinnedHealthy.selected?.modelKey).toBe('cli-claude:claude-sonnet-5-5')
    expect(pinnedHealthy.failoverFromPinned).toBe(false)

    const now = Date.now()
    ledger.simulateCooldown('cli-claude:claude-sonnet-5-5', 180, 'Hit 5-hour limit', now)

    const pinnedFailover = router.selectRoute(
      {
        prompt: 'Explain closures',
        profile: 'manual_pin',
        pinnedModelKey: 'cli-claude:claude-sonnet-5-5'
      },
      now + 1000
    )
    expect(pinnedFailover.failoverFromPinned).toBe(true)
    expect(pinnedFailover.selected?.modelKey).not.toBe('cli-claude:claude-sonnet-5-5')
  })

  it('suggests enabled web tabs if all programmatic providers are disabled', () => {
    for (const p of db.listProviders()) {
      if (p.kind !== 'web_tab') {
        db.setProviderEnabled(p.id, false)
      }
    }

    const decision = router.selectRoute({
      prompt: 'Help me debug a React hook',
      profile: 'smart_stretcher'
    })
    expect(decision.selected).toBeNull()
    expect(decision.webFallbackSuggestions.length).toBeGreaterThanOrEqual(3)
  })
})
