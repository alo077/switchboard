import type {
  CompiledContext,
  MemoryRecord,
  MessageRecord,
  ThreadHandoffState
} from '@shared/types'
import type { SwitchboardDatabase } from '../db/database'

const FILE_PATH_REGEX =
  /(?<![A-Za-z0-9_])[A-Za-z]:[\\/](?!\/)[^\s"'`<>|]+|(?:src|tests|electron|shared|app|lib|components)\/[A-Za-z0-9_.\-/]+/g

export function sanitizeTextForHandoff(text: string, maxChars?: number): string {
  if (!text) return ''
  let cleaned = text
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    .replace(/data:image\/[^\s)]+/gi, '')
    .replace(/https?:\/\/[^\s)>\]"']+/gi, (url) => {
      if (url.length <= 100) return url
      try {
        const parsed = new URL(url)
        return `${parsed.origin}/...`
      } catch {
        return `${url.slice(0, 60)}...`
      }
    })
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  if (maxChars && cleaned.length > maxChars) {
    cleaned = `${cleaned.slice(0, Math.max(0, maxChars - 3)).trimEnd()}...`
  }
  return cleaned
}

function extractTextFromMessage(msg: MessageRecord): string {
  return msg.blocks
    .map((block) => {
      if (block.type === 'text') return block.text
      if (block.type === 'thinking') return `[thinking] ${block.text}`
      if (block.type === 'tool_use') return `[tool:${block.name}] ${JSON.stringify(block.input)}`
      if (block.type === 'tool_result') return `[tool_result] ${block.output}`
      if (block.type === 'artifact_ref') return `[artifact:${block.title} v${block.version}]`
      if (block.type === 'switch_notice') {
        return `[switched ${block.fromModel} -> ${block.toModel}: ${block.reason}]`
      }
      return ''
    })
    .filter(Boolean)
    .join('\n')
}

function uniquePush(target: string[], item: string, maxItems: number): void {
  const clean = item.trim()
  if (!clean || target.includes(clean)) return
  if (target.length < maxItems) {
    target.push(clean)
  }
}

export class SharedMemoryEngine {
  constructor(private readonly db: SwitchboardDatabase) {}

  estimateTokens(text: string): number {
    if (!text) return 0
    return Math.ceil(text.length / 4)
  }

  updateRollingStateExtractive(threadId: string): ThreadHandoffState {
    const messages = this.db.listMessages(threadId, 200)
    const existing = this.db.getThreadState(threadId)

    const state: ThreadHandoffState = existing?.summary
      ? {
          goal: existing.summary.goal,
          decisions: [...existing.summary.decisions],
          completedSteps: [...existing.summary.completedSteps],
          pendingSteps: [...existing.summary.pendingSteps],
          activeArtifacts: [...existing.summary.activeArtifacts],
          touchedFiles: existing.summary.touchedFiles.filter((f) => !f.includes('://')),
          keyFacts: [...existing.summary.keyFacts],
          previousModels: [...existing.summary.previousModels]
        }
      : {
          goal: '',
          decisions: [],
          completedSteps: [],
          pendingSteps: [],
          activeArtifacts: [],
          touchedFiles: [],
          keyFacts: [],
          previousModels: []
        }

    const lastProcessedIndex = existing?.lastSummarizedMsgId
      ? messages.findIndex((m) => m.id === existing.lastSummarizedMsgId)
      : -1
    const deltaMessages = lastProcessedIndex >= 0 ? messages.slice(lastProcessedIndex + 1) : messages

    for (const msg of deltaMessages) {
      const text = extractTextFromMessage(msg)

      if (msg.role === 'user' && !state.goal) {
        const firstLine = text.split(/\r?\n/)[0]?.trim() ?? ''
        state.goal = firstLine.slice(0, 240)
      }

      if (msg.providerId || msg.modelId) {
        const modelLabel = [msg.providerId, msg.modelId].filter(Boolean).join(':')
        uniquePush(state.previousModels, modelLabel, 12)
      }

      for (const block of msg.blocks) {
        if (block.type === 'artifact_ref') {
          uniquePush(state.activeArtifacts, `${block.title} (v${block.version})`, 10)
        }
      }

      const fileMatches = sanitizeTextForHandoff(text).match(FILE_PATH_REGEX) ?? []
      for (const match of fileMatches) {
        uniquePush(state.touchedFiles, match, 15)
      }

      const lines = text.split(/\r?\n/)
      for (const rawLine of lines) {
        const line = rawLine.trim()
        if (!line) continue
        if (/^(?:decision|decided|constraint|requirement|architecture):/i.test(line)) {
          uniquePush(state.decisions, line.slice(0, 200), 12)
        } else if (/^(?:done|completed|implemented|verified):/i.test(line)) {
          uniquePush(state.completedSteps, line.slice(0, 200), 12)
        } else if (/^(?:todo|next|pending|remaining):/i.test(line)) {
          uniquePush(state.pendingSteps, line.slice(0, 200), 12)
        } else if (/^(?:fact|note|important):/i.test(line)) {
          uniquePush(state.keyFacts, line.slice(0, 200), 12)
        }
      }
    }

    const lastMsgId = messages[messages.length - 1]?.id ?? existing?.lastSummarizedMsgId ?? null
    this.db.upsertThreadState(threadId, state, lastMsgId)
    return state
  }

  compileContextForTarget(options: {
    threadId: string
    currentPrompt: string
    targetModelKey: string
    targetContextWindow: number
    switchingFromModelKey?: string | null
    maxRecentMessages?: number
  }): CompiledContext {
    const thread = this.db.getThread(options.threadId)
    const allMessages = this.db.listMessages(options.threadId, 200)
    const existingState = this.db.getThreadState(options.threadId)
    const lastMsgId = allMessages[allMessages.length - 1]?.id ?? null

    const handoffState =
      !existingState || existingState.lastSummarizedMsgId !== lastMsgId
        ? this.updateRollingStateExtractive(options.threadId)
        : existingState.summary

    // Retrieve cross-chat pinned memories + FTS5 keyword matches
    const pinnedMemories = this.db.listPinnedMemories(8)
    const ftsMatches = this.db.searchMemoriesFts(options.currentPrompt, 8, 'OR')
    const seenMemoryIds = new Set<string>()
    const retrievedMemories: MemoryRecord[] = []

    for (const mem of [...pinnedMemories, ...ftsMatches]) {
      if (seenMemoryIds.has(mem.id)) continue
      seenMemoryIds.add(mem.id)
      retrievedMemories.push(mem)
      if (retrievedMemories.length >= 10) break
    }

    // Reserve budget for history (~65% of target window, capped reasonably)
    const historyBudget = Math.max(1024, Math.floor(options.targetContextWindow * 0.65))
    const maxRecent = options.maxRecentMessages ?? 20

    const selectedReversed: MessageRecord[] = []
    let historyTokens = 0

    for (let i = allMessages.length - 1; i >= 0; i--) {
      if (selectedReversed.length >= maxRecent) break
      const msg = allMessages[i]
      const msgText = extractTextFromMessage(msg)
      const msgTokens = this.estimateTokens(msgText) + 12

      if (historyTokens + msgTokens > historyBudget && selectedReversed.length > 0) {
        break
      }

      selectedReversed.push(msg)
      historyTokens += msgTokens
    }

    const recentMessages = selectedReversed.reverse()
    const omittedMessagesCount = Math.max(0, allMessages.length - recentMessages.length)

    const includeHandoffSummary =
      Boolean(options.switchingFromModelKey) || omittedMessagesCount > 0

    const systemSections: string[] = [
      `You are continuing thread "${thread?.title ?? options.threadId}" on model ${options.targetModelKey}.`,
      'When generating standalone deliverables (HTML apps, SVG graphics, Mermaid diagrams, Markdown docs, or substantial files), wrap them in <switchboard_artifact title="Descriptive Title" type="html|svg|mermaid|markdown|code" language="..."></switchboard_artifact> so Switchboard renders and versions them in the Artifacts panel.'
    ]

    const threadArtifacts = this.db.listArtifactsByThread(options.threadId)
    if (threadArtifacts.length > 0) {
      systemSections.push(
        '## Active Thread Artifacts\n' +
          threadArtifacts
            .map(
              (a) =>
                `- id="${a.id}" title="${a.title}" type=${a.artifactType} (currently v${a.currentVersion}) — reuse the same title or id to create v${a.currentVersion + 1}`
            )
            .join('\n')
      )
    }

    if (retrievedMemories.length > 0) {
      systemSections.push(
        '## Shared Persistent Memory Pool\n' +
          retrievedMemories
            .map((m) => `- [${m.scope}${m.pinned ? ', pinned' : ''}] ${m.content}`)
            .join('\n')
      )
    }

    if (includeHandoffSummary) {
      const stateLines: string[] = []
      if (options.switchingFromModelKey) {
        stateLines.push(`- Handoff Reason: Continuing seamlessly after ${options.switchingFromModelKey}`)
      }
      if (handoffState.goal) stateLines.push(`- Goal: ${handoffState.goal.slice(0, 160)}`)
      if (handoffState.decisions.length > 0) {
        stateLines.push(
          `- Decisions: ${handoffState.decisions
            .slice(-5)
            .map((d) => d.slice(0, 140))
            .join(' | ')}`
        )
      }
      if (handoffState.completedSteps.length > 0) {
        stateLines.push(
          `- Completed: ${handoffState.completedSteps
            .slice(-5)
            .map((c) => c.slice(0, 140))
            .join(' | ')}`
        )
      }
      if (handoffState.pendingSteps.length > 0) {
        stateLines.push(
          `- Pending: ${handoffState.pendingSteps
            .slice(-5)
            .map((p) => p.slice(0, 140))
            .join(' | ')}`
        )
      }
      if (handoffState.activeArtifacts.length > 0) {
        stateLines.push(`- Artifacts: ${handoffState.activeArtifacts.slice(-6).join(', ')}`)
      }
      if (handoffState.touchedFiles.length > 0) {
        stateLines.push(`- Files: ${handoffState.touchedFiles.slice(0, 6).join(', ')}`)
      }
      if (handoffState.previousModels.length > 0) {
        stateLines.push(`- Prior Models in Thread: ${handoffState.previousModels.slice(-6).join(' -> ')}`)
      }
      if (omittedMessagesCount > 0) {
        stateLines.push(`- Omitted Earlier Turns: ${omittedMessagesCount} (compressed above)`)
      }
      if (stateLines.length > 0) {
        systemSections.push('## Thread Continuity Handoff\n' + stateLines.join('\n'))
      }
    }

    const systemContext = systemSections.join('\n\n')
    const compactTranscriptMessages = recentMessages.slice(-6)
    const recentTranscript = compactTranscriptMessages
      .map(
        (m) =>
          `**${m.role.toUpperCase()}**${m.modelId ? ` (${m.modelId})` : ''}: ${sanitizeTextForHandoff(extractTextFromMessage(m), 400)}`
      )
      .join('\n\n')

    const handoffMarkdown = [
      `# Switchboard Context Handoff -> ${options.targetModelKey}`,
      systemContext,
      recentTranscript ? `## Recent Turns (${compactTranscriptMessages.length})\n${recentTranscript}` : '',
      options.currentPrompt.trim() ? `## Current Request\n${options.currentPrompt.trim()}` : ''
    ]
      .filter(Boolean)
      .join('\n\n')

    const estimatedTokens =
      this.estimateTokens(systemContext) +
      historyTokens +
      this.estimateTokens(options.currentPrompt)

    return {
      threadId: options.threadId,
      targetModelKey: options.targetModelKey,
      systemContext,
      recentMessages,
      omittedMessagesCount,
      handoffState,
      retrievedMemories,
      estimatedTokens,
      handoffMarkdown
    }
  }
}
