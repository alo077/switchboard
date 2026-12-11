import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'
import { describe, expect, it } from 'vitest'
import {
  ClaudeCliAdapter,
  CodexCliAdapter,
  GeminiCliAdapter,
  type SpawnFn
} from '../src/main/providers/cli/cliAdapters'
import { ProviderExecutionError } from '../src/main/providers/types'

function createFakeSpawn(options: {
  stdoutLines: string[]
  stderrLines?: string[]
  exitCode: number
  onStdin?: (written: string) => void
}): SpawnFn {
  return (() => {
    const proc = new EventEmitter() as EventEmitter & {
      stdin: PassThrough
      stdout: PassThrough
      stderr: PassThrough
      kill: () => boolean
    }
    proc.stdin = new PassThrough()
    proc.stdout = new PassThrough()
    proc.stderr = new PassThrough()
    proc.kill = () => true

    let stdinData = ''
    proc.stdin.on('data', (chunk) => {
      stdinData += chunk.toString()
    })
    proc.stdin.on('finish', () => {
      options.onStdin?.(stdinData)
      queueMicrotask(() => {
        for (const line of options.stdoutLines) {
          proc.stdout.write(line + '\n')
        }
        for (const errLine of options.stderrLines ?? []) {
          proc.stderr.write(errLine + '\n')
        }
        proc.stdout.end()
        proc.stderr.end()
        proc.emit('close', options.exitCode)
      })
    })

    return proc
  }) as unknown as SpawnFn
}

describe('CLI Subscription Adapters (Phase 2)', () => {
  it('streams Claude CLI stream-json events and pipes compiled prompt via stdin', async () => {
    let capturedStdin = ''
    const spawnMock = createFakeSpawn({
      stdoutLines: [
        JSON.stringify({
          type: 'content_block_delta',
          delta: { type: 'text_delta', text: 'Claude ' }
        }),
        JSON.stringify({
          type: 'content_block_delta',
          delta: { type: 'text_delta', text: 'CLI output' }
        }),
        JSON.stringify({
          type: 'result',
          usage: { input_tokens: 40, output_tokens: 12 }
        })
      ],
      exitCode: 0,
      onStdin: (text) => {
        capturedStdin = text
      }
    })

    const adapter = new ClaudeCliAdapter(spawnMock, async () => 'C:/fake/claude.cmd')
    const deltas: string[] = []
    const res = await adapter.streamTurn(
      {
        threadId: 't1',
        providerId: 'cli-claude',
        modelId: 'claude-sonnet-4-5',
        modelKey: 'cli-claude:claude-sonnet-4-5',
        systemContext: 'Shared context summary',
        recentMessages: [],
        currentPrompt: 'Fix the bug',
        signal: new AbortController().signal
      },
      (e) => {
        if (e.type === 'delta') deltas.push(e.text)
      }
    )

    expect(capturedStdin).toContain('Shared context summary')
    expect(capturedStdin).toContain('Fix the bug')
    expect(deltas.join('')).toBe('Claude CLI output')
    expect(res.inputTokens).toBe(40)
    expect(res.outputTokens).toBe(12)
  })

  it('streams Codex CLI JSONL events and detects Gemini CLI usage limit errors', async () => {
    const codexSpawn = createFakeSpawn({
      stdoutLines: [
        JSON.stringify({ type: 'item.delta', delta: 'Codex ' }),
        JSON.stringify({ type: 'item.delta', delta: 'reply' }),
        JSON.stringify({ type: 'turn.completed', usage: { input_tokens: 10, output_tokens: 5 } })
      ],
      exitCode: 0
    })

    const codex = new CodexCliAdapter(codexSpawn, async () => 'C:/fake/codex.exe')
    const codexRes = await codex.streamTurn(
      {
        threadId: 't1',
        providerId: 'cli-codex',
        modelId: 'gpt-5',
        modelKey: 'cli-codex:gpt-5',
        systemContext: '',
        recentMessages: [],
        currentPrompt: 'Hello',
        signal: new AbortController().signal
      },
      () => {}
    )
    expect(codexRes.text).toBe('Codex reply')

    const geminiLimitSpawn = createFakeSpawn({
      stdoutLines: [],
      stderrLines: ['Error: Claude/Gemini usage limit reached. Resets in 3h 20m.'],
      exitCode: 1
    })
    const gemini = new GeminiCliAdapter(geminiLimitSpawn, async () => 'C:/fake/gemini.exe')
    try {
      await gemini.streamTurn(
        {
          threadId: 't1',
          providerId: 'cli-gemini',
          modelId: 'gemini-2.5-pro',
          modelKey: 'cli-gemini:gemini-2.5-pro',
          systemContext: '',
          recentMessages: [],
          currentPrompt: 'Hello',
          signal: new AbortController().signal
        },
        () => {}
      )
      expect.fail('Expected quota error')
    } catch (err) {
      expect(err).toBeInstanceOf(ProviderExecutionError)
      expect((err as ProviderExecutionError).isQuotaError).toBe(true)
    }
  })
})
