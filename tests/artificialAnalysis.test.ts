import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ArtificialAnalysisService } from '../src/main/artificial-analysis/aaService'
import { SwitchboardDatabase } from '../src/main/db/database'
import { seedDefaultProviderCatalog } from '../src/main/providers/catalog'
import type { SecretStore } from '../src/main/secrets/secretStore'

function createMockSecretStore(): {
  store: SecretStore
  map: Map<string, string>
} {
  const map = new Map<string, string>()
  const store = {
    isEncryptionAvailable: () => true,
    setSecret: (name: string, plaintext: string) => {
      map.set(name, plaintext)
    },
    getSecret: (name: string) => map.get(name) ?? null,
    deleteSecret: (name: string) => map.delete(name)
  } as unknown as SecretStore

  return { store, map }
}

describe('ArtificialAnalysisService (Phase 1)', () => {
  let db: SwitchboardDatabase

  beforeEach(() => {
    db = new SwitchboardDatabase(':memory:')
    db.runMigrations()
    seedDefaultProviderCatalog(db)
  })

  afterEach(() => {
    db.close()
  })

  it('seeds offline AA models and aliases idempotently', () => {
    const { store } = createMockSecretStore()
    const service = new ArtificialAnalysisService(db, store)

    service.ensureSeeded()
    const firstCount = db.getAaModelCount()
    expect(firstCount).toBeGreaterThanOrEqual(12)

    const leaderboard = service.getLeaderboard()
    expect(leaderboard.syncStatus.lastSyncSource).toBe('seed')
    expect(leaderboard.syncStatus.hasApiKey).toBe(false)

    // Ensure Claude Sonnet 5.5 is linked to Claude Code & Copilot CLI
    const sonnetRow = leaderboard.models.find((m) => m.slug === 'claude-sonnet-5-5')
    expect(sonnetRow?.linkedModels.some((l) => l.modelKey === 'cli-claude:claude-sonnet-5-5')).toBe(
      true
    )

    // Second call is idempotent
    service.ensureSeeded()
    expect(db.getAaModelCount()).toBe(firstCount)
  })

  it('auto-migrates legacy v1 seed models to December 2026 seed models on startup', () => {
    const { store } = createMockSecretStore()
    db.upsertAaModels([
      {
        slug: 'legacy-gpt-4-1',
        name: 'Legacy GPT-4.1',
        creator: 'OpenAI',
        intelligenceIndex: 40,
        codingIndex: 40,
        agenticIndex: 40,
        medianTps: 80,
        priceInput1m: 2,
        priceOutput1m: 8,
        rawJson: '{}',
        fetchedAt: 1700000000000
      }
    ])
    db.setRawAppSetting('aa:lastSyncSource', JSON.stringify('seed'))

    const service = new ArtificialAnalysisService(db, store)
    service.ensureSeeded()

    const slugs = db.listAaModels().map((m) => m.slug)
    expect(slugs).not.toContain('legacy-gpt-4-1')
    expect(slugs).toContain('claude-fable-5-2')
    expect(slugs).toContain('gpt-6-2-astra')
    expect(slugs).toContain('gemini-4-neon')
  })

  it('syncs paginated Artificial Analysis v2 JSON and preserves manual overrides', async () => {
    const { store } = createMockSecretStore()
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          pagination: { page: 1, has_more: true },
          data: [
            {
              slug: 'gemini-4-ultra',
              name: 'Gemini 4 Ultra',
              model_creator: { name: 'Google' },
              evaluations: {
                artificial_analysis_intelligence_index: 95.2,
                artificial_analysis_coding_index: 96.1,
                artificial_analysis_agentic_index: 94.0
              },
              performance_v3: { mean_output_tokens_per_second: 140 },
              pricing: { price_1m_input_tokens: 1.5, price_output_1m: 6.0 }
            }
          ]
        })
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          pagination: { page: 2, has_more: false },
          data: [
            {
              slug: 'claude-sonnet-5-5',
              name: 'Claude Sonnet 5.5',
              model_creator: { name: 'Anthropic' },
              evaluations: {
                artificial_analysis_intelligence_index: 89.5,
                artificial_analysis_coding_index: 93.0,
                artificial_analysis_agentic_index: 91.0
              },
              performance_v3: { mean_output_tokens_per_second: 92 },
              pricing: { price_1m_input_tokens: 3, price_1m_output_tokens: 15 }
            }
          ]
        })
      })

    const service = new ArtificialAnalysisService(db, store, fetchMock as unknown as typeof fetch)
    service.ensureSeeded()
    service.setManualAlias('cli-gemini:gemini-4-neon', 'gemini-4-neon')

    service.setApiKey('aa-test-key-123')
    const result = await service.syncFromApi()

    expect(result.ok).toBe(true)
    expect(result.modelsUpdated).toBe(2)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock.mock.calls[0]?.[1]?.headers).toMatchObject({
      'x-api-key': 'aa-test-key-123'
    })

    const leaderboard = service.getLeaderboard()
    expect(leaderboard.syncStatus.lastSyncSource).toBe('live_api')
    expect(leaderboard.models[0]?.slug).toBe('gemini-4-ultra')

    // Manual override must still be intact
    const aliases = db.listAaAliases()
    const geminiAlias = aliases.find((a) => a.modelKey === 'cli-gemini:gemini-4-neon')
    expect(geminiAlias?.aaSlug).toBe('gemini-4-neon')
    expect(geminiAlias?.manualOverride).toBe(true)
  })
})
