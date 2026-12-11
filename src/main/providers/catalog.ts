import type { ProviderModelRecord, ProviderRecord } from '@shared/types'
import type { SwitchboardDatabase } from '../db/database'

export const CATALOG_SEED_VERSION = 2
const CATALOG_SEED_VERSION_KEY = 'catalog:seedVersion'

export const DEFAULT_PROVIDERS: Array<Omit<ProviderRecord, 'updatedAt'>> = [
  {
    id: 'free-google-aistudio',
    kind: 'free_endpoint',
    vendor: 'google',
    displayName: 'Google AI Studio (Free Tier)',
    enabled: true,
    configJson: JSON.stringify({ baseUrl: 'https://generativelanguage.googleapis.com/v1beta' })
  },
  {
    id: 'free-github-models',
    kind: 'free_endpoint',
    vendor: 'github',
    displayName: 'OpenAI-Compatible Free Endpoint',
    enabled: true,
    configJson: JSON.stringify({ baseUrl: 'https://models.github.ai/inference' })
  },
  {
    id: 'cli-claude',
    kind: 'cli',
    vendor: 'anthropic',
    displayName: 'Claude Code CLI (Subscription)',
    enabled: true,
    configJson: JSON.stringify({ command: 'claude' })
  },
  {
    id: 'cli-codex',
    kind: 'cli',
    vendor: 'openai',
    displayName: 'OpenAI Codex CLI (Subscription)',
    enabled: true,
    configJson: JSON.stringify({ command: 'codex' })
  },
  {
    id: 'cli-gemini',
    kind: 'cli',
    vendor: 'google',
    displayName: 'Gemini CLI (OAuth / Code Assist)',
    enabled: true,
    configJson: JSON.stringify({ command: 'gemini' })
  },
  {
    id: 'cli-copilot',
    kind: 'cli',
    vendor: 'github',
    displayName: 'GitHub Copilot CLI (Subscription)',
    enabled: true,
    configJson: JSON.stringify({ command: 'copilot' })
  },
  {
    id: 'web-claude',
    kind: 'web_tab',
    vendor: 'anthropic',
    displayName: 'Claude Web (Free / Pro Web Tab)',
    enabled: true,
    configJson: JSON.stringify({ url: 'https://claude.ai' })
  },
  {
    id: 'web-chatgpt',
    kind: 'web_tab',
    vendor: 'openai',
    displayName: 'ChatGPT Web (Free / Plus Web Tab)',
    enabled: true,
    configJson: JSON.stringify({ url: 'https://chatgpt.com' })
  },
  {
    id: 'web-gemini',
    kind: 'web_tab',
    vendor: 'google',
    displayName: 'Gemini Web (Free Web Tab)',
    enabled: true,
    configJson: JSON.stringify({ url: 'https://gemini.google.com' })
  }
]

export const DEFAULT_PROVIDER_MODELS: Array<Omit<ProviderModelRecord, 'updatedAt'>> = [
  // Google AI Studio Free Tier
  {
    modelKey: 'free-google-aistudio:gemini-4-neon',
    providerId: 'free-google-aistudio',
    modelId: 'gemini-4-neon',
    displayName: 'Gemini 4 Neon (AI Studio)',
    contextWindow: 1000000,
    supportsTools: true,
    supportsVision: true,
    costTier: 'free_scarce',
    status: 'healthy',
    cooldownUntil: null,
    rpmLimit: 5,
    rpdLimit: 100
  },
  {
    modelKey: 'free-google-aistudio:gemini-4-hydrogen',
    providerId: 'free-google-aistudio',
    modelId: 'gemini-4-hydrogen',
    displayName: 'Gemini 4 Hydrogen (AI Studio)',
    contextWindow: 1000000,
    supportsTools: true,
    supportsVision: true,
    costTier: 'free_generous',
    status: 'healthy',
    cooldownUntil: null,
    rpmLimit: 15,
    rpdLimit: 500
  },
  {
    modelKey: 'free-google-aistudio:gemini-3.8-flash',
    providerId: 'free-google-aistudio',
    modelId: 'gemini-3.8-flash',
    displayName: 'Gemini 3.8 Flash (AI Studio)',
    contextWindow: 1000000,
    supportsTools: true,
    supportsVision: true,
    costTier: 'free_generous',
    status: 'healthy',
    cooldownUntil: null,
    rpmLimit: 30,
    rpdLimit: 1500
  },

  // OpenAI-Compatible Free Endpoint (Legacy GitHub Models ID preserved)
  {
    modelKey: 'free-github-models:openai/gpt-6.2-sol',
    providerId: 'free-github-models',
    modelId: 'openai/gpt-6.2-sol',
    displayName: 'GPT-6.2 Sol (Free Endpoint)',
    contextWindow: 256000,
    supportsTools: true,
    supportsVision: true,
    costTier: 'free_scarce',
    status: 'healthy',
    cooldownUntil: null,
    rpmLimit: 10,
    rpdLimit: 50
  },
  {
    modelKey: 'free-github-models:openai/gpt-6-luna',
    providerId: 'free-github-models',
    modelId: 'openai/gpt-6-luna',
    displayName: 'GPT-6 Luna (Free Endpoint)',
    contextWindow: 256000,
    supportsTools: true,
    supportsVision: true,
    costTier: 'free_generous',
    status: 'healthy',
    cooldownUntil: null,
    rpmLimit: 20,
    rpdLimit: 200
  },

  // Claude Code CLI (Subscription)
  {
    modelKey: 'cli-claude:claude-fable-5-2',
    providerId: 'cli-claude',
    modelId: 'claude-fable-5-2',
    displayName: 'Claude Fable 5.2 (Claude Code)',
    contextWindow: 1000000,
    supportsTools: true,
    supportsVision: true,
    costTier: 'subscription_scarce',
    status: 'healthy',
    cooldownUntil: null,
    rpmLimit: 15,
    rpdLimit: 80
  },
  {
    modelKey: 'cli-claude:claude-opus-5-5',
    providerId: 'cli-claude',
    modelId: 'claude-opus-5-5',
    displayName: 'Claude Opus 5.5 (Claude Code)',
    contextWindow: 1000000,
    supportsTools: true,
    supportsVision: true,
    costTier: 'subscription_scarce',
    status: 'healthy',
    cooldownUntil: null,
    rpmLimit: 20,
    rpdLimit: 120
  },
  {
    modelKey: 'cli-claude:claude-sonnet-5-5',
    providerId: 'cli-claude',
    modelId: 'claude-sonnet-5-5',
    displayName: 'Claude Sonnet 5.5 (Claude Code)',
    contextWindow: 1000000,
    supportsTools: true,
    supportsVision: true,
    costTier: 'subscription_flagship',
    status: 'healthy',
    cooldownUntil: null,
    rpmLimit: 30,
    rpdLimit: 300
  },
  {
    modelKey: 'cli-claude:claude-haiku-5-5',
    providerId: 'cli-claude',
    modelId: 'claude-haiku-5-5',
    displayName: 'Claude Haiku 5.5 (Claude Code)',
    contextWindow: 1000000,
    supportsTools: true,
    supportsVision: true,
    costTier: 'subscription_generous',
    status: 'healthy',
    cooldownUntil: null,
    rpmLimit: 50,
    rpdLimit: 800
  },

  // OpenAI Codex CLI (Subscription)
  {
    modelKey: 'cli-codex:gpt-6.2-astra',
    providerId: 'cli-codex',
    modelId: 'gpt-6.2-astra',
    displayName: 'GPT-6.2 Astra (Codex CLI)',
    contextWindow: 400000,
    supportsTools: true,
    supportsVision: true,
    costTier: 'subscription_flagship',
    status: 'healthy',
    cooldownUntil: null,
    rpmLimit: 25,
    rpdLimit: 200
  },
  {
    modelKey: 'cli-codex:gpt-6.2-sol',
    providerId: 'cli-codex',
    modelId: 'gpt-6.2-sol',
    displayName: 'GPT-6.2 Sol (Codex CLI)',
    contextWindow: 256000,
    supportsTools: true,
    supportsVision: true,
    costTier: 'subscription_generous',
    status: 'healthy',
    cooldownUntil: null,
    rpmLimit: 40,
    rpdLimit: 500
  },

  // Gemini CLI
  {
    modelKey: 'cli-gemini:gemini-4-neon',
    providerId: 'cli-gemini',
    modelId: 'gemini-4-neon',
    displayName: 'Gemini 4 Neon (Gemini CLI)',
    contextWindow: 1000000,
    supportsTools: true,
    supportsVision: true,
    costTier: 'subscription_flagship',
    status: 'healthy',
    cooldownUntil: null,
    rpmLimit: 20,
    rpdLimit: 300
  },
  {
    modelKey: 'cli-gemini:gemini-4-carbon',
    providerId: 'cli-gemini',
    modelId: 'gemini-4-carbon',
    displayName: 'Gemini 4 Carbon (Gemini CLI)',
    contextWindow: 1000000,
    supportsTools: true,
    supportsVision: true,
    costTier: 'subscription_scarce',
    status: 'healthy',
    cooldownUntil: null,
    rpmLimit: 12,
    rpdLimit: 150
  },
  {
    modelKey: 'cli-gemini:gemini-4-hydrogen',
    providerId: 'cli-gemini',
    modelId: 'gemini-4-hydrogen',
    displayName: 'Gemini 4 Hydrogen (Gemini CLI)',
    contextWindow: 1000000,
    supportsTools: true,
    supportsVision: true,
    costTier: 'subscription_generous',
    status: 'healthy',
    cooldownUntil: null,
    rpmLimit: 60,
    rpdLimit: 1000
  },

  // GitHub Copilot CLI
  {
    modelKey: 'cli-copilot:claude-sonnet-5-5',
    providerId: 'cli-copilot',
    modelId: 'claude-sonnet-5-5',
    displayName: 'Claude Sonnet 5.5 (Copilot CLI)',
    contextWindow: 1000000,
    supportsTools: true,
    supportsVision: true,
    costTier: 'subscription_flagship',
    status: 'healthy',
    cooldownUntil: null,
    rpmLimit: 25,
    rpdLimit: 250
  },
  {
    modelKey: 'cli-copilot:gpt-6.2-sol',
    providerId: 'cli-copilot',
    modelId: 'gpt-6.2-sol',
    displayName: 'GPT-6.2 Sol (Copilot CLI)',
    contextWindow: 256000,
    supportsTools: true,
    supportsVision: true,
    costTier: 'subscription_generous',
    status: 'healthy',
    cooldownUntil: null,
    rpmLimit: 40,
    rpdLimit: 600
  },

  // Embedded Web Chat Bridge Models (Claude.ai, ChatGPT, Gemini Web)
  {
    modelKey: 'web-claude:claude-fable-5-2',
    providerId: 'web-claude',
    modelId: 'claude-fable-5-2',
    displayName: 'Claude Fable 5.2 (Claude.ai)',
    contextWindow: 1000000,
    supportsTools: false,
    supportsVision: true,
    costTier: 'subscription_scarce',
    status: 'healthy',
    cooldownUntil: null,
    rpmLimit: 5,
    rpdLimit: 20
  },
  {
    modelKey: 'web-claude:claude-opus-5-5',
    providerId: 'web-claude',
    modelId: 'claude-opus-5-5',
    displayName: 'Claude Opus 5.5 (Claude.ai)',
    contextWindow: 1000000,
    supportsTools: false,
    supportsVision: true,
    costTier: 'subscription_scarce',
    status: 'healthy',
    cooldownUntil: null,
    rpmLimit: 6,
    rpdLimit: 25
  },
  {
    modelKey: 'web-claude:claude-sonnet-5-5',
    providerId: 'web-claude',
    modelId: 'claude-sonnet-5-5',
    displayName: 'Claude Sonnet 5.5 (Claude.ai)',
    contextWindow: 1000000,
    supportsTools: false,
    supportsVision: true,
    costTier: 'free_scarce',
    status: 'healthy',
    cooldownUntil: null,
    rpmLimit: 10,
    rpdLimit: 45
  },
  {
    modelKey: 'web-claude:claude-haiku-5-5',
    providerId: 'web-claude',
    modelId: 'claude-haiku-5-5',
    displayName: 'Claude Haiku 5.5 (Claude.ai)',
    contextWindow: 1000000,
    supportsTools: false,
    supportsVision: true,
    costTier: 'free_generous',
    status: 'healthy',
    cooldownUntil: null,
    rpmLimit: 18,
    rpdLimit: 120
  },
  {
    modelKey: 'web-chatgpt:gpt-6.2-astra',
    providerId: 'web-chatgpt',
    modelId: 'gpt-6.2-astra',
    displayName: 'GPT-6.2 Astra (ChatGPT Web)',
    contextWindow: 400000,
    supportsTools: false,
    supportsVision: true,
    costTier: 'subscription_scarce',
    status: 'healthy',
    cooldownUntil: null,
    rpmLimit: 6,
    rpdLimit: 30
  },
  {
    modelKey: 'web-chatgpt:gpt-6.2-sol',
    providerId: 'web-chatgpt',
    modelId: 'gpt-6.2-sol',
    displayName: 'GPT-6.2 Sol (ChatGPT Web)',
    contextWindow: 256000,
    supportsTools: false,
    supportsVision: true,
    costTier: 'free_scarce',
    status: 'healthy',
    cooldownUntil: null,
    rpmLimit: 12,
    rpdLimit: 60
  },
  {
    modelKey: 'web-chatgpt:gpt-6-luna',
    providerId: 'web-chatgpt',
    modelId: 'gpt-6-luna',
    displayName: 'GPT-6 Luna (ChatGPT Web)',
    contextWindow: 256000,
    supportsTools: false,
    supportsVision: true,
    costTier: 'free_generous',
    status: 'healthy',
    cooldownUntil: null,
    rpmLimit: 25,
    rpdLimit: 200
  },
  {
    modelKey: 'web-gemini:gemini-4-neon',
    providerId: 'web-gemini',
    modelId: 'gemini-4-neon',
    displayName: 'Gemini 4 Neon (Gemini Web)',
    contextWindow: 1000000,
    supportsTools: false,
    supportsVision: true,
    costTier: 'free_scarce',
    status: 'healthy',
    cooldownUntil: null,
    rpmLimit: 8,
    rpdLimit: 50
  },
  {
    modelKey: 'web-gemini:gemini-4-carbon',
    providerId: 'web-gemini',
    modelId: 'gemini-4-carbon',
    displayName: 'Gemini 4 Carbon (Gemini Web)',
    contextWindow: 1000000,
    supportsTools: false,
    supportsVision: true,
    costTier: 'subscription_scarce',
    status: 'healthy',
    cooldownUntil: null,
    rpmLimit: 6,
    rpdLimit: 30
  },
  {
    modelKey: 'web-gemini:gemini-4-hydrogen',
    providerId: 'web-gemini',
    modelId: 'gemini-4-hydrogen',
    displayName: 'Gemini 4 Hydrogen (Gemini Web)',
    contextWindow: 1000000,
    supportsTools: false,
    supportsVision: true,
    costTier: 'free_generous',
    status: 'healthy',
    cooldownUntil: null,
    rpmLimit: 25,
    rpdLimit: 250
  }
]

export const LEGACY_RETIRED_MODEL_KEYS = [
  'web-claude:claude-web',
  'web-chatgpt:chatgpt-web',
  'web-gemini:gemini-web',
  'free-google-aistudio:gemini-2.5-pro',
  'free-google-aistudio:gemini-2.5-flash',
  'free-google-aistudio:gemini-2.5-flash-lite',
  'free-github-models:openai/gpt-4.1',
  'free-github-models:openai/gpt-4.1-mini',
  'free-github-models:openai/o4-mini',
  'free-github-models:deepseek/DeepSeek-R1',
  'cli-claude:claude-opus-4-5',
  'cli-claude:claude-sonnet-4-5',
  'cli-claude:claude-haiku-4-5',
  'cli-codex:gpt-5',
  'cli-codex:o4-mini',
  'cli-gemini:gemini-2.5-pro',
  'cli-gemini:gemini-2.5-flash',
  'cli-copilot:claude-sonnet-4-5',
  'cli-copilot:gpt-4.1',
  'web-claude:claude-sonnet-4-5',
  'web-claude:claude-opus-4-5',
  'web-claude:claude-haiku-4-5',
  'web-chatgpt:gpt-5',
  'web-chatgpt:o4-mini',
  'web-chatgpt:gpt-4.1-mini',
  'web-gemini:gemini-2.5-pro',
  'web-gemini:gemini-2.5-flash'
]

function readStoredSeedVersion(db: SwitchboardDatabase): number {
  const raw = db.getRawAppSetting(CATALOG_SEED_VERSION_KEY)
  if (!raw) return 0
  try {
    const parsed = JSON.parse(raw)
    return typeof parsed === 'number' && Number.isFinite(parsed) ? parsed : 0
  } catch {
    return 0
  }
}

export function seedDefaultProviderCatalog(db: SwitchboardDatabase): void {
  const storedVersion = readStoredSeedVersion(db)
  if (
    storedVersion >= CATALOG_SEED_VERSION &&
    db.listProviders().length >= DEFAULT_PROVIDERS.length &&
    db.listProviderModels().length > 0
  ) {
    return
  }

  for (const provider of DEFAULT_PROVIDERS) {
    db.upsertProvider(provider, true)
  }

  if (storedVersion < CATALOG_SEED_VERSION) {
    for (const legacyKey of LEGACY_RETIRED_MODEL_KEYS) {
      db.deleteProviderModel(legacyKey)
    }

    // Preserve any live-discovered models a user has already synced on a Web Tab
    const existingWebTabModels = new Set(
      db
        .listProviderModels()
        .filter((m) => m.providerId.startsWith('web-'))
        .map((m) => m.providerId)
    )

    for (const model of DEFAULT_PROVIDER_MODELS) {
      if (model.providerId.startsWith('web-') && existingWebTabModels.has(model.providerId)) {
        continue
      }
      db.upsertProviderModel(model, false)
    }

    db.setRawAppSetting(CATALOG_SEED_VERSION_KEY, JSON.stringify(CATALOG_SEED_VERSION))
    return
  }

  for (const model of DEFAULT_PROVIDER_MODELS) {
    if (!model.providerId.startsWith('web-')) {
      db.upsertProviderModel(model, true)
    }
  }
}
