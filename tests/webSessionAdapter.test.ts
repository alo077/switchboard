import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { ChatStreamEvent, WebSessionStatus, WebTabId } from '@shared/types'
import { ArtificialAnalysisService } from '../src/main/artificial-analysis/aaService'
import { SwitchboardDatabase } from '../src/main/db/database'
import { SharedMemoryEngine } from '../src/main/memory/memoryEngine'
import { ConversationOrchestrator } from '../src/main/orchestrator/conversationOrchestrator'
import { seedDefaultProviderCatalog } from '../src/main/providers/catalog'
import { ProviderRegistry } from '../src/main/providers/registry'
import { ProviderExecutionError, type ProviderStreamEvent } from '../src/main/providers/types'
import {
  buildAttachFilesScript,
  buildCheckAttachmentUploadScript,
  buildCheckComposerEmptyScript,
  buildClickStopScript,
  buildDiscoverModelsScript,
  buildFocusAndClearComposerScript,
  buildProbeScript,
  buildReadResponseScript,
  buildStartNewChatScript,
  buildStartTemporaryChatScript,
  buildSwitchModelScript,
  buildVerifyAndSubmitScript,
  buildWebBridgePrompt,
  cleanModelLabel,
  isSoftDowngradeNotice,
  matchModelAlias,
  parseDiscoveredModelOption,
  parseWebRateLimitText,
  SITE_DOM_PROFILES,
  stripTranscriptChrome
} from '../src/main/providers/web/siteProfiles'
import { syncDiscoveredWebModels } from '../src/main/providers/web/webModelSync'
import {
  WebSessionAdapter,
  type WebTabBridgeDriver,
  type WebTabThreadBinding
} from '../src/main/providers/web/webSessionAdapter'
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

interface TabSim {
  status: WebSessionStatus
  binding: WebTabThreadBinding | null
  existingResponses: string[]
  modelSwitchBehavior: 'already_selected' | 'switched' | 'locked_plan'
  lockedModels?: Set<string>
  replyChunks: string[]
  failWithRateLimit?: string
  failWithChallenge?: boolean
  failWithLogin?: boolean
  insertedTexts: string[]
  startedNewChatCount: number
  switchedToModels: string[]
}

function createFakeDriver(sims: Record<WebTabId, TabSim>): WebTabBridgeDriver {
  const pollCounters = new Map<WebTabId, number>()

  return {
    getTabStatus: (tabId) => sims[tabId].status,
    ensureTabReadyForBridge: async () => {},
    releaseTabAfterBridge: () => {},
    executeScript: async (tabId, script) => {
      const sim = sims[tabId]
      // 1) buildProbeScript
      if (script.includes('responseCount') && script.includes('availableModels')) {
        if (sim.failWithChallenge) {
          return {
            state: 'challenge_required',
            url: sim.status.url,
            detectedModel: null,
            availableModels: [],
            rateLimitText: null,
            responseCount: 0,
            latestText: '',
            isGenerating: false
          } as never
        }
        if (sim.failWithLogin) {
          return {
            state: 'login_required',
            url: 'https://claude.ai/login',
            detectedModel: null,
            availableModels: [],
            rateLimitText: null,
            responseCount: 0,
            latestText: '',
            isGenerating: false
          } as never
        }
        if (sim.failWithRateLimit) {
          return {
            state: 'rate_limited',
            url: sim.status.url,
            detectedModel: sim.status.detectedModel,
            availableModels: sim.status.availableModels,
            rateLimitText: sim.failWithRateLimit,
            responseCount: sim.existingResponses.length,
            latestText: sim.existingResponses[sim.existingResponses.length - 1] ?? '',
            isGenerating: false
          } as never
        }
        return {
          state: sim.status.state,
          url: sim.status.url,
          detectedModel: sim.status.detectedModel,
          availableModels: sim.status.availableModels,
          rateLimitText: null,
          responseCount: sim.existingResponses.length,
          latestText: sim.existingResponses[sim.existingResponses.length - 1] ?? '',
          isGenerating: false
        } as never
      }

      // 2) buildStartNewChatScript
      if (script.includes('fallbackUrl')) {
        sim.startedNewChatCount += 1
        sim.existingResponses = []
        pollCounters.set(tabId, 0)
        return { clicked: true, fallbackUrl: sim.status.url } as never
      }

      // 3) buildSwitchModelScript
      if (script.includes('picker_not_present')) {
        const aliasesMatch = script.match(/const aliases = (\[.*?\]);/)
        const aliases = aliasesMatch ? (JSON.parse(aliasesMatch[1]) as string[]) : []
        const isLocked =
          sim.modelSwitchBehavior === 'locked_plan' ||
          Boolean(
            sim.lockedModels && [...sim.lockedModels].some((m) => aliases.some((a) => m.includes(a)))
          )
        if (isLocked) {
          return {
            status: 'locked_plan',
            activeLabel: sim.status.detectedModel,
            availableOptions: sim.status.availableModels,
            reason: `Model locked on ${tabId}`
          } as never
        }
        const label = aliases[0] ?? 'Selected Model'
        sim.switchedToModels.push(label)
        sim.status.detectedModel = label
        pollCounters.set(tabId, 0)
        return {
          status: sim.modelSwitchBehavior,
          activeLabel: label,
          availableOptions: sim.status.availableModels
        } as never
      }

      // 4) buildFocusAndClearComposerScript
      if (script.includes('selectNodeContents')) {
        return { ok: true, isTextarea: false } as never
      }

      // 5) buildVerifyAndSubmitScript
      if (script.includes('needsEnterKey')) {
        return {
          composerFound: true,
          hasText: sim.insertedTexts.length > 0,
          submitted: true,
          needsEnterKey: false
        } as never
      }

      // 6) buildReadResponseScript
      if (script.includes('// read_response')) {
        const count = (pollCounters.get(tabId) ?? 0) + 1
        pollCounters.set(tabId, count)
        const maxChunks = sim.replyChunks.length
        const sliceIdx = Math.min(count, maxChunks)
        const latestMarkdown = sim.replyChunks.slice(0, sliceIdx).join('')
        return {
          state: 'ready',
          url: `${sim.status.url}/chat/mock`,
          rateLimitText: null,
          responseCount: sim.existingResponses.length + 1,
          latestMarkdown,
          isGenerating: count < maxChunks
        } as never
      }

      return {} as never
    },
    insertText: async (tabId, text) => {
      sims[tabId].insertedTexts.push(text)
    },
    pressKey: async () => {},
    navigateToUrl: async () => {},
    withTabLock: async (_tabId, fn) => fn(),
    getThreadBinding: (tabId) => sims[tabId].binding,
    setThreadBinding: (tabId, binding) => {
      sims[tabId].binding = binding
    },
    reportBridgeStatus: (tabId, patch) => {
      sims[tabId].status = { ...sims[tabId].status, ...patch }
    }
  }
}

function makeDefaultSims(): Record<WebTabId, TabSim> {
  return {
    'web-claude': {
      status: {
        tabId: 'web-claude',
        displayName: 'Claude.ai',
        url: 'https://claude.ai',
        loaded: true,
        state: 'ready',
        detectedModel: 'Sonnet 4.5',
        availableModels: ['Opus 4.5', 'Sonnet 4.5', 'Haiku 4.5'],
        statusMessage: 'Connected',
        checkedAt: Date.now()
      },
      binding: null,
      existingResponses: [],
      modelSwitchBehavior: 'switched',
      replyChunks: ['Hello ', 'from ', 'Claude Web!'],
      insertedTexts: [],
      startedNewChatCount: 0,
      switchedToModels: []
    },
    'web-chatgpt': {
      status: {
        tabId: 'web-chatgpt',
        displayName: 'ChatGPT Web',
        url: 'https://chatgpt.com',
        loaded: true,
        state: 'ready',
        detectedModel: 'GPT-6.2 Sol',
        availableModels: ['GPT-6.2 Astra', 'GPT-6.2 Sol', 'GPT-6 Luna'],
        statusMessage: 'Connected',
        checkedAt: Date.now()
      },
      binding: null,
      existingResponses: [],
      modelSwitchBehavior: 'switched',
      replyChunks: ['Continuation ', 'from ChatGPT Web!'],
      insertedTexts: [],
      startedNewChatCount: 0,
      switchedToModels: []
    },
    'web-gemini': {
      status: {
        tabId: 'web-gemini',
        displayName: 'Gemini Web',
        url: 'https://gemini.google.com',
        loaded: true,
        state: 'ready',
        detectedModel: '2.5 Flash',
        availableModels: ['2.5 Pro', '2.5 Flash'],
        statusMessage: 'Connected',
        checkedAt: Date.now()
      },
      binding: null,
      existingResponses: [],
      modelSwitchBehavior: 'switched',
      replyChunks: ['Reply from Gemini Web!'],
      insertedTexts: [],
      startedNewChatCount: 0,
      switchedToModels: []
    }
  }
}

describe('Live Web Chat Bridge & Per-Platform Model Switching', () => {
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

  it('builds plain prompt for same-platform turns and full handoff when switching platforms', () => {
    const plain = buildWebBridgePrompt(
      {
        threadId: 't1',
        providerId: 'web-claude',
        modelId: 'claude-sonnet-5-5',
        modelKey: 'web-claude:claude-sonnet-5-5',
        systemContext: '',
        recentMessages: [],
        currentPrompt: 'Explain React fiber.',
        signal: new AbortController().signal
      },
      { isSameConversation: false }
    )
    expect(plain).toBe('Explain React fiber.')

    const samePlatform = buildWebBridgePrompt(
      {
        threadId: 't1',
        providerId: 'web-claude',
        modelId: 'claude-sonnet-5-5',
        modelKey: 'web-claude:claude-sonnet-5-5',
        systemContext: '[Pinned Shared Memories]\n- Prefer TypeScript',
        recentMessages: [
          {
            id: 'm1',
            threadId: 't1',
            role: 'user',
            blocks: [{ type: 'text', text: 'Earlier prompt' }],
            providerId: null,
            modelId: null,
            routingReason: null,
            inputTokens: 4,
            outputTokens: 0,
            createdAt: 1
          }
        ],
        currentPrompt: 'Now add unit tests.',
        signal: new AbortController().signal
      },
      { isSameConversation: true }
    )
    expect(samePlatform).toBe('Now add unit tests.')

    const crossPlatform = buildWebBridgePrompt(
      {
        threadId: 't1',
        providerId: 'web-chatgpt',
        modelId: 'gpt-6.2-sol',
        modelKey: 'web-chatgpt:gpt-6.2-sol',
        systemContext: '[Thread Continuity Handoff]\nGoal: Build auth module',
        recentMessages: [
          {
            id: 'm2',
            threadId: 't1',
            role: 'assistant',
            blocks: [{ type: 'text', text: 'Drafted schema.' }],
            providerId: 'web-claude',
            modelId: 'claude-sonnet-5-5',
            routingReason: null,
            inputTokens: 10,
            outputTokens: 5,
            createdAt: 2
          }
        ],
        currentPrompt: 'Continue implementation.',
        signal: new AbortController().signal
      },
      { isSameConversation: false }
    )
    expect(crossPlatform).toContain('[Switchboard Shared Context]')
    expect(crossPlatform).toContain('Build auth module')
    expect(crossPlatform).toContain('[Recent Conversation Before Handoff]')
    expect(crossPlatform).toContain('[Current Request]\nContinue implementation.')

    expect(parseWebRateLimitText("You've reached your usage limit until 5:00 PM")).toBe(true)
    expect(parseWebRateLimitText('Here is your TypeScript snippet')).toBe(false)
    expect(matchModelAlias('Claude 4.5 Haiku', ['haiku 4.5', 'haiku'])).toBe(true)
  })

  it('switches models within a platform, streams incremental deltas, and binds thread', async () => {
    const sims = makeDefaultSims()
    const driver = createFakeDriver(sims)
    const adapter = new WebSessionAdapter('web-claude', 'anthropic', driver, {
      pollIntervalMs: 5,
      stablePollsRequired: 2
    })

    const deltas: string[] = []
    const res1 = await adapter.streamTurn(
      {
        threadId: 'thread-1',
        providerId: 'web-claude',
        modelId: 'claude-haiku-5-5',
        modelKey: 'web-claude:claude-haiku-5-5',
        systemContext: '',
        recentMessages: [],
        currentPrompt: 'Say hello',
        signal: new AbortController().signal
      },
      (ev) => {
        if (ev.type === 'delta') deltas.push(ev.text)
      }
    )

    expect(sims['web-claude'].switchedToModels[0]).toContain('haiku')
    expect(deltas.join('')).toBe('Hello from Claude Web!')
    expect(res1.text).toBe('Hello from Claude Web!')
    expect(sims['web-claude'].binding?.threadId).toBe('thread-1')

    // Switching to another thread when prior responses exist starts a new chat
    sims['web-claude'].existingResponses = ['Hello from Claude Web!']
    await adapter.streamTurn(
      {
        threadId: 'thread-2',
        providerId: 'web-claude',
        modelId: 'claude-sonnet-5-5',
        modelKey: 'web-claude:claude-sonnet-5-5',
        systemContext: '',
        recentMessages: [],
        currentPrompt: 'Fresh thread question',
        signal: new AbortController().signal
      },
      () => {}
    )
    expect(sims['web-claude'].startedNewChatCount).toBe(1)
  })

  it('auto-fails over across web platforms on rate limit and preserves Shared Memory Handoff', async () => {
    const sims = makeDefaultSims()
    sims['web-claude'].failWithRateLimit = 'You have reached your free Claude usage limit. Resets in 2 hours.'
    const driver = createFakeDriver(sims)

    const adapters = [
      new WebSessionAdapter('web-claude', 'anthropic', driver, {
        pollIntervalMs: 5,
        stablePollsRequired: 2
      }),
      new WebSessionAdapter('web-chatgpt', 'openai', driver, {
        pollIntervalMs: 5,
        stablePollsRequired: 2
      }),
      new WebSessionAdapter('web-gemini', 'google', driver, {
        pollIntervalMs: 5,
        stablePollsRequired: 2
      })
    ]

    const registry = new ProviderRegistry(db, secrets, adapters, driver)
    const orchestrator = new ConversationOrchestrator(db, registry, router, ledger, memoryEngine)

    const thread = db.createThread({ title: 'Web Failover Thread' })
    db.insertMemory({
      scope: 'global',
      content: 'Always use strict TypeScript interfaces.',
      tags: ['typescript'],
      pinned: true
    })

    const events: ChatStreamEvent[] = []
    const ack = await orchestrator.sendMessage(
      {
        threadId: thread.id,
        prompt: 'Write a hello world helper',
        profile: 'manual_pin',
        pinnedModelKey: 'web-claude:claude-sonnet-5-5'
      },
      (e) => events.push(e)
    )
    await orchestrator.waitForRequest(ack.requestId)

    expect(events.some((e) => e.type === 'failover' && e.fromModelKey === 'web-claude:claude-sonnet-5-5')).toBe(
      true
    )
    const done = events.find((e) => e.type === 'done')
    expect(done?.type).toBe('done')
    if (done?.type === 'done') {
      expect(done.message.providerId).not.toBe('web-claude')
      expect(done.message.blocks.some((b) => b.type === 'switch_notice')).toBe(true)
    }

    const fallbackProvider = done?.type === 'done' ? (done.message.providerId as WebTabId) : 'web-gemini'
    expect(sims[fallbackProvider].insertedTexts[0]).toContain('Always use strict TypeScript interfaces.')
    expect(sims[fallbackProvider].insertedTexts[0]).toContain('Write a hello world helper')
  })

  it('fails over when a plan-locked model is encountered on a platform', async () => {
    const sims = makeDefaultSims()
    sims['web-claude'].lockedModels = new Set(['opus 4.5'])
    const driver = createFakeDriver(sims)
    const adapter = new WebSessionAdapter('web-claude', 'anthropic', driver, {
      pollIntervalMs: 5,
      stablePollsRequired: 2
    })

    await expect(
      adapter.streamTurn(
        {
          threadId: 't-locked',
          providerId: 'web-claude',
          modelId: 'claude-opus-5-5',
          modelKey: 'web-claude:claude-opus-5-5',
          systemContext: '',
          recentMessages: [],
          currentPrompt: 'Hard task',
          signal: new AbortController().signal
        },
        () => {}
      )
    ).rejects.toMatchObject({
      name: 'ProviderExecutionError',
      isUnavailable: true
    } satisfies Partial<ProviderExecutionError>)
  })

  it('halts immediately on challenge_required or login_required without retry/bypass and exposes actionTabId', async () => {
    const sims = makeDefaultSims()
    sims['web-claude'].failWithChallenge = true
    sims['web-chatgpt'].failWithLogin = true
    sims['web-gemini'].status.state = 'not_loaded'
    const driver = createFakeDriver(sims)

    const registry = new ProviderRegistry(
      db,
      secrets,
      [
        new WebSessionAdapter('web-claude', 'anthropic', driver, { pollIntervalMs: 5 }),
        new WebSessionAdapter('web-chatgpt', 'openai', driver, { pollIntervalMs: 5 }),
        new WebSessionAdapter('web-gemini', 'google', driver, { pollIntervalMs: 5 })
      ],
      driver
    )
    const orchestrator = new ConversationOrchestrator(db, registry, router, ledger, memoryEngine)
    const thread = db.createThread({ title: 'Challenge Guard' })

    const events: ChatStreamEvent[] = []
    const ack = await orchestrator.sendMessage(
      {
        threadId: thread.id,
        prompt: 'Hi',
        profile: 'smart_stretcher'
      },
      (e) => events.push(e)
    )
    await orchestrator.waitForRequest(ack.requestId)

    // Claude was checked and failed cleanly with zero prompt injection attempted
    expect(sims['web-claude'].insertedTexts).toHaveLength(0)
    const errEvent = events.find((e) => e.type === 'error')
    expect(errEvent?.type).toBe('error')
    if (errEvent?.type === 'error') {
      expect(errEvent.actionTabId).toBeDefined()
    }
  })

  it('routes across all web platforms & per-platform models using Artificial Analysis benchmarks', () => {
    // Disable non-web providers to isolate web model AA routing
    for (const p of db.listProviders()) {
      if (p.kind !== 'web_tab') {
        db.setProviderEnabled(p.id, false)
      }
    }

    const fast = router.selectRoute({
      prompt: 'Quick translation of hello',
      profile: 'fastest',
      includeWebTabs: true
    })
    expect(fast.selected?.providerKind).toBe('web_tab')
    expect(fast.selected?.modelId).toBe('gpt-6-luna')

    const maxIntel = router.selectRoute({
      prompt: 'Solve a complex systems architecture problem.',
      profile: 'max_intelligence',
      includeWebTabs: true
    })
    expect(maxIntel.selected?.modelKey).toBe('web-claude:claude-fable-5-2')

    const pinnedChatGpt = router.selectRoute({
      prompt: 'Draft SQL queries',
      profile: 'manual_pin',
      pinnedModelKey: 'web-chatgpt:gpt-6.2-sol',
      includeWebTabs: true
    })
    expect(pinnedChatGpt.selected?.modelKey).toBe('web-chatgpt:gpt-6.2-sol')
  })

  it('cleans icon ligatures and extracts real model names from mode+subtitle dropdown options', () => {
    expect(cleanModelLabel('Gemini 4 Hydrogen\nkeyboard_arrow_down')).toBe('Gemini 4 Hydrogen')
    expect(cleanModelLabel('expand_more\nFast\ncheck_circle')).toBe('Fast')

    const fastHydrogen = parseDiscoveredModelOption(
      ['Fast', 'Answers quickly with Gemini 4 Hydrogen', 'keyboard_arrow_down'],
      false,
      true
    )
    expect(fastHydrogen).not.toBeNull()
    expect(fastHydrogen?.label).toBe('Gemini 4 Hydrogen (Fast)')
    expect(fastHydrogen?.rawTitle).toBe('Fast')
    expect(fastHydrogen?.matchAliases).toContain('gemini 4 hydrogen')
    expect(fastHydrogen?.matchAliases).toContain('fast')

    // Filters non-model menu actions cleanly
    expect(parseDiscoveredModelOption(['Upgrade to Pro'], false, false)).toBeNull()
    expect(parseDiscoveredModelOption(['Settings'], false, false)).toBeNull()
  })

  it('syncs discovered live models into SQLite and preserves existing models on empty discovery', () => {
    const aaService = new ArtificialAnalysisService(db, secrets)
    const beforeGemini = db.listProviderModels().filter((m) => m.providerId === 'web-gemini')
    expect(beforeGemini.some((m) => m.modelKey === 'web-gemini:gemini-4-hydrogen')).toBe(true)

    // Simulate legacy pre-v2 DB upgrade retiring gpt-4.1-mini
    db.setRawAppSetting('catalog:seedVersion', JSON.stringify(1))
    db.upsertProviderModel({
      modelKey: 'web-chatgpt:gpt-4.1-mini',
      providerId: 'web-chatgpt',
      modelId: 'gpt-4.1-mini',
      displayName: 'GPT-4.1 mini (ChatGPT Web)',
      contextWindow: 128000,
      supportsTools: false,
      supportsVision: true,
      costTier: 'free_generous',
      status: 'healthy',
      cooldownUntil: null,
      rpmLimit: 20,
      rpdLimit: 150
    })
    seedDefaultProviderCatalog(db)
    const chatGptKeys = db
      .listProviderModels()
      .filter((m) => m.providerId === 'web-chatgpt')
      .map((m) => m.modelKey)
    expect(chatGptKeys).not.toContain('web-chatgpt:gpt-4.1-mini')
    expect(chatGptKeys).toContain('web-chatgpt:gpt-6-luna')

    // Empty discovery must never wipe catalog rows
    const emptySync = syncDiscoveredWebModels(db, aaService, 'web-gemini', [])
    expect(emptySync.syncedModels).toHaveLength(0)
    expect(db.listProviderModels().filter((m) => m.providerId === 'web-gemini').length).toBe(
      beforeGemini.length
    )

    const liveSync = syncDiscoveredWebModels(db, aaService, 'web-gemini', [
      {
        label: 'Gemini 4 Hydrogen',
        rawTitle: 'Gemini 4 Hydrogen',
        subtitle: null,
        matchAliases: ['gemini 4 hydrogen', 'hydrogen'],
        locked: false,
        selected: true
      },
      {
        label: 'Gemini Ultra Locked',
        rawTitle: 'Gemini Ultra Locked',
        subtitle: 'Upgrade plan',
        matchAliases: ['gemini ultra locked'],
        locked: true,
        selected: false
      }
    ])

    expect(liveSync.syncedModels).toHaveLength(1)
    expect(liveSync.syncedModels[0]?.modelKey).toBe('web-gemini:gemini-4-hydrogen')
    expect(liveSync.syncedModels[0]?.modelId).toBe('Gemini 4 Hydrogen')

    // Persisted alias map inside providers.config_json
    const geminiProvider = db.listProviders().find((p) => p.id === 'web-gemini')
    expect(geminiProvider?.configJson).toContain('Gemini 4 Hydrogen')
  })

  it('reports actual live model via model_confirmed and persists actual modelId when site runs a different model', async () => {
    const sims = makeDefaultSims()
    sims['web-gemini'].status.detectedModel = 'Gemini 4 Hydrogen'
    sims['web-gemini'].status.availableModels = ['Gemini 4 Hydrogen']

    // Simulate picker reporting not_found for requested gemini-2.5-flash while live site runs Gemini 4 Hydrogen
    const baseDriver = createFakeDriver(sims)
    const liveOverrideDriver: WebTabBridgeDriver = {
      ...baseDriver,
      executeScript: async (tabId, script) => {
        if (tabId === 'web-gemini' && script.includes('picker_not_present')) {
          return {
            status: 'not_found',
            activeLabel: 'Gemini 4 Hydrogen',
            availableOptions: ['Gemini 4 Hydrogen'],
            rawOptions: [{ lines: ['Gemini 4 Hydrogen'], locked: false, selected: true }]
          } as never
        }
        return baseDriver.executeScript(tabId, script)
      }
    }

    const registry = new ProviderRegistry(
      db,
      secrets,
      [
        new WebSessionAdapter('web-gemini', 'google', liveOverrideDriver, {
          pollIntervalMs: 5,
          stablePollsRequired: 2
        })
      ],
      liveOverrideDriver
    )

    const orchestrator = new ConversationOrchestrator(db, registry, router, ledger, memoryEngine)
    const thread = db.createThread({ title: 'Actual Model Truth Test' })

    const events: ChatStreamEvent[] = []
    const ack = await orchestrator.sendMessage(
      {
        threadId: thread.id,
        prompt: 'What model are you?',
        profile: 'manual_pin',
        pinnedModelKey: 'web-gemini:gemini-4-neon'
      },
      (e) => events.push(e)
    )
    await orchestrator.waitForRequest(ack.requestId)

    const confirmedEvent = events.find((e) => e.type === 'model_confirmed')
    expect(confirmedEvent?.type).toBe('model_confirmed')
    if (confirmedEvent?.type === 'model_confirmed') {
      expect(confirmedEvent.modelId).toBe('Gemini 4 Hydrogen')
      expect(confirmedEvent.displayName).toContain('Gemini 4 Hydrogen')
      expect(confirmedEvent.note).toContain('Gemini 4 Hydrogen')
    }

    const doneEvent = events.find((e) => e.type === 'done')
    expect(doneEvent?.type).toBe('done')
    if (doneEvent?.type === 'done') {
      expect(doneEvent.message.modelId).toBe('Gemini 4 Hydrogen')
      expect(doneEvent.message.routingReason).toContain('Gemini 4 Hydrogen')
    }
  })

  it('distinguishes soft Free-tier model downgrade banners from hard rate-limit blocks and prevents false stop selector matches', () => {
    expect(
      isSoftDowngradeNotice(
        "You've reached your Free plan limit for GPT-5. Responses will use another model until it resets."
      )
    ).toBe(true)
    expect(
      parseWebRateLimitText(
        "You've reached your Free plan limit for GPT-5. Responses will use another model until it resets."
      )
    ).toBe(false)

    expect(isSoftDowngradeNotice('You have reached your usage limit. Try again in 3 hours.')).toBe(
      false
    )
    expect(parseWebRateLimitText('You have reached your usage limit. Try again in 3 hours.')).toBe(
      true
    )

    // Ensure none of the stopButtonSelectors use loose aria-label*="Stop" that matches "Download Desktop app"
    for (const profile of Object.values(SITE_DOM_PROFILES)) {
      expect(profile.stopButtonSelectors).not.toContain('button[aria-label*="Stop" i]')
    }
  })

  it('captures ChatGPT answer without failing over to Claude across SPA count drops or transient banners', async () => {
    const sims = makeDefaultSims()
    const baseDriver = createFakeDriver(sims)
    let probeCalls = 0
    let readCalls = 0

    const spaDriver: WebTabBridgeDriver = {
      ...baseDriver,
      executeScript: async (tabId, script) => {
        if (tabId === 'web-chatgpt') {
          if (script.includes('responseCount') && script.includes('availableModels')) {
            probeCalls += 1
            // Probe returns responseCount=2 (stale before submit), but drops to 0 right as SPA clears
            return {
              state: 'ready',
              url: 'https://chatgpt.com/',
              detectedModel: 'GPT-5',
              availableModels: ['GPT-5'],
              rateLimitText: null,
              responseCount: probeCalls === 1 ? 2 : 0,
              latestText: '',
              isGenerating: false
            } as never
          }
          if (script.includes('// read_response')) {
            readCalls += 1
            if (readCalls === 1) {
              // Simulate a 1-tick SPA transition where composer briefly unmounts without auth host URL
              return {
                state: 'login_required',
                url: 'https://chatgpt.com/c/new-chat-uuid',
                rateLimitText: null,
                responseCount: 0,
                latestMarkdown: '',
                isGenerating: false,
                detectedModel: null,
                responseModel: null
              } as never
            }
            if (readCalls === 2) {
              // Simulate responseCount temporarily 0 while new turn mounts
              return {
                state: 'ready',
                url: 'https://chatgpt.com/c/new-chat-uuid',
                rateLimitText: null,
                responseCount: 0,
                latestMarkdown: '',
                isGenerating: true,
                detectedModel: 'GPT-5',
                responseModel: null
              } as never
            }
            // Response arrives with rateLimitText present alongside a live completed answer
            return {
              state: 'rate_limited',
              url: 'https://chatgpt.com/c/new-chat-uuid',
              rateLimitText: 'You hit the Free plan limit for GPT-5.',
              responseCount: 1,
              latestMarkdown: 'ChatGPT answered this cleanly.',
              isGenerating: false,
              detectedModel: 'GPT-5',
              responseModel: 'gpt-4o-mini'
            } as never
          }
        }
        return baseDriver.executeScript(tabId, script)
      }
    }

    const registry = new ProviderRegistry(
      db,
      secrets,
      [
        new WebSessionAdapter('web-chatgpt', 'openai', spaDriver, {
          pollIntervalMs: 5,
          stablePollsRequired: 2
        }),
        new WebSessionAdapter('web-claude', 'anthropic', spaDriver, {
          pollIntervalMs: 5,
          stablePollsRequired: 2
        })
      ],
      spaDriver
    )

    const orchestrator = new ConversationOrchestrator(db, registry, router, ledger, memoryEngine)
    const thread = db.createThread({ title: 'ChatGPT SPA Continuity' })
    const events: ChatStreamEvent[] = []
    const ack = await orchestrator.sendMessage(
      {
        threadId: thread.id,
        prompt: 'What is 2+2?',
        profile: 'manual_pin',
        pinnedModelKey: 'web-chatgpt:gpt-6.2-sol'
      },
      (e) => events.push(e)
    )
    await orchestrator.waitForRequest(ack.requestId)

    // Must NOT fail over to Claude when ChatGPT answered
    expect(events.some((e) => e.type === 'failover')).toBe(false)
    expect(sims['web-claude'].insertedTexts).toHaveLength(0)

    const done = events.find((e) => e.type === 'done')
    expect(done?.type).toBe('done')
    if (done?.type === 'done') {
      expect(done.message.providerId).toBe('web-chatgpt')
      expect(done.message.blocks.some((b) => b.type === 'text' && b.text.includes('ChatGPT answered this cleanly.'))).toBe(true)
    }
  })

  it('completes cleanly via quiescence safeguard if generating indicator stays stuck after text stabilizes', async () => {
    const sims = makeDefaultSims()
    const baseDriver = createFakeDriver(sims)
    const stuckDriver: WebTabBridgeDriver = {
      ...baseDriver,
      executeScript: async (tabId, script) => {
        if (tabId === 'web-chatgpt' && script.includes('// read_response')) {
          return {
            state: 'ready',
            url: 'https://chatgpt.com/c/stuck-indicator',
            rateLimitText: null,
            responseCount: 1,
            latestMarkdown: 'Complete answer even though stop button remained visible.',
            isGenerating: true,
            detectedModel: 'GPT-5',
            responseModel: 'gpt-5'
          } as never
        }
        return baseDriver.executeScript(tabId, script)
      }
    }

    const adapter = new WebSessionAdapter('web-chatgpt', 'openai', stuckDriver, {
      pollIntervalMs: 10,
      stablePollsRequired: 3,
      stuckGeneratingTimeoutMs: 45,
      totalTimeoutMs: 500
    })

    const result = await adapter.streamTurn(
      {
        threadId: 't-quiesce',
        providerId: 'web-chatgpt',
        modelId: 'gpt-6.2-sol',
        modelKey: 'web-chatgpt:gpt-6.2-sol',
        systemContext: '',
        recentMessages: [],
        currentPrompt: 'Test quiescence',
        signal: new AbortController().signal
      },
      () => {}
    )

    expect(result.text).toBe('Complete answer even though stop button remained visible.')
  })

  it('does not treat an empty new assistant turn as a reply and fails fast instead of hanging', async () => {
    const sims = makeDefaultSims()
    const baseDriver = createFakeDriver(sims)
    const emptyTurnDriver: WebTabBridgeDriver = {
      ...baseDriver,
      executeScript: async (tabId, script) => {
        if (tabId === 'web-chatgpt' && script.includes('// read_response')) {
          return {
            state: 'ready',
            url: 'https://chatgpt.com/c/empty',
            rateLimitText: null,
            responseCount: 1,
            latestMarkdown: '',
            isGenerating: false,
            detectedModel: 'GPT-5',
            responseModel: null
          } as never
        }
        return baseDriver.executeScript(tabId, script)
      }
    }

    const adapter = new WebSessionAdapter('web-chatgpt', 'openai', emptyTurnDriver, {
      pollIntervalMs: 5,
      firstTokenTimeoutMs: 80,
      totalTimeoutMs: 5000
    })

    const started = Date.now()
    await expect(
      adapter.streamTurn(
        {
          threadId: 't-empty',
          providerId: 'web-chatgpt',
          modelId: 'gpt-6.2-sol',
          modelKey: 'web-chatgpt:gpt-6.2-sol',
          systemContext: '',
          recentMessages: [],
          currentPrompt: 'Hello',
          signal: new AbortController().signal
        },
        () => {}
      )
    ).rejects.toMatchObject({ name: 'ProviderExecutionError', isUnavailable: true })
    expect(Date.now() - started).toBeLessThan(2000)
  })

  it('emits live bridge_status events and forwards them through the orchestrator', async () => {
    const sims = makeDefaultSims()
    const driver = createFakeDriver(sims)
    const registry = new ProviderRegistry(
      db,
      secrets,
      [
        new WebSessionAdapter('web-claude', 'anthropic', driver, {
          pollIntervalMs: 5,
          stablePollsRequired: 2
        })
      ],
      driver
    )
    const orchestrator = new ConversationOrchestrator(db, registry, router, ledger, memoryEngine)
    const thread = db.createThread({ title: 'Bridge status' })
    const events: ChatStreamEvent[] = []
    const ack = await orchestrator.sendMessage(
      {
        threadId: thread.id,
        prompt: 'Status please',
        profile: 'manual_pin',
        pinnedModelKey: 'web-claude:claude-sonnet-5-5'
      },
      (e) => events.push(e)
    )
    await orchestrator.waitForRequest(ack.requestId)

    const statuses = events.filter((e) => e.type === 'bridge_status')
    expect(statuses.length).toBeGreaterThanOrEqual(3)
    expect(events.some((e) => e.type === 'done')).toBe(true)
  })

  it('presses Return when the prompt is still sitting in the composer after clicking send', async () => {
    const sims = makeDefaultSims()
    const baseDriver = createFakeDriver(sims)
    const keys: string[] = []
    const stickyDriver: WebTabBridgeDriver = {
      ...baseDriver,
      pressKey: async (_tabId, key) => {
        keys.push(key)
      },
      executeScript: async (tabId, script) => {
        if (script.includes('empty: !value.trim()')) {
          return { found: true, empty: false } as never
        }
        if (script.includes('needsEnterKey')) {
          return {
            composerFound: true,
            hasText: true,
            submitted: true,
            needsEnterKey: false,
            composerCleared: false
          } as never
        }
        return baseDriver.executeScript(tabId, script)
      }
    }
    const adapter = new WebSessionAdapter('web-claude', 'anthropic', stickyDriver, {
      pollIntervalMs: 5,
      stablePollsRequired: 2
    })
    await adapter.streamTurn(
      {
        threadId: 't-sticky',
        providerId: 'web-claude',
        modelId: 'claude-sonnet-5-5',
        modelKey: 'web-claude:claude-sonnet-5-5',
        systemContext: '',
        recentMessages: [],
        currentPrompt: 'Stuck in box',
        signal: new AbortController().signal
      },
      () => {}
    )
    expect(keys).toContain('Return')
  })

  it('strips leading speaker chrome and trailing timestamp chrome from captured transcripts', () => {
    expect(
      stripTranscriptChrome(
        'Claude responded: The largest lake in the world by area is the Caspian Sea.\n\njust nowjust now'
      )
    ).toBe('The largest lake in the world by area is the Caspian Sea.')
    expect(stripTranscriptChrome('ChatGPT responded: Caspian Sea\njust now')).toBe('Caspian Sea')
    expect(stripTranscriptChrome('Plain technical reply with no chrome')).toBe(
      'Plain technical reply with no chrome'
    )
  })

  it('does not treat generic ChatGPT header dropdown menus as the model picker', () => {
    const selectors = SITE_DOM_PROFILES['web-chatgpt'].modelPickerButtonSelectors
    expect(selectors).not.toContain('header button[aria-haspopup="menu"]')
    expect(selectors).not.toContain('header button[aria-haspopup="listbox"]')
  })

  it('accepts an anchor-matched ChatGPT reply when primary turn selectors report responseCount=0', async () => {
    const sims = makeDefaultSims()
    const baseDriver = createFakeDriver(sims)
    let readCount = 0
    let seenAnchoredScript = false
    const anchorDriver: WebTabBridgeDriver = {
      ...baseDriver,
      executeScript: async (tabId, script) => {
        if (script.includes('// read_response')) {
          readCount += 1
          if (script.includes('what is the largest lake in the world')) {
            seenAnchoredScript = true
          }
          return {
            state: 'ready',
            url: 'https://chatgpt.com/c/test-thread',
            rateLimitText: null,
            responseCount: 0,
            latestMarkdown:
              readCount >= 2
                ? 'The **Caspian Sea** is the largest lake in the world by surface area.'
                : '',
            isGenerating: false,
            detectedModel: null,
            responseModel: null,
            anchorMatched: readCount >= 2,
            diagnostics: { articlesCount: 0, markdownCount: 0, hasComposer: true }
          } as never
        }
        return baseDriver.executeScript(tabId, script)
      }
    }

    const adapter = new WebSessionAdapter('web-chatgpt', 'openai', anchorDriver, {
      pollIntervalMs: 5,
      stablePollsRequired: 2
    })
    const events: ProviderStreamEvent[] = []
    const res = await adapter.streamTurn(
      {
        threadId: 't-anchor',
        providerId: 'web-chatgpt',
        modelId: 'gpt-5-3-instant',
        modelKey: 'web-chatgpt:gpt-5-3-instant',
        systemContext: '',
        recentMessages: [],
        currentPrompt: '  what is the largest lake in the world  ',
        signal: new AbortController().signal
      },
      (e) => events.push(e)
    )

    expect(seenAnchoredScript).toBe(true)
    expect(res.text).toContain('Caspian Sea')
    expect(events.some((e) => e.type === 'delta')).toBe(true)
  })

  it('extracts lightbox button images, escapes parentheses, deduplicates, and drops tiny favicons', () => {
    interface MockEl {
      nodeType: number
      tagName: string
      className: string
      attrs: Record<string, string>
      childNodes: MockEl[]
      parentElement: MockEl | null
      parentNode: MockEl | null
      nextElementSibling: MockEl | null
      innerText: string
      textContent: string
      width?: number
      height?: number
      naturalWidth?: number
      naturalHeight?: number
      currentSrc?: string
      complete?: boolean
      shadowRoot: null
      classList: { contains: (c: string) => boolean }
      getAttribute: (k: string) => string | null
      hasAttribute: (k: string) => boolean
      closest: (s: string) => MockEl | null
      matches: () => boolean
      querySelector: (s: string) => MockEl | null
      querySelectorAll: (s: string) => MockEl[]
      contains: (o: MockEl | null) => boolean
      compareDocumentPosition: (o: MockEl) => number
      getBoundingClientRect: () => { width: number; height: number }
      offsetWidth: number
      offsetHeight: number
      getClientRects: () => Array<{ width: number; height: number }>
    }

    class MockElement {}
    class MockNode {
      static TEXT_NODE = 3
      static ELEMENT_NODE = 1
      static DOCUMENT_POSITION_FOLLOWING = 4
      static DOCUMENT_POSITION_PRECEDING = 2
    }

    const mk = (
      tag: string,
      opts: Partial<MockEl> & { attrs?: Record<string, string>; children?: MockEl[] } = {}
    ): MockEl => {
      const el: MockEl = {
        nodeType: tag === '#text' ? 3 : 1,
        tagName: tag.toUpperCase(),
        className: opts.className ?? '',
        attrs: opts.attrs ?? {},
        childNodes: opts.children ?? [],
        parentElement: null,
        parentNode: null,
        nextElementSibling: null,
        innerText: opts.innerText ?? '',
        textContent: opts.textContent ?? '',
        width: opts.width ?? 0,
        height: opts.height ?? 0,
        naturalWidth: opts.naturalWidth ?? 0,
        naturalHeight: opts.naturalHeight ?? 0,
        currentSrc: opts.currentSrc ?? '',
        complete: true,
        shadowRoot: null,
        classList: { contains: (c: string) => (opts.className ?? '').split(/\s+/).includes(c) },
        getAttribute: (k: string) => el.attrs[k] ?? null,
        hasAttribute: (k: string) => k in el.attrs,
        closest: (sel: string) => {
          let cur: MockEl | null = el
          while (cur) {
            if (sel.includes(cur.tagName.toLowerCase())) return cur
            for (const [ak, av] of Object.entries(cur.attrs)) {
              if (sel.includes(`[${ak}="${av}"]`)) return cur
            }
            cur = cur.parentElement
          }
          return null
        },
        matches: () => false,
        querySelector: (s: string) => el.querySelectorAll(s)[0] ?? null,
        querySelectorAll: (s: string) => {
          const out: MockEl[] = []
          const walk = (n: MockEl): void => {
            for (const ch of n.childNodes) {
              if (ch.nodeType === 1) {
                const tagMatch = s.split(',').some((p) => p.trim() === ch.tagName.toLowerCase())
                const attrMatch =
                  (s.includes('[data-message-author-role="assistant"]') &&
                    ch.attrs['data-message-author-role'] === 'assistant') ||
                  (s.includes('.markdown') && ch.classList.contains('markdown')) ||
                  (s.includes('#prompt-textarea') && ch.attrs['id'] === 'prompt-textarea')
                if (tagMatch || attrMatch) out.push(ch)
                walk(ch)
              }
            }
          }
          walk(el)
          return out
        },
        contains: (other: MockEl | null) => {
          let cur = other
          while (cur) {
            if (cur === el) return true
            cur = cur.parentElement
          }
          return false
        },
        compareDocumentPosition: () => 4,
        getBoundingClientRect: () => ({ width: el.width || 400, height: el.height || 300 }),
        offsetWidth: 400,
        offsetHeight: 300,
        getClientRects: () => [{ width: 400, height: 300 }]
      }
      for (const ch of el.childNodes) {
        ch.parentElement = el
        ch.parentNode = el
      }
      if (tag !== '#text') {
        Object.setPrototypeOf(el, MockElement.prototype)
      }
      return el
    }

    const txt = (s: string): MockEl => mk('#text', { textContent: s, innerText: s })
    const img1 = mk('img', {
      attrs: { src: 'https://upload.wikimedia.org/photo_(1).jpg', alt: 'Robert Wadlow' },
      naturalWidth: 640,
      naturalHeight: 480
    })
    const imgDup = mk('img', {
      attrs: { src: 'https://upload.wikimedia.org/photo_(1).jpg', alt: 'Dup' },
      naturalWidth: 640,
      naturalHeight: 480
    })
    const favicon = mk('img', {
      attrs: { src: 'https://www.google.com/s2/favicons?domain=example.com', alt: 'Source' },
      width: 16,
      height: 16,
      naturalWidth: 16,
      naturalHeight: 16
    })
    const tinyIcon = mk('img', {
      attrs: { src: 'https://example.com/arrow.png', alt: '' },
      width: 20,
      height: 20,
      naturalWidth: 20,
      naturalHeight: 20
    })
    const img2 = mk('img', {
      attrs: { src: 'https://images.openai.com/hero.webp', alt: 'Photo 2' },
      width: 400,
      height: 300,
      naturalWidth: 400,
      naturalHeight: 300
    })
    const mdDiv = mk('div', {
      className: 'markdown',
      children: [mk('p', { children: [txt('The tallest man ever recorded was Robert Wadlow.')] })]
    })
    const assistantMsg = mk('div', {
      attrs: { 'data-message-author-role': 'assistant' },
      children: [mdDiv]
    })
    const galleryBtn = mk('button', { children: [img1, txt('8')] })
    const article = mk('article', {
      attrs: { 'data-turn': 'assistant' },
      children: [assistantMsg, galleryBtn, imgDup, favicon, tinyIcon, img2]
    })
    const composer = mk('textarea', { attrs: { id: 'prompt-textarea' } })
    const body = mk('body', { children: [article, composer] })

    const prevWindow = (globalThis as Record<string, unknown>).window
    const prevDoc = (globalThis as Record<string, unknown>).document
    const prevNode = (globalThis as Record<string, unknown>).Node
    const prevElement = (globalThis as Record<string, unknown>).Element
    try {
      ;(globalThis as Record<string, unknown>).Element = MockElement
      ;(globalThis as Record<string, unknown>).Node = MockNode
      ;(globalThis as Record<string, unknown>).window = {
        location: { href: 'https://chatgpt.com/c/test' },
        getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1' })
      }
      ;(globalThis as Record<string, unknown>).document = {
        title: 'ChatGPT',
        body,
        documentElement: body,
        querySelector: (s: string) => body.querySelector(s),
        querySelectorAll: (s: string) => body.querySelectorAll(s)
      }
      const script = buildReadResponseScript(SITE_DOM_PROFILES['web-chatgpt'], 'largest man')
      const res = new Function(`return (${script})`)() as { latestMarkdown: string }
      expect(res.latestMarkdown).toContain('The tallest man ever recorded was Robert Wadlow.')
      expect(res.latestMarkdown).toContain(
        '![Robert Wadlow](https://upload.wikimedia.org/photo_%281%29.jpg)'
      )
      expect(res.latestMarkdown).toContain('![Photo 2](https://images.openai.com/hero.webp)')
      expect(res.latestMarkdown.match(/photo_%281%29\.jpg/g)).toHaveLength(1)
      expect(res.latestMarkdown).not.toContain('s2/favicons')
      expect(res.latestMarkdown).not.toContain('arrow.png')
    } finally {
      ;(globalThis as Record<string, unknown>).window = prevWindow
      ;(globalThis as Record<string, unknown>).document = prevDoc
      ;(globalThis as Record<string, unknown>).Node = prevNode
      ;(globalThis as Record<string, unknown>).Element = prevElement
    }
  })

  it('continues same-thread ChatGPT turns with plain prompt when bound to the same /c/<id> URL even if probe responseCount=0', async () => {
    const sims = makeDefaultSims()
    const baseDriver = createFakeDriver(sims)
    let insertedPrompt = ''
    let startedNewChat = false
    const turn2Driver: WebTabBridgeDriver = {
      ...baseDriver,
      getThreadBinding: () => ({
        threadId: 't-same-url',
        lastUrl: 'https://chatgpt.com/c/6b1ad505-be80-83ee-8e75-4372bbe16fba',
        modelId: 'gpt-6-luna'
      }),
      insertText: async (tabId, text) => {
        insertedPrompt = text
        await baseDriver.insertText(tabId, text)
      },
      executeScript: async (tabId, script) => {
        if (script.includes('responseCount') && script.includes('availableModels')) {
          return {
            state: 'ready',
            url: 'https://chatgpt.com/c/6b1ad505-be80-83ee-8e75-4372bbe16fba',
            detectedModel: 'GPT-6 Luna',
            availableModels: ['GPT-6 Luna'],
            rateLimitText: null,
            responseCount: 0,
            latestText: '',
            isGenerating: false
          } as never
        }
        if (script.includes('startNewChat') || script.includes('fallbackUrl')) {
          startedNewChat = true
        }
        if (script.includes('// read_response')) {
          return {
            state: 'ready',
            url: 'https://chatgpt.com/c/6b1ad505-be80-83ee-8e75-4372bbe16fba',
            rateLimitText: null,
            responseCount: 1,
            latestMarkdown: 'Zeng Jinlian was so tall because she had gigantism.',
            isGenerating: false,
            detectedModel: 'GPT-6 Luna',
            responseModel: null,
            anchorMatched: true
          } as never
        }
        return baseDriver.executeScript(tabId, script)
      }
    }

    const adapter = new WebSessionAdapter('web-chatgpt', 'openai', turn2Driver, {
      pollIntervalMs: 5,
      stablePollsRequired: 2
    })
    const res = await adapter.streamTurn(
      {
        threadId: 't-same-url',
        providerId: 'web-chatgpt',
        modelId: 'gpt-6-luna',
        modelKey: 'web-chatgpt:gpt-6-luna',
        systemContext:
          'You are continuing thread "tallest woman" on model web-chatgpt:gpt-6-luna.\n\n## Shared Persistent Memory Pool\n- Always concise.',
        recentMessages: [
          {
            id: 'm1',
            threadId: 't-same-url',
            role: 'user',
            blocks: [{ type: 'text', text: 'tallest woman to ever live' }],
            providerId: null,
            modelId: null,
            routingReason: null,
            inputTokens: 5,
            outputTokens: 0,
            createdAt: 1
          },
          {
            id: 'm2',
            threadId: 't-same-url',
            role: 'assistant',
            blocks: [{ type: 'text', text: 'Zeng Jinlian reached 246.3 cm.' }],
            providerId: 'web-chatgpt',
            modelId: 'gpt-6-luna',
            routingReason: null,
            inputTokens: 5,
            outputTokens: 10,
            createdAt: 2
          }
        ],
        currentPrompt: 'why is she so tall',
        signal: new AbortController().signal
      },
      () => {}
    )

    expect(startedNewChat).toBe(false)
    expect(insertedPrompt).toBe('why is she so tall')
    expect(res.text).toBe('Zeng Jinlian was so tall because she had gigantism.')
  })

  it('produces compact model-switch handoffs without image URLs or prompt boilerplate', () => {
    const prompt = buildWebBridgePrompt(
      {
        threadId: 't-compact',
        providerId: 'web-chatgpt',
        modelId: 'gpt-6.2-sol',
        modelKey: 'web-chatgpt:gpt-6.2-sol',
        systemContext: [
          'You are continuing thread "tallest woman to ever live" on model web-chatgpt:gpt-6.2-sol.',
          'When generating standalone deliverables (HTML apps, SVG graphics), wrap them in <switchboard_artifact> tags.',
          '## Thread Continuity Handoff\n- Handoff Reason: Continuing seamlessly after web-chatgpt:gpt-6-luna\n- Goal: tallest woman to ever live'
        ].join('\n\n'),
        recentMessages: [
          {
            id: 'm2',
            threadId: 't-compact',
            role: 'assistant',
            blocks: [
              {
                type: 'text',
                text:
                  '![Image](https://images.openai.com/static-rsc-4/' +
                  'x'.repeat(300) +
                  '?purpose=fullsize)\n\nZeng Jinlian reached 246.3 cm.'
              }
            ],
            providerId: 'web-chatgpt',
            modelId: 'gpt-6-luna',
            routingReason: null,
            inputTokens: 10,
            outputTokens: 20,
            createdAt: 2
          }
        ],
        currentPrompt: 'why is she so tall',
        signal: new AbortController().signal
      },
      { isSameConversation: false }
    )

    expect(prompt).toContain('[Switchboard Shared Context]')
    expect(prompt).toContain('Thread Continuity Handoff')
    expect(prompt).toContain('[Current Request]\nwhy is she so tall')
    expect(prompt).not.toContain('![Image]')
    expect(prompt).not.toContain('When generating standalone deliverables')
    expect(prompt).not.toContain('You are continuing thread')
    expect(prompt.length).toBeLessThan(2500)
  })

  it('ignores prompt-echo polls and waits for the real assistant reply', async () => {
    const sims = makeDefaultSims()
    const baseDriver = createFakeDriver(sims)
    let poll = 0
    const echoGuardDriver: WebTabBridgeDriver = {
      ...baseDriver,
      executeScript: async (tabId, script) => {
        if (script.includes('// read_response')) {
          poll += 1
          return {
            state: 'ready',
            url: 'https://chatgpt.com/c/echo-guard',
            rateLimitText: null,
            responseCount: 1,
            latestMarkdown:
              poll <= 2
                ? '[Switchboard Shared Context]\nGoal: x\n\n[Current Request]\nwhy is she so tall'
                : 'Zeng Jinlian had pituitary gigantism caused by excess growth hormone.',
            isGenerating: false,
            detectedModel: 'GPT-6 Luna',
            responseModel: null,
            anchorMatched: true
          } as never
        }
        return baseDriver.executeScript(tabId, script)
      }
    }

    const adapter = new WebSessionAdapter('web-chatgpt', 'openai', echoGuardDriver, {
      pollIntervalMs: 5,
      stablePollsRequired: 2
    })
    const res = await adapter.streamTurn(
      {
        threadId: 't-echo',
        providerId: 'web-chatgpt',
        modelId: 'gpt-6-luna',
        modelKey: 'web-chatgpt:gpt-6-luna',
        systemContext: '',
        recentMessages: [],
        currentPrompt: 'why is she so tall',
        signal: new AbortController().signal
      },
      () => {}
    )

    expect(poll).toBeGreaterThanOrEqual(4)
    expect(res.text).toBe('Zeng Jinlian had pituitary gigantism caused by excess growth hormone.')
  })

  it('skips user bubble Show less echo and stale turn 1 reply to capture turn 2 after prompt anchor', () => {
    interface MockDomNode {
      nodeType: number
      tagName: string
      className: string
      attrs: Record<string, string>
      childNodes: MockDomNode[]
      parentElement: MockDomNode | null
      parentNode: MockDomNode | null
      nextElementSibling: MockDomNode | null
      innerText: string
      textContent: string
      shadowRoot: null
      classList: { contains: (c: string) => boolean }
      getAttribute: (k: string) => string | null
      hasAttribute: (k: string) => boolean
      closest: (s: string) => MockDomNode | null
      matches: (s: string) => boolean
      querySelector: (s: string) => MockDomNode | null
      querySelectorAll: (s: string) => MockDomNode[]
      contains: (o: MockDomNode | null) => boolean
      compareDocumentPosition: () => number
      getBoundingClientRect: () => { width: number; height: number }
      offsetWidth: number
      offsetHeight: number
      getClientRects: () => Array<{ width: number; height: number }>
    }

    class MockElement {}
    class MockNode {
      static TEXT_NODE = 3
      static ELEMENT_NODE = 1
      static DOCUMENT_POSITION_FOLLOWING = 4
      static DOCUMENT_POSITION_PRECEDING = 2
    }

    const mk = (
      tag: string,
      opts: Partial<MockDomNode> & { attrs?: Record<string, string>; children?: MockDomNode[] } = {}
    ): MockDomNode => {
      const el: MockDomNode = {
        nodeType: tag === '#text' ? 3 : 1,
        tagName: tag.toUpperCase(),
        className: opts.className ?? '',
        attrs: opts.attrs ?? {},
        childNodes: opts.children ?? [],
        parentElement: null,
        parentNode: null,
        nextElementSibling: null,
        innerText: opts.innerText ?? '',
        textContent: opts.textContent ?? '',
        shadowRoot: null,
        classList: { contains: (c: string) => (opts.className ?? '').split(/\s+/).includes(c) },
        getAttribute: (k: string) => el.attrs[k] ?? null,
        hasAttribute: (k: string) => k in el.attrs,
        closest: (sel: string) => {
          let cur: MockDomNode | null = el
          while (cur) {
            if (sel.includes(cur.tagName.toLowerCase())) return cur
            for (const [ak, av] of Object.entries(cur.attrs)) {
              if (sel.includes(`[${ak}="${av}"]`)) return cur
            }
            cur = cur.parentElement
          }
          return null
        },
        matches: (sel: string) => {
          for (const [ak, av] of Object.entries(el.attrs)) {
            if (sel.includes(`[${ak}="${av}"]`)) return true
          }
          return false
        },
        querySelector: (s: string) => el.querySelectorAll(s)[0] ?? null,
        querySelectorAll: (s: string) => {
          const out: MockDomNode[] = []
          const walk = (n: MockDomNode): void => {
            for (const ch of n.childNodes) {
              if (ch.nodeType === 1) {
                const tagMatch = s.split(',').some((p) => p.trim() === ch.tagName.toLowerCase())
                const attrMatch =
                  (s.includes('[data-message-author-role="assistant"]') &&
                    ch.attrs['data-message-author-role'] === 'assistant') ||
                  (s.includes('[data-message-author-role="user"]') &&
                    ch.attrs['data-message-author-role'] === 'user') ||
                  (s.includes('#prompt-textarea') && ch.attrs['id'] === 'prompt-textarea')
                if (tagMatch || attrMatch) out.push(ch)
                walk(ch)
              }
            }
          }
          walk(el)
          return out
        },
        contains: (other: MockDomNode | null) => {
          let cur = other
          while (cur) {
            if (cur === el) return true
            cur = cur.parentElement
          }
          return false
        },
        compareDocumentPosition: () => 4,
        getBoundingClientRect: () => ({ width: 400, height: 300 }),
        offsetWidth: 400,
        offsetHeight: 300,
        getClientRects: () => [{ width: 400, height: 300 }]
      }
      for (let i = 0; i < el.childNodes.length; i++) {
        el.childNodes[i].parentElement = el
        el.childNodes[i].parentNode = el
        el.childNodes[i].nextElementSibling = el.childNodes[i + 1] ?? null
      }
      if (tag !== '#text') Object.setPrototypeOf(el, MockElement.prototype)
      return el
    }

    const txt = (s: string): MockDomNode => mk('#text', { textContent: s, innerText: s })
    const turn1Reply = 'Zeng Jinlian reached 246.3 cm.'
    const turn1Assistant = mk('div', {
      attrs: { 'data-message-author-role': 'assistant' },
      children: [mk('p', { children: [txt(turn1Reply)], innerText: turn1Reply })],
      innerText: turn1Reply
    })
    const promptP = mk('p', {
      children: [txt('why is she so tall')],
      innerText: 'why is she so tall'
    })
    const showLessDiv = mk('div', { children: [txt('Show less')], innerText: 'Show less' })
    const turn2UserBubble = mk('div', {
      attrs: { 'data-message-author-role': 'user' },
      children: [promptP, showLessDiv],
      innerText: 'why is she so tall\nShow less'
    })
    const turn2AssistantText = 'Zeng Jinlian had a rare condition called gigantism.'
    const turn2AssistantWrap = mk('section', {
      children: [mk('p', { children: [txt(turn2AssistantText)], innerText: turn2AssistantText })],
      innerText: turn2AssistantText
    })
    const threadRoot = mk('div', {
      children: [turn1Assistant, turn2UserBubble, turn2AssistantWrap],
      innerText: `${turn1Reply}\nwhy is she so tall\n${turn2AssistantText}`
    })
    const composer = mk('textarea', { attrs: { id: 'prompt-textarea' } })
    const body = mk('body', { children: [threadRoot, composer] })

    const prevWindow = (globalThis as Record<string, unknown>).window
    const prevDoc = (globalThis as Record<string, unknown>).document
    const prevNode = (globalThis as Record<string, unknown>).Node
    const prevElement = (globalThis as Record<string, unknown>).Element
    try {
      ;(globalThis as Record<string, unknown>).Element = MockElement
      ;(globalThis as Record<string, unknown>).Node = MockNode
      ;(globalThis as Record<string, unknown>).window = {
        location: { href: 'https://chatgpt.com/c/turn2-test' },
        getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1' })
      }
      ;(globalThis as Record<string, unknown>).document = {
        title: 'ChatGPT',
        body,
        documentElement: body,
        querySelector: (s: string) => body.querySelector(s),
        querySelectorAll: (s: string) => body.querySelectorAll(s)
      }
      const script = buildReadResponseScript(
        SITE_DOM_PROFILES['web-chatgpt'],
        'why is she so tall',
        'why is she so tall',
        turn1Reply
      )
      const res = new Function(`return (${script})`)() as {
        latestMarkdown: string
        anchorMatched?: boolean
      }
      expect(res.anchorMatched).toBe(true)
      expect(res.latestMarkdown).toBe(turn2AssistantText)
    } finally {
      ;(globalThis as Record<string, unknown>).window = prevWindow
      ;(globalThis as Record<string, unknown>).document = prevDoc
      ;(globalThis as Record<string, unknown>).Node = prevNode
      ;(globalThis as Record<string, unknown>).Element = prevElement
    }
  })

  it('extracts ChatGPT CodeMirror, non-pre Bash, C++, C#, and inline code blocks cleanly', () => {
    interface CodeMockNode {
      nodeType: number
      tagName: string
      className: string
      attrs: Record<string, string>
      childNodes: CodeMockNode[]
      parentElement: CodeMockNode | null
      parentNode: CodeMockNode | null
      nextElementSibling: CodeMockNode | null
      innerText: string
      textContent: string
      shadowRoot: null
      classList: { contains: (c: string) => boolean }
      getAttribute: (k: string) => string | null
      hasAttribute: (k: string) => boolean
      closest: (s: string) => CodeMockNode | null
      matches: (s: string) => boolean
      querySelector: (s: string) => CodeMockNode | null
      querySelectorAll: (s: string) => CodeMockNode[]
      contains: (o: CodeMockNode | null) => boolean
      compareDocumentPosition: () => number
      getBoundingClientRect: () => { width: number; height: number }
      offsetWidth: number
      offsetHeight: number
      getClientRects: () => Array<{ width: number; height: number }>
    }

    class MockElement {}
    class MockNode {
      static TEXT_NODE = 3
      static ELEMENT_NODE = 1
      static DOCUMENT_POSITION_FOLLOWING = 4
      static DOCUMENT_POSITION_PRECEDING = 2
    }

    const matchSimple = (el: CodeMockNode, sel: string): boolean => {
      for (const rawPart of sel.split(',')) {
        const p = rawPart.trim()
        if (!p) continue
        if (p.startsWith('.') && el.classList.contains(p.slice(1))) return true
        if (p.startsWith('#') && el.attrs.id === p.slice(1)) return true
        const attrM = /^\[([^=\]]+)="([^"]*)"\]$/.exec(p)
        if (attrM && el.attrs[attrM[1]] === attrM[2]) return true
        if (/^[a-z0-9-]+$/i.test(p) && el.tagName.toLowerCase() === p.toLowerCase()) return true
      }
      return false
    }

    const mk = (
      tag: string,
      opts: Partial<CodeMockNode> & { attrs?: Record<string, string>; children?: CodeMockNode[] } = {}
    ): CodeMockNode => {
      const el: CodeMockNode = {
        nodeType: tag === '#text' ? 3 : 1,
        tagName: tag.toUpperCase(),
        className: opts.className ?? '',
        attrs: opts.attrs ?? {},
        childNodes: opts.children ?? [],
        parentElement: null,
        parentNode: null,
        nextElementSibling: null,
        innerText: opts.innerText ?? '',
        textContent: opts.textContent ?? '',
        shadowRoot: null,
        classList: { contains: (c: string) => (opts.className ?? '').split(/\s+/).includes(c) },
        getAttribute: (k: string) => el.attrs[k] ?? null,
        hasAttribute: (k: string) => k in el.attrs,
        closest: (sel: string) => {
          let cur: CodeMockNode | null = el
          while (cur) {
            if (matchSimple(cur, sel)) return cur
            cur = cur.parentElement
          }
          return null
        },
        matches: (sel: string) => matchSimple(el, sel),
        querySelector: (s: string) => el.querySelectorAll(s)[0] ?? null,
        querySelectorAll: (s: string) => {
          const out: CodeMockNode[] = []
          const walk = (n: CodeMockNode): void => {
            for (const ch of n.childNodes) {
              if (ch.nodeType === 1) {
                if (matchSimple(ch, s)) out.push(ch)
                walk(ch)
              }
            }
          }
          walk(el)
          return out
        },
        contains: (other: CodeMockNode | null) => {
          let cur = other
          while (cur) {
            if (cur === el) return true
            cur = cur.parentElement
          }
          return false
        },
        compareDocumentPosition: () => 4,
        getBoundingClientRect: () => ({ width: 400, height: 300 }),
        offsetWidth: 400,
        offsetHeight: 300,
        getClientRects: () => [{ width: 400, height: 300 }]
      }
      for (let i = 0; i < el.childNodes.length; i++) {
        el.childNodes[i].parentElement = el
        el.childNodes[i].parentNode = el
        el.childNodes[i].nextElementSibling = el.childNodes[i + 1] ?? null
      }
      if (tag !== '#text') Object.setPrototypeOf(el, MockElement.prototype)
      return el
    }

    const txt = (s: string): CodeMockNode => mk('#text', { textContent: s, innerText: s })

    const pyBlock = mk('div', {
      children: [
        mk('div', { children: [txt('Python')] }),
        mk('button', { children: [txt('Copy')] }),
        mk('div', {
          className: 'cm-editor',
          children: [
            mk('div', {
              className: 'cm-content',
              children: [
                mk('div', {
                  className: 'cm-line',
                  children: [txt('for i in range(1, 10001):')],
                  textContent: 'for i in range(1, 10001):'
                }),
                mk('div', {
                  className: 'cm-line',
                  children: [txt('    print(i)')],
                  textContent: '    print(i)'
                })
              ]
            })
          ]
        })
      ]
    })

    const cppBlock = mk('div', {
      children: [
        mk('span', { children: [txt('C++')] }),
        mk('button', { children: [txt('Copy code')] }),
        mk('pre', {
          children: [mk('code', { children: [txt('int main() { return 0; }')], textContent: 'int main() { return 0; }' })]
        })
      ]
    })

    const csBlock = mk('div', {
      children: [
        mk('span', { children: [txt('C#')] }),
        mk('button', { children: [txt('Copy')] }),
        mk('div', {
          className: 'cm-editor',
          children: [
            mk('div', {
              className: 'cm-content',
              children: [
                mk('div', {
                  className: 'cm-line',
                  children: [txt('Console.WriteLine("hi");')],
                  textContent: 'Console.WriteLine("hi");'
                })
              ]
            })
          ]
        })
      ]
    })

    const bashBlock = mk('div', {
      children: [
        mk('div', { children: [txt('Bash')] }),
        mk('button', { children: [txt('Copy')] }),
        mk('div', {
          children: [mk('code', { children: [txt('python count.py')], textContent: 'python count.py' })]
        })
      ]
    })

    const inlinePara = mk('p', {
      children: [
        txt('Call '),
        mk('code', { children: [txt('range(1, 10001)')], textContent: 'range(1, 10001)' }),
        txt(' to generate numbers.')
      ]
    })

    const markdownContainer = mk('div', {
      className: 'markdown',
      children: [pyBlock, cppBlock, csBlock, bashBlock, inlinePara]
    })
    const assistantMsg = mk('div', {
      attrs: { 'data-message-author-role': 'assistant' },
      children: [markdownContainer]
    })
    const composer = mk('textarea', { attrs: { id: 'prompt-textarea' } })
    const body = mk('body', { children: [assistantMsg, composer] })

    const prevWindow = (globalThis as Record<string, unknown>).window
    const prevDoc = (globalThis as Record<string, unknown>).document
    const prevNode = (globalThis as Record<string, unknown>).Node
    const prevElement = (globalThis as Record<string, unknown>).Element
    try {
      ;(globalThis as Record<string, unknown>).Element = MockElement
      ;(globalThis as Record<string, unknown>).Node = MockNode
      ;(globalThis as Record<string, unknown>).window = {
        location: { href: 'https://chatgpt.com/c/code-test' },
        getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1' })
      }
      ;(globalThis as Record<string, unknown>).document = {
        title: 'ChatGPT',
        body,
        documentElement: body,
        querySelector: (s: string) => body.querySelector(s),
        querySelectorAll: (s: string) => body.querySelectorAll(s)
      }
      const script = buildReadResponseScript(SITE_DOM_PROFILES['web-chatgpt'], 'write python code')
      const res = new Function(`return (${script})`)() as { latestMarkdown: string }
      expect(res.latestMarkdown).toContain('```python\nfor i in range(1, 10001):\n    print(i)\n```')
      expect(res.latestMarkdown).not.toContain('Pythonfor')
      expect(res.latestMarkdown).toContain('```cpp\nint main() { return 0; }\n```')
      expect(res.latestMarkdown).toContain('```csharp\nConsole.WriteLine("hi");\n```')
      expect(res.latestMarkdown).toContain('```bash\npython count.py\n```')
      expect(res.latestMarkdown).toContain('Call `range(1, 10001)` to generate numbers.')
    } finally {
      ;(globalThis as Record<string, unknown>).window = prevWindow
      ;(globalThis as Record<string, unknown>).document = prevDoc
      ;(globalThis as Record<string, unknown>).Node = prevNode
      ;(globalThis as Record<string, unknown>).Element = prevElement
    }
  })

  it('extracts clean LaTeX from KaTeX DOM nodes without duplicating visual and annotation text', () => {
    interface MathMockNode {
      nodeType: number
      tagName: string
      className: string
      attrs: Record<string, string>
      childNodes: MathMockNode[]
      parentElement: MathMockNode | null
      parentNode: MathMockNode | null
      nextElementSibling: MathMockNode | null
      innerText: string
      textContent: string
      shadowRoot: null
      classList: { contains: (c: string) => boolean }
      getAttribute: (k: string) => string | null
      hasAttribute: (k: string) => boolean
      closest: (s: string) => MathMockNode | null
      matches: (s: string) => boolean
      querySelector: (s: string) => MathMockNode | null
      querySelectorAll: (s: string) => MathMockNode[]
      contains: (o: MathMockNode | null) => boolean
      compareDocumentPosition: () => number
      getBoundingClientRect: () => { width: number; height: number }
      offsetWidth: number
      offsetHeight: number
      getClientRects: () => Array<{ width: number; height: number }>
    }

    class MockElement {}
    class MockNode {
      static TEXT_NODE = 3
      static ELEMENT_NODE = 1
      static DOCUMENT_POSITION_FOLLOWING = 4
      static DOCUMENT_POSITION_PRECEDING = 2
    }

    const matchSimple = (el: MathMockNode, sel: string): boolean => {
      for (const rawPart of sel.split(',')) {
        const p = rawPart.trim()
        if (!p) continue
        if (p.startsWith('.') && el.classList.contains(p.slice(1))) return true
        if (p.startsWith('#') && el.attrs.id === p.slice(1)) return true
        const tagAttrM = /^([a-z0-9-]+)\[([^=\]]+)="([^"]*)"\]$/i.exec(p)
        if (
          tagAttrM &&
          el.tagName.toLowerCase() === tagAttrM[1].toLowerCase() &&
          el.attrs[tagAttrM[2]] === tagAttrM[3]
        ) {
          return true
        }
        const attrM = /^\[([^=\]]+)="([^"]*)"\]$/.exec(p)
        if (attrM && el.attrs[attrM[1]] === attrM[2]) return true
        if (/^[a-z0-9-]+$/i.test(p) && el.tagName.toLowerCase() === p.toLowerCase()) return true
      }
      return false
    }

    const mk = (
      tag: string,
      opts: Partial<MathMockNode> & { attrs?: Record<string, string>; children?: MathMockNode[] } = {}
    ): MathMockNode => {
      const el: MathMockNode = {
        nodeType: tag === '#text' ? 3 : 1,
        tagName: tag.toUpperCase(),
        className: opts.className ?? '',
        attrs: opts.attrs ?? {},
        childNodes: opts.children ?? [],
        parentElement: null,
        parentNode: null,
        nextElementSibling: null,
        innerText: opts.innerText ?? '',
        textContent: opts.textContent ?? '',
        shadowRoot: null,
        classList: { contains: (c: string) => (opts.className ?? '').split(/\s+/).includes(c) },
        getAttribute: (k: string) => el.attrs[k] ?? null,
        hasAttribute: (k: string) => k in el.attrs,
        closest: (sel: string) => {
          let cur: MathMockNode | null = el
          while (cur) {
            if (matchSimple(cur, sel)) return cur
            cur = cur.parentElement
          }
          return null
        },
        matches: (sel: string) => matchSimple(el, sel),
        querySelector: (s: string) => el.querySelectorAll(s)[0] ?? null,
        querySelectorAll: (s: string) => {
          const out: MathMockNode[] = []
          const walk = (n: MathMockNode): void => {
            for (const ch of n.childNodes) {
              if (ch.nodeType === 1) {
                if (matchSimple(ch, s)) out.push(ch)
                walk(ch)
              }
            }
          }
          walk(el)
          return out
        },
        contains: (other: MathMockNode | null) => {
          let cur = other
          while (cur) {
            if (cur === el) return true
            cur = cur.parentElement
          }
          return false
        },
        compareDocumentPosition: () => 4,
        getBoundingClientRect: () => ({ width: 400, height: 300 }),
        offsetWidth: 400,
        offsetHeight: 300,
        getClientRects: () => [{ width: 400, height: 300 }]
      }
      for (const ch of el.childNodes) {
        ch.parentElement = el
        ch.parentNode = el
      }
      if (tag !== '#text') Object.setPrototypeOf(el, MockElement.prototype)
      return el
    }

    const txt = (s: string): MathMockNode => mk('#text', { textContent: s, innerText: s })
    const makeKatexNode = (visualText: string, tex: string, display: boolean): MathMockNode => {
      const annotation = mk('annotation', {
        attrs: { encoding: 'application/x-tex' },
        children: [txt(tex)],
        textContent: tex
      })
      const mathml = mk('span', {
        className: 'katex-mathml',
        children: [mk('math', { children: [annotation] })]
      })
      const katexHtml = mk('span', {
        className: 'katex-html',
        children: [txt(visualText)]
      })
      const katexSpan = mk('span', {
        className: 'katex',
        children: [mathml, katexHtml]
      })
      return display ? mk('span', { className: 'katex-display', children: [katexSpan] }) : katexSpan
    }

    const p1 = mk('p', {
      children: [
        txt('The nth term is '),
        makeKatexNode('an=a+(n−1)d', 'a_n = a + (n-1)d', false),
        txt('.')
      ]
    })
    const displayEq = makeKatexNode('a100=995', '\\boxed{a_{100} = 995}', true)
    const assistantMsg = mk('div', {
      attrs: { 'data-message-author-role': 'assistant' },
      children: [mk('div', { className: 'markdown', children: [p1, displayEq] })]
    })
    const composer = mk('textarea', { attrs: { id: 'prompt-textarea' } })
    const body = mk('body', { children: [assistantMsg, composer] })

    const prevWindow = (globalThis as Record<string, unknown>).window
    const prevDoc = (globalThis as Record<string, unknown>).document
    const prevNode = (globalThis as Record<string, unknown>).Node
    const prevElement = (globalThis as Record<string, unknown>).Element
    try {
      ;(globalThis as Record<string, unknown>).Element = MockElement
      ;(globalThis as Record<string, unknown>).Node = MockNode
      ;(globalThis as Record<string, unknown>).window = {
        location: { href: 'https://chatgpt.com/c/math-test' },
        getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1' })
      }
      ;(globalThis as Record<string, unknown>).document = {
        title: 'ChatGPT',
        body,
        documentElement: body,
        querySelector: (s: string) => body.querySelector(s),
        querySelectorAll: (s: string) => body.querySelectorAll(s)
      }
      const script = buildReadResponseScript(SITE_DOM_PROFILES['web-chatgpt'], 'math formula')
      const res = new Function(`return (${script})`)() as { latestMarkdown: string }
      expect(res.latestMarkdown).toContain('The nth term is $a_n = a + (n-1)d$.')
      expect(res.latestMarkdown).toContain('$$\n\\boxed{a_{100} = 995}\n$$')
      expect(res.latestMarkdown).not.toContain('an=a+(n−1)d')
      expect(res.latestMarkdown).not.toContain('a100=995\\boxed')
    } finally {
      ;(globalThis as Record<string, unknown>).window = prevWindow
      ;(globalThis as Record<string, unknown>).document = prevDoc
      ;(globalThis as Record<string, unknown>).Node = prevNode
      ;(globalThis as Record<string, unknown>).Element = prevElement
    }
  })

  it('captures multi-part ChatGPT math widget responses cleanly without colliding adjacent KaTeX nodes', () => {
    interface MultiMathNode {
      nodeType: number
      tagName: string
      className: string
      attrs: Record<string, string>
      childNodes: MultiMathNode[]
      parentElement: MultiMathNode | null
      parentNode: MultiMathNode | null
      nextElementSibling: MultiMathNode | null
      innerText: string
      textContent: string
      shadowRoot: null
      classList: { contains: (c: string) => boolean }
      getAttribute: (k: string) => string | null
      hasAttribute: (k: string) => boolean
      closest: (s: string) => MultiMathNode | null
      matches: (s: string) => boolean
      querySelector: (s: string) => MultiMathNode | null
      querySelectorAll: (s: string) => MultiMathNode[]
      contains: (o: MultiMathNode | null) => boolean
      compareDocumentPosition: () => number
      getBoundingClientRect: () => { width: number; height: number }
      offsetWidth: number
      offsetHeight: number
      getClientRects: () => Array<{ width: number; height: number }>
    }

    class MockElement {}
    class MockNode {
      static TEXT_NODE = 3
      static ELEMENT_NODE = 1
      static DOCUMENT_POSITION_FOLLOWING = 4
      static DOCUMENT_POSITION_PRECEDING = 2
    }

    const matchSimple = (el: MultiMathNode, sel: string): boolean => {
      for (const rawPart of sel.split(',')) {
        const p = rawPart.trim()
        if (!p) continue
        if (p.startsWith('.') && el.classList.contains(p.slice(1))) return true
        if (p.startsWith('#') && el.attrs.id === p.slice(1)) return true
        const tagAttrM = /^([a-z0-9-]+)\[([^=\]]+)="([^"]*)"\]$/i.exec(p)
        if (
          tagAttrM &&
          el.tagName.toLowerCase() === tagAttrM[1].toLowerCase() &&
          el.attrs[tagAttrM[2]] === tagAttrM[3]
        ) {
          return true
        }
        const classWildM = /^\[class\*="([^"]+)"/i.exec(p)
        if (classWildM && el.className.toLowerCase().includes(classWildM[1].toLowerCase())) {
          return true
        }
        const attrM = /^\[([^=\]]+)="([^"]*)"\]$/.exec(p)
        if (attrM && el.attrs[attrM[1]] === attrM[2]) return true
        if (/^[a-z0-9-]+$/i.test(p) && el.tagName.toLowerCase() === p.toLowerCase()) return true
      }
      return false
    }

    const mk = (
      tag: string,
      opts: Partial<MultiMathNode> & { attrs?: Record<string, string>; children?: MultiMathNode[] } = {}
    ): MultiMathNode => {
      const el: MultiMathNode = {
        nodeType: tag === '#text' ? 3 : 1,
        tagName: tag.toUpperCase(),
        className: opts.className ?? '',
        attrs: opts.attrs ?? {},
        childNodes: opts.children ?? [],
        parentElement: null,
        parentNode: null,
        nextElementSibling: null,
        innerText: opts.innerText ?? '',
        textContent: opts.textContent ?? '',
        shadowRoot: null,
        classList: { contains: (c: string) => (opts.className ?? '').split(/\s+/).includes(c) },
        getAttribute: (k: string) => el.attrs[k] ?? null,
        hasAttribute: (k: string) => k in el.attrs,
        closest: (sel: string) => {
          let cur: MultiMathNode | null = el
          while (cur) {
            if (matchSimple(cur, sel)) return cur
            cur = cur.parentElement
          }
          return null
        },
        matches: (sel: string) => matchSimple(el, sel),
        querySelector: (s: string) => el.querySelectorAll(s)[0] ?? null,
        querySelectorAll: (s: string) => {
          const out: MultiMathNode[] = []
          const walk = (n: MultiMathNode): void => {
            for (const ch of n.childNodes) {
              if (ch.nodeType === 1) {
                if (matchSimple(ch, s)) out.push(ch)
                walk(ch)
              }
            }
          }
          walk(el)
          return out
        },
        contains: (other: MultiMathNode | null) => {
          let cur = other
          while (cur) {
            if (cur === el) return true
            cur = cur.parentElement
          }
          return false
        },
        compareDocumentPosition: () => 4,
        getBoundingClientRect: () => ({ width: 400, height: 300 }),
        offsetWidth: 400,
        offsetHeight: 300,
        getClientRects: () => [{ width: 400, height: 300 }]
      }
      for (let i = 0; i < el.childNodes.length; i++) {
        el.childNodes[i].parentElement = el
        el.childNodes[i].parentNode = el
        el.childNodes[i].nextElementSibling = el.childNodes[i + 1] ?? null
      }
      if (tag !== '#text') Object.setPrototypeOf(el, MockElement.prototype)
      return el
    }

    const txt = (s: string): MultiMathNode => mk('#text', { textContent: s, innerText: s })
    const makeKatexInline = (tex: string): MultiMathNode =>
      mk('span', {
        className: 'katex',
        children: [
          mk('span', {
            className: 'katex-mathml',
            children: [
              mk('math', {
                children: [
                  mk('annotation', {
                    attrs: { encoding: 'application/x-tex' },
                    children: [txt(tex)],
                    textContent: tex
                  })
                ]
              })
            ]
          }),
          mk('span', { className: 'katex-html', children: [txt(tex)] })
        ]
      })

    const userTurn = mk('div', {
      attrs: { 'data-message-author-role': 'user' },
      children: [mk('p', { children: [txt('give the quadratic formula')], innerText: 'give the quadratic formula' })],
      innerText: 'give the quadratic formula'
    })
    const part1 = mk('section', {
      children: [
        mk('p', {
          children: [txt('Standard form: '), makeKatexInline('ax^2 + bx + c = 0')],
          innerText: 'Standard form: ax^2 + bx + c = 0'
        })
      ],
      innerText: 'Standard form: ax^2 + bx + c = 0'
    })
    const widget = mk('div', {
      className: 'prose',
      children: [
        mk('div', { children: [makeKatexInline('x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}')] }),
        mk('div', { children: [makeKatexInline('b^2-4ac=16>0')] }),
        mk('div', { children: [makeKatexInline('x_1=-2'), makeKatexInline('x_2=2')] })
      ],
      innerText: 'x formula widget'
    })
    const part3 = mk('section', {
      children: [
        mk('p', {
          children: [txt('Answer: '), makeKatexInline('x = -2 \\text{ or } x = -3')],
          innerText: 'Answer: x = -2 or x = -3'
        }),
        mk('div', { children: [txt('Give feedback')], innerText: 'Give feedback' })
      ],
      innerText: 'Answer: x = -2 or x = -3'
    })
    const chatWrap = mk('div', {
      children: [userTurn, part1, widget, part3],
      innerText: 'give the quadratic formula'
    })
    const composer = mk('textarea', { attrs: { id: 'prompt-textarea' } })
    const body = mk('body', { children: [chatWrap, composer] })

    const prevWindow = (globalThis as Record<string, unknown>).window
    const prevDoc = (globalThis as Record<string, unknown>).document
    const prevNode = (globalThis as Record<string, unknown>).Node
    const prevElement = (globalThis as Record<string, unknown>).Element
    try {
      ;(globalThis as Record<string, unknown>).Element = MockElement
      ;(globalThis as Record<string, unknown>).Node = MockNode
      ;(globalThis as Record<string, unknown>).window = {
        location: { href: 'https://chatgpt.com/c/quad-widget' },
        getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1' })
      }
      ;(globalThis as Record<string, unknown>).document = {
        title: 'ChatGPT',
        body,
        documentElement: body,
        querySelector: (s: string) => body.querySelector(s),
        querySelectorAll: (s: string) => body.querySelectorAll(s)
      }
      const script = buildReadResponseScript(
        SITE_DOM_PROFILES['web-chatgpt'],
        'give the quadratic formula'
      )
      const res = new Function(`return (${script})`)() as {
        latestMarkdown: string
        anchorMatched?: boolean
      }
      expect(res.anchorMatched).toBe(true)
      expect(res.latestMarkdown).toContain('Standard form: $ax^2 + bx + c = 0$')
      expect(res.latestMarkdown).toContain('$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$\n$b^2-4ac=16>0$')
      expect(res.latestMarkdown).toContain('$x_1=-2$ $x_2=2$')
      expect(res.latestMarkdown).not.toContain('$$')
      expect(res.latestMarkdown).toContain('Answer: $x = -2 \\text{ or } x = -3$')
      expect(res.latestMarkdown).not.toContain('Give feedback')
    } finally {
      ;(globalThis as Record<string, unknown>).window = prevWindow
      ;(globalThis as Record<string, unknown>).document = prevDoc
      ;(globalThis as Record<string, unknown>).Node = prevNode
      ;(globalThis as Record<string, unknown>).Element = prevElement
    }
  })

  it('extracts Markdown tables with KaTeX cells and multi-line paragraphs without splitting rows', () => {
    interface TableMockNode {
      nodeType: number
      tagName: string
      className: string
      attrs: Record<string, string>
      childNodes: TableMockNode[]
      parentElement: TableMockNode | null
      parentNode: TableMockNode | null
      nextElementSibling: TableMockNode | null
      innerText: string
      textContent: string
      shadowRoot: null
      classList: { contains: (c: string) => boolean }
      getAttribute: (k: string) => string | null
      hasAttribute: (k: string) => boolean
      closest: (s: string) => TableMockNode | null
      matches: (s: string) => boolean
      querySelector: (s: string) => TableMockNode | null
      querySelectorAll: (s: string) => TableMockNode[]
      contains: (o: TableMockNode | null) => boolean
      compareDocumentPosition: () => number
      getBoundingClientRect: () => { width: number; height: number }
      offsetWidth: number
      offsetHeight: number
      getClientRects: () => Array<{ width: number; height: number }>
    }

    class MockElement {}
    class MockNode {
      static TEXT_NODE = 3
      static ELEMENT_NODE = 1
      static DOCUMENT_POSITION_FOLLOWING = 4
      static DOCUMENT_POSITION_PRECEDING = 2
    }

    const matchSimple = (el: TableMockNode, sel: string): boolean => {
      for (const rawPart of sel.split(',')) {
        const p = rawPart.trim()
        if (!p) continue
        if (p.startsWith('.') && el.classList.contains(p.slice(1))) return true
        if (p.startsWith('#') && el.attrs.id === p.slice(1)) return true
        const tagAttrM = /^([a-z0-9-]+)\[([^=\]]+)="([^"]*)"\]$/i.exec(p)
        if (
          tagAttrM &&
          el.tagName.toLowerCase() === tagAttrM[1].toLowerCase() &&
          el.attrs[tagAttrM[2]] === tagAttrM[3]
        ) {
          return true
        }
        const attrM = /^\[([^=\]]+)="([^"]*)"\]$/.exec(p)
        if (attrM && el.attrs[attrM[1]] === attrM[2]) return true
        if (/^[a-z0-9-]+$/i.test(p) && el.tagName.toLowerCase() === p.toLowerCase()) return true
      }
      return false
    }

    const mk = (
      tag: string,
      opts: Partial<TableMockNode> & { attrs?: Record<string, string>; children?: TableMockNode[] } = {}
    ): TableMockNode => {
      const el: TableMockNode = {
        nodeType: tag === '#text' ? 3 : 1,
        tagName: tag.toUpperCase(),
        className: opts.className ?? '',
        attrs: opts.attrs ?? {},
        childNodes: opts.children ?? [],
        parentElement: null,
        parentNode: null,
        nextElementSibling: null,
        innerText: opts.innerText ?? '',
        textContent: opts.textContent ?? '',
        shadowRoot: null,
        classList: { contains: (c: string) => (opts.className ?? '').split(/\s+/).includes(c) },
        getAttribute: (k: string) => el.attrs[k] ?? null,
        hasAttribute: (k: string) => k in el.attrs,
        closest: (sel: string) => {
          let cur: TableMockNode | null = el
          while (cur) {
            if (matchSimple(cur, sel)) return cur
            cur = cur.parentElement
          }
          return null
        },
        matches: (sel: string) => matchSimple(el, sel),
        querySelector: (s: string) => el.querySelectorAll(s)[0] ?? null,
        querySelectorAll: (s: string) => {
          const out: TableMockNode[] = []
          const walk = (n: TableMockNode): void => {
            for (const ch of n.childNodes) {
              if (ch.nodeType === 1) {
                if (matchSimple(ch, s)) out.push(ch)
                walk(ch)
              }
            }
          }
          walk(el)
          return out
        },
        contains: (other: TableMockNode | null) => {
          let cur = other
          while (cur) {
            if (cur === el) return true
            cur = cur.parentElement
          }
          return false
        },
        compareDocumentPosition: () => 4,
        getBoundingClientRect: () => ({ width: 400, height: 300 }),
        offsetWidth: 400,
        offsetHeight: 300,
        getClientRects: () => [{ width: 400, height: 300 }]
      }
      for (const ch of el.childNodes) {
        ch.parentElement = el
        ch.parentNode = el
      }
      if (tag !== '#text') Object.setPrototypeOf(el, MockElement.prototype)
      return el
    }

    const txt = (s: string): TableMockNode => mk('#text', { textContent: s, innerText: s })
    const makeKatexInline = (visual: string, tex: string): TableMockNode =>
      mk('span', {
        className: 'katex',
        children: [
          mk('span', {
            className: 'katex-mathml',
            children: [
              mk('math', {
                children: [
                  mk('annotation', {
                    attrs: { encoding: 'application/x-tex' },
                    children: [txt(tex)],
                    textContent: tex
                  })
                ]
              })
            ]
          }),
          mk('span', { className: 'katex-html', children: [txt(visual)] })
        ],
        innerText: `${visual}\n${visual}`
      })

    const table = mk('table', {
      children: [
        mk('thead', {
          children: [
            mk('tr', {
              children: [
                mk('th', { children: [txt('Constant')], innerText: 'Constant' }),
                mk('th', { children: [txt('Meaning')], innerText: 'Meaning' })
              ]
            })
          ]
        }),
        mk('tbody', {
          children: [
            mk('tr', {
              children: [
                mk('td', { children: [makeKatexInline('0', '0')], innerText: '0\n0' }),
                mk('td', {
                  children: [mk('p', { children: [txt('Zero')] })],
                  innerText: 'Zero'
                })
              ]
            }),
            mk('tr', {
              children: [
                mk('td', { children: [makeKatexInline('e', 'e')], innerText: 'e\ne' }),
                mk('td', {
                  children: [mk('p', { children: [txt("Euler's")] }), mk('p', { children: [txt('number')] })],
                  innerText: "Euler's\nnumber"
                })
              ]
            }),
            mk('tr', {
              children: [
                mk('td', { children: [makeKatexInline('π', '\\pi')], innerText: 'π\nπ' }),
                mk('td', { children: [txt('Pi | ratio')], innerText: 'Pi | ratio' })
              ]
            })
          ]
        })
      ]
    })

    const assistantMsg = mk('div', {
      attrs: { 'data-message-author-role': 'assistant' },
      children: [mk('div', { className: 'markdown', children: [table] })]
    })
    const composer = mk('textarea', { attrs: { id: 'prompt-textarea' } })
    const body = mk('body', { children: [assistantMsg, composer] })

    const prevWindow = (globalThis as Record<string, unknown>).window
    const prevDoc = (globalThis as Record<string, unknown>).document
    const prevNode = (globalThis as Record<string, unknown>).Node
    const prevElement = (globalThis as Record<string, unknown>).Element
    try {
      ;(globalThis as Record<string, unknown>).Element = MockElement
      ;(globalThis as Record<string, unknown>).Node = MockNode
      ;(globalThis as Record<string, unknown>).window = {
        location: { href: 'https://chatgpt.com/c/table-test' },
        getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1' })
      }
      ;(globalThis as Record<string, unknown>).document = {
        title: 'ChatGPT',
        body,
        documentElement: body,
        querySelector: (s: string) => body.querySelector(s),
        querySelectorAll: (s: string) => body.querySelectorAll(s)
      }
      const script = buildReadResponseScript(SITE_DOM_PROFILES['web-chatgpt'], 'euler formula')
      const res = new Function(`return (${script})`)() as { latestMarkdown: string }
      expect(res.latestMarkdown).toContain('| Constant | Meaning |')
      expect(res.latestMarkdown).toContain('| --- | --- |')
      expect(res.latestMarkdown).toContain('| $0$ | Zero |')
      expect(res.latestMarkdown).toContain("| $e$ | Euler's number |")
      expect(res.latestMarkdown).toContain('| $\\pi$ | Pi \\| ratio |')
      expect(res.latestMarkdown).not.toContain('0\n0')
      expect(res.latestMarkdown).not.toContain('π\nπ')
    } finally {
      ;(globalThis as Record<string, unknown>).window = prevWindow
      ;(globalThis as Record<string, unknown>).document = prevDoc
      ;(globalThis as Record<string, unknown>).Node = prevNode
      ;(globalThis as Record<string, unknown>).Element = prevElement
    }
  })

  it('generates syntactically valid injected scripts for every platform', () => {
    for (const profile of Object.values(SITE_DOM_PROFILES)) {
      const scripts = [
        buildProbeScript(profile),
        buildStartNewChatScript(profile),
        buildStartTemporaryChatScript(profile),
        buildDiscoverModelsScript(profile),
        buildSwitchModelScript(profile, 'some-model', ['alias']),
        buildFocusAndClearComposerScript(profile),
        buildAttachFilesScript(profile, [
          {
            id: 'att-1',
            name: 'sample.png',
            mimeType: 'image/png',
            size: 4,
            kind: 'image',
            dataBase64: 'AAAA'
          }
        ]),
        buildVerifyAndSubmitScript(profile, 'hello "quoted" `tick` ${x}'),
        buildCheckComposerEmptyScript(profile),
        buildReadResponseScript(profile),
        buildReadResponseScript(profile, 'what is the largest lake in the world'),
        buildClickStopScript(profile),
        buildCheckAttachmentUploadScript(profile)
      ]
      for (const script of scripts) {
        expect(() => new Function(script)).not.toThrow()
      }
    }
  })

  it('navigates to temporary chat URL when temporary=true and returns to normal URL when leaving temporary mode', async () => {
    const sims = makeDefaultSims()
    const baseDriver = createFakeDriver(sims)
    const navigatedUrls: string[] = []
    const tempDriver: WebTabBridgeDriver = {
      ...baseDriver,
      navigateToUrl: async (tabId, url) => {
        navigatedUrls.push(url)
        sims[tabId].status.url = url
        sims[tabId].existingResponses = []
      }
    }

    const adapter = new WebSessionAdapter('web-chatgpt', 'openai', tempDriver, {
      pollIntervalMs: 5,
      stablePollsRequired: 2
    })

    const tempRes = await adapter.streamTurn(
      {
        threadId: 'temp-1',
        providerId: 'web-chatgpt',
        modelId: 'gpt-6.2-sol',
        modelKey: 'web-chatgpt:gpt-6.2-sol',
        systemContext: '',
        recentMessages: [],
        currentPrompt: 'Private question',
        temporary: true,
        signal: new AbortController().signal
      },
      () => {}
    )
    expect(tempRes.text).toBe('Continuation from ChatGPT Web!')
    expect(navigatedUrls).toContain('https://chatgpt.com/?temporary-chat=true')
    expect(tempDriver.getThreadBinding('web-chatgpt')?.temporary).toBe(true)

    await adapter.streamTurn(
      {
        threadId: 'normal-1',
        providerId: 'web-chatgpt',
        modelId: 'gpt-6.2-sol',
        modelKey: 'web-chatgpt:gpt-6.2-sol',
        systemContext: '',
        recentMessages: [],
        currentPrompt: 'Regular saved question',
        temporary: false,
        signal: new AbortController().signal
      },
      () => {}
    )
    expect(navigatedUrls).toContain('https://chatgpt.com/')
    expect(tempDriver.getThreadBinding('web-chatgpt')?.temporary).toBe(false)
  })

  it('attaches files/images before submitting when attachments are provided', async () => {
    const sims = makeDefaultSims()
    const baseDriver = createFakeDriver(sims)
    let attachCalledWithCount = 0
    const attachDriver: WebTabBridgeDriver = {
      ...baseDriver,
      executeScript: async (tabId, script) => {
        if (script.includes('// attach_files')) {
          attachCalledWithCount += 1
          return { attached: true, method: 'file_input', count: 2 } as never
        }
        return baseDriver.executeScript(tabId, script)
      }
    }

    const adapter = new WebSessionAdapter('web-claude', 'anthropic', attachDriver, {
      pollIntervalMs: 5,
      stablePollsRequired: 2
    })

    const res = await adapter.streamTurn(
      {
        threadId: 't-attach',
        providerId: 'web-claude',
        modelId: 'claude-sonnet-5-5',
        modelKey: 'web-claude:claude-sonnet-5-5',
        systemContext: '',
        recentMessages: [],
        currentPrompt: 'Describe these files',
        attachments: [
          {
            id: 'img-1',
            name: 'chart.png',
            mimeType: 'image/png',
            size: 120,
            kind: 'image',
            dataBase64: 'AAAA'
          },
          {
            id: 'doc-1',
            name: 'notes.txt',
            mimeType: 'text/plain',
            size: 12,
            kind: 'file',
            dataBase64: 'aGVsbG8=',
            textContent: 'hello notes'
          }
        ],
        signal: new AbortController().signal
      },
      () => {}
    )

    expect(attachCalledWithCount).toBe(1)
    expect(res.text).toBe('Hello from Claude Web!')
    expect(sims['web-claude'].insertedTexts[0]).toContain('Describe these files')
  })

  it('does not generate handoff wrapper for attached messages on first turn', () => {
    const promptWithText = buildWebBridgePrompt(
      {
        threadId: 't-att-1',
        providerId: 'web-chatgpt',
        modelId: 'gpt-6-luna',
        modelKey: 'web-chatgpt:gpt-6-luna',
        systemContext: '',
        recentMessages: [
          {
            id: 'u-1',
            threadId: 't-att-1',
            role: 'user',
            blocks: [
              { type: 'text', text: 'what website is this?' },
              {
                type: 'attachment',
                id: 'a-1',
                name: 'image.png',
                mimeType: 'image/png',
                size: 100,
                kind: 'image'
              }
            ],
            providerId: null,
            modelId: null,
            routingReason: null,
            inputTokens: 10,
            outputTokens: 0,
            createdAt: 1
          }
        ],
        currentPrompt: 'what website is this?',
        attachments: [
          {
            id: 'a-1',
            name: 'image.png',
            mimeType: 'image/png',
            size: 100,
            kind: 'image',
            dataBase64: 'AAAA'
          }
        ],
        signal: new AbortController().signal
      },
      { isSameConversation: false }
    )
    expect(promptWithText).toBe('what website is this?')
    expect(promptWithText).not.toContain('[Recent Conversation Before Handoff]')

    const attachmentOnlyPrompt = buildWebBridgePrompt(
      {
        threadId: 't-att-2',
        providerId: 'web-chatgpt',
        modelId: 'gpt-6-luna',
        modelKey: 'web-chatgpt:gpt-6-luna',
        systemContext: '',
        recentMessages: [
          {
            id: 'u-2',
            threadId: 't-att-2',
            role: 'user',
            blocks: [
              {
                type: 'attachment',
                id: 'a-2',
                name: 'screen.png',
                mimeType: 'image/png',
                size: 200,
                kind: 'image'
              }
            ],
            providerId: null,
            modelId: null,
            routingReason: null,
            inputTokens: 10,
            outputTokens: 0,
            createdAt: 1
          }
        ],
        currentPrompt: 'Please analyze the attached file(s).',
        attachments: [
          {
            id: 'a-2',
            name: 'screen.png',
            mimeType: 'image/png',
            size: 200,
            kind: 'image',
            dataBase64: 'AAAA'
          }
        ],
        signal: new AbortController().signal
      },
      { isSameConversation: false }
    )
    expect(attachmentOnlyPrompt).toBe('Please analyze the attached file(s).')
    expect(attachmentOnlyPrompt).not.toContain('[Recent Conversation Before Handoff]')
  })

  it('uses native driver.attachFiles and waits for upload completion before submitting', async () => {
    const sims = makeDefaultSims()
    const baseDriver = createFakeDriver(sims)
    let nativeAttachCount = 0
    let uploadCheckPolls = 0

    const nativeDriver: WebTabBridgeDriver = {
      ...baseDriver,
      attachFiles: async (_tabId, atts) => {
        nativeAttachCount += atts.length
        return { attached: true, method: 'cdp_file_input', count: atts.length }
      },
      executeScript: async (tabId, script) => {
        if (script.includes('// check_attachment_upload')) {
          uploadCheckPolls += 1
          return {
            hasAttachmentUi: true,
            isUploading: uploadCheckPolls < 2,
            sendDisabled: uploadCheckPolls < 2
          } as never
        }
        return baseDriver.executeScript(tabId, script)
      }
    }

    const adapter = new WebSessionAdapter('web-chatgpt', 'openai', nativeDriver, {
      pollIntervalMs: 5,
      stablePollsRequired: 2
    })

    const res = await adapter.streamTurn(
      {
        threadId: 't-native-attach',
        providerId: 'web-chatgpt',
        modelId: 'gpt-6-luna',
        modelKey: 'web-chatgpt:gpt-6-luna',
        systemContext: '',
        recentMessages: [],
        currentPrompt: 'What website is this?',
        attachments: [
          {
            id: 'img-1',
            name: 'image.png',
            mimeType: 'image/png',
            size: 120,
            kind: 'image',
            dataBase64: 'AAAA'
          }
        ],
        signal: new AbortController().signal
      },
      () => {}
    )

    expect(nativeAttachCount).toBe(1)
    expect(uploadCheckPolls).toBe(2)
    expect(res.text).toBe('Continuation from ChatGPT Web!')
  })
})
