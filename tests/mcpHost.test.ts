import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { ChatStreamEvent } from '@shared/types'
import { ArtificialAnalysisService } from '../src/main/artificial-analysis/aaService'
import { SwitchboardDatabase } from '../src/main/db/database'
import { McpHost } from '../src/main/mcp/mcpHost'
import { SharedMemoryEngine } from '../src/main/memory/memoryEngine'
import { ConversationOrchestrator } from '../src/main/orchestrator/conversationOrchestrator'
import { seedDefaultProviderCatalog } from '../src/main/providers/catalog'
import { ProviderRegistry } from '../src/main/providers/registry'
import {
  ProviderExecutionError,
  type ProviderAdapter
} from '../src/main/providers/types'
import { QuotaLedger } from '../src/main/quota/quotaLedger'
import { ModelRouter } from '../src/main/router/modelRouter'
import type { SecretStore } from '../src/main/secrets/secretStore'

const MOCK_SERVER_SCRIPT = resolve(__dirname, 'fixtures/mockMcpServer.mjs')

describe('McpHost & Provider-Agnostic Tool Loop (Phase 4)', () => {
  let db: SwitchboardDatabase
  let mcpHost: McpHost

  beforeEach(() => {
    db = new SwitchboardDatabase(':memory:')
    db.runMigrations()
    mcpHost = new McpHost(db)
  })

  afterEach(async () => {
    await mcpHost.disconnectAll()
    db.close()
  })

  it('connects to a real stdio MCP server, lists tools, calls math_add, and disconnects', async () => {
    const server = db.upsertMcpServer({
      name: 'Mock Tools',
      transport: 'stdio',
      config: {
        command: process.execPath,
        args: [MOCK_SERVER_SCRIPT]
      },
      permissionMode: 'always_allow'
    })

    const status = await mcpHost.connectServer(server.id)
    expect(status.state).toBe('connected')
    expect(status.error).toBeNull()
    expect(status.tools.map((t) => t.qualifiedName)).toEqual([
      'mock_tools__math_add',
      'mock_tools__echo_upper'
    ])

    const callRes = await mcpHost.callTool('mock_tools__math_add', { a: 19, b: 23 })
    expect(callRes.ok).toBe(true)
    expect(callRes.output).toBe('42')

    const upperRes = await mcpHost.callTool('mock_tools__echo_upper', { text: 'switchboard' })
    expect(upperRes.ok).toBe(true)
    expect(upperRes.output).toBe('SWITCHBOARD')

    const disconnected = await mcpHost.disconnectServer(server.id)
    expect(disconnected.state).toBe('disconnected')
    expect(mcpHost.getActiveTools()).toEqual([])
  })

  it('imports Claude Desktop mcpServers JSON cleanly', () => {
    const raw = JSON.stringify({
      mcpServers: {
        filesystem: {
          command: 'npx',
          args: ['-y', '@modelcontextprotocol/server-filesystem', '.']
        },
        remote_docs: {
          url: 'http://localhost:3000/mcp',
          headers: { Authorization: 'Bearer demo' }
        }
      }
    })

    const imported = mcpHost.importClaudeDesktopJson(raw)
    expect(imported.importedCount).toBe(2)

    const servers = db.listMcpServers()
    expect(servers).toHaveLength(2)
    expect(servers.find((s) => s.name === 'filesystem')?.transport).toBe('stdio')
    expect(servers.find((s) => s.name === 'remote_docs')?.transport).toBe('streamable_http')
  })

  it('executes a real MCP tool on Model A and seamlessly continues on Model B after a 429 failover', async () => {
    seedDefaultProviderCatalog(db)
    const secrets = {
      isEncryptionAvailable: () => true,
      getSecret: () => null
    } as unknown as SecretStore
    const aa = new ArtificialAnalysisService(db, secrets)
    aa.ensureSeeded()
    const ledger = new QuotaLedger(db)
    const router = new ModelRouter(db, ledger)
    const memoryEngine = new SharedMemoryEngine(db)

    const server = db.upsertMcpServer({
      name: 'Mock Tools',
      transport: 'stdio',
      config: {
        command: process.execPath,
        args: [MOCK_SERVER_SCRIPT]
      },
      permissionMode: 'always_allow'
    })
    const conn = await mcpHost.connectServer(server.id)
    expect(conn.state).toBe('connected')

    let googleCalls = 0
    let githubSawToolResult = false

    const adapters: ProviderAdapter[] = [
      {
        providerId: 'free-google-aistudio',
        kind: 'free_endpoint',
        vendor: 'google',
        checkAvailability: async () => ({
          ready: true,
          hasToken: true,
          cliInstalled: false,
          cliPath: null,
          statusMessage: 'Ready'
        }),
        streamTurn: async (req, onEvent) => {
          googleCalls += 1
          if (googleCalls === 1) {
            const reply =
              '<switchboard_tool_call name="mock_tools__math_add">{"a":19,"b":23}</switchboard_tool_call>'
            onEvent({ type: 'delta', text: reply })
            return { text: reply, inputTokens: 15, outputTokens: 15 }
          }
          // Round 2 hits 429 quota limit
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
          statusMessage: 'Ready'
        }),
        streamTurn: async (req, onEvent) => {
          githubSawToolResult = req.recentMessages.some((m) =>
            m.blocks.some((b) => b.type === 'text' && b.text.includes('42'))
          )
          const answer = 'The sum returned by the MCP tool is 42.'
          onEvent({ type: 'delta', text: answer })
          return { text: answer, inputTokens: 30, outputTokens: 10 }
        }
      }
    ]

    const registry = new ProviderRegistry(db, secrets, adapters)
    const orchestrator = new ConversationOrchestrator(
      db,
      registry,
      router,
      ledger,
      memoryEngine,
      mcpHost
    )

    const thread = db.createThread({ title: 'MCP Failover Thread' })
    const events: ChatStreamEvent[] = []
    const ack = await orchestrator.sendMessage(
      {
        threadId: thread.id,
        prompt: 'What is 19 + 23 using the math tool?',
        profile: 'smart_stretcher'
      },
      (e) => events.push(e)
    )
    await orchestrator.waitForRequest(ack.requestId)

    expect(githubSawToolResult).toBe(true)
    expect(events.some((e) => e.type === 'tool_call_started')).toBe(true)
    expect(events.some((e) => e.type === 'tool_call_result')).toBe(true)
    expect(events.some((e) => e.type === 'failover')).toBe(true)

    const done = events.find((e) => e.type === 'done')
    expect(done?.type).toBe('done')
    if (done?.type === 'done') {
      expect(done.message.blocks.some((b) => b.type === 'tool_use')).toBe(true)
      expect(done.message.blocks.some((b) => b.type === 'tool_result')).toBe(true)
      expect(done.message.blocks.some((b) => b.type === 'switch_notice')).toBe(true)
    }
  })
})
