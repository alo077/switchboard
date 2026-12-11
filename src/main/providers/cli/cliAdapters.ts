import { spawn } from 'node:child_process'
import type { ProviderVendor } from '@shared/types'
import { parseQuotaError } from '../../quota/quotaLedger'
import { findExecutableOnPath } from '../../system/cliDetector'
import {
  extractMessagePlainText,
  ProviderExecutionError,
  type ProviderAdapter,
  type ProviderAvailability,
  type ProviderStreamEvent,
  type ProviderTurnRequest,
  type ProviderTurnResult
} from '../types'

export type SpawnFn = typeof spawn
export type LocateCliFn = (command: string) => Promise<string | null>

export async function defaultLocateCli(command: string): Promise<string | null> {
  return findExecutableOnPath(command)
}

export function buildCliStdinPrompt(req: ProviderTurnRequest): string {
  const sections: string[] = []
  if (req.systemContext.trim()) {
    sections.push(`### System & Shared Context\n${req.systemContext.trim()}`)
  }

  const historyLines: string[] = []
  for (const msg of req.recentMessages) {
    const body = extractMessagePlainText(msg).trim()
    if (!body) continue
    historyLines.push(`${msg.role.toUpperCase()}: ${body}`)
  }

  if (historyLines.length > 0) {
    sections.push(`### Conversation History\n${historyLines.join('\n\n')}`)
  }

  if (req.attachments && req.attachments.length > 0) {
    const attSections = req.attachments.map((att) => {
      if (att.textContent && att.textContent.trim()) {
        return `[Attached File: ${att.name}]\n${att.textContent.slice(0, 32_000)}`
      }
      return `[Attached ${att.kind === 'image' ? 'Image' : 'File'}: ${att.name} (${att.mimeType}, ${att.size} bytes)]`
    })
    sections.push(`### Attached Files\n${attSections.join('\n\n')}`)
  }

  sections.push(`### Current User Prompt\n${req.currentPrompt.trim()}`)
  return sections.join('\n\n')
}

function isAuthErrorText(text: string): boolean {
  const lower = text.toLowerCase()
  return (
    lower.includes('not logged in') ||
    lower.includes('login required') ||
    lower.includes('please log in') ||
    lower.includes('authentication') ||
    lower.includes('unauthenticated') ||
    lower.includes('unauthorized') ||
    lower.includes('invalid api key') ||
    lower.includes('run `claude login`') ||
    lower.includes('gh auth login')
  )
}

interface CliRunConfig {
  providerId: string
  command: string
  args: string[]
  req: ProviderTurnRequest
  onLine: (line: string, emit: (e: ProviderStreamEvent) => void) => {
    text?: string
    thinking?: string
    inputTokens?: number
    outputTokens?: number
    handled: boolean
  }
  onEvent: (event: ProviderStreamEvent) => void
  spawnImpl?: SpawnFn
  locateCliImpl?: LocateCliFn
}

async function runCliProcess(config: CliRunConfig): Promise<ProviderTurnResult> {
  const locate = config.locateCliImpl ?? defaultLocateCli
  const binaryPath = await locate(config.command)
  if (!binaryPath) {
    throw new ProviderExecutionError(
      `CLI '${config.command}' is not installed or not on PATH.`,
      {
        providerId: config.providerId,
        modelKey: config.req.modelKey,
        isUnavailable: true
      }
    )
  }

  const spawnFn = config.spawnImpl ?? spawn
  const isWindowsBatch =
    process.platform === 'win32' && /\.(cmd|bat)$/i.test(binaryPath)

  const spawnCmd = isWindowsBatch ? 'cmd.exe' : binaryPath
  const spawnArgs = isWindowsBatch
    ? ['/d', '/s', '/c', binaryPath, ...config.args]
    : config.args

  const child = spawnFn(spawnCmd, spawnArgs, {
    cwd: config.req.workspacePath || undefined,
    stdio: ['pipe', 'pipe', 'pipe'],
    windowsHide: true
  })

  const stdinPrompt = buildCliStdinPrompt(config.req)
  let stdoutBuffer = ''
  let rawStdout = ''
  let rawStderr = ''
  let text = ''
  let thinking = ''
  let inputTokens = 0
  let outputTokens = 0

  const handleStdoutLine = (line: string): void => {
    const trimmed = line.trim()
    if (!trimmed) return
    const parsed = config.onLine(trimmed, config.onEvent)
    if (parsed.text) text += parsed.text
    if (parsed.thinking) thinking += parsed.thinking
    if (typeof parsed.inputTokens === 'number') inputTokens = parsed.inputTokens
    if (typeof parsed.outputTokens === 'number') outputTokens = parsed.outputTokens
    if (!parsed.handled) {
      text += (text ? '\n' : '') + trimmed
      config.onEvent({ type: 'delta', text: (text ? '\n' : '') + trimmed })
    }
  }

  return await new Promise<ProviderTurnResult>((resolve, reject) => {
    const onAbort = (): void => {
      try {
        child.kill()
      } catch {
        // ignore kill failures
      }
      reject(new Error('Aborted'))
    }

    if (config.req.signal.aborted) {
      onAbort()
      return
    }
    config.req.signal.addEventListener('abort', onAbort, { once: true })

    child.stdout?.on('data', (chunk: Buffer | string) => {
      const str = chunk.toString()
      rawStdout += str
      stdoutBuffer += str
      const lines = stdoutBuffer.split(/\r?\n/)
      stdoutBuffer = lines.pop() ?? ''
      for (const line of lines) {
        handleStdoutLine(line)
      }
    })

    child.stderr?.on('data', (chunk: Buffer | string) => {
      rawStderr += chunk.toString()
    })

    child.on('error', (err) => {
      config.req.signal.removeEventListener('abort', onAbort)
      reject(
        new ProviderExecutionError(`Failed to run ${config.command}: ${err.message}`, {
          providerId: config.providerId,
          modelKey: config.req.modelKey,
          isUnavailable: true
        })
      )
    })

    child.on('close', (code) => {
      config.req.signal.removeEventListener('abort', onAbort)
      if (stdoutBuffer.trim()) {
        handleStdoutLine(stdoutBuffer)
      }

      if (code === 0) {
        resolve({
          text: text.trim() || rawStdout.trim(),
          thinking: thinking || undefined,
          inputTokens,
          outputTokens
        })
        return
      }

      const combinedError = `${rawStderr}\n${rawStdout}`.trim() || `${config.command} exited with code ${code}`
      const quotaInfo = parseQuotaError(combinedError)
      const isAuth = isAuthErrorText(combinedError)

      reject(
        new ProviderExecutionError(combinedError, {
          providerId: config.providerId,
          modelKey: config.req.modelKey,
          isQuotaError: quotaInfo.isQuotaError,
          isAuthError: isAuth
        })
      )
    })

    child.stdin?.end(stdinPrompt)
  })
}

abstract class BaseCliAdapter implements ProviderAdapter {
  abstract readonly providerId: string
  readonly kind = 'cli' as const
  abstract readonly vendor: ProviderVendor
  protected abstract readonly command: string

  constructor(
    protected readonly spawnImpl?: SpawnFn,
    protected readonly locateCliImpl?: LocateCliFn
  ) {}

  async checkAvailability(): Promise<ProviderAvailability> {
    const locate = this.locateCliImpl ?? defaultLocateCli
    const cliPath = await locate(this.command)
    return {
      ready: Boolean(cliPath),
      hasToken: false,
      cliInstalled: Boolean(cliPath),
      cliPath,
      statusMessage: cliPath
        ? `Detected '${this.command}' CLI (${cliPath})`
        : `Install '${this.command}' CLI and sign in via vendor OAuth`
    }
  }

  abstract streamTurn(
    req: ProviderTurnRequest,
    onEvent: (event: ProviderStreamEvent) => void
  ): Promise<ProviderTurnResult>
}

export class ClaudeCliAdapter extends BaseCliAdapter {
  readonly providerId = 'cli-claude'
  readonly vendor = 'anthropic' as const
  protected readonly command = 'claude'

  streamTurn(
    req: ProviderTurnRequest,
    onEvent: (event: ProviderStreamEvent) => void
  ): Promise<ProviderTurnResult> {
    return runCliProcess({
      providerId: this.providerId,
      command: this.command,
      args: ['-p', '--output-format', 'stream-json', '--verbose', '--model', req.modelId],
      req,
      onEvent,
      spawnImpl: this.spawnImpl,
      locateCliImpl: this.locateCliImpl,
      onLine: (line, emit) => {
        if (!line.startsWith('{')) return { handled: false }
        try {
          const obj = JSON.parse(line) as {
            type?: string
            delta?: { type?: string; text?: string; thinking?: string }
            message?: { content?: Array<{ type?: string; text?: string }> }
            result?: string
            usage?: { input_tokens?: number; output_tokens?: number }
          }
          if (obj.type === 'content_block_delta') {
            if (obj.delta?.type === 'text_delta' && obj.delta.text) {
              emit({ type: 'delta', text: obj.delta.text })
              return { handled: true, text: obj.delta.text }
            }
            if (obj.delta?.type === 'thinking_delta' && obj.delta.thinking) {
              emit({ type: 'thinking', text: obj.delta.thinking })
              return { handled: true, thinking: obj.delta.thinking }
            }
          }
          if (obj.type === 'assistant' && Array.isArray(obj.message?.content)) {
            const joined = obj.message.content
              .filter((b) => b.type === 'text' && typeof b.text === 'string')
              .map((b) => b.text!)
              .join('')
            if (joined) {
              emit({ type: 'delta', text: joined })
              return { handled: true, text: joined }
            }
          }
          if (obj.type === 'result') {
            return {
              handled: true,
              inputTokens: obj.usage?.input_tokens,
              outputTokens: obj.usage?.output_tokens
            }
          }
          return { handled: true }
        } catch {
          return { handled: false }
        }
      }
    })
  }
}

export class CodexCliAdapter extends BaseCliAdapter {
  readonly providerId = 'cli-codex'
  readonly vendor = 'openai' as const
  protected readonly command = 'codex'

  streamTurn(
    req: ProviderTurnRequest,
    onEvent: (event: ProviderStreamEvent) => void
  ): Promise<ProviderTurnResult> {
    return runCliProcess({
      providerId: this.providerId,
      command: this.command,
      args: ['exec', '--json', '--model', req.modelId, '-'],
      req,
      onEvent,
      spawnImpl: this.spawnImpl,
      locateCliImpl: this.locateCliImpl,
      onLine: (line, emit) => {
        if (!line.startsWith('{')) return { handled: false }
        try {
          const obj = JSON.parse(line) as {
            type?: string
            delta?: string
            item?: { type?: string; text?: string }
            usage?: { input_tokens?: number; output_tokens?: number }
          }
          if (obj.type === 'item.delta' && typeof obj.delta === 'string' && obj.delta) {
            emit({ type: 'delta', text: obj.delta })
            return { handled: true, text: obj.delta }
          }
          if (
            obj.type === 'item.completed' &&
            obj.item?.type === 'agent_message' &&
            typeof obj.item.text === 'string'
          ) {
            emit({ type: 'delta', text: obj.item.text })
            return { handled: true, text: obj.item.text }
          }
          if (obj.type === 'turn.completed') {
            return {
              handled: true,
              inputTokens: obj.usage?.input_tokens,
              outputTokens: obj.usage?.output_tokens
            }
          }
          return { handled: true }
        } catch {
          return { handled: false }
        }
      }
    })
  }
}

export class GeminiCliAdapter extends BaseCliAdapter {
  readonly providerId = 'cli-gemini'
  readonly vendor = 'google' as const
  protected readonly command = 'gemini'

  streamTurn(
    req: ProviderTurnRequest,
    onEvent: (event: ProviderStreamEvent) => void
  ): Promise<ProviderTurnResult> {
    return runCliProcess({
      providerId: this.providerId,
      command: this.command,
      args: ['-p', '', '--output-format', 'stream-json', '--model', req.modelId],
      req,
      onEvent,
      spawnImpl: this.spawnImpl,
      locateCliImpl: this.locateCliImpl,
      onLine: (line, emit) => {
        if (!line.startsWith('{')) return { handled: false }
        try {
          const obj = JSON.parse(line) as {
            type?: string
            role?: string
            content?: string
            stats?: { input_tokens?: number; output_tokens?: number }
          }
          if (
            obj.type === 'message' &&
            obj.role === 'assistant' &&
            typeof obj.content === 'string' &&
            obj.content
          ) {
            emit({ type: 'delta', text: obj.content })
            return { handled: true, text: obj.content }
          }
          if (obj.type === 'result') {
            return {
              handled: true,
              inputTokens: obj.stats?.input_tokens,
              outputTokens: obj.stats?.output_tokens
            }
          }
          return { handled: true }
        } catch {
          return { handled: false }
        }
      }
    })
  }
}

export class CopilotCliAdapter extends BaseCliAdapter {
  readonly providerId = 'cli-copilot'
  readonly vendor = 'github' as const
  protected readonly command = 'copilot'

  streamTurn(
    req: ProviderTurnRequest,
    onEvent: (event: ProviderStreamEvent) => void
  ): Promise<ProviderTurnResult> {
    return runCliProcess({
      providerId: this.providerId,
      command: this.command,
      args: ['--model', req.modelId],
      req,
      onEvent,
      spawnImpl: this.spawnImpl,
      locateCliImpl: this.locateCliImpl,
      onLine: (line, emit) => {
        emit({ type: 'delta', text: line + '\n' })
        return { handled: true, text: line + '\n' }
      }
    })
  }
}
