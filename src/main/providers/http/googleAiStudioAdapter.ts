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

export const GOOGLE_AI_STUDIO_SECRET_KEY = 'provider:free-google-aistudio:token'

function collectHeaders(headers: Headers): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {}
  headers.forEach((value, key) => {
    out[key.toLowerCase()] = value
  })
  return out
}

type GeminiPart =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } }

interface GeminiContentItem {
  role: 'user' | 'model'
  parts: GeminiPart[]
}

export class GoogleAiStudioAdapter implements ProviderAdapter {
  readonly providerId = 'free-google-aistudio'
  readonly kind = 'free_endpoint' as const
  readonly vendor = 'google' as const

  constructor(
    private readonly secrets: SecretStore,
    private readonly fetchImpl: typeof fetch = fetch
  ) {}

  private getToken(): string | null {
    try {
      const token = this.secrets.getSecret(GOOGLE_AI_STUDIO_SECRET_KEY)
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
        ? 'Google AI Studio API key configured (free tier)'
        : 'Add a free Google AI Studio key in Settings'
    }
  }

  async streamTurn(
    req: ProviderTurnRequest,
    onEvent: (event: ProviderStreamEvent) => void
  ): Promise<ProviderTurnResult> {
    const token = this.getToken()
    if (!token) {
      throw new ProviderExecutionError('Google AI Studio API key is not configured.', {
        providerId: this.providerId,
        modelKey: req.modelKey,
        isAuthError: true,
        isUnavailable: true
      })
    }

    const contents: GeminiContentItem[] = []
    const pushRoleText = (role: 'user' | 'model', text: string): void => {
      const last = contents[contents.length - 1]
      if (last && last.role === role) {
        last.parts.push({ text })
      } else {
        contents.push({ role, parts: [{ text }] })
      }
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
      const text = extractMessagePlainText(msg).trim()
      if (!text) continue
      if (msg.role === 'user') {
        pushRoleText('user', text)
      } else if (msg.role === 'assistant') {
        pushRoleText('model', text)
      }
    }

    const lastContent = contents[contents.length - 1]
    const lastPart = lastContent?.parts[lastContent.parts.length - 1]
    const lastText = lastPart && 'text' in lastPart ? lastPart.text : undefined
    if (!lastContent || lastContent.role !== 'user' || lastText !== req.currentPrompt) {
      pushRoleText('user', req.currentPrompt)
    }

    if (req.attachments && req.attachments.length > 0) {
      const targetTurn = contents[contents.length - 1]
      if (targetTurn && targetTurn.role === 'user') {
        for (const att of req.attachments) {
          if (att.kind === 'image') {
            targetTurn.parts.push({
              inlineData: {
                mimeType: att.mimeType,
                data: att.dataBase64
              }
            })
          } else if (att.textContent && att.textContent.trim()) {
            targetTurn.parts.push({
              text: `[Attached File: ${att.name}]\n${att.textContent.slice(0, 32_000)}`
            })
          } else {
            targetTurn.parts.push({
              text: `[Attached Binary File: ${att.name} (${att.mimeType}, ${att.size} bytes)]`
            })
          }
        }
      }
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(req.modelId)}:streamGenerateContent?alt=sse`

    const bodyPayload: Record<string, unknown> = {
      contents
    }
    if (req.systemContext.trim()) {
      bodyPayload.systemInstruction = {
        parts: [{ text: req.systemContext.trim() }]
      }
    }

    const response = await this.fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'x-goog-api-key': token,
        'Content-Type': 'application/json',
        Accept: 'text/event-stream'
      },
      body: JSON.stringify(bodyPayload),
      signal: req.signal
    })

    if (!response.ok) {
      const bodyText = await response.text().catch(() => '')
      const headers = collectHeaders(response.headers)
      const parsedQuota = parseQuotaError(
        `HTTP ${response.status} ${bodyText}`,
        headers
      )
      const isQuotaError =
        response.status === 429 ||
        bodyText.includes('RESOURCE_EXHAUSTED') ||
        parsedQuota.isQuotaError
      const isAuthError = response.status === 401 || response.status === 403

      throw new ProviderExecutionError(
        `Google AI Studio HTTP ${response.status}: ${bodyText || response.statusText}`,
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
      throw new ProviderExecutionError('Google AI Studio returned an empty response body.', {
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
          candidates?: Array<{
            content?: {
              parts?: Array<{ text?: string; thought?: boolean }>
            }
          }>
          usageMetadata?: {
            promptTokenCount?: number
            candidatesTokenCount?: number
          }
        }
        const parts = parsed.candidates?.[0]?.content?.parts ?? []
        for (const part of parts) {
          if (typeof part.text !== 'string' || !part.text) continue
          if (part.thought) {
            thinking += part.text
            onEvent({ type: 'thinking', text: part.text })
          } else {
            text += part.text
            onEvent({ type: 'delta', text: part.text })
          }
        }
        if (parsed.usageMetadata) {
          if (typeof parsed.usageMetadata.promptTokenCount === 'number') {
            inputTokens = parsed.usageMetadata.promptTokenCount
          }
          if (typeof parsed.usageMetadata.candidatesTokenCount === 'number') {
            outputTokens = parsed.usageMetadata.candidatesTokenCount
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
