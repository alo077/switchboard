import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { ChatStreamEvent } from '@shared/types'
import { ArtificialAnalysisService } from '../src/main/artificial-analysis/aaService'
import { computeLineDiff } from '../src/main/code-agent/diffEngine'
import { CodeAgentService, resolveSafePath } from '../src/main/code-agent/workspaceService'
import { SwitchboardDatabase } from '../src/main/db/database'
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

describe('CodeAgentService & Code Mode Failover (Phase 5)', () => {
  let workspaceDir: string
  let db: SwitchboardDatabase
  let codeAgent: CodeAgentService

  beforeEach(() => {
    workspaceDir = mkdtempSync(join(tmpdir(), 'switchboard-code-test-'))
    db = new SwitchboardDatabase(':memory:')
    db.runMigrations()
    codeAgent = new CodeAgentService()
  })

  afterEach(() => {
    db.close()
    rmSync(workspaceDir, { recursive: true, force: true })
  })

  it('enforces strict workspace path containment', () => {
    const safe = resolveSafePath(workspaceDir, 'src/index.ts')
    expect(safe.relativePath).toBe('src/index.ts')

    expect(() => resolveSafePath(workspaceDir, '../outside.txt')).toThrow(/escapes workspace/)
    expect(() => resolveSafePath(workspaceDir, 'C:/Windows/System32/drivers/etc/hosts')).toThrow(
      /escapes workspace/
    )
  })

  it('supports write, read, search, edit, diff, command runner, and undo checkpoints', async () => {
    const thread = db.createThread({ title: 'Workspace Test', mode: 'code', workspacePath: workspaceDir })

    // Create a brand new file
    const createdChange = codeAgent.writeFileWithSnapshot({
      threadId: thread.id,
      workspaceRoot: workspaceDir,
      relPath: 'src/math.ts',
      content: 'export function add(a: number, b: number): number {\n  return a + b\n}\n',
      authoredByModel: 'cli-claude:claude-sonnet-4-5'
    })
    expect(createdChange.existedBefore).toBe(false)
    expect(createdChange.addedCount).toBe(4)

    // Edit existing file
    const editChange = codeAgent.editFileWithSnapshot({
      threadId: thread.id,
      workspaceRoot: workspaceDir,
      relPath: 'src/math.ts',
      target: 'return a + b',
      replacement: 'return a + b + 0',
      authoredByModel: 'free-google-aistudio:gemini-2.5-pro'
    })
    expect(editChange.addedCount).toBe(1)
    expect(editChange.removedCount).toBe(1)

    // Search files
    const hits = codeAgent.searchFiles(workspaceDir, 'return a + b + 0', '.ts')
    expect(hits).toHaveLength(1)
    expect(hits[0]?.relativePath).toBe('src/math.ts')

    // Compute line diff directly
    const diff = computeLineDiff('a\nb\nc', 'a\nx\nc')
    expect(diff.addedCount).toBe(1)
    expect(diff.removedCount).toBe(1)

    // Run command inside workspace
    const cmdRes = await codeAgent.runCommand(thread.id, workspaceDir, 'echo CODE_CMD_OK')
    expect(cmdRes.exitCode).toBe(0)
    expect(cmdRes.stdout).toContain('CODE_CMD_OK')

    // Undo edit restores previous content
    const undoEdit = codeAgent.undoChange(editChange.id)
    expect(undoEdit.ok).toBe(true)
    expect(readFileSync(join(workspaceDir, 'src/math.ts'), 'utf-8')).toContain('return a + b\n')

    // Undo creation removes newly created file
    const undoCreate = codeAgent.undoChange(createdChange.id)
    expect(undoCreate.ok).toBe(true)
    expect(existsSync(join(workspaceDir, 'src/math.ts'))).toBe(false)
  })

  it('runs a multi-round coding session and continues seamlessly on Model B after Model A hits 429', async () => {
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

    const thread = db.createThread({
      title: 'Refactor Task',
      mode: 'code',
      workspacePath: workspaceDir
    })
    codeAgent.writeFileWithSnapshot({
      threadId: thread.id,
      workspaceRoot: workspaceDir,
      relPath: 'sample.ts',
      content: 'export const VERSION = 1\n',
      authoredByModel: 'seed'
    })

    let primaryCalls = 0
    let secondarySawEditResult = false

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
          primaryCalls += 1
          if (primaryCalls === 1) {
            const reply =
              '<switchboard_tool_call name="workspace__edit_file">{"path":"sample.ts","target":"VERSION = 1","replacement":"VERSION = 2"}</switchboard_tool_call>'
            onEvent({ type: 'delta', text: reply })
            return { text: reply, inputTokens: 20, outputTokens: 20 }
          }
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
          secondarySawEditResult = req.recentMessages.some((m) =>
            m.blocks.some((b) => b.type === 'text' && b.text.includes('Edited sample.ts'))
          )
          const doneMsg = 'Updated sample.ts VERSION from 1 to 2.'
          onEvent({ type: 'delta', text: doneMsg })
          return { text: doneMsg, inputTokens: 35, outputTokens: 12 }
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
      undefined,
      codeAgent
    )

    const events: ChatStreamEvent[] = []
    const ack = await orchestrator.sendMessage(
      {
        threadId: thread.id,
        prompt: 'Bump VERSION in @sample.ts to 2',
        profile: 'smart_stretcher',
        workspacePath: workspaceDir,
        codePermissionMode: 'auto_approve'
      },
      (e) => events.push(e)
    )
    await orchestrator.waitForRequest(ack.requestId)

    expect(secondarySawEditResult).toBe(true)
    expect(events.some((e) => e.type === 'code_file_changed')).toBe(true)
    expect(events.some((e) => e.type === 'failover')).toBe(true)
    expect(readFileSync(join(workspaceDir, 'sample.ts'), 'utf-8')).toContain('VERSION = 2')

    const done = events.find((e) => e.type === 'done')
    expect(done?.type).toBe('done')
    if (done?.type === 'done') {
      expect(done.message.blocks.some((b) => b.type === 'switch_notice')).toBe(true)
      expect(done.message.blocks.some((b) => b.type === 'tool_use')).toBe(true)
    }

    // Undo the edit created by Model A
    const changes = codeAgent.listChanges(thread.id)
    const editRecord = changes.find((c) => c.authoredByModel !== 'seed')
    expect(editRecord).toBeDefined()
    codeAgent.undoChange(editRecord!.id)
    expect(readFileSync(join(workspaceDir, 'sample.ts'), 'utf-8')).toContain('VERSION = 1')
  })
})
