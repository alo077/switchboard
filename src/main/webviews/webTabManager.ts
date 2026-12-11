import { randomUUID } from 'node:crypto'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { BrowserWindow, WebContentsView, clipboard, nativeImage, session, shell } from 'electron'
import { IPC_CHANNELS } from '@shared/ipc'
import type {
  ChatAttachment,
  DiscoveredWebModel,
  WebSessionStatus,
  WebTabId,
  WebTabLayoutInput,
  WebTabState
} from '@shared/types'
import type { ArtificialAnalysisService } from '../artificial-analysis/aaService'
import type { SwitchboardDatabase } from '../db/database'
import {
  buildDiscoverModelsScript,
  buildProbeScript,
  cleanModelLabel,
  parseDiscoveredModelOption,
  type RawMenuOption,
  SITE_DOM_PROFILES,
  type WebDomProbeResult,
  type WebModelDiscoveryResult
} from '../providers/web/siteProfiles'
import {
  resolveDisplayedLabelToDiscovered,
  syncDiscoveredWebModels
} from '../providers/web/webModelSync'
import type {
  WebTabBridgeDriver,
  WebTabThreadBinding
} from '../providers/web/webSessionAdapter'
import {
  isAllowedAuthPopupUrl,
  isPrimaryProviderHost,
  isProviderLogoutUrl,
  rewriteGoogleOAuthForAccountSelection
} from './authUrlPolicy'

export {
  isAllowedAuthPopupUrl,
  isPrimaryProviderHost,
  isProviderLogoutUrl,
  rewriteGoogleOAuthForAccountSelection
}

interface TabConfig {
  url: string
  displayName: string
  partition: string
}

const TAB_CONFIGS: Record<WebTabId, TabConfig> = {
  'web-claude': {
    url: 'https://claude.ai',
    displayName: 'Claude.ai',
    partition: 'persist:web-claude'
  },
  'web-chatgpt': {
    url: 'https://chatgpt.com',
    displayName: 'ChatGPT Web',
    partition: 'persist:web-chatgpt'
  },
  'web-gemini': {
    url: 'https://gemini.google.com',
    displayName: 'Gemini Web',
    partition: 'persist:web-gemini'
  }
}

const ALL_TAB_IDS: WebTabId[] = ['web-claude', 'web-chatgpt', 'web-gemini']

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (err) => {
        clearTimeout(timer)
        reject(err)
      }
    )
  })
}
const KNOWN_CONNECTED_SETTING_KEY = 'webTabs:knownConnected'

export class WebTabManager implements WebTabBridgeDriver {
  private win: BrowserWindow | null = null
  private readonly views = new Map<WebTabId, WebContentsView>()
  private activeTabId: WebTabId = 'web-claude'
  private visible = false
  private attachedTabId: WebTabId | null = null
  private readonly offscreenAttached = new Set<WebTabId>()
  private readonly activeBridgeTabs = new Set<WebTabId>()
  private readonly statusCache = new Map<WebTabId, WebSessionStatus>()
  private readonly tabLocks = new Map<WebTabId, Promise<void>>()
  private readonly threadBindings = new Map<WebTabId, WebTabThreadBinding>()
  private readonly probeTimers = new Map<WebTabId, ReturnType<typeof setTimeout>>()
  private readonly failedRetryTabs = new Set<WebTabId>()
  private readonly discoveredModels = new Map<WebTabId, DiscoveredWebModel[]>()
  private readonly discoveredAliases = new Map<WebTabId, Record<string, string[]>>()
  private readonly autoDiscoveredTabs = new Set<WebTabId>()
  private readonly configuredSessions = new Set<string>()
  private readonly activeAuthPopups = new Map<WebTabId, number>()
  private readonly pendingOAuthCleanupTabs = new Set<WebTabId>()
  private readonly clearedOAuthWhileLoggedOut = new Set<WebTabId>()

  constructor(
    private readonly db?: SwitchboardDatabase,
    private readonly aaService?: ArtificialAnalysisService
  ) {
    for (const tabId of ALL_TAB_IDS) {
      const cfg = TAB_CONFIGS[tabId]
      this.statusCache.set(tabId, {
        tabId,
        displayName: cfg.displayName,
        url: cfg.url,
        loaded: false,
        state: 'not_loaded',
        detectedModel: null,
        availableModels: [],
        statusMessage: 'Not loaded yet — open Web Tabs to sign in or click Reconnect',
        checkedAt: 0
      })
    }

    if (this.db) {
      for (const provider of this.db.listProviders()) {
        if (
          provider.id === 'web-claude' ||
          provider.id === 'web-chatgpt' ||
          provider.id === 'web-gemini'
        ) {
          try {
            const parsed = JSON.parse(provider.configJson) as {
              discoveredAliases?: Record<string, string[]>
            }
            if (parsed.discoveredAliases && typeof parsed.discoveredAliases === 'object') {
              this.discoveredAliases.set(provider.id, parsed.discoveredAliases)
            }
          } catch {
            // ignore invalid JSON
          }
        }
      }
    }
  }

  attachWindow(win: BrowserWindow): void {
    this.win = win
    for (const [tabId, view] of this.views.entries()) {
      this.ensureOffscreenAttached(tabId, view)
    }
  }

  private ensureOffscreenAttached(tabId: WebTabId, view: WebContentsView): void {
    if (!this.win || this.attachedTabId === tabId || this.offscreenAttached.has(tabId)) {
      return
    }
    try {
      this.win.contentView.addChildView(view)
      view.setBounds({ x: -12000, y: -12000, width: 1280, height: 860 })
      this.offscreenAttached.add(tabId)
    } catch {
      // ignore if window is tearing down
    }
  }

  private getKnownConnectedTabs(): WebTabId[] {
    if (!this.db) return []
    const raw = this.db.getRawAppSetting(KNOWN_CONNECTED_SETTING_KEY)
    if (!raw) return []
    try {
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed)) return []
      return parsed.filter(
        (id): id is WebTabId =>
          id === 'web-claude' || id === 'web-chatgpt' || id === 'web-gemini'
      )
    } catch {
      return []
    }
  }

  private markKnownConnected(tabId: WebTabId): void {
    if (!this.db) return
    const existing = new Set(this.getKnownConnectedTabs())
    if (!existing.has(tabId)) {
      existing.add(tabId)
      this.db.setRawAppSetting(KNOWN_CONNECTED_SETTING_KEY, JSON.stringify([...existing]))
    }
    for (const model of this.db.listProviderModels()) {
      if (model.providerId === tabId && model.status === 'unauthenticated') {
        this.db.updateProviderModelHealth(model.modelKey, 'healthy', null)
      }
    }
  }

  private removeKnownConnected(tabId: WebTabId): void {
    if (!this.db) return
    const existing = this.getKnownConnectedTabs()
    if (!existing.includes(tabId)) return
    const updated = existing.filter((id) => id !== tabId)
    this.db.setRawAppSetting(KNOWN_CONNECTED_SETTING_KEY, JSON.stringify(updated))
  }

  private configurePartitionOAuthInterception(partition: string): void {
    if (this.configuredSessions.has(partition)) return
    this.configuredSessions.add(partition)

    const tabSession = session.fromPartition(partition)
    tabSession.webRequest.onBeforeRequest(
      {
        urls: [
          'https://accounts.google.com/o/oauth2/*',
          'https://accounts.google.com/signin/oauth*'
        ]
      },
      (details, callback) => {
        if (
          details.method === 'GET' &&
          (details.resourceType === 'mainFrame' || details.resourceType === 'subFrame')
        ) {
          const rewritten = rewriteGoogleOAuthForAccountSelection(details.url)
          if (rewritten && rewritten !== details.url) {
            callback({ redirectURL: rewritten })
            return
          }
        }
        callback({})
      }
    )
  }

  private async clearStaleOAuthSession(tabId: WebTabId): Promise<void> {
    if ((this.activeAuthPopups.get(tabId) ?? 0) > 0) {
      return
    }
    const cfg = TAB_CONFIGS[tabId]
    const tabSession = session.fromPartition(cfg.partition)

    const targetDomains =
      tabId === 'web-chatgpt'
        ? [
            'google.com',
            'googleusercontent.com',
            'auth.openai.com',
            'auth0.openai.com',
            'auth.chatgpt.com',
            'openai.com'
          ]
        : ['google.com', 'googleusercontent.com']

    const targetOrigins =
      tabId === 'web-chatgpt'
        ? [
            'https://accounts.google.com',
            'https://auth.openai.com',
            'https://auth0.openai.com'
          ]
        : ['https://accounts.google.com']

    try {
      const cookies = await tabSession.cookies.get({})
      for (const cookie of cookies) {
        const domain = (cookie.domain ?? '').replace(/^\./, '').toLowerCase()
        if (!domain) continue
        const matches = targetDomains.some(
          (target) => domain === target || domain.endsWith(`.${target}`)
        )
        if (!matches) continue
        const cookieUrl = `${cookie.secure ? 'https' : 'http'}://${domain}${cookie.path || '/'}`
        await tabSession.cookies.remove(cookieUrl, cookie.name).catch(() => {})
      }
      for (const origin of targetOrigins) {
        await tabSession.clearStorageData({ origin }).catch(() => {})
      }
      await tabSession.cookies.flushStore().catch(() => {})
    } catch {
      // ignore transient cookie store errors
    }
  }

  private scheduleProbe(tabId: WebTabId, delayMs = 600): void {
    const prev = this.probeTimers.get(tabId)
    if (prev) clearTimeout(prev)
    const timer = setTimeout(() => {
      this.probeTimers.delete(tabId)
      void this.probeTab(tabId, false).catch(() => {})
    }, delayMs)
    this.probeTimers.set(tabId, timer)
  }

  private getOrCreateView(tabId: WebTabId): WebContentsView {
    const existing = this.views.get(tabId)
    if (existing) return existing

    const cfg = TAB_CONFIGS[tabId]
    this.configurePartitionOAuthInterception(cfg.partition)
    const view = new WebContentsView({
      webPreferences: {
        partition: cfg.partition,
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        backgroundThrottling: false
      }
    })

    // Allow OAuth/SSO popups inside the same persistent session partition so window.opener & cookies work
    view.webContents.setWindowOpenHandler(({ url }) => {
      if (isAllowedAuthPopupUrl(url)) {
        return {
          action: 'allow',
          overrideBrowserWindowOptions: {
            width: 540,
            height: 700,
            autoHideMenuBar: true,
            parent: this.win ?? undefined,
            webPreferences: {
              partition: cfg.partition,
              contextIsolation: true,
              nodeIntegration: false,
              sandbox: true
            }
          }
        }
      }

      if (url.startsWith('https://')) {
        void shell.openExternal(url)
      }
      return { action: 'deny' }
    })

    view.webContents.on('did-create-window', (childWin) => {
      this.activeAuthPopups.set(tabId, (this.activeAuthPopups.get(tabId) ?? 0) + 1)
      childWin.once('closed', () => {
        const current = this.activeAuthPopups.get(tabId) ?? 0
        this.activeAuthPopups.set(tabId, Math.max(0, current - 1))
      })
    })

    const handlePossibleLogout = (navUrl: string): void => {
      if (!isProviderLogoutUrl(tabId, navUrl)) return
      this.pendingOAuthCleanupTabs.add(tabId)
      this.clearedOAuthWhileLoggedOut.delete(tabId)
      this.threadBindings.delete(tabId)
      this.autoDiscoveredTabs.delete(tabId)
    }

    view.webContents.on('did-navigate', (_event, url) => {
      handlePossibleLogout(url)
    })
    view.webContents.on('did-redirect-navigation', (_event, url) => {
      handlePossibleLogout(url)
    })

    view.webContents.on('did-finish-load', () => {
      const currentUrl = view.webContents.getURL()
      if (
        this.pendingOAuthCleanupTabs.has(tabId) &&
        !/\/logout\b|\/api\/auth\/signout|\/signout/i.test(currentUrl)
      ) {
        this.pendingOAuthCleanupTabs.delete(tabId)
        this.clearedOAuthWhileLoggedOut.add(tabId)
        void this.clearStaleOAuthSession(tabId)
      }
      this.scheduleProbe(tabId, 700)
    })
    view.webContents.on('did-navigate-in-page', () => {
      this.scheduleProbe(tabId, 450)
    })
    view.webContents.on('did-fail-load', (_event, errorCode, _errorDesc, _validatedUrl, isMainFrame) => {
      if (!isMainFrame || errorCode === -3 || this.failedRetryTabs.has(tabId)) {
        return
      }
      this.failedRetryTabs.add(tabId)
      setTimeout(() => {
        if (!view.webContents.isDestroyed()) {
          void view.webContents.loadURL(cfg.url)
        }
      }, 2000)
    })

    this.views.set(tabId, view)
    this.ensureOffscreenAttached(tabId, view)
    void view.webContents.loadURL(cfg.url)
    return view
  }

  private async waitForMainFrameLoad(
    view: WebContentsView,
    timeoutMs = 15_000,
    forceWait = false
  ): Promise<void> {
    const currentUrl = view.webContents.getURL()
    if (
      !forceWait &&
      !view.webContents.isLoadingMainFrame() &&
      Boolean(currentUrl) &&
      currentUrl !== 'about:blank'
    ) {
      return
    }
    await new Promise<void>((resolve) => {
      let settled = false
      const finish = (): void => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        view.webContents.removeListener('did-finish-load', finish)
        view.webContents.removeListener('did-fail-load', finish)
        resolve()
      }
      const timer = setTimeout(finish, timeoutMs)
      view.webContents.once('did-finish-load', finish)
      view.webContents.once('did-fail-load', finish)
    })
  }

  private detachVisibleOrMoveOffscreen(): void {
    if (!this.win || !this.attachedTabId) return
    const currentView = this.views.get(this.attachedTabId)
    if (currentView && !currentView.webContents.isDestroyed()) {
      currentView.setBounds({ x: -12000, y: -12000, width: 1280, height: 860 })
      this.offscreenAttached.add(this.attachedTabId)
    }
    this.attachedTabId = null
  }

  setLayout(input: WebTabLayoutInput): WebTabState {
    this.activeTabId = input.activeTabId
    this.visible = input.visible

    if (!this.win) {
      return this.getState()
    }

    if (!input.visible || !input.bounds || input.bounds.width < 10 || input.bounds.height < 10) {
      this.detachVisibleOrMoveOffscreen()
      return this.getState()
    }

    const view = this.getOrCreateView(input.activeTabId)
    if (this.attachedTabId !== input.activeTabId) {
      this.detachVisibleOrMoveOffscreen()
      if (this.offscreenAttached.has(input.activeTabId)) {
        this.offscreenAttached.delete(input.activeTabId)
      } else {
        this.win.contentView.addChildView(view)
      }
      this.attachedTabId = input.activeTabId
    }

    view.setBounds({
      x: Math.round(input.bounds.x),
      y: Math.round(input.bounds.y),
      width: Math.round(input.bounds.width),
      height: Math.round(input.bounds.height)
    })

    this.scheduleProbe(input.activeTabId, 500)
    return this.getState()
  }

  navigate(tabId: WebTabId, action: 'back' | 'forward' | 'reload' | 'home'): WebTabState {
    const view = this.getOrCreateView(tabId)
    const wc = view.webContents

    if (action === 'back' && wc.navigationHistory.canGoBack()) {
      wc.navigationHistory.goBack()
    } else if (action === 'forward' && wc.navigationHistory.canGoForward()) {
      wc.navigationHistory.goForward()
    } else if (action === 'reload') {
      wc.reload()
    } else if (action === 'home') {
      void wc.loadURL(TAB_CONFIGS[tabId].url)
    }

    return this.getState()
  }

  loadUrl(tabId: WebTabId, rawUrl: string): WebTabState {
    const parsed = new URL(rawUrl.trim())
    if (parsed.protocol !== 'https:') {
      throw new Error('Only https:// URLs are allowed in Web Tabs')
    }
    const view = this.getOrCreateView(tabId)
    void view.webContents.loadURL(parsed.toString())
    return this.getState()
  }

  async clearSession(tabId: WebTabId): Promise<WebTabState> {
    const cfg = TAB_CONFIGS[tabId]
    await this.withTabLock(tabId, async () => {
      const tabSession = session.fromPartition(cfg.partition)
      await tabSession.clearStorageData().catch(() => {})
      await tabSession.clearCache().catch(() => {})
      await tabSession.clearAuthCache().catch(() => {})
      await tabSession.cookies.flushStore().catch(() => {})

      this.threadBindings.delete(tabId)
      this.autoDiscoveredTabs.delete(tabId)
      this.discoveredModels.delete(tabId)
      this.pendingOAuthCleanupTabs.delete(tabId)
      this.clearedOAuthWhileLoggedOut.add(tabId)
      this.removeKnownConnected(tabId)

      this.statusCache.set(tabId, {
        tabId,
        displayName: cfg.displayName,
        url: cfg.url,
        loaded: true,
        state: 'login_required',
        detectedModel: null,
        availableModels: [],
        statusMessage: `Session cleared — sign in to ${cfg.displayName} with any account`,
        checkedAt: Date.now()
      })
      this.emitStatusChanged()

      const alreadyCreated = this.views.has(tabId)
      const view = this.getOrCreateView(tabId)
      if (alreadyCreated && !view.webContents.isDestroyed()) {
        try {
          await withTimeout(view.webContents.loadURL(cfg.url), 12_000, `${tabId} clearSession loadURL`)
        } catch {
          // ignore load abort/slow load
        }
      }
    })
    return this.getState()
  }

  getState(): WebTabState {
    const view = this.views.get(this.activeTabId)
    const wc = view?.webContents
    return {
      activeTabId: this.activeTabId,
      visible: this.visible,
      url: wc?.getURL() || TAB_CONFIGS[this.activeTabId].url,
      canGoBack: wc ? wc.navigationHistory.canGoBack() : false,
      canGoForward: wc ? wc.navigationHistory.canGoForward() : false
    }
  }

  // --- WebTabBridgeDriver implementation ---

  getTabStatus(tabId: WebTabId): WebSessionStatus {
    return (
      this.statusCache.get(tabId) ?? {
        tabId,
        displayName: TAB_CONFIGS[tabId].displayName,
        url: TAB_CONFIGS[tabId].url,
        loaded: false,
        state: 'not_loaded',
        detectedModel: null,
        availableModels: [],
        statusMessage: 'Not loaded',
        checkedAt: 0
      }
    )
  }

  getCachedStatuses(): WebSessionStatus[] {
    return ALL_TAB_IDS.map((id) => this.getTabStatus(id))
  }

  async ensureTabReadyForBridge(tabId: WebTabId): Promise<void> {
    const view = this.getOrCreateView(tabId)
    this.activeBridgeTabs.add(tabId)
    this.ensureOffscreenAttached(tabId, view)
    await this.waitForMainFrameLoad(view, 15_000)
  }

  releaseTabAfterBridge(tabId: WebTabId): void {
    this.activeBridgeTabs.delete(tabId)
  }

  async executeScript<T = unknown>(tabId: WebTabId, script: string): Promise<T> {
    const view = this.views.get(tabId)
    if (!view || view.webContents.isDestroyed()) {
      throw new Error(`Web Tab ${tabId} view is not initialized`)
    }
    return await withTimeout(
      view.webContents.executeJavaScript(script, true) as Promise<T>,
      12_000,
      `${tabId} script`
    )
  }

  async insertText(tabId: WebTabId, text: string): Promise<void> {
    const view = this.views.get(tabId)
    if (!view || view.webContents.isDestroyed()) {
      throw new Error(`Web Tab ${tabId} view is not initialized`)
    }
    view.webContents.focus()
    try {
      await withTimeout(view.webContents.insertText(text), 4_000, `${tabId} insertText`)
    } catch {
      // The in-page submit script falls back to populating the composer directly
    }
  }

  async pressKey(tabId: WebTabId, key: 'Return' | 'Escape'): Promise<void> {
    const view = this.views.get(tabId)
    if (!view || view.webContents.isDestroyed()) return
    view.webContents.focus()
    view.webContents.sendInputEvent({ type: 'keyDown', keyCode: key })
    if (key === 'Return') {
      view.webContents.sendInputEvent({ type: 'char', keyCode: '\r' })
    }
    view.webContents.sendInputEvent({ type: 'keyUp', keyCode: key })
  }

  async attachFiles(
    tabId: WebTabId,
    attachments: ChatAttachment[]
  ): Promise<{ attached: boolean; method: string; count: number }> {
    if (!attachments || attachments.length === 0) {
      return { attached: false, method: 'none', count: 0 }
    }
    const view = this.views.get(tabId)
    if (!view || view.webContents.isDestroyed()) {
      return { attached: false, method: 'none', count: 0 }
    }

    const uploadDir = join(tmpdir(), 'switchboard-uploads', randomUUID())
    mkdirSync(uploadDir, { recursive: true })
    const cleanupTimer = setTimeout(() => {
      try {
        rmSync(uploadDir, { recursive: true, force: true })
      } catch {
        // ignore temp cleanup errors
      }
    }, 60_000)
    cleanupTimer.unref?.()

    const tempFilePaths: string[] = []
    for (let idx = 0; idx < attachments.length; idx += 1) {
      const att = attachments[idx]
      try {
        const safeName = (att.name || `attachment-${idx}`).replace(/[^a-zA-Z0-9._-]/g, '_')
        const filePath = join(uploadDir, `${idx}-${safeName}`)
        writeFileSync(filePath, Buffer.from(att.dataBase64, 'base64'))
        tempFilePaths.push(filePath)
      } catch {
        // skip unreadable attachment buffer
      }
    }
    if (tempFilePaths.length === 0) {
      return { attached: false, method: 'none', count: 0 }
    }

    const wc = view.webContents
    const dbg = wc.debugger
    const wasAttached = dbg.isAttached()
    try {
      if (!wasAttached) {
        dbg.attach('1.3')
      }
      const doc = (await dbg.sendCommand('DOM.getDocument', {
        depth: -1,
        pierce: true
      })) as { root?: { nodeId?: number } }
      const rootNodeId = doc.root?.nodeId
      if (rootNodeId) {
        const query = (await dbg.sendCommand('DOM.querySelectorAll', {
          nodeId: rootNodeId,
          selector: 'input[type="file"]'
        })) as { nodeIds?: number[] }
        const nodeIds = query.nodeIds ?? []
        const hasNonImage = attachments.some((a) => a.kind !== 'image')
        let fallbackNodeId: number | null = null
        let preferredNodeId: number | null = null

        for (const nodeId of nodeIds) {
          const attrsRes = (await dbg
            .sendCommand('DOM.getAttributes', { nodeId })
            .catch(() => ({ attributes: [] as string[] }))) as { attributes?: string[] }
          const attrs = attrsRes.attributes ?? []
          const attrMap = new Map<string, string>()
          for (let i = 0; i + 1 < attrs.length; i += 2) {
            attrMap.set(attrs[i].toLowerCase(), attrs[i + 1])
          }
          if (attrMap.has('disabled')) continue
          if (fallbackNodeId === null) fallbackNodeId = nodeId
          const accept = (attrMap.get('accept') ?? '').toLowerCase()
          if (!hasNonImage) {
            if (!accept || accept.includes('image') || accept.includes('*')) {
              preferredNodeId = nodeId
              break
            }
          } else if (!accept || !accept.startsWith('image/')) {
            preferredNodeId = nodeId
            break
          }
        }

        const targetNodeId = preferredNodeId ?? fallbackNodeId
        if (targetNodeId !== null) {
          await dbg.sendCommand('DOM.setFileInputFiles', {
            nodeId: targetNodeId,
            files: tempFilePaths
          })
          return { attached: true, method: 'cdp_file_input', count: tempFilePaths.length }
        }
      }
    } catch (err) {
      console.warn(
        `[WebTabManager:${tabId}] CDP setFileInputFiles failed, trying native paste:`,
        err
      )
    } finally {
      if (!wasAttached && dbg.isAttached()) {
        try {
          dbg.detach()
        } catch {
          // ignore detach failure
        }
      }
    }

    const imageAttachments = attachments.filter((a) => a.kind === 'image')
    if (imageAttachments.length > 0 && !wc.isDestroyed()) {
      const prevFormats = clipboard.availableFormats()
      const prevImage = prevFormats.some((f) => f.startsWith('image/'))
        ? clipboard.readImage()
        : null
      const prevText = prevFormats.includes('text/plain') ? clipboard.readText() : ''

      let pastedCount = 0
      try {
        wc.focus()
        for (const att of imageAttachments) {
          const img = nativeImage.createFromBuffer(Buffer.from(att.dataBase64, 'base64'))
          if (img.isEmpty()) continue
          clipboard.writeImage(img)
          wc.paste()
          pastedCount += 1
          await delay(350)
        }
        if (pastedCount > 0) {
          return { attached: true, method: 'native_paste', count: pastedCount }
        }
      } finally {
        try {
          if (prevImage && !prevImage.isEmpty()) {
            clipboard.writeImage(prevImage)
          } else if (prevText) {
            clipboard.writeText(prevText)
          } else {
            clipboard.clear()
          }
        } catch {
          // ignore clipboard restore errors
        }
      }
    }

    return { attached: false, method: 'none', count: 0 }
  }

  async navigateToUrl(tabId: WebTabId, url: string): Promise<void> {
    const view = this.getOrCreateView(tabId)
    try {
      await withTimeout(view.webContents.loadURL(url), 12_000, `${tabId} loadURL`)
    } catch {
      // ERR_ABORTED (-3) from SPA redirects and slow loads are harmless here
    }
    await this.waitForMainFrameLoad(view, 10_000)
  }

  async withTabLock<T>(tabId: WebTabId, fn: () => Promise<T>): Promise<T> {
    const prev = this.tabLocks.get(tabId) ?? Promise.resolve()
    let release!: () => void
    const next = new Promise<void>((resolve) => {
      release = resolve
    })
    this.tabLocks.set(tabId, prev.then(() => next))
    await prev
    try {
      return await fn()
    } finally {
      release()
    }
  }

  getThreadBinding(tabId: WebTabId): WebTabThreadBinding | null {
    return this.threadBindings.get(tabId) ?? null
  }

  setThreadBinding(tabId: WebTabId, binding: WebTabThreadBinding | null): void {
    if (!binding) {
      this.threadBindings.delete(tabId)
    } else {
      this.threadBindings.set(tabId, binding)
    }
  }

  private emitStatusChanged(): void {
    if (!this.win || this.win.isDestroyed()) return
    try {
      this.win.webContents.send(IPC_CHANNELS.WEBTABS_STATUS_CHANGED, this.getCachedStatuses())
    } catch {
      // ignore if window is tearing down
    }
  }

  reportBridgeStatus(tabId: WebTabId, patch: Partial<WebSessionStatus>): void {
    const prev = this.getTabStatus(tabId)
    const next: WebSessionStatus = {
      ...prev,
      ...patch,
      checkedAt: Date.now()
    }
    this.statusCache.set(tabId, next)
    if (next.state === 'ready') {
      this.markKnownConnected(tabId)
    }
    this.emitStatusChanged()
  }

  getDiscoveredModelAliases(tabId: WebTabId, modelId: string): string[] {
    const map = this.discoveredAliases.get(tabId)
    if (!map) return []
    const exact = map[modelId]
    if (exact) return exact
    const lower = modelId.toLowerCase()
    for (const [key, aliases] of Object.entries(map)) {
      if (key.toLowerCase() === lower) {
        return aliases
      }
    }
    return []
  }

  resolveDisplayedModelLabel(tabId: WebTabId, rawLabel: string | null): string | null {
    const discovered = this.discoveredModels.get(tabId) ?? []
    return resolveDisplayedLabelToDiscovered(rawLabel, discovered)
  }

  syncRawDiscoveredOptions(
    tabId: WebTabId,
    activeLabel: string | null,
    rawOptions: RawMenuOption[]
  ): DiscoveredWebModel[] {
    const parsed: DiscoveredWebModel[] = []
    for (const opt of rawOptions) {
      const item = parseDiscoveredModelOption(opt.lines, opt.locked, opt.selected)
      if (item) {
        parsed.push(item)
      }
    }
    if (parsed.length === 0 && activeLabel) {
      const cleaned = cleanModelLabel(activeLabel)
      if (cleaned) {
        parsed.push({
          label: cleaned,
          rawTitle: cleaned,
          subtitle: null,
          matchAliases: [cleaned.toLowerCase()],
          locked: false,
          selected: true
        })
      }
    }

    if (parsed.length > 0) {
      this.discoveredModels.set(tabId, parsed)
      if (this.db) {
        const { aliasMap } = syncDiscoveredWebModels(this.db, this.aaService, tabId, parsed)
        if (Object.keys(aliasMap).length > 0) {
          this.discoveredAliases.set(tabId, aliasMap)
        }
      }
    }
    return parsed
  }

  async discoverModels(
    tabId: WebTabId
  ): Promise<{ status: WebSessionStatus; discovered: DiscoveredWebModel[] }> {
    const cfg = TAB_CONFIGS[tabId]
    const result = await this.withTabLock(tabId, async () => {
      try {
        await this.ensureTabReadyForBridge(tabId)
        const raw = await this.executeScript<WebModelDiscoveryResult>(
          tabId,
          buildDiscoverModelsScript(SITE_DOM_PROFILES[tabId])
        )
        const discovered = this.syncRawDiscoveredOptions(
          tabId,
          raw.activeLabel,
          raw.rawOptions ?? []
        )
        const resolvedActive =
          this.resolveDisplayedModelLabel(tabId, raw.activeLabel) ??
          discovered.find((d) => d.selected)?.label ??
          null

        const prev = this.getTabStatus(tabId)
        const unlockedLabels = discovered.filter((d) => !d.locked).map((d) => d.label)
        const next: WebSessionStatus = {
          ...prev,
          loaded: true,
          detectedModel: resolvedActive ?? prev.detectedModel,
          availableModels: unlockedLabels.length > 0 ? unlockedLabels : prev.availableModels,
          statusMessage:
            prev.state === 'ready'
              ? `Connected (${resolvedActive ?? cfg.displayName})`
              : prev.statusMessage,
          checkedAt: Date.now()
        }
        this.statusCache.set(tabId, next)
        this.autoDiscoveredTabs.add(tabId)
        this.emitStatusChanged()
        return { status: next, discovered }
      } finally {
        this.releaseTabAfterBridge(tabId)
      }
    })
    return result
  }

  private async runProbeUnlocked(
    tabId: WebTabId
  ): Promise<{ status: WebSessionStatus; shouldAutoDiscover: boolean }> {
    const cfg = TAB_CONFIGS[tabId]
    let shouldAutoDiscover = false

    try {
      const probe = await this.executeScript<WebDomProbeResult>(
        tabId,
        buildProbeScript(SITE_DOM_PROFILES[tabId])
      )

      const resolvedDetected =
        this.resolveDisplayedModelLabel(tabId, probe.detectedModel) ?? probe.detectedModel
      const existingDiscovered = this.discoveredModels.get(tabId) ?? []
      const availableModels =
        existingDiscovered.length > 0
          ? existingDiscovered.filter((d) => !d.locked).map((d) => d.label)
          : resolvedDetected
            ? [resolvedDetected]
            : []

      let statusMessage = ''
      if (probe.state === 'ready') {
        statusMessage = resolvedDetected
          ? `Connected (${resolvedDetected})`
          : `Connected (${cfg.displayName})`
        if (!this.autoDiscoveredTabs.has(tabId)) {
          this.autoDiscoveredTabs.add(tabId)
          shouldAutoDiscover = true
        }
      } else if (probe.state === 'login_required') {
        statusMessage = `Sign in required in ${cfg.displayName} Web Tab`
      } else if (probe.state === 'challenge_required') {
        statusMessage = `Verification check required in ${cfg.displayName} Web Tab`
      } else if (probe.state === 'rate_limited') {
        statusMessage = probe.rateLimitText || `${cfg.displayName} rate limit reached`
      } else {
        statusMessage = `Loading ${cfg.displayName}...`
      }

      const prevState = this.getTabStatus(tabId).state
      const next: WebSessionStatus = {
        tabId,
        displayName: cfg.displayName,
        url: probe.url || cfg.url,
        loaded: true,
        state: probe.state,
        detectedModel: resolvedDetected,
        availableModels,
        statusMessage,
        checkedAt: Date.now()
      }
      this.statusCache.set(tabId, next)
      if (next.state === 'ready') {
        this.clearedOAuthWhileLoggedOut.delete(tabId)
        this.pendingOAuthCleanupTabs.delete(tabId)
        this.markKnownConnected(tabId)
      } else if (next.state === 'login_required') {
        if (prevState === 'ready') {
          this.threadBindings.delete(tabId)
          this.autoDiscoveredTabs.delete(tabId)
          this.pendingOAuthCleanupTabs.delete(tabId)
          this.clearedOAuthWhileLoggedOut.add(tabId)
          await this.clearStaleOAuthSession(tabId)
        } else if (
          (tabId === 'web-chatgpt' || tabId === 'web-claude') &&
          isPrimaryProviderHost(tabId, next.url) &&
          !this.clearedOAuthWhileLoggedOut.has(tabId) &&
          (this.activeAuthPopups.get(tabId) ?? 0) === 0
        ) {
          this.pendingOAuthCleanupTabs.delete(tabId)
          this.clearedOAuthWhileLoggedOut.add(tabId)
          await this.clearStaleOAuthSession(tabId)
        }
      }
      this.emitStatusChanged()
      return { status: next, shouldAutoDiscover }
    } catch (err) {
      const next: WebSessionStatus = {
        tabId,
        displayName: cfg.displayName,
        url: cfg.url,
        loaded: true,
        state: 'error',
        detectedModel: null,
        availableModels: [],
        statusMessage: err instanceof Error ? err.message : 'Probe failed',
        checkedAt: Date.now()
      }
      this.statusCache.set(tabId, next)
      this.emitStatusChanged()
      return { status: next, shouldAutoDiscover: false }
    }
  }

  private async warmupAndRefreshTab(tabId: WebTabId): Promise<WebSessionStatus> {
    let shouldAutoDiscover = false

    const nextStatus = await this.withTabLock(tabId, async () => {
      try {
        await this.ensureTabReadyForBridge(tabId)

        let probed = await this.runProbeUnlocked(tabId)
        for (let attempt = 0; attempt < 3 && probed.status.state !== 'ready'; attempt++) {
          await delay(1000)
          probed = await this.runProbeUnlocked(tabId)
        }

        if (probed.status.state !== 'ready') {
          const view = this.views.get(tabId)
          if (view && !view.webContents.isDestroyed()) {
            const reloadDone = this.waitForMainFrameLoad(view, 15_000, true)
            view.webContents.reload()
            await reloadDone
            await delay(1200)
          }

          let prevSettledState: string | null = null
          for (let attempt = 0; attempt < 6; attempt++) {
            probed = await this.runProbeUnlocked(tabId)
            if (probed.status.state === 'ready') {
              break
            }
            const isSettled =
              probed.status.state === 'login_required' ||
              probed.status.state === 'challenge_required' ||
              probed.status.state === 'rate_limited'
            if (isSettled && prevSettledState === probed.status.state) {
              break
            }
            prevSettledState = isSettled ? probed.status.state : null
            if (attempt < 5) {
              await delay(1200)
            }
          }
        }

        shouldAutoDiscover = probed.shouldAutoDiscover
        return probed.status
      } finally {
        this.releaseTabAfterBridge(tabId)
      }
    })

    if (shouldAutoDiscover) {
      setTimeout(() => {
        void this.discoverModels(tabId).catch(() => {})
      }, 100)
    }

    return nextStatus
  }

  async probeTab(tabId: WebTabId, loadIfNeeded = false): Promise<WebSessionStatus> {
    const existing = this.views.get(tabId)
    if (!existing && !loadIfNeeded) {
      return this.getTabStatus(tabId)
    }

    let shouldAutoDiscover = false

    const nextStatus = await this.withTabLock(tabId, async () => {
      try {
        await this.ensureTabReadyForBridge(tabId)
        const probed = await this.runProbeUnlocked(tabId)
        shouldAutoDiscover = probed.shouldAutoDiscover
        return probed.status
      } finally {
        this.releaseTabAfterBridge(tabId)
      }
    })

    if (shouldAutoDiscover) {
      setTimeout(() => {
        void this.discoverModels(tabId).catch(() => {})
      }, 100)
    }

    return nextStatus
  }

  async probeAllTabs(loadIfNeeded = false): Promise<WebSessionStatus[]> {
    return Promise.all(ALL_TAB_IDS.map((tabId) => this.probeTab(tabId, loadIfNeeded)))
  }

  async preloadEnabledTabs(): Promise<WebSessionStatus[]> {
    const providerMap = new Map(
      (this.db?.listProviders() ?? []).map((provider) => [provider.id, provider.enabled])
    )
    const targets = ALL_TAB_IDS.filter((tabId) => {
      if (!this.db) return true
      const enabled = providerMap.get(tabId)
      return enabled !== false
    })
    if (targets.length === 0) return this.getCachedStatuses()

    for (const tabId of targets) {
      const prev = this.getTabStatus(tabId)
      if (prev.state === 'not_loaded') {
        this.statusCache.set(tabId, {
          ...prev,
          state: 'loading',
          statusMessage: `Loading ${TAB_CONFIGS[tabId].displayName}...`,
          checkedAt: Date.now()
        })
      }
    }
    this.emitStatusChanged()

    await Promise.allSettled(
      targets.map(async (tabId, idx) => {
        if (idx > 0) {
          await delay(idx * 350)
        }
        return this.warmupAndRefreshTab(tabId)
      })
    )
    return this.getCachedStatuses()
  }

  async warmKnownConnectedTabs(): Promise<void> {
    await this.preloadEnabledTabs()
  }

  destroyAll(): void {
    for (const timer of this.probeTimers.values()) {
      clearTimeout(timer)
    }
    this.probeTimers.clear()
    this.activeBridgeTabs.clear()
    this.detachVisibleOrMoveOffscreen()

    if (this.win) {
      for (const tabId of this.offscreenAttached) {
        const view = this.views.get(tabId)
        if (view) {
          try {
            this.win.contentView.removeChildView(view)
          } catch {
            // ignore
          }
        }
      }
    }
    this.offscreenAttached.clear()

    for (const view of this.views.values()) {
      try {
        view.webContents.close()
      } catch {
        // ignore close errors during shutdown
      }
    }
    this.views.clear()
    this.win = null
  }
}
