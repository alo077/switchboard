import {
  Globe,
  MessageSquare,
  Monitor,
  Moon,
  PanelLeft,
  PanelRight,
  Sun
} from 'lucide-react'
import type { AppMode, ThemeMode } from '@shared/types'
import { AnimatedGhostIcon } from '@renderer/components/common/AnimatedGhostIcon'
import { useAppStore } from '@renderer/stores/appStore'
import { setThemeTransitionOrigin } from '@renderer/utils/themeTransition'

const MODES: Array<{ id: AppMode; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'web_tabs', label: 'Web Tabs', icon: Globe }
]

const THEMES: Array<{
  id: ThemeMode
  label: string
  icon: React.ComponentType<{ className?: string }>
}> = [
  { id: 'light', label: 'Light theme', icon: Sun },
  { id: 'system', label: 'System theme', icon: Monitor },
  { id: 'dark', label: 'Dark theme', icon: Moon }
]

export function TopBar(): React.JSX.Element {
  const {
    settings,
    threads,
    activeThreadId,
    artifactsOpen,
    temporaryChatActive,
    setActiveMode,
    setTheme,
    toggleSidebar,
    setArtifactsOpen
  } = useAppStore()

  const activeThread = threads.find((t) => t.id === activeThreadId) ?? null

  const isWebTabs = settings.activeMode === 'web_tabs'
  const themeIndex = settings.theme === 'light' ? 0 : settings.theme === 'system' ? 1 : 2

  return (
    <header className="grid h-13 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-subtle bg-app px-4 transition-colors duration-200">
      {/* Left: Sidebar Toggle + Thread Title */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          data-icon-anim="nudge-left"
          onClick={() => void toggleSidebar()}
          className="sb-surface sb-magnetic shrink-0 rounded-lg p-1.5 text-muted hover:bg-surface hover:text-primary"
          title="Toggle Sidebar (Ctrl+B)"
        >
          <PanelLeft className="sb-icon h-4 w-4" />
        </button>

        <div className="min-w-0 truncate text-sm font-medium text-primary">
          {isWebTabs ? (
            'Web Tabs'
          ) : temporaryChatActive ? (
            <span className="inline-flex items-center gap-1.5 text-accent">
              <AnimatedGhostIcon className="h-4 w-4 shrink-0" />
              <span>Temporary Chat</span>
            </span>
          ) : (
            (activeThread?.title ?? 'Switchboard Workspace')
          )}
        </div>
      </div>

      {/* Center: Fixed-width Segmented Mode Switcher with Sliding Pill */}
      <nav
        aria-label="Workspace Views"
        className="relative grid w-[224px] shrink-0 grid-cols-2 rounded-xl bg-sidebar p-1 ring-1 ring-subtle"
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-lg bg-elevated shadow-sm ring-1 ring-strong/80 transition-transform duration-300 ease-[cubic-bezier(0.34,1.32,0.64,1)] ${
            isWebTabs ? 'translate-x-full' : 'translate-x-0'
          }`}
        />
        {MODES.map((mode) => {
          const Icon = mode.icon
          const active = mode.id === (isWebTabs ? 'web_tabs' : 'chat')
          return (
            <button
              key={mode.id}
              type="button"
              data-icon-anim="pop"
              onClick={() => void setActiveMode(mode.id)}
              className={`sb-magnetic relative z-10 flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium ${
                active ? 'text-primary' : 'text-muted hover:text-primary'
              }`}
            >
              <Icon
                className={`sb-icon h-3.5 w-3.5 transition-colors duration-200 ${
                  active ? 'text-accent' : ''
                }`}
              />
              <span>{mode.label}</span>
            </button>
          )
        })}
      </nav>

      {/* Right: Artifacts Toggle + Theme Switcher */}
      <div className="flex items-center justify-end gap-2">
        {!isWebTabs && (
          <button
            type="button"
            data-icon-anim="nudge-right"
            onClick={() => setArtifactsOpen(!artifactsOpen)}
            className={`sb-surface sb-magnetic flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium ring-1 ${
              artifactsOpen
                ? 'bg-accent/15 text-accent ring-accent/40'
                : 'bg-surface text-muted ring-subtle hover:text-primary'
            }`}
          >
            <PanelRight className="sb-icon h-3.5 w-3.5" />
            <span>Artifacts</span>
          </button>
        )}

        <div
          role="group"
          aria-label="Color Theme"
          className="relative grid w-[96px] shrink-0 grid-cols-3 rounded-xl bg-sidebar p-1 ring-1 ring-subtle"
        >
          <span
            aria-hidden="true"
            style={{ transform: `translateX(${themeIndex * 100}%)` }}
            className="pointer-events-none absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/3)] rounded-lg bg-elevated shadow-sm ring-1 ring-strong/80 transition-transform duration-300 ease-[cubic-bezier(0.34,1.32,0.64,1)]"
          />
          {THEMES.map((item) => {
            const Icon = item.icon
            const active = settings.theme === item.id
            return (
              <button
                key={item.id}
                type="button"
                data-icon-anim="pop"
                onClick={(e) => {
                  setThemeTransitionOrigin(e.clientX, e.clientY)
                  void setTheme(item.id)
                }}
                title={item.label}
                aria-label={item.label}
                aria-pressed={active}
                className={`sb-magnetic relative z-10 flex items-center justify-center rounded-lg py-1 ${
                  active ? 'text-accent' : 'text-muted hover:text-primary'
                }`}
              >
                <Icon className="sb-icon h-3.5 w-3.5" />
              </button>
            )
          })}
        </div>
      </div>
    </header>
  )
}
