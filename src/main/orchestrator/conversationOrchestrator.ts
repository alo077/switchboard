import { randomUUID } from 'node:crypto'
import type {
  ChatAttachment,
  ChatStreamEvent,
  CodeExecutionEngine,
  CodePermissionMode,
  McpApprovalDecision,
  MessageBlock,
  MessageRecord,
  SendMessageAck,
  SendMessageInput
} from '@shared/types'
import { extractAndPersistArtifacts } from '../artifacts/artifactExtractor'
import type { CodeAgentService } from '../code-agent/workspaceService'
import type { SwitchboardDatabase } from '../db/database'
import type { McpHost } from '../mcp/mcpHost'
import { buildMcpToolsSystemPrompt, parseToolCalls } from '../mcp/toolProtocol'
import type { SharedMemoryEngine } from '../memory/memoryEngine'
import type { ProviderRegistry } from '../providers/registry'
import { ProviderExecutionError } from '../providers/types'
import { parseQuotaError, type QuotaLedger } from '../quota/quotaLedger'
import type { ModelRouter } from '../router/modelRouter'

export class ConversationOrchestrator {
  private readonly activeRequests = new Map<string, AbortController>()
  private readonly completionPromises = new Map<string, Promise<void>>()
  private readonly localPendingApprovals = new Map<
    string,
    (decision: McpApprovalDecision) => void
  >()

  constructor(
    private readonly db: SwitchboardDatabase,
    private readonly registry: ProviderRegistry,
    private readonly router: ModelRouter,
    private readonly quotaLedger: QuotaLedger,
    private readonly memoryEngine: SharedMemoryEngine,
    private readonly mcpHost?: McpHost,
    private readonly codeAgent?: CodeAgentService
  ) {}

  resolveLocalApproval(approvalId: string, decision: McpApprovalDecision): boolean {
    const resolver = this.localPendingApprovals.get(approvalId)
    if (!resolver) return false
    this.localPendingApprovals.delete(approvalId)
    resolver(decision)
    return true
  }

  private requestToolApproval(
    approvalId: string,
    signal: AbortSignal
  ): Promise<McpApprovalDecision> {
    if (this.mcpHost) {
      return this.mcpHost.requestApproval(approvalId, signal)
    }
    if (signal.aborted) {
      return Promise.resolve('deny')
    }
    return new Promise<McpApprovalDecision>((resolve) => {
      const onAbort = (): void => {
        this.localPendingApprovals.delete(approvalId)
        resolve('deny')
      }
      signal.addEventListener('abort', onAbort, { once: true })
      this.localPendingApprovals.set(approvalId, (decision) => {
        signal.removeEventListener('abort', onAbort)
        resolve(decision)
      })
    })
  }

  async sendMessage(
    input: SendMessageInput,
    emit: (event: ChatStreamEvent) => void
  ): Promise<SendMessageAck> {
    const rawPrompt = (input.prompt ?? '').trim()
    const attachments = input.attachments ?? []
    if (!rawPrompt && attachments.length === 0) {
      throw new Error('Prompt cannot be empty')
    }
    const prompt = rawPrompt || 'Please analyze the attached file(s).'

    const userBlocks: MessageBlock[] = []
    if (rawPrompt) {
      userBlocks.push({ type: 'text', text: rawPrompt })
    }
    for (const att of attachments) {
      const previewDataUrl =
        att.dataBase64.length <= 14_000_000
          ? `data:${att.mimeType};base64,${att.dataBase64}`
          : null
      userBlocks.push({
        type: 'attachment',
        id: att.id,
        name: att.name,
        mimeType: att.mimeType,
        size: att.size,
        kind: att.kind,
        previewDataUrl
      })
    }

    const titleSeed =
      rawPrompt ||
      (attachments.length > 0
        ? `Attached: ${attachments.map((a) => a.name).join(', ')}`
        : 'New Conversation')

    const isTemporary = Boolean(input.temporary)
    let priorMessages: MessageRecord[]
    let userMessage: MessageRecord
    let threadMode: 'chat' | 'code' = 'chat'
    let profile = input.profile ?? 'smart_stretcher'
    let pinnedModelKey = input.pinnedModelKey ?? null
    let workspacePath = input.workspacePath ?? null

    if (isTemporary) {
      const now = Date.now()
      priorMessages = (input.ephemeralHistory ?? []).map((item, idx) => ({
        id: `temp-hist-${now}-${idx}`,
        threadId: input.threadId,
        role: item.role,
        blocks: [{ type: 'text', text: item.text }],
        providerId: item.providerId ?? null,
        modelId: item.modelId ?? null,
        routingReason: null,
        inputTokens: 0,
        outputTokens: 0,
        createdAt: now - (input.ephemeralHistory?.length ?? 0) + idx
      }))
      userMessage = {
        id: randomUUID(),
        threadId: input.threadId,
        role: 'user',
        blocks: userBlocks,
        providerId: null,
        modelId: null,
        routingReason: null,
        inputTokens: this.memoryEngine.estimateTokens(prompt),
        outputTokens: 0,
        createdAt: now
      }
    } else {
      const thread = this.db.getThread(input.threadId)
      if (!thread) {
        throw new Error(`Thread not found: ${input.threadId}`)
      }

      priorMessages = this.db.listMessages(input.threadId, 200)
      userMessage = this.db.appendMessage({
        threadId: input.threadId,
        role: 'user',
        blocks: userBlocks,
        inputTokens: this.memoryEngine.estimateTokens(prompt)
      })

      if (
        priorMessages.length === 0 &&
        (thread.title === 'New Conversation' || thread.title === 'Untitled Workspace')
      ) {
        const compactTitle = titleSeed.replace(/\s+/g, ' ').slice(0, 52)
        if (compactTitle) {
          this.db.renameThread(thread.id, compactTitle)
        }
      }

      threadMode = thread.mode
      profile = input.profile ?? thread.routingProfile
      pinnedModelKey = input.pinnedModelKey ?? thread.pinnedModelKey
      workspacePath = input.workspacePath ?? thread.workspacePath ?? null
    }

    const requestId = randomUUID()
    const controller = new AbortController()
    this.activeRequests.set(requestId, controller)

    const runPromise = this.executeTurn({
      requestId,
      threadId: input.threadId,
      threadMode,
      prompt,
      profile,
      pinnedModelKey,
      workspacePath,
      temporary: isTemporary,
      attachments,
      codePermissionMode: input.codePermissionMode ?? 'ask',
      codeExecutionEngine: input.codeExecutionEngine ?? 'universal',
      nativeCliProviderId: input.nativeCliProviderId ?? null,
      priorMessageCount: priorMessages.length,
      priorMessages,
      signal: controller.signal,
      emit
    }).finally(() => {
      this.activeRequests.delete(requestId)
      this.completionPromises.delete(requestId)
    })

    this.completionPromises.set(requestId, runPromise)

    return {
      requestId,
      userMessage
    }
  }

  async waitForRequest(requestId: string): Promise<void> {
    const pending = this.completionPromises.get(requestId)
    if (pending) {
      await pending
    }
  }

  abort(requestId: string): boolean {
    const controller = this.activeRequests.get(requestId)
    if (!controller) return false
    controller.abort()
    return true
  }

  private async executeWorkspaceTool(params: {
    qualifiedName: string
    args: Record<string, unknown>
    threadId: string
    workspacePath: string
    authoredByModel: string
    requestId: string
    signal: AbortSignal
    emit: (event: ChatStreamEvent) => void
  }): Promise<{ output: string; isError: boolean }> {
    if (!this.codeAgent) {
      return { output: 'CodeAgentService is unavailable.', isError: true }
    }
    const {
      qualifiedName,
      args,
      threadId,
      workspacePath,
      authoredByModel,
      requestId,
      signal,
      emit
    } = params

    try {
      if (qualifiedName === 'workspace__list_files') {
        const files = this.codeAgent.listFlatFiles(workspacePath, 200)
        return {
          output: files.length > 0 ? files.join('\n') : '(empty workspace)',
          isError: false
        }
      }
      if (qualifiedName === 'workspace__read_file') {
        const res = this.codeAgent.readFile(
          workspacePath,
          String(args.path ?? ''),
          typeof args.startLine === 'number' ? args.startLine : undefined,
          typeof args.endLine === 'number' ? args.endLine : undefined
        )
        return {
          output: `File: ${res.relativePath}${res.truncated ? ' (truncated)' : ''}\n${res.content}`,
          isError: false
        }
      }
      if (qualifiedName === 'workspace__search_files') {
        const hits = this.codeAgent.searchFiles(
          workspacePath,
          String(args.query ?? ''),
          typeof args.extension === 'string' ? args.extension : undefined
        )
        return {
          output:
            hits.length > 0
              ? hits.map((h) => `${h.relativePath}:${h.line}: ${h.text}`).join('\n')
              : 'No matches found.',
          isError: false
        }
      }
      if (qualifiedName === 'workspace__write_file') {
        const change = this.codeAgent.writeFileWithSnapshot({
          threadId,
          workspaceRoot: workspacePath,
          relPath: String(args.path ?? ''),
          content: String(args.content ?? ''),
          authoredByModel
        })
        emit({ type: 'code_file_changed', requestId, threadId, change })
        return {
          output: `Wrote ${change.relativePath} (+${change.addedCount} / -${change.removedCount})`,
          isError: false
        }
      }
      if (qualifiedName === 'workspace__edit_file') {
        const change = this.codeAgent.editFileWithSnapshot({
          threadId,
          workspaceRoot: workspacePath,
          relPath: String(args.path ?? ''),
          target: String(args.target ?? ''),
          replacement: String(args.replacement ?? ''),
          authoredByModel
        })
        emit({ type: 'code_file_changed', requestId, threadId, change })
        return {
          output: `Edited ${change.relativePath} (+${change.addedCount} / -${change.removedCount})`,
          isError: false
        }
      }
      if (qualifiedName === 'workspace__run_command') {
        const result = await this.codeAgent.runCommand(
          threadId,
          workspacePath,
          String(args.command ?? ''),
          signal
        )
        emit({ type: 'code_command_output', requestId, threadId, result })
        const output = [
          `exitCode=${result.exitCode ?? 'null'} (${result.durationMs}ms)`,
          result.stdout ? `STDOUT:\n${result.stdout}` : '',
          result.stderr ? `STDERR:\n${result.stderr}` : ''
        ]
          .filter(Boolean)
          .join('\n')
        return {
          output,
          isError: result.exitCode !== 0
        }
      }
      return { output: `Unknown workspace tool: ${qualifiedName}`, isError: true }
    } catch (err) {
      return {
        output: err instanceof Error ? err.message : String(err),
        isError: true
      }
    }
  }

  private async executeTurn(params: {
    requestId: string
    threadId: string
    threadMode: 'chat' | 'code'
    prompt: string
    profile: SendMessageInput['profile']
    pinnedModelKey: string | null
    workspacePath: string | null
    temporary?: boolean
    attachments?: ChatAttachment[]
    codePermissionMode: CodePermissionMode
    codeExecutionEngine: CodeExecutionEngine
    nativeCliProviderId: string | null
    priorMessageCount: number
    priorMessages: ReturnType<SwitchboardDatabase['listMessages']>
    signal: AbortSignal
    emit: (event: ChatStreamEvent) => void
  }): Promise<void> {
    const {
      requestId,
      threadId,
      threadMode,
      prompt,
      pinnedModelKey,
      workspacePath,
      codeExecutionEngine,
      nativeCliProviderId,
      priorMessageCount,
      priorMessages,
      signal,
      emit
    } = params
    const temporary = Boolean(params.temporary)
    const attachments = params.attachments ?? []
    const requiresVision = attachments.some((a) => a.kind === 'image')
    const attachedChars = attachments.reduce(
      (sum, att) => sum + (att.textContent ? att.textContent.length : 512),
      0
    )
    const profile = params.profile ?? 'smart_stretcher'
    let sessionCodePermission: CodePermissionMode = params.codePermissionMode

    const unavailableKeys = await this.registry.getUnavailableModelKeys()
    const failedKeys: string[] = []
    let failoverNotice: { fromModel: string; reason: string } | null = null

    const lastAssistant = [...priorMessages]
      .reverse()
      .find((m) => m.role === 'assistant' && m.providerId && m.modelId)
    const hasPriorFailover = priorMessages.some(
      (m) => m.role === 'assistant' && m.blocks.some((b) => b.type === 'switch_notice')
    )
    let stickyFallbackProviderId: string | null =
      hasPriorFailover && lastAssistant?.providerId ? lastAssistant.providerId : null
    let switchingFromModelKey: string | null = lastAssistant
      ? `${lastAssistant.providerId}:${lastAssistant.modelId}`
      : null

    const isCodeWorkspaceActive = Boolean(threadMode === 'code' && workspacePath && this.codeAgent)
    const isNativeCliDelegation = Boolean(
      isCodeWorkspaceActive && codeExecutionEngine === 'native_cli' && nativeCliProviderId
    )

    const expandedPrompt =
      isCodeWorkspaceActive && workspacePath && this.codeAgent
        ? this.codeAgent.expandAtFileMentions(workspacePath, prompt)
        : prompt

    const mcpTools = this.mcpHost?.getActiveTools() ?? []
    const workspaceTools =
      isCodeWorkspaceActive && !isNativeCliDelegation && this.codeAgent
        ? this.codeAgent.getBuiltInWorkspaceTools()
        : []
    const activeTools = [...workspaceTools, ...mcpTools]
    const toolsSystemSection = buildMcpToolsSystemPrompt(activeTools)

    const collectedBlocks: MessageBlock[] = []
    const toolTranscriptMessages: MessageRecord[] = []
    let totalInputTokens = 0
    let totalOutputTokens = 0

    const maxToolRounds = isCodeWorkspaceActive ? 8 : 5
    const maxAttempts = 12
    let streamedText = ''
    let streamedThinking = ''
    let lastWebActionTabId: 'web-claude' | 'web-chatgpt' | 'web-gemini' | undefined = undefined

    for (let toolRound = 0; toolRound < maxToolRounds; toolRound++) {
      let roundSucceeded = false
      const roundPrompt =
        toolRound === 0
          ? expandedPrompt
          : 'Use the tool results provided in the conversation above to continue and complete the task.'

      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        if (signal.aborted) {
          emit({ type: 'aborted', requestId, threadId, partialMessage: null })
          return
        }

        // In Native CLI mode on first attempt, pin to the requested native CLI provider's top model if available
        let effectiveProfile = profile
        let effectivePinnedKey = pinnedModelKey
        if (isNativeCliDelegation && nativeCliProviderId && attempt === 0 && failedKeys.length === 0) {
          const nativeModel = this.db
            .listProviderModels()
            .find(
              (m) =>
                m.providerId === nativeCliProviderId &&
                m.status === 'healthy' &&
                !unavailableKeys.includes(m.modelKey)
            )
          if (nativeModel) {
            effectiveProfile = 'manual_pin'
            effectivePinnedKey = nativeModel.modelKey
          }
        }

        let decision = this.router.selectRoute({
          prompt: roundPrompt,
          profile: effectiveProfile,
          mode: threadMode,
          pinnedModelKey: effectivePinnedKey,
          preferredProviderId: stickyFallbackProviderId,
          attachedChars: toolRound === 0 ? attachedChars : 0,
          threadMessageCount: priorMessageCount + toolTranscriptMessages.length,
          requiresTools: activeTools.length > 0,
          requiresVision: toolRound === 0 && requiresVision,
          excludeModelKeys: [...unavailableKeys, ...failedKeys],
          includeWebTabs: true
        })

        if (!decision.selected && (activeTools.length > 0 || (toolRound === 0 && requiresVision))) {
          decision = this.router.selectRoute({
            prompt: roundPrompt,
            profile: effectiveProfile,
            mode: threadMode,
            pinnedModelKey: effectivePinnedKey,
            preferredProviderId: stickyFallbackProviderId,
            attachedChars: toolRound === 0 ? attachedChars : 0,
            threadMessageCount: priorMessageCount + toolTranscriptMessages.length,
            requiresTools: false,
            requiresVision: false,
            excludeModelKeys: [...unavailableKeys, ...failedKeys],
            includeWebTabs: true
          })
        }

        if (!decision.selected) {
          const handoffMarkdown = temporary
            ? ''
            : this.memoryEngine.compileContextForTarget({
                threadId,
                currentPrompt: prompt,
                targetModelKey: 'web-tab',
                targetContextWindow: 128000,
                switchingFromModelKey
              }).handoffMarkdown

          const isExhausted = failedKeys.length > 0 || unavailableKeys.length === 0
          emit({
            type: 'error',
            requestId,
            threadId,
            code: failedKeys.length > 0 ? 'all_quotas_exhausted' : 'no_providers_configured',
            message: isExhausted
              ? 'All active AI providers hit limits or need verification. Sign in or switch to another Web Tab below to continue with full context.'
              : 'No signed-in Web Tabs, CLIs, or free API keys are ready yet. Sign in to Claude.ai, ChatGPT, or Gemini in Web Tabs (no API key needed), or configure a key/CLI in Settings.',
            handoffMarkdown,
            webFallbackSuggestions: decision.webFallbackSuggestions,
            actionTabId: lastWebActionTabId
          })
          return
        }

        const candidate = decision.selected
        const adapter = this.registry.getAdapter(candidate.providerId)
        if (!adapter) {
          failedKeys.push(candidate.modelKey)
          continue
        }

        const isFailoverAttempt = failoverNotice !== null
        const compiled = temporary
          ? {
              systemContext: '',
              recentMessages: priorMessages.slice(-8),
              estimatedTokens: this.memoryEngine.estimateTokens(roundPrompt)
            }
          : this.memoryEngine.compileContextForTarget({
              threadId,
              currentPrompt: roundPrompt,
              targetModelKey: candidate.modelKey,
              targetContextWindow: candidate.contextWindow,
              switchingFromModelKey:
                switchingFromModelKey && switchingFromModelKey !== candidate.modelKey
                  ? switchingFromModelKey
                  : null
            })

        const workspaceSystemPrefix =
          isCodeWorkspaceActive && workspacePath
            ? `Active Coding Workspace: ${workspacePath}\nPrefer reading/searching files before editing, and keep changes minimal and clean.`
            : ''

        const systemContext = [compiled.systemContext, workspaceSystemPrefix, toolsSystemSection]
          .filter(Boolean)
          .join('\n\n')

        emit({
          type: 'route_selected',
          requestId,
          threadId,
          candidate,
          classification: decision.classification,
          reasonSummary: decision.reasonSummary,
          isFailover: isFailoverAttempt,
          switchedFrom: failoverNotice?.fromModel ?? null
        })

        streamedText = ''
        streamedThinking = ''
        let confirmedModelId: string | null = null

        try {
          const result = await adapter.streamTurn(
            {
              threadId,
              providerId: candidate.providerId,
              modelId: candidate.modelId,
              modelKey: candidate.modelKey,
              systemContext,
              recentMessages: [...compiled.recentMessages, ...toolTranscriptMessages],
              currentPrompt: roundPrompt,
              workspacePath,
              temporary,
              attachments: toolRound === 0 ? attachments : undefined,
              signal
            },
            (ev) => {
              if (ev.type === 'delta') {
                streamedText += ev.text
                emit({ type: 'delta', requestId, threadId, text: ev.text })
              } else if (ev.type === 'thinking') {
                streamedThinking += ev.text
                emit({ type: 'thinking', requestId, threadId, text: ev.text })
              } else if (ev.type === 'status') {
                emit({ type: 'bridge_status', requestId, threadId, status: ev.message })
              } else if (ev.type === 'model_confirmed') {
                confirmedModelId = ev.modelId
                emit({
                  type: 'model_confirmed',
                  requestId,
                  threadId,
                  providerId: candidate.providerId,
                  modelId: ev.modelId,
                  displayName: ev.displayName,
                  note: ev.note
                })
              }
            }
          )

          const finalText = result.text || streamedText
          const finalThinking = result.thinking ?? (streamedThinking || undefined)
          const effectiveModelId = result.actualModelId || confirmedModelId || candidate.modelId
          const effectiveDisplayName = result.actualModelLabel
            ? `${result.actualModelLabel} (${candidate.providerName})`
            : candidate.displayName
          const effectiveRoutingReason = result.modelSwitchNote
            ? `${result.modelSwitchNote} • ${decision.reasonSummary}`
            : decision.reasonSummary

          this.quotaLedger.recordRequest(
            candidate.modelKey,
            result.inputTokens,
            result.outputTokens
          )
          totalInputTokens += result.inputTokens || compiled.estimatedTokens
          totalOutputTokens += result.outputTokens || this.memoryEngine.estimateTokens(finalText)

          if (failoverNotice) {
            collectedBlocks.push({
              type: 'switch_notice',
              fromModel: failoverNotice.fromModel,
              toModel: effectiveDisplayName,
              reason: failoverNotice.reason
            })
            failoverNotice = null
          }

          if (finalThinking) {
            collectedBlocks.push({ type: 'thinking', text: finalThinking })
          }

          const parsedTools = parseToolCalls(finalText)
          if (
            parsedTools.toolCalls.length > 0 &&
            (this.mcpHost || isCodeWorkspaceActive) &&
            toolRound < maxToolRounds - 1
          ) {
            if (parsedTools.cleanedText) {
              collectedBlocks.push({ type: 'text', text: parsedTools.cleanedText })
            }

            toolTranscriptMessages.push({
              id: randomUUID(),
              threadId,
              role: 'assistant',
              blocks: [{ type: 'text', text: finalText }],
              providerId: candidate.providerId,
              modelId: candidate.modelId,
              routingReason: decision.reasonSummary,
              inputTokens: 0,
              outputTokens: 0,
              createdAt: Date.now()
            })

            const resultLines: string[] = []
            for (const call of parsedTools.toolCalls) {
              collectedBlocks.push({
                type: 'tool_use',
                id: call.id,
                name: call.qualifiedName,
                input: call.args
              })

              let toolOutput = ''
              let toolIsError = false

              if (
                call.qualifiedName.startsWith('workspace__') &&
                isCodeWorkspaceActive &&
                workspacePath &&
                this.codeAgent
              ) {
                const isMutating = this.codeAgent.isMutatingWorkspaceTool(call.qualifiedName)
                let approved = !isMutating || sessionCodePermission === 'auto_approve'

                if (!approved) {
                  const approvalId = randomUUID()
                  emit({
                    type: 'tool_approval_required',
                    requestId,
                    threadId,
                    approvalId,
                    serverId: 'workspace',
                    serverName: 'Code Workspace',
                    toolName: call.qualifiedName.replace('workspace__', ''),
                    qualifiedName: call.qualifiedName,
                    args: call.args
                  })
                  const decisionVal = await this.requestToolApproval(approvalId, signal)
                  if (decisionVal === 'allow_always') {
                    sessionCodePermission = 'auto_approve'
                    approved = true
                  } else if (decisionVal === 'allow_once') {
                    approved = true
                  } else {
                    approved = false
                  }
                }

                if (!approved) {
                  toolIsError = true
                  toolOutput = `User denied workspace operation '${call.qualifiedName}'.`
                } else {
                  emit({
                    type: 'tool_call_started',
                    requestId,
                    threadId,
                    toolUseId: call.id,
                    qualifiedName: call.qualifiedName,
                    args: call.args
                  })
                  const wsRes = await this.executeWorkspaceTool({
                    qualifiedName: call.qualifiedName,
                    args: call.args,
                    threadId,
                    workspacePath,
                    authoredByModel: candidate.modelKey,
                    requestId,
                    signal,
                    emit
                  })
                  toolOutput = wsRes.output
                  toolIsError = wsRes.isError
                  emit({
                    type: 'tool_call_result',
                    requestId,
                    threadId,
                    toolUseId: call.id,
                    qualifiedName: call.qualifiedName,
                    output: toolOutput,
                    isError: toolIsError
                  })
                }
              } else if (this.mcpHost) {
                const match = this.mcpHost.findTool(call.qualifiedName)
                if (!match) {
                  toolIsError = true
                  toolOutput = `Unknown or disconnected MCP tool: ${call.qualifiedName}`
                } else if (match.server.permissionMode === 'deny') {
                  toolIsError = true
                  toolOutput = `Execution of '${call.qualifiedName}' denied by server policy.`
                } else {
                  let approved = match.server.permissionMode === 'always_allow'
                  if (!approved) {
                    const approvalId = randomUUID()
                    emit({
                      type: 'tool_approval_required',
                      requestId,
                      threadId,
                      approvalId,
                      serverId: match.server.id,
                      serverName: match.server.name,
                      toolName: match.tool.name,
                      qualifiedName: match.tool.qualifiedName,
                      args: call.args
                    })
                    const decisionVal = await this.requestToolApproval(approvalId, signal)
                    if (decisionVal === 'allow_always') {
                      this.db.setMcpServerPermissionMode(match.server.id, 'always_allow')
                      approved = true
                    } else if (decisionVal === 'allow_once') {
                      approved = true
                    } else {
                      approved = false
                    }
                  }

                  if (!approved) {
                    toolIsError = true
                    toolOutput = `User denied execution of '${call.qualifiedName}'.`
                  } else {
                    emit({
                      type: 'tool_call_started',
                      requestId,
                      threadId,
                      toolUseId: call.id,
                      qualifiedName: match.tool.qualifiedName,
                      args: call.args
                    })
                    const callRes = await this.mcpHost.callTool(match.tool.qualifiedName, call.args)
                    toolOutput = callRes.output
                    toolIsError = callRes.isError
                    emit({
                      type: 'tool_call_result',
                      requestId,
                      threadId,
                      toolUseId: call.id,
                      qualifiedName: match.tool.qualifiedName,
                      output: toolOutput,
                      isError: toolIsError
                    })
                  }
                }
              } else {
                toolIsError = true
                toolOutput = `No handler available for tool '${call.qualifiedName}'.`
              }

              collectedBlocks.push({
                type: 'tool_result',
                toolUseId: call.id,
                output: toolOutput,
                isError: toolIsError
              })
              resultLines.push(
                `Tool ${call.qualifiedName} (${toolIsError ? 'error' : 'ok'}):\n${toolOutput}`
              )
            }

            toolTranscriptMessages.push({
              id: randomUUID(),
              threadId,
              role: 'user',
              blocks: [{ type: 'text', text: resultLines.join('\n\n') }],
              providerId: null,
              modelId: null,
              routingReason: null,
              inputTokens: 0,
              outputTokens: 0,
              createdAt: Date.now()
            })

            switchingFromModelKey = candidate.modelKey
            roundSucceeded = true
            break
          }

          // Final answer (no more tool calls)
          const rawFinal = parsedTools.cleanedText || finalText
          let savedMessage: MessageRecord

          if (temporary) {
            if (rawFinal) {
              collectedBlocks.push({ type: 'text', text: rawFinal })
            }
            savedMessage = {
              id: randomUUID(),
              threadId,
              role: 'assistant',
              blocks: collectedBlocks,
              providerId: candidate.providerId,
              modelId: effectiveModelId,
              routingReason: effectiveRoutingReason,
              inputTokens: totalInputTokens,
              outputTokens: totalOutputTokens,
              createdAt: Date.now()
            }
          } else {
            const extracted = extractAndPersistArtifacts(this.db, {
              threadId,
              text: rawFinal,
              authoredByModel: `${candidate.providerId}:${effectiveModelId}`
            })
            if (extracted.cleanedText) {
              collectedBlocks.push({ type: 'text', text: extracted.cleanedText })
            }
            for (const ref of extracted.artifactRefs) {
              collectedBlocks.push(ref)
            }

            savedMessage = this.db.appendMessage({
              threadId,
              role: 'assistant',
              blocks: collectedBlocks,
              providerId: candidate.providerId,
              modelId: effectiveModelId,
              routingReason: effectiveRoutingReason,
              inputTokens: totalInputTokens,
              outputTokens: totalOutputTokens
            })

            this.memoryEngine.updateRollingStateExtractive(threadId)
          }

          emit({
            type: 'done',
            requestId,
            threadId,
            message: savedMessage
          })
          return
        } catch (err) {
          if (signal.aborted) {
            let partialMessage: MessageRecord | null = null
            if (streamedText.trim()) {
              if (temporary) {
                partialMessage = {
                  id: randomUUID(),
                  threadId,
                  role: 'assistant',
                  blocks: [
                    ...collectedBlocks,
                    { type: 'text', text: `${streamedText}\n\n[Generation stopped]` }
                  ],
                  providerId: candidate.providerId,
                  modelId: confirmedModelId || candidate.modelId,
                  routingReason: `${decision.reasonSummary} (aborted)`,
                  inputTokens: totalInputTokens,
                  outputTokens: totalOutputTokens,
                  createdAt: Date.now()
                }
              } else {
                partialMessage = this.db.appendMessage({
                  threadId,
                  role: 'assistant',
                  blocks: [
                    ...collectedBlocks,
                    { type: 'text', text: `${streamedText}\n\n[Generation stopped]` }
                  ],
                  providerId: candidate.providerId,
                  modelId: confirmedModelId || candidate.modelId,
                  routingReason: `${decision.reasonSummary} (aborted)`
                })
                this.memoryEngine.updateRollingStateExtractive(threadId)
              }
            }
            emit({ type: 'aborted', requestId, threadId, partialMessage })
            return
          }

          const errMessage = err instanceof Error ? err.message : String(err)
          const parsedQuota = parseQuotaError(
            errMessage,
            err instanceof ProviderExecutionError ? err.headers : undefined
          )
          const isQuota =
            (err instanceof ProviderExecutionError && err.isQuotaError) ||
            parsedQuota.isQuotaError
          const isAuth = err instanceof ProviderExecutionError && err.isAuthError

          if (isQuota) {
            this.quotaLedger.reportRateLimit(candidate.modelKey, {
              errorText: errMessage,
              headers: err instanceof ProviderExecutionError ? err.headers : undefined
            })
          } else if (isAuth) {
            this.db.updateProviderModelHealth(candidate.modelKey, 'unauthenticated', null)
          }

          if (
            candidate.providerKind === 'web_tab' &&
            (isAuth || (err instanceof ProviderExecutionError && err.isUnavailable))
          ) {
            if (
              candidate.providerId === 'web-claude' ||
              candidate.providerId === 'web-chatgpt' ||
              candidate.providerId === 'web-gemini'
            ) {
              lastWebActionTabId = candidate.providerId
            }
          }

          const reason = isQuota
            ? parsedQuota.reason || 'Rate limit / quota reached'
            : isAuth
              ? 'Authentication error'
              : errMessage.slice(0, 120)

          failedKeys.push(candidate.modelKey)
          if (stickyFallbackProviderId && candidate.providerId === stickyFallbackProviderId) {
            stickyFallbackProviderId = null
          }
          switchingFromModelKey = candidate.modelKey
          failoverNotice = {
            fromModel: candidate.displayName,
            reason
          }

          emit({
            type: 'failover',
            requestId,
            threadId,
            fromModelKey: candidate.modelKey,
            fromDisplayName: candidate.displayName,
            reason
          })
        }
      }

      if (!roundSucceeded) {
        break
      }
    }

    const finalRouteCheck = this.router.selectRoute({
      prompt,
      profile,
      mode: threadMode,
      pinnedModelKey,
      threadMessageCount: priorMessageCount + toolTranscriptMessages.length,
      excludeModelKeys: [...unavailableKeys, ...failedKeys]
    })
    const fallbackHandoff = temporary
      ? ''
      : this.memoryEngine.compileContextForTarget({
          threadId,
          currentPrompt: prompt,
          targetModelKey: 'web-tab',
          targetContextWindow: 128000,
          switchingFromModelKey
        }).handoffMarkdown
    emit({
      type: 'error',
      requestId,
      threadId,
      code: 'all_quotas_exhausted',
      message: 'Reached maximum failover attempts across available models.',
      handoffMarkdown: fallbackHandoff,
      webFallbackSuggestions: finalRouteCheck.webFallbackSuggestions,
      actionTabId: lastWebActionTabId
    })
  }
}
