import type { QuotaModelSnapshot, QuotaPoolSnapshot } from '@shared/types'
import type { SwitchboardDatabase } from '../db/database'

const ONE_MINUTE_MS = 60_000
const ONE_HOUR_MS = 3_600_000
const ONE_DAY_MS = 86_400_000

export interface ParsedQuotaError {
  isQuotaError: boolean
  status: 'cooldown' | 'exhausted'
  resetAt: number
  reason: string
}

function parseDurationToMs(raw: string): number | null {
  const trimmed = raw.trim().toLowerCase()
  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    return Math.ceil(Number(trimmed) * 1000)
  }

  let totalMs = 0
  let matched = false

  const hours = trimmed.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)/)
  if (hours) {
    totalMs += Number(hours[1]) * ONE_HOUR_MS
    matched = true
  }
  const mins = trimmed.match(/(\d+(?:\.\d+)?)\s*(?:m|min|mins|minute|minutes)(?!s)/)
  if (mins) {
    totalMs += Number(mins[1]) * ONE_MINUTE_MS
    matched = true
  }
  const secs = trimmed.match(/(\d+(?:\.\d+)?)\s*(?:s|sec|secs|second|seconds)/)
  if (secs) {
    totalMs += Number(secs[1]) * 1000
    matched = true
  }

  return matched ? Math.max(1000, Math.ceil(totalMs)) : null
}

function normalizeHeaders(
  headers?: Record<string, string | undefined>
): Record<string, string> {
  const out: Record<string, string> = {}
  if (!headers) return out
  for (const [k, v] of Object.entries(headers)) {
    if (typeof v === 'string' && v.trim()) {
      out[k.toLowerCase()] = v.trim()
    }
  }
  return out
}

export function parseQuotaError(
  errorText: string,
  headers?: Record<string, string | undefined>,
  now = Date.now()
): ParsedQuotaError {
  const h = normalizeHeaders(headers)
  const retryAfter = h['retry-after']
  const resetRequests = h['x-ratelimit-reset-requests'] ?? h['x-ratelimit-reset']

  if (retryAfter) {
    const durationMs = parseDurationToMs(retryAfter)
    if (durationMs !== null) {
      return {
        isQuotaError: true,
        status: durationMs >= ONE_HOUR_MS ? 'exhausted' : 'cooldown',
        resetAt: now + durationMs,
        reason: `HTTP Retry-After (${retryAfter})`
      }
    }
    const parsedDate = Date.parse(retryAfter)
    if (!Number.isNaN(parsedDate) && parsedDate > now) {
      return {
        isQuotaError: true,
        status: parsedDate - now >= ONE_HOUR_MS ? 'exhausted' : 'cooldown',
        resetAt: parsedDate,
        reason: `HTTP Retry-After (${retryAfter})`
      }
    }
  }

  if (resetRequests) {
    const durationMs = parseDurationToMs(resetRequests)
    if (durationMs !== null) {
      return {
        isQuotaError: true,
        status: durationMs >= ONE_HOUR_MS ? 'exhausted' : 'cooldown',
        resetAt: now + durationMs,
        reason: `Rate limit reset header (${resetRequests})`
      }
    }
  }

  const lower = errorText.toLowerCase()
  const isQuotaPattern =
    /\b429\b/.test(lower) ||
    lower.includes('resource_exhausted') ||
    lower.includes('rate_limit') ||
    lower.includes('rate limit') ||
    lower.includes('quota exceeded') ||
    lower.includes('too many requests') ||
    lower.includes('hit your limit') ||
    lower.includes('usage limit') ||
    lower.includes('resets in')

  if (!isQuotaPattern) {
    return {
      isQuotaError: false,
      status: 'cooldown',
      resetAt: now,
      reason: ''
    }
  }

  const durationPhrase = errorText.match(
    /(?:resets?\s+in|try\s+again\s+in|wait|retry\s+after)\s+([0-9]+\s*(?:hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s)(?:\s*[0-9]+\s*(?:minutes?|mins?|m|seconds?|secs?|s))?)/i
  )
  if (durationPhrase?.[1]) {
    const ms = parseDurationToMs(durationPhrase[1])
    if (ms !== null) {
      return {
        isQuotaError: true,
        status: ms >= ONE_HOUR_MS ? 'exhausted' : 'cooldown',
        resetAt: now + ms,
        reason: `Limit reached (${durationPhrase[0]})`
      }
    }
  }

  const isDailyOrSessionLimit =
    lower.includes('daily') ||
    lower.includes('per day') ||
    lower.includes('hit your limit') ||
    lower.includes('usage limit')

  return {
    isQuotaError: true,
    status: isDailyOrSessionLimit ? 'exhausted' : 'cooldown',
    resetAt: now + (isDailyOrSessionLimit ? ONE_HOUR_MS : ONE_MINUTE_MS),
    reason: errorText.slice(0, 140) || 'Rate limit / quota reached'
  }
}

export class QuotaLedger {
  constructor(private readonly db: SwitchboardDatabase) {}

  refreshExpiredCooldowns(now = Date.now()): string[] {
    const models = this.db.listProviderModels()
    const recovered: string[] = []

    for (const model of models) {
      if (
        (model.status === 'cooldown' || model.status === 'exhausted') &&
        model.cooldownUntil !== null &&
        model.cooldownUntil <= now
      ) {
        this.db.updateProviderModelHealth(model.modelKey, 'healthy', null)
        this.db.insertQuotaEvent({
          modelKey: model.modelKey,
          eventType: 'cooldown_cleared',
          details: 'Cooldown window expired automatically',
          createdAt: now
        })
        recovered.push(model.modelKey)
      }
    }

    return recovered
  }

  recordRequest(
    modelKey: string,
    inputTokens = 0,
    outputTokens = 0,
    now = Date.now()
  ): void {
    const model = this.db.getProviderModel(modelKey)
    if (!model) {
      throw new Error(`Provider model not found: ${modelKey}`)
    }

    this.db.insertQuotaEvent({
      modelKey,
      eventType: 'request',
      details: JSON.stringify({ inputTokens, outputTokens }),
      createdAt: now
    })

    const rpmUsed = this.db.countQuotaEventsSince(modelKey, 'request', now - ONE_MINUTE_MS)
    const rpdUsed = this.db.countQuotaEventsSince(modelKey, 'request', now - ONE_DAY_MS)

    if (model.rpdLimit !== null && rpdUsed >= model.rpdLimit) {
      const resetAt = now + ONE_HOUR_MS
      this.db.updateProviderModelHealth(modelKey, 'exhausted', resetAt)
      this.db.insertQuotaEvent({
        modelKey,
        eventType: 'exhausted',
        details: `Daily limit reached (${rpdUsed}/${model.rpdLimit})`,
        resetAt,
        createdAt: now
      })
      return
    }

    if (model.rpmLimit !== null && rpmUsed >= model.rpmLimit) {
      const resetAt = now + ONE_MINUTE_MS
      this.db.updateProviderModelHealth(modelKey, 'cooldown', resetAt)
      this.db.insertQuotaEvent({
        modelKey,
        eventType: 'cooldown',
        details: `RPM cap reached (${rpmUsed}/${model.rpmLimit})`,
        resetAt,
        createdAt: now
      })
    }
  }

  reportRateLimit(
    modelKey: string,
    info: {
      retryAfterSeconds?: number
      resetAt?: number
      errorText?: string
      headers?: Record<string, string | undefined>
    },
    now = Date.now()
  ): void {
    const model = this.db.getProviderModel(modelKey)
    if (!model) {
      throw new Error(`Provider model not found: ${modelKey}`)
    }

    const parsed = parseQuotaError(info.errorText ?? '', info.headers, now)
    let resetAt = info.resetAt ?? parsed.resetAt
    if (info.retryAfterSeconds !== undefined) {
      resetAt = now + Math.max(1, info.retryAfterSeconds) * 1000
    }
    if (resetAt <= now) {
      resetAt = now + ONE_MINUTE_MS
    }

    const status =
      resetAt - now >= ONE_HOUR_MS || parsed.status === 'exhausted' ? 'exhausted' : 'cooldown'
    const reason = info.errorText?.trim() || parsed.reason || 'Rate limited'

    this.db.updateProviderModelHealth(modelKey, status, resetAt)
    this.db.insertQuotaEvent({
      modelKey,
      eventType: status === 'exhausted' ? 'exhausted' : '429',
      details: reason,
      resetAt,
      createdAt: now
    })
  }

  simulateCooldown(
    modelKey: string,
    durationSeconds: number,
    reason = 'Simulated 429 rate limit',
    now = Date.now()
  ): void {
    const seconds = Math.max(5, Math.min(86400, durationSeconds))
    this.reportRateLimit(
      modelKey,
      {
        retryAfterSeconds: seconds,
        errorText: reason
      },
      now
    )
  }

  clearCooldown(modelKey: string, now = Date.now()): void {
    const model = this.db.getProviderModel(modelKey)
    if (!model) {
      throw new Error(`Provider model not found: ${modelKey}`)
    }
    this.db.updateProviderModelHealth(modelKey, 'healthy', null)
    this.db.insertQuotaEvent({
      modelKey,
      eventType: 'cooldown_cleared',
      details: 'Manually cleared cooldown',
      createdAt: now
    })
  }

  getUsageForModel(
    modelKey: string,
    now = Date.now()
  ): { rpmUsed: number; rpdUsed: number } {
    return {
      rpmUsed: this.db.countQuotaEventsSince(modelKey, 'request', now - ONE_MINUTE_MS),
      rpdUsed: this.db.countQuotaEventsSince(modelKey, 'request', now - ONE_DAY_MS)
    }
  }

  getSnapshot(now = Date.now()): QuotaPoolSnapshot {
    this.refreshExpiredCooldowns(now)

    const providers = this.db.listProviders()
    const providersById = new Map(providers.map((p) => [p.id, p]))
    const rawModels = this.db.listProviderModels()

    const models: QuotaModelSnapshot[] = rawModels.map((model) => {
      const provider = providersById.get(model.providerId)
      const { rpmUsed, rpdUsed } = this.getUsageForModel(model.modelKey, now)
      const cooldownRemainingSec =
        model.cooldownUntil && model.cooldownUntil > now
          ? Math.ceil((model.cooldownUntil - now) / 1000)
          : 0

      return {
        ...model,
        providerName: provider?.displayName ?? model.providerId,
        providerKind: provider?.kind ?? 'free_endpoint',
        providerVendor: provider?.vendor ?? 'google',
        providerEnabled: provider?.enabled ?? false,
        rpmUsed,
        rpdUsed,
        cooldownRemainingSec
      }
    })

    const programmatic = models.filter((m) => m.providerKind !== 'web_tab')
    const healthyProgrammatic = programmatic.filter(
      (m) => m.providerEnabled && m.status === 'healthy'
    ).length
    const cooldownOrExhausted = programmatic.filter(
      (m) => m.status === 'cooldown' || m.status === 'exhausted'
    ).length
    const enabledWebTabs = providers.filter((p) => p.kind === 'web_tab' && p.enabled).length

    return {
      providers,
      models,
      summary: {
        totalProgrammatic: programmatic.length,
        healthyProgrammatic,
        cooldownOrExhausted,
        enabledWebTabs
      },
      generatedAt: now
    }
  }
}
