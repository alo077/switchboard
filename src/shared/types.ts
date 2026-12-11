export type AppMode = 'chat' | 'code' | 'web_tabs' | 'router' | 'plugins'

export type ThemeMode = 'system' | 'light' | 'dark'

export type RoutingProfile =
  | 'smart_stretcher'
  | 'max_intelligence'
  | 'fastest'
  | 'manual_pin'

export type ProviderKind = 'cli' | 'free_endpoint' | 'web_tab'
export type ProviderVendor = 'google' | 'github' | 'anthropic' | 'openai' | 'local'

export type ModelCostTier =
  | 'free_generous'
  | 'free_scarce'
  | 'subscription_generous'
  | 'subscription_flagship'
  | 'subscription_scarce'

export type ModelHealthStatus =
  | 'healthy'
  | 'degraded'
  | 'cooldown'
  | 'exhausted'
  | 'unauthenticated'

export interface ThreadRecord {
  id: string
  projectId: string | null
  title: string
  mode: 'chat' | 'code'
  routingProfile: RoutingProfile
  pinnedModelKey: string | null
  workspacePath: string | null
  createdAt: number
  updatedAt: number
}

export interface CreateThreadInput {
  title?: string
  mode?: 'chat' | 'code'
  routingProfile?: RoutingProfile
  workspacePath?: string | null
}

export interface RenameThreadInput {
  id: string
  title: string
}

export interface DetectedCliInfo {
  name: string
  installed: boolean
  path: string | null
}

export interface SystemInfo {
  appVersion: string
  electronVersion: string
  nodeVersion: string
  platform: string
  dbPath: string
  schemaVersion: number
  tablesCount: number
  encryptionAvailable: boolean
  detectedClis: DetectedCliInfo[]
}

export interface AppSettings {
  activeMode: AppMode
  defaultRoutingProfile: RoutingProfile
  sidebarCollapsed: boolean
  theme: ThemeMode
}

export interface MemoryRecord {
  id: string
  scope: 'global' | 'project' | 'thread'
  scopeId: string | null
  content: string
  tags: string[]
  pinned: boolean
  createdAt: number
  updatedAt: number
}

export interface InsertMemoryInput {
  id?: string
  scope?: 'global' | 'project' | 'thread'
  scopeId?: string | null
  content: string
  tags?: string[]
  pinned?: boolean
}

export interface UpdateMemoryInput {
  content?: string
  tags?: string[]
  pinned?: boolean
}

export interface ProviderRecord {
  id: string
  kind: ProviderKind
  vendor: ProviderVendor
  displayName: string
  enabled: boolean
  configJson: string
  updatedAt: number
}

export interface ProviderModelRecord {
  modelKey: string
  providerId: string
  modelId: string
  displayName: string
  contextWindow: number
  supportsTools: boolean
  supportsVision: boolean
  costTier: ModelCostTier
  status: ModelHealthStatus
  cooldownUntil: number | null
  rpmLimit: number | null
  rpdLimit: number | null
  updatedAt: number
}

export interface QuotaModelSnapshot extends ProviderModelRecord {
  providerName: string
  providerKind: ProviderKind
  providerVendor: ProviderVendor
  providerEnabled: boolean
  rpmUsed: number
  rpdUsed: number
  cooldownRemainingSec: number
}

export interface QuotaPoolSnapshot {
  providers: ProviderRecord[]
  models: QuotaModelSnapshot[]
  summary: {
    totalProgrammatic: number
    healthyProgrammatic: number
    cooldownOrExhausted: number
    enabledWebTabs: number
  }
  generatedAt: number
}

export interface AaModelRecord {
  slug: string
  name: string
  creator: string
  intelligenceIndex: number | null
  codingIndex: number | null
  agenticIndex: number | null
  medianTps: number | null
  priceInput1m: number | null
  priceOutput1m: number | null
  rawJson: string
  fetchedAt: number
}

export interface AaLeaderboardRow extends AaModelRecord {
  linkedModels: Array<{
    modelKey: string
    providerId: string
    displayName: string
    costTier: ModelCostTier
    status: ModelHealthStatus
    confidence: number
    manualOverride: boolean
  }>
}

export interface AaSyncStatus {
  lastSyncAt: number | null
  lastSyncSource: 'seed' | 'live_api'
  modelCount: number
  hasApiKey: boolean
}

export interface AaSyncResult {
  ok: boolean
  source: 'live_api'
  modelsUpdated: number
  aliasesUpdated: number
  syncedAt: number
  error?: string
}

export type PromptTaskType =
  | 'coding'
  | 'deep_reasoning'
  | 'writing'
  | 'long_context'
  | 'agentic_tools'
  | 'quick_qa'

export type PromptComplexity = 'low' | 'medium' | 'high'

export interface PromptClassification {
  taskType: PromptTaskType
  complexity: PromptComplexity
  estimatedInputTokens: number
  requiresTools: boolean
  requiresVision: boolean
  signals: string[]
}

export interface ScoredCandidate {
  modelKey: string
  providerId: string
  providerName: string
  providerKind: ProviderKind
  providerVendor: ProviderVendor
  modelId: string
  displayName: string
  costTier: ModelCostTier
  contextWindow: number
  aaSlug: string | null
  aaName: string | null
  intelligenceIndex: number | null
  codingIndex: number | null
  agenticIndex: number | null
  medianTps: number | null
  aaQualityScore: number
  headroomRatio: number
  finalScore: number
  reasons: string[]
}

export interface ExcludedCandidate {
  modelKey: string
  displayName: string
  providerId: string
  reason: string
}

export interface RouteRequest {
  prompt: string
  profile: RoutingProfile
  mode?: 'chat' | 'code'
  pinnedModelKey?: string | null
  preferredProviderId?: string | null
  attachedChars?: number
  threadMessageCount?: number
  requiresTools?: boolean
  requiresVision?: boolean
  excludeModelKeys?: string[]
  includeWebTabs?: boolean
}

export interface RouteDecision {
  selected: ScoredCandidate | null
  fallbacks: ScoredCandidate[]
  excluded: ExcludedCandidate[]
  classification: PromptClassification
  reasonSummary: string
  failoverFromPinned: boolean
  webFallbackSuggestions: Array<{
    providerId: string
    displayName: string
    modelKey: string
    modelName: string
  }>
}

export interface ChatAttachment {
  id: string
  name: string
  mimeType: string
  size: number
  kind: 'image' | 'file'
  dataBase64: string
  textContent?: string | null
}

export type MessageBlock =
  | { type: 'text'; text: string }
  | { type: 'thinking'; text: string }
  | { type: 'tool_use'; id: string; name: string; input: Record<string, unknown> }
  | { type: 'tool_result'; toolUseId: string; output: string; isError?: boolean }
  | { type: 'artifact_ref'; artifactId: string; title: string; version: number }
  | { type: 'switch_notice'; fromModel: string; toModel: string; reason: string }
  | {
      type: 'attachment'
      id: string
      name: string
      mimeType: string
      size: number
      kind: 'image' | 'file'
      previewDataUrl?: string | null
    }

export interface MessageRecord {
  id: string
  threadId: string
  role: 'user' | 'assistant' | 'system' | 'tool'
  blocks: MessageBlock[]
  providerId: string | null
  modelId: string | null
  routingReason: string | null
  inputTokens: number
  outputTokens: number
  createdAt: number
}

export interface AppendMessageInput {
  id?: string
  threadId: string
  role: 'user' | 'assistant' | 'system' | 'tool'
  blocks: MessageBlock[]
  providerId?: string | null
  modelId?: string | null
  routingReason?: string | null
  inputTokens?: number
  outputTokens?: number
  createdAt?: number
}

export interface ThreadHandoffState {
  goal: string
  decisions: string[]
  completedSteps: string[]
  pendingSteps: string[]
  activeArtifacts: string[]
  touchedFiles: string[]
  keyFacts: string[]
  previousModels: string[]
}

export interface CompiledContext {
  threadId: string
  targetModelKey: string
  systemContext: string
  recentMessages: MessageRecord[]
  omittedMessagesCount: number
  handoffState: ThreadHandoffState
  retrievedMemories: MemoryRecord[]
  estimatedTokens: number
  handoffMarkdown: string
}


export interface ProviderStatusInfo {
  providerId: string
  kind: ProviderKind
  vendor: ProviderVendor
  displayName: string
  enabled: boolean
  ready: boolean
  hasToken: boolean
  cliInstalled: boolean
  cliPath: string | null
  statusMessage: string
  webSessionState?: WebSessionState
  detectedModel?: string | null
}

export interface EphemeralHistoryItem {
  role: 'user' | 'assistant'
  text: string
  providerId?: string | null
  modelId?: string | null
}

export interface SendMessageInput {
  threadId: string
  prompt: string
  profile?: RoutingProfile
  pinnedModelKey?: string | null
  workspacePath?: string | null
  codePermissionMode?: CodePermissionMode
  codeExecutionEngine?: CodeExecutionEngine
  nativeCliProviderId?: string | null
  temporary?: boolean
  ephemeralHistory?: EphemeralHistoryItem[]
  attachments?: ChatAttachment[]
}

export interface SendMessageAck {
  requestId: string
  userMessage: MessageRecord
}

export type ChatStreamEvent =
  | {
      type: 'route_selected'
      requestId: string
      threadId: string
      candidate: ScoredCandidate
      classification: PromptClassification
      reasonSummary: string
      isFailover: boolean
      switchedFrom?: string | null
    }
  | {
      type: 'bridge_status'
      requestId: string
      threadId: string
      status: string
    }
  | {
      type: 'model_confirmed'
      requestId: string
      threadId: string
      providerId: string
      modelId: string
      displayName: string
      note?: string | null
    }
  | {
      type: 'delta'
      requestId: string
      threadId: string
      text: string
    }
  | {
      type: 'thinking'
      requestId: string
      threadId: string
      text: string
    }
  | {
      type: 'failover'
      requestId: string
      threadId: string
      fromModelKey: string
      fromDisplayName: string
      reason: string
    }
  | {
      type: 'done'
      requestId: string
      threadId: string
      message: MessageRecord
    }
  | {
      type: 'aborted'
      requestId: string
      threadId: string
      partialMessage?: MessageRecord | null
    }
  | {
      type: 'error'
      requestId: string
      threadId: string
      message: string
      code: 'no_providers_configured' | 'all_quotas_exhausted' | 'execution_error'
      handoffMarkdown?: string
      webFallbackSuggestions?: RouteDecision['webFallbackSuggestions']
      actionTabId?: WebTabId
    }
  | {
      type: 'tool_approval_required'
      requestId: string
      threadId: string
      approvalId: string
      serverId: string
      serverName: string
      toolName: string
      qualifiedName: string
      args: Record<string, unknown>
    }
  | {
      type: 'tool_call_started'
      requestId: string
      threadId: string
      toolUseId: string
      qualifiedName: string
      args: Record<string, unknown>
    }
  | {
      type: 'tool_call_result'
      requestId: string
      threadId: string
      toolUseId: string
      qualifiedName: string
      output: string
      isError: boolean
    }
  | {
      type: 'code_file_changed'
      requestId: string
      threadId: string
      change: CodeFileChange
    }
  | {
      type: 'code_command_output'
      requestId: string
      threadId: string
      result: CodeCommandResult
    }

export type WebTabId = 'web-claude' | 'web-chatgpt' | 'web-gemini'

export type WebSessionState =
  | 'not_loaded'
  | 'loading'
  | 'ready'
  | 'login_required'
  | 'challenge_required'
  | 'rate_limited'
  | 'error'

export interface DiscoveredWebModel {
  label: string
  rawTitle: string
  subtitle: string | null
  matchAliases: string[]
  locked: boolean
  selected: boolean
}

export interface WebSessionStatus {
  tabId: WebTabId
  displayName: string
  url: string
  loaded: boolean
  state: WebSessionState
  detectedModel: string | null
  availableModels: string[]
  statusMessage: string
  checkedAt: number
}

export interface WebTabBounds {
  x: number
  y: number
  width: number
  height: number
}

export interface WebTabLayoutInput {
  visible: boolean
  activeTabId: WebTabId
  bounds?: WebTabBounds
}

export interface WebTabState {
  activeTabId: WebTabId
  visible: boolean
  url: string
  canGoBack: boolean
  canGoForward: boolean
}

export interface CaptureWebReplyInput {
  threadId: string
  tabId: WebTabId
  userPrompt?: string
  assistantReply: string
}


export type ArtifactType =
  | 'html'
  | 'svg'
  | 'mermaid'
  | 'markdown'
  | 'code'
  | 'image'
  | 'pdf'
  | 'docx'
  | 'xlsx'
  | 'pptx'
  | 'csv'
  | 'file'

export interface ArtifactVersionRecord {
  id: string
  artifactId: string
  version: number
  content: string
  authoredByModel: string | null
  createdAt: number
}

export interface ArtifactRecord {
  id: string
  threadId: string
  title: string
  artifactType: ArtifactType
  language: string | null
  currentVersion: number
  createdAt: number
  updatedAt: number
}

export interface ArtifactWithVersions extends ArtifactRecord {
  versions: ArtifactVersionRecord[]
}

export interface UpsertArtifactInput {
  id?: string
  threadId: string
  title: string
  artifactType: ArtifactType
  language?: string | null
  content: string
  authoredByModel?: string | null
}


export type McpTransport = 'stdio' | 'streamable_http'
export type McpPermissionMode = 'always_allow' | 'ask' | 'deny'
export type McpApprovalDecision = 'allow_once' | 'allow_always' | 'deny'

export interface McpStdioConfig {
  command: string
  args?: string[]
  env?: Record<string, string>
  cwd?: string
}

export interface McpHttpConfig {
  url: string
  headers?: Record<string, string>
}

export interface McpServerRecord {
  id: string
  name: string
  transport: McpTransport
  config: McpStdioConfig | McpHttpConfig
  enabled: boolean
  permissionMode: McpPermissionMode
  updatedAt: number
}

export interface McpToolInfo {
  serverId: string
  serverName: string
  name: string
  qualifiedName: string
  description: string
  inputSchema: Record<string, unknown>
}

export interface McpServerStatus {
  server: McpServerRecord
  state: 'disconnected' | 'connecting' | 'connected' | 'error'
  error: string | null
  tools: McpToolInfo[]
}

export interface UpsertMcpServerInput {
  id?: string
  name: string
  transport: McpTransport
  config: McpStdioConfig | McpHttpConfig
  enabled?: boolean
  permissionMode?: McpPermissionMode
}

export interface McpToolCallResult {
  ok: boolean
  output: string
  isError: boolean
  durationMs: number
}


export type CodePermissionMode = 'ask' | 'auto_approve'
export type CodeExecutionEngine = 'universal' | 'native_cli'

export interface WorkspaceFileNode {
  name: string
  relativePath: string
  kind: 'file' | 'directory'
  gitStatus?: string | null
  children?: WorkspaceFileNode[]
}

export interface DiffLine {
  type: 'context' | 'add' | 'remove'
  text: string
  oldLineNumber?: number
  newLineNumber?: number
}

export interface CodeFileChange {
  id: string
  threadId: string
  workspacePath: string
  relativePath: string
  existedBefore: boolean
  diffLines: DiffLine[]
  addedCount: number
  removedCount: number
  authoredByModel: string | null
  createdAt: number
  undone: boolean
}

export interface CodeCommandResult {
  id: string
  threadId: string
  command: string
  cwd: string
  stdout: string
  stderr: string
  exitCode: number | null
  durationMs: number
  createdAt: number
}
