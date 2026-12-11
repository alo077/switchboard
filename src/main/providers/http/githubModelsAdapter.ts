import { parseQuotaError } from '../../quota/quotaLedger'
import type { SecretStore } from '../../secrets/secretStore'
import {
  extractMessagePlainText,
  ProviderExecutionError,
  type ProviderAdapter,
  type ProviderAvailability,
  type ProviderStreamEvent,
  type ProviderTurnRequest,
  type ProviderTurnResult
} from '../types'
import { parseSseStream } from './sseParser'

export const GITHUB_MODELS_SECRET_KEY = 'provider:free-github-models:token'
const GITHUB_MODELS_ENDPOINT = 'https://models.github.ai/inference/chat/completions'

function collectHeaders(headers: Headers): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {}
  headers.forEach((value, key) => {
    out[key.toLowerCase()] = value
  })
  return out
}

export class GitHubModelsAdapter implements ProviderAdapter {
  readonly providerId = 'free-github-models'
  readonly kind = 'free_endpoint' as const
  readonly vendor = 'github' as const

  constructor(
    private readonly secrets: SecretStore,
    private readonly fetchImpl: typeof fetch = fetch
  ) {}

  private getToken(): string | null {
    try {
      const token = this.secrets.getSecret(GITHUB_MODELS_SECRET_KEY)
      return token?.trim() || null
    } catch {
      return null
    }
  }

  async checkAvailability(): Promise<ProviderAvailability> {
    const hasToken = Boolean(this.getToken())
    return {
      ready: hasToken,
      hasToken,
      cliInstalled: false,
      cliPath: null,
      statusMessage: hasToken
        ? 'GitHub PAT configured (free inference tier)'
        : 'Add a GitHub PAT with models:read permission in Settings'
    }
  }

  async streamTurn(
    req: ProviderTurnRequest,
    onEvent: (event: ProviderStreamEvent) => void
  ): Promise<ProviderTurnResult> {
    const token = this.getToken()
    if (!token) {
      throw new ProviderExecutionError('GitHub Models PAT is not configured.', {
        providerId: this.providerId,
        modelKey: req.modelKey,
        isAuthError: true,
        isUnavailable: true
      })
    }

    type OpenAiContentPart =
      | { type: 'text'; text: string }
      | { type: 'image_url'; image_url: { url: string } }

    const messages: Array<{
      role: 'system' | 'user' | 'assistant'
      content: string | OpenAiContentPart[]
    }> = []
    if (req.systemContext.trim()) {
      messages.push({ role: 'system', content: req.systemContext.trim() })
    }

    const recentFiltered = req.recentMessages.filter((m, idx, arr) => {
      if (idx === arr.length - 1 && m.role === 'user') {
        const textOnly = m.blocks
          .filter((b): b is { type: 'text'; text: string } => b.type === 'text')
          .map((b) => b.text)
          .join('\n')
          .trim()
        const hasAttachment = m.blocks.some((b) => b.type === 'attachment')
        if (textOnly === req.currentPrompt.trim()) return false
        if (!textOnly && hasAttachment && (req.attachments?.length ?? 0) > 0) return false
      }
      return true
    })

    for (const msg of recentFiltered) {
      const content = extractMessagePlainText(msg).trim()
      if (!content) continue
      if (msg.role === 'user' || msg.role === 'assistant') {
        messages.push({ role: msg.role, content })
      }
    }

    const attachments = req.attachments ?? []
    const textFileNotes = attachments
      .filter((a) => a.kind !== 'image')
      .map((a) =>
        a.textContent && a.textContent.trim()
          ? `[Attached File: ${a.name}]\n${a.textContent.slice(0, 32_000)}`
          : `[Attached File: ${a.name} (${a.mimeType}, ${a.size} bytes)]`
      )
    const combinedPrompt =
      textFileNotes.length > 0
        ? `${textFileNotes.join('\n\n')}\n\n${req.currentPrompt}`
        : req.currentPrompt

    const imageAttachments = attachments.filter((a) => a.kind === 'image')
    if (imageAttachments.length > 0) {
      const parts: OpenAiContentPart[] = [
        { type: 'text', text: combinedPrompt },
        ...imageAttachments.map((img) => ({
          type: 'image_url' as const,
          image_url: { url: `data:${img.mimeType};base64,${img.dataBase64}` }
        }))
      ]
      messages.push({ role: 'user', content: parts })
    } else {
      const lastMsg = messages[messages.length - 1]
      if (!lastMsg || lastMsg.role !== 'user' || lastMsg.content !== combinedPrompt.trim()) {
        messages.push({ role: 'user', content: combinedPrompt })
      }
    }

    const response = await this.fetchImpl(GITHUB_MODELS_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'text/event-stream'
      },
      body: JSON.stringify({
        model: req.modelId,
        messages,
        stream: true,
        stream_options: { include_usage: true }
      }),
      signal: req.signal
    })

    if (!response.ok) {
      const bodyText = await response.text().catch(() => '')
      const headers = collectHeaders(response.headers)
      const parsedQuota = parseQuotaError(
        `HTTP ${response.status} ${bodyText}`,
        headers
      )
      const isQuotaError = response.status === 429 || parsedQuota.isQuotaError
      const isAuthError = response.status === 401 || response.status === 403

      throw new ProviderExecutionError(
        `GitHub Models HTTP ${response.status}: ${bodyText || response.statusText}`,
        {
          providerId: this.providerId,
          modelKey: req.modelKey,
          httpStatus: response.status,
          headers,
          isQuotaError,
          isAuthError
        }
      )
    }

    if (!response.body) {
      throw new ProviderExecutionError('GitHub Models returned an empty response body.', {
        providerId: this.providerId,
        modelKey: req.modelKey
      })
    }

    let text = ''
    let thinking = ''
    let inputTokens = 0
    let outputTokens = 0

    await parseSseStream(response.body, (data) => {
      try {
        const parsed = JSON.parse(data) as {
          choices?: Array<{
            delta?: { content?: string | null; reasoning_content?: string | null }
          }>
          usage?: { prompt_tokens?: number; completion_tokens?: number }
        }
        const delta = parsed.choices?.[0]?.delta
        if (typeof delta?.reasoning_content === 'string' && delta.reasoning_content) {
          thinking += delta.reasoning_content
          onEvent({ type: 'thinking', text: delta.reasoning_content })
        }
        if (typeof delta?.content === 'string' && delta.content) {
          text += delta.content
          onEvent({ type: 'delta', text: delta.content })
        }
        if (parsed.usage) {
          if (typeof parsed.usage.prompt_tokens === 'number') {
            inputTokens = parsed.usage.prompt_tokens
          }
          if (typeof parsed.usage.completion_tokens === 'number') {
            outputTokens = parsed.usage.completion_tokens
          }
        }
      } catch {
        // Ignore malformed SSE chunks
      }
    })

    return {
      text,
      thinking: thinking || undefined,
      inputTokens,
      outputTokens
    }
  }
}
