import { create } from 'zustand'
import type {
  AppMode,
  AppSettings,
  ChatAttachment,
  CreateThreadInput,
  ProviderStatusInfo,
  RoutingProfile,
  SystemInfo,
  ThemeMode,
  ThreadRecord,
  WebSessionStatus,
  WebTabId
} from '@shared/types'

const DRAFT_STORAGE_KEY = 'switchboard:prompt-drafts:v1'

function isTemporaryDraftKey(key: string): boolean {
  return key === '__temp__' || key.startsWith('temp-')
}

function loadPersistedDrafts(): Record<string, string> {
  if (typeof window === 'undefined' || !window.localStorage) return {}
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object') return {}
    const result: Record<string, string> = {}
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (!isTemporaryDraftKey(k) && typeof v === 'string' && v.length > 0) {
        result[k] = v
      }
    }
    return result
  } catch {
    return {}
  }
}

function savePersistedDrafts(drafts: Record<string, string>): void {
  if (typeof window === 'undefined' || !window.localStorage) return
  try {
    const clean: Record<string, string> = {}
    for (const [k, v] of Object.entries(drafts)) {
      if (!isTemporaryDraftKey(k) && v.length > 0) {
        clean[k] = v
      }
    }
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(clean))
  } catch {
    // ignore storage quota errors
  }
}

interface AppState {
  systemInfo: SystemInfo | null
  settings: AppSettings
  threads: ThreadRecord[]
  providerStatuses: ProviderStatusInfo[]
  webSessionStatuses: WebSessionStatus[]
  requestedWebTab: WebTabId | null
  activeThreadId: string | null
  artifactsOpen: boolean
  settingsModalOpen: boolean
  memoryModalOpen: boolean
  temporaryChatActive: boolean
  temporarySessionId: string | null
  draftsByKey: Record<string, string>
  pendingAttachmentsByKey: Record<string, ChatAttachment[]>
  loading: boolean
  error: string | null
  initialize: () => Promise<void>
  refreshThreads: () => Promise<void>
  refreshProviderStatuses: () => Promise<void>
  refreshWebSessions: (loadIfNeeded?: boolean) => Promise<void>
  setWebSessionStatuses: (statuses: WebSessionStatus[]) => void
  openWebTab: (tabId: WebTabId) => Promise<void>
  clearRequestedWebTab: () => void
  setActiveMode: (mode: AppMode) => Promise<void>
  setDefaultRoutingProfile: (profile: RoutingProfile) => Promise<void>
  setTheme: (theme: ThemeMode) => Promise<void>
  toggleSidebar: () => Promise<void>
  setArtifactsOpen: (open: boolean) => void
  setSettingsModalOpen: (open: boolean) => void
  setMemoryModalOpen: (open: boolean) => void
  setPromptDraft: (key: string, text: string) => void
  setPendingAttachmentsForKey: (
    key: string,
    updater: ChatAttachment[] | ((prev: ChatAttachment[]) => ChatAttachment[])
  ) => void
  clearComposerKey: (key: string) => void
  startTemporaryChat: () => void
  exitTemporaryChat: () => void
  selectThread: (id: string) => void
  createThread: (input?: CreateThreadInput) => Promise<ThreadRecord | null>
  renameThread: (id: string, title: string) => Promise<void>
  deleteThread: (id: string) => Promise<void>
}

const DEFAULT_SETTINGS: AppSettings = {
  activeMode: 'chat',
  defaultRoutingProfile: 'smart_stretcher',
  sidebarCollapsed: false,
  theme: 'system'
}

export const useAppStore = create<AppState>((set, get) => ({
  systemInfo: null,
  settings: DEFAULT_SETTINGS,
  threads: [],
  providerStatuses: [],
  webSessionStatuses: [],
  requestedWebTab: null,
  activeThreadId: null,
  artifactsOpen: false,
  settingsModalOpen: false,
  memoryModalOpen: false,
  temporaryChatActive: false,
  temporarySessionId: null,
  draftsByKey: loadPersistedDrafts(),
  pendingAttachmentsByKey: {},
  loading: true,
  error: null,

  initialize: async () => {
    set({ loading: true, error: null })
    try {
      const [settings, threads, webSessionStatuses] = await Promise.all([
        window.switchboard.settings.getAll(),
        window.switchboard.threads.list(),
        window.switchboard.webTabs.getStatuses()
      ])
      const normalizedMode: AppMode = settings.activeMode === 'web_tabs' ? 'web_tabs' : 'chat'
      const normalizedSettings =
        normalizedMode === settings.activeMode
          ? settings
          : { ...settings, activeMode: normalizedMode }
      set({
        settings: normalizedSettings,
        threads,
        webSessionStatuses,
        activeThreadId: threads[0]?.id ?? null,
        loading: false
      })

      void Promise.all([
        window.switchboard.app.getSystemInfo(),
        window.switchboard.providers.getStatus()
      ])
        .then(([systemInfo, providerStatuses]) => {
          set({ systemInfo, providerStatuses })
        })
        .catch(() => {
          // ignore background diagnostic refresh errors
        })
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : 'Failed to initialize Switchboard'
      })
    }
  },

  refreshThreads: async () => {
    try {
      const threads = await window.switchboard.threads.list()
      set({ threads })
    } catch {
      // ignore transient refresh failure
    }
  },

  refreshProviderStatuses: async () => {
    try {
      const [providerStatuses, webSessionStatuses] = await Promise.all([
        window.switchboard.providers.getStatus(),
        window.switchboard.webTabs.getStatuses()
      ])
      set({ providerStatuses, webSessionStatuses })
    } catch {
      // ignore transient refresh failure
    }
  },

  refreshWebSessions: async (loadIfNeeded = false) => {
    try {
      const webSessionStatuses = await window.switchboard.webTabs.probeAll(loadIfNeeded)
      const providerStatuses = await window.switchboard.providers.getStatus()
      set({ webSessionStatuses, providerStatuses })
    } catch {
      // ignore transient probe failure
    }
  },

  setWebSessionStatuses: (webSessionStatuses: WebSessionStatus[]) => set({ webSessionStatuses }),

  openWebTab: async (tabId: WebTabId) => {
    set({ requestedWebTab: tabId })
    await get().setActiveMode('web_tabs')
  },

  clearRequestedWebTab: () => set({ requestedWebTab: null }),

  setActiveMode: async (mode: AppMode) => {
    const safeMode: AppMode = mode === 'web_tabs' ? 'web_tabs' : 'chat'
    set((state) => ({ settings: { ...state.settings, activeMode: safeMode } }))
    try {
      const updated = await window.switchboard.settings.set('activeMode', safeMode)
      set({ settings: updated })
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to update mode' })
    }
  },

  setDefaultRoutingProfile: async (profile: RoutingProfile) => {
    set((state) => ({ settings: { ...state.settings, defaultRoutingProfile: profile } }))
    try {
      const updated = await window.switchboard.settings.set('defaultRoutingProfile', profile)
      set({ settings: updated })
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to update routing profile' })
    }
  },

  setTheme: async (theme: ThemeMode) => {
    set((state) => ({ settings: { ...state.settings, theme } }))
    try {
      const updated = await window.switchboard.settings.set('theme', theme)
      set({ settings: updated })
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to update theme' })
    }
  },

  toggleSidebar: async () => {
    const next = !get().settings.sidebarCollapsed
    set((state) => ({ settings: { ...state.settings, sidebarCollapsed: next } }))
    try {
      const updated = await window.switchboard.settings.set('sidebarCollapsed', next)
      set({ settings: updated })
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to toggle sidebar' })
    }
  },

  setArtifactsOpen: (open: boolean) => set({ artifactsOpen: open }),
  setSettingsModalOpen: (open: boolean) => set({ settingsModalOpen: open }),
  setMemoryModalOpen: (open: boolean) => set({ memoryModalOpen: open }),
  setPromptDraft: (key: string, text: string) =>
    set((state) => {
      const next = { ...state.draftsByKey }
      if (text.length === 0) {
        delete next[key]
      } else {
        next[key] = text
      }
      if (!isTemporaryDraftKey(key)) {
        savePersistedDrafts(next)
      }
      return { draftsByKey: next }
    }),
  setPendingAttachmentsForKey: (
    key: string,
    updater: ChatAttachment[] | ((prev: ChatAttachment[]) => ChatAttachment[])
  ) =>
    set((state) => {
      const prev = state.pendingAttachmentsByKey[key] ?? []
      const resolved = typeof updater === 'function' ? updater(prev) : updater
      const next = { ...state.pendingAttachmentsByKey }
      if (resolved.length === 0) {
        delete next[key]
      } else {
        next[key] = resolved
      }
      return { pendingAttachmentsByKey: next }
    }),
  clearComposerKey: (key: string) =>
    set((state) => {
      const nextDrafts = { ...state.draftsByKey }
      delete nextDrafts[key]
      if (!isTemporaryDraftKey(key)) {
        savePersistedDrafts(nextDrafts)
      }
      const nextAtts = { ...state.pendingAttachmentsByKey }
      delete nextAtts[key]
      return { draftsByKey: nextDrafts, pendingAttachmentsByKey: nextAtts }
    }),
  startTemporaryChat: () => {
    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    set({
      temporaryChatActive: true,
      temporarySessionId: tempId
    })
    if (get().settings.activeMode !== 'chat') {
      void get().setActiveMode('chat')
    }
  },
  exitTemporaryChat: () =>
    set((state) => {
      const oldTempId = state.temporarySessionId
      if (!oldTempId) {
        return { temporaryChatActive: false, temporarySessionId: null }
      }
      const nextDrafts = { ...state.draftsByKey }
      delete nextDrafts[oldTempId]
      const nextAtts = { ...state.pendingAttachmentsByKey }
      delete nextAtts[oldTempId]
      return {
        temporaryChatActive: false,
        temporarySessionId: null,
        draftsByKey: nextDrafts,
        pendingAttachmentsByKey: nextAtts
      }
    }),
  selectThread: (id: string) =>
    set({
      activeThreadId: id,
      temporaryChatActive: false,
      temporarySessionId: null
    }),

  createThread: async (input?: CreateThreadInput) => {
    try {
      const created = await window.switchboard.threads.create(input)
      set((state) => ({
        threads: [created, ...state.threads],
        activeThreadId: created.id,
        temporaryChatActive: false,
        temporarySessionId: null
      }))
      return created
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to create thread' })
      return null
    }
  },

  renameThread: async (id: string, title: string) => {
    try {
      const updated = await window.switchboard.threads.rename({ id, title })
      set((state) => ({
        threads: state.threads
          .map((t) => (t.id === id ? updated : t))
          .sort((a, b) => b.updatedAt - a.updatedAt)
      }))
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to rename thread' })
    }
  },

  deleteThread: async (id: string) => {
    try {
      await window.switchboard.threads.delete(id)
      set((state) => {
        const remaining = state.threads.filter((t) => t.id !== id)
        const activeThreadId =
          state.activeThreadId === id ? (remaining[0]?.id ?? null) : state.activeThreadId
        const nextDrafts = { ...state.draftsByKey }
        delete nextDrafts[id]
        savePersistedDrafts(nextDrafts)
        const nextAtts = { ...state.pendingAttachmentsByKey }
        delete nextAtts[id]
        return {
          threads: remaining,
          activeThreadId,
          draftsByKey: nextDrafts,
          pendingAttachmentsByKey: nextAtts
        }
      })
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to delete thread' })
    }
  }
}))
