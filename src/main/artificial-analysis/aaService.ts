import type {
  AaLeaderboardRow,
  AaModelRecord,
  AaSyncResult,
  AaSyncStatus
} from '@shared/types'
import type { SwitchboardDatabase } from '../db/database'
import type { SecretStore } from '../secrets/secretStore'
import { AA_SEED_VERSION, SEED_AA_ALIASES, SEED_AA_MODELS } from './seedData'

const AA_SECRET_NAME = 'artificial_analysis_api_key'
const AA_LAST_SYNC_AT_KEY = 'aa:lastSyncAt'
const AA_LAST_SYNC_SOURCE_KEY = 'aa:lastSyncSource'
const AA_SEED_VERSION_KEY = 'aa:seedVersion'
const AA_MODELS_ENDPOINT = 'https://artificialanalysis.ai/api/v2/data/llms/models'

type FetchFn = typeof fetch

interface RawAaModelItem {
  slug?: string
  name?: string
  model_creator?: { name?: string }
  evaluations?: {
    artificial_analysis_intelligence_index?: number | null
    artificial_analysis_coding_index?: number | null
    artificial_analysis_agentic_index?: number | null
  }
  performance_v3?: {
    mean_output_tokens_per_second?: number | null
  }
  median_output_tokens_per_second?: number | null
  pricing?: {
    price_1m_input_tokens?: number | null
    price_1m_output_tokens?: number | null
  }
}

interface RawAaResponse {
  data?: RawAaModelItem[]
  pagination?: {
    page?: number
    has_more?: boolean
  }
}

function toFiniteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function normalizeTokenString(value: string): string {
  return value
    .toLowerCase()
    .replace(/^[^/]+\//, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function tokenize(value: string): string[] {
  return normalizeTokenString(value)
    .split(/\s+/)
    .filter(Boolean)
}

function scoreMatch(modelIdOrName: string, aa: AaModelRecord): number {
  const normModel = normalizeTokenString(modelIdOrName)
  const normSlug = normalizeTokenString(aa.slug)
  const normName = normalizeTokenString(aa.name)

  if (!normModel) return 0
  if (normModel === normSlug || normModel === normName) return 1.0

  const modelTokens = new Set(tokenize(modelIdOrName))
  const aaTokens = new Set(tokenize(aa.slug))
  if (modelTokens.size === 0 || aaTokens.size === 0) return 0

  let overlap = 0
  for (const token of modelTokens) {
    if (aaTokens.has(token)) overlap++
  }

  const union = new Set([...modelTokens, ...aaTokens]).size
  return union > 0 ? overlap / union : 0
}

export class ArtificialAnalysisService {
  constructor(
    private readonly db: SwitchboardDatabase,
    private readonly secrets: SecretStore,
    private readonly fetchImpl: FetchFn = fetch
  ) {}

  ensureSeeded(): void {
    const rawVersion = this.db.getRawAppSetting(AA_SEED_VERSION_KEY)
    let storedVersion = 0
    if (rawVersion) {
      try {
        const parsed = JSON.parse(rawVersion)
        if (typeof parsed === 'number' && Number.isFinite(parsed)) {
          storedVersion = parsed
        }
      } catch {
        storedVersion = 0
      }
    }

    const status = this.getSyncStatus()
    if (
      status.modelCount === 0 ||
      (status.lastSyncSource !== 'live_api' && storedVersion < AA_SEED_VERSION)
    ) {
      this.db.clearAaModels()
      this.db.upsertAaModels(SEED_AA_MODELS)
      this.db.setRawAppSetting(
        AA_LAST_SYNC_AT_KEY,
        JSON.stringify(SEED_AA_MODELS[0]?.fetchedAt ?? Date.now())
      )
      this.db.setRawAppSetting(AA_LAST_SYNC_SOURCE_KEY, JSON.stringify('seed'))
      this.db.setRawAppSetting(AA_SEED_VERSION_KEY, JSON.stringify(AA_SEED_VERSION))
    }

    const existingSlugs = new Set(this.db.listAaModels().map((m) => m.slug))
    const existingAliases = new Map(this.db.listAaAliases().map((a) => [a.modelKey, a]))

    for (const [modelKey, aaSlug] of Object.entries(SEED_AA_ALIASES)) {
      if (!existingSlugs.has(aaSlug)) continue
      const current = existingAliases.get(modelKey)
      if (current?.manualOverride) continue
      if (!current) {
        this.db.upsertAaAlias(modelKey, aaSlug, 1.0, false)
      }
    }

    this.recomputeFuzzyAliases()
  }

  hasApiKey(): boolean {
    try {
      const key = this.secrets.getSecret(AA_SECRET_NAME)
      return Boolean(key && key.trim())
    } catch {
      return false
    }
  }

  setApiKey(apiKey: string): void {
    const trimmed = apiKey.trim()
    if (!trimmed) {
      throw new Error('Artificial Analysis API key cannot be empty')
    }
    this.secrets.setSecret(AA_SECRET_NAME, trimmed)
  }

  clearApiKey(): void {
    this.secrets.deleteSecret(AA_SECRET_NAME)
  }

  getSyncStatus(): AaSyncStatus {
    const rawAt = this.db.getRawAppSetting(AA_LAST_SYNC_AT_KEY)
    const rawSource = this.db.getRawAppSetting(AA_LAST_SYNC_SOURCE_KEY)
    let lastSyncAt: number | null = null
    let lastSyncSource: 'seed' | 'live_api' = 'seed'

    if (rawAt) {
      try {
        const parsed = JSON.parse(rawAt)
        if (typeof parsed === 'number') lastSyncAt = parsed
      } catch {
        lastSyncAt = null
      }
    }
    if (rawSource) {
      try {
        const parsed = JSON.parse(rawSource)
        if (parsed === 'live_api' || parsed === 'seed') lastSyncSource = parsed
      } catch {
        lastSyncSource = 'seed'
      }
    }

    return {
      lastSyncAt,
      lastSyncSource,
      modelCount: this.db.getAaModelCount(),
      hasApiKey: this.hasApiKey()
    }
  }

  async syncFromApi(): Promise<AaSyncResult> {
    const apiKey = this.secrets.getSecret(AA_SECRET_NAME)
    if (!apiKey) {
      return {
        ok: false,
        source: 'live_api',
        modelsUpdated: 0,
        aliasesUpdated: 0,
        syncedAt: Date.now(),
        error: 'No Artificial Analysis API key saved. Add your free key from artificialanalysis.ai first.'
      }
    }

    const fetchedAt = Date.now()
    const collected: AaModelRecord[] = []

    try {
      let page = 1
      const maxPages = 5

      while (page <= maxPages) {
        const url = page === 1 ? AA_MODELS_ENDPOINT : `${AA_MODELS_ENDPOINT}?page=${page}`
        const response = await this.fetchImpl(url, {
          method: 'GET',
          headers: {
            'x-api-key': apiKey,
            Accept: 'application/json'
          }
        })

        if (!response.ok) {
          const text = await response.text().catch(() => '')
          throw new Error(`Artificial Analysis API HTTP ${response.status}: ${text || response.statusText}`)
        }

        const payload = (await response.json()) as RawAaResponse
        const items = Array.isArray(payload.data) ? payload.data : []

        for (const item of items) {
          if (!item.slug || !item.name) continue
          collected.push({
            slug: item.slug,
            name: item.name,
            creator: item.model_creator?.name?.trim() || 'Unknown',
            intelligenceIndex: toFiniteNumber(item.evaluations?.artificial_analysis_intelligence_index),
            codingIndex: toFiniteNumber(item.evaluations?.artificial_analysis_coding_index),
            agenticIndex: toFiniteNumber(item.evaluations?.artificial_analysis_agentic_index),
            medianTps:
              toFiniteNumber(item.performance_v3?.mean_output_tokens_per_second) ??
              toFiniteNumber(item.median_output_tokens_per_second),
            priceInput1m: toFiniteNumber(item.pricing?.price_1m_input_tokens),
            priceOutput1m: toFiniteNumber(item.pricing?.price_1m_output_tokens),
            rawJson: JSON.stringify(item),
            fetchedAt
          })
        }

        if (!payload.pagination?.has_more) break
        page += 1
      }

      if (collected.length > 0) {
        this.db.upsertAaModels(collected)
      }

      const aliasesUpdated = this.recomputeFuzzyAliases()
      this.db.setRawAppSetting(AA_LAST_SYNC_AT_KEY, JSON.stringify(fetchedAt))
      this.db.setRawAppSetting(AA_LAST_SYNC_SOURCE_KEY, JSON.stringify('live_api'))

      return {
        ok: true,
        source: 'live_api',
        modelsUpdated: collected.length,
        aliasesUpdated,
        syncedAt: fetchedAt
      }
    } catch (err) {
      return {
        ok: false,
        source: 'live_api',
        modelsUpdated: 0,
        aliasesUpdated: 0,
        syncedAt: Date.now(),
        error: err instanceof Error ? err.message : 'Failed to sync Artificial Analysis API'
      }
    }
  }

  recomputeFuzzyAliases(): number {
    const aaModels = this.db.listAaModels()
    const providerModels = this.db.listProviderModels()
    const providersById = new Map(this.db.listProviders().map((p) => [p.id, p]))
    const existingAliases = new Map(this.db.listAaAliases().map((a) => [a.modelKey, a]))
    const aaSlugs = new Set(aaModels.map((m) => m.slug))

    let updated = 0

    for (const pm of providerModels) {
      const provider = providersById.get(pm.providerId)
      if (!provider) continue

      const existing = existingAliases.get(pm.modelKey)
      if (existing?.manualOverride && aaSlugs.has(existing.aaSlug)) {
        continue
      }

      const seedSlug = SEED_AA_ALIASES[pm.modelKey]
      if (seedSlug && aaSlugs.has(seedSlug)) {
        if (!existing || existing.aaSlug !== seedSlug) {
          this.db.upsertAaAlias(pm.modelKey, seedSlug, 1.0, false)
          updated++
        }
        continue
      }

      let bestSlug: string | null = null
      let bestScore = 0

      for (const aa of aaModels) {
        const s = Math.max(scoreMatch(pm.modelId, aa), scoreMatch(pm.displayName, aa))
        if (s > bestScore) {
          bestScore = s
          bestSlug = aa.slug
        }
      }

      if (bestSlug && bestScore >= 0.6) {
        if (!existing || existing.aaSlug !== bestSlug || existing.confidence !== bestScore) {
          this.db.upsertAaAlias(pm.modelKey, bestSlug, Number(bestScore.toFixed(2)), false)
          updated++
        }
      }
    }

    return updated
  }

  setManualAlias(modelKey: string, aaSlug: string): void {
    const pm = this.db.getProviderModel(modelKey)
    if (!pm) {
      throw new Error(`Provider model not found: ${modelKey}`)
    }
    const aaExists = this.db.listAaModels().some((m) => m.slug === aaSlug)
    if (!aaExists) {
      throw new Error(`Artificial Analysis model slug not found: ${aaSlug}`)
    }
    this.db.upsertAaAlias(modelKey, aaSlug, 1.0, true)
  }

  getLeaderboard(): { models: AaLeaderboardRow[]; syncStatus: AaSyncStatus } {
    const aaModels = this.db.listAaModels()
    const aliases = this.db.listAaAliases()
    const providerModelsByKey = new Map(this.db.listProviderModels().map((m) => [m.modelKey, m]))

    const linksBySlug = new Map<string, AaLeaderboardRow['linkedModels']>()
    for (const alias of aliases) {
      const pm = providerModelsByKey.get(alias.modelKey)
      if (!pm) continue
      const list = linksBySlug.get(alias.aaSlug) ?? []
      list.push({
        modelKey: pm.modelKey,
        providerId: pm.providerId,
        displayName: pm.displayName,
        costTier: pm.costTier,
        status: pm.status,
        confidence: alias.confidence,
        manualOverride: alias.manualOverride
      })
      linksBySlug.set(alias.aaSlug, list)
    }

    const models: AaLeaderboardRow[] = aaModels.map((aa) => ({
      ...aa,
      linkedModels: linksBySlug.get(aa.slug) ?? []
    }))

    return {
      models,
      syncStatus: this.getSyncStatus()
    }
  }
}
