import type {
  AaModelRecord,
  ExcludedCandidate,
  ModelCostTier,
  PromptTaskType,
  RouteDecision,
  RouteRequest,
  ScoredCandidate
} from '@shared/types'
import type { SwitchboardDatabase } from '../db/database'
import type { QuotaLedger } from '../quota/quotaLedger'
import { classifyPrompt } from './promptClassifier'

const COST_TIER_GENEROSITY: Record<ModelCostTier, number> = {
  free_generous: 100,
  subscription_generous: 82,
  free_scarce: 55,
  subscription_flagship: 25,
  subscription_scarce: 10
}

function computeAaQualityScore(aa: AaModelRecord | undefined, taskType: PromptTaskType): number {
  if (!aa) return 50
  const intel = aa.intelligenceIndex ?? 60
  const coding = aa.codingIndex ?? intel
  const agentic = aa.agenticIndex ?? intel

  switch (taskType) {
    case 'coding':
      return Number((0.65 * coding + 0.25 * intel + 0.1 * agentic).toFixed(2))
    case 'agentic_tools':
      return Number((0.6 * agentic + 0.25 * coding + 0.15 * intel).toFixed(2))
    case 'deep_reasoning':
    case 'long_context':
      return Number((0.8 * intel + 0.2 * coding).toFixed(2))
    case 'writing':
    case 'quick_qa':
    default:
      return Number(intel.toFixed(2))
  }
}

export class ModelRouter {
  constructor(
    private readonly db: SwitchboardDatabase,
    private readonly quotaLedger: QuotaLedger
  ) {}

  selectRoute(request: RouteRequest, now = Date.now()): RouteDecision {
    this.quotaLedger.refreshExpiredCooldowns(now)

    const classification = classifyPrompt({
      prompt: request.prompt,
      mode: request.mode,
      attachedChars: request.attachedChars,
      threadMessageCount: request.threadMessageCount,
      requiresTools: request.requiresTools,
      requiresVision: request.requiresVision
    })

    const providers = this.db.listProviders()
    const providersById = new Map(providers.map((p) => [p.id, p]))
    const models = this.db.listProviderModels()
    const aliases = new Map(this.db.listAaAliases().map((a) => [a.modelKey, a.aaSlug]))
    const aaBySlug = new Map(this.db.listAaModels().map((m) => [m.slug, m]))
    const excludedKeys = new Set(request.excludeModelKeys ?? [])

    let topAaScore = 0
    for (const aaModel of aaBySlug.values()) {
      const s = computeAaQualityScore(aaModel, classification.taskType)
      if (s > topAaScore) topAaScore = s
    }
    if (topAaScore <= 0) topAaScore = 65
    const qualityFloor = Math.max(30, topAaScore * 0.72)

    const webFallbackSuggestions: RouteDecision['webFallbackSuggestions'] = []
    const seenWebProviders = new Set<string>()
    const excluded: ExcludedCandidate[] = []
    const eligible: ScoredCandidate[] = []

    const requiredContext = Math.max(4096, classification.estimatedInputTokens + 2048)

    for (const model of models) {
      const provider = providersById.get(model.providerId)
      if (!provider) continue

      if (provider.kind === 'web_tab') {
        if (provider.enabled && !seenWebProviders.has(provider.id)) {
          seenWebProviders.add(provider.id)
          webFallbackSuggestions.push({
            providerId: provider.id,
            displayName: provider.displayName,
            modelKey: model.modelKey,
            modelName: model.displayName
          })
        }
        if (!request.includeWebTabs) {
          continue
        }
      }

      if (excludedKeys.has(model.modelKey)) {
        excluded.push({
          modelKey: model.modelKey,
          displayName: model.displayName,
          providerId: provider.id,
          reason: 'Excluded for this turn (retry / failover)'
        })
        continue
      }

      if (!provider.enabled) {
        excluded.push({
          modelKey: model.modelKey,
          displayName: model.displayName,
          providerId: provider.id,
          reason: 'Provider disabled'
        })
        continue
      }

      if (model.status !== 'healthy') {
        const remaining =
          model.cooldownUntil && model.cooldownUntil > now
            ? ` (${Math.ceil((model.cooldownUntil - now) / 1000)}s left)`
            : ''
        excluded.push({
          modelKey: model.modelKey,
          displayName: model.displayName,
          providerId: provider.id,
          reason: `Status: ${model.status}${remaining}`
        })
        continue
      }

      if (model.contextWindow < requiredContext) {
        excluded.push({
          modelKey: model.modelKey,
          displayName: model.displayName,
          providerId: provider.id,
          reason: `Context window ${model.contextWindow} < required ${requiredContext}`
        })
        continue
      }

      if (classification.requiresTools && !model.supportsTools) {
        excluded.push({
          modelKey: model.modelKey,
          displayName: model.displayName,
          providerId: provider.id,
          reason: 'Model does not support tool calling'
        })
        continue
      }

      if (classification.requiresVision && !model.supportsVision) {
        excluded.push({
          modelKey: model.modelKey,
          displayName: model.displayName,
          providerId: provider.id,
          reason: 'Model does not support vision inputs'
        })
        continue
      }

      const aaSlug = aliases.get(model.modelKey) ?? null
      const aa = aaSlug ? aaBySlug.get(aaSlug) : undefined
      const aaQualityScore = computeAaQualityScore(aa, classification.taskType)

      const { rpmUsed, rpdUsed } = this.quotaLedger.getUsageForModel(model.modelKey, now)
      const rpmRatio = model.rpmLimit ? Math.max(0, 1 - rpmUsed / model.rpmLimit) : 1
      const rpdRatio = model.rpdLimit ? Math.max(0, 1 - rpdUsed / model.rpdLimit) : 1
      const headroomRatio = Number(Math.min(rpmRatio, rpdRatio).toFixed(2))

      const speedNorm = Math.min(100, ((aa?.medianTps ?? 80) / 360) * 100)
      const aaQualityNorm = Math.min(100, (aaQualityScore / topAaScore) * 100)
      const generosityScore = COST_TIER_GENEROSITY[model.costTier]
      const reasons: string[] = []

      let finalScore = aaQualityNorm

      if (request.profile === 'max_intelligence') {
        finalScore = 0.95 * aaQualityNorm + 0.05 * (headroomRatio * 100)
        reasons.push(`AA ${classification.taskType} quality ${aaQualityScore.toFixed(1)}`)
      } else if (request.profile === 'fastest') {
        const floorPenalty = aaQualityScore < qualityFloor ? -35 : 0
        finalScore = 0.8 * speedNorm + 0.2 * aaQualityNorm + floorPenalty
        reasons.push(`Speed ${aa?.medianTps ?? '?'} tok/s`, `Quality ${aaQualityScore.toFixed(1)}`)
      } else {
        // 'smart_stretcher' (or 'manual_pin' fallback ranking)
        if (classification.complexity === 'low') {
          const qualityFloorBonus = aaQualityScore >= qualityFloor ? 10 : -20
          finalScore =
            0.55 * generosityScore +
            0.25 * speedNorm +
            0.15 * aaQualityNorm +
            0.05 * (headroomRatio * 100) +
            qualityFloorBonus
          reasons.push(
            `Low-complexity prompt -> preserves flagship quota (${model.costTier})`,
            `AA quality ${aaQualityScore.toFixed(1)}`
          )
        } else if (classification.complexity === 'medium') {
          const scarcePenalty = model.costTier === 'subscription_scarce' ? -15 : 0
          finalScore =
            0.55 * aaQualityNorm +
            0.3 * generosityScore +
            0.15 * (headroomRatio * 100) +
            scarcePenalty
          reasons.push(
            `Balanced AA quality (${aaQualityScore.toFixed(1)}) + quota tier (${model.costTier})`
          )
        } else {
          finalScore =
            0.82 * aaQualityNorm +
            0.13 * (headroomRatio * 100) +
            0.05 * generosityScore
          reasons.push(
            `High-complexity ${classification.taskType} -> prioritizes AA score (${aaQualityScore.toFixed(1)})`
          )
        }
      }

      if (provider.kind === 'free_endpoint') {
        reasons.push('Zero-cost free tier')
      } else if (provider.kind === 'web_tab') {
        reasons.push('Embedded Web Chat Bridge')
      } else {
        reasons.push('Subscription CLI')
      }

      eligible.push({
        modelKey: model.modelKey,
        providerId: provider.id,
        providerName: provider.displayName,
        providerKind: provider.kind,
        providerVendor: provider.vendor,
        modelId: model.modelId,
        displayName: model.displayName,
        costTier: model.costTier,
        contextWindow: model.contextWindow,
        aaSlug,
        aaName: aa?.name ?? null,
        intelligenceIndex: aa?.intelligenceIndex ?? null,
        codingIndex: aa?.codingIndex ?? null,
        agenticIndex: aa?.agenticIndex ?? null,
        medianTps: aa?.medianTps ?? null,
        aaQualityScore,
        headroomRatio,
        finalScore: Number(finalScore.toFixed(2)),
        reasons
      })
    }

    eligible.sort((a, b) => {
      if (b.finalScore !== a.finalScore) {
        return b.finalScore - a.finalScore
      }
      const rank = (k: typeof a.providerKind): number => (k === 'web_tab' ? 1 : 0)
      return rank(a.providerKind) - rank(b.providerKind)
    })

    let failoverFromPinned = false
    if (request.profile === 'manual_pin' && request.pinnedModelKey) {
      const pinnedIndex = eligible.findIndex((c) => c.modelKey === request.pinnedModelKey)
      if (pinnedIndex >= 0) {
        const [pinned] = eligible.splice(pinnedIndex, 1)
        pinned.reasons = ['Pinned model selected by user', ...pinned.reasons]
        eligible.unshift(pinned)
      } else {
        failoverFromPinned = true
      }
    } else if (request.profile !== 'manual_pin' && request.preferredProviderId) {
      const preferred = eligible.filter((c) => c.providerId === request.preferredProviderId)
      if (preferred.length > 0) {
        const others = eligible.filter((c) => c.providerId !== request.preferredProviderId)
        for (const candidate of preferred) {
          candidate.reasons = [
            `Continuing on fallback provider (${candidate.providerName})`,
            ...candidate.reasons
          ]
        }
        eligible.splice(0, eligible.length, ...preferred, ...others)
      }
    }

    const selected = eligible[0] ?? null
    const fallbacks = eligible.slice(1)

    let reasonSummary = 'No healthy programmatic models available; use a Web Tab handoff.'
    if (selected) {
      reasonSummary = failoverFromPinned
        ? `Pinned model ${request.pinnedModelKey} unavailable; failed over to ${selected.displayName} (AA ${selected.aaQualityScore.toFixed(1)}).`
        : `${selected.displayName} selected for ${classification.complexity} ${classification.taskType} (${selected.reasons[0] ?? request.profile}).`
    }

    return {
      selected,
      fallbacks,
      excluded,
      classification,
      reasonSummary,
      failoverFromPinned,
      webFallbackSuggestions
    }
  }
}
