import { BrowserWindow, app, clipboard, dialog, ipcMain, nativeTheme } from 'electron'
import { IPC_CHANNELS } from '@shared/ipc'
import type {
  AppSettings,
  CaptureWebReplyInput,
  ChatAttachment,
  CreateThreadInput,
  InsertMemoryInput,
  McpApprovalDecision,
  McpPermissionMode,
  RenameThreadInput,
  RouteRequest,
  SendMessageInput,
  SystemInfo,
  ThemeMode,
  UpdateMemoryInput,
  UpsertArtifactInput,
  UpsertMcpServerInput,
  WebTabId,
  WebTabLayoutInput
} from '@shared/types'
import { extractAndPersistArtifacts } from './artifacts/artifactExtractor'
import type { ArtificialAnalysisService } from './artificial-analysis/aaService'
import type { CodeAgentService } from './code-agent/workspaceService'
import type { SwitchboardDatabase } from './db/database'
import type { McpHost } from './mcp/mcpHost'
import type { SharedMemoryEngine } from './memory/memoryEngine'
import type { ConversationOrchestrator } from './orchestrator/conversationOrchestrator'
import type { ProviderRegistry } from './providers/registry'
import type { QuotaLedger } from './quota/quotaLedger'
import type { ModelRouter } from './router/modelRouter'
import type { SecretStore } from './secrets/secretStore'
import { detectInstalledClis } from './system/cliDetector'
import type { WebTabManager } from './webviews/webTabManager'

function assertNonEmptyString(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`${field} must be a non-empty string`)
  }
  return value.trim()
}

function assertWebTabId(value: unknown): WebTabId {
  if (value === 'web-claude' || value === 'web-chatgpt' || value === 'web-gemini') {
    return value
  }
  throw new Error(`Invalid web tab id: ${String(value)}`)
}

export interface MainServices {
  db: SwitchboardDatabase
  secrets: SecretStore
  aaService: ArtificialAnalysisService
  quotaLedger: QuotaLedger
  router: ModelRouter
  memoryEngine: SharedMemoryEngine
  registry: ProviderRegistry
  orchestrator: ConversationOrchestrator
  webTabManager: WebTabManager
  mcpHost: McpHost
  codeAgent: CodeAgentService
}

export function registerIpcHandlers(services: MainServices): void {
  const {
    db,
    secrets,
    aaService,
    quotaLedger,
    router,
    memoryEngine,
    registry,
    orchestrator,
    webTabManager,
    mcpHost,
    codeAgent
  } = services

  ipcMain.handle(IPC_CHANNELS.APP_GET_SYSTEM_INFO, async (): Promise<SystemInfo> => {
    const detectedClis = await detectInstalledClis()
    return {
      appVersion: app.getVersion(),
      electronVersion: process.versions.electron,
      nodeVersion: process.versions.node,
      platform: process.platform,
      dbPath: db.dbPath,
      schemaVersion: db.getSchemaVersion(),
      tablesCount: db.getTableCount(),
      encryptionAvailable: secrets.isEncryptionAvailable(),
      detectedClis
    }
  })

  // --- Threads ---

  ipcMain.handle(IPC_CHANNELS.THREADS_LIST, () => db.listThreads())

  ipcMain.handle(IPC_CHANNELS.THREADS_GET, (_event, id: unknown) => {
    return db.getThread(assertNonEmptyString(id, 'id'))
  })

  ipcMain.handle(IPC_CHANNELS.THREADS_CREATE, (_event, input?: CreateThreadInput) => {
    return db.createThread(input ?? {})
  })

  ipcMain.handle(IPC_CHANNELS.THREADS_RENAME, (_event, input: RenameThreadInput) => {
    const id = assertNonEmptyString(input?.id, 'id')
    const title = assertNonEmptyString(input?.title, 'title')
    return db.renameThread(id, title)
  })

  ipcMain.handle(IPC_CHANNELS.THREADS_DELETE, (_event, id: unknown) => {
    const validId = assertNonEmptyString(id, 'id')
    return { ok: db.deleteThread(validId) }
  })

  // --- Settings ---

  ipcMain.handle(IPC_CHANNELS.SETTINGS_GET_ALL, () => db.getSettings())

  ipcMain.handle(
    IPC_CHANNELS.SETTINGS_SET,
    (_event, key: keyof AppSettings, value: AppSettings[keyof AppSettings]) => {
      if (
        key !== 'activeMode' &&
        key !== 'defaultRoutingProfile' &&
        key !== 'sidebarCollapsed' &&
        key !== 'theme'
      ) {
        throw new Error(`Unsupported setting key: ${String(key)}`)
      }
      const updated = db.setSetting(key, value)
      if (key === 'theme') {
        nativeTheme.themeSource = value as ThemeMode
        const bg = nativeTheme.shouldUseDarkColors ? '#191918' : '#F7F6F2'
        for (const win of BrowserWindow.getAllWindows()) {
          if (!win.isDestroyed()) {
            win.setBackgroundColor(bg)
          }
        }
      }
      return updated
    }
  )

  // --- Artificial Analysis ---

  ipcMain.handle(IPC_CHANNELS.AA_GET_LEADERBOARD, () => {
    return aaService.getLeaderboard()
  })

  ipcMain.handle(IPC_CHANNELS.AA_SET_API_KEY, (_event, apiKey: unknown) => {
    aaService.setApiKey(assertNonEmptyString(apiKey, 'apiKey'))
    return { ok: true }
  })

  ipcMain.handle(IPC_CHANNELS.AA_CLEAR_API_KEY, () => {
    aaService.clearApiKey()
    return { ok: true }
  })

  ipcMain.handle(IPC_CHANNELS.AA_SYNC_NOW, async () => {
    return aaService.syncFromApi()
  })

  ipcMain.handle(
    IPC_CHANNELS.AA_SET_MANUAL_ALIAS,
    (_event, modelKey: unknown, aaSlug: unknown) => {
      aaService.setManualAlias(
        assertNonEmptyString(modelKey, 'modelKey'),
        assertNonEmptyString(aaSlug, 'aaSlug')
      )
      return { ok: true }
    }
  )

  // --- Quota Ledger ---

  ipcMain.handle(IPC_CHANNELS.QUOTA_GET_SNAPSHOT, () => {
    return quotaLedger.getSnapshot()
  })

  ipcMain.handle(
    IPC_CHANNELS.QUOTA_TOGGLE_PROVIDER,
    (_event, providerId: unknown, enabled: unknown) => {
      db.setProviderEnabled(assertNonEmptyString(providerId, 'providerId'), Boolean(enabled))
      return quotaLedger.getSnapshot()
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.QUOTA_SIMULATE_COOLDOWN,
    (_event, modelKey: unknown, durationSeconds: unknown, reason?: unknown) => {
      const key = assertNonEmptyString(modelKey, 'modelKey')
      const seconds =
        typeof durationSeconds === 'number' && Number.isFinite(durationSeconds)
          ? durationSeconds
          : 120
      const text = typeof reason === 'string' && reason.trim() ? reason.trim() : undefined
      quotaLedger.simulateCooldown(key, seconds, text)
      return quotaLedger.getSnapshot()
    }
  )

  ipcMain.handle(IPC_CHANNELS.QUOTA_CLEAR_COOLDOWN, (_event, modelKey: unknown) => {
    quotaLedger.clearCooldown(assertNonEmptyString(modelKey, 'modelKey'))
    return quotaLedger.getSnapshot()
  })

  // --- Router ---

  ipcMain.handle(IPC_CHANNELS.ROUTER_SIMULATE, (_event, input: RouteRequest) => {
    const prompt = assertNonEmptyString(input?.prompt, 'prompt')
    return router.selectRoute({
      ...input,
      prompt
    })
  })

  // --- Shared Memory Pool ---

  ipcMain.handle(
    IPC_CHANNELS.MEMORY_LIST,
    (_event, scope?: 'global' | 'project' | 'thread') => {
      return db.listMemories(scope)
    }
  )

  ipcMain.handle(IPC_CHANNELS.MEMORY_SEARCH, (_event, query: unknown) => {
    const q = typeof query === 'string' ? query.trim() : ''
    if (!q) return db.listMemories()
    return db.searchMemoriesFts(q, 30, 'OR')
  })

  ipcMain.handle(IPC_CHANNELS.MEMORY_ADD, (_event, input: InsertMemoryInput) => {
    return db.insertMemory({
      ...input,
      content: assertNonEmptyString(input?.content, 'content')
    })
  })

  ipcMain.handle(
    IPC_CHANNELS.MEMORY_UPDATE,
    (_event, id: unknown, patch: UpdateMemoryInput) => {
      return db.updateMemory(assertNonEmptyString(id, 'id'), patch ?? {})
    }
  )

  ipcMain.handle(IPC_CHANNELS.MEMORY_DELETE, (_event, id: unknown) => {
    return { ok: db.deleteMemory(assertNonEmptyString(id, 'id')) }
  })

  ipcMain.handle(
    IPC_CHANNELS.MEMORY_PREVIEW_HANDOFF,
    (
      _event,
      threadId: unknown,
      currentPrompt: unknown,
      switchingFromModelKey?: unknown
    ) => {
      const validThreadId = assertNonEmptyString(threadId, 'threadId')
      const prompt = typeof currentPrompt === 'string' ? currentPrompt : ''
      const fromKey = typeof switchingFromModelKey === 'string' ? switchingFromModelKey : null

      return memoryEngine.compileContextForTarget({
        threadId: validThreadId,
        currentPrompt: prompt,
        targetModelKey: 'web-chatgpt:gpt-6.2-sol',
        targetContextWindow: 256000,
        switchingFromModelKey: fromKey
      })
    }
  )

  // --- Providers & Tokens ---

  ipcMain.handle(IPC_CHANNELS.PROVIDERS_GET_STATUS, async () => {
    return registry.getProviderStatuses()
  })

  ipcMain.handle(
    IPC_CHANNELS.PROVIDERS_SET_TOKEN,
    async (_event, providerId: unknown, token: unknown) => {
      registry.setProviderToken(
        assertNonEmptyString(providerId, 'providerId'),
        assertNonEmptyString(token, 'token')
      )
      return registry.getProviderStatuses()
    }
  )

  ipcMain.handle(IPC_CHANNELS.PROVIDERS_CLEAR_TOKEN, async (_event, providerId: unknown) => {
    registry.clearProviderToken(assertNonEmptyString(providerId, 'providerId'))
    return registry.getProviderStatuses()
  })

  // --- Chat Streaming & Abort ---

  ipcMain.handle(IPC_CHANNELS.CHAT_LIST_MESSAGES, (_event, threadId: unknown) => {
    return db.listMessages(assertNonEmptyString(threadId, 'threadId'), 200)
  })

  ipcMain.handle(IPC_CHANNELS.CHAT_SEND_MESSAGE, async (event, input: SendMessageInput) => {
    const threadId = assertNonEmptyString(input?.threadId, 'threadId')
    const rawPrompt = typeof input?.prompt === 'string' ? input.prompt.trim() : ''
    const MAX_ATTACHMENTS = 6
    const MAX_BASE64_LEN = 20_500_000 // ~15 MB binary
    const rawAttachments = Array.isArray(input?.attachments) ? input.attachments.slice(0, MAX_ATTACHMENTS) : []
    const attachments: ChatAttachment[] = []
    for (const item of rawAttachments) {
      if (!item || typeof item.name !== 'string' || typeof item.dataBase64 !== 'string') continue
      if (item.dataBase64.length === 0 || item.dataBase64.length > MAX_BASE64_LEN) continue
      const mimeType =
        typeof item.mimeType === 'string' && item.mimeType.trim()
          ? item.mimeType.trim()
          : 'application/octet-stream'
      const kind: 'image' | 'file' =
        item.kind === 'image' || mimeType.startsWith('image/') ? 'image' : 'file'
      attachments.push({
        id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `${Date.now()}`,
        name: item.name.trim().slice(0, 200) || 'attachment',
        mimeType,
        size: typeof item.size === 'number' && Number.isFinite(item.size) ? Math.max(0, item.size) : 0,
        kind,
        dataBase64: item.dataBase64,
        textContent: typeof item.textContent === 'string' ? item.textContent.slice(0, 64_000) : null
      })
    }

    if (!rawPrompt && attachments.length === 0) {
      throw new Error('prompt must be a non-empty string or include attachments')
    }

    return orchestrator.sendMessage(
      {
        threadId,
        prompt: rawPrompt,
        profile: input?.profile,
        pinnedModelKey: input?.pinnedModelKey,
        workspacePath: input?.workspacePath,
        codePermissionMode: input?.codePermissionMode,
        codeExecutionEngine: input?.codeExecutionEngine,
        nativeCliProviderId: input?.nativeCliProviderId,
        temporary: Boolean(input?.temporary),
        ephemeralHistory: Array.isArray(input?.ephemeralHistory) ? input.ephemeralHistory : undefined,
        attachments
      },
      (streamEvent) => {
        if (!event.sender.isDestroyed()) {
          event.sender.send(IPC_CHANNELS.CHAT_STREAM_EVENT, streamEvent)
        }
      }
    )
  })

  ipcMain.handle(IPC_CHANNELS.CHAT_ABORT, (_event, requestId: unknown) => {
    return { ok: orchestrator.abort(assertNonEmptyString(requestId, 'requestId')) }
  })

  // --- Web Tabs (WebContentsView + Handoff Bridge) ---

  ipcMain.handle(IPC_CHANNELS.WEBTABS_SET_LAYOUT, (_event, input: WebTabLayoutInput) => {
    const activeTabId = assertWebTabId(input?.activeTabId)
    return webTabManager.setLayout({
      visible: Boolean(input?.visible),
      activeTabId,
      bounds: input?.bounds
    })
  })

  ipcMain.handle(
    IPC_CHANNELS.WEBTABS_NAVIGATE,
    (_event, tabId: unknown, action: unknown) => {
      const validTab = assertWebTabId(tabId)
      if (action !== 'back' && action !== 'forward' && action !== 'reload' && action !== 'home') {
        throw new Error(`Invalid navigation action: ${String(action)}`)
      }
      return webTabManager.navigate(validTab, action)
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.WEBTABS_LOAD_URL,
    (_event, tabId: unknown, url: unknown) => {
      return webTabManager.loadUrl(assertWebTabId(tabId), assertNonEmptyString(url, 'url'))
    }
  )

  ipcMain.handle(IPC_CHANNELS.WEBTABS_CLEAR_SESSION, (_event, tabId: unknown) => {
    return webTabManager.clearSession(assertWebTabId(tabId))
  })

  ipcMain.handle(
    IPC_CHANNELS.WEBTABS_COPY_HANDOFF,
    (_event, threadId: unknown, targetTabId: unknown, currentPrompt?: unknown) => {
      const validThreadId = assertNonEmptyString(threadId, 'threadId')
      const validTab = assertWebTabId(targetTabId)
      const prompt = typeof currentPrompt === 'string' ? currentPrompt : ''

      const compiled = memoryEngine.compileContextForTarget({
        threadId: validThreadId,
        currentPrompt: prompt,
        targetModelKey: validTab,
        targetContextWindow: 128000,
        switchingFromModelKey: 'switchboard-router'
      })
      clipboard.writeText(compiled.handoffMarkdown)
      return {
        ok: true,
        estimatedTokens: compiled.estimatedTokens,
        markdown: compiled.handoffMarkdown
      }
    }
  )

  ipcMain.handle(IPC_CHANNELS.WEBTABS_CAPTURE_REPLY, (_event, input: CaptureWebReplyInput) => {
    const threadId = assertNonEmptyString(input?.threadId, 'threadId')
    const tabId = assertWebTabId(input?.tabId)
    const assistantReply = assertNonEmptyString(input?.assistantReply, 'assistantReply')

    if (input?.userPrompt?.trim()) {
      db.appendMessage({
        threadId,
        role: 'user',
        blocks: [{ type: 'text', text: input.userPrompt.trim() }],
        inputTokens: memoryEngine.estimateTokens(input.userPrompt.trim())
      })
    }

    const extracted = extractAndPersistArtifacts(db, {
      threadId,
      text: assistantReply,
      authoredByModel: tabId
    })

    const blocks: Array<
      | { type: 'text'; text: string }
      | { type: 'artifact_ref'; artifactId: string; title: string; version: number }
    > = []
    if (extracted.cleanedText) {
      blocks.push({ type: 'text', text: extracted.cleanedText })
    }
    for (const ref of extracted.artifactRefs) {
      blocks.push(ref)
    }

    const saved = db.appendMessage({
      threadId,
      role: 'assistant',
      providerId: tabId,
      modelId: tabId,
      routingReason: `Captured from ${tabId} Web Tab`,
      blocks,
      outputTokens: memoryEngine.estimateTokens(assistantReply)
    })

    memoryEngine.updateRollingStateExtractive(threadId)
    return saved
  })

  ipcMain.handle(IPC_CHANNELS.WEBTABS_GET_STATUSES, () => {
    return webTabManager.getCachedStatuses()
  })

  ipcMain.handle(IPC_CHANNELS.WEBTABS_PROBE_ALL, (_event, loadIfNeeded?: unknown) => {
    return webTabManager.probeAllTabs(Boolean(loadIfNeeded))
  })

  ipcMain.handle(
    IPC_CHANNELS.WEBTABS_PROBE_TAB,
    (_event, tabId: unknown, loadIfNeeded?: unknown) => {
      return webTabManager.probeTab(assertWebTabId(tabId), Boolean(loadIfNeeded))
    }
  )

  ipcMain.handle(IPC_CHANNELS.WEBTABS_DISCOVER_MODELS, (_event, tabId: unknown) => {
    return webTabManager.discoverModels(assertWebTabId(tabId))
  })

  // --- Artifacts ---

  ipcMain.handle(IPC_CHANNELS.ARTIFACTS_LIST_BY_THREAD, (_event, threadId: unknown) => {
    return db.listArtifactsByThread(assertNonEmptyString(threadId, 'threadId'))
  })

  ipcMain.handle(IPC_CHANNELS.ARTIFACTS_UPSERT, (_event, input: UpsertArtifactInput) => {
    const threadId = assertNonEmptyString(input?.threadId, 'threadId')
    const title = assertNonEmptyString(input?.title, 'title')
    const content = assertNonEmptyString(input?.content, 'content')
    return db.upsertArtifactVersion({
      id: input?.id,
      threadId,
      title,
      artifactType: input?.artifactType ?? 'code',
      language: input?.language ?? null,
      content,
      authoredByModel: input?.authoredByModel ?? 'user'
    })
  })

  ipcMain.handle(IPC_CHANNELS.ARTIFACTS_DELETE, (_event, artifactId: unknown) => {
    return { ok: db.deleteArtifact(assertNonEmptyString(artifactId, 'artifactId')) }
  })

  // --- MCP Plugins Host ---

  ipcMain.handle(IPC_CHANNELS.MCP_LIST_SERVERS, () => {
    return mcpHost.listServerStatuses()
  })

  ipcMain.handle(IPC_CHANNELS.MCP_UPSERT_SERVER, (_event, input: UpsertMcpServerInput) => {
    db.upsertMcpServer({
      id: input?.id,
      name: assertNonEmptyString(input?.name, 'name'),
      transport: input?.transport === 'streamable_http' ? 'streamable_http' : 'stdio',
      config: input?.config,
      enabled: input?.enabled,
      permissionMode: input?.permissionMode
    })
    return mcpHost.listServerStatuses()
  })

  ipcMain.handle(IPC_CHANNELS.MCP_DELETE_SERVER, async (_event, serverId: unknown) => {
    const id = assertNonEmptyString(serverId, 'serverId')
    await mcpHost.disconnectServer(id).catch(() => {})
    db.deleteMcpServer(id)
    return mcpHost.listServerStatuses()
  })

  ipcMain.handle(IPC_CHANNELS.MCP_CONNECT_SERVER, async (_event, serverId: unknown) => {
    return mcpHost.connectServer(assertNonEmptyString(serverId, 'serverId'))
  })

  ipcMain.handle(IPC_CHANNELS.MCP_DISCONNECT_SERVER, async (_event, serverId: unknown) => {
    return mcpHost.disconnectServer(assertNonEmptyString(serverId, 'serverId'))
  })

  ipcMain.handle(
    IPC_CHANNELS.MCP_SET_PERMISSION,
    (_event, serverId: unknown, mode: McpPermissionMode) => {
      if (mode !== 'always_allow' && mode !== 'ask' && mode !== 'deny') {
        throw new Error(`Invalid permission mode: ${String(mode)}`)
      }
      db.setMcpServerPermissionMode(assertNonEmptyString(serverId, 'serverId'), mode)
      return mcpHost.listServerStatuses()
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.MCP_TOGGLE_SERVER,
    async (_event, serverId: unknown, enabled: unknown) => {
      const id = assertNonEmptyString(serverId, 'serverId')
      const flag = Boolean(enabled)
      db.setMcpServerEnabled(id, flag)
      if (!flag) {
        await mcpHost.disconnectServer(id).catch(() => {})
      }
      return mcpHost.listServerStatuses()
    }
  )

  ipcMain.handle(IPC_CHANNELS.MCP_LIST_TOOLS, () => {
    return mcpHost.getActiveTools()
  })

  ipcMain.handle(
    IPC_CHANNELS.MCP_CALL_TOOL,
    async (_event, qualifiedName: unknown, args?: Record<string, unknown>) => {
      return mcpHost.callTool(
        assertNonEmptyString(qualifiedName, 'qualifiedName'),
        args && typeof args === 'object' ? args : {}
      )
    }
  )

  ipcMain.handle(IPC_CHANNELS.MCP_IMPORT_CLAUDE_CONFIG, (_event, rawJson: unknown) => {
    const result = mcpHost.importClaudeDesktopJson(assertNonEmptyString(rawJson, 'rawJson'))
    return {
      importedCount: result.importedCount,
      servers: mcpHost.listServerStatuses()
    }
  })

  ipcMain.handle(IPC_CHANNELS.MCP_DETECT_CLAUDE_CONFIG, () => {
    return mcpHost.detectLocalClaudeDesktopConfig()
  })

  ipcMain.handle(
    IPC_CHANNELS.MCP_RESOLVE_APPROVAL,
    (_event, approvalId: unknown, decision: McpApprovalDecision) => {
      if (decision !== 'allow_once' && decision !== 'allow_always' && decision !== 'deny') {
        throw new Error(`Invalid approval decision: ${String(decision)}`)
      }
      const id = assertNonEmptyString(approvalId, 'approvalId')
      const resolved = mcpHost.resolveApproval(id, decision) || orchestrator.resolveLocalApproval(id, decision)
      return { ok: resolved }
    }
  )

  // --- Code Mode Workspace ---

  ipcMain.handle(IPC_CHANNELS.CODE_PICK_WORKSPACE, async () => {
    const res = await dialog.showOpenDialog({
      properties: ['openDirectory', 'createDirectory'],
      title: 'Select Project Folder for Code Mode'
    })
    return {
      canceled: res.canceled || res.filePaths.length === 0,
      path: res.canceled ? null : (res.filePaths[0] ?? null)
    }
  })

  ipcMain.handle(
    IPC_CHANNELS.CODE_SET_THREAD_WORKSPACE,
    (_event, threadId: unknown, workspacePath: unknown) => {
      return db.setThreadWorkspace(
        assertNonEmptyString(threadId, 'threadId'),
        assertNonEmptyString(workspacePath, 'workspacePath')
      )
    }
  )

  ipcMain.handle(IPC_CHANNELS.CODE_LIST_TREE, (_event, workspacePath: unknown) => {
    return codeAgent.listTree(assertNonEmptyString(workspacePath, 'workspacePath'))
  })

  ipcMain.handle(
    IPC_CHANNELS.CODE_READ_FILE,
    (_event, workspacePath: unknown, relativePath: unknown) => {
      return codeAgent.readFile(
        assertNonEmptyString(workspacePath, 'workspacePath'),
        assertNonEmptyString(relativePath, 'relativePath')
      )
    }
  )

  ipcMain.handle(IPC_CHANNELS.CODE_LIST_CHANGES, (_event, threadId: unknown) => {
    return codeAgent.listChanges(assertNonEmptyString(threadId, 'threadId'))
  })

  ipcMain.handle(IPC_CHANNELS.CODE_UNDO_CHANGE, (_event, changeId: unknown) => {
    return codeAgent.undoChange(assertNonEmptyString(changeId, 'changeId'))
  })

  ipcMain.handle(
    IPC_CHANNELS.CODE_RUN_COMMAND,
    (_event, threadId: unknown, workspacePath: unknown, command: unknown) => {
      return codeAgent.runCommand(
        assertNonEmptyString(threadId, 'threadId'),
        assertNonEmptyString(workspacePath, 'workspacePath'),
        assertNonEmptyString(command, 'command')
      )
    }
  )
}
