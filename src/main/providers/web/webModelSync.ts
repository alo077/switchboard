import type {
  DiscoveredWebModel,
  ModelCostTier,
  ProviderModelRecord,
  WebTabId
} from '@shared/types'
import type { ArtificialAnalysisService } from '../../artificial-analysis/aaService'
import type { SwitchboardDatabase } from '../../db/database'
import {
  cleanModelLabel,
  SITE_DOM_PROFILES,
  slugifyWebModelId
} from './siteProfiles'

export function inferWebModelMetadata(
  tabId: WebTabId,
  label: string
): {
  contextWindow: number
  costTier: ModelCostTier
  rpmLimit: number
  rpdLimit: number
  supportsVision: boolean
} {
  const lower = label.toLowerCase()
  const contextWindow =
    tabId === 'web-gemini' ? 1_000_000 : tabId === 'web-claude' ? 1_000_000 : 256_000

  const isScarce =
    lower.includes('fable') ||
    lower.includes('mythos') ||
    lower.includes('astra') ||
    lower.includes('neon') ||
    lower.includes('carbon') ||
    lower.includes('opus') ||
    lower.includes('pro') ||
    lower.includes('ultra') ||
    lower.includes('thinking') ||
    lower.includes('deep research') ||
    lower.includes('reasoning') ||
    lower.includes('gpt-6.2') ||
    lower.includes('gpt-5') ||
    /\bo[134]\b/.test(lower)

  const costTier: ModelCostTier = isScarce ? 'free_scarce' : 'free_generous'
  const rpmLimit = isScarce ? 8 : 20
  const rpdLimit = isScarce ? 40 : 200
  const supportsVision = !lower.includes('o4-mini') && !lower.includes('o3-mini')

  return {
    contextWindow,
    costTier,
    rpmLimit,
    rpdLimit,
    supportsVision
  }
}

export function resolveDisplayedLabelToDiscovered(
  rawLabel: string | null,
  discovered: DiscoveredWebModel[]
): string | null {
  if (!rawLabel) return null
  const cleaned = cleanModelLabel(rawLabel)
  if (!cleaned) return null
  const lower = cleaned.toLowerCase()

  const exact = discovered.find(
    (d) =>
      d.label.toLowerCase() === lower || d.rawTitle.toLowerCase() === lower
  )
  if (exact) return exact.label

  const aliasMatch = discovered.find((d) =>
    d.matchAliases.some((alias) => lower.includes(alias) || alias.includes(lower))
  )
  return aliasMatch ? aliasMatch.label : cleaned
}

export function syncDiscoveredWebModels(
  db: SwitchboardDatabase,
  aaService: ArtificialAnalysisService | undefined,
  tabId: WebTabId,
  discovered: DiscoveredWebModel[]
): {
  syncedModels: ProviderModelRecord[]
  aliasMap: Record<string, string[]>
} {
  const unlocked = discovered.filter((m) => !m.locked && m.label.trim().length > 0)
  if (unlocked.length === 0) {
    return { syncedModels: [], aliasMap: {} }
  }

  const profile = SITE_DOM_PROFILES[tabId]
  const seenKeys = new Set<string>()
  const aliasMap: Record<string, string[]> = {}

  for (const item of unlocked) {
    const modelId = item.label.trim()
    const modelKey = `${tabId}:${slugifyWebModelId(modelId)}`
    if (seenKeys.has(modelKey)) continue
    seenKeys.add(modelKey)

    const meta = inferWebModelMetadata(tabId, modelId)
    db.upsertProviderModel(
      {
        modelKey,
        providerId: tabId,
        modelId,
        displayName: `${modelId} (${profile.displayName})`,
        contextWindow: meta.contextWindow,
        supportsTools: false,
        supportsVision: meta.supportsVision,
        costTier: meta.costTier,
        status: 'healthy',
        cooldownUntil: null,
        rpmLimit: meta.rpmLimit,
        rpdLimit: meta.rpdLimit
      },
      false
    )

    aliasMap[modelId] = Array.from(
      new Set([...item.matchAliases, modelId.toLowerCase(), item.rawTitle.toLowerCase()])
    )
  }

  // Prune stale seed or previously discovered models no longer present in the live menu
  for (const existing of db.listProviderModels()) {
    if (existing.providerId === tabId && !seenKeys.has(existing.modelKey)) {
      db.deleteProviderModel(existing.modelKey)
    }
  }

  // Persist discovered alias map in providers.config_json
  const providerRow = db.listProviders().find((p) => p.id === tabId)
  if (providerRow) {
    let configObj: Record<string, unknown> = {}
    try {
      const parsed = JSON.parse(providerRow.configJson)
      if (parsed && typeof parsed === 'object') {
        configObj = parsed as Record<string, unknown>
      }
    } catch {
      configObj = {}
    }
    configObj.discoveredAliases = aliasMap
    db.upsertProvider(
      {
        id: providerRow.id,
        kind: providerRow.kind,
        vendor: providerRow.vendor,
        displayName: providerRow.displayName,
        enabled: providerRow.enabled,
        configJson: JSON.stringify(configObj)
      },
      false
    )
  }

  aaService?.recomputeFuzzyAliases()

  const syncedModels = db.listProviderModels().filter((m) => m.providerId === tabId)
  return { syncedModels, aliasMap }
}
