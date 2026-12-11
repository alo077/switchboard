import { useCallback, useEffect, useState } from 'react'
import { Brain, Pin, Plus, Search, X } from 'lucide-react'
import { AnimatedTrashIcon } from '@renderer/components/common/AnimatedTrashIcon'
import type { CompiledContext, MemoryRecord } from '@shared/types'
import { useAppStore } from '@renderer/stores/appStore'

export function MemoryModal(): React.JSX.Element | null {
  const { memoryModalOpen, setMemoryModalOpen, activeThreadId } = useAppStore()

  const [memories, setMemories] = useState<MemoryRecord[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [scopeFilter, setScopeFilter] = useState<'all' | 'global' | 'project' | 'thread'>('all')
  const [newContent, setNewContent] = useState('')
  const [newScope, setNewScope] = useState<'global' | 'project' | 'thread'>('global')
  const [newTags, setNewTags] = useState('')
  const [newPinned, setNewPinned] = useState(true)
  const [handoffPreview, setHandoffPreview] = useState<CompiledContext | null>(null)

  const loadMemories = useCallback(async () => {
    if (!memoryModalOpen) return
    const items = searchQuery.trim()
      ? await window.switchboard.memory.search(searchQuery.trim())
      : await window.switchboard.memory.list(scopeFilter === 'all' ? undefined : scopeFilter)
    setMemories(items)

    if (activeThreadId) {
      const compiled = await window.switchboard.memory.previewHandoff(
        activeThreadId,
        searchQuery.trim() || 'Continue active task',
        'cli-claude:claude-sonnet-5-5'
      )
      setHandoffPreview(compiled)
    } else {
      setHandoffPreview(null)
    }
  }, [memoryModalOpen, searchQuery, scopeFilter, activeThreadId])

  useEffect(() => {
    void loadMemories()
  }, [loadMemories])

  if (!memoryModalOpen) return null

  const handleAddMemory = async (): Promise<void> => {
    if (!newContent.trim()) return
    const tags = newTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
    await window.switchboard.memory.add({
      content: newContent.trim(),
      scope: newScope,
      tags,
      pinned: newPinned
    })
    setNewContent('')
    setNewTags('')
    await loadMemories()
  }

  const handleTogglePin = async (mem: MemoryRecord): Promise<void> => {
    await window.switchboard.memory.update(mem.id, { pinned: !mem.pinned })
    await loadMemories()
  }

  const handleDelete = async (id: string): Promise<void> => {
    await window.switchboard.memory.delete(id)
    await loadMemories()
  }

  return (
    <div className="sb-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="sb-modal-panel flex max-h-[85vh] w-full max-w-3xl flex-col rounded-2xl border border-subtle bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-subtle px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Brain className="h-5 w-5 text-accent" />
            <div>
              <h2 className="text-base font-semibold text-primary">
                Shared Cross-Provider Memory Pool
              </h2>
              <p className="text-xs text-muted">
                SQLite FTS5 memories &amp; Thread Continuity Handoff shared across every AI subscription
              </p>
            </div>
          </div>
          <button
            type="button"
            data-icon-anim="pop"
            onClick={() => setMemoryModalOpen(false)}
            className="sb-magnetic rounded-lg p-1.5 text-muted hover:bg-elevated hover:text-primary"
          >
            <X className="sb-icon h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5 text-xs">
          {/* Add Memory Form */}
          <div className="space-y-3 rounded-xl bg-app p-4 ring-1 ring-subtle">
            <div className="font-semibold text-primary">Add Shared Memory Fact</div>
            <textarea
              rows={2}
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="e.g., Always use TypeScript strict mode, node:sqlite, and Tailwind v4..."
              className="w-full rounded-lg bg-surface p-2.5 text-xs text-primary ring-1 ring-subtle outline-none focus:ring-accent"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={newScope}
                  onChange={(e) => setNewScope(e.target.value as 'global' | 'project' | 'thread')}
                  className="rounded-lg bg-surface px-2.5 py-1.5 text-primary ring-1 ring-subtle outline-none"
                >
                  <option value="global">Global</option>
                  <option value="project">Project</option>
                  <option value="thread">Thread</option>
                </select>
                <input
                  value={newTags}
                  onChange={(e) => setNewTags(e.target.value)}
                  placeholder="Tags (comma-separated)"
                  className="rounded-lg bg-surface px-2.5 py-1.5 text-primary ring-1 ring-subtle outline-none focus:ring-accent"
                />
                <label className="flex items-center gap-1.5 text-muted">
                  <input
                    type="checkbox"
                    checked={newPinned}
                    onChange={(e) => setNewPinned(e.target.checked)}
                    className="accent-accent"
                  />
                  Always inject (pinned)
                </label>
              </div>
              <button
                type="button"
                data-icon-anim="plus"
                onClick={() => void handleAddMemory()}
                disabled={!newContent.trim()}
                className="sb-magnetic inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 font-semibold text-on-accent hover:bg-accent-hover disabled:opacity-40"
              >
                <Plus className="sb-icon h-3.5 w-3.5" />
                Save Memory
              </button>
            </div>
          </div>

          {/* Search + List */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 rounded-lg bg-app px-3 py-1.5 ring-1 ring-subtle focus-within:ring-accent">
                <Search className="h-3.5 w-3.5 text-muted" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search memories via FTS5..."
                  className="w-60 bg-transparent text-xs text-primary outline-none"
                />
              </div>

              <div className="flex items-center gap-1">
                {(['all', 'global', 'project', 'thread'] as const).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => setScopeFilter(sc)}
                    className={`sb-magnetic rounded-md px-2.5 py-1 capitalize ${
                      scopeFilter === sc
                        ? 'bg-elevated text-primary'
                        : 'text-muted hover:text-primary'
                    }`}
                  >
                    {sc}
                  </button>
                ))}
              </div>
            </div>

            {memories.length === 0 ? (
              <div className="rounded-xl border border-dashed border-subtle p-6 text-center text-muted">
                No matching memories yet. Add facts above so every AI model shares your context.
              </div>
            ) : (
              <ul className="space-y-2">
                {memories.map((mem) => (
                  <li
                    key={mem.id}
                    className="sb-surface flex items-start justify-between gap-3 rounded-xl bg-app p-3 ring-1 ring-subtle"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="text-primary">{mem.content}</p>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-muted">
                        <span className="rounded bg-elevated px-1.5 py-0.5 uppercase">
                          {mem.scope}
                        </span>
                        {mem.tags.map((tag) => (
                          <span key={tag} className="rounded bg-surface px-1.5 py-0.5 ring-1 ring-subtle/60">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        data-icon-anim="pop"
                        onClick={() => void handleTogglePin(mem)}
                        className={`sb-magnetic rounded p-1.5 ${
                          mem.pinned
                            ? 'bg-accent/15 text-accent'
                            : 'text-muted hover:bg-elevated'
                        }`}
                        title={mem.pinned ? 'Unpin memory' : 'Pin memory'}
                      >
                        <Pin className="sb-icon h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(mem.id)}
                        className="sb-trash-btn sb-magnetic rounded p-1.5 text-muted hover:bg-red-500/20 hover:text-red-600 dark:hover:text-red-300"
                        title="Delete memory"
                      >
                        <AnimatedTrashIcon className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Handoff Preview */}
          {handoffPreview && (
            <div className="space-y-2 rounded-xl bg-app p-4 ring-1 ring-subtle">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-primary">
                  Active Thread Handoff Continuity Packet
                </span>
                <span className="font-mono text-[11px] text-muted">
                  ~{handoffPreview.estimatedTokens} tokens
                </span>
              </div>
              <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-sidebar p-3 font-mono text-[11px] text-muted">
                {handoffPreview.handoffMarkdown}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
