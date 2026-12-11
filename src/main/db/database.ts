import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import type {
  AaModelRecord,
  AppendMessageInput,
  AppMode,
  AppSettings,
  ArtifactRecord,
  ArtifactType,
  ArtifactVersionRecord,
  ArtifactWithVersions,
  CreateThreadInput,
  InsertMemoryInput,
  McpHttpConfig,
  McpPermissionMode,
  McpServerRecord,
  McpStdioConfig,
  McpTransport,
  MemoryRecord,
  MessageBlock,
  MessageRecord,
  ModelCostTier,
  ModelHealthStatus,
  ProviderKind,
  ProviderModelRecord,
  ProviderRecord,
  ProviderVendor,
  RoutingProfile,
  ThemeMode,
  ThreadHandoffState,
  ThreadRecord,
  UpdateMemoryInput,
  UpsertArtifactInput,
  UpsertMcpServerInput
} from '@shared/types'
import { MIGRATIONS } from './schema'

const DEFAULT_SETTINGS: AppSettings = {
  activeMode: 'chat',
  defaultRoutingProfile: 'smart_stretcher',
  sidebarCollapsed: false,
  theme: 'system'
}

const VALID_MODES = new Set<AppMode>(['chat', 'code', 'web_tabs', 'router', 'plugins'])
const VALID_THEMES = new Set<ThemeMode>(['system', 'light', 'dark'])
const VALID_PROFILES = new Set<RoutingProfile>([
  'smart_stretcher',
  'max_intelligence',
  'fastest',
  'manual_pin'
])

interface ThreadRow {
  id: string
  project_id: string | null
  title: string
  mode: 'chat' | 'code'
  routing_profile: RoutingProfile
  pinned_model_key: string | null
  workspace_path: string | null
  created_at: number
  updated_at: number
}

interface MessageRow {
  id: string
  thread_id: string
  role: 'user' | 'assistant' | 'system' | 'tool'
  blocks_json: string
  provider_id: string | null
  model_id: string | null
  routing_reason: string | null
  input_tokens: number
  output_tokens: number
  created_at: number
}

interface MemoryRow {
  id: string
  scope: 'global' | 'project' | 'thread'
  scope_id: string | null
  content: string
  tags_json: string
  pinned: number
  created_at: number
  updated_at: number
}

interface ProviderRow {
  id: string
  kind: ProviderKind
  vendor: ProviderVendor
  display_name: string
  enabled: number
  config_json: string
  updated_at: number
}

interface ProviderModelRow {
  model_key: string
  provider_id: string
  model_id: string
  display_name: string
  context_window: number
  supports_tools: number
  supports_vision: number
  cost_tier: ModelCostTier
  status: ModelHealthStatus
  cooldown_until: number | null
  rpm_limit: number | null
  rpd_limit: number | null
  updated_at: number
}

interface AaModelRow {
  slug: string
  name: string
  creator: string
  intelligence_index: number | null
  coding_index: number | null
  agentic_index: number | null
  median_tps: number | null
  price_input_1m: number | null
  price_output_1m: number | null
  raw_json: string
  fetched_at: number
}

function mapThreadRow(row: ThreadRow): ThreadRecord {
  return {
    id: row.id,
    projectId: row.project_id,
    title: row.title,
    mode: row.mode,
    routingProfile: row.routing_profile,
    pinnedModelKey: row.pinned_model_key,
    workspacePath: row.workspace_path,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}

function mapMessageRow(row: MessageRow): MessageRecord {
  let blocks: MessageBlock[] = []
  try {
    const parsed = JSON.parse(row.blocks_json)
    if (Array.isArray(parsed)) {
      blocks = parsed as MessageBlock[]
    }
  } catch {
    blocks = [{ type: 'text', text: row.blocks_json }]
  }

  return {
    id: row.id,
    threadId: row.thread_id,
    role: row.role,
    blocks,
    providerId: row.provider_id,
    modelId: row.model_id,
    routingReason: row.routing_reason,
    inputTokens: row.input_tokens,
    outputTokens: row.output_tokens,
    createdAt: row.created_at
  }
}

function mapMemoryRow(row: MemoryRow): MemoryRecord {
  let tags: string[] = []
  try {
    const parsed = JSON.parse(row.tags_json)
    if (Array.isArray(parsed)) {
      tags = parsed.map(String)
    }
  } catch {
    tags = []
  }

  return {
    id: row.id,
    scope: row.scope,
    scopeId: row.scope_id,
    content: row.content,
    tags,
    pinned: row.pinned === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}

function mapProviderRow(row: ProviderRow): ProviderRecord {
  return {
    id: row.id,
    kind: row.kind,
    vendor: row.vendor,
    displayName: row.display_name,
    enabled: row.enabled === 1,
    configJson: row.config_json,
    updatedAt: row.updated_at
  }
}

function mapProviderModelRow(row: ProviderModelRow): ProviderModelRecord {
  return {
    modelKey: row.model_key,
    providerId: row.provider_id,
    modelId: row.model_id,
    displayName: row.display_name,
    contextWindow: row.context_window,
    supportsTools: row.supports_tools === 1,
    supportsVision: row.supports_vision === 1,
    costTier: row.cost_tier,
    status: row.status,
    cooldownUntil: row.cooldown_until,
    rpmLimit: row.rpm_limit,
    rpdLimit: row.rpd_limit,
    updatedAt: row.updated_at
  }
}

function mapAaModelRow(row: AaModelRow): AaModelRecord {
  return {
    slug: row.slug,
    name: row.name,
    creator: row.creator,
    intelligenceIndex: row.intelligence_index,
    codingIndex: row.coding_index,
    agenticIndex: row.agentic_index,
    medianTps: row.median_tps,
    priceInput1m: row.price_input_1m,
    priceOutput1m: row.price_output_1m,
    rawJson: row.raw_json,
    fetchedAt: row.fetched_at
  }
}

export class SwitchboardDatabase {
  private readonly db: DatabaseSync
  readonly dbPath: string

  constructor(dbPath: string) {
    this.dbPath = dbPath
    if (dbPath !== ':memory:') {
      mkdirSync(dirname(dbPath), { recursive: true })
    }
    this.db = new DatabaseSync(dbPath)
    if (dbPath !== ':memory:') {
      this.db.exec('PRAGMA journal_mode = WAL;')
    }
    this.db.exec('PRAGMA foreign_keys = ON;')
  }

  runMigrations(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        applied_at INTEGER NOT NULL
      );
    `)

    const appliedRows = this.db
      .prepare('SELECT version FROM schema_migrations')
      .all() as Array<{ version: number }>
    const appliedVersions = new Set(appliedRows.map((row) => row.version))

    for (const migration of MIGRATIONS) {
      if (appliedVersions.has(migration.version)) continue

      this.db.exec('BEGIN;')
      try {
        this.db.exec(migration.sql)
        this.db
          .prepare('INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)')
          .run(migration.version, migration.name, Date.now())
        this.db.exec('COMMIT;')
      } catch (err) {
        this.db.exec('ROLLBACK;')
        throw err
      }
    }
  }

  getSchemaVersion(): number {
    const row = this.db
      .prepare('SELECT COALESCE(MAX(version), 0) AS version FROM schema_migrations')
      .get() as { version: number } | undefined
    return row?.version ?? 0
  }

  getTableCount(): number {
    const row = this.db
      .prepare(
        "SELECT COUNT(*) AS count FROM sqlite_master WHERE type IN ('table', 'view') AND name NOT LIKE 'sqlite_%'"
      )
      .get() as { count: number } | undefined
    return row?.count ?? 0
  }

  // --- Threads ---

  listThreads(): ThreadRecord[] {
    const rows = this.db
      .prepare(
        `SELECT id, project_id, title, mode, routing_profile, pinned_model_key, workspace_path, created_at, updated_at
         FROM threads
         ORDER BY updated_at DESC`
      )
      .all() as unknown as ThreadRow[]
    return rows.map(mapThreadRow)
  }

  getThread(id: string): ThreadRecord | null {
    const row = this.db
      .prepare(
        `SELECT id, project_id, title, mode, routing_profile, pinned_model_key, workspace_path, created_at, updated_at
         FROM threads
         WHERE id = ?`
      )
      .get(id) as unknown as ThreadRow | undefined
    return row ? mapThreadRow(row) : null
  }

  createThread(input: CreateThreadInput = {}): ThreadRecord {
    const now = Date.now()
    const id = randomUUID()
    const mode = input.mode === 'code' ? 'code' : 'chat'
    const settings = this.getSettings()
    const routingProfile =
      input.routingProfile && VALID_PROFILES.has(input.routingProfile)
        ? input.routingProfile
        : settings.defaultRoutingProfile
    const title = input.title?.trim() || (mode === 'code' ? 'Untitled Workspace' : 'New Conversation')
    const workspacePath = input.workspacePath ?? null

    this.db
      .prepare(
        `INSERT INTO threads (id, project_id, title, mode, routing_profile, pinned_model_key, workspace_path, created_at, updated_at)
         VALUES (?, NULL, ?, ?, ?, NULL, ?, ?, ?)`
      )
      .run(id, title, mode, routingProfile, workspacePath, now, now)

    const created = this.getThread(id)
    if (!created) {
      throw new Error('Failed to create thread')
    }
    return created
  }

  renameThread(id: string, title: string): ThreadRecord {
    const trimmed = title.trim()
    if (!trimmed) {
      throw new Error('Thread title cannot be empty')
    }
    const existing = this.getThread(id)
    if (!existing) {
      throw new Error(`Thread not found: ${id}`)
    }
    const now = Date.now()
    this.db
      .prepare('UPDATE threads SET title = ?, updated_at = ? WHERE id = ?')
      .run(trimmed, now, id)
    const updated = this.getThread(id)
    if (!updated) {
      throw new Error(`Thread not found after update: ${id}`)
    }
    return updated
  }

  deleteThread(id: string): boolean {
    const result = this.db.prepare('DELETE FROM threads WHERE id = ?').run(id)
    return Number(result.changes) > 0
  }

  setThreadWorkspace(id: string, workspacePath: string | null): ThreadRecord {
    const existing = this.getThread(id)
    if (!existing) {
      throw new Error(`Thread not found: ${id}`)
    }
    const now = Date.now()
    this.db
      .prepare('UPDATE threads SET workspace_path = ?, updated_at = ? WHERE id = ?')
      .run(workspacePath, now, id)
    return this.getThread(id)!
  }

  // --- Messages & Thread State ---

  appendMessage(input: AppendMessageInput): MessageRecord {
    const now = input.createdAt ?? Date.now()
    const id = input.id ?? randomUUID()
    const blocksJson = JSON.stringify(input.blocks)

    this.db
      .prepare(
        `INSERT INTO messages (
           id, thread_id, role, blocks_json, provider_id, model_id, routing_reason,
           input_tokens, output_tokens, created_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        input.threadId,
        input.role,
        blocksJson,
        input.providerId ?? null,
        input.modelId ?? null,
        input.routingReason ?? null,
        input.inputTokens ?? 0,
        input.outputTokens ?? 0,
        now
      )

    this.db.prepare('UPDATE threads SET updated_at = ? WHERE id = ?').run(now, input.threadId)

    const row = this.db
      .prepare('SELECT * FROM messages WHERE id = ?')
      .get(id) as unknown as MessageRow | undefined
    if (!row) {
      throw new Error('Failed to append message')
    }
    return mapMessageRow(row)
  }

  listMessages(threadId: string, limit = 200): MessageRecord[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM (
           SELECT * FROM messages WHERE thread_id = ? ORDER BY created_at DESC LIMIT ?
         ) ORDER BY created_at ASC`
      )
      .all(threadId, limit) as unknown as MessageRow[]
    return rows.map(mapMessageRow)
  }

  getThreadState(threadId: string): {
    summary: ThreadHandoffState
    lastSummarizedMsgId: string | null
    updatedAt: number
  } | null {
    const row = this.db
      .prepare('SELECT summary_json, last_summarized_msg_id, updated_at FROM thread_state WHERE thread_id = ?')
      .get(threadId) as
      | { summary_json: string; last_summarized_msg_id: string | null; updated_at: number }
      | undefined
    if (!row) return null

    const parsed = JSON.parse(row.summary_json) as ThreadHandoffState
    return {
      summary: parsed,
      lastSummarizedMsgId: row.last_summarized_msg_id,
      updatedAt: row.updated_at
    }
  }

  upsertThreadState(
    threadId: string,
    summary: ThreadHandoffState,
    lastSummarizedMsgId: string | null
  ): void {
    const now = Date.now()
    this.db
      .prepare(
        `INSERT INTO thread_state (thread_id, summary_json, last_summarized_msg_id, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(thread_id) DO UPDATE SET
           summary_json = excluded.summary_json,
           last_summarized_msg_id = excluded.last_summarized_msg_id,
           updated_at = excluded.updated_at`
      )
      .run(threadId, JSON.stringify(summary), lastSummarizedMsgId, now)
  }

  // --- Settings ---

  getSettings(): AppSettings {
    const rows = this.db
      .prepare("SELECT key, value_json FROM app_settings WHERE key NOT LIKE 'secret:%'")
      .all() as Array<{ key: string; value_json: string }>

    const result: AppSettings = { ...DEFAULT_SETTINGS }

    for (const row of rows) {
      try {
        const parsed = JSON.parse(row.value_json)
        if (row.key === 'activeMode' && typeof parsed === 'string' && VALID_MODES.has(parsed as AppMode)) {
          result.activeMode = parsed as AppMode
        } else if (
          row.key === 'defaultRoutingProfile' &&
          typeof parsed === 'string' &&
          VALID_PROFILES.has(parsed as RoutingProfile)
        ) {
          result.defaultRoutingProfile = parsed as RoutingProfile
        } else if (row.key === 'sidebarCollapsed' && typeof parsed === 'boolean') {
          result.sidebarCollapsed = parsed
        } else if (row.key === 'theme' && typeof parsed === 'string' && VALID_THEMES.has(parsed as ThemeMode)) {
          result.theme = parsed as ThemeMode
        }
      } catch {
        // Ignore malformed setting values and keep defaults
      }
    }

    return result
  }

  setSetting<K extends keyof AppSettings>(key: K, value: AppSettings[K]): AppSettings {
    if (key === 'activeMode' && !VALID_MODES.has(value as AppMode)) {
      throw new Error(`Invalid activeMode: ${String(value)}`)
    }
    if (key === 'defaultRoutingProfile' && !VALID_PROFILES.has(value as RoutingProfile)) {
      throw new Error(`Invalid defaultRoutingProfile: ${String(value)}`)
    }
    if (key === 'sidebarCollapsed' && typeof value !== 'boolean') {
      throw new Error('sidebarCollapsed must be a boolean')
    }
    if (key === 'theme' && !VALID_THEMES.has(value as ThemeMode)) {
      throw new Error(`Invalid theme: ${String(value)}`)
    }

    this.setRawAppSetting(key, JSON.stringify(value))
    return this.getSettings()
  }

  setRawAppSetting(key: string, valueJson: string): void {
    const now = Date.now()
    this.db
      .prepare(
        `INSERT INTO app_settings (key, value_json, updated_at)
         VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
      )
      .run(key, valueJson, now)
  }

  getRawAppSetting(key: string): string | null {
    const row = this.db
      .prepare('SELECT value_json FROM app_settings WHERE key = ?')
      .get(key) as { value_json: string } | undefined
    return row?.value_json ?? null
  }

  deleteRawAppSetting(key: string): boolean {
    const result = this.db.prepare('DELETE FROM app_settings WHERE key = ?').run(key)
    return Number(result.changes) > 0
  }

  // --- Shared Memories (FTS5) ---

  insertMemory(input: InsertMemoryInput): MemoryRecord {
    const now = Date.now()
    const id = input.id ?? randomUUID()
    const scope = input.scope ?? 'global'
    const scopeId = input.scopeId ?? null
    const content = input.content.trim()
    if (!content) {
      throw new Error('Memory content cannot be empty')
    }
    const tagsJson = JSON.stringify(input.tags ?? [])
    const pinned = input.pinned ? 1 : 0

    this.db
      .prepare(
        `INSERT INTO memories (id, scope, scope_id, content, tags_json, pinned, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(id, scope, scopeId, content, tagsJson, pinned, now, now)

    const row = this.db
      .prepare('SELECT * FROM memories WHERE id = ?')
      .get(id) as unknown as MemoryRow | undefined
    if (!row) {
      throw new Error('Failed to insert memory')
    }
    return mapMemoryRow(row)
  }

  listMemories(scope?: 'global' | 'project' | 'thread', scopeId?: string | null): MemoryRecord[] {
    if (scope && scopeId) {
      const rows = this.db
        .prepare(
          'SELECT * FROM memories WHERE scope = ? AND scope_id = ? ORDER BY pinned DESC, updated_at DESC'
        )
        .all(scope, scopeId) as unknown as MemoryRow[]
      return rows.map(mapMemoryRow)
    }
    if (scope) {
      const rows = this.db
        .prepare('SELECT * FROM memories WHERE scope = ? ORDER BY pinned DESC, updated_at DESC')
        .all(scope) as unknown as MemoryRow[]
      return rows.map(mapMemoryRow)
    }
    const rows = this.db
      .prepare('SELECT * FROM memories ORDER BY pinned DESC, updated_at DESC')
      .all() as unknown as MemoryRow[]
    return rows.map(mapMemoryRow)
  }

  listPinnedMemories(limit = 20): MemoryRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM memories WHERE pinned = 1 ORDER BY updated_at DESC LIMIT ?')
      .all(limit) as unknown as MemoryRow[]
    return rows.map(mapMemoryRow)
  }

  updateMemory(id: string, patch: UpdateMemoryInput): MemoryRecord {
    const existing = this.db
      .prepare('SELECT * FROM memories WHERE id = ?')
      .get(id) as unknown as MemoryRow | undefined
    if (!existing) {
      throw new Error(`Memory not found: ${id}`)
    }
    const current = mapMemoryRow(existing)
    const nextContent = patch.content !== undefined ? patch.content.trim() : current.content
    if (!nextContent) {
      throw new Error('Memory content cannot be empty')
    }
    const nextTags = patch.tags !== undefined ? patch.tags : current.tags
    const nextPinned = patch.pinned !== undefined ? (patch.pinned ? 1 : 0) : existing.pinned
    const now = Date.now()

    this.db
      .prepare('UPDATE memories SET content = ?, tags_json = ?, pinned = ?, updated_at = ? WHERE id = ?')
      .run(nextContent, JSON.stringify(nextTags), nextPinned, now, id)

    const updated = this.db
      .prepare('SELECT * FROM memories WHERE id = ?')
      .get(id) as unknown as MemoryRow
    return mapMemoryRow(updated)
  }

  deleteMemory(id: string): boolean {
    const result = this.db.prepare('DELETE FROM memories WHERE id = ?').run(id)
    return Number(result.changes) > 0
  }

  searchMemoriesFts(query: string, limit = 10, operator: 'AND' | 'OR' = 'AND'): MemoryRecord[] {
    const tokens = query
      .trim()
      .split(/\s+/)
      .map((token) => token.replace(/[^a-zA-Z0-9_]/g, ''))
      .filter((token) => token.length >= 2)
      .slice(0, 12)

    if (tokens.length === 0) return []

    const safeExpr = tokens.map((token) => `"${token}"`).join(` ${operator} `)

    const rows = this.db
      .prepare(
        `SELECT m.*
         FROM memories_fts f
         JOIN memories m ON m.rowid = f.rowid
         WHERE memories_fts MATCH ?
         ORDER BY bm25(memories_fts), m.updated_at DESC
         LIMIT ?`
      )
      .all(safeExpr, limit) as unknown as MemoryRow[]

    return rows.map(mapMemoryRow)
  }

  // --- Providers & Models ---

  upsertProvider(provider: Omit<ProviderRecord, 'updatedAt'>, onlyIfMissing = false): void {
    const now = Date.now()
    const sql = onlyIfMissing
      ? `INSERT INTO providers (id, kind, vendor, display_name, enabled, config_json, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO NOTHING`
      : `INSERT INTO providers (id, kind, vendor, display_name, enabled, config_json, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           kind = excluded.kind,
           vendor = excluded.vendor,
           display_name = excluded.display_name,
           enabled = excluded.enabled,
           config_json = excluded.config_json,
           updated_at = excluded.updated_at`

    this.db
      .prepare(sql)
      .run(
        provider.id,
        provider.kind,
        provider.vendor,
        provider.displayName,
        provider.enabled ? 1 : 0,
        provider.configJson,
        now
      )
  }

  listProviders(): ProviderRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM providers ORDER BY kind ASC, display_name ASC')
      .all() as unknown as ProviderRow[]
    return rows.map(mapProviderRow)
  }

  setProviderEnabled(providerId: string, enabled: boolean): void {
    const now = Date.now()
    const result = this.db
      .prepare('UPDATE providers SET enabled = ?, updated_at = ? WHERE id = ?')
      .run(enabled ? 1 : 0, now, providerId)
    if (Number(result.changes) === 0) {
      throw new Error(`Provider not found: ${providerId}`)
    }
  }

  upsertProviderModel(model: Omit<ProviderModelRecord, 'updatedAt'>, onlyIfMissing = false): void {
    const now = Date.now()
    const sql = onlyIfMissing
      ? `INSERT INTO provider_models (
           model_key, provider_id, model_id, display_name, context_window,
           supports_tools, supports_vision, cost_tier, status, cooldown_until,
           rpm_limit, rpd_limit, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(model_key) DO NOTHING`
      : `INSERT INTO provider_models (
           model_key, provider_id, model_id, display_name, context_window,
           supports_tools, supports_vision, cost_tier, status, cooldown_until,
           rpm_limit, rpd_limit, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(model_key) DO UPDATE SET
           provider_id = excluded.provider_id,
           model_id = excluded.model_id,
           display_name = excluded.display_name,
           context_window = excluded.context_window,
           supports_tools = excluded.supports_tools,
           supports_vision = excluded.supports_vision,
           cost_tier = excluded.cost_tier,
           rpm_limit = excluded.rpm_limit,
           rpd_limit = excluded.rpd_limit,
           updated_at = excluded.updated_at`

    this.db
      .prepare(sql)
      .run(
        model.modelKey,
        model.providerId,
        model.modelId,
        model.displayName,
        model.contextWindow,
        model.supportsTools ? 1 : 0,
        model.supportsVision ? 1 : 0,
        model.costTier,
        model.status,
        model.cooldownUntil,
        model.rpmLimit,
        model.rpdLimit,
        now
      )
  }

  listProviderModels(): ProviderModelRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM provider_models ORDER BY provider_id ASC, display_name ASC')
      .all() as unknown as ProviderModelRow[]
    return rows.map(mapProviderModelRow)
  }

  getProviderModel(modelKey: string): ProviderModelRecord | null {
    const row = this.db
      .prepare('SELECT * FROM provider_models WHERE model_key = ?')
      .get(modelKey) as unknown as ProviderModelRow | undefined
    return row ? mapProviderModelRow(row) : null
  }

  updateProviderModelHealth(
    modelKey: string,
    status: ModelHealthStatus,
    cooldownUntil: number | null
  ): void {
    const now = Date.now()
    const result = this.db
      .prepare('UPDATE provider_models SET status = ?, cooldown_until = ?, updated_at = ? WHERE model_key = ?')
      .run(status, cooldownUntil, now, modelKey)
    if (Number(result.changes) === 0) {
      throw new Error(`Provider model not found: ${modelKey}`)
    }
  }

  deleteProviderModel(modelKey: string): boolean {
    this.db.prepare('DELETE FROM aa_model_aliases WHERE model_key = ?').run(modelKey)
    this.db.prepare('DELETE FROM quota_events WHERE model_key = ?').run(modelKey)
    const result = this.db.prepare('DELETE FROM provider_models WHERE model_key = ?').run(modelKey)
    return Number(result.changes) > 0
  }

  // --- Artificial Analysis ---

  upsertAaModels(models: AaModelRecord[]): void {
    if (models.length === 0) return
    const stmt = this.db.prepare(`
      INSERT INTO aa_models (
        slug, name, creator, intelligence_index, coding_index, agentic_index,
        median_tps, price_input_1m, price_output_1m, raw_json, fetched_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(slug) DO UPDATE SET
        name = excluded.name,
        creator = excluded.creator,
        intelligence_index = excluded.intelligence_index,
        coding_index = excluded.coding_index,
        agentic_index = excluded.agentic_index,
        median_tps = excluded.median_tps,
        price_input_1m = excluded.price_input_1m,
        price_output_1m = excluded.price_output_1m,
        raw_json = excluded.raw_json,
        fetched_at = excluded.fetched_at
    `)

    this.db.exec('BEGIN;')
    try {
      for (const m of models) {
        stmt.run(
          m.slug,
          m.name,
          m.creator,
          m.intelligenceIndex,
          m.codingIndex,
          m.agenticIndex,
          m.medianTps,
          m.priceInput1m,
          m.priceOutput1m,
          m.rawJson,
          m.fetchedAt
        )
      }
      this.db.exec('COMMIT;')
    } catch (err) {
      this.db.exec('ROLLBACK;')
      throw err
    }
  }

  listAaModels(): AaModelRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM aa_models ORDER BY COALESCE(intelligence_index, -1) DESC, name ASC')
      .all() as unknown as AaModelRow[]
    return rows.map(mapAaModelRow)
  }

  getAaModelCount(): number {
    const row = this.db.prepare('SELECT COUNT(*) AS count FROM aa_models').get() as {
      count: number
    }
    return row.count
  }

  clearAaModels(): void {
    this.db.exec('DELETE FROM aa_models;')
  }

  upsertAaAlias(
    modelKey: string,
    aaSlug: string,
    confidence: number,
    manualOverride = false
  ): void {
    this.db
      .prepare(
        `INSERT INTO aa_model_aliases (model_key, aa_slug, confidence, manual_override)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(model_key) DO UPDATE SET
           aa_slug = excluded.aa_slug,
           confidence = excluded.confidence,
           manual_override = excluded.manual_override`
      )
      .run(modelKey, aaSlug, confidence, manualOverride ? 1 : 0)
  }

  listAaAliases(): Array<{
    modelKey: string
    aaSlug: string
    confidence: number
    manualOverride: boolean
  }> {
    const rows = this.db
      .prepare('SELECT model_key, aa_slug, confidence, manual_override FROM aa_model_aliases')
      .all() as Array<{
      model_key: string
      aa_slug: string
      confidence: number
      manual_override: number
    }>
    return rows.map((r) => ({
      modelKey: r.model_key,
      aaSlug: r.aa_slug,
      confidence: r.confidence,
      manualOverride: r.manual_override === 1
    }))
  }

  // --- Quota Events ---

  insertQuotaEvent(input: {
    modelKey: string
    eventType: string
    details?: string | null
    resetAt?: number | null
    createdAt?: number
  }): void {
    const id = randomUUID()
    const createdAt = input.createdAt ?? Date.now()
    this.db
      .prepare(
        `INSERT INTO quota_events (id, model_key, event_type, details, reset_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(id, input.modelKey, input.eventType, input.details ?? null, input.resetAt ?? null, createdAt)
  }

  countQuotaEventsSince(modelKey: string, eventType: string, sinceMs: number): number {
    const row = this.db
      .prepare(
        `SELECT COUNT(*) AS count FROM quota_events
         WHERE model_key = ? AND event_type = ? AND created_at >= ?`
      )
      .get(modelKey, eventType, sinceMs) as { count: number }
    return row.count
  }

  listRecentQuotaEvents(limit = 50): Array<{
    id: string
    modelKey: string
    eventType: string
    details: string | null
    resetAt: number | null
    createdAt: number
  }> {
    const rows = this.db
      .prepare(
        `SELECT id, model_key, event_type, details, reset_at, created_at
         FROM quota_events
         ORDER BY created_at DESC
         LIMIT ?`
      )
      .all(limit) as Array<{
      id: string
      model_key: string
      event_type: string
      details: string | null
      reset_at: number | null
      created_at: number
    }>
    return rows.map((r) => ({
      id: r.id,
      modelKey: r.model_key,
      eventType: r.event_type,
      details: r.details,
      resetAt: r.reset_at,
      createdAt: r.created_at
    }))
  }

  // --- Artifacts & Versions ---

  upsertArtifactVersion(input: UpsertArtifactInput): ArtifactWithVersions {
    const now = Date.now()
    const title = input.title.trim() || 'Untitled Artifact'
    const language = input.language ?? null

    let existing: {
      id: string
      current_version: number
    } | undefined

    if (input.id) {
      existing = this.db
        .prepare('SELECT id, current_version FROM artifacts WHERE id = ? AND thread_id = ?')
        .get(input.id, input.threadId) as { id: string; current_version: number } | undefined
    }

    if (!existing) {
      existing = this.db
        .prepare(
          'SELECT id, current_version FROM artifacts WHERE thread_id = ? AND LOWER(TRIM(title)) = LOWER(?)'
        )
        .get(input.threadId, title) as { id: string; current_version: number } | undefined
    }

    let artifactId: string
    if (existing) {
      artifactId = existing.id
      const nextVersion = existing.current_version + 1
      this.db.exec('BEGIN;')
      try {
        this.db
          .prepare(
            `UPDATE artifacts
             SET title = ?, artifact_type = ?, language = ?, current_version = ?, updated_at = ?
             WHERE id = ?`
          )
          .run(title, input.artifactType, language, nextVersion, now, artifactId)

        this.db
          .prepare(
            `INSERT INTO artifact_versions (id, artifact_id, version, content, authored_by_model, created_at)
             VALUES (?, ?, ?, ?, ?, ?)`
          )
          .run(
            randomUUID(),
            artifactId,
            nextVersion,
            input.content,
            input.authoredByModel ?? null,
            now
          )
        this.db.exec('COMMIT;')
      } catch (err) {
        this.db.exec('ROLLBACK;')
        throw err
      }
    } else {
      artifactId = input.id?.trim() || randomUUID()
      this.db.exec('BEGIN;')
      try {
        this.db
          .prepare(
            `INSERT INTO artifacts (id, thread_id, title, artifact_type, language, current_version, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, 1, ?, ?)`
          )
          .run(artifactId, input.threadId, title, input.artifactType, language, now, now)

        this.db
          .prepare(
            `INSERT INTO artifact_versions (id, artifact_id, version, content, authored_by_model, created_at)
             VALUES (?, ?, 1, ?, ?, ?)`
          )
          .run(randomUUID(), artifactId, input.content, input.authoredByModel ?? null, now)
        this.db.exec('COMMIT;')
      } catch (err) {
        this.db.exec('ROLLBACK;')
        throw err
      }
    }

    const result = this.getArtifactWithVersions(artifactId)
    if (!result) {
      throw new Error('Failed to load persisted artifact')
    }
    return result
  }

  getArtifactWithVersions(artifactId: string): ArtifactWithVersions | null {
    const row = this.db
      .prepare(
        `SELECT id, thread_id, title, artifact_type, language, current_version, created_at, updated_at
         FROM artifacts WHERE id = ?`
      )
      .get(artifactId) as
      | {
          id: string
          thread_id: string
          title: string
          artifact_type: ArtifactType
          language: string | null
          current_version: number
          created_at: number
          updated_at: number
        }
      | undefined

    if (!row) return null

    const versionRows = this.db
      .prepare(
        `SELECT id, artifact_id, version, content, authored_by_model, created_at
         FROM artifact_versions
         WHERE artifact_id = ?
         ORDER BY version ASC`
      )
      .all(artifactId) as Array<{
      id: string
      artifact_id: string
      version: number
      content: string
      authored_by_model: string | null
      created_at: number
    }>

    const versions: ArtifactVersionRecord[] = versionRows.map((v) => ({
      id: v.id,
      artifactId: v.artifact_id,
      version: v.version,
      content: v.content,
      authoredByModel: v.authored_by_model,
      createdAt: v.created_at
    }))

    const artifact: ArtifactRecord = {
      id: row.id,
      threadId: row.thread_id,
      title: row.title,
      artifactType: row.artifact_type,
      language: row.language,
      currentVersion: row.current_version,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }

    return {
      ...artifact,
      versions
    }
  }

  listArtifactsByThread(threadId: string): ArtifactWithVersions[] {
    const rows = this.db
      .prepare('SELECT id FROM artifacts WHERE thread_id = ? ORDER BY updated_at DESC')
      .all(threadId) as Array<{ id: string }>

    return rows
      .map((r) => this.getArtifactWithVersions(r.id))
      .filter((item): item is ArtifactWithVersions => item !== null)
  }

  deleteArtifact(artifactId: string): boolean {
    const result = this.db.prepare('DELETE FROM artifacts WHERE id = ?').run(artifactId)
    return Number(result.changes) > 0
  }

  // --- MCP Servers ---

  listMcpServers(): McpServerRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM mcp_servers ORDER BY name ASC')
      .all() as Array<{
      id: string
      name: string
      transport: McpTransport
      config_json: string
      enabled: number
      permission_mode: McpPermissionMode
      updated_at: number
    }>
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      transport: r.transport,
      config: JSON.parse(r.config_json) as McpStdioConfig | McpHttpConfig,
      enabled: r.enabled === 1,
      permissionMode: r.permission_mode,
      updatedAt: r.updated_at
    }))
  }

  getMcpServer(id: string): McpServerRecord | null {
    const r = this.db
      .prepare('SELECT * FROM mcp_servers WHERE id = ?')
      .get(id) as
      | {
          id: string
          name: string
          transport: McpTransport
          config_json: string
          enabled: number
          permission_mode: McpPermissionMode
          updated_at: number
        }
      | undefined
    if (!r) return null
    return {
      id: r.id,
      name: r.name,
      transport: r.transport,
      config: JSON.parse(r.config_json) as McpStdioConfig | McpHttpConfig,
      enabled: r.enabled === 1,
      permissionMode: r.permission_mode,
      updatedAt: r.updated_at
    }
  }

  upsertMcpServer(input: UpsertMcpServerInput): McpServerRecord {
    const name = input.name.trim()
    if (!name) {
      throw new Error('MCP server name cannot be empty')
    }
    const now = Date.now()
    const byId = input.id ? this.getMcpServer(input.id) : null
    const byName = !byId
      ? (this.db
          .prepare('SELECT id FROM mcp_servers WHERE LOWER(TRIM(name)) = LOWER(?)')
          .get(name) as { id: string } | undefined)
      : undefined
    const existing = byId ?? (byName ? this.getMcpServer(byName.id) : null)

    const id = existing?.id ?? input.id?.trim() ?? randomUUID()
    const enabled = input.enabled !== undefined ? (input.enabled ? 1 : 0) : existing ? (existing.enabled ? 1 : 0) : 1
    const permissionMode = input.permissionMode ?? existing?.permissionMode ?? 'ask'

    this.db
      .prepare(
        `INSERT INTO mcp_servers (id, name, transport, config_json, enabled, permission_mode, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name,
           transport = excluded.transport,
           config_json = excluded.config_json,
           enabled = excluded.enabled,
           permission_mode = excluded.permission_mode,
           updated_at = excluded.updated_at`
      )
      .run(id, name, input.transport, JSON.stringify(input.config), enabled, permissionMode, now)

    const saved = this.getMcpServer(id)
    if (!saved) {
      throw new Error('Failed to save MCP server')
    }
    return saved
  }

  setMcpServerEnabled(id: string, enabled: boolean): McpServerRecord {
    const now = Date.now()
    const result = this.db
      .prepare('UPDATE mcp_servers SET enabled = ?, updated_at = ? WHERE id = ?')
      .run(enabled ? 1 : 0, now, id)
    if (Number(result.changes) === 0) {
      throw new Error(`MCP server not found: ${id}`)
    }
    return this.getMcpServer(id)!
  }

  setMcpServerPermissionMode(id: string, mode: McpPermissionMode): McpServerRecord {
    const now = Date.now()
    const result = this.db
      .prepare('UPDATE mcp_servers SET permission_mode = ?, updated_at = ? WHERE id = ?')
      .run(mode, now, id)
    if (Number(result.changes) === 0) {
      throw new Error(`MCP server not found: ${id}`)
    }
    return this.getMcpServer(id)!
  }

  deleteMcpServer(id: string): boolean {
    const result = this.db.prepare('DELETE FROM mcp_servers WHERE id = ?').run(id)
    return Number(result.changes) > 0
  }

  close(): void {
    this.db.close()
  }
}
