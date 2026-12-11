import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { SwitchboardDatabase } from '../src/main/db/database'
import { SharedMemoryEngine } from '../src/main/memory/memoryEngine'

describe('SharedMemoryEngine (Phase 1)', () => {
  let db: SwitchboardDatabase
  let memoryEngine: SharedMemoryEngine

  beforeEach(() => {
    db = new SwitchboardDatabase(':memory:')
    db.runMigrations()
    memoryEngine = new SharedMemoryEngine(db)
  })

  afterEach(() => {
    db.close()
  })

  it('extracts rolling handoff state and compiles continuity packets across provider switches', () => {
    const thread = db.createThread({ title: 'Cross-Provider Auth Build' })

    db.insertMemory({
      scope: 'global',
      content: 'Always keep Electron renderer sandboxed with contextIsolation: true.',
      tags: ['electron', 'security'],
      pinned: true
    })
    db.insertMemory({
      scope: 'project',
      content: 'GitHub Models endpoint uses https://models.github.ai/inference/chat/completions.',
      tags: ['github', 'endpoint'],
      pinned: false
    })

    db.appendMessage({
      threadId: thread.id,
      role: 'user',
      blocks: [
        {
          type: 'text',
          text: 'Build the auth and quota router.\nDecision: Use node:sqlite in src/main/db/database.ts'
        }
      ],
      createdAt: 1000
    })

    db.appendMessage({
      threadId: thread.id,
      role: 'assistant',
      providerId: 'cli-claude',
      modelId: 'claude-sonnet-4-5',
      blocks: [
        {
          type: 'text',
          text: 'Done: Created schema in src/main/db/schema.ts\nPending: Add GitHub Models endpoint adapter'
        },
        {
          type: 'artifact_ref',
          artifactId: 'art-1',
          title: 'RouterArchitecture.md',
          version: 2
        }
      ],
      createdAt: 2000
    })

    const compiled = memoryEngine.compileContextForTarget({
      threadId: thread.id,
      currentPrompt: 'Now implement the GitHub endpoint adapter',
      targetModelKey: 'free-github-models:openai/gpt-4.1',
      targetContextWindow: 128000,
      switchingFromModelKey: 'cli-claude:claude-sonnet-4-5'
    })

    expect(compiled.handoffState.goal).toContain('Build the auth and quota router')
    expect(compiled.handoffState.decisions).toContain(
      'Decision: Use node:sqlite in src/main/db/database.ts'
    )
    expect(compiled.handoffState.completedSteps).toContain(
      'Done: Created schema in src/main/db/schema.ts'
    )
    expect(compiled.handoffState.pendingSteps).toContain(
      'Pending: Add GitHub Models endpoint adapter'
    )
    expect(compiled.handoffState.activeArtifacts).toContain('RouterArchitecture.md (v2)')
    expect(compiled.handoffState.touchedFiles).toContain('src/main/db/database.ts')
    expect(compiled.handoffState.previousModels).toContain('cli-claude:claude-sonnet-4-5')

    // Should retrieve both the pinned Electron memory and FTS5-matched GitHub endpoint memory
    expect(compiled.retrievedMemories.length).toBeGreaterThanOrEqual(2)
    expect(compiled.systemContext).toContain('Thread Continuity Handoff')
    expect(compiled.handoffMarkdown).toContain('free-github-models:openai/gpt-4.1')
    expect(compiled.recentMessages).toHaveLength(2)
  })

  it('truncates older messages cleanly when target context budget is tight', () => {
    const thread = db.createThread({ title: 'Long Thread' })
    const longBody = 'x'.repeat(2000) // ~500 tokens per message

    for (let i = 1; i <= 10; i++) {
      db.appendMessage({
        threadId: thread.id,
        role: i % 2 === 1 ? 'user' : 'assistant',
        blocks: [{ type: 'text', text: `Turn ${i}: ${longBody}` }],
        createdAt: i * 1000
      })
    }

    const compiled = memoryEngine.compileContextForTarget({
      threadId: thread.id,
      currentPrompt: 'Continue from the last turn',
      targetModelKey: 'free-github-models:openai/gpt-4.1-mini',
      targetContextWindow: 2400, // 65% budget = 1560 tokens -> fits ~3 messages
      switchingFromModelKey: 'cli-codex:gpt-5'
    })

    expect(compiled.recentMessages.length).toBeLessThan(10)
    expect(compiled.recentMessages.length).toBeGreaterThanOrEqual(2)
    expect(compiled.omittedMessagesCount).toBe(10 - compiled.recentMessages.length)
    expect(compiled.systemContext).toContain('Omitted Earlier Turns:')
  })

  it('omits Thread Continuity Handoff on same-model continuation and never treats https URLs as Windows paths', () => {
    const thread = db.createThread({ title: 'tallest woman to ever live' })

    db.appendMessage({
      threadId: thread.id,
      role: 'user',
      blocks: [{ type: 'text', text: 'tallest woman to ever live' }],
      createdAt: 1000
    })

    db.appendMessage({
      threadId: thread.id,
      role: 'assistant',
      providerId: 'web-chatgpt',
      modelId: 'gpt-6-luna',
      blocks: [
        {
          type: 'text',
          text: [
            'Zeng Jinlian reached 246.3 cm.',
            '![Image](https://images.openai.com/static-rsc-4/abc_very_long_url_with_params?purpose=inline)',
            'Source: https://www.guinnessworldrecords.com/world-records/tallest-woman?utm_source=chatgpt.com',
            'Saved notes in src/main/db/database.ts and C:\\Users\\dev\\notes.md'
          ].join('\n\n')
        }
      ],
      createdAt: 2000
    })

    const sameModel = memoryEngine.compileContextForTarget({
      threadId: thread.id,
      currentPrompt: 'why is she so tall',
      targetModelKey: 'web-chatgpt:gpt-6-luna',
      targetContextWindow: 128000,
      switchingFromModelKey: null
    })

    expect(sameModel.systemContext).not.toContain('Thread Continuity Handoff')
    expect(sameModel.handoffState.touchedFiles).toContain('src/main/db/database.ts')
    expect(sameModel.handoffState.touchedFiles).toContain('C:\\Users\\dev\\notes.md')
    expect(sameModel.handoffState.touchedFiles.some((f) => f.includes('://'))).toBe(false)
    expect(sameModel.handoffMarkdown).not.toContain('![Image]')

    const modelSwitch = memoryEngine.compileContextForTarget({
      threadId: thread.id,
      currentPrompt: 'why is she so tall',
      targetModelKey: 'web-chatgpt:gpt-6.2-sol',
      targetContextWindow: 128000,
      switchingFromModelKey: 'web-chatgpt:gpt-6-luna'
    })

    expect(modelSwitch.systemContext).toContain('Thread Continuity Handoff')
    expect(modelSwitch.systemContext).not.toContain('s://images.openai.com')
  })
})
