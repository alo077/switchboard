import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { IPC_CHANNELS, type SwitchboardApi } from '@shared/ipc'
import type {
  AppSettings,
  CaptureWebReplyInput,
  ChatStreamEvent,
  CreateThreadInput,
  InsertMemoryInput,
  McpApprovalDecision,
  McpPermissionMode,
  RenameThreadInput,
  RouteRequest,
  SendMessageInput,
  UpdateMemoryInput,
  UpsertArtifactInput,
  UpsertMcpServerInput,
  WebSessionStatus,
  WebTabId,
  WebTabLayoutInput
} from '@shared/types'

const api: SwitchboardApi = {
  app: {
    getSystemInfo: () => ipcRenderer.invoke(IPC_CHANNELS.APP_GET_SYSTEM_INFO)
  },
  threads: {
    list: () => ipcRenderer.invoke(IPC_CHANNELS.THREADS_LIST),
    get: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.THREADS_GET, id),
    create: (input?: CreateThreadInput) => ipcRenderer.invoke(IPC_CHANNELS.THREADS_CREATE, input),
    rename: (input: RenameThreadInput) => ipcRenderer.invoke(IPC_CHANNELS.THREADS_RENAME, input),
    delete: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.THREADS_DELETE, id)
  },
  settings: {
    getAll: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_GET_ALL),
    set: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) =>
      ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_SET, key, value)
  },
  aa: {
    getLeaderboard: () => ipcRenderer.invoke(IPC_CHANNELS.AA_GET_LEADERBOARD),
    setApiKey: (apiKey: string) => ipcRenderer.invoke(IPC_CHANNELS.AA_SET_API_KEY, apiKey),
    clearApiKey: () => ipcRenderer.invoke(IPC_CHANNELS.AA_CLEAR_API_KEY),
    syncNow: () => ipcRenderer.invoke(IPC_CHANNELS.AA_SYNC_NOW),
    setManualAlias: (modelKey: string, aaSlug: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.AA_SET_MANUAL_ALIAS, modelKey, aaSlug)
  },
  quota: {
    getSnapshot: () => ipcRenderer.invoke(IPC_CHANNELS.QUOTA_GET_SNAPSHOT),
    toggleProvider: (providerId: string, enabled: boolean) =>
      ipcRenderer.invoke(IPC_CHANNELS.QUOTA_TOGGLE_PROVIDER, providerId, enabled),
    simulateCooldown: (modelKey: string, durationSeconds: number, reason?: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.QUOTA_SIMULATE_COOLDOWN, modelKey, durationSeconds, reason),
    clearCooldown: (modelKey: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.QUOTA_CLEAR_COOLDOWN, modelKey)
  },
  router: {
    simulate: (input: RouteRequest) => ipcRenderer.invoke(IPC_CHANNELS.ROUTER_SIMULATE, input)
  },
  memory: {
    list: (scope?: 'global' | 'project' | 'thread') =>
      ipcRenderer.invoke(IPC_CHANNELS.MEMORY_LIST, scope),
    search: (query: string) => ipcRenderer.invoke(IPC_CHANNELS.MEMORY_SEARCH, query),
    add: (input: InsertMemoryInput) => ipcRenderer.invoke(IPC_CHANNELS.MEMORY_ADD, input),
    update: (id: string, patch: UpdateMemoryInput) =>
      ipcRenderer.invoke(IPC_CHANNELS.MEMORY_UPDATE, id, patch),
    delete: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.MEMORY_DELETE, id),
    previewHandoff: (
      threadId: string,
      currentPrompt: string,
      switchingFromModelKey?: string | null
    ) =>
      ipcRenderer.invoke(
        IPC_CHANNELS.MEMORY_PREVIEW_HANDOFF,
        threadId,
        currentPrompt,
        switchingFromModelKey
      )
  },
  providers: {
    getStatus: () => ipcRenderer.invoke(IPC_CHANNELS.PROVIDERS_GET_STATUS),
    setToken: (providerId: string, token: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.PROVIDERS_SET_TOKEN, providerId, token),
    clearToken: (providerId: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.PROVIDERS_CLEAR_TOKEN, providerId)
  },
  chat: {
    listMessages: (threadId: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.CHAT_LIST_MESSAGES, threadId),
    sendMessage: (input: SendMessageInput) =>
      ipcRenderer.invoke(IPC_CHANNELS.CHAT_SEND_MESSAGE, input),
    abort: (requestId: string) => ipcRenderer.invoke(IPC_CHANNELS.CHAT_ABORT, requestId),
    onStreamEvent: (callback: (event: ChatStreamEvent) => void) => {
      const listener = (_event: IpcRendererEvent, payload: ChatStreamEvent): void => {
        callback(payload)
      }
      ipcRenderer.on(IPC_CHANNELS.CHAT_STREAM_EVENT, listener)
      return () => {
        ipcRenderer.removeListener(IPC_CHANNELS.CHAT_STREAM_EVENT, listener)
      }
    }
  },
  webTabs: {
    setLayout: (input: WebTabLayoutInput) =>
      ipcRenderer.invoke(IPC_CHANNELS.WEBTABS_SET_LAYOUT, input),
    navigate: (tabId: WebTabId, action: 'back' | 'forward' | 'reload' | 'home') =>
      ipcRenderer.invoke(IPC_CHANNELS.WEBTABS_NAVIGATE, tabId, action),
    loadUrl: (tabId: WebTabId, url: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.WEBTABS_LOAD_URL, tabId, url),
    clearSession: (tabId: WebTabId) =>
      ipcRenderer.invoke(IPC_CHANNELS.WEBTABS_CLEAR_SESSION, tabId),
    copyHandoff: (threadId: string, targetTabId: WebTabId, currentPrompt?: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.WEBTABS_COPY_HANDOFF, threadId, targetTabId, currentPrompt),
    captureReply: (input: CaptureWebReplyInput) =>
      ipcRenderer.invoke(IPC_CHANNELS.WEBTABS_CAPTURE_REPLY, input),
    getStatuses: () => ipcRenderer.invoke(IPC_CHANNELS.WEBTABS_GET_STATUSES),
    probeAll: (loadIfNeeded?: boolean) =>
      ipcRenderer.invoke(IPC_CHANNELS.WEBTABS_PROBE_ALL, loadIfNeeded),
    probeTab: (tabId: WebTabId, loadIfNeeded?: boolean) =>
      ipcRenderer.invoke(IPC_CHANNELS.WEBTABS_PROBE_TAB, tabId, loadIfNeeded),
    discoverModels: (tabId: WebTabId) =>
      ipcRenderer.invoke(IPC_CHANNELS.WEBTABS_DISCOVER_MODELS, tabId),
    onStatusChanged: (callback: (statuses: WebSessionStatus[]) => void) => {
      const listener = (_event: IpcRendererEvent, statuses: WebSessionStatus[]): void => {
        callback(statuses)
      }
      ipcRenderer.on(IPC_CHANNELS.WEBTABS_STATUS_CHANGED, listener)
      return () => {
        ipcRenderer.removeListener(IPC_CHANNELS.WEBTABS_STATUS_CHANGED, listener)
      }
    }
  },
  artifacts: {
    listByThread: (threadId: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.ARTIFACTS_LIST_BY_THREAD, threadId),
    upsert: (input: UpsertArtifactInput) =>
      ipcRenderer.invoke(IPC_CHANNELS.ARTIFACTS_UPSERT, input),
    delete: (artifactId: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.ARTIFACTS_DELETE, artifactId)
  },
  mcp: {
    listServers: () => ipcRenderer.invoke(IPC_CHANNELS.MCP_LIST_SERVERS),
    upsertServer: (input: UpsertMcpServerInput) =>
      ipcRenderer.invoke(IPC_CHANNELS.MCP_UPSERT_SERVER, input),
    deleteServer: (serverId: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.MCP_DELETE_SERVER, serverId),
    connectServer: (serverId: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.MCP_CONNECT_SERVER, serverId),
    disconnectServer: (serverId: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.MCP_DISCONNECT_SERVER, serverId),
    setPermission: (serverId: string, mode: McpPermissionMode) =>
      ipcRenderer.invoke(IPC_CHANNELS.MCP_SET_PERMISSION, serverId, mode),
    toggleServer: (serverId: string, enabled: boolean) =>
      ipcRenderer.invoke(IPC_CHANNELS.MCP_TOGGLE_SERVER, serverId, enabled),
    listTools: () => ipcRenderer.invoke(IPC_CHANNELS.MCP_LIST_TOOLS),
    callTool: (qualifiedName: string, args: Record<string, unknown>) =>
      ipcRenderer.invoke(IPC_CHANNELS.MCP_CALL_TOOL, qualifiedName, args),
    importClaudeConfig: (rawJson: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.MCP_IMPORT_CLAUDE_CONFIG, rawJson),
    detectClaudeConfig: () => ipcRenderer.invoke(IPC_CHANNELS.MCP_DETECT_CLAUDE_CONFIG),
    resolveApproval: (approvalId: string, decision: McpApprovalDecision) =>
      ipcRenderer.invoke(IPC_CHANNELS.MCP_RESOLVE_APPROVAL, approvalId, decision)
  },
  code: {
    pickWorkspace: () => ipcRenderer.invoke(IPC_CHANNELS.CODE_PICK_WORKSPACE),
    setThreadWorkspace: (threadId: string, workspacePath: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.CODE_SET_THREAD_WORKSPACE, threadId, workspacePath),
    listTree: (workspacePath: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.CODE_LIST_TREE, workspacePath),
    readFile: (workspacePath: string, relativePath: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.CODE_READ_FILE, workspacePath, relativePath),
    listChanges: (threadId: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.CODE_LIST_CHANGES, threadId),
    undoChange: (changeId: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.CODE_UNDO_CHANGE, changeId),
    runCommand: (threadId: string, workspacePath: string, command: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.CODE_RUN_COMMAND, threadId, workspacePath, command)
  }
}

contextBridge.exposeInMainWorld('switchboard', api)
