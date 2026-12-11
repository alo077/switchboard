import type {
  PromptClassification,
  PromptComplexity,
  PromptTaskType
} from '@shared/types'

export interface ClassifyPromptInput {
  prompt: string
  mode?: 'chat' | 'code'
  attachedChars?: number
  threadMessageCount?: number
  requiresTools?: boolean
  requiresVision?: boolean
}

const CODING_PATTERNS: RegExp[] = [
  /```/,
  /\b(?:function|const|let|var|class|interface|async|await|import|export|SELECT|INSERT|CREATE TABLE)\b/,
  /\b(?:debug|refactor|stack trace|exception|typescript|python|rust|react|electron|sqlite|regex|compile|bug|fix|test|endpoint|schema|algorithm)\b/i,
  /\.[a-z]{1,4}\b/i
]

const REASONING_PATTERNS: RegExp[] = [
  /\b(?:architecture|system design|trade-?offs?|compare|evaluate|analyze|prove|derive|theorem|proof|mathematical|optimize|strategy|root cause|security audit|concurrency|deadlock)\b/i
]

const WRITING_PATTERNS: RegExp[] = [
  /\b(?:draft|write an? (?:email|essay|blog|post|letter|summary|readme|doc)|summarize|rewrite|paraphrase|proofread|tone)\b/i
]

const MULTI_STEP_PATTERNS: RegExp[] = [
  /\b(?:step by step|step-by-step|multi-?step|end-to-end|full implementation|comprehensive|detailed plan|across multiple|migration)\b/i
]

export function classifyPrompt(input: ClassifyPromptInput): PromptClassification {
  const prompt = input.prompt.trim()
  const attachedChars = input.attachedChars ?? 0
  const threadMessageCount = input.threadMessageCount ?? 0
  const estimatedInputTokens = Math.max(
    1,
    Math.ceil((prompt.length + attachedChars) / 4) + threadMessageCount * 120
  )

  const signals: string[] = []
  const requiresTools = Boolean(input.requiresTools || input.mode === 'code')
  const requiresVision = Boolean(input.requiresVision)

  const hasCodingSignal =
    input.mode === 'code' || CODING_PATTERNS.some((pattern) => pattern.test(prompt))
  const hasComplexCodingSignal =
    /\b(?:refactor|race condition|deadlock|transaction|concurrency|distributed|scheduler|migration)\b/i.test(
      prompt
    )
  const hasReasoningSignal = REASONING_PATTERNS.some((pattern) => pattern.test(prompt))
  const hasWritingSignal = WRITING_PATTERNS.some((pattern) => pattern.test(prompt))
  const hasMultiStepSignal = MULTI_STEP_PATTERNS.some((pattern) => pattern.test(prompt))

  if (input.mode === 'code') signals.push('code_mode')
  if (hasCodingSignal) signals.push('coding_keywords_or_syntax')
  if (hasComplexCodingSignal) signals.push('complex_coding_task')
  if (hasReasoningSignal) signals.push('deep_reasoning_keywords')
  if (hasWritingSignal) signals.push('writing_keywords')
  if (hasMultiStepSignal) signals.push('multi_step_request')
  if (estimatedInputTokens > 32_000) signals.push('long_context_tokens')
  if (requiresTools) signals.push('tools_required')
  if (requiresVision) signals.push('vision_required')

  let taskType: PromptTaskType = 'quick_qa'
  if (estimatedInputTokens > 32_000) {
    taskType = 'long_context'
  } else if (input.requiresTools) {
    taskType = 'agentic_tools'
  } else if (hasCodingSignal) {
    taskType = 'coding'
  } else if (hasReasoningSignal) {
    taskType = 'deep_reasoning'
  } else if (hasWritingSignal) {
    taskType = 'writing'
  }

  let complexityScore = 0
  if (prompt.length > 500) complexityScore += 2
  else if (prompt.length > 160) complexityScore += 1

  if (estimatedInputTokens > 16_000) complexityScore += 2
  else if (estimatedInputTokens > 2_000) complexityScore += 1

  if (hasMultiStepSignal) complexityScore += 2
  if (hasReasoningSignal) complexityScore += 2
  if (hasCodingSignal) complexityScore += 1
  if (hasComplexCodingSignal) complexityScore += 1
  if (input.mode === 'code') complexityScore += 1
  if (requiresTools) complexityScore += 1
  if (threadMessageCount >= 10) complexityScore += 1

  // Keep short factual/trivial prompts explicitly low complexity
  const isShortSimplePrompt =
    prompt.length < 100 &&
    !hasCodingSignal &&
    !hasReasoningSignal &&
    !hasMultiStepSignal &&
    !requiresTools &&
    estimatedInputTokens < 1000

  let complexity: PromptComplexity = 'medium'
  if (isShortSimplePrompt || complexityScore <= 1) {
    complexity = 'low'
  } else if (complexityScore >= 4 || taskType === 'long_context' || taskType === 'deep_reasoning') {
    complexity = 'high'
  }

  return {
    taskType,
    complexity,
    estimatedInputTokens,
    requiresTools,
    requiresVision,
    signals
  }
}
