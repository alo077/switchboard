import type {
  ChatAttachment,
  MessageRecord,
  ProviderKind,
  ProviderVendor,
  WebSessionState
} from '@shared/types'

export interface ProviderTurnRequest {
  threadId: string
  providerId: string
  modelId: string
  modelKey: string
  systemContext: string
  recentMessages: MessageRecord[]
  currentPrompt: string
  workspacePath?: string | null
  temporary?: boolean
  attachments?: ChatAttachment[]
  signal: AbortSignal
}

export type ProviderStreamEvent =
  | { type: 'delta'; text: string }
  | { type: 'thinking'; text: string }
  | { type: 'status'; message: string }
  | {
      type: 'model_confirmed'
      modelId: string
      displayName: string
      note?: string | null
    }

export interface ProviderTurnResult {
  text: string
  thinking?: string
  inputTokens: number
  outputTokens: number
  actualModelId?: string | null
  actualModelLabel?: string | null
  modelSwitchNote?: string | null
}

export interface ProviderAvailability {
  ready: boolean
  hasToken: boolean
  cliInstalled: boolean
  cliPath: string | null
  statusMessage: string
  webSessionState?: WebSessionState
  detectedModel?: string | null
}

export interface ProviderExecutionErrorOptions {
  providerId: string
  modelKey: string
  httpStatus?: number
  headers?: Record<string, string | undefined>
  isQuotaError?: boolean
  isAuthError?: boolean
  isUnavailable?: boolean
}

export class ProviderExecutionError extends Error {
  readonly providerId: string
  readonly modelKey: string
  readonly httpStatus?: number
  readonly headers?: Record<string, string | undefined>
  readonly isQuotaError: boolean
  readonly isAuthError: boolean
  readonly isUnavailable: boolean

  constructor(message: string, options: ProviderExecutionErrorOptions) {
    super(message)
    this.name = 'ProviderExecutionError'
    this.providerId = options.providerId
    this.modelKey = options.modelKey
    this.httpStatus = options.httpStatus
    this.headers = options.headers
    this.isQuotaError = Boolean(options.isQuotaError)
    this.isAuthError = Boolean(options.isAuthError)
    this.isUnavailable = Boolean(options.isUnavailable)
  }
}

export interface ProviderAdapter {
  readonly providerId: string
  readonly kind: ProviderKind
  readonly vendor: ProviderVendor
  checkAvailability(): Promise<ProviderAvailability>
  streamTurn(
    req: ProviderTurnRequest,
    onEvent: (event: ProviderStreamEvent) => void
  ): Promise<ProviderTurnResult>
}

export function extractMessagePlainText(msg: MessageRecord): string {
  return msg.blocks
    .map((block) => {
      if (block.type === 'text') return block.text
      if (block.type === 'tool_result') return block.output
      if (block.type === 'artifact_ref') return `[Artifact: ${block.title} v${block.version}]`
      if (block.type === 'attachment') return `[Attachment: ${block.name}]`
      return ''
    })
    .filter(Boolean)
    .join('\n')
}
