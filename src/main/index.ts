import { existsSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { app, BrowserWindow, nativeTheme, session, shell } from 'electron'
import type { ChatStreamEvent } from '@shared/types'
import { ArtificialAnalysisService } from './artificial-analysis/aaService'
import { CodeAgentService, resolveSafePath } from './code-agent/workspaceService'
import { SwitchboardDatabase } from './db/database'
import { registerIpcHandlers } from './ipc'
import { McpHost } from './mcp/mcpHost'
import { parseToolCalls } from './mcp/toolProtocol'
import { SharedMemoryEngine } from './memory/memoryEngine'
import { ConversationOrchestrator } from './orchestrator/conversationOrchestrator'
import { seedDefaultProviderCatalog } from './providers/catalog'
import { ProviderRegistry } from './providers/registry'
import { ProviderExecutionError, type ProviderAdapter } from './providers/types'
import { WebSessionAdapter, type WebTabBridgeDriver } from './providers/web/webSessionAdapter'
import { QuotaLedger } from './quota/quotaLedger'
import { ModelRouter } from './router/modelRouter'
import { SecretStore } from './secrets/secretStore'
import { registerMediaProxyProtocol, registerMediaProxyScheme } from './webviews/mediaProxy'
import { WebTabManager } from './webviews/webTabManager'

registerMediaProxyScheme()
app.setName('Switchboard')
if (process.platform === 'win32') {
  app.setAppUserModelId('com.switchboard.app')
}

function resolveAppIconPath(): string | undefined {
  const iconFile = process.platform === 'win32' ? 'icon.ico' : 'icon.png'
  const candidate = join(__dirname, '../../assets', iconFile)
  return existsSync(candidate) ? candidate : undefined
}

let db: SwitchboardDatabase | null = null
let webTabManager: WebTabManager | null = null
let mcpHost: McpHost | null = null

function createServices(database: SwitchboardDatabase) {
  const secrets = new SecretStore(database)
  seedDefaultProviderCatalog(database)
  const aaService = new ArtificialAnalysisService(database, secrets)
  aaService.ensureSeeded()
  const quotaLedger = new QuotaLedger(database)
  const router = new ModelRouter(database, quotaLedger)
  const memoryEngine = new SharedMemoryEngine(database)
  const tabs = new WebTabManager(database, aaService)
  const registry = new ProviderRegistry(database, secrets, undefined, tabs)
  const host = new McpHost(database)
  const codeAgent = new CodeAgentService()
  const orchestrator = new ConversationOrchestrator(
    database,
    registry,
    router,
    quotaLedger,
    memoryEngine,
    host,
    codeAgent
  )

  return {
    db: database,
    secrets,
    aaService,
    quotaLedger,
    router,
    memoryEngine,
    registry,
    orchestrator,
    webTabManager: tabs,
    mcpHost: host,
    codeAgent
  }
}

async function runSmokeTest(): Promise<void> {
  const tempDbPath = join(tmpdir(), `switchboard-smoke-${Date.now()}.db`)
  const smokeDb = new SwitchboardDatabase(tempDbPath)
  try {
    smokeDb.runMigrations()
    const services = createServices(smokeDb)

    const created = smokeDb.createThread({ title: 'Smoke Test Thread' })
    const renamed = smokeDb.renameThread(created.id, 'Smoke Test Verified')
    smokeDb.insertMemory({
      content: 'Prefer strict TypeScript and clean modular architecture.',
      tags: ['typescript', 'architecture'],
      pinned: true
    })
    const ftsMatches = smokeDb.searchMemoriesFts('TypeScript')

    // Phase 1 check
    const lightRoute = services.router.selectRoute({
      prompt: 'What is the capital of Japan?',
      profile: 'smart_stretcher'
    })
    const hardRoute = services.router.selectRoute({
      prompt: 'Refactor this TypeScript async worker queue and fix the concurrency deadlock.',
      profile: 'smart_stretcher',
      mode: 'code'
    })
    const firstModelKey = hardRoute.selected?.modelKey
    if (!firstModelKey) {
      throw new Error('Expected a selected model for hardRoute')
    }
    services.quotaLedger.simulateCooldown(firstModelKey, 60, 'Smoke 429 test')
    const failoverRoute = services.router.selectRoute({
      prompt: 'Refactor this TypeScript async worker queue and fix the concurrency deadlock.',
      profile: 'smart_stretcher',
      mode: 'code'
    })

    // Phase 2 check: Orchestrator end-to-end streaming + 429 failover with mock adapters
    const smokeAdapters: ProviderAdapter[] = [
      {
        providerId: 'free-google-aistudio',
        kind: 'free_endpoint',
        vendor: 'google',
        checkAvailability: async () => ({
          ready: true,
          hasToken: true,
          cliInstalled: false,
          cliPath: null,
          statusMessage: 'Smoke ready'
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
          statusMessage: 'Smoke ready'
        }),
        streamTurn: async (_req, onEvent) => {
          onEvent({ type: 'delta', text: 'Failover response verified.' })
          return { text: 'Failover response verified.', inputTokens: 20, outputTokens: 5 }
        }
      }
    ]
    const smokeRegistry = new ProviderRegistry(smokeDb, services.secrets, smokeAdapters)
    const smokeOrch = new ConversationOrchestrator(
      smokeDb,
      smokeRegistry,
      services.router,
      services.quotaLedger,
      services.memoryEngine
    )
    const smokeThread = smokeDb.createThread({ title: 'New Conversation' })
    const events: ChatStreamEvent[] = []
    const ack = await smokeOrch.sendMessage(
      {
        threadId: smokeThread.id,
        prompt: 'What is 2+2?',
        profile: 'smart_stretcher'
      },
      (e) => events.push(e)
    )
    await smokeOrch.waitForRequest(ack.requestId)

    const phase2FailoverSeen = events.some((e) => e.type === 'failover')
    const phase2DoneEvent = events.find((e) => e.type === 'done')
    const phase2Verified =
      phase2FailoverSeen &&
      phase2DoneEvent?.type === 'done' &&
      phase2DoneEvent.message.blocks.some((b) => b.type === 'switch_notice')

    // Phase 3 check: Cross-model artifact creation (v1 by Claude -> v2 by Gemini)
    const artThread = smokeDb.createThread({ title: 'Artifact Smoke' })
    const artV1 = smokeDb.upsertArtifactVersion({
      threadId: artThread.id,
      title: 'System Diagram',
      artifactType: 'mermaid',
      language: 'mermaid',
      content: 'flowchart LR\n  A[User] --> B[Router]',
      authoredByModel: 'cli-claude:claude-sonnet-5-5'
    })
    const artV2 = smokeDb.upsertArtifactVersion({
      threadId: artThread.id,
      title: 'System Diagram',
      artifactType: 'mermaid',
      language: 'mermaid',
      content: 'flowchart LR\n  A[User] --> B[Router] --> C[Gemini]',
      authoredByModel: 'free-google-aistudio:gemini-4-neon'
    })
    const phase3Verified =
      artV1.currentVersion === 1 &&
      artV2.currentVersion === 2 &&
      artV2.versions.length === 2 &&
      artV2.versions[0]?.authoredByModel === 'cli-claude:claude-sonnet-5-5' &&
      artV2.versions[1]?.authoredByModel === 'free-google-aistudio:gemini-4-neon'

    // Phase 4 check: MCP config import + tool call parser
    const importedMcp = services.mcpHost.importClaudeDesktopJson(
      JSON.stringify({
        mcpServers: {
          filesystem: { command: 'npx', args: ['-y', '@modelcontextprotocol/server-filesystem', '.'] }
        }
      })
    )
    const parsedTool = parseToolCalls(
      'Checking files.\n<switchboard_tool_call name="filesystem__list_dir">{"path":"."}</switchboard_tool_call>'
    )
    const phase4Verified =
      importedMcp.importedCount === 1 &&
      parsedTool.toolCalls.length === 1 &&
      parsedTool.toolCalls[0]?.qualifiedName === 'filesystem__list_dir'

    // Phase 5 check: CodeAgentService path containment + write/edit/diff/undo cycle
    const smokeWs = join(tmpdir(), `switchboard-ws-${Date.now()}`)
    mkdirSync(smokeWs, { recursive: true })
    let pathBlocked = false
    try {
      resolveSafePath(smokeWs, '../outside.txt')
    } catch {
      pathBlocked = true
    }
    const wsWrite = services.codeAgent.writeFileWithSnapshot({
      threadId: created.id,
      workspaceRoot: smokeWs,
      relPath: 'hello.ts',
      content: 'export const x = 1\n',
      authoredByModel: 'cli-claude:claude-sonnet-5-5'
    })
    const wsEdit = services.codeAgent.editFileWithSnapshot({
      threadId: created.id,
      workspaceRoot: smokeWs,
      relPath: 'hello.ts',
      target: 'const x = 1',
      replacement: 'const x = 2',
      authoredByModel: 'free-google-aistudio:gemini-4-neon'
    })
    const wsUndo = services.codeAgent.undoChange(wsEdit.id)
    const revertedContent = services.codeAgent.readFile(smokeWs, 'hello.ts').content
    rmSync(smokeWs, { recursive: true, force: true })
    const phase5Verified =
      pathBlocked &&
      wsWrite.addedCount >= 1 &&
      wsEdit.addedCount === 1 &&
      wsEdit.removedCount === 1 &&
      wsUndo.ok &&
      revertedContent.includes('const x = 1')

    // Web Bridge check: ModelRouter with includeWebTabs + WebSessionAdapter failover
    const webRoute = services.router.selectRoute({
      prompt: 'Design a distributed cache architecture with failover guarantees.',
      profile: 'max_intelligence',
      includeWebTabs: true
    })
    const webRouteIncludesWeb = Boolean(
      webRoute.selected?.providerKind === 'web_tab' ||
        webRoute.fallbacks.some((f) => f.providerKind === 'web_tab')
    )
    let webScriptStep = 0
    const smokeWebDriver: WebTabBridgeDriver = {
      getTabStatus: (tabId) => ({
        tabId,
        displayName: tabId,
        url: 'https://claude.ai',
        loaded: true,
        state: 'ready',
        detectedModel: 'Sonnet 5.5',
        availableModels: ['Sonnet 5.5'],
        statusMessage: 'Ready',
        checkedAt: Date.now()
      }),
      ensureTabReadyForBridge: async () => {},
      releaseTabAfterBridge: () => {},
      executeScript: async (_tabId, script) => {
        if (script.includes('responseCount') && script.includes('availableModels')) {
          return {
            state: 'ready',
            url: 'https://claude.ai/new',
            detectedModel: 'Sonnet 5.5',
            availableModels: ['Sonnet 5.5'],
            rateLimitText: null,
            responseCount: 0,
            latestText: '',
            isGenerating: false
          } as never
        }
        if (script.includes('picker_not_present')) {
          return {
            status: 'already_selected',
            activeLabel: 'Sonnet 5.5',
            availableOptions: ['Sonnet 5.5']
          } as never
        }
        if (script.includes('selectNodeContents')) {
          return { ok: true, isTextarea: false } as never
        }
        if (script.includes('needsEnterKey')) {
          return { composerFound: true, hasText: true, submitted: true, needsEnterKey: false } as never
        }
        if (script.includes('latestMarkdown')) {
          webScriptStep += 1
          return {
            state: 'ready',
            url: 'https://claude.ai/chat/1',
            rateLimitText: null,
            responseCount: 1,
            latestMarkdown: 'Web bridge reply verified.',
            isGenerating: webScriptStep < 2
          } as never
        }
        return {} as never
      },
      insertText: async () => {},
      pressKey: async () => {},
      navigateToUrl: async () => {},
      withTabLock: async (_tabId, fn) => fn(),
      getThreadBinding: () => null,
      setThreadBinding: () => {},
      reportBridgeStatus: () => {}
    }
    const smokeWebAdapter = new WebSessionAdapter('web-claude', 'anthropic', smokeWebDriver, {
      pollIntervalMs: 5,
      stablePollsRequired: 2
    })
    const webDeltas: string[] = []
    const webTurnResult = await smokeWebAdapter.streamTurn(
      {
        threadId: created.id,
        providerId: 'web-claude',
        modelId: 'claude-sonnet-5-5',
        modelKey: 'web-claude:claude-sonnet-5-5',
        systemContext: '',
        recentMessages: [],
        currentPrompt: 'Ping web bridge',
        signal: new AbortController().signal
      },
      (ev) => {
        if (ev.type === 'delta') webDeltas.push(ev.text)
      }
    )
    const webBridgeVerified =
      webRouteIncludesWeb &&
      webTurnResult.text === 'Web bridge reply verified.' &&
      webDeltas.join('') === 'Web bridge reply verified.'

    const deleted = smokeDb.deleteThread(renamed.id)

    const summary = {
      schemaVersion: smokeDb.getSchemaVersion(),
      tablesCount: smokeDb.getTableCount(),
      fts5Verified: ftsMatches.length === 1,
      threadCrudVerified: deleted && renamed.title === 'Smoke Test Verified',
      encryptionAvailable: services.secrets.isEncryptionAvailable(),
      aaModelsCount: smokeDb.getAaModelCount(),
      lightRouteModel: lightRoute.selected?.modelKey ?? null,
      hardRouteModel: firstModelKey,
      failoverModel: failoverRoute.selected?.modelKey ?? null,
      failoverSwitched: Boolean(
        failoverRoute.selected && failoverRoute.selected.modelKey !== firstModelKey
      ),
      phase1Verified: true,
      phase2Verified,
      phase3Verified,
      phase4Verified,
      phase5Verified,
      webBridgeVerified,
      electronVersion: process.versions.electron,
      nodeVersion: process.versions.node
    }

    if (
      !summary.fts5Verified ||
      !summary.threadCrudVerified ||
      summary.schemaVersion < 1 ||
      summary.aaModelsCount < 10 ||
      !summary.failoverSwitched ||
      !summary.phase2Verified ||
      !summary.phase3Verified ||
      !summary.phase4Verified ||
      !summary.phase5Verified ||
      !summary.webBridgeVerified
    ) {
      throw new Error(`Smoke test assertions failed: ${JSON.stringify(summary)}`)
    }

    console.log(`SMOKE_TEST_OK ${JSON.stringify(summary)}`)
    smokeDb.close()
    rmSync(tempDbPath, { force: true })
    rmSync(`${tempDbPath}-wal`, { force: true })
    rmSync(`${tempDbPath}-shm`, { force: true })
    app.exit(0)
  } catch (err) {
    console.error('SMOKE_TEST_FAILED', err)
    try {
      smokeDb.close()
    } catch {
      // ignore close error
    }
    app.exit(1)
  }
}

function configureCsp(): void {
  const isDev = Boolean(process.env['ELECTRON_RENDERER_URL'])
  const csp = isDev
    ? "default-src 'self' http://localhost:* ws://localhost:*; script-src 'self' 'unsafe-inline' http://localhost:*; style-src 'self' 'unsafe-inline' http://localhost:*; img-src 'self' data: blob: https: switchboard-media:; font-src 'self' data:; frame-src 'self' blob:; object-src 'self' blob:; connect-src 'self' data: blob: switchboard-media: http://localhost:* ws://localhost:*;"
    : "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https: switchboard-media:; font-src 'self' data:; frame-src 'self' blob:; object-src 'self' blob:; connect-src 'self' data: blob: switchboard-media:;"

  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [csp]
      }
    })
  })
}

function createMainWindow(tabs: WebTabManager): BrowserWindow {
  const appIconPath = resolveAppIconPath()
  const win = new BrowserWindow({
    width: 1320,
    height: 840,
    minWidth: 960,
    minHeight: 640,
    show: false,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#191918' : '#F7F6F2',
    title: 'Switchboard',
    ...(appIconPath ? { icon: appIconPath } : {}),
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  win.once('ready-to-show', () => {
    if (!win.isDestroyed()) {
      win.show()
    }
  })

  tabs.attachWindow(win)

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) {
      void shell.openExternal(url)
    }
    return { action: 'deny' }
  })

  win.on('closed', () => {
    tabs.destroyAll()
  })

  if (process.env['ELECTRON_RENDERER_URL']) {
    void win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    void win.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return win
}

app.whenReady().then(() => {
  if (process.argv.includes('--smoke-test')) {
    void runSmokeTest()
    return
  }

  configureCsp()
  registerMediaProxyProtocol()

  const dbPath = join(app.getPath('userData'), 'switchboard.db')
  db = new SwitchboardDatabase(dbPath)
  db.runMigrations()

  const initialSettings = db.getSettings()
  nativeTheme.themeSource = initialSettings.theme
  nativeTheme.on('updated', () => {
    const bg = nativeTheme.shouldUseDarkColors ? '#191918' : '#F7F6F2'
    for (const win of BrowserWindow.getAllWindows()) {
      if (!win.isDestroyed()) {
        win.setBackgroundColor(bg)
      }
    }
  })

  const services = createServices(db)
  webTabManager = services.webTabManager
  mcpHost = services.mcpHost
  registerIpcHandlers(services)

  const mainWin = createMainWindow(webTabManager)
  mainWin.webContents.once('did-finish-load', () => {
    setTimeout(() => {
      void webTabManager?.preloadEnabledTabs()
    }, 300)
  })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0 && webTabManager) {
      const activatedWin = createMainWindow(webTabManager)
      activatedWin.webContents.once('did-finish-load', () => {
        setTimeout(() => {
          void webTabManager?.preloadEnabledTabs()
        }, 300)
      })
    }
  })
})

app.on('before-quit', () => {
  void mcpHost?.disconnectAll()
  mcpHost = null
  webTabManager?.destroyAll()
  webTabManager = null
  db?.close()
  db = null
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
