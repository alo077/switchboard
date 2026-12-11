"use strict";
const electron = require("electron");
const IPC_CHANNELS = {
  APP_GET_SYSTEM_INFO: "app:get-system-info",
  THREADS_LIST: "threads:list",
  THREADS_GET: "threads:get",
  THREADS_CREATE: "threads:create",
  THREADS_RENAME: "threads:rename",
  THREADS_DELETE: "threads:delete",
  SETTINGS_GET_ALL: "settings:get-all",
  SETTINGS_SET: "settings:set",
  AA_GET_LEADERBOARD: "aa:get-leaderboard",
  AA_SET_API_KEY: "aa:set-api-key",
  AA_CLEAR_API_KEY: "aa:clear-api-key",
  AA_SYNC_NOW: "aa:sync-now",
  AA_SET_MANUAL_ALIAS: "aa:set-manual-alias",
  QUOTA_GET_SNAPSHOT: "quota:get-snapshot",
  QUOTA_TOGGLE_PROVIDER: "quota:toggle-provider",
  QUOTA_SIMULATE_COOLDOWN: "quota:simulate-cooldown",
  QUOTA_CLEAR_COOLDOWN: "quota:clear-cooldown",
  ROUTER_SIMULATE: "router:simulate",
  MEMORY_LIST: "memory:list",
  MEMORY_SEARCH: "memory:search",
  MEMORY_ADD: "memory:add",
  MEMORY_UPDATE: "memory:update",
  MEMORY_DELETE: "memory:delete",
  MEMORY_PREVIEW_HANDOFF: "memory:preview-handoff",
  PROVIDERS_GET_STATUS: "providers:get-status",
  PROVIDERS_SET_TOKEN: "providers:set-token",
  PROVIDERS_CLEAR_TOKEN: "providers:clear-token",
  CHAT_LIST_MESSAGES: "chat:list-messages",
  CHAT_SEND_MESSAGE: "chat:send-message",
  CHAT_ABORT: "chat:abort",
  CHAT_STREAM_EVENT: "chat:stream-event",
  WEBTABS_SET_LAYOUT: "webtabs:set-layout",
  WEBTABS_NAVIGATE: "webtabs:navigate",
  WEBTABS_LOAD_URL: "webtabs:load-url",
  WEBTABS_CLEAR_SESSION: "webtabs:clear-session",
  WEBTABS_COPY_HANDOFF: "webtabs:copy-handoff",
  WEBTABS_CAPTURE_REPLY: "webtabs:capture-reply",
  WEBTABS_GET_STATUSES: "webtabs:get-statuses",
  WEBTABS_PROBE_ALL: "webtabs:probe-all",
  WEBTABS_PROBE_TAB: "webtabs:probe-tab",
  WEBTABS_DISCOVER_MODELS: "webtabs:discover-models",
  WEBTABS_STATUS_CHANGED: "webtabs:status-changed",
  ARTIFACTS_LIST_BY_THREAD: "artifacts:list-by-thread",
  ARTIFACTS_UPSERT: "artifacts:upsert",
  ARTIFACTS_DELETE: "artifacts:delete",
  MCP_LIST_SERVERS: "mcp:list-servers",
  MCP_UPSERT_SERVER: "mcp:upsert-server",
  MCP_DELETE_SERVER: "mcp:delete-server",
  MCP_CONNECT_SERVER: "mcp:connect-server",
  MCP_DISCONNECT_SERVER: "mcp:disconnect-server",
  MCP_SET_PERMISSION: "mcp:set-permission",
  MCP_TOGGLE_SERVER: "mcp:toggle-server",
  MCP_LIST_TOOLS: "mcp:list-tools",
  MCP_CALL_TOOL: "mcp:call-tool",
  MCP_IMPORT_CLAUDE_CONFIG: "mcp:import-claude-config",
  MCP_DETECT_CLAUDE_CONFIG: "mcp:detect-claude-config",
  MCP_RESOLVE_APPROVAL: "mcp:resolve-approval",
  CODE_PICK_WORKSPACE: "code:pick-workspace",
  CODE_SET_THREAD_WORKSPACE: "code:set-thread-workspace",
  CODE_LIST_TREE: "code:list-tree",
  CODE_READ_FILE: "code:read-file",
  CODE_LIST_CHANGES: "code:list-changes",
  CODE_UNDO_CHANGE: "code:undo-change",
  CODE_RUN_COMMAND: "code:run-command"
};
const api = {
  app: {
    getSystemInfo: () => electron.ipcRenderer.invoke(IPC_CHANNELS.APP_GET_SYSTEM_INFO)
  },
  threads: {
    list: () => electron.ipcRenderer.invoke(IPC_CHANNELS.THREADS_LIST),
    get: (id) => electron.ipcRenderer.invoke(IPC_CHANNELS.THREADS_GET, id),
    create: (input) => electron.ipcRenderer.invoke(IPC_CHANNELS.THREADS_CREATE, input),
    rename: (input) => electron.ipcRenderer.invoke(IPC_CHANNELS.THREADS_RENAME, input),
    delete: (id) => electron.ipcRenderer.invoke(IPC_CHANNELS.THREADS_DELETE, id)
  },
  settings: {
    getAll: () => electron.ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_GET_ALL),
    set: (key, value) => electron.ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_SET, key, value)
  },
  aa: {
    getLeaderboard: () => electron.ipcRenderer.invoke(IPC_CHANNELS.AA_GET_LEADERBOARD),
    setApiKey: (apiKey) => electron.ipcRenderer.invoke(IPC_CHANNELS.AA_SET_API_KEY, apiKey),
    clearApiKey: () => electron.ipcRenderer.invoke(IPC_CHANNELS.AA_CLEAR_API_KEY),
    syncNow: () => electron.ipcRenderer.invoke(IPC_CHANNELS.AA_SYNC_NOW),
    setManualAlias: (modelKey, aaSlug) => electron.ipcRenderer.invoke(IPC_CHANNELS.AA_SET_MANUAL_ALIAS, modelKey, aaSlug)
  },
  quota: {
    getSnapshot: () => electron.ipcRenderer.invoke(IPC_CHANNELS.QUOTA_GET_SNAPSHOT),
    toggleProvider: (providerId, enabled) => electron.ipcRenderer.invoke(IPC_CHANNELS.QUOTA_TOGGLE_PROVIDER, providerId, enabled),
    simulateCooldown: (modelKey, durationSeconds, reason) => electron.ipcRenderer.invoke(IPC_CHANNELS.QUOTA_SIMULATE_COOLDOWN, modelKey, durationSeconds, reason),
    clearCooldown: (modelKey) => electron.ipcRenderer.invoke(IPC_CHANNELS.QUOTA_CLEAR_COOLDOWN, modelKey)
  },
  router: {
    simulate: (input) => electron.ipcRenderer.invoke(IPC_CHANNELS.ROUTER_SIMULATE, input)
  },
  memory: {
    list: (scope) => electron.ipcRenderer.invoke(IPC_CHANNELS.MEMORY_LIST, scope),
    search: (query) => electron.ipcRenderer.invoke(IPC_CHANNELS.MEMORY_SEARCH, query),
    add: (input) => electron.ipcRenderer.invoke(IPC_CHANNELS.MEMORY_ADD, input),
    update: (id, patch) => electron.ipcRenderer.invoke(IPC_CHANNELS.MEMORY_UPDATE, id, patch),
    delete: (id) => electron.ipcRenderer.invoke(IPC_CHANNELS.MEMORY_DELETE, id),
    previewHandoff: (threadId, currentPrompt, switchingFromModelKey) => electron.ipcRenderer.invoke(
      IPC_CHANNELS.MEMORY_PREVIEW_HANDOFF,
      threadId,
      currentPrompt,
      switchingFromModelKey
    )
  },
  providers: {
    getStatus: () => electron.ipcRenderer.invoke(IPC_CHANNELS.PROVIDERS_GET_STATUS),
    setToken: (providerId, token) => electron.ipcRenderer.invoke(IPC_CHANNELS.PROVIDERS_SET_TOKEN, providerId, token),
    clearToken: (providerId) => electron.ipcRenderer.invoke(IPC_CHANNELS.PROVIDERS_CLEAR_TOKEN, providerId)
  },
  chat: {
    listMessages: (threadId) => electron.ipcRenderer.invoke(IPC_CHANNELS.CHAT_LIST_MESSAGES, threadId),
    sendMessage: (input) => electron.ipcRenderer.invoke(IPC_CHANNELS.CHAT_SEND_MESSAGE, input),
    abort: (requestId) => electron.ipcRenderer.invoke(IPC_CHANNELS.CHAT_ABORT, requestId),
    onStreamEvent: (callback) => {
      const listener = (_event, payload) => {
        callback(payload);
      };
      electron.ipcRenderer.on(IPC_CHANNELS.CHAT_STREAM_EVENT, listener);
      return () => {
        electron.ipcRenderer.removeListener(IPC_CHANNELS.CHAT_STREAM_EVENT, listener);
      };
    }
  },
  webTabs: {
    setLayout: (input) => electron.ipcRenderer.invoke(IPC_CHANNELS.WEBTABS_SET_LAYOUT, input),
    navigate: (tabId, action) => electron.ipcRenderer.invoke(IPC_CHANNELS.WEBTABS_NAVIGATE, tabId, action),
    loadUrl: (tabId, url) => electron.ipcRenderer.invoke(IPC_CHANNELS.WEBTABS_LOAD_URL, tabId, url),
    clearSession: (tabId) => electron.ipcRenderer.invoke(IPC_CHANNELS.WEBTABS_CLEAR_SESSION, tabId),
    copyHandoff: (threadId, targetTabId, currentPrompt) => electron.ipcRenderer.invoke(IPC_CHANNELS.WEBTABS_COPY_HANDOFF, threadId, targetTabId, currentPrompt),
    captureReply: (input) => electron.ipcRenderer.invoke(IPC_CHANNELS.WEBTABS_CAPTURE_REPLY, input),
    getStatuses: () => electron.ipcRenderer.invoke(IPC_CHANNELS.WEBTABS_GET_STATUSES),
    probeAll: (loadIfNeeded) => electron.ipcRenderer.invoke(IPC_CHANNELS.WEBTABS_PROBE_ALL, loadIfNeeded),
    probeTab: (tabId, loadIfNeeded) => electron.ipcRenderer.invoke(IPC_CHANNELS.WEBTABS_PROBE_TAB, tabId, loadIfNeeded),
    discoverModels: (tabId) => electron.ipcRenderer.invoke(IPC_CHANNELS.WEBTABS_DISCOVER_MODELS, tabId),
    onStatusChanged: (callback) => {
      const listener = (_event, statuses) => {
        callback(statuses);
      };
      electron.ipcRenderer.on(IPC_CHANNELS.WEBTABS_STATUS_CHANGED, listener);
      return () => {
        electron.ipcRenderer.removeListener(IPC_CHANNELS.WEBTABS_STATUS_CHANGED, listener);
      };
    }
  },
  artifacts: {
    listByThread: (threadId) => electron.ipcRenderer.invoke(IPC_CHANNELS.ARTIFACTS_LIST_BY_THREAD, threadId),
    upsert: (input) => electron.ipcRenderer.invoke(IPC_CHANNELS.ARTIFACTS_UPSERT, input),
    delete: (artifactId) => electron.ipcRenderer.invoke(IPC_CHANNELS.ARTIFACTS_DELETE, artifactId)
  },
  mcp: {
    listServers: () => electron.ipcRenderer.invoke(IPC_CHANNELS.MCP_LIST_SERVERS),
    upsertServer: (input) => electron.ipcRenderer.invoke(IPC_CHANNELS.MCP_UPSERT_SERVER, input),
    deleteServer: (serverId) => electron.ipcRenderer.invoke(IPC_CHANNELS.MCP_DELETE_SERVER, serverId),
    connectServer: (serverId) => electron.ipcRenderer.invoke(IPC_CHANNELS.MCP_CONNECT_SERVER, serverId),
    disconnectServer: (serverId) => electron.ipcRenderer.invoke(IPC_CHANNELS.MCP_DISCONNECT_SERVER, serverId),
    setPermission: (serverId, mode) => electron.ipcRenderer.invoke(IPC_CHANNELS.MCP_SET_PERMISSION, serverId, mode),
    toggleServer: (serverId, enabled) => electron.ipcRenderer.invoke(IPC_CHANNELS.MCP_TOGGLE_SERVER, serverId, enabled),
    listTools: () => electron.ipcRenderer.invoke(IPC_CHANNELS.MCP_LIST_TOOLS),
    callTool: (qualifiedName, args) => electron.ipcRenderer.invoke(IPC_CHANNELS.MCP_CALL_TOOL, qualifiedName, args),
    importClaudeConfig: (rawJson) => electron.ipcRenderer.invoke(IPC_CHANNELS.MCP_IMPORT_CLAUDE_CONFIG, rawJson),
    detectClaudeConfig: () => electron.ipcRenderer.invoke(IPC_CHANNELS.MCP_DETECT_CLAUDE_CONFIG),
    resolveApproval: (approvalId, decision) => electron.ipcRenderer.invoke(IPC_CHANNELS.MCP_RESOLVE_APPROVAL, approvalId, decision)
  },
  code: {
    pickWorkspace: () => electron.ipcRenderer.invoke(IPC_CHANNELS.CODE_PICK_WORKSPACE),
    setThreadWorkspace: (threadId, workspacePath) => electron.ipcRenderer.invoke(IPC_CHANNELS.CODE_SET_THREAD_WORKSPACE, threadId, workspacePath),
    listTree: (workspacePath) => electron.ipcRenderer.invoke(IPC_CHANNELS.CODE_LIST_TREE, workspacePath),
    readFile: (workspacePath, relativePath) => electron.ipcRenderer.invoke(IPC_CHANNELS.CODE_READ_FILE, workspacePath, relativePath),
    listChanges: (threadId) => electron.ipcRenderer.invoke(IPC_CHANNELS.CODE_LIST_CHANGES, threadId),
    undoChange: (changeId) => electron.ipcRenderer.invoke(IPC_CHANNELS.CODE_UNDO_CHANGE, changeId),
    runCommand: (threadId, workspacePath, command) => electron.ipcRenderer.invoke(IPC_CHANNELS.CODE_RUN_COMMAND, threadId, workspacePath, command)
  }
};
electron.contextBridge.exposeInMainWorld("switchboard", api);
