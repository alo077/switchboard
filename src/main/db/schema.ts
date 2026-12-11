export interface Migration {
  version: number
  name: string
  sql: string
}

export const MIGRATIONS: Migration[] = [
  {
    version: 1,
    name: 'initial_schema',
    sql: `
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        applied_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY,
        value_json TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        workspace_path TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS threads (
        id TEXT PRIMARY KEY,
        project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
        title TEXT NOT NULL,
        mode TEXT NOT NULL DEFAULT 'chat' CHECK (mode IN ('chat', 'code')),
        routing_profile TEXT NOT NULL DEFAULT 'smart_stretcher',
        pinned_model_key TEXT,
        workspace_path TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY,
        thread_id TEXT NOT NULL REFERENCES threads(id) ON DELETE CASCADE,
        role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system', 'tool')),
        blocks_json TEXT NOT NULL,
        provider_id TEXT,
        model_id TEXT,
        routing_reason TEXT,
        input_tokens INTEGER NOT NULL DEFAULT 0,
        output_tokens INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS thread_state (
        thread_id TEXT PRIMARY KEY REFERENCES threads(id) ON DELETE CASCADE,
        summary_json TEXT NOT NULL,
        last_summarized_msg_id TEXT,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS artifacts (
        id TEXT PRIMARY KEY,
        thread_id TEXT NOT NULL REFERENCES threads(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        artifact_type TEXT NOT NULL,
        language TEXT,
        current_version INTEGER NOT NULL DEFAULT 1,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS artifact_versions (
        id TEXT PRIMARY KEY,
        artifact_id TEXT NOT NULL REFERENCES artifacts(id) ON DELETE CASCADE,
        version INTEGER NOT NULL,
        content TEXT NOT NULL,
        authored_by_model TEXT,
        created_at INTEGER NOT NULL,
        UNIQUE(artifact_id, version)
      );

      CREATE TABLE IF NOT EXISTS memories (
        id TEXT PRIMARY KEY,
        scope TEXT NOT NULL DEFAULT 'global' CHECK (scope IN ('global', 'project', 'thread')),
        scope_id TEXT,
        content TEXT NOT NULL,
        tags_json TEXT NOT NULL DEFAULT '[]',
        pinned INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE VIRTUAL TABLE IF NOT EXISTS memories_fts USING fts5(
        content,
        tags_json,
        content='memories',
        content_rowid='rowid'
      );

      CREATE TRIGGER IF NOT EXISTS memories_ai AFTER INSERT ON memories BEGIN
        INSERT INTO memories_fts(rowid, content, tags_json)
        VALUES (new.rowid, new.content, new.tags_json);
      END;

      CREATE TRIGGER IF NOT EXISTS memories_ad AFTER DELETE ON memories BEGIN
        INSERT INTO memories_fts(memories_fts, rowid, content, tags_json)
        VALUES ('delete', old.rowid, old.content, old.tags_json);
      END;

      CREATE TRIGGER IF NOT EXISTS memories_au AFTER UPDATE ON memories BEGIN
        INSERT INTO memories_fts(memories_fts, rowid, content, tags_json)
        VALUES ('delete', old.rowid, old.content, old.tags_json);
        INSERT INTO memories_fts(rowid, content, tags_json)
        VALUES (new.rowid, new.content, new.tags_json);
      END;

      CREATE TABLE IF NOT EXISTS providers (
        id TEXT PRIMARY KEY,
        kind TEXT NOT NULL,
        vendor TEXT NOT NULL,
        display_name TEXT NOT NULL,
        enabled INTEGER NOT NULL DEFAULT 1,
        config_json TEXT NOT NULL DEFAULT '{}',
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS provider_models (
        model_key TEXT PRIMARY KEY,
        provider_id TEXT NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
        model_id TEXT NOT NULL,
        display_name TEXT NOT NULL,
        context_window INTEGER NOT NULL DEFAULT 128000,
        supports_tools INTEGER NOT NULL DEFAULT 1,
        supports_vision INTEGER NOT NULL DEFAULT 0,
        cost_tier TEXT NOT NULL DEFAULT 'free',
        status TEXT NOT NULL DEFAULT 'healthy',
        cooldown_until INTEGER,
        rpm_limit INTEGER,
        rpd_limit INTEGER,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS aa_models (
        slug TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        creator TEXT NOT NULL,
        intelligence_index REAL,
        coding_index REAL,
        agentic_index REAL,
        median_tps REAL,
        price_input_1m REAL,
        price_output_1m REAL,
        raw_json TEXT NOT NULL,
        fetched_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS aa_model_aliases (
        model_key TEXT PRIMARY KEY,
        aa_slug TEXT NOT NULL REFERENCES aa_models(slug) ON DELETE CASCADE,
        confidence REAL NOT NULL DEFAULT 1.0,
        manual_override INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS quota_events (
        id TEXT PRIMARY KEY,
        model_key TEXT NOT NULL,
        event_type TEXT NOT NULL,
        details TEXT,
        reset_at INTEGER,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS mcp_servers (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        transport TEXT NOT NULL CHECK (transport IN ('stdio', 'streamable_http')),
        config_json TEXT NOT NULL,
        enabled INTEGER NOT NULL DEFAULT 1,
        permission_mode TEXT NOT NULL DEFAULT 'ask',
        updated_at INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_messages_thread_created
        ON messages(thread_id, created_at);
      CREATE INDEX IF NOT EXISTS idx_threads_updated
        ON threads(updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_quota_events_model_created
        ON quota_events(model_key, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_artifacts_thread
        ON artifacts(thread_id);
    `
  }
]
