import { Suspense, lazy, useEffect, useRef } from 'react'
import { Sidebar } from '@renderer/components/layout/Sidebar'
import { TopBar } from '@renderer/components/layout/TopBar'
import { ChatView } from '@renderer/components/views/ChatView'
import { useAppStore } from '@renderer/stores/appStore'
import { initCursorMotion } from '@renderer/utils/cursorMotion'
import { applyThemeWithTransition } from '@renderer/utils/themeTransition'

const WebTabsView = lazy(() =>
  import('@renderer/components/views/WebTabsView').then((m) => ({ default: m.WebTabsView }))
)
const SettingsModal = lazy(() =>
  import('@renderer/components/modals/SettingsModal').then((m) => ({ default: m.SettingsModal }))
)
const MemoryModal = lazy(() =>
  import('@renderer/components/modals/MemoryModal').then((m) => ({ default: m.MemoryModal }))
)

export function App(): React.JSX.Element {
  const {
    settings,
    settingsModalOpen,
    memoryModalOpen,
    loading,
    error,
    initialize,
    createThread,
    toggleSidebar,
    setWebSessionStatuses,
    refreshProviderStatuses
  } = useAppStore()
  const readyTabsSigRef = useRef<string>('')
  const hasAppliedThemeRef = useRef(false)
  const activeModeRef = useRef(settings.activeMode)
  activeModeRef.current = settings.activeMode

  useEffect(() => {
    void initialize()
  }, [initialize])

  useEffect(() => {
    return initCursorMotion()
  }, [])

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const applyTheme = (): void => {
      const resolved =
        settings.theme === 'system' ? (media.matches ? 'dark' : 'light') : settings.theme
      const canAnimate = hasAppliedThemeRef.current && activeModeRef.current !== 'web_tabs'
      applyThemeWithTransition(resolved, canAnimate)
      hasAppliedThemeRef.current = true
    }
    applyTheme()
    media.addEventListener('change', applyTheme)
    return () => media.removeEventListener('change', applyTheme)
  }, [settings.theme])

  useEffect(() => {
    const unsubscribe = window.switchboard.webTabs.onStatusChanged((statuses) => {
      setWebSessionStatuses(statuses)
      const readySig = statuses
        .filter((s) => s.state === 'ready')
        .map((s) => `${s.tabId}:${s.detectedModel ?? ''}`)
        .sort()
        .join('|')
      if (readySig !== readyTabsSigRef.current) {
        readyTabsSigRef.current = readySig
        void refreshProviderStatuses()
      }
    })
    return unsubscribe
  }, [setWebSessionStatuses, refreshProviderStatuses])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault()
        void createThread({ mode: 'chat' })
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault()
        void toggleSidebar()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [createThread, toggleSidebar])

  return (
    <div className="sb-ambient-root flex h-screen w-screen overflow-hidden bg-app text-primary">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />

        {error && (
          <div className="border-b border-red-500/30 bg-red-500/10 px-4 py-2 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex flex-1 items-center justify-center text-sm text-muted">
            Initializing Switchboard SQLite workspace...
          </div>
        ) : (
          <div
            key={settings.activeMode === 'web_tabs' ? 'web_tabs' : 'chat'}
            className="sb-view-enter flex min-h-0 flex-1 flex-col"
          >
            <Suspense fallback={null}>
              {settings.activeMode === 'web_tabs' ? <WebTabsView /> : <ChatView />}
            </Suspense>
          </div>
        )}
      </div>

      {settingsModalOpen && (
        <Suspense fallback={null}>
          <SettingsModal />
        </Suspense>
      )}
      {memoryModalOpen && (
        <Suspense fallback={null}>
          <MemoryModal />
        </Suspense>
      )}
    </div>
  )
}

export default App
