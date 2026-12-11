import type { ChatAttachment, ProviderVendor, WebSessionStatus, WebTabId } from '@shared/types'
import {
  type ProviderAdapter,
  type ProviderAvailability,
  ProviderExecutionError,
  type ProviderStreamEvent,
  type ProviderTurnRequest,
  type ProviderTurnResult
} from '../types'
import {
  buildAttachFilesScript,
  buildCheckAttachmentUploadScript,
  buildClickStopScript,
  buildCheckComposerEmptyScript,
  buildFocusAndClearComposerScript,
  buildProbeScript,
  buildReadResponseScript,
  buildStartNewChatScript,
  buildStartTemporaryChatScript,
  buildSwitchModelScript,
  buildVerifyAndSubmitScript,
  buildWebBridgePrompt,
  cleanModelLabel,
  isTemporaryChatUrl,
  type RawMenuOption,
  SITE_DOM_PROFILES,
  type SiteDomProfile,
  type WebDomProbeResult,
  type WebModelSwitchResult,
  type WebReadResponseResult,
  type WebSubmitResult
} from './siteProfiles'

export interface WebTabThreadBinding {
  threadId: string
  lastUrl: string
  modelId?: string | null
  temporary?: boolean
}

export interface WebTabBridgeDriver {
  getTabStatus(tabId: WebTabId): WebSessionStatus
  ensureTabReadyForBridge(tabId: WebTabId): Promise<void>
  releaseTabAfterBridge(tabId: WebTabId): void
  executeScript<T = unknown>(tabId: WebTabId, script: string): Promise<T>
  insertText(tabId: WebTabId, text: string): Promise<void>
  pressKey(tabId: WebTabId, key: 'Return' | 'Escape'): Promise<void>
  attachFiles?(
    tabId: WebTabId,
    attachments: ChatAttachment[]
  ): Promise<{ attached: boolean; method: string; count: number }>
  navigateToUrl(tabId: WebTabId, url: string): Promise<void>
  withTabLock<T>(tabId: WebTabId, fn: () => Promise<T>): Promise<T>
  getThreadBinding(tabId: WebTabId): WebTabThreadBinding | null
  setThreadBinding(tabId: WebTabId, binding: WebTabThreadBinding | null): void
  reportBridgeStatus(tabId: WebTabId, patch: Partial<WebSessionStatus>): void
  getDiscoveredModelAliases?(tabId: WebTabId, modelId: string): string[]
  resolveDisplayedModelLabel?(tabId: WebTabId, rawLabel: string | null): string | null
  syncRawDiscoveredOptions?(
    tabId: WebTabId,
    activeLabel: string | null,
    rawOptions: RawMenuOption[]
  ): void
}

export interface WebSessionAdapterOptions {
  pollIntervalMs?: number
  firstTokenTimeoutMs?: number
  totalTimeoutMs?: number
  stablePollsRequired?: number
  stuckGeneratingTimeoutMs?: number
}

function estimateRoughTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4))
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function isConversationSpecificUrl(rawUrl: string): boolean {
  try {
    const pathname = new URL(rawUrl).pathname
    return /^\/(?:c|chat|app)\/[^/]+/i.test(pathname)
  } catch {
    return false
  }
}

function normalizeConversationUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl)
    return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`
  } catch {
    return (rawUrl || '').trim().replace(/\/+$/, '')
  }
}

function isEchoOfSubmittedPrompt(
  candidate: string,
  currentPrompt: string,
  fullPrompt: string
): boolean {
  const norm = (s: string): string => s.replace(/\s+/g, ' ').trim()
  const cand = norm(candidate)
  if (!cand) return true
  if (/^(?:you said:|show less|show more|copy|edit|share)$/i.test(cand)) return true
  if (
    cand.startsWith('[Switchboard Shared Context]') ||
    cand.includes('[Current Request]') ||
    cand.includes('Thread Continuity Handoff') ||
    cand.includes('[Recent Conversation Before Handoff]')
  ) {
    return true
  }
  const anchor = norm(currentPrompt)
  if (
    anchor &&
    (cand === anchor ||
      (anchor.length >= 6 && cand.length <= anchor.length + 40 && cand.includes(anchor)))
  ) {
    return true
  }
  const submitted = norm(fullPrompt)
  if (
    submitted &&
    submitted.length >= 24 &&
    (cand === submitted ||
      (cand.length >= 24 && (submitted.includes(cand) || cand.includes(submitted.slice(0, 120)))))
  ) {
    return true
  }
  return false
}

export class WebSessionAdapter implements ProviderAdapter {
  readonly kind = 'web_tab' as const
  private readonly profile: SiteDomProfile
  private readonly pollIntervalMs: number
  private readonly firstTokenTimeoutMs: number
  private readonly totalTimeoutMs: number
  private readonly stablePollsRequired: number
  private readonly stuckGeneratingTimeoutMs: number

  constructor(
    readonly providerId: WebTabId,
    readonly vendor: ProviderVendor,
    private readonly driver: WebTabBridgeDriver,
    options?: WebSessionAdapterOptions
  ) {
    this.profile = SITE_DOM_PROFILES[providerId]
    this.pollIntervalMs = options?.pollIntervalMs ?? 300
    this.firstTokenTimeoutMs = options?.firstTokenTimeoutMs ?? 25_000
    this.totalTimeoutMs = options?.totalTimeoutMs ?? 180_000
    this.stablePollsRequired = options?.stablePollsRequired ?? 5
    this.stuckGeneratingTimeoutMs = options?.stuckGeneratingTimeoutMs ?? 12_000
  }

  private isExplicitAuthUrl(url: string): boolean {
    const lower = (url || '').toLowerCase()
    return (
      this.profile.loginHosts.some((host) => lower.includes(host)) ||
      lower.includes('/login') ||
      lower.includes('/auth') ||
      lower.includes('signin')
    )
  }

  async checkAvailability(): Promise<ProviderAvailability> {
    const status = this.driver.getTabStatus(this.providerId)
    return {
      ready: status.state === 'ready',
      hasToken: status.state === 'ready',
      cliInstalled: false,
      cliPath: null,
      statusMessage: status.statusMessage,
      webSessionState: status.state,
      detectedModel: status.detectedModel
    }
  }

  private throwForProbeState(probe: {
    state: WebSessionStatus['state']
    url: string
    rateLimitText: string | null
  }, modelKey: string): void {
    if (probe.state === 'challenge_required') {
      this.driver.reportBridgeStatus(this.providerId, {
        state: 'challenge_required',
        url: probe.url,
        statusMessage: `Verification check required on ${this.profile.displayName}. Open Web Tabs to complete.`
      })
      throw new ProviderExecutionError(
        `${this.profile.displayName} requires a human verification check. Open the ${this.profile.displayName} Web Tab to complete it.`,
        {
          providerId: this.providerId,
          modelKey,
          isUnavailable: true
        }
      )
    }

    if (probe.state === 'login_required') {
      this.driver.reportBridgeStatus(this.providerId, {
        state: 'login_required',
        url: probe.url,
        statusMessage: `Sign in required on ${this.profile.displayName}`
      })
      throw new ProviderExecutionError(
        `${this.profile.displayName} is not signed in. Open the ${this.profile.displayName} Web Tab to sign in.`,
        {
          providerId: this.providerId,
          modelKey,
          httpStatus: 401,
          isAuthError: true
        }
      )
    }

    if (probe.state === 'rate_limited') {
      const reason = probe.rateLimitText || `${this.profile.displayName} rate limit reached`
      this.driver.reportBridgeStatus(this.providerId, {
        state: 'rate_limited',
        url: probe.url,
        statusMessage: reason
      })
      throw new ProviderExecutionError(reason, {
        providerId: this.providerId,
        modelKey,
        httpStatus: 429,
        isQuotaError: true
      })
    }
  }

  async streamTurn(
    req: ProviderTurnRequest,
    onEvent: (event: ProviderStreamEvent) => void
  ): Promise<ProviderTurnResult> {
    return this.driver.withTabLock(this.providerId, async () => {
      await this.driver.ensureTabReadyForBridge(this.providerId)
      try {
        if (req.signal.aborted) {
          throw new Error('Aborted')
        }

        onEvent({ type: 'status', message: `Checking ${this.profile.displayName} session...` })
        let probe = await this.driver.executeScript<WebDomProbeResult>(
          this.providerId,
          buildProbeScript(this.profile)
        )
        this.throwForProbeState(probe, req.modelKey)

        if (probe.state !== 'ready') {
          throw new ProviderExecutionError(
            `${this.profile.displayName} chat composer is not ready (${probe.state}). Open Web Tabs to inspect.`,
            {
              providerId: this.providerId,
              modelKey: req.modelKey,
              isUnavailable: true
            }
          )
        }

        const binding = this.driver.getThreadBinding(this.providerId)
        const lastAssistant = [...req.recentMessages]
          .reverse()
          .find((m) => m.role === 'assistant' && m.providerId)

        const sameProvider = !lastAssistant || lastAssistant.providerId === this.providerId
        const sameModel =
          !binding?.modelId ||
          binding.modelId === req.modelId ||
          (lastAssistant?.modelId ? lastAssistant.modelId === req.modelId : false)
        const onBoundConversation =
          probe.responseCount > 0 ||
          (Boolean(binding?.lastUrl) &&
            isConversationSpecificUrl(binding!.lastUrl) &&
            normalizeConversationUrl(probe.url) === normalizeConversationUrl(binding!.lastUrl))

        const isSameConversation = Boolean(
          binding &&
            binding.threadId === req.threadId &&
            Boolean(binding.temporary) === Boolean(req.temporary) &&
            sameProvider &&
            sameModel &&
            onBoundConversation
        )

        const resetStepMs = Math.min(250, Math.max(10, this.pollIntervalMs * 2))

        if (req.temporary && !isSameConversation) {
          onEvent({
            type: 'status',
            message: `Starting temporary chat on ${this.profile.displayName}...`
          })
          if (this.providerId === 'web-chatgpt' && this.profile.temporaryChatUrl) {
            if (probe.responseCount > 0 || !isTemporaryChatUrl(probe.url)) {
              await this.driver.navigateToUrl(this.providerId, this.profile.temporaryChatUrl)
              for (let attempt = 0; attempt < 12; attempt++) {
                await sleep(resetStepMs)
                probe = await this.driver.executeScript<WebDomProbeResult>(
                  this.providerId,
                  buildProbeScript(this.profile)
                )
                this.throwForProbeState(probe, req.modelKey)
                if (probe.state === 'ready' && probe.responseCount === 0) {
                  break
                }
              }
            }
          } else {
            if (probe.responseCount > 0 || isConversationSpecificUrl(probe.url)) {
              const started = await this.driver.executeScript<{
                clicked: boolean
                fallbackUrl: string
              }>(this.providerId, buildStartNewChatScript(this.profile))
              if (!started.clicked) {
                await this.driver.navigateToUrl(this.providerId, started.fallbackUrl)
              }
              for (let attempt = 0; attempt < 10; attempt++) {
                await sleep(resetStepMs)
                probe = await this.driver.executeScript<WebDomProbeResult>(
                  this.providerId,
                  buildProbeScript(this.profile)
                )
                this.throwForProbeState(probe, req.modelKey)
                if (
                  probe.state === 'ready' &&
                  probe.responseCount === 0 &&
                  !isConversationSpecificUrl(probe.url)
                ) {
                  break
                }
              }
            }

            const tempRes = await this.driver.executeScript<{
              activated: boolean
              clicked: boolean
              fallbackUrl: string
            }>(this.providerId, buildStartTemporaryChatScript(this.profile))
            if (!tempRes.activated && !tempRes.clicked && tempRes.fallbackUrl && tempRes.fallbackUrl !== this.profile.newChatUrl) {
              await this.driver.navigateToUrl(this.providerId, tempRes.fallbackUrl)
            }
            if (tempRes.clicked || (!tempRes.activated && tempRes.fallbackUrl !== this.profile.newChatUrl)) {
              for (let attempt = 0; attempt < 8; attempt++) {
                await sleep(resetStepMs)
                probe = await this.driver.executeScript<WebDomProbeResult>(
                  this.providerId,
                  buildProbeScript(this.profile)
                )
                this.throwForProbeState(probe, req.modelKey)
                if (probe.state === 'ready') {
                  break
                }
              }
            }
          }
        } else if (
          !req.temporary &&
          (binding?.temporary || isTemporaryChatUrl(probe.url))
        ) {
          await this.driver.navigateToUrl(this.providerId, this.profile.newChatUrl)
          for (let attempt = 0; attempt < 12; attempt++) {
            await sleep(resetStepMs)
            probe = await this.driver.executeScript<WebDomProbeResult>(
              this.providerId,
              buildProbeScript(this.profile)
            )
            this.throwForProbeState(probe, req.modelKey)
            if (
              probe.state === 'ready' &&
              probe.responseCount === 0 &&
              !isTemporaryChatUrl(probe.url)
            ) {
              break
            }
          }
        } else if (!isSameConversation && (probe.responseCount > 0 || isConversationSpecificUrl(probe.url))) {
          const started = await this.driver.executeScript<{
            clicked: boolean
            fallbackUrl: string
          }>(this.providerId, buildStartNewChatScript(this.profile))
          if (!started.clicked) {
            await this.driver.navigateToUrl(this.providerId, started.fallbackUrl)
          }
          let navigatedFallback = !started.clicked
          for (let attempt = 0; attempt < 12; attempt++) {
            await sleep(resetStepMs)
            probe = await this.driver.executeScript<WebDomProbeResult>(
              this.providerId,
              buildProbeScript(this.profile)
            )
            this.throwForProbeState(probe, req.modelKey)
            if (
              probe.state === 'ready' &&
              probe.responseCount === 0 &&
              !isConversationSpecificUrl(probe.url)
            ) {
              break
            }
            if (attempt === 4 && !navigatedFallback) {
              navigatedFallback = true
              await this.driver.navigateToUrl(this.providerId, started.fallbackUrl)
            }
          }
          if (probe.state !== 'ready') {
            throw new ProviderExecutionError(
              `${this.profile.displayName} failed to reset composer for new thread.`,
              {
                providerId: this.providerId,
                modelKey: req.modelKey,
                isUnavailable: true
              }
            )
          }
        }

        // Switch model within platform if picker is present
        onEvent({ type: 'status', message: `Selecting model on ${this.profile.displayName}...` })
        const extraAliases =
          this.driver.getDiscoveredModelAliases?.(this.providerId, req.modelId) ?? []
        const switchRes = await this.driver.executeScript<WebModelSwitchResult>(
          this.providerId,
          buildSwitchModelScript(this.profile, req.modelId, extraAliases)
        )
        if (switchRes.rawOptions && switchRes.rawOptions.length > 0) {
          this.driver.syncRawDiscoveredOptions?.(
            this.providerId,
            switchRes.activeLabel,
            switchRes.rawOptions
          )
        }
        if (switchRes.status === 'locked_plan') {
          throw new ProviderExecutionError(
            switchRes.reason || `${req.modelId} requires a higher plan on ${this.profile.displayName}`,
            {
              providerId: this.providerId,
              modelKey: req.modelKey,
              isUnavailable: true
            }
          )
        }

        const resolveLabel = (raw: string | null | undefined): string | null => {
          if (!raw) return null
          const resolved = this.driver.resolveDisplayedModelLabel?.(this.providerId, raw)
          return resolved || cleanModelLabel(raw) || null
        }

        const confirmedLabel = resolveLabel(switchRes.activeLabel || probe.detectedModel)
        const buildMismatchNote = (actual: string | null): string | null => {
          if (!actual) return null
          const normActual = actual.toLowerCase()
          const normReq = req.modelId.toLowerCase()
          const normReqClean = cleanModelLabel(req.modelId).toLowerCase()
          if (normActual === normReq || normActual === normReqClean || normActual.includes(normReqClean)) {
            return null
          }
          if (switchRes.status === 'switched' || switchRes.status === 'already_selected') {
            return null
          }
          return `Live site used ${actual} (requested ${req.modelId} was not selectable in picker)`
        }

        let lastEmittedConfirmed: string | null = null
        if (confirmedLabel) {
          lastEmittedConfirmed = confirmedLabel
          const note = buildMismatchNote(confirmedLabel)
          this.driver.reportBridgeStatus(this.providerId, {
            detectedModel: confirmedLabel,
            availableModels: switchRes.availableOptions ?? probe.availableModels
          })
          onEvent({
            type: 'model_confirmed',
            modelId: confirmedLabel,
            displayName: `${confirmedLabel} (${this.profile.displayName})`,
            note
          })
        }

        let fullPrompt = buildWebBridgePrompt(req, { isSameConversation })
        const initialResponseCount = probe.responseCount
        const initialLastText = probe.latestText
        const lastAssistantPlainText = lastAssistant
          ? lastAssistant.blocks
              .filter((b): b is { type: 'text'; text: string } => b.type === 'text')
              .map((b) => b.text)
              .join('\n')
              .trim()
          : ''
        const previousReplyText = (
          initialLastText || (isSameConversation ? lastAssistantPlainText : '')
        ).trim()

        const focused = await this.driver.executeScript<{ ok: boolean; isTextarea: boolean }>(
          this.providerId,
          buildFocusAndClearComposerScript(this.profile)
        )
        if (!focused.ok) {
          throw new ProviderExecutionError(
            `Could not focus ${this.profile.displayName} prompt box.`,
            {
              providerId: this.providerId,
              modelKey: req.modelKey,
              isUnavailable: true
            }
          )
        }

        let attachedFiles = false
        if (req.attachments && req.attachments.length > 0) {
          onEvent({
            type: 'status',
            message: `Attaching ${req.attachments.length} file${req.attachments.length === 1 ? '' : 's'} to ${this.profile.displayName}...`
          })
          let attachRes: { attached: boolean; method: string; count: number } = {
            attached: false,
            method: 'none',
            count: 0
          }
          if (this.driver.attachFiles) {
            attachRes = await this.driver
              .attachFiles(this.providerId, req.attachments)
              .catch(() => ({ attached: false, method: 'none', count: 0 }))
          }
          if (!attachRes.attached) {
            attachRes = await this.driver
              .executeScript<{ attached: boolean; method: string; count: number }>(
                this.providerId,
                buildAttachFilesScript(this.profile, req.attachments)
              )
              .catch(() => ({ attached: false, method: 'none', count: 0 }))
          }

          attachedFiles = attachRes.attached
          if (!attachedFiles) {
            const textFallbacks = req.attachments
              .filter((a) => a.textContent && a.textContent.trim())
              .map((a) => `[Attached File: ${a.name}]\n${a.textContent!.slice(0, 12_000)}`)
            if (textFallbacks.length > 0) {
              fullPrompt = `${textFallbacks.join('\n\n')}\n\n${fullPrompt}`
            }
          }
        }

        await this.driver.insertText(this.providerId, fullPrompt)

        if (attachedFiles) {
          onEvent({
            type: 'status',
            message: `Waiting for ${this.profile.displayName} upload to finish...`
          })
          const stepMs = Math.min(400, Math.max(5, this.pollIntervalMs))
          const maxChecks = this.pollIntervalMs >= 100 ? 20 : 4
          for (let i = 0; i < maxChecks; i += 1) {
            await sleep(stepMs)
            const up = await this.driver
              .executeScript<{
                hasAttachmentUi?: boolean
                isUploading?: boolean
                sendDisabled?: boolean
              }>(this.providerId, buildCheckAttachmentUploadScript(this.profile))
              .catch(
                (): {
                  hasAttachmentUi?: boolean
                  isUploading?: boolean
                  sendDisabled?: boolean
                } => ({})
              )
            if (
              up.hasAttachmentUi === undefined &&
              up.isUploading === undefined &&
              up.sendDisabled === undefined
            ) {
              break
            }
            if ((up.hasAttachmentUi || i >= 3) && !up.isUploading && !up.sendDisabled) {
              break
            }
          }
        }
        onEvent({ type: 'status', message: `Submitting prompt to ${this.profile.displayName}...` })

        const submitRes = await this.driver.executeScript<WebSubmitResult>(
          this.providerId,
          buildVerifyAndSubmitScript(this.profile, fullPrompt)
        )
        if (!submitRes.composerFound || !submitRes.hasText) {
          throw new ProviderExecutionError(
            submitRes.reason || `Failed to insert prompt into ${this.profile.displayName}.`,
            {
              providerId: this.providerId,
              modelKey: req.modelKey,
              isUnavailable: true
            }
          )
        }
        if (!submitRes.submitted && submitRes.needsEnterKey) {
          await this.driver.pressKey(this.providerId, 'Return')
        } else if (submitRes.submitted && submitRes.composerCleared === false) {
          await sleep(Math.min(600, Math.max(10, this.pollIntervalMs * 3)))
          const stillThere = await this.driver
            .executeScript<{ found: boolean; empty: boolean }>(
              this.providerId,
              buildCheckComposerEmptyScript(this.profile)
            )
            .catch(() => ({ found: true, empty: true }))
          if (stillThere.found && !stillThere.empty) {
            await this.driver.pressKey(this.providerId, 'Return')
          }
        }
        onEvent({ type: 'status', message: `Prompt sent to ${this.profile.displayName}. Waiting for reply...` })

        const startedAt = Date.now()
        let lastStatusAt = 0
        let firstResponseSeenAt: number | null = null
        let generationStarted = false
        let emittedText = ''
        let lastNonEmptyMarkdown = ''
        let lastTextChangedAt = startedAt
        let stablePolls = 0
        let consecutiveLoginPolls = 0
        let lastUrl = probe.url
        let latestReadModel: string | null = confirmedLabel
        let minResponseCountSeen = initialResponseCount
        let lastReadCount = initialResponseCount
        let lastIsGenerating = false

        while (true) {
          if (req.signal.aborted) {
            await this.driver
              .executeScript<boolean>(this.providerId, buildClickStopScript(this.profile))
              .catch(() => {})
            throw new Error('Aborted')
          }

          await sleep(this.pollIntervalMs)

          const read = await this.driver.executeScript<WebReadResponseResult>(
            this.providerId,
            buildReadResponseScript(
              this.profile,
              req.currentPrompt.trim(),
              fullPrompt.trim(),
              previousReplyText
            )
          )
          lastUrl = read.url
          lastReadCount = read.responseCount
          lastIsGenerating = read.isGenerating

          if (read.state === 'challenge_required') {
            this.throwForProbeState(read, req.modelKey)
          } else if (read.state === 'login_required') {
            if (this.isExplicitAuthUrl(read.url)) {
              this.throwForProbeState(read, req.modelKey)
            }
            consecutiveLoginPolls += 1
            if (consecutiveLoginPolls >= 2 && read.responseCount === 0 && !read.isGenerating) {
              this.throwForProbeState(read, req.modelKey)
            }
            continue
          } else {
            consecutiveLoginPolls = 0
          }

          if (
            read.state === 'rate_limited' &&
            !read.isGenerating &&
            !read.latestMarkdown.trim() &&
            !lastNonEmptyMarkdown.trim()
          ) {
            this.throwForProbeState(read, req.modelKey)
          }

          const observed = resolveLabel(read.responseModel || read.detectedModel)
          if (observed) {
            latestReadModel = observed
          }

          minResponseCountSeen = Math.min(minResponseCountSeen, read.responseCount)
          if (read.isGenerating) {
            generationStarted = true
          }

          const rawCurrent = read.latestMarkdown
          const currentCandidate =
            rawCurrent && !isEchoOfSubmittedPrompt(rawCurrent, req.currentPrompt, fullPrompt)
              ? rawCurrent
              : ''
          const anchorTriggered =
            Boolean(read.anchorMatched) &&
            Boolean(currentCandidate.trim()) &&
            (!previousReplyText || currentCandidate.trim() !== previousReplyText)

          const hasNewMessageSlot =
            read.responseCount > initialResponseCount ||
            read.responseCount > minResponseCountSeen ||
            anchorTriggered
          const hasChangedLatest =
            read.responseCount > 0 &&
            Boolean(currentCandidate.trim()) &&
            currentCandidate !== initialLastText

          if (hasNewMessageSlot || hasChangedLatest) {
            const current = currentCandidate
            if (current) {
              if (firstResponseSeenAt === null) {
                firstResponseSeenAt = Date.now()
              }
              if (current !== lastNonEmptyMarkdown) {
                lastTextChangedAt = Date.now()
              }
              if (emittedText === '') {
                emittedText = current
                onEvent({ type: 'delta', text: current })
              } else if (current.startsWith(emittedText) && current.length > emittedText.length) {
                const delta = current.slice(emittedText.length)
                emittedText = current
                onEvent({ type: 'delta', text: delta })
              }

              if (current === lastNonEmptyMarkdown && !read.isGenerating) {
                stablePolls += 1
              } else {
                stablePolls = read.isGenerating ? 0 : 1
              }
              lastNonEmptyMarkdown = current

              if (stablePolls >= this.stablePollsRequired) {
                break
              }
            }
          }

          if (
            lastNonEmptyMarkdown.trim() &&
            Date.now() - lastTextChangedAt >= this.stuckGeneratingTimeoutMs
          ) {
            break
          }

          const elapsed = Date.now() - startedAt
          if (firstResponseSeenAt === null && elapsed - lastStatusAt >= 2000) {
            lastStatusAt = elapsed
            const diag = read.diagnostics
              ? `, articles=${read.diagnostics.articlesCount}, markdown=${read.diagnostics.markdownCount}`
              : ''
            onEvent({
              type: 'status',
              message: `Waiting for ${this.profile.displayName} reply (${Math.round(elapsed / 1000)}s, turns=${read.responseCount}, generating=${read.isGenerating}${diag})...`
            })
          }
          const firstTokenLimit = generationStarted
            ? Math.max(this.firstTokenTimeoutMs, 60_000)
            : this.firstTokenTimeoutMs
          if (firstResponseSeenAt === null && elapsed > firstTokenLimit) {
            const diag = read.diagnostics
              ? `, articles=${read.diagnostics.articlesCount}, markdown=${read.diagnostics.markdownCount}, composer=${read.diagnostics.hasComposer}`
              : ''
            console.warn(
              `[WebBridge:${this.providerId}] no reply text after ${elapsed}ms (responses=${initialResponseCount}->${lastReadCount}, generating=${lastIsGenerating}${diag})`
            )
            throw new ProviderExecutionError(
              `${this.profile.displayName} timed out waiting for response to begin (responses=${initialResponseCount}->${lastReadCount}, generating=${lastIsGenerating}${diag}).`,
              {
                providerId: this.providerId,
                modelKey: req.modelKey,
                isUnavailable: true
              }
            )
          }
          if (elapsed > this.totalTimeoutMs) {
            if (lastNonEmptyMarkdown.trim()) {
              break
            }
            throw new ProviderExecutionError(
              `${this.profile.displayName} timed out waiting for completion (responses=${initialResponseCount}->${lastReadCount}, generating=${lastIsGenerating}).`,
              {
                providerId: this.providerId,
                modelKey: req.modelKey,
                isUnavailable: true
              }
            )
          }
        }

        const finalText = lastNonEmptyMarkdown.trim()
        if (!finalText) {
          throw new ProviderExecutionError(
            `${this.profile.displayName} returned an empty response (responses=${initialResponseCount}->${lastReadCount}, generating=${lastIsGenerating}).`,
            {
              providerId: this.providerId,
              modelKey: req.modelKey,
              isUnavailable: true
            }
          )
        }

        const finalActualModel = latestReadModel || confirmedLabel || null
        const modelSwitchNote = buildMismatchNote(finalActualModel)
        if (finalActualModel && finalActualModel !== lastEmittedConfirmed) {
          onEvent({
            type: 'model_confirmed',
            modelId: finalActualModel,
            displayName: `${finalActualModel} (${this.profile.displayName})`,
            note: modelSwitchNote
          })
        }

        this.driver.setThreadBinding(this.providerId, {
          threadId: req.threadId,
          lastUrl,
          modelId: req.modelId,
          temporary: Boolean(req.temporary)
        })
        this.driver.reportBridgeStatus(this.providerId, {
          state: 'ready',
          url: lastUrl,
          detectedModel: finalActualModel ?? switchRes.activeLabel ?? null,
          statusMessage: `Connected (${finalActualModel ?? switchRes.activeLabel ?? this.profile.displayName})`
        })

        return {
          text: finalText,
          inputTokens: estimateRoughTokens(fullPrompt),
          outputTokens: estimateRoughTokens(finalText),
          actualModelId: finalActualModel,
          actualModelLabel: finalActualModel,
          modelSwitchNote
        }
      } finally {
        this.driver.releaseTabAfterBridge(this.providerId)
      }
    })
  }
}
