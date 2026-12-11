import type {
  AaLeaderboardRow,
  AaSyncResult,
  AaSyncStatus,
  AppSettings,
  ArtifactWithVersions,
  CaptureWebReplyInput,
  ChatStreamEvent,
  CodeCommandResult,
  CodeFileChange,
  CompiledContext,
  CreateThreadInput,
  DiscoveredWebModel,
  InsertMemoryInput,
  McpApprovalDecision,
  McpPermissionMode,
  McpServerStatus,
  McpToolCallResult,
  McpToolInfo,
  MemoryRecord,
  MessageRecord,
  ProviderStatusInfo,
  QuotaPoolSnapshot,
  RenameThreadInput,
  RouteDecision,
  RouteRequest,
  SendMessageAck,
  SendMessageInput,
  SystemInfo,
  ThreadRecord,
  UpdateMemoryInput,
  UpsertArtifactInput,
  UpsertMcpServerInput,
  WebSessionStatus,
  WebTabId,
  WebTabLayoutInput,
  WebTabState,
  WorkspaceFileNode
} from './types'

export const IPC_CHANNELS = {
  APP_GET_SYSTEM_INFO: 'app:get-system-info',
  THREADS_LIST: 'threads:list',
  THREADS_GET: 'threads:get',
  THREADS_CREATE: 'threads:create',
  THREADS_RENAME: 'threads:rename',
  THREADS_DELETE: 'threads:delete',
  SETTINGS_GET_ALL: 'settings:get-all',
  SETTINGS_SET: 'settings:set',
  AA_GET_LEADERBOARD: 'aa:get-leaderboard',
  AA_SET_API_KEY: 'aa:set-api-key',
  AA_CLEAR_API_KEY: 'aa:clear-api-key',
  AA_SYNC_NOW: 'aa:sync-now',
  AA_SET_MANUAL_ALIAS: 'aa:set-manual-alias',
  QUOTA_GET_SNAPSHOT: 'quota:get-snapshot',
  QUOTA_TOGGLE_PROVIDER: 'quota:toggle-provider',
  QUOTA_SIMULATE_COOLDOWN: 'quota:simulate-cooldown',
  QUOTA_CLEAR_COOLDOWN: 'quota:clear-cooldown',
  ROUTER_SIMULATE: 'router:simulate',
  MEMORY_LIST: 'memory:list',
  MEMORY_SEARCH: 'memory:search',
  MEMORY_ADD: 'memory:add',
  MEMORY_UPDATE: 'memory:update',
  MEMORY_DELETE: 'memory:delete',
  MEMORY_PREVIEW_HANDOFF: 'memory:preview-handoff',
  PROVIDERS_GET_STATUS: 'providers:get-status',
  PROVIDERS_SET_TOKEN: 'providers:set-token',
  PROVIDERS_CLEAR_TOKEN: 'providers:clear-token',
  CHAT_LIST_MESSAGES: 'chat:list-messages',
  CHAT_SEND_MESSAGE: 'chat:send-message',
  CHAT_ABORT: 'chat:abort',
  CHAT_STREAM_EVENT: 'chat:stream-event',
  WEBTABS_SET_LAYOUT: 'webtabs:set-layout',
  WEBTABS_NAVIGATE: 'webtabs:navigate',
  WEBTABS_LOAD_URL: 'webtabs:load-url',
  WEBTABS_CLEAR_SESSION: 'webtabs:clear-session',
  WEBTABS_COPY_HANDOFF: 'webtabs:copy-handoff',
  WEBTABS_CAPTURE_REPLY: 'webtabs:capture-reply',
  WEBTABS_GET_STATUSES: 'webtabs:get-statuses',
  WEBTABS_PROBE_ALL: 'webtabs:probe-all',
  WEBTABS_PROBE_TAB: 'webtabs:probe-tab',
  WEBTABS_DISCOVER_MODELS: 'webtabs:discover-models',
  WEBTABS_STATUS_CHANGED: 'webtabs:status-changed',
  ARTIFACTS_LIST_BY_THREAD: 'artifacts:list-by-thread',
  ARTIFACTS_UPSERT: 'artifacts:upsert',
  ARTIFACTS_DELETE: 'artifacts:delete',
  MCP_LIST_SERVERS: 'mcp:list-servers',
  MCP_UPSERT_SERVER: 'mcp:upsert-server',
  MCP_DELETE_SERVER: 'mcp:delete-server',
  MCP_CONNECT_SERVER: 'mcp:connect-server',
  MCP_DISCONNECT_SERVER: 'mcp:disconnect-server',
  MCP_SET_PERMISSION: 'mcp:set-permission',
  MCP_TOGGLE_SERVER: 'mcp:toggle-server',
  MCP_LIST_TOOLS: 'mcp:list-tools',
  MCP_CALL_TOOL: 'mcp:call-tool',
  MCP_IMPORT_CLAUDE_CONFIG: 'mcp:import-claude-config',
  MCP_DETECT_CLAUDE_CONFIG: 'mcp:detect-claude-config',
  MCP_RESOLVE_APPROVAL: 'mcp:resolve-approval',
  CODE_PICK_WORKSPACE: 'code:pick-workspace',
  CODE_SET_THREAD_WORKSPACE: 'code:set-thread-workspace',
  CODE_LIST_TREE: 'code:list-tree',
  CODE_READ_FILE: 'code:read-file',
  CODE_LIST_CHANGES: 'code:list-changes',
  CODE_UNDO_CHANGE: 'code:undo-change',
  CODE_RUN_COMMAND: 'code:run-command'
} as const

export interface SwitchboardApi {
  app: {
    getSystemInfo: () => Promise<SystemInfo>
  }
  threads: {
    list: () => Promise<ThreadRecord[]>
    get: (id: string) => Promise<ThreadRecord | null>
    create: (input?: CreateThreadInput) => Promise<ThreadRecord>
    rename: (input: RenameThreadInput) => Promise<ThreadRecord>
    delete: (id: string) => Promise<{ ok: boolean }>
  }
  settings: {
    getAll: () => Promise<AppSettings>
    set: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => Promise<AppSettings>
  }
  aa: {
    getLeaderboard: () => Promise<{ models: AaLeaderboardRow[]; syncStatus: AaSyncStatus }>
    setApiKey: (apiKey: string) => Promise<{ ok: boolean }>
    clearApiKey: () => Promise<{ ok: boolean }>
    syncNow: () => Promise<AaSyncResult>
    setManualAlias: (modelKey: string, aaSlug: string) => Promise<{ ok: boolean }>
  }
  quota: {
    getSnapshot: () => Promise<QuotaPoolSnapshot>
    toggleProvider: (providerId: string, enabled: boolean) => Promise<QuotaPoolSnapshot>
    simulateCooldown: (
      modelKey: string,
      durationSeconds: number,
      reason?: string
    ) => Promise<QuotaPoolSnapshot>
    clearCooldown: (modelKey: string) => Promise<QuotaPoolSnapshot>
  }
  router: {
    simulate: (input: RouteRequest) => Promise<RouteDecision>
  }
  memory: {
    list: (scope?: 'global' | 'project' | 'thread') => Promise<MemoryRecord[]>
    search: (query: string) => Promise<MemoryRecord[]>
    add: (input: InsertMemoryInput) => Promise<MemoryRecord>
    update: (id: string, patch: UpdateMemoryInput) => Promise<MemoryRecord>
    delete: (id: string) => Promise<{ ok: boolean }>
    previewHandoff: (
      threadId: string,
      currentPrompt: string,
      switchingFromModelKey?: string | null
    ) => Promise<CompiledContext>
  }
  providers: {
    getStatus: () => Promise<ProviderStatusInfo[]>
    setToken: (providerId: string, token: string) => Promise<ProviderStatusInfo[]>
    clearToken: (providerId: string) => Promise<ProviderStatusInfo[]>
  }
  chat: {
    listMessages: (threadId: string) => Promise<MessageRecord[]>
    sendMessage: (input: SendMessageInput) => Promise<SendMessageAck>
    abort: (requestId: string) => Promise<{ ok: boolean }>
    onStreamEvent: (callback: (event: ChatStreamEvent) => void) => () => void
  }
  webTabs: {
    setLayout: (input: WebTabLayoutInput) => Promise<WebTabState>
    navigate: (
      tabId: WebTabId,
      action: 'back' | 'forward' | 'reload' | 'home'
    ) => Promise<WebTabState>
    loadUrl: (tabId: WebTabId, url: string) => Promise<WebTabState>
    clearSession: (tabId: WebTabId) => Promise<WebTabState>
    copyHandoff: (
      threadId: string,
      targetTabId: WebTabId,
      currentPrompt?: string
    ) => Promise<{ ok: boolean; estimatedTokens: number; markdown: string }>
    captureReply: (input: CaptureWebReplyInput) => Promise<MessageRecord>
    getStatuses: () => Promise<WebSessionStatus[]>
    probeAll: (loadIfNeeded?: boolean) => Promise<WebSessionStatus[]>
    probeTab: (tabId: WebTabId, loadIfNeeded?: boolean) => Promise<WebSessionStatus>
    discoverModels: (
      tabId: WebTabId
    ) => Promise<{ status: WebSessionStatus; discovered: DiscoveredWebModel[] }>
    onStatusChanged: (callback: (statuses: WebSessionStatus[]) => void) => () => void
  }
  artifacts: {
    listByThread: (threadId: string) => Promise<ArtifactWithVersions[]>
    upsert: (input: UpsertArtifactInput) => Promise<ArtifactWithVersions>
    delete: (artifactId: string) => Promise<{ ok: boolean }>
  }
  mcp: {
    listServers: () => Promise<McpServerStatus[]>
    upsertServer: (input: UpsertMcpServerInput) => Promise<McpServerStatus[]>
    deleteServer: (serverId: string) => Promise<McpServerStatus[]>
    connectServer: (serverId: string) => Promise<McpServerStatus>
    disconnectServer: (serverId: string) => Promise<McpServerStatus>
    setPermission: (serverId: string, mode: McpPermissionMode) => Promise<McpServerStatus[]>
    toggleServer: (serverId: string, enabled: boolean) => Promise<McpServerStatus[]>
    listTools: () => Promise<McpToolInfo[]>
    callTool: (
      qualifiedName: string,
      args: Record<string, unknown>
    ) => Promise<McpToolCallResult>
    importClaudeConfig: (
      rawJson: string
    ) => Promise<{ importedCount: number; servers: McpServerStatus[] }>
    detectClaudeConfig: () => Promise<{
      found: boolean
      path: string
      rawJson: string | null
    }>
    resolveApproval: (
      approvalId: string,
      decision: McpApprovalDecision
    ) => Promise<{ ok: boolean }>
  }
  code: {
    pickWorkspace: () => Promise<{ canceled: boolean; path: string | null }>
    setThreadWorkspace: (threadId: string, workspacePath: string) => Promise<ThreadRecord>
    listTree: (workspacePath: string) => Promise<WorkspaceFileNode[]>
    readFile: (
      workspacePath: string,
      relativePath: string
    ) => Promise<{ relativePath: string; content: string; truncated: boolean }>
    listChanges: (threadId: string) => Promise<CodeFileChange[]>
    undoChange: (changeId: string) => Promise<{ ok: boolean; change: CodeFileChange | null }>
    runCommand: (
      threadId: string,
      workspacePath: string,
      command: string
    ) => Promise<CodeCommandResult>
  }
}
