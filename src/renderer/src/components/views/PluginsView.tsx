import { useCallback, useEffect, useState } from 'react'
import {
  CheckCircle2,
  FileJson,
  Play,
  Plug,
  Plus,
  Power,
  ShieldAlert,
  Trash2,
  Unplug,
  Wrench,
  XCircle
} from 'lucide-react'
import type {
  McpPermissionMode,
  McpServerStatus,
  McpToolCallResult,
  McpToolInfo,
  McpTransport
} from '@shared/types'

export function PluginsView(): React.JSX.Element {
  const [servers, setServers] = useState<McpServerStatus[]>([])
  const [tools, setTools] = useState<McpToolInfo[]>([])
  const [addOpen, setAddOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)

  // Add Server form
  const [name, setName] = useState('')
  const [transport, setTransport] = useState<McpTransport>('stdio')
  const [command, setCommand] = useState('npx')
  const [argsText, setArgsText] = useState('-y @modelcontextprotocol/server-filesystem .')
  const [httpUrl, setHttpUrl] = useState('http://localhost:3000/mcp')
  const [permissionMode, setPermissionMode] = useState<McpPermissionMode>('ask')

  // Claude Desktop Import
  const [importJson, setImportJson] = useState('')
  const [detectedConfigPath, setDetectedConfigPath] = useState<string | null>(null)

  // Tool Tester
  const [selectedToolName, setSelectedToolName] = useState('')
  const [toolArgsJson, setToolArgsJson] = useState('{}')
  const [toolResult, setToolResult] = useState<McpToolCallResult | null>(null)
  const [runningTool, setRunningTool] = useState(false)

  const refreshAll = useCallback(async () => {
    const [nextServers, nextTools] = await Promise.all([
      window.switchboard.mcp.listServers(),
      window.switchboard.mcp.listTools()
    ])
    setServers(nextServers)
    setTools(nextTools)
    if (nextTools.length > 0 && !nextTools.some((t) => t.qualifiedName === selectedToolName)) {
      setSelectedToolName(nextTools[0]!.qualifiedName)
    }
  }, [selectedToolName])

  useEffect(() => {
    void refreshAll()
  }, [refreshAll])

  const handleCreateServer = async (): Promise<void> => {
    if (!name.trim()) return
    const config =
      transport === 'stdio'
        ? {
            command: command.trim(),
            args: argsText
              .split(/\s+/)
              .map((s) => s.trim())
              .filter(Boolean)
          }
        : { url: httpUrl.trim() }

    await window.switchboard.mcp.upsertServer({
      name: name.trim(),
      transport,
      config,
      permissionMode
    })
    setName('')
    setAddOpen(false)
    setFeedback('MCP server saved.')
    await refreshAll()
  }

  const handleOpenImport = async (): Promise<void> => {
    const next = !importOpen
    setImportOpen(next)
    if (next) {
      const detected = await window.switchboard.mcp.detectClaudeConfig()
      setDetectedConfigPath(detected.path)
      if (detected.found && detected.rawJson && !importJson) {
        setImportJson(detected.rawJson)
      }
    }
  }

  const handleImportConfig = async (): Promise<void> => {
    if (!importJson.trim()) return
    try {
      const res = await window.switchboard.mcp.importClaudeConfig(importJson)
      setServers(res.servers)
      setImportOpen(false)
      setFeedback(`Imported ${res.importedCount} MCP server(s) from Claude Desktop config.`)
      await refreshAll()
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to parse config JSON')
    }
  }

  const handleConnect = async (serverId: string): Promise<void> => {
    setFeedback(null)
    const status = await window.switchboard.mcp.connectServer(serverId)
    if (status.error) {
      setFeedback(`Connection error (${status.server.name}): ${status.error}`)
    } else {
      setFeedback(`Connected '${status.server.name}' (${status.tools.length} tools discovered).`)
    }
    await refreshAll()
  }

  const handleDisconnect = async (serverId: string): Promise<void> => {
    await window.switchboard.mcp.disconnectServer(serverId)
    await refreshAll()
  }

  const handleRunTool = async (): Promise<void> => {
    if (!selectedToolName) return
    setRunningTool(true)
    setToolResult(null)
    try {
      const parsed = JSON.parse(toolArgsJson || '{}') as Record<string, unknown>
      const res = await window.switchboard.mcp.callTool(selectedToolName, parsed)
      setToolResult(res)
    } catch (err) {
      setToolResult({
        ok: false,
        output: err instanceof Error ? err.message : 'Invalid JSON arguments',
        isError: true,
        durationMs: 0
      })
    } finally {
      setRunningTool(false)
    }
  }

  const connectedCount = servers.filter((s) => s.state === 'connected').length

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[#D97757]/15 p-2.5 text-[#D97757] ring-1 ring-[#D97757]/30">
            <Plug className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-semibold text-[#ECECE8]">
              MCP Plugins Host (Provider-Agnostic Tools)
            </h1>
            <p className="text-xs text-[#9E9E96]">
              {connectedCount} connected server{connectedCount === 1 ? '' : 's'} • {tools.length}{' '}
              active tool{tools.length === 1 ? '' : 's'} shared across every AI model
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => void handleOpenImport()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#212120] px-3 py-2 font-medium text-[#ECECE8] ring-1 ring-[#31312E] hover:bg-[#2A2A28]"
          >
            <FileJson className="h-3.5 w-3.5 text-[#D97757]" />
            <span>Import Claude Config</span>
          </button>
          <button
            type="button"
            onClick={() => setAddOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D97757] px-3 py-2 font-semibold text-[#141413] hover:bg-[#E58667]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add MCP Server</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl bg-[#212120] px-4 py-2.5 text-xs text-[#ECECE8] ring-1 ring-[#31312E]">
          {feedback}
        </div>
      )}

      {/* Import Claude Desktop Config Drawer */}
      {importOpen && (
        <div className="rounded-2xl bg-[#212120] p-5 ring-1 ring-[#31312E] space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <div className="font-semibold text-[#ECECE8]">
              Import <code className="text-[#D97757]">claude_desktop_config.json</code>
            </div>
            {detectedConfigPath && (
              <span className="truncate font-mono text-[11px] text-[#9E9E96]">
                Checked: {detectedConfigPath}
              </span>
            )}
          </div>
          <textarea
            rows={6}
            value={importJson}
            onChange={(e) => setImportJson(e.target.value)}
            placeholder='{"mcpServers": {"filesystem": {"command": "npx", "args": ["-y", "@modelcontextprotocol/server-filesystem", "."]}}}'
            className="w-full rounded-xl bg-[#141413] p-3 font-mono text-xs text-[#ECECE8] ring-1 ring-[#31312E] outline-none focus:ring-[#D97757]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setImportOpen(false)}
              className="rounded-lg bg-[#191918] px-3 py-1.5 text-[#9E9E96] ring-1 ring-[#31312E]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!importJson.trim()}
              onClick={() => void handleImportConfig()}
              className="rounded-lg bg-[#D97757] px-3 py-1.5 font-semibold text-[#141413] disabled:opacity-40"
            >
              Import Servers
            </button>
          </div>
        </div>
      )}

      {/* Add Server Drawer */}
      {addOpen && (
        <div className="rounded-2xl bg-[#212120] p-5 ring-1 ring-[#31312E] space-y-3 text-xs">
          <div className="font-semibold text-[#ECECE8]">Register New MCP Server</div>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Server Name (e.g. filesystem)"
              className="rounded-lg bg-[#191918] px-3 py-2 text-[#ECECE8] ring-1 ring-[#31312E] outline-none"
            />
            <select
              value={transport}
              onChange={(e) => setTransport(e.target.value as McpTransport)}
              className="rounded-lg bg-[#191918] px-3 py-2 text-[#ECECE8] ring-1 ring-[#31312E] outline-none"
            >
              <option value="stdio">Local stdio (Child Process)</option>
              <option value="streamable_http">Remote Streamable HTTP</option>
            </select>
            <select
              value={permissionMode}
              onChange={(e) => setPermissionMode(e.target.value as McpPermissionMode)}
              className="rounded-lg bg-[#191918] px-3 py-2 text-[#ECECE8] ring-1 ring-[#31312E] outline-none"
            >
              <option value="ask">Permission: Ask Before Call</option>
              <option value="always_allow">Permission: Always Allow</option>
              <option value="deny">Permission: Deny</option>
            </select>
          </div>

          {transport === 'stdio' ? (
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                placeholder="Command (e.g. npx, node, uvx)"
                className="rounded-lg bg-[#191918] px-3 py-2 font-mono text-[#ECECE8] ring-1 ring-[#31312E] outline-none"
              />
              <input
                value={argsText}
                onChange={(e) => setArgsText(e.target.value)}
                placeholder="Arguments (space-separated)"
                className="sm:col-span-2 rounded-lg bg-[#191918] px-3 py-2 font-mono text-[#ECECE8] ring-1 ring-[#31312E] outline-none"
              />
            </div>
          ) : (
            <input
              value={httpUrl}
              onChange={(e) => setHttpUrl(e.target.value)}
              placeholder="https://example.com/mcp"
              className="w-full rounded-lg bg-[#191918] px-3 py-2 font-mono text-[#ECECE8] ring-1 ring-[#31312E] outline-none"
            />
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="rounded-lg bg-[#191918] px-3 py-1.5 text-[#9E9E96] ring-1 ring-[#31312E]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!name.trim()}
              onClick={() => void handleCreateServer()}
              className="rounded-lg bg-[#D97757] px-3 py-1.5 font-semibold text-[#141413] disabled:opacity-40"
            >
              Save Server
            </button>
          </div>
        </div>
      )}

      {/* Server List */}
      <div className="grid gap-3 md:grid-cols-2">
        {servers.length === 0 ? (
          <div className="md:col-span-2 rounded-2xl border border-dashed border-[#31312E] bg-[#212120]/40 p-8 text-center text-xs text-[#9E9E96]">
            No MCP plugin servers configured yet. Click <strong>Add MCP Server</strong> or{' '}
            <strong>Import Claude Config</strong> to expose tools across all AI models.
          </div>
        ) : (
          servers.map((entry) => {
            const { server, state, error, tools: serverTools } = entry
            return (
              <div
                key={server.id}
                className="rounded-2xl bg-[#212120] p-4 ring-1 ring-[#31312E] space-y-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#ECECE8]">{server.name}</span>
                      <span className="rounded bg-[#191918] px-1.5 py-0.5 font-mono text-[10px] text-[#9E9E96]">
                        {server.transport}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px]">
                      {state === 'connected' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Connected ({serverTools.length}{' '}
                          tools)
                        </span>
                      ) : state === 'error' ? (
                        <span className="inline-flex items-center gap-1 text-red-300">
                          <XCircle className="h-3.5 w-3.5" /> {error || 'Error'}
                        </span>
                      ) : (
                        <span className="text-[#9E9E96]">Disconnected</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        void window.switchboard.mcp
                          .toggleServer(server.id, !server.enabled)
                          .then(setServers)
                      }
                      className={`rounded-lg p-1.5 ring-1 ${
                        server.enabled
                          ? 'bg-emerald-500/15 text-emerald-400 ring-emerald-500/30'
                          : 'bg-[#191918] text-[#9E9E96] ring-[#31312E]'
                      }`}
                      title={server.enabled ? 'Disable server' : 'Enable server'}
                    >
                      <Power className="h-3.5 w-3.5" />
                    </button>

                    {state === 'connected' ? (
                      <button
                        type="button"
                        onClick={() => void handleDisconnect(server.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#191918] px-2.5 py-1.5 text-[#ECECE8] ring-1 ring-[#31312E] hover:bg-[#2A2A28]"
                      >
                        <Unplug className="h-3.5 w-3.5 text-amber-300" />
                        Disconnect
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!server.enabled}
                        onClick={() => void handleConnect(server.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#D97757] px-2.5 py-1.5 font-semibold text-[#141413] disabled:opacity-40"
                      >
                        <Plug className="h-3.5 w-3.5" />
                        Connect
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        void window.switchboard.mcp.deleteServer(server.id).then(() => refreshAll())
                      }
                      className="rounded-lg p-1.5 text-[#9E9E96] hover:bg-red-500/20 hover:text-red-300"
                      title="Delete server"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg bg-[#191918] px-3 py-2">
                  <span className="flex items-center gap-1.5 text-[#9E9E96]">
                    <ShieldAlert className="h-3.5 w-3.5 text-[#D97757]" />
                    Tool Permission Policy
                  </span>
                  <select
                    value={server.permissionMode}
                    onChange={(e) =>
                      void window.switchboard.mcp
                        .setPermission(server.id, e.target.value as McpPermissionMode)
                        .then(setServers)
                    }
                    className="rounded bg-[#212120] px-2 py-1 text-[#ECECE8] ring-1 ring-[#31312E] outline-none"
                  >
                    <option value="ask">Ask Every Time</option>
                    <option value="always_allow">Always Allow</option>
                    <option value="deny">Deny</option>
                  </select>
                </div>

                {serverTools.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {serverTools.map((t) => (
                      <span
                        key={t.qualifiedName}
                        title={t.description}
                        className="rounded bg-[#191918] px-2 py-1 font-mono text-[10px] text-[#ECECE8] ring-1 ring-[#31312E]"
                      >
                        {t.qualifiedName}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>

      {/* Direct Tool Tester */}
      {tools.length > 0 && (
        <section className="rounded-2xl bg-[#212120] p-5 ring-1 ring-[#31312E] space-y-3 text-xs">
          <div className="flex items-center gap-2 font-semibold text-[#ECECE8]">
            <Wrench className="h-4 w-4 text-[#D97757]" />
            <span>Direct MCP Tool Tester</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <select
              value={selectedToolName}
              onChange={(e) => setSelectedToolName(e.target.value)}
              className="rounded-lg bg-[#191918] px-3 py-2 font-mono text-[#ECECE8] ring-1 ring-[#31312E] outline-none"
            >
              {tools.map((t) => (
                <option key={t.qualifiedName} value={t.qualifiedName}>
                  {t.qualifiedName}
                </option>
              ))}
            </select>
            <input
              value={toolArgsJson}
              onChange={(e) => setToolArgsJson(e.target.value)}
              placeholder='{"path": "."}'
              className="sm:col-span-2 rounded-lg bg-[#191918] px-3 py-2 font-mono text-[#ECECE8] ring-1 ring-[#31312E] outline-none"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              disabled={runningTool || !selectedToolName}
              onClick={() => void handleRunTool()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D97757] px-3 py-1.5 font-semibold text-[#141413] disabled:opacity-40"
            >
              <Play className="h-3.5 w-3.5" />
              <span>{runningTool ? 'Executing...' : 'Execute Tool'}</span>
            </button>
          </div>
          {toolResult && (
            <div className="rounded-xl bg-[#141413] p-3 ring-1 ring-[#31312E]">
              <div className="mb-1.5 flex items-center justify-between text-[11px] text-[#9E9E96]">
                <span className={toolResult.ok ? 'text-emerald-400' : 'text-red-300'}>
                  {toolResult.ok ? 'Success' : 'Error'}
                </span>
                <span>{toolResult.durationMs}ms</span>
              </div>
              <pre className="max-h-48 overflow-auto whitespace-pre-wrap font-mono text-[11px] text-[#ECECE8]">
                {toolResult.output}
              </pre>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
