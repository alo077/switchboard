import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import type {
  McpApprovalDecision,
  McpHttpConfig,
  McpServerRecord,
  McpServerStatus,
  McpStdioConfig,
  McpToolCallResult,
  McpToolInfo
} from '@shared/types'
import type { SwitchboardDatabase } from '../db/database'

interface RuntimeConnection {
  client: Client
  transport: StdioClientTransport | StreamableHTTPClientTransport
  state: 'disconnected' | 'connecting' | 'connected' | 'error'
  error: string | null
  tools: McpToolInfo[]
}

function slugifyServerName(name: string): string {
  const clean = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
  return clean || 'mcp'
}

function sanitizeEnv(extra?: Record<string, string>): Record<string, string> {
  const merged: Record<string, string> = {}
  for (const [k, v] of Object.entries(process.env)) {
    if (typeof v === 'string') {
      merged[k] = v
    }
  }
  if (extra) {
    for (const [k, v] of Object.entries(extra)) {
      if (typeof v === 'string') {
        merged[k] = v
      }
    }
  }
  return merged
}

export class McpHost {
  private readonly connections = new Map<string, RuntimeConnection>()
  private readonly pendingApprovals = new Map<
    string,
    { resolve: (decision: McpApprovalDecision) => void; cleanup: () => void }
  >()

  constructor(private readonly db: SwitchboardDatabase) {}

  listServerStatuses(): McpServerStatus[] {
    return this.db.listMcpServers().map((server) => {
      const conn = this.connections.get(server.id)
      return {
        server,
        state: conn?.state ?? 'disconnected',
        error: conn?.error ?? null,
        tools: conn?.tools ?? []
      }
    })
  }

  async connectServer(serverId: string): Promise<McpServerStatus> {
    const server = this.db.getMcpServer(serverId)
    if (!server) {
      throw new Error(`MCP server not found: ${serverId}`)
    }

    await this.disconnectServer(serverId)

    const client = new Client({
      name: 'switchboard-desktop',
      version: '0.1.0'
    })

    let transport: StdioClientTransport | StreamableHTTPClientTransport
    if (server.transport === 'stdio') {
      const cfg = server.config as McpStdioConfig
      if (!cfg.command?.trim()) {
        throw new Error(`MCP server '${server.name}' is missing stdio command`)
      }
      transport = new StdioClientTransport({
        command: cfg.command.trim(),
        args: Array.isArray(cfg.args) ? cfg.args : [],
        env: sanitizeEnv(cfg.env),
        cwd: cfg.cwd?.trim() || undefined,
        stderr: 'pipe'
      })
    } else {
      const cfg = server.config as McpHttpConfig
      if (!cfg.url?.trim()) {
        throw new Error(`MCP server '${server.name}' is missing Streamable HTTP url`)
      }
      transport = new StreamableHTTPClientTransport(
        new URL(cfg.url.trim()),
        cfg.headers ? { requestInit: { headers: cfg.headers } } : undefined
      )
    }

    const runtime: RuntimeConnection = {
      client,
      transport,
      state: 'connecting',
      error: null,
      tools: []
    }
    this.connections.set(serverId, runtime)

    try {
      await client.connect(transport)
      const listed = await client.listTools()
      const prefix = slugifyServerName(server.name)

      runtime.tools = (listed.tools ?? []).map((t) => ({
        serverId: server.id,
        serverName: server.name,
        name: t.name,
        qualifiedName: `${prefix}__${t.name}`,
        description: t.description ?? '',
        inputSchema: (t.inputSchema as Record<string, unknown>) ?? {
          type: 'object',
          properties: {}
        }
      }))
      runtime.state = 'connected'
      runtime.error = null
    } catch (err) {
      runtime.state = 'error'
      runtime.error = err instanceof Error ? err.message : String(err)
      try {
        await transport.close()
      } catch {
        // ignore cleanup failure
      }
    }

    return {
      server: this.db.getMcpServer(serverId) ?? server,
      state: runtime.state,
      error: runtime.error,
      tools: runtime.tools
    }
  }

  async disconnectServer(serverId: string): Promise<McpServerStatus> {
    const conn = this.connections.get(serverId)
    if (conn) {
      try {
        await conn.client.close()
      } catch {
        // ignore close failure
      }
      try {
        await conn.transport.close()
      } catch {
        // ignore transport close failure
      }
      this.connections.delete(serverId)
    }

    const server = this.db.getMcpServer(serverId)
    if (!server) {
      throw new Error(`MCP server not found: ${serverId}`)
    }
    return {
      server,
      state: 'disconnected',
      error: null,
      tools: []
    }
  }

  async disconnectAll(): Promise<void> {
    const ids = [...this.connections.keys()]
    await Promise.all(ids.map((id) => this.disconnectServer(id)))
  }

  getActiveTools(): McpToolInfo[] {
    const servers = new Map(this.db.listMcpServers().map((s) => [s.id, s]))
    const tools: McpToolInfo[] = []
    for (const [serverId, conn] of this.connections.entries()) {
      const server = servers.get(serverId)
      if (!server || !server.enabled || conn.state !== 'connected') continue
      tools.push(...conn.tools)
    }
    return tools
  }

  findTool(qualifiedName: string): { server: McpServerRecord; tool: McpToolInfo } | null {
    const servers = new Map(this.db.listMcpServers().map((s) => [s.id, s]))
    for (const [serverId, conn] of this.connections.entries()) {
      const server = servers.get(serverId)
      if (!server || !server.enabled || conn.state !== 'connected') continue
      const tool = conn.tools.find(
        (t) => t.qualifiedName === qualifiedName || t.name === qualifiedName
      )
      if (tool) {
        return { server, tool }
      }
    }
    return null
  }

  async callTool(
    qualifiedName: string,
    args: Record<string, unknown>
  ): Promise<McpToolCallResult> {
    const started = Date.now()
    const match = this.findTool(qualifiedName)
    if (!match) {
      return {
        ok: false,
        output: `MCP tool '${qualifiedName}' is not connected or enabled.`,
        isError: true,
        durationMs: Date.now() - started
      }
    }

    const conn = this.connections.get(match.server.id)
    if (!conn || conn.state !== 'connected') {
      return {
        ok: false,
        output: `MCP server '${match.server.name}' is not connected.`,
        isError: true,
        durationMs: Date.now() - started
      }
    }

    try {
      const res = await conn.client.callTool({
        name: match.tool.name,
        arguments: args
      })
      const content = Array.isArray(res.content) ? res.content : []
      const textParts = content.map((item) => {
        if (item && typeof item === 'object' && 'text' in item && typeof item.text === 'string') {
          return item.text
        }
        return JSON.stringify(item)
      })
      const output = textParts.join('\n') || JSON.stringify(res)
      const isError = Boolean(res.isError)
      return {
        ok: !isError,
        output,
        isError,
        durationMs: Date.now() - started
      }
    } catch (err) {
      return {
        ok: false,
        output: err instanceof Error ? err.message : String(err),
        isError: true,
        durationMs: Date.now() - started
      }
    }
  }

  importClaudeDesktopJson(rawJson: string): {
    importedCount: number
    serverIds: string[]
  } {
    const parsed = JSON.parse(rawJson) as {
      mcpServers?: Record<
        string,
        {
          command?: string
          args?: string[]
          env?: Record<string, string>
          cwd?: string
          url?: string
          headers?: Record<string, string>
        }
      >
    }

    if (!parsed || typeof parsed !== 'object' || !parsed.mcpServers || typeof parsed.mcpServers !== 'object') {
      throw new Error('Invalid config: expected top-level "mcpServers" object')
    }

    const serverIds: string[] = []
    for (const [name, entry] of Object.entries(parsed.mcpServers)) {
      if (!entry || typeof entry !== 'object') continue
      if (typeof entry.url === 'string' && entry.url.trim()) {
        const saved = this.db.upsertMcpServer({
          name,
          transport: 'streamable_http',
          config: {
            url: entry.url.trim(),
            headers: entry.headers
          }
        })
        serverIds.push(saved.id)
      } else if (typeof entry.command === 'string' && entry.command.trim()) {
        const saved = this.db.upsertMcpServer({
          name,
          transport: 'stdio',
          config: {
            command: entry.command.trim(),
            args: Array.isArray(entry.args) ? entry.args.map(String) : [],
            env: entry.env,
            cwd: entry.cwd
          }
        })
        serverIds.push(saved.id)
      }
    }

    return {
      importedCount: serverIds.length,
      serverIds
    }
  }

  detectLocalClaudeDesktopConfig(): {
    found: boolean
    path: string
    rawJson: string | null
  } {
    const configPath =
      process.platform === 'win32'
        ? join(process.env.APPDATA || join(homedir(), 'AppData', 'Roaming'), 'Claude', 'claude_desktop_config.json')
        : process.platform === 'darwin'
          ? join(homedir(), 'Library', 'Application Support', 'Claude', 'claude_desktop_config.json')
          : join(homedir(), '.config', 'Claude', 'claude_desktop_config.json')

    if (!existsSync(configPath)) {
      return { found: false, path: configPath, rawJson: null }
    }

    try {
      const rawJson = readFileSync(configPath, 'utf-8')
      return { found: true, path: configPath, rawJson }
    } catch {
      return { found: false, path: configPath, rawJson: null }
    }
  }

  requestApproval(approvalId: string, signal: AbortSignal): Promise<McpApprovalDecision> {
    if (signal.aborted) {
      return Promise.resolve('deny')
    }
    return new Promise<McpApprovalDecision>((resolve) => {
      const onAbort = (): void => {
        this.pendingApprovals.delete(approvalId)
        resolve('deny')
      }
      signal.addEventListener('abort', onAbort, { once: true })
      this.pendingApprovals.set(approvalId, {
        resolve: (decision) => {
          signal.removeEventListener('abort', onAbort)
          resolve(decision)
        },
        cleanup: () => {
          signal.removeEventListener('abort', onAbort)
        }
      })
    })
  }

  resolveApproval(approvalId: string, decision: McpApprovalDecision): boolean {
    const pending = this.pendingApprovals.get(approvalId)
    if (!pending) return false
    this.pendingApprovals.delete(approvalId)
    pending.resolve(decision)
    return true
  }
}
