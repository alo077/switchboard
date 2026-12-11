import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import katex from 'katex'
import type { ChatStreamEvent } from '@shared/types'
import { preprocessLatexMarkdown } from '../src/shared/mathTransform'
import { ArtificialAnalysisService } from '../src/main/artificial-analysis/aaService'
import { SwitchboardDatabase } from '../src/main/db/database'
import { SharedMemoryEngine } from '../src/main/memory/memoryEngine'
import { ConversationOrchestrator } from '../src/main/orchestrator/conversationOrchestrator'
import { seedDefaultProviderCatalog } from '../src/main/providers/catalog'
import { ProviderRegistry } from '../src/main/providers/registry'
import {
  ProviderExecutionError,
  type ProviderAdapter
} from '../src/main/providers/types'
import { QuotaLedger } from '../src/main/quota/quotaLedger'
import { ModelRouter } from '../src/main/router/modelRouter'
import type { SecretStore } from '../src/main/secrets/secretStore'

function createMockSecrets(): SecretStore {
  return {
    isEncryptionAvailable: () => true,
    getSecret: () => null,
    setSecret: () => {},
    deleteSecret: () => true
  } as unknown as SecretStore
}

describe('ConversationOrchestrator (Phase 2)', () => {
  let db: SwitchboardDatabase
  let ledger: QuotaLedger
  let router: ModelRouter
  let memoryEngine: SharedMemoryEngine
  let secrets: SecretStore

  beforeEach(() => {
    db = new SwitchboardDatabase(':memory:')
    db.runMigrations()
    seedDefaultProviderCatalog(db)
    secrets = createMockSecrets()
    const aaService = new ArtificialAnalysisService(db, secrets)
    aaService.ensureSeeded()
    ledger = new QuotaLedger(db)
    router = new ModelRouter(db, ledger)
    memoryEngine = new SharedMemoryEngine(db)
  })

  afterEach(() => {
    db.close()
  })

  it('automatically fails over on 429 and passes shared memory context to the secondary provider', async () => {
    const thread = db.createThread({ title: 'New Conversation' })
    db.insertMemory({
      scope: 'global',
      content: 'Use strict TypeScript and SQLite WAL mode.',
      tags: ['typescript'],
      pinned: true
    })

    let receivedSystemContext = ''

    const mockAdapters: ProviderAdapter[] = [
      {
        providerId: 'free-google-aistudio',
        kind: 'free_endpoint',
        vendor: 'google',
        checkAvailability: async () => ({
          ready: true,
          hasToken: true,
          cliInstalled: false,
          cliPath: null,
          statusMessage: 'Ready'
        }),
        streamTurn: async (req) => {
          throw new ProviderExecutionError('HTTP 429 RESOURCE_EXHAUSTED', {
            providerId: 'free-google-aistudio',
            modelKey: req.modelKey,
            httpStatus: 429,
            isQuotaError: true
          })
        }
      },
      {
        providerId: 'free-github-models',
        kind: 'free_endpoint',
        vendor: 'github',
        checkAvailability: async () => ({
          ready: true,
          hasToken: true,
          cliInstalled: false,
          cliPath: null,
          statusMessage: 'Ready'
        }),
        streamTurn: async (req, onEvent) => {
          receivedSystemContext = req.systemContext
          onEvent({ type: 'delta', text: '4' })
          return { text: '4', inputTokens: 30, outputTokens: 2 }
        }
      }
    ]

    const registry = new ProviderRegistry(db, secrets, mockAdapters)
    const orchestrator = new ConversationOrchestrator(
      db,
      registry,
      router,
      ledger,
      memoryEngine
    )

    const events: ChatStreamEvent[] = []
    const ack = await orchestrator.sendMessage(
      {
        threadId: thread.id,
        prompt: 'What is 2+2?',
        profile: 'smart_stretcher'
      },
      (e) => events.push(e)
    )
    await orchestrator.waitForRequest(ack.requestId)

    expect(events.some((e) => e.type === 'failover')).toBe(true)
    const done = events.find((e) => e.type === 'done')
    expect(done?.type).toBe('done')
    if (done?.type === 'done') {
      expect(done.message.providerId).toBe('free-github-models')
      expect(done.message.blocks.some((b) => b.type === 'switch_notice')).toBe(true)
    }

    // Shared memory and handoff state must be present in the secondary provider's system context
    expect(receivedSystemContext).toContain('Use strict TypeScript and SQLite WAL mode.')
    expect(receivedSystemContext).toContain('Thread Continuity Handoff')

    // Auto-titled thread from first prompt
    expect(db.getThread(thread.id)?.title).toBe('What is 2+2?')
  })

  it('emits handoffMarkdown and Web Tab suggestions when all providers are exhausted', async () => {
    const thread = db.createThread({ title: 'Exhausted Test' })

    const failingAdapter: ProviderAdapter = {
      providerId: 'free-github-models',
      kind: 'free_endpoint',
      vendor: 'github',
      checkAvailability: async () => ({
        ready: true,
        hasToken: true,
        cliInstalled: false,
        cliPath: null,
        statusMessage: 'Ready'
      }),
      streamTurn: async (req) => {
        throw new ProviderExecutionError('HTTP 429 rate limit exceeded', {
          providerId: 'free-github-models',
          modelKey: req.modelKey,
          httpStatus: 429,
          isQuotaError: true
        })
      }
    }

    const registry = new ProviderRegistry(db, secrets, [failingAdapter])
    const orchestrator = new ConversationOrchestrator(
      db,
      registry,
      router,
      ledger,
      memoryEngine
    )

    const events: ChatStreamEvent[] = []
    const ack = await orchestrator.sendMessage(
      {
        threadId: thread.id,
        prompt: 'Help me continue my project',
        profile: 'smart_stretcher'
      },
      (e) => events.push(e)
    )
    await orchestrator.waitForRequest(ack.requestId)

    const errEvent = events.find((e) => e.type === 'error')
    expect(errEvent?.type).toBe('error')
    if (errEvent?.type === 'error') {
      expect(errEvent.code).toBe('all_quotas_exhausted')
      expect(errEvent.handoffMarkdown).toContain('Switchboard Context Handoff')
      expect(errEvent.webFallbackSuggestions?.length).toBeGreaterThanOrEqual(3)
    }
  })

  it('continues using the fallback provider on subsequent prompts in the same chat after a failover', async () => {
    const thread = db.createThread({ title: 'Sticky Fallback Thread' })
    const calls: string[] = []

    const primaryAdapter: ProviderAdapter = {
      providerId: 'free-google-aistudio',
      kind: 'free_endpoint',
      vendor: 'google',
      checkAvailability: async () => ({
        ready: true,
        hasToken: true,
        cliInstalled: false,
        cliPath: null,
        statusMessage: 'Ready'
      }),
      streamTurn: async (req, onEvent) => {
        calls.push(req.providerId)
        if (calls.length === 1) {
          throw new ProviderExecutionError('Temporary timeout on primary provider', {
            providerId: 'free-google-aistudio',
            modelKey: req.modelKey,
            isUnavailable: true
          })
        }
        onEvent({ type: 'delta', text: 'Primary reply on fresh thread.' })
        return { text: 'Primary reply on fresh thread.', inputTokens: 10, outputTokens: 10 }
      }
    }

    const fallbackAdapter: ProviderAdapter = {
      providerId: 'free-github-models',
      kind: 'free_endpoint',
      vendor: 'github',
      checkAvailability: async () => ({
        ready: true,
        hasToken: true,
        cliInstalled: false,
        cliPath: null,
        statusMessage: 'Ready'
      }),
      streamTurn: async (req, onEvent) => {
        calls.push(req.providerId)
        const reply = `Fallback reply for: ${req.currentPrompt}`
        onEvent({ type: 'delta', text: reply })
        return { text: reply, inputTokens: 15, outputTokens: 15 }
      }
    }

    const registry = new ProviderRegistry(db, secrets, [primaryAdapter, fallbackAdapter])
    const orchestrator = new ConversationOrchestrator(
      db,
      registry,
      router,
      ledger,
      memoryEngine
    )

    // Turn 1: primary fails and falls back to free-github-models
    const ack1 = await orchestrator.sendMessage(
      { threadId: thread.id, prompt: 'Turn 1 question', profile: 'smart_stretcher' },
      () => {}
    )
    await orchestrator.waitForRequest(ack1.requestId)
    expect(calls).toEqual(['free-google-aistudio', 'free-github-models'])

    // Turn 2 in the same thread must go straight to free-github-models without retrying primary
    const ack2 = await orchestrator.sendMessage(
      { threadId: thread.id, prompt: 'Turn 2 follow-up', profile: 'smart_stretcher' },
      () => {}
    )
    await orchestrator.waitForRequest(ack2.requestId)
    expect(calls).toEqual([
      'free-google-aistudio',
      'free-github-models',
      'free-github-models'
    ])

    // Turn 3 in the same thread must STILL stay on free-github-models
    const ack3 = await orchestrator.sendMessage(
      { threadId: thread.id, prompt: 'Turn 3 follow-up', profile: 'smart_stretcher' },
      () => {}
    )
    await orchestrator.waitForRequest(ack3.requestId)
    expect(calls).toEqual([
      'free-google-aistudio',
      'free-github-models',
      'free-github-models',
      'free-github-models'
    ])

    // A brand-new thread should still start with the top-scored primary provider
    const freshThread = db.createThread({ title: 'Fresh Thread' })
    const ackFresh = await orchestrator.sendMessage(
      { threadId: freshThread.id, prompt: 'Hello', profile: 'smart_stretcher' },
      () => {}
    )
    await orchestrator.waitForRequest(ackFresh.requestId)
    expect(calls[calls.length - 1]).toBe('free-google-aistudio')
  })

  it('preprocesses inline and display LaTeX while ignoring code blocks and currency amounts', () => {
    const input = [
      'The formula is $a_n = a + (n-1)d$ and \\(b_n = 2n\\).',
      '',
      '$$a_{100} = 5 + (100-1)\\times 10$$',
      '',
      '\\[\\boxed{a_{100} = 995}\\]',
      '',
      'Prices from $5 to $10 or $5-$10 and \\$20 stay plain.',
      '```python',
      'cost = "$x + y$"',
      '```',
      'Inline code `$z$` stays code.'
    ].join('\n')

    const { markdown, tokens } = preprocessLatexMarkdown(input)
    expect(tokens).toEqual([
      { tex: 'a_n = a + (n-1)d', display: false },
      { tex: 'b_n = 2n', display: false },
      { tex: 'a_{100} = 5 + (100-1)\\times 10', display: true },
      { tex: '\\boxed{a_{100} = 995}', display: true }
    ])
    expect(markdown).toContain('`@@SWBMATH_I_0@@`')
    expect(markdown).toContain('`@@SWBMATH_D_2@@`')
    expect(markdown).toContain('Prices from $5 to $10 or $5-$10 and \\$20 stay plain.')
    expect(markdown).toContain('cost = "$x + y$"')
    expect(markdown).toContain('Inline code `$z$` stays code.')

    const rendered = katex.renderToString(tokens[2].tex, {
      displayMode: tokens[2].display,
      throwOnError: false
    })
    expect(rendered).toContain('class="katex-display"')
  })

  it('splits touching inline $...$$...$ math cleanly and prevents stray $$ from swallowing inline math', () => {
    const touching = preprocessLatexMarkdown(
      '$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$b^2-4ac=16>0$ and $a$$b$'
    )
    expect(touching.tokens).toEqual([
      { tex: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}', display: false },
      { tex: 'b^2-4ac=16>0', display: false },
      { tex: 'a', display: false },
      { tex: 'b', display: false }
    ])
    for (const tok of touching.tokens) {
      const html = katex.renderToString(tok.tex, {
        displayMode: tok.display,
        throwOnError: false,
        strict: 'ignore'
      })
      expect(html).not.toContain('katex-error')
    }

    const malformed = preprocessLatexMarkdown('Stray $$ before $a$ and $b$')
    expect(malformed.tokens).toEqual([
      { tex: 'a', display: false },
      { tex: 'b', display: false }
    ])
    expect(malformed.markdown).toContain('Stray $$ before')
  })

  it('executes temporary/incognito chat turns without persisting threads, messages, artifacts, or shared memory', async () => {
    db.insertMemory({
      scope: 'global',
      content: 'Secret persistent fact ORION-42',
      tags: ['secret'],
      pinned: true
    })

    let receivedTemporary: boolean | undefined
    let receivedSystemContext = ''
    let receivedRecentCount = -1

    const mockAdapter: ProviderAdapter = {
      providerId: 'free-google-aistudio',
      kind: 'free_endpoint',
      vendor: 'google',
      checkAvailability: async () => ({
        ready: true,
        hasToken: true,
        cliInstalled: false,
        cliPath: null,
        statusMessage: 'Ready'
      }),
      streamTurn: async (req, onEvent) => {
        receivedTemporary = req.temporary
        receivedSystemContext = req.systemContext
        receivedRecentCount = req.recentMessages.length
        onEvent({ type: 'delta', text: 'Ephemeral reply.\n```ts\nconst tmp = 1\n```' })
        return {
          text: 'Ephemeral reply.\n```ts\nconst tmp = 1\n```',
          inputTokens: 12,
          outputTokens: 8
        }
      }
    }

    const registry = new ProviderRegistry(db, secrets, [mockAdapter])
    const orchestrator = new ConversationOrchestrator(db, registry, router, ledger, memoryEngine)

    const events: ChatStreamEvent[] = []
    const ack = await orchestrator.sendMessage(
      {
        threadId: 'temp-session-1',
        prompt: 'Hello incognito',
        profile: 'smart_stretcher',
        temporary: true,
        ephemeralHistory: [
          { role: 'user', text: 'First hi' },
          { role: 'assistant', text: 'Hi back', providerId: 'free-google-aistudio', modelId: 'gemini-3.8-flash' }
        ]
      },
      (e) => events.push(e)
    )
    await orchestrator.waitForRequest(ack.requestId)

    expect(receivedTemporary).toBe(true)
    expect(receivedSystemContext).toBe('')
    expect(receivedRecentCount).toBe(2)

    const done = events.find((e) => e.type === 'done')
    expect(done?.type).toBe('done')
    if (done?.type === 'done') {
      expect(done.message.threadId).toBe('temp-session-1')
    }

    // Zero persistent SQLite writes for temporary chats
    expect(db.listThreads()).toHaveLength(0)
    expect(db.listMessages('temp-session-1')).toHaveLength(0)
    expect(db.listArtifactsByThread('temp-session-1')).toHaveLength(0)
  })
})
