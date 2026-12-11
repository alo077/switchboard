import { useState, type KeyboardEvent } from 'react'
import {
  Brain,
  Check,
  Cpu,
  MessageSquare,
  Plus,
  Settings,
  X
} from 'lucide-react'
import { AnimatedGhostIcon } from '@renderer/components/common/AnimatedGhostIcon'
import { AnimatedPenIcon } from '@renderer/components/common/AnimatedPenIcon'
import { AnimatedTrashIcon } from '@renderer/components/common/AnimatedTrashIcon'
import { useAppStore } from '@renderer/stores/appStore'

const PROFILE_LABELS: Record<string, string> = {
  smart_stretcher: 'Smart Quota Stretcher',
  max_intelligence: 'Max Intelligence',
  fastest: 'Fastest Response',
  manual_pin: 'Manual Pin'
}

export function Sidebar(): React.JSX.Element {
  const {
    threads,
    activeThreadId,
    temporaryChatActive,
    settings,
    systemInfo,
    selectThread,
    createThread,
    renameThread,
    deleteThread,
    startTemporaryChat,
    setActiveMode,
    setSettingsModalOpen,
    setMemoryModalOpen
  } = useAppStore()

  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftTitle, setDraftTitle] = useState('')

  const startEditing = (id: string, currentTitle: string): void => {
    setEditingId(id)
    setDraftTitle(currentTitle)
  }

  const commitEdit = async (): Promise<void> => {
    if (editingId && draftTitle.trim()) {
      await renameThread(editingId, draftTitle.trim())
    }
    setEditingId(null)
    setDraftTitle('')
  }

  const handleEditKeyDown = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'Enter') {
      void commitEdit()
    } else if (e.key === 'Escape') {
      setEditingId(null)
      setDraftTitle('')
    }
  }

  const handleNewChat = async (): Promise<void> => {
    await createThread({ mode: 'chat' })
    if (settings.activeMode !== 'chat') {
      await setActiveMode('chat')
    }
  }

  const installedCliCount = systemInfo?.detectedClis.filter((c) => c.installed).length ?? 0

  return (
    <aside
      aria-hidden={settings.sidebarCollapsed}
      className={`shrink-0 overflow-hidden bg-sidebar transition-[width,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        settings.sidebarCollapsed
          ? 'pointer-events-none w-0 border-r-0 opacity-0'
          : 'w-64 border-r border-subtle opacity-100'
      }`}
    >
      <div className="flex h-full w-64 flex-col">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent/15 text-accent ring-1 ring-accent/30">
            <Cpu className="h-4 w-4" />
          </div>
          <div className="text-sm font-semibold tracking-tight text-primary">Switchboard</div>
        </div>
      </div>

      {/* New Thread & Temporary Chat Row */}
      <div className="flex items-center gap-1.5 px-3 pb-3">
        <button
          type="button"
          data-icon-anim="plus"
          onClick={() => void handleNewChat()}
          className="sb-surface sb-magnetic flex flex-1 items-center justify-center gap-2 rounded-lg bg-surface px-3 py-2 text-sm font-medium text-primary ring-1 ring-subtle hover:bg-elevated hover:ring-strong"
        >
          <Plus className="sb-icon h-4 w-4 text-accent" />
          <span>New Chat</span>
        </button>
        <button
          type="button"
          data-icon-anim="pop"
          onClick={startTemporaryChat}
          title="Temporary / Incognito Chat (Not saved to history or memory)"
          aria-label="Start Temporary Chat"
          aria-pressed={temporaryChatActive}
          className={`sb-ghost-btn sb-surface sb-magnetic flex shrink-0 items-center justify-center rounded-lg p-2 ring-1 transition-colors ${
            temporaryChatActive
              ? 'bg-accent/15 text-accent ring-accent/50'
              : 'bg-surface text-muted ring-subtle hover:bg-elevated hover:text-primary'
          }`}
        >
          <AnimatedGhostIcon className="h-4 w-4" />
        </button>
      </div>

      {/* Thread List */}
      <div className="flex-1 overflow-y-auto px-2 py-1">
        <div className="px-2 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-muted">
          Conversations ({threads.length})
        </div>

        {threads.length === 0 ? (
          <div className="mx-2 rounded-lg border border-dashed border-subtle px-3 py-4 text-center text-xs text-muted">
            No threads yet. Click <span className="text-primary">New Chat</span> or press{' '}
            <kbd className="rounded bg-elevated px-1 py-0.5 text-[10px]">Ctrl+N</kbd>.
          </div>
        ) : (
          <ul className="space-y-0.5">
            {threads.map((thread) => {
              const isActive = !temporaryChatActive && thread.id === activeThreadId
              const isEditing = editingId === thread.id

              return (
                <li
                  key={thread.id}
                  className={`sb-surface group flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors duration-150 ${
                    isActive
                      ? 'bg-elevated text-primary'
                      : 'text-muted hover:bg-surface hover:text-primary'
                  }`}
                >
                  <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-75" />

                  {isEditing ? (
                    <div className="flex flex-1 items-center gap-1">
                      <input
                        autoFocus
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        onKeyDown={handleEditKeyDown}
                        className="w-full rounded bg-sidebar px-1.5 py-0.5 text-xs text-primary outline-none ring-1 ring-accent"
                      />
                      <button
                        type="button"
                        data-icon-anim="pop"
                        onClick={() => void commitEdit()}
                        className="sb-magnetic text-emerald-600 hover:text-emerald-500 dark:text-emerald-400 dark:hover:text-emerald-300"
                        title="Save title"
                      >
                        <Check className="sb-icon h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        data-icon-anim="pop"
                        onClick={() => setEditingId(null)}
                        className="sb-magnetic text-muted hover:text-primary"
                        title="Cancel"
                      >
                        <X className="sb-icon h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          selectThread(thread.id)
                          if (settings.activeMode !== 'chat') {
                            void setActiveMode('chat')
                          }
                        }}
                        className="flex-1 truncate text-left text-[13px]"
                        title={thread.title}
                      >
                        {thread.title}
                      </button>
                      <div className="flex translate-x-1 items-center gap-1 opacity-0 transition-all duration-150 group-hover:translate-x-0 group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => startEditing(thread.id, thread.title)}
                          className="sb-pen-btn sb-magnetic rounded p-1 text-muted hover:bg-subtle hover:text-primary"
                          title="Rename thread"
                        >
                          <AnimatedPenIcon className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteThread(thread.id)}
                          className="sb-trash-btn sb-magnetic rounded p-1 text-muted hover:bg-red-500/20 hover:text-red-600 dark:hover:text-red-300"
                          title="Delete thread"
                        >
                          <AnimatedTrashIcon className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {/* Bottom Quota Summary, Shared Memory & Settings */}
      <div className="space-y-1.5 border-t border-subtle p-3">
        <div className="sb-surface w-full rounded-lg bg-surface px-3 py-2 text-left ring-1 ring-subtle">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-primary">
            <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
            <span className="truncate">
              {PROFILE_LABELS[settings.defaultRoutingProfile] ?? 'Smart Quota Stretcher'}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-muted">
            {installedCliCount} local CLI{installedCliCount === 1 ? '' : 's'} detected • SQLite v
            {systemInfo?.schemaVersion ?? 1}
          </div>
        </div>

        <button
          type="button"
          data-icon-anim="pop"
          onClick={() => setMemoryModalOpen(true)}
          className="sb-surface sb-magnetic flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-muted hover:bg-surface hover:text-primary"
        >
          <Brain className="sb-icon h-4 w-4 text-accent" />
          <span>Shared Memory Pool</span>
        </button>

        <button
          type="button"
          data-icon-anim="spin-gear"
          onClick={() => setSettingsModalOpen(true)}
          className="sb-surface sb-magnetic flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-muted hover:bg-surface hover:text-primary"
        >
          <Settings className="sb-icon h-4 w-4" />
          <span>System Diagnostics & Settings</span>
        </button>
      </div>
      </div>
    </aside>
  )
}
