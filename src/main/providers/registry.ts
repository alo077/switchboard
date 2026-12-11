import type { ProviderStatusInfo } from '@shared/types'
import type { SwitchboardDatabase } from '../db/database'
import type { SecretStore } from '../secrets/secretStore'
import {
  ClaudeCliAdapter,
  CodexCliAdapter,
  CopilotCliAdapter,
  GeminiCliAdapter
} from './cli/cliAdapters'
import { GITHUB_MODELS_SECRET_KEY, GitHubModelsAdapter } from './http/githubModelsAdapter'
import { GOOGLE_AI_STUDIO_SECRET_KEY, GoogleAiStudioAdapter } from './http/googleAiStudioAdapter'
import type { ProviderAdapter } from './types'
import { WebSessionAdapter, type WebTabBridgeDriver } from './web/webSessionAdapter'

const TOKEN_SECRET_KEYS: Record<string, string> = {
  'free-google-aistudio': GOOGLE_AI_STUDIO_SECRET_KEY,
  'free-github-models': GITHUB_MODELS_SECRET_KEY
}

export class ProviderRegistry {
  private readonly adapters = new Map<string, ProviderAdapter>()

  constructor(
    private readonly db: SwitchboardDatabase,
    private readonly secrets: SecretStore,
    customAdapters?: ProviderAdapter[],
    webDriver?: WebTabBridgeDriver
  ) {
    const defaults: ProviderAdapter[] = [
      new GoogleAiStudioAdapter(secrets),
      new GitHubModelsAdapter(secrets),
      new ClaudeCliAdapter(),
      new CodexCliAdapter(),
      new GeminiCliAdapter(),
      new CopilotCliAdapter()
    ]

    if (webDriver) {
      defaults.push(
        new WebSessionAdapter('web-claude', 'anthropic', webDriver),
        new WebSessionAdapter('web-chatgpt', 'openai', webDriver),
        new WebSessionAdapter('web-gemini', 'google', webDriver)
      )
    }

    for (const adapter of customAdapters ?? defaults) {
      this.adapters.set(adapter.providerId, adapter)
    }
  }

  getAdapter(providerId: string): ProviderAdapter | null {
    return this.adapters.get(providerId) ?? null
  }

  setProviderToken(providerId: string, token: string): void {
    const secretKey = TOKEN_SECRET_KEYS[providerId]
    if (!secretKey) {
      throw new Error(`Provider '${providerId}' does not accept API tokens`)
    }
    const clean = token.trim()
    if (!clean) {
      throw new Error('Token cannot be empty')
    }
    this.secrets.setSecret(secretKey, clean)

    // Restore any models previously marked unauthenticated back to healthy
    for (const model of this.db.listProviderModels()) {
      if (model.providerId === providerId && model.status === 'unauthenticated') {
        this.db.updateProviderModelHealth(model.modelKey, 'healthy', null)
      }
    }
  }

  clearProviderToken(providerId: string): void {
    const secretKey = TOKEN_SECRET_KEYS[providerId]
    if (!secretKey) {
      throw new Error(`Provider '${providerId}' does not accept API tokens`)
    }
    this.secrets.deleteSecret(secretKey)
  }

  async getProviderStatuses(): Promise<ProviderStatusInfo[]> {
    const providers = this.db.listProviders()
    return Promise.all(
      providers.map(async (provider) => {
        const adapter = this.adapters.get(provider.id)
        if (!adapter) {
          return {
            providerId: provider.id,
            kind: provider.kind,
            vendor: provider.vendor,
            displayName: provider.displayName,
            enabled: provider.enabled,
            ready: false,
            hasToken: false,
            cliInstalled: false,
            cliPath: null,
            statusMessage:
              provider.kind === 'web_tab'
                ? 'Not signed in — open Web Tabs'
                : 'No adapter registered',
            webSessionState: provider.kind === 'web_tab' ? 'not_loaded' : undefined
          }
        }

        const avail = await adapter.checkAvailability()
        return {
          providerId: provider.id,
          kind: provider.kind,
          vendor: provider.vendor,
          displayName: provider.displayName,
          enabled: provider.enabled,
          ready: avail.ready,
          hasToken: avail.hasToken,
          cliInstalled: avail.cliInstalled,
          cliPath: avail.cliPath,
          statusMessage: avail.statusMessage,
          webSessionState: avail.webSessionState,
          detectedModel: avail.detectedModel
        }
      })
    )
  }

  async getUnavailableModelKeys(): Promise<string[]> {
    const statuses = await this.getProviderStatuses()
    const notReadyProviderIds = new Set(
      statuses
        .filter((s) => !s.enabled || !s.ready)
        .map((s) => s.providerId)
    )

    return this.db
      .listProviderModels()
      .filter((m) => notReadyProviderIds.has(m.providerId))
      .map((m) => m.modelKey)
  }
}
