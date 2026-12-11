const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./ArtifactsPane-2h3hY4Qj.js","./vendor-react-CCbeDaYX.js","./vendor-icons-CZe2WLBe.js","./vendor-katex-Dl3DGkI_.js","./vendor-markdown-DPwJG1hc.js","./WebTabsView-C2_LdEBx.js","./SettingsModal-BoMGJFpb.js","./MemoryModal-rDMtyn1q.js"])))=>i.map(i=>d[i]);
import { j as jsxRuntimeExports, R as React, r as reactExports, a as reactDomExports, b as ReactDOM } from "./vendor-react-CCbeDaYX.js";
import { t as Cpu, h as Plus, u as MessageSquare, b as Check, X, B as Brain, v as Settings, w as PanelLeft, G as Globe, x as PanelRight, S as Sun, M as Monitor, c as Moon, y as PanelRightOpen, m as Copy, z as ImageOff, J as ExternalLink, N as RefreshCw, K as KeyRound, O as ArrowRightLeft, W as Wrench, n as FileText, Q as FileCode2, U as ChevronRight, V as ShieldAlert, Y as TriangleAlert, _ as Paperclip, $ as Sparkles, a0 as Square, a1 as ArrowUp } from "./vendor-icons-CZe2WLBe.js";
import katex from "./vendor-katex-Dl3DGkI_.js";
import { M as Markdown, r as remarkGfm } from "./vendor-markdown-DPwJG1hc.js";
const scriptRel = /* @__PURE__ */ (function detectScriptRel() {
  const relList = typeof document !== "undefined" && document.createElement("link").relList;
  return relList && relList.supports && relList.supports("modulepreload") ? "modulepreload" : "preload";
})();
const assetsURL = function(dep, importerUrl) {
  return new URL(dep, importerUrl).href;
};
const seen = {};
const __vitePreload = function preload(baseModule, deps, importerUrl) {
  let promise = Promise.resolve();
  if (deps && deps.length > 0) {
    let allSettled2 = function(promises) {
      return Promise.all(
        promises.map(
          (p) => Promise.resolve(p).then(
            (value) => ({ status: "fulfilled", value }),
            (reason) => ({ status: "rejected", reason })
          )
        )
      );
    };
    const links = document.getElementsByTagName("link");
    const cspNonceMeta = document.querySelector(
      "meta[property=csp-nonce]"
    );
    const cspNonce = cspNonceMeta?.nonce || cspNonceMeta?.getAttribute("nonce");
    promise = allSettled2(
      deps.map((dep) => {
        dep = assetsURL(dep, importerUrl);
        if (dep in seen) return;
        seen[dep] = true;
        const isCss = dep.endsWith(".css");
        const cssSelector = isCss ? '[rel="stylesheet"]' : "";
        const isBaseRelative = !!importerUrl;
        if (isBaseRelative) {
          for (let i = links.length - 1; i >= 0; i--) {
            const link2 = links[i];
            if (link2.href === dep && (!isCss || link2.rel === "stylesheet")) {
              return;
            }
          }
        } else if (document.querySelector(`link[href="${dep}"]${cssSelector}`)) {
          return;
        }
        const link = document.createElement("link");
        link.rel = isCss ? "stylesheet" : scriptRel;
        if (!isCss) {
          link.as = "script";
        }
        link.crossOrigin = "";
        link.href = dep;
        if (cspNonce) {
          link.setAttribute("nonce", cspNonce);
        }
        document.head.appendChild(link);
        if (isCss) {
          return new Promise((res, rej) => {
            link.addEventListener("load", res);
            link.addEventListener(
              "error",
              () => rej(new Error(`Unable to preload CSS for ${dep}`))
            );
          });
        }
      })
    );
  }
  function handlePreloadError(err) {
    const e = new Event("vite:preloadError", {
      cancelable: true
    });
    e.payload = err;
    window.dispatchEvent(e);
    if (!e.defaultPrevented) {
      throw err;
    }
  }
  return promise.then((res) => {
    for (const item of res || []) {
      if (item.status !== "rejected") continue;
      handlePreloadError(item.reason);
    }
    return baseModule().catch(handlePreloadError);
  });
};
function AnimatedGhostIcon({
  className = "h-4 w-4"
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "svg",
    {
      xmlns: "http://www.w3.org/2000/svg",
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 2,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      className: `${className} sb-icon sb-ghost-svg overflow-visible`,
      "aria-hidden": "true",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("g", { className: "sb-ghost-body", children: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M5 10a7 7 0 0 1 14 0v10.5l-2.3-1.8-2.3 1.8-2.4-1.8-2.4 1.8-2.3-1.8L5 20.5Z" }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("g", { className: "sb-ghost-eyes", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M9.5 9.2v2" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M14.5 9.2v2" })
        ] })
      ]
    }
  );
}
function AnimatedPenIcon({
  className = "h-3.5 w-3.5",
  active = false
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "svg",
    {
      xmlns: "http://www.w3.org/2000/svg",
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 2,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      className: `${className} sb-pen-svg overflow-visible ${active ? "sb-pen-extended" : ""}`,
      "aria-hidden": "true",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("g", { className: "sb-pen-clicker", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "m17.8 3.4 2.8 2.8" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "m17.8 6.2 1.4-1.4" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("g", { className: "sb-pen-tip", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M8.1 12.9 5.3 18.7l5.8-2.8" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "m6.1 17.9-1.7 1.7" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("g", { className: "sb-pen-barrel", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "m15.8 4.6 3.6 3.6-8 8-3.6-3.6Z" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "m15.9 8.1-3.4 3.4" })
        ] })
      ]
    }
  );
}
function AnimatedTrashIcon({ className = "h-3.5 w-3.5" }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "svg",
    {
      xmlns: "http://www.w3.org/2000/svg",
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 2,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      className: `${className} sb-trash-svg overflow-visible`,
      "aria-hidden": "true",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("g", { className: "sb-trash-lid", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M3 6h18" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("g", { className: "sb-trash-body", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M10 11v6" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M14 11v6" })
        ] })
      ]
    }
  );
}
const createStoreImpl = (createState) => {
  let state;
  const listeners = /* @__PURE__ */ new Set();
  const setState = (partial, replace) => {
    const nextState = typeof partial === "function" ? partial(state) : partial;
    if (!Object.is(nextState, state)) {
      const previousState = state;
      state = (replace != null ? replace : typeof nextState !== "object" || nextState === null) ? nextState : Object.assign({}, state, nextState);
      listeners.forEach((listener) => listener(state, previousState));
    }
  };
  const getState = () => state;
  const getInitialState = () => initialState;
  const subscribe = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  const api = { setState, getState, getInitialState, subscribe };
  const initialState = state = createState(setState, getState, api);
  return api;
};
const createStore = ((createState) => createState ? createStoreImpl(createState) : createStoreImpl);
const identity = (arg) => arg;
function useStore(api, selector = identity) {
  const slice = React.useSyncExternalStore(
    api.subscribe,
    React.useCallback(() => selector(api.getState()), [api, selector]),
    () => selector(api.getInitialState())
  );
  React.useDebugValue(slice);
  return slice;
}
const createImpl = (createState) => {
  const api = createStore(createState);
  const useBoundStore = (selector) => useStore(api, selector);
  Object.assign(useBoundStore, api);
  return useBoundStore;
};
const create = ((createState) => createState ? createImpl(createState) : createImpl);
const DRAFT_STORAGE_KEY = "switchboard:prompt-drafts:v1";
function isTemporaryDraftKey(key) {
  return key === "__temp__" || key.startsWith("temp-");
}
function loadPersistedDrafts() {
  if (typeof window === "undefined" || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const result = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (!isTemporaryDraftKey(k) && typeof v === "string" && v.length > 0) {
        result[k] = v;
      }
    }
    return result;
  } catch {
    return {};
  }
}
function savePersistedDrafts(drafts) {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    const clean = {};
    for (const [k, v] of Object.entries(drafts)) {
      if (!isTemporaryDraftKey(k) && v.length > 0) {
        clean[k] = v;
      }
    }
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(clean));
  } catch {
  }
}
const DEFAULT_SETTINGS = {
  activeMode: "chat",
  defaultRoutingProfile: "smart_stretcher",
  sidebarCollapsed: false,
  theme: "system"
};
const useAppStore = create((set, get) => ({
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
    set({ loading: true, error: null });
    try {
      const [settings, threads, webSessionStatuses] = await Promise.all([
        window.switchboard.settings.getAll(),
        window.switchboard.threads.list(),
        window.switchboard.webTabs.getStatuses()
      ]);
      const normalizedMode = settings.activeMode === "web_tabs" ? "web_tabs" : "chat";
      const normalizedSettings = normalizedMode === settings.activeMode ? settings : { ...settings, activeMode: normalizedMode };
      set({
        settings: normalizedSettings,
        threads,
        webSessionStatuses,
        activeThreadId: threads[0]?.id ?? null,
        loading: false
      });
      void Promise.all([
        window.switchboard.app.getSystemInfo(),
        window.switchboard.providers.getStatus()
      ]).then(([systemInfo, providerStatuses]) => {
        set({ systemInfo, providerStatuses });
      }).catch(() => {
      });
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : "Failed to initialize Switchboard"
      });
    }
  },
  refreshThreads: async () => {
    try {
      const threads = await window.switchboard.threads.list();
      set({ threads });
    } catch {
    }
  },
  refreshProviderStatuses: async () => {
    try {
      const [providerStatuses, webSessionStatuses] = await Promise.all([
        window.switchboard.providers.getStatus(),
        window.switchboard.webTabs.getStatuses()
      ]);
      set({ providerStatuses, webSessionStatuses });
    } catch {
    }
  },
  refreshWebSessions: async (loadIfNeeded = false) => {
    try {
      const webSessionStatuses = await window.switchboard.webTabs.probeAll(loadIfNeeded);
      const providerStatuses = await window.switchboard.providers.getStatus();
      set({ webSessionStatuses, providerStatuses });
    } catch {
    }
  },
  setWebSessionStatuses: (webSessionStatuses) => set({ webSessionStatuses }),
  openWebTab: async (tabId) => {
    set({ requestedWebTab: tabId });
    await get().setActiveMode("web_tabs");
  },
  clearRequestedWebTab: () => set({ requestedWebTab: null }),
  setActiveMode: async (mode) => {
    const safeMode = mode === "web_tabs" ? "web_tabs" : "chat";
    set((state) => ({ settings: { ...state.settings, activeMode: safeMode } }));
    try {
      const updated = await window.switchboard.settings.set("activeMode", safeMode);
      set({ settings: updated });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : "Failed to update mode" });
    }
  },
  setDefaultRoutingProfile: async (profile) => {
    set((state) => ({ settings: { ...state.settings, defaultRoutingProfile: profile } }));
    try {
      const updated = await window.switchboard.settings.set("defaultRoutingProfile", profile);
      set({ settings: updated });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : "Failed to update routing profile" });
    }
  },
  setTheme: async (theme) => {
    set((state) => ({ settings: { ...state.settings, theme } }));
    try {
      const updated = await window.switchboard.settings.set("theme", theme);
      set({ settings: updated });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : "Failed to update theme" });
    }
  },
  toggleSidebar: async () => {
    const next = !get().settings.sidebarCollapsed;
    set((state) => ({ settings: { ...state.settings, sidebarCollapsed: next } }));
    try {
      const updated = await window.switchboard.settings.set("sidebarCollapsed", next);
      set({ settings: updated });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : "Failed to toggle sidebar" });
    }
  },
  setArtifactsOpen: (open) => set({ artifactsOpen: open }),
  setSettingsModalOpen: (open) => set({ settingsModalOpen: open }),
  setMemoryModalOpen: (open) => set({ memoryModalOpen: open }),
  setPromptDraft: (key, text) => set((state) => {
    const next = { ...state.draftsByKey };
    if (text.length === 0) {
      delete next[key];
    } else {
      next[key] = text;
    }
    if (!isTemporaryDraftKey(key)) {
      savePersistedDrafts(next);
    }
    return { draftsByKey: next };
  }),
  setPendingAttachmentsForKey: (key, updater) => set((state) => {
    const prev = state.pendingAttachmentsByKey[key] ?? [];
    const resolved = typeof updater === "function" ? updater(prev) : updater;
    const next = { ...state.pendingAttachmentsByKey };
    if (resolved.length === 0) {
      delete next[key];
    } else {
      next[key] = resolved;
    }
    return { pendingAttachmentsByKey: next };
  }),
  clearComposerKey: (key) => set((state) => {
    const nextDrafts = { ...state.draftsByKey };
    delete nextDrafts[key];
    if (!isTemporaryDraftKey(key)) {
      savePersistedDrafts(nextDrafts);
    }
    const nextAtts = { ...state.pendingAttachmentsByKey };
    delete nextAtts[key];
    return { draftsByKey: nextDrafts, pendingAttachmentsByKey: nextAtts };
  }),
  startTemporaryChat: () => {
    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    set({
      temporaryChatActive: true,
      temporarySessionId: tempId
    });
    if (get().settings.activeMode !== "chat") {
      void get().setActiveMode("chat");
    }
  },
  exitTemporaryChat: () => set((state) => {
    const oldTempId = state.temporarySessionId;
    if (!oldTempId) {
      return { temporaryChatActive: false, temporarySessionId: null };
    }
    const nextDrafts = { ...state.draftsByKey };
    delete nextDrafts[oldTempId];
    const nextAtts = { ...state.pendingAttachmentsByKey };
    delete nextAtts[oldTempId];
    return {
      temporaryChatActive: false,
      temporarySessionId: null,
      draftsByKey: nextDrafts,
      pendingAttachmentsByKey: nextAtts
    };
  }),
  selectThread: (id) => set({
    activeThreadId: id,
    temporaryChatActive: false,
    temporarySessionId: null
  }),
  createThread: async (input) => {
    try {
      const created = await window.switchboard.threads.create(input);
      set((state) => ({
        threads: [created, ...state.threads],
        activeThreadId: created.id,
        temporaryChatActive: false,
        temporarySessionId: null
      }));
      return created;
    } catch (err) {
      set({ error: err instanceof Error ? err.message : "Failed to create thread" });
      return null;
    }
  },
  renameThread: async (id, title) => {
    try {
      const updated = await window.switchboard.threads.rename({ id, title });
      set((state) => ({
        threads: state.threads.map((t) => t.id === id ? updated : t).sort((a, b) => b.updatedAt - a.updatedAt)
      }));
    } catch (err) {
      set({ error: err instanceof Error ? err.message : "Failed to rename thread" });
    }
  },
  deleteThread: async (id) => {
    try {
      await window.switchboard.threads.delete(id);
      set((state) => {
        const remaining = state.threads.filter((t) => t.id !== id);
        const activeThreadId = state.activeThreadId === id ? remaining[0]?.id ?? null : state.activeThreadId;
        const nextDrafts = { ...state.draftsByKey };
        delete nextDrafts[id];
        savePersistedDrafts(nextDrafts);
        const nextAtts = { ...state.pendingAttachmentsByKey };
        delete nextAtts[id];
        return {
          threads: remaining,
          activeThreadId,
          draftsByKey: nextDrafts,
          pendingAttachmentsByKey: nextAtts
        };
      });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : "Failed to delete thread" });
    }
  }
}));
const PROFILE_LABELS = {
  smart_stretcher: "Smart Quota Stretcher",
  max_intelligence: "Max Intelligence",
  fastest: "Fastest Response",
  manual_pin: "Manual Pin"
};
function Sidebar() {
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
  } = useAppStore();
  const [editingId, setEditingId] = reactExports.useState(null);
  const [draftTitle, setDraftTitle] = reactExports.useState("");
  const startEditing = (id, currentTitle) => {
    setEditingId(id);
    setDraftTitle(currentTitle);
  };
  const commitEdit = async () => {
    if (editingId && draftTitle.trim()) {
      await renameThread(editingId, draftTitle.trim());
    }
    setEditingId(null);
    setDraftTitle("");
  };
  const handleEditKeyDown = (e) => {
    if (e.key === "Enter") {
      void commitEdit();
    } else if (e.key === "Escape") {
      setEditingId(null);
      setDraftTitle("");
    }
  };
  const handleNewChat = async () => {
    await createThread({ mode: "chat" });
    if (settings.activeMode !== "chat") {
      await setActiveMode("chat");
    }
  };
  const installedCliCount = systemInfo?.detectedClis.filter((c) => c.installed).length ?? 0;
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "aside",
    {
      "aria-hidden": settings.sidebarCollapsed,
      className: `shrink-0 overflow-hidden bg-sidebar transition-[width,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${settings.sidebarCollapsed ? "pointer-events-none w-0 border-r-0 opacity-0" : "w-64 border-r border-subtle opacity-100"}`,
      children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex h-full w-64 flex-col", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center justify-between px-4 py-3.5", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-7 w-7 items-center justify-center rounded-lg bg-accent/15 text-accent ring-1 ring-accent/30", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Cpu, { className: "h-4 w-4" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-sm font-semibold tracking-tight text-primary", children: "Switchboard" })
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 px-3 pb-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              "data-icon-anim": "plus",
              onClick: () => void handleNewChat(),
              className: "sb-surface sb-magnetic flex flex-1 items-center justify-center gap-2 rounded-lg bg-surface px-3 py-2 text-sm font-medium text-primary ring-1 ring-subtle hover:bg-elevated hover:ring-strong",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "sb-icon h-4 w-4 text-accent" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "New Chat" })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              "data-icon-anim": "pop",
              onClick: startTemporaryChat,
              title: "Temporary / Incognito Chat (Not saved to history or memory)",
              "aria-label": "Start Temporary Chat",
              "aria-pressed": temporaryChatActive,
              className: `sb-ghost-btn sb-surface sb-magnetic flex shrink-0 items-center justify-center rounded-lg p-2 ring-1 transition-colors ${temporaryChatActive ? "bg-accent/15 text-accent ring-accent/50" : "bg-surface text-muted ring-subtle hover:bg-elevated hover:text-primary"}`,
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatedGhostIcon, { className: "h-4 w-4" })
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 overflow-y-auto px-2 py-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-2 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-muted", children: [
            "Conversations (",
            threads.length,
            ")"
          ] }),
          threads.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-2 rounded-lg border border-dashed border-subtle px-3 py-4 text-center text-xs text-muted", children: [
            "No threads yet. Click ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-primary", children: "New Chat" }),
            " or press",
            " ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("kbd", { className: "rounded bg-elevated px-1 py-0.5 text-[10px]", children: "Ctrl+N" }),
            "."
          ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "space-y-0.5", children: threads.map((thread) => {
            const isActive = !temporaryChatActive && thread.id === activeThreadId;
            const isEditing = editingId === thread.id;
            return /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "li",
              {
                className: `sb-surface group flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors duration-150 ${isActive ? "bg-elevated text-primary" : "text-muted hover:bg-surface hover:text-primary"}`,
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(MessageSquare, { className: "h-3.5 w-3.5 shrink-0 opacity-75" }),
                  isEditing ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-1 items-center gap-1", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "input",
                      {
                        autoFocus: true,
                        value: draftTitle,
                        onChange: (e) => setDraftTitle(e.target.value),
                        onKeyDown: handleEditKeyDown,
                        className: "w-full rounded bg-sidebar px-1.5 py-0.5 text-xs text-primary outline-none ring-1 ring-accent"
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "button",
                      {
                        type: "button",
                        "data-icon-anim": "pop",
                        onClick: () => void commitEdit(),
                        className: "sb-magnetic text-emerald-600 hover:text-emerald-500 dark:text-emerald-400 dark:hover:text-emerald-300",
                        title: "Save title",
                        children: /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "sb-icon h-3.5 w-3.5" })
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "button",
                      {
                        type: "button",
                        "data-icon-anim": "pop",
                        onClick: () => setEditingId(null),
                        className: "sb-magnetic text-muted hover:text-primary",
                        title: "Cancel",
                        children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "sb-icon h-3.5 w-3.5" })
                      }
                    )
                  ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "button",
                      {
                        type: "button",
                        onClick: () => {
                          selectThread(thread.id);
                          if (settings.activeMode !== "chat") {
                            void setActiveMode("chat");
                          }
                        },
                        className: "flex-1 truncate text-left text-[13px]",
                        title: thread.title,
                        children: thread.title
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex translate-x-1 items-center gap-1 opacity-0 transition-all duration-150 group-hover:translate-x-0 group-hover:opacity-100", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "button",
                        {
                          type: "button",
                          onClick: () => startEditing(thread.id, thread.title),
                          className: "sb-pen-btn sb-magnetic rounded p-1 text-muted hover:bg-subtle hover:text-primary",
                          title: "Rename thread",
                          children: /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatedPenIcon, { className: "h-3.5 w-3.5" })
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "button",
                        {
                          type: "button",
                          onClick: () => void deleteThread(thread.id),
                          className: "sb-trash-btn sb-magnetic rounded p-1 text-muted hover:bg-red-500/20 hover:text-red-600 dark:hover:text-red-300",
                          title: "Delete thread",
                          children: /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatedTrashIcon, { className: "h-3.5 w-3.5" })
                        }
                      )
                    ] })
                  ] })
                ]
              },
              thread.id
            );
          }) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5 border-t border-subtle p-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "sb-surface w-full rounded-lg bg-surface px-3 py-2 text-left ring-1 ring-subtle", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 text-[11px] font-medium text-primary", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate", children: PROFILE_LABELS[settings.defaultRoutingProfile] ?? "Smart Quota Stretcher" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-1 text-[11px] text-muted", children: [
              installedCliCount,
              " local CLI",
              installedCliCount === 1 ? "" : "s",
              " detected • SQLite v",
              systemInfo?.schemaVersion ?? 1
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              "data-icon-anim": "pop",
              onClick: () => setMemoryModalOpen(true),
              className: "sb-surface sb-magnetic flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-muted hover:bg-surface hover:text-primary",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Brain, { className: "sb-icon h-4 w-4 text-accent" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Shared Memory Pool" })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              "data-icon-anim": "spin-gear",
              onClick: () => setSettingsModalOpen(true),
              className: "sb-surface sb-magnetic flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-muted hover:bg-surface hover:text-primary",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Settings, { className: "sb-icon h-4 w-4" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "System Diagnostics & Settings" })
              ]
            }
          )
        ] })
      ] })
    }
  );
}
let lastOrigin = null;
function setThemeTransitionOrigin(x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  lastOrigin = { x, y };
}
function applyDomTheme(resolved) {
  const root = document.documentElement;
  root.dataset.theme = resolved;
  root.classList.toggle("dark", resolved === "dark");
  root.classList.toggle("light", resolved === "light");
  root.style.colorScheme = resolved;
}
function applyThemeWithTransition(resolved, animate) {
  const root = document.documentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!animate || reduced || root.dataset.theme === resolved || typeof document.startViewTransition !== "function") {
    lastOrigin = null;
    applyDomTheme(resolved);
    return;
  }
  const origin = lastOrigin ?? { x: window.innerWidth - 64, y: 26 };
  lastOrigin = null;
  const { x, y } = origin;
  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );
  root.classList.add("sb-theme-animating");
  const transition = document.startViewTransition(() => {
    applyDomTheme(resolved);
  });
  transition.ready.then(() => {
    document.documentElement.animate(
      {
        clipPath: [
          `circle(0px at ${x}px ${y}px)`,
          `circle(${endRadius}px at ${x}px ${y}px)`
        ]
      },
      {
        duration: 560,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        pseudoElement: "::view-transition-new(root)"
      }
    );
  }).catch(() => {
  });
  transition.finished.catch(() => {
  }).finally(() => {
    root.classList.remove("sb-theme-animating");
  });
}
const MODES = [
  { id: "chat", label: "Chat", icon: MessageSquare },
  { id: "web_tabs", label: "Web Tabs", icon: Globe }
];
const THEMES = [
  { id: "light", label: "Light theme", icon: Sun },
  { id: "system", label: "System theme", icon: Monitor },
  { id: "dark", label: "Dark theme", icon: Moon }
];
function TopBar() {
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
  } = useAppStore();
  const activeThread = threads.find((t) => t.id === activeThreadId) ?? null;
  const isWebTabs = settings.activeMode === "web_tabs";
  const themeIndex = settings.theme === "light" ? 0 : settings.theme === "system" ? 1 : 2;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "grid h-13 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-subtle bg-app px-4 transition-colors duration-200", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-w-0 items-center gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          "data-icon-anim": "nudge-left",
          onClick: () => void toggleSidebar(),
          className: "sb-surface sb-magnetic shrink-0 rounded-lg p-1.5 text-muted hover:bg-surface hover:text-primary",
          title: "Toggle Sidebar (Ctrl+B)",
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(PanelLeft, { className: "sb-icon h-4 w-4" })
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "min-w-0 truncate text-sm font-medium text-primary", children: isWebTabs ? "Web Tabs" : temporaryChatActive ? /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-1.5 text-accent", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatedGhostIcon, { className: "h-4 w-4 shrink-0" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Temporary Chat" })
      ] }) : activeThread?.title ?? "Switchboard Workspace" })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "nav",
      {
        "aria-label": "Workspace Views",
        className: "relative grid w-[224px] shrink-0 grid-cols-2 rounded-xl bg-sidebar p-1 ring-1 ring-subtle",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "span",
            {
              "aria-hidden": "true",
              className: `pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-lg bg-elevated shadow-sm ring-1 ring-strong/80 transition-transform duration-300 ease-[cubic-bezier(0.34,1.32,0.64,1)] ${isWebTabs ? "translate-x-full" : "translate-x-0"}`
            }
          ),
          MODES.map((mode) => {
            const Icon = mode.icon;
            const active = mode.id === (isWebTabs ? "web_tabs" : "chat");
            return /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                "data-icon-anim": "pop",
                onClick: () => void setActiveMode(mode.id),
                className: `sb-magnetic relative z-10 flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium ${active ? "text-primary" : "text-muted hover:text-primary"}`,
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    Icon,
                    {
                      className: `sb-icon h-3.5 w-3.5 transition-colors duration-200 ${active ? "text-accent" : ""}`
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: mode.label })
                ]
              },
              mode.id
            );
          })
        ]
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-end gap-2", children: [
      !isWebTabs && /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          "data-icon-anim": "nudge-right",
          onClick: () => setArtifactsOpen(!artifactsOpen),
          className: `sb-surface sb-magnetic flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium ring-1 ${artifactsOpen ? "bg-accent/15 text-accent ring-accent/40" : "bg-surface text-muted ring-subtle hover:text-primary"}`,
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(PanelRight, { className: "sb-icon h-3.5 w-3.5" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Artifacts" })
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          role: "group",
          "aria-label": "Color Theme",
          className: "relative grid w-[96px] shrink-0 grid-cols-3 rounded-xl bg-sidebar p-1 ring-1 ring-subtle",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "span",
              {
                "aria-hidden": "true",
                style: { transform: `translateX(${themeIndex * 100}%)` },
                className: "pointer-events-none absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/3)] rounded-lg bg-elevated shadow-sm ring-1 ring-strong/80 transition-transform duration-300 ease-[cubic-bezier(0.34,1.32,0.64,1)]"
              }
            ),
            THEMES.map((item) => {
              const Icon = item.icon;
              const active = settings.theme === item.id;
              return /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  "data-icon-anim": "pop",
                  onClick: (e) => {
                    setThemeTransitionOrigin(e.clientX, e.clientY);
                    void setTheme(item.id);
                  },
                  title: item.label,
                  "aria-label": item.label,
                  "aria-pressed": active,
                  className: `sb-magnetic relative z-10 flex items-center justify-center rounded-lg py-1 ${active ? "text-accent" : "text-muted hover:text-primary"}`,
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { className: "sb-icon h-3.5 w-3.5" })
                },
                item.id
              );
            })
          ]
        }
      )
    ] })
  ] });
}
const MIME_TO_EXT = {
  "text/html": "html",
  "image/svg+xml": "svg",
  "text/markdown": "md",
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/bmp": "bmp",
  "image/x-icon": "ico",
  "image/vnd.microsoft.icon": "ico",
  "image/avif": "avif",
  "image/tiff": "tiff",
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.ms-word.document.macroenabled.12": "docm",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.template": "dotx",
  "application/msword": "doc",
  "application/rtf": "rtf",
  "text/rtf": "rtf",
  "application/vnd.oasis.opendocument.text": "odt",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "application/vnd.ms-excel.sheet.macroenabled.12": "xlsm",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.template": "xltx",
  "application/vnd.ms-excel": "xls",
  "application/vnd.oasis.opendocument.spreadsheet": "ods",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
  "application/vnd.ms-powerpoint.presentation.macroenabled.12": "pptm",
  "application/vnd.openxmlformats-officedocument.presentationml.template": "potx",
  "application/vnd.openxmlformats-officedocument.presentationml.slideshow": "ppsx",
  "application/vnd.ms-powerpoint": "ppt",
  "application/vnd.oasis.opendocument.presentation": "odp",
  "text/csv": "csv",
  "text/tab-separated-values": "tsv",
  "application/json": "json",
  "text/plain": "txt"
};
const EXT_TO_MIME = {
  html: "text/html",
  htm: "text/html",
  svg: "image/svg+xml",
  mmd: "text/plain",
  mermaid: "text/plain",
  md: "text/markdown",
  markdown: "text/markdown",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  bmp: "image/bmp",
  ico: "image/x-icon",
  avif: "image/avif",
  tif: "image/tiff",
  tiff: "image/tiff",
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  docm: "application/vnd.ms-word.document.macroenabled.12",
  dotx: "application/vnd.openxmlformats-officedocument.wordprocessingml.template",
  doc: "application/msword",
  rtf: "application/rtf",
  odt: "application/vnd.oasis.opendocument.text",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  xlsm: "application/vnd.ms-excel.sheet.macroenabled.12",
  xltx: "application/vnd.openxmlformats-officedocument.spreadsheetml.template",
  xls: "application/vnd.ms-excel",
  ods: "application/vnd.oasis.opendocument.spreadsheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  pptm: "application/vnd.ms-powerpoint.presentation.macroenabled.12",
  potx: "application/vnd.openxmlformats-officedocument.presentationml.template",
  ppsx: "application/vnd.openxmlformats-officedocument.presentationml.slideshow",
  ppt: "application/vnd.ms-powerpoint",
  odp: "application/vnd.oasis.opendocument.presentation",
  csv: "text/csv",
  tsv: "text/tab-separated-values",
  json: "application/json",
  xml: "application/xml",
  txt: "text/plain"
};
const CODE_LANG_EXT_MAP = {
  typescript: "ts",
  ts: "ts",
  tsx: "tsx",
  javascript: "js",
  js: "js",
  jsx: "jsx",
  python: "py",
  py: "py",
  cpp: "cpp",
  "c++": "cpp",
  c: "c",
  csharp: "cs",
  "c#": "cs",
  fsharp: "fs",
  go: "go",
  java: "java",
  rust: "rs",
  ruby: "rb",
  php: "php",
  swift: "swift",
  kotlin: "kt",
  scala: "scala",
  dart: "dart",
  r: "r",
  matlab: "m",
  julia: "jl",
  lua: "lua",
  perl: "pl",
  elixir: "ex",
  haskell: "hs",
  zig: "zig",
  solidity: "sol",
  bash: "sh",
  sh: "sh",
  powershell: "ps1",
  batch: "bat",
  sql: "sql",
  css: "css",
  scss: "scss",
  sass: "sass",
  less: "less",
  json: "json",
  yaml: "yaml",
  yml: "yaml",
  toml: "toml",
  xml: "xml",
  vue: "vue",
  svelte: "svelte",
  graphql: "graphql",
  prisma: "prisma",
  hcl: "tf",
  dockerfile: "dockerfile",
  makefile: "mk",
  latex: "tex",
  asm: "asm",
  objc: "m",
  groovy: "groovy",
  clojure: "clj",
  vb: "vb",
  csv: "csv",
  tsv: "tsv",
  diff: "diff"
};
const WORD_EXTS = /* @__PURE__ */ new Set(["docx", "docm", "dotx", "doc", "rtf", "odt"]);
const EXCEL_EXTS = /* @__PURE__ */ new Set(["xlsx", "xlsm", "xltx", "xls", "ods"]);
const PPT_EXTS = /* @__PURE__ */ new Set(["pptx", "pptm", "potx", "ppsx", "ppt", "odp"]);
const IMAGE_EXTS = /* @__PURE__ */ new Set(["png", "jpg", "jpeg", "webp", "gif", "bmp", "ico", "avif", "tif", "tiff"]);
function isDataUrl(content) {
  return /^data:[^;,]+(?:;[^,]*)*,/i.test(content.trim());
}
function parseDataUrl(content) {
  const trimmed = content.trim();
  const match = /^data:([^;,]+)?((?:;[^,]*)*),(.*)$/is.exec(trimmed);
  if (!match) return null;
  const mimeType = (match[1] || "application/octet-stream").trim().toLowerCase();
  const params = (match[2] || "").toLowerCase();
  const isBase64 = params.includes(";base64");
  const rawData = match[3] ?? "";
  return {
    mimeType,
    isBase64,
    rawData,
    base64: isBase64 ? rawData.replace(/\s+/g, "") : ""
  };
}
function base64ToBytes(base64) {
  const clean = base64.replace(/\s+/g, "");
  if (typeof Buffer !== "undefined") {
    const buf = Buffer.from(clean, "base64");
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  }
  const binary = atob(clean);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}
function dataUrlToBytes(content) {
  const parsed = parseDataUrl(content);
  if (!parsed) return null;
  if (parsed.isBase64) {
    return base64ToBytes(parsed.base64);
  }
  const decoded = decodeURIComponent(parsed.rawData);
  return new TextEncoder().encode(decoded);
}
function formatByteSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
function inferArtifactTypeFromFile(filename, mimeType) {
  const extMatch = /\.([A-Za-z0-9]{1,10})$/.exec(filename.trim());
  const ext = extMatch?.[1]?.toLowerCase() ?? "";
  const mimeLower = (mimeType ?? "").trim().toLowerCase();
  const resolvedMime = (mimeLower && mimeLower !== "application/octet-stream" ? mimeLower : "") || EXT_TO_MIME[ext] || "application/octet-stream";
  if (WORD_EXTS.has(ext) || mimeLower.includes("wordprocessingml") || mimeLower === "application/msword" || mimeLower === "application/rtf" || mimeLower === "text/rtf" || mimeLower.includes("opendocument.text")) {
    return { artifactType: "docx", language: ext || MIME_TO_EXT[resolvedMime] || "docx", mimeType: resolvedMime };
  }
  if (EXCEL_EXTS.has(ext) || mimeLower.includes("spreadsheetml") || mimeLower === "application/vnd.ms-excel" || mimeLower.includes("opendocument.spreadsheet")) {
    return { artifactType: "xlsx", language: ext || MIME_TO_EXT[resolvedMime] || "xlsx", mimeType: resolvedMime };
  }
  if (PPT_EXTS.has(ext) || mimeLower.includes("presentationml") || mimeLower === "application/vnd.ms-powerpoint" || mimeLower.includes("opendocument.presentation")) {
    return { artifactType: "pptx", language: ext || MIME_TO_EXT[resolvedMime] || "pptx", mimeType: resolvedMime };
  }
  if (ext === "csv" || ext === "tsv" || mimeLower === "text/csv" || mimeLower === "text/tab-separated-values") {
    return { artifactType: "csv", language: ext || MIME_TO_EXT[resolvedMime] || "csv", mimeType: resolvedMime };
  }
  if (ext === "pdf" || mimeLower === "application/pdf") {
    return { artifactType: "pdf", language: "pdf", mimeType: "application/pdf" };
  }
  if (ext === "svg" || mimeLower === "image/svg+xml") {
    return { artifactType: "svg", language: "svg", mimeType: "image/svg+xml" };
  }
  if (IMAGE_EXTS.has(ext) || mimeLower.startsWith("image/")) {
    return {
      artifactType: "image",
      language: ext || MIME_TO_EXT[resolvedMime] || "png",
      mimeType: resolvedMime.startsWith("image/") ? resolvedMime : `image/${ext || "png"}`
    };
  }
  if (ext === "html" || ext === "htm" || mimeLower === "text/html") {
    return { artifactType: "html", language: "html", mimeType: "text/html" };
  }
  if (ext === "md" || ext === "markdown" || mimeLower === "text/markdown") {
    return { artifactType: "markdown", language: "markdown", mimeType: "text/markdown" };
  }
  if (ext === "mmd" || ext === "mermaid") {
    return { artifactType: "mermaid", language: "mermaid", mimeType: "text/plain" };
  }
  if (ext && CODE_LANG_EXT_MAP[ext]) {
    return { artifactType: "code", language: ext, mimeType: resolvedMime };
  }
  if (ext === "txt" || ext === "log" || ext === "ini" || ext === "env" || mimeLower.startsWith("text/")) {
    return { artifactType: "code", language: ext || "text", mimeType: resolvedMime };
  }
  return { artifactType: "file", language: ext || null, mimeType: resolvedMime };
}
function resolveArtifactDownloadInfo(artifactType, language, title, content, version) {
  const dataUrl = parseDataUrl(content);
  const trimmedTitle = title.trim();
  const titleExtMatch = /^[^\\/:*?"<>|]+\.([A-Za-z0-9]{1,10})$/.exec(trimmedTitle);
  const titleExt = titleExtMatch?.[1]?.toLowerCase() ?? "";
  const langLower = (language ?? "").trim().toLowerCase();
  let ext = "";
  if (dataUrl && MIME_TO_EXT[dataUrl.mimeType]) {
    ext = MIME_TO_EXT[dataUrl.mimeType];
  }
  if (!ext && titleExt) {
    ext = titleExt;
  }
  if (!ext) {
    if (artifactType === "html") ext = "html";
    else if (artifactType === "svg") ext = "svg";
    else if (artifactType === "mermaid") ext = "mmd";
    else if (artifactType === "markdown") ext = "md";
    else if (artifactType === "pdf") ext = "pdf";
    else if (artifactType === "csv") ext = langLower === "tsv" ? "tsv" : "csv";
    else if (artifactType === "docx") ext = WORD_EXTS.has(langLower) ? langLower : "docx";
    else if (artifactType === "xlsx") ext = EXCEL_EXTS.has(langLower) ? langLower : "xlsx";
    else if (artifactType === "pptx") ext = PPT_EXTS.has(langLower) ? langLower : "pptx";
    else if (artifactType === "image") ext = IMAGE_EXTS.has(langLower) ? langLower : "png";
    else if (artifactType === "file") ext = langLower || "bin";
    else ext = CODE_LANG_EXT_MAP[langLower] ?? "txt";
  }
  const mimeType = (dataUrl?.mimeType && dataUrl.mimeType !== "application/octet-stream" ? dataUrl.mimeType : "") || EXT_TO_MIME[ext] || "text/plain;charset=utf-8";
  const safeTitle = trimmedTitle.replace(/[<>:"/\\|?*\x00-\x1f]+/g, "-").trim();
  if (titleExt && safeTitle) {
    return { filename: safeTitle, ext, mimeType };
  }
  const slug = safeTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  return {
    filename: `${slug || "artifact"}-v${version}.${ext}`,
    ext,
    mimeType
  };
}
function escapeHtml(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function decodeXmlEntities(text) {
  return text.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(
    /&#x([0-9a-fA-F]+);/g,
    (_m, hex) => String.fromCodePoint(Number.parseInt(hex, 16))
  ).replace(
    /&#([0-9]+);/g,
    (_m, dec) => String.fromCodePoint(Number.parseInt(dec, 10))
  ).replace(/&amp;/g, "&");
}
function readUint16LE(bytes, offset) {
  return bytes[offset] | bytes[offset + 1] << 8;
}
function readUint32LE(bytes, offset) {
  return (bytes[offset] | bytes[offset + 1] << 8 | bytes[offset + 2] << 16 | bytes[offset + 3] << 24) >>> 0;
}
async function inflateRawBytes(compressed) {
  if (typeof DecompressionStream === "undefined") {
    throw new Error("DecompressionStream is not supported in this runtime");
  }
  const ds = new DecompressionStream("deflate-raw");
  const writer = ds.writable.getWriter();
  const reader = ds.readable.getReader();
  const chunks = [];
  const readAll = (async () => {
    for (; ; ) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) chunks.push(value);
    }
  })();
  await writer.write(new Uint8Array(compressed));
  await writer.close();
  await readAll;
  let totalLength = 0;
  for (const chunk of chunks) totalLength += chunk.length;
  const out = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}
async function extractZipEntries(bytes) {
  const entries = /* @__PURE__ */ new Map();
  const utf8Decoder = new TextDecoder("utf-8", { fatal: false });
  let eocdOffset = -1;
  const minOffset = Math.max(0, bytes.length - 65557);
  for (let i = bytes.length - 22; i >= minOffset; i -= 1) {
    if (bytes[i] === 80 && bytes[i + 1] === 75 && bytes[i + 2] === 5 && bytes[i + 3] === 6) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset >= 0) {
    const totalEntries = readUint16LE(bytes, eocdOffset + 10);
    const centralDirOffset = readUint32LE(bytes, eocdOffset + 16);
    let cursor = centralDirOffset;
    for (let idx = 0; idx < totalEntries && cursor + 46 <= bytes.length; idx += 1) {
      const sig = readUint32LE(bytes, cursor);
      if (sig !== 33639248) break;
      const method = readUint16LE(bytes, cursor + 10);
      const compressedSize = readUint32LE(bytes, cursor + 20);
      const nameLen = readUint16LE(bytes, cursor + 28);
      const extraLen = readUint16LE(bytes, cursor + 30);
      const commentLen = readUint16LE(bytes, cursor + 32);
      const localHeaderOffset = readUint32LE(bytes, cursor + 42);
      const entryName = utf8Decoder.decode(bytes.subarray(cursor + 46, cursor + 46 + nameLen));
      cursor += 46 + nameLen + extraLen + commentLen;
      if (entryName.endsWith("/") || localHeaderOffset + 30 > bytes.length) continue;
      if (readUint32LE(bytes, localHeaderOffset) !== 67324752) continue;
      const localNameLen = readUint16LE(bytes, localHeaderOffset + 26);
      const localExtraLen = readUint16LE(bytes, localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
      const compressedData = bytes.subarray(dataStart, dataStart + compressedSize);
      if (method === 0) {
        entries.set(entryName, compressedData);
      } else if (method === 8) {
        const inflated = await inflateRawBytes(compressedData);
        entries.set(entryName, inflated);
      }
    }
    if (entries.size > 0) return entries;
  }
  let pos = 0;
  while (pos + 30 <= bytes.length) {
    if (readUint32LE(bytes, pos) !== 67324752) {
      pos += 1;
      continue;
    }
    const method = readUint16LE(bytes, pos + 8);
    const compressedSize = readUint32LE(bytes, pos + 18);
    const nameLen = readUint16LE(bytes, pos + 26);
    const extraLen = readUint16LE(bytes, pos + 28);
    const entryName = utf8Decoder.decode(bytes.subarray(pos + 30, pos + 30 + nameLen));
    const dataStart = pos + 30 + nameLen + extraLen;
    if (compressedSize > 0 && dataStart + compressedSize <= bytes.length && !entryName.endsWith("/")) {
      const slice = bytes.subarray(dataStart, dataStart + compressedSize);
      if (method === 0) {
        entries.set(entryName, slice);
      } else if (method === 8) {
        try {
          entries.set(entryName, await inflateRawBytes(slice));
        } catch {
        }
      }
      pos = dataStart + compressedSize;
    } else {
      pos += 30;
    }
  }
  return entries;
}
function isOle2CompoundFile(bytes) {
  return bytes.length >= 8 && bytes[0] === 208 && bytes[1] === 207 && bytes[2] === 17 && bytes[3] === 224 && bytes[4] === 161 && bytes[5] === 177 && bytes[6] === 26 && bytes[7] === 225;
}
function extractReadableBinaryLines(bytes, maxLines = 40) {
  const lines = [];
  let current = "";
  for (let i = 0; i < bytes.length && lines.length < maxLines; i += 1) {
    const b = bytes[i];
    if (b >= 32 && b <= 126) {
      current += String.fromCharCode(b);
    } else if (b === 10 || b === 13 || b === 9) {
      current += " ";
    } else {
      const trimmed = current.replace(/\s+/g, " ").trim();
      if (trimmed.length >= 6 && /[A-Za-z]{3,}/.test(trimmed)) {
        lines.push(trimmed);
      }
      current = "";
    }
  }
  const trailing = current.replace(/\s+/g, " ").trim();
  if (lines.length < maxLines && trailing.length >= 6 && /[A-Za-z]{3,}/.test(trailing)) {
    lines.push(trailing);
  }
  return Array.from(new Set(lines));
}
function stripRtfToText(rtf) {
  const cleaned = rtf.replace(/\\par\b/g, "\n").replace(/\\line\b/g, "\n").replace(/\\tab\b/g, "	").replace(
    /\\'([0-9a-fA-F]{2})/g,
    (_m, hex) => String.fromCharCode(Number.parseInt(hex, 16))
  ).replace(/\\u(-?\d+)\??/g, (_m, codeStr) => {
    const code = Number.parseInt(codeStr, 10);
    return String.fromCodePoint(code < 0 ? code + 65536 : code);
  }).replace(/\{\\\*\\[^}]*\}/g, "").replace(/\\[a-zA-Z]+-?\d* ?/g, "").replace(/[{}]/g, "");
  return cleaned.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).join("\n");
}
function parseWordParagraphRuns(pXml) {
  const runs = [];
  const runRe = /<w:r\b[^>]*>([\s\S]*?)<\/w:r>/g;
  let runMatch;
  while ((runMatch = runRe.exec(pXml)) !== null) {
    const runXml = runMatch[1] ?? "";
    const rPr = /<w:rPr\b[^>]*>([\s\S]*?)<\/w:rPr>/.exec(runXml)?.[1] ?? "";
    const bold = /<w:b(?:\s+w:val="(?:true|1)")?\s*\/>|<w:b\b[^>]*\/>/i.test(rPr) && !/<w:b\s+w:val="(?:false|0)"/i.test(rPr);
    const italic = /<w:i(?:\s+w:val="(?:true|1)")?\s*\/>|<w:i\b[^>]*\/>/i.test(rPr) && !/<w:i\s+w:val="(?:false|0)"/i.test(rPr);
    const tokenRe = /<w:t\b[^>]*>([\s\S]*?)<\/w:t>|<w:tab\s*\/>|<w:br\b[^>]*\/>/g;
    let tok;
    let text = "";
    while ((tok = tokenRe.exec(runXml)) !== null) {
      if (tok[0].startsWith("<w:tab")) text += "	";
      else if (tok[0].startsWith("<w:br")) text += "\n";
      else text += decodeXmlEntities(tok[1] ?? "");
    }
    if (text) {
      runs.push({ text, bold, italic });
    }
  }
  return runs;
}
function buildDocxHtml(blocks) {
  const parts = [];
  let inList = false;
  const closeList = () => {
    if (inList) {
      parts.push("</ul>");
      inList = false;
    }
  };
  for (const block of blocks) {
    if (block.kind === "list_item") {
      if (!inList) {
        parts.push("<ul>");
        inList = true;
      }
      parts.push(`<li>${escapeHtml(block.text)}</li>`);
      continue;
    }
    closeList();
    if (block.kind === "heading") {
      const lvl = Math.min(6, Math.max(1, block.level));
      parts.push(`<h${lvl}>${escapeHtml(block.text)}</h${lvl}>`);
    } else if (block.kind === "paragraph") {
      const inner = block.runs.map((r) => {
        let s = escapeHtml(r.text).replace(/\n/g, "<br/>");
        if (r.bold) s = `<strong>${s}</strong>`;
        if (r.italic) s = `<em>${s}</em>`;
        return s;
      }).join("");
      parts.push(`<p>${inner}</p>`);
    } else if (block.kind === "table") {
      const rowsHtml = block.rows.map((row, rowIdx) => {
        const tag = rowIdx === 0 ? "th" : "td";
        return `<tr>${row.map((cell) => `<${tag}>${escapeHtml(cell)}</${tag}>`).join("")}</tr>`;
      }).join("");
      parts.push(`<table>${rowsHtml}</table>`);
    }
  }
  closeList();
  return parts.join("\n");
}
async function parseDocxBytes(bytes, extHint) {
  const ext = (extHint ?? "").toLowerCase();
  const decoder = new TextDecoder("utf-8", { fatal: false });
  if (ext === "rtf" || decoder.decode(bytes.subarray(0, 8)).startsWith("{\\rtf")) {
    const plainText = stripRtfToText(decoder.decode(bytes));
    const blocks2 = plainText.split(/\n+/).filter(Boolean).map((line) => ({ kind: "paragraph", runs: [{ text: line }] }));
    return {
      isLegacyBinary: false,
      blocks: blocks2,
      plainText,
      html: buildDocxHtml(blocks2),
      legacySnippetLines: []
    };
  }
  if (isOle2CompoundFile(bytes)) {
    const lines = extractReadableBinaryLines(bytes, 50);
    return {
      isLegacyBinary: true,
      blocks: [],
      plainText: lines.join("\n"),
      html: "",
      legacySnippetLines: lines
    };
  }
  const entries = await extractZipEntries(bytes);
  const docEntry = entries.get("word/document.xml") ?? entries.get("content.xml");
  if (!docEntry) {
    throw new Error("Could not find document XML inside Word archive.");
  }
  const xml = decoder.decode(docEntry);
  if (entries.has("content.xml") && !entries.has("word/document.xml")) {
    const blocks2 = [];
    const textLines = [];
    const odtRe = /<text:(h|p)\b([^>]*)>([\s\S]*?)<\/text:\1>/g;
    let match;
    while ((match = odtRe.exec(xml)) !== null) {
      const text = decodeXmlEntities((match[3] ?? "").replace(/<[^>]+>/g, "")).trim();
      if (!text) continue;
      textLines.push(text);
      if (match[1] === "h") {
        const lvlMatch = /text:outline-level="(\d+)"/.exec(match[2] ?? "");
        blocks2.push({ kind: "heading", level: Number(lvlMatch?.[1] ?? 1), text });
      } else {
        blocks2.push({ kind: "paragraph", runs: [{ text }] });
      }
    }
    return {
      isLegacyBinary: false,
      blocks: blocks2,
      plainText: textLines.join("\n\n"),
      html: buildDocxHtml(blocks2),
      legacySnippetLines: []
    };
  }
  const bodyXml = /<w:body\b[^>]*>([\s\S]*)<\/w:body>/.exec(xml)?.[1] ?? xml;
  const blocks = [];
  const plainParts = [];
  let cursor = 0;
  while (cursor < bodyXml.length) {
    const nextTbl = bodyXml.indexOf("<w:tbl", cursor);
    const nextP = bodyXml.indexOf("<w:p", cursor);
    const validTbl = nextTbl >= 0 && (bodyXml[nextTbl + 6] === ">" || bodyXml[nextTbl + 6] === " ");
    const validP = nextP >= 0 && (bodyXml[nextP + 4] === ">" || bodyXml[nextP + 4] === " ");
    if (!validTbl && !validP) {
      const candidate = [nextTbl, nextP].filter((n) => n >= 0);
      if (candidate.length === 0) break;
      cursor = Math.min(...candidate) + 1;
      continue;
    }
    if (validTbl && (!validP || nextTbl < nextP)) {
      const closeTbl = bodyXml.indexOf("</w:tbl>", nextTbl);
      if (closeTbl < 0) break;
      const tblXml = bodyXml.slice(nextTbl, closeTbl + 8);
      const rows = [];
      const trRe = /<w:tr\b[^>]*>([\s\S]*?)<\/w:tr>/g;
      let trMatch;
      while ((trMatch = trRe.exec(tblXml)) !== null) {
        const rowCells = [];
        const tcRe = /<w:tc\b[^>]*>([\s\S]*?)<\/w:tc>/g;
        let tcMatch;
        while ((tcMatch = tcRe.exec(trMatch[1] ?? "")) !== null) {
          const cellParas = [];
          const pRe = /<w:p\b[^>]*>([\s\S]*?)<\/w:p>/g;
          let pMatch;
          while ((pMatch = pRe.exec(tcMatch[1] ?? "")) !== null) {
            const cellText = parseWordParagraphRuns(pMatch[1] ?? "").map((r) => r.text).join("").trim();
            if (cellText) cellParas.push(cellText);
          }
          rowCells.push(cellParas.join(" "));
        }
        if (rowCells.length > 0) rows.push(rowCells);
      }
      if (rows.length > 0) {
        blocks.push({ kind: "table", rows });
        plainParts.push(rows.map((r) => r.join("	")).join("\n"));
      }
      cursor = closeTbl + 8;
      continue;
    }
    const closeP = bodyXml.indexOf("</w:p>", nextP);
    if (closeP < 0) break;
    const pXml = bodyXml.slice(nextP, closeP + 6);
    const pPr = /<w:pPr\b[^>]*>([\s\S]*?)<\/w:pPr>/.exec(pXml)?.[1] ?? "";
    const styleVal = /<w:pStyle\b[^>]*w:val="([^"]+)"/i.exec(pPr)?.[1] ?? "";
    const isList = /<w:numPr\b/.test(pPr);
    const runs = parseWordParagraphRuns(pXml);
    const fullText = runs.map((r) => r.text).join("").trim();
    if (fullText) {
      plainParts.push(fullText);
      const headingMatch = /^(?:heading|h)\s*([1-6])$/i.exec(styleVal);
      if (headingMatch) {
        blocks.push({
          kind: "heading",
          level: Number.parseInt(headingMatch[1], 10),
          text: fullText
        });
      } else if (/^title$/i.test(styleVal)) {
        blocks.push({ kind: "heading", level: 1, text: fullText });
      } else if (/^subtitle$/i.test(styleVal)) {
        blocks.push({ kind: "heading", level: 2, text: fullText });
      } else if (isList) {
        blocks.push({ kind: "list_item", text: fullText });
      } else {
        blocks.push({ kind: "paragraph", runs });
      }
    }
    cursor = closeP + 6;
  }
  return {
    isLegacyBinary: false,
    blocks,
    plainText: plainParts.join("\n\n"),
    html: buildDocxHtml(blocks),
    legacySnippetLines: []
  };
}
function colLettersToIndex(letters) {
  let idx = 0;
  const upper = letters.toUpperCase();
  for (let i = 0; i < upper.length; i += 1) {
    idx = idx * 26 + (upper.charCodeAt(i) - 64);
  }
  return idx - 1;
}
function sheetToTsv(rows) {
  return rows.map((row) => row.join("	")).join("\n");
}
function sheetToHtmlTable(rows) {
  const trs = rows.map((row, idx) => {
    const tag = idx === 0 ? "th" : "td";
    return `<tr>${row.map((cell) => `<${tag}>${escapeHtml(cell)}</${tag}>`).join("")}</tr>`;
  }).join("");
  return `<table>${trs}</table>`;
}
async function parseXlsxBytes(bytes) {
  if (isOle2CompoundFile(bytes)) {
    const lines = extractReadableBinaryLines(bytes, 50);
    return {
      isLegacyBinary: true,
      sheets: [],
      plainText: lines.join("\n"),
      legacySnippetLines: lines
    };
  }
  const decoder = new TextDecoder("utf-8", { fatal: false });
  const entries = await extractZipEntries(bytes);
  const sharedStrings = [];
  const sstEntry = entries.get("xl/sharedStrings.xml");
  if (sstEntry) {
    const sstXml = decoder.decode(sstEntry);
    const siRe = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
    let siMatch;
    while ((siMatch = siRe.exec(sstXml)) !== null) {
      const tRe = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
      let text = "";
      let tMatch;
      while ((tMatch = tRe.exec(siMatch[1] ?? "")) !== null) {
        text += decodeXmlEntities(tMatch[1] ?? "");
      }
      sharedStrings.push(text);
    }
  }
  const relTargets = /* @__PURE__ */ new Map();
  const relsEntry = entries.get("xl/_rels/workbook.xml.rels");
  if (relsEntry) {
    const relsXml = decoder.decode(relsEntry);
    const relRe = /<Relationship\b([^>]*)\/?>(?:<\/Relationship>)?/g;
    let relMatch;
    while ((relMatch = relRe.exec(relsXml)) !== null) {
      const attrs = relMatch[1] ?? "";
      const id = /\bId="([^"]+)"/.exec(attrs)?.[1];
      const target = /\bTarget="([^"]+)"/.exec(attrs)?.[1];
      if (id && target) {
        const norm = target.startsWith("/") ? target.slice(1) : `xl/${target.replace(/^\.\//, "")}`;
        relTargets.set(id, norm);
      }
    }
  }
  const sheetSpecs = [];
  const wbEntry = entries.get("xl/workbook.xml");
  if (wbEntry) {
    const wbXml = decoder.decode(wbEntry);
    const sheetRe = /<sheet\b([^>]*)\/?>(?:<\/sheet>)?/g;
    let sMatch;
    let fallbackNum = 1;
    while ((sMatch = sheetRe.exec(wbXml)) !== null) {
      const attrs = sMatch[1] ?? "";
      const name = decodeXmlEntities(/\bname="([^"]+)"/.exec(attrs)?.[1] ?? `Sheet ${fallbackNum}`);
      const rId = /\br:id="([^"]+)"/.exec(attrs)?.[1];
      const resolvedPath = (rId ? relTargets.get(rId) : void 0) ?? `xl/worksheets/sheet${fallbackNum}.xml`;
      sheetSpecs.push({ name, path: resolvedPath });
      fallbackNum += 1;
    }
  }
  if (sheetSpecs.length === 0) {
    const sheetKeys = [...entries.keys()].filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k)).sort((a, b) => a.localeCompare(b, void 0, { numeric: true }));
    sheetKeys.forEach((key, idx) => {
      sheetSpecs.push({ name: `Sheet ${idx + 1}`, path: key });
    });
  }
  const MAX_RENDER_ROWS = 500;
  const MAX_RENDER_COLS = 60;
  const sheets = [];
  for (const spec of sheetSpecs) {
    const entry = entries.get(spec.path);
    if (!entry) continue;
    const xml = decoder.decode(entry);
    const rowRe = /<row\b([^>]*)>([\s\S]*?)<\/row>/g;
    const parsedRows = [];
    let totalRows = 0;
    let maxCols = 0;
    let rowMatch;
    while ((rowMatch = rowRe.exec(xml)) !== null) {
      totalRows += 1;
      if (parsedRows.length >= MAX_RENDER_ROWS) continue;
      const rowBody = rowMatch[2] ?? "";
      const cells = /* @__PURE__ */ new Map();
      const cellRe = /<c\b([^>]*)>([\s\S]*?)<\/c>/g;
      let cellMatch;
      let sequentialCol = 0;
      while ((cellMatch = cellRe.exec(rowBody)) !== null) {
        const attrs = cellMatch[1] ?? "";
        const body = cellMatch[2] ?? "";
        const ref = /\br="([A-Za-z]+)\d+"/.exec(attrs)?.[1];
        const colIdx = ref ? colLettersToIndex(ref) : sequentialCol;
        sequentialCol = colIdx + 1;
        if (colIdx >= MAX_RENDER_COLS) continue;
        const cellType = /\bt="([^"]+)"/.exec(attrs)?.[1] ?? "";
        let val = "";
        if (cellType === "s") {
          const v = /<v\b[^>]*>([^<]*)<\/v>/.exec(body)?.[1] ?? "";
          const idx = Number.parseInt(v.trim(), 10);
          val = Number.isFinite(idx) ? sharedStrings[idx] ?? "" : "";
        } else if (cellType === "inlineStr") {
          const tMatches = [...body.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)];
          val = tMatches.map((m) => decodeXmlEntities(m[1] ?? "")).join("");
        } else if (cellType === "b") {
          const v = /<v\b[^>]*>([^<]*)<\/v>/.exec(body)?.[1]?.trim();
          val = v === "1" ? "TRUE" : "FALSE";
        } else {
          const v = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(body)?.[1];
          val = v !== void 0 ? decodeXmlEntities(v) : "";
        }
        cells.set(colIdx, val);
        if (colIdx + 1 > maxCols) maxCols = colIdx + 1;
      }
      if (cells.size > 0) {
        const rowArr = new Array(Math.max(1, maxCols)).fill("");
        for (const [cIdx, val] of cells.entries()) {
          if (cIdx < rowArr.length) rowArr[cIdx] = val;
          else {
            while (rowArr.length < cIdx) rowArr.push("");
            rowArr.push(val);
          }
        }
        parsedRows.push(rowArr);
      } else {
        parsedRows.push([]);
      }
    }
    const normalizedRows = parsedRows.map((r) => {
      if (r.length >= maxCols) return r;
      return [...r, ...new Array(maxCols - r.length).fill("")];
    });
    sheets.push({
      name: spec.name,
      rows: normalizedRows,
      totalRows,
      totalCols: maxCols
    });
  }
  const plainText = sheets.map((s) => `--- ${s.name} ---
${sheetToTsv(s.rows)}`).join("\n\n");
  return {
    isLegacyBinary: false,
    sheets,
    plainText,
    legacySnippetLines: []
  };
}
async function parsePptxBytes(bytes) {
  if (isOle2CompoundFile(bytes)) {
    const lines = extractReadableBinaryLines(bytes, 50);
    return {
      isLegacyBinary: true,
      slides: [],
      plainText: lines.join("\n"),
      legacySnippetLines: lines
    };
  }
  const decoder = new TextDecoder("utf-8", { fatal: false });
  const entries = await extractZipEntries(bytes);
  const slideKeys = [...entries.keys()].filter((k) => /^ppt\/slides\/slide\d+\.xml$/i.test(k)).sort((a, b) => {
    const numA = Number.parseInt(/slide(\d+)\.xml/i.exec(a)?.[1] ?? "0", 10);
    const numB = Number.parseInt(/slide(\d+)\.xml/i.exec(b)?.[1] ?? "0", 10);
    return numA - numB;
  });
  const slides = [];
  for (let i = 0; i < slideKeys.length; i += 1) {
    const key = slideKeys[i];
    const slideNum = Number.parseInt(/slide(\d+)\.xml/i.exec(key)?.[1] ?? String(i + 1), 10);
    const entry = entries.get(key);
    if (!entry) continue;
    const xml = decoder.decode(entry);
    let title = "";
    const bullets = [];
    const tables = [];
    const spRe = /<p:sp\b[^>]*>([\s\S]*?)<\/p:sp>/g;
    let spMatch;
    while ((spMatch = spRe.exec(xml)) !== null) {
      const spXml = spMatch[1] ?? "";
      const phType = /<p:ph\b[^>]*type="([^"]+)"/.exec(spXml)?.[1]?.toLowerCase() ?? "";
      const isTitleShape = phType === "title" || phType === "ctrtitle";
      const pRe = /<a:p\b[^>]*>([\s\S]*?)<\/a:p>/g;
      let pMatch;
      while ((pMatch = pRe.exec(spXml)) !== null) {
        const tMatches = [...(pMatch[1] ?? "").matchAll(/<a:t\b[^>]*>([\s\S]*?)<\/a:t>/g)];
        const line = tMatches.map((m) => decodeXmlEntities(m[1] ?? "")).join("").trim();
        if (!line) continue;
        if (isTitleShape && !title) {
          title = line;
        } else {
          bullets.push(line);
        }
      }
    }
    const tblRe = /<a:tbl\b[^>]*>([\s\S]*?)<\/a:tbl>/g;
    let tblMatch;
    while ((tblMatch = tblRe.exec(xml)) !== null) {
      const rows = [];
      const trRe = /<a:tr\b[^>]*>([\s\S]*?)<\/a:tr>/g;
      let trMatch;
      while ((trMatch = trRe.exec(tblMatch[1] ?? "")) !== null) {
        const rowCells = [];
        const tcRe = /<a:tc\b[^>]*>([\s\S]*?)<\/a:tc>/g;
        let tcMatch;
        while ((tcMatch = tcRe.exec(trMatch[1] ?? "")) !== null) {
          const tMatches = [...(tcMatch[1] ?? "").matchAll(/<a:t\b[^>]*>([\s\S]*?)<\/a:t>/g)];
          rowCells.push(tMatches.map((m) => decodeXmlEntities(m[1] ?? "")).join("").trim());
        }
        if (rowCells.length > 0) rows.push(rowCells);
      }
      if (rows.length > 0) tables.push(rows);
    }
    let notes = "";
    const notesEntry = entries.get(`ppt/notesSlides/notesSlide${slideNum}.xml`);
    if (notesEntry) {
      const notesXml = decoder.decode(notesEntry);
      const noteTexts = [...notesXml.matchAll(/<a:t\b[^>]*>([\s\S]*?)<\/a:t>/g)].map((m) => decodeXmlEntities(m[1] ?? "").trim()).filter((t) => t && t !== String(slideNum));
      notes = noteTexts.join(" ");
    }
    slides.push({
      index: slideNum,
      title: title || `Slide ${slideNum}`,
      bullets,
      tables,
      notes
    });
  }
  const plainText = slides.map((s) => {
    const lines = [`Slide ${s.index}: ${s.title}`, ...s.bullets.map((b) => `- ${b}`)];
    for (const tbl of s.tables) {
      lines.push(tbl.map((r) => r.join("	")).join("\n"));
    }
    if (s.notes) lines.push(`Notes: ${s.notes}`);
    return lines.join("\n");
  }).join("\n\n");
  return {
    isLegacyBinary: false,
    slides,
    plainText,
    legacySnippetLines: []
  };
}
function parseDelimitedText(text, hintExt) {
  const firstLine = text.split(/\r?\n/)[0] ?? "";
  let delimiter = ",";
  if (hintExt?.toLowerCase() === "tsv") {
    delimiter = "	";
  } else {
    const tabCount = (firstLine.match(/\t/g) ?? []).length;
    const commaCount = (firstLine.match(/,/g) ?? []).length;
    const semiCount = (firstLine.match(/;/g) ?? []).length;
    if (tabCount > commaCount && tabCount >= semiCount) delimiter = "	";
    else if (semiCount > commaCount && semiCount > tabCount) delimiter = ";";
  }
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;
  const MAX_ROWS = 500;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && next === "\n") i += 1;
      row.push(cell);
      if (row.some((c) => c.length > 0)) {
        rows.push(row);
      }
      row = [];
      cell = "";
      if (rows.length >= MAX_ROWS) break;
    } else {
      cell += ch;
    }
  }
  if (rows.length < MAX_ROWS && (cell.length > 0 || row.length > 0)) {
    row.push(cell);
    if (row.some((c) => c.length > 0)) {
      rows.push(row);
    }
  }
  const totalCols = rows.reduce((max, r) => Math.max(max, r.length), 0);
  const padded = rows.map(
    (r) => r.length < totalCols ? [...r, ...new Array(totalCols - r.length).fill("")] : r
  );
  return {
    delimiter,
    rows: padded,
    totalRows: padded.length,
    totalCols,
    tsv: sheetToTsv(padded),
    htmlTable: sheetToHtmlTable(padded)
  };
}
function extractBestEffortPdfText(bytes) {
  const raw = new TextDecoder("latin1").decode(bytes);
  const extracted = [];
  const tjRe = /\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj/g;
  let match;
  while ((match = tjRe.exec(raw)) !== null && extracted.length < 400) {
    const txt = (match[1] ?? "").replace(/\\n/g, "\n").replace(/\\r/g, "").replace(/\\t/g, " ").replace(/\\\(/g, "(").replace(/\\\)/g, ")").replace(/\\\\/g, "\\").trim();
    if (txt) extracted.push(txt);
  }
  return extracted.join(" ").replace(/\s+/g, " ").trim();
}
const VALID_WEB_TABS = /* @__PURE__ */ new Set([
  "web-claude",
  "web-chatgpt",
  "web-gemini"
]);
const PROXIED_IMAGE_HOSTS = [
  "chatgpt.com",
  "chat.openai.com",
  "oaiusercontent.com",
  "openai.com",
  "claude.ai",
  "anthropic.com",
  "gemini.google.com",
  "googleusercontent.com",
  "gstatic.com"
];
function isPrivateOrLocalHostname(hostname) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host) return true;
  if (host === "localhost" || host.endsWith(".local") || host === "0.0.0.0" || host === "::1") {
    return true;
  }
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!ipv4Match) return false;
  const a = Number(ipv4Match[1]);
  const b = Number(ipv4Match[2]);
  if (a === 127 || a === 10 || a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  return false;
}
function isAllowedRemoteImageUrl(rawUrl) {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return false;
    if (isPrivateOrLocalHostname(parsed.hostname)) return false;
    return true;
  } catch {
    return false;
  }
}
function shouldProxyImageByDefault(rawUrl) {
  if (!isAllowedRemoteImageUrl(rawUrl)) return false;
  try {
    const host = new URL(rawUrl.trim()).hostname.toLowerCase();
    return PROXIED_IMAGE_HOSTS.some((suffix) => host === suffix || host.endsWith(`.${suffix}`));
  } catch {
    return false;
  }
}
function buildMediaProxyUrl(rawUrl, providerId) {
  const tab = providerId && VALID_WEB_TABS.has(providerId) ? providerId : "auto";
  return `switchboard-media://proxy?tab=${encodeURIComponent(tab)}&url=${encodeURIComponent(rawUrl)}`;
}
const MATH_TOKEN_REGEX = /^@@SWBMATH_(I|D)_(\d+)@@$/;
function findClosingUnescapedDollar(input, from) {
  for (let k = from; k < input.length; k++) {
    const ch = input[k];
    if (ch === "\\") {
      k += 1;
      continue;
    }
    if (ch === "\n" || ch === "\r" || ch === "`") {
      return -1;
    }
    if (ch === "$") {
      const prev = input[k - 1];
      const next = input[k + 1];
      if (!prev || /\s/.test(prev)) continue;
      if (next && /\d/.test(next)) continue;
      const inner = input.slice(from, k);
      if (/^\d[\d,.]*\s/.test(inner) && !/[=<>+*/^_{}\\]/.test(inner)) {
        return -1;
      }
      return k;
    }
  }
  return -1;
}
function findClosingDoubleDollar(input, from) {
  for (let k = from; k < input.length - 1; k++) {
    if (input[k] === "\\") {
      k += 1;
      continue;
    }
    if (input[k] === "$" && input[k + 1] === "$") {
      const inner = input.slice(from, k);
      if (/(?:^|[^\\])\$/.test(inner)) {
        return -1;
      }
      return k;
    }
  }
  return -1;
}
function findClosingEscapedPair(input, from, closeChar, stopOnBlankLine) {
  for (let k = from; k < input.length - 1; k++) {
    if (stopOnBlankLine && input[k] === "\n" && input[k + 1] === "\n") {
      return -1;
    }
    if (input[k] === "\\") {
      if (input[k + 1] === closeChar) {
        return k;
      }
      k += 1;
    }
  }
  return -1;
}
function preprocessLatexMarkdown(raw) {
  if (!raw) return { markdown: "", tokens: [] };
  const tokens = [];
  let out = "";
  let i = 0;
  while (i < raw.length) {
    if (raw[i] === "`" && raw[i + 1] === "`" && raw[i + 2] === "`") {
      const atLineStart = i === 0 || raw[i - 1] === "\n";
      if (atLineStart) {
        let fenceLen = 3;
        while (raw[i + fenceLen] === "`") fenceLen += 1;
        const fenceStr = "`".repeat(fenceLen);
        const closeIdx = raw.indexOf(`
${fenceStr}`, i + fenceLen);
        if (closeIdx >= 0) {
          let end = closeIdx + 1 + fenceLen;
          while (raw[end] === "`") end += 1;
          out += raw.slice(i, end);
          i = end;
          continue;
        }
        out += raw.slice(i);
        break;
      }
    }
    if (raw[i] === "`") {
      let ticks = 1;
      while (raw[i + ticks] === "`") ticks += 1;
      const delim = "`".repeat(ticks);
      let searchFrom = i + ticks;
      let matchedEnd = -1;
      while (searchFrom < raw.length) {
        const idx = raw.indexOf(delim, searchFrom);
        if (idx < 0) break;
        if (raw[idx - 1] !== "`" && raw[idx + ticks] !== "`") {
          matchedEnd = idx + ticks;
          break;
        }
        searchFrom = idx + 1;
      }
      if (matchedEnd > 0) {
        out += raw.slice(i, matchedEnd);
        i = matchedEnd;
        continue;
      }
    }
    if (raw[i] === "\\") {
      const next = raw[i + 1];
      if (next === "[") {
        const close = findClosingEscapedPair(raw, i + 2, "]", false);
        if (close > i + 2) {
          const tex = raw.slice(i + 2, close).trim();
          if (tex) {
            const idx = tokens.length;
            tokens.push({ tex, display: true });
            out += `\`@@SWBMATH_D_${idx}@@\``;
            i = close + 2;
            continue;
          }
        }
      } else if (next === "(") {
        const close = findClosingEscapedPair(raw, i + 2, ")", true);
        if (close > i + 2) {
          const tex = raw.slice(i + 2, close).trim();
          if (tex) {
            const idx = tokens.length;
            tokens.push({ tex, display: false });
            out += `\`@@SWBMATH_I_${idx}@@\``;
            i = close + 2;
            continue;
          }
        }
      } else if (next) {
        out += raw.slice(i, i + 2);
        i += 2;
        continue;
      }
    }
    if (raw[i] === "$" && raw[i + 1] === "$") {
      const close = findClosingDoubleDollar(raw, i + 2);
      if (close > i + 2) {
        const tex = raw.slice(i + 2, close).trim();
        if (tex) {
          const idx = tokens.length;
          tokens.push({ tex, display: true });
          out += `\`@@SWBMATH_D_${idx}@@\``;
          i = close + 2;
          continue;
        }
      }
    }
    if (raw[i] === "$" && raw[i + 1] && !/\s/.test(raw[i + 1]) && raw[i + 1] !== "$") {
      const close = findClosingUnescapedDollar(raw, i + 1);
      if (close > i + 1) {
        const tex = raw.slice(i + 1, close).trim();
        if (tex) {
          const idx = tokens.length;
          tokens.push({ tex, display: false });
          out += `\`@@SWBMATH_I_${idx}@@\``;
          i = close + 1;
          continue;
        }
      }
    }
    out += raw[i];
    i += 1;
  }
  return { markdown: out, tokens };
}
function MathSpan({ tex, display }) {
  const html = reactExports.useMemo(() => {
    try {
      return katex.renderToString(tex, {
        displayMode: display,
        throwOnError: false,
        strict: "ignore",
        output: "htmlAndMathml"
      });
    } catch {
      return null;
    }
  }, [tex, display]);
  if (!html) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "rounded bg-sidebar px-1.5 py-0.5 font-mono text-[12px] text-accent", children: display ? `$$${tex}$$` : `$${tex}$` });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "span",
    {
      className: display ? "sb-math-display my-2 block overflow-x-auto text-center" : "sb-math-inline inline-block align-baseline",
      dangerouslySetInnerHTML: { __html: html }
    }
  );
}
function getInitialImageSrc(rawSrc, providerId) {
  const trimmed = rawSrc.trim();
  if (trimmed.startsWith("data:image/") || trimmed.startsWith("switchboard-media://")) {
    return { src: trimmed, proxied: false };
  }
  if (shouldProxyImageByDefault(trimmed)) {
    return { src: buildMediaProxyUrl(trimmed, providerId), proxied: true };
  }
  return { src: trimmed, proxied: false };
}
function ChatImage({
  src,
  alt,
  providerId,
  onOpenAsArtifact
}) {
  const initial = getInitialImageSrc(src, providerId);
  const [activeSrc, setActiveSrc] = reactExports.useState(initial.src);
  const [triedProxy, setTriedProxy] = reactExports.useState(initial.proxied);
  const [failed, setFailed] = reactExports.useState(false);
  const [zoomed, setZoomed] = reactExports.useState(false);
  reactExports.useEffect(() => {
    const next = getInitialImageSrc(src, providerId);
    setActiveSrc(next.src);
    setTriedProxy(next.proxied);
    setFailed(false);
    setZoomed(false);
  }, [src, providerId]);
  const canOpenExternally = isAllowedRemoteImageUrl(src);
  if (failed) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "my-1.5 mr-2 inline-flex items-center gap-1.5 rounded-lg border border-subtle bg-sidebar px-2.5 py-1.5 text-xs text-muted", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(ImageOff, { className: "h-3.5 w-3.5 shrink-0 text-accent" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate max-w-[260px]", children: alt || "Image unavailable" }),
      canOpenExternally && /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "a",
        {
          href: src,
          target: "_blank",
          rel: "noreferrer",
          className: "inline-flex items-center gap-1 text-accent underline underline-offset-2 hover:text-accent-hover",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Open" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { className: "h-3 w-3" })
          ]
        }
      )
    ] });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "group/img relative my-1.5 mr-2 inline-block max-w-full align-top", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "img",
      {
        src: activeSrc,
        alt: alt || "Image",
        loading: "lazy",
        referrerPolicy: "no-referrer",
        onClick: () => setZoomed(true),
        onError: () => {
          if (!triedProxy && isAllowedRemoteImageUrl(src)) {
            setTriedProxy(true);
            setActiveSrc(buildMediaProxyUrl(src, providerId));
          } else {
            setFailed(true);
          }
        },
        className: "max-h-72 w-auto max-w-full cursor-zoom-in rounded-xl border border-subtle bg-sidebar object-contain transition hover:border-accent/60"
      }
    ),
    onOpenAsArtifact && /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "button",
      {
        type: "button",
        "data-icon-anim": "pop",
        onClick: (e) => {
          e.stopPropagation();
          onOpenAsArtifact(activeSrc, alt);
        },
        title: "Open image in Artifacts",
        className: "sb-magnetic absolute right-2 top-2 inline-flex items-center gap-1 rounded-lg bg-surface/90 px-2 py-1 text-[11px] font-medium text-primary opacity-0 shadow-sm ring-1 ring-subtle backdrop-blur-sm transition group-hover/img:opacity-100 hover:ring-accent",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(PanelRightOpen, { className: "sb-icon h-3 w-3 text-accent" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Artifacts" })
        ]
      }
    ),
    zoomed && reactDomExports.createPortal(
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "div",
        {
          className: "sb-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6 backdrop-blur-sm",
          onClick: () => setZoomed(false),
          children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              className: "sb-modal-panel relative flex max-h-[90vh] max-w-[90vw] flex-col items-end gap-2",
              onClick: (e) => e.stopPropagation(),
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                  onOpenAsArtifact && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      type: "button",
                      "data-icon-anim": "pop",
                      onClick: () => {
                        onOpenAsArtifact(activeSrc, alt);
                        setZoomed(false);
                      },
                      className: "sb-magnetic inline-flex items-center gap-1 rounded-lg bg-surface px-2.5 py-1 text-xs text-primary ring-1 ring-subtle hover:ring-accent",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(PanelRightOpen, { className: "sb-icon h-3.5 w-3.5 text-accent" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Open in Artifacts" })
                      ]
                    }
                  ),
                  canOpenExternally && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "a",
                    {
                      href: src,
                      target: "_blank",
                      rel: "noreferrer",
                      className: "sb-magnetic inline-flex items-center gap-1 rounded-lg bg-surface px-2.5 py-1 text-xs text-primary ring-1 ring-subtle hover:ring-accent",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { className: "h-3.5 w-3.5" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Open Original" })
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "button",
                      "data-icon-anim": "pop",
                      onClick: () => setZoomed(false),
                      "aria-label": "Close image preview",
                      className: "sb-magnetic rounded-lg bg-surface p-1.5 text-primary ring-1 ring-subtle hover:ring-accent",
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "sb-icon h-4 w-4" })
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "img",
                  {
                    src: activeSrc,
                    alt: alt || "Image",
                    className: "max-h-[82vh] max-w-[88vw] rounded-xl border border-subtle bg-sidebar object-contain"
                  }
                )
              ]
            }
          )
        }
      ),
      document.body
    )
  ] });
}
function CodeBlock({
  language,
  code,
  onOpenAsArtifact
}) {
  const [copied, setCopied] = reactExports.useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "my-2.5 overflow-hidden rounded-xl border border-subtle bg-sidebar", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-subtle bg-app px-3 py-1.5 text-[11px] text-muted", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono uppercase tracking-wide", children: language || "text" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
        onOpenAsArtifact && /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            "data-icon-anim": "pop",
            onClick: () => onOpenAsArtifact(code, language || "text"),
            className: "sb-magnetic inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-accent hover:bg-surface",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(PanelRightOpen, { className: "sb-icon h-3 w-3" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Open in Artifacts" })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            "data-icon-anim": "pop",
            onClick: () => void handleCopy(),
            className: "sb-magnetic inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-surface hover:text-primary",
            children: [
              copied ? /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "sb-icon h-3 w-3 text-emerald-600 dark:text-emerald-400" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { className: "sb-icon h-3 w-3" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copied ? "Copied" : "Copy" })
            ]
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("pre", { className: "overflow-x-auto p-3 text-xs leading-relaxed text-primary", children: /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "font-mono", children: code }) })
  ] });
}
function MarkdownMessage({
  content,
  providerId,
  onOpenAsArtifact,
  onOpenImageAsArtifact
}) {
  const prepared = reactExports.useMemo(() => preprocessLatexMarkdown(content), [content]);
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-2 text-sm leading-relaxed text-primary break-words", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
    Markdown,
    {
      remarkPlugins: [remarkGfm],
      components: {
        img: ({ src, alt }) => src ? /* @__PURE__ */ jsxRuntimeExports.jsx(
          ChatImage,
          {
            src,
            alt,
            providerId,
            onOpenAsArtifact: onOpenImageAsArtifact
          }
        ) : null,
        h1: ({ children }) => /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "mt-3 text-lg font-semibold text-primary", children }),
        h2: ({ children }) => /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "mt-2.5 text-base font-semibold text-primary", children }),
        h3: ({ children }) => /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "mt-2 text-sm font-semibold text-primary", children }),
        p: ({ children }) => /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "leading-relaxed", children }),
        ul: ({ children }) => /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "list-disc space-y-1 pl-5", children }),
        ol: ({ children }) => /* @__PURE__ */ jsxRuntimeExports.jsx("ol", { className: "list-decimal space-y-1 pl-5", children }),
        li: ({ children }) => /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children }),
        blockquote: ({ children }) => /* @__PURE__ */ jsxRuntimeExports.jsx("blockquote", { className: "border-l-2 border-accent/60 pl-3 text-muted italic", children }),
        a: ({ href, children }) => /* @__PURE__ */ jsxRuntimeExports.jsx(
          "a",
          {
            href,
            target: "_blank",
            rel: "noreferrer",
            className: "text-accent underline underline-offset-2 hover:text-accent-hover",
            children
          }
        ),
        table: ({ children }) => /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "my-2 overflow-x-auto rounded-lg border border-subtle", children: /* @__PURE__ */ jsxRuntimeExports.jsx("table", { className: "w-full text-left text-xs", children }) }),
        thead: ({ children }) => /* @__PURE__ */ jsxRuntimeExports.jsx("thead", { className: "border-b border-subtle bg-app text-muted", children }),
        th: ({ children }) => /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "px-3 py-2 font-medium", children }),
        td: ({ children }) => /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "border-t border-subtle/60 px-3 py-2", children }),
        pre: ({ children }) => /* @__PURE__ */ jsxRuntimeExports.jsx(jsxRuntimeExports.Fragment, { children }),
        code: ({ className, children }) => {
          const raw = String(children ?? "").replace(/\n$/, "");
          if (!className) {
            const mathMatch = MATH_TOKEN_REGEX.exec(raw);
            if (mathMatch) {
              const tokenIdx = Number(mathMatch[2]);
              const token = prepared.tokens[tokenIdx];
              if (token) {
                return /* @__PURE__ */ jsxRuntimeExports.jsx(MathSpan, { tex: token.tex, display: token.display });
              }
            }
          }
          const langMatch = /language-([a-zA-Z0-9_+-]+)/.exec(className ?? "");
          const isBlock = Boolean(langMatch) || raw.includes("\n");
          if (!isBlock) {
            return /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "rounded bg-sidebar px-1.5 py-0.5 font-mono text-[12px] text-accent", children });
          }
          return /* @__PURE__ */ jsxRuntimeExports.jsx(
            CodeBlock,
            {
              language: langMatch?.[1] ?? "text",
              code: raw,
              onOpenAsArtifact
            }
          );
        }
      },
      children: prepared.markdown
    }
  ) });
}
const ArtifactsPane = reactExports.lazy(
  () => __vitePreload(() => import("./ArtifactsPane-2h3hY4Qj.js"), true ? __vite__mapDeps([0,1,2,3,4]) : void 0, import.meta.url).then((m) => ({ default: m.ArtifactsPane }))
);
const MAX_ATTACHMENTS = 6;
const MAX_ATTACHMENT_BYTES = 15 * 1024 * 1024;
const EMPTY_ATTACHMENTS = [];
const TEXT_ATTACHMENT_EXT_RE = /\.(txt|md|markdown|json|csv|tsv|ts|tsx|js|jsx|mjs|cjs|py|java|c|cpp|h|hpp|cs|go|rs|rb|php|sh|bash|ps1|sql|yaml|yml|toml|ini|xml|html|css|scss|svg|log|env)$/i;
function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
function isTextLikeFile(file) {
  if (file.type.startsWith("text/")) return true;
  if (file.type === "application/json" || file.type === "application/xml" || file.type === "application/javascript" || file.type === "application/typescript") {
    return true;
  }
  return TEXT_ATTACHMENT_EXT_RE.test(file.name);
}
async function readFileAsChatAttachment(file) {
  if (file.size > MAX_ATTACHMENT_BYTES) return null;
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error ?? new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
  const commaIdx = dataUrl.indexOf(",");
  const dataBase64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  if (!dataBase64) return null;
  let textContent = null;
  if (isTextLikeFile(file) && file.size <= 48 * 1024) {
    try {
      textContent = await file.text();
    } catch {
      textContent = null;
    }
  }
  const mimeType = file.type || (textContent !== null ? "text/plain" : "application/octet-stream");
  const kind = mimeType.startsWith("image/") ? "image" : "file";
  return {
    id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: file.name || (kind === "image" ? "pasted-image.png" : "attachment"),
    mimeType,
    size: file.size,
    kind,
    dataBase64,
    textContent
  };
}
const ROUTING_OPTIONS = [
  { id: "smart_stretcher", label: "Smart Quota Stretcher" },
  { id: "max_intelligence", label: "Max Intelligence (AA)" },
  { id: "fastest", label: "Fastest Response (AA TPS)" },
  { id: "manual_pin", label: "Manual Pin + Failover" }
];
const WEB_PLATFORM_LABELS = {
  "web-claude": "Claude.ai",
  "web-chatgpt": "ChatGPT",
  "web-gemini": "Gemini"
};
function inferArtifactTypeFromLang(lang) {
  const lower = lang.toLowerCase();
  if (lower === "html") return "html";
  if (lower === "svg") return "svg";
  if (lower === "mermaid") return "mermaid";
  if (lower === "md" || lower === "markdown") return "markdown";
  if (lower === "csv" || lower === "tsv") return "csv";
  return "code";
}
function ChatView() {
  const {
    threads,
    activeThreadId,
    temporaryChatActive,
    temporarySessionId,
    draftsByKey,
    pendingAttachmentsByKey,
    settings,
    providerStatuses,
    artifactsOpen,
    setArtifactsOpen,
    setPromptDraft,
    setPendingAttachmentsForKey,
    clearComposerKey,
    createThread,
    startTemporaryChat,
    exitTemporaryChat,
    refreshThreads,
    refreshProviderStatuses,
    refreshWebSessions,
    openWebTab,
    setDefaultRoutingProfile,
    setSettingsModalOpen,
    setMemoryModalOpen,
    setActiveMode
  } = useAppStore();
  const [messages, setMessages] = reactExports.useState([]);
  const [artifacts, setArtifacts] = reactExports.useState([]);
  const [tempMessages, setTempMessages] = reactExports.useState([]);
  const [tempArtifacts, setTempArtifacts] = reactExports.useState([]);
  const [selectedArtifactId, setSelectedArtifactId] = reactExports.useState(null);
  const [selectedArtifactVersion, setSelectedArtifactVersion] = reactExports.useState(null);
  const [availableModels, setAvailableModels] = reactExports.useState([]);
  const [pinnedModelKey, setPinnedModelKey] = reactExports.useState("web-claude:claude-sonnet-5-5");
  const draftKey = temporaryChatActive ? temporarySessionId ?? "__temp__" : activeThreadId ?? "__new__";
  const draft = draftsByKey[draftKey] ?? "";
  const pendingAttachments = pendingAttachmentsByKey[draftKey] ?? EMPTY_ATTACHMENTS;
  const setDraft = reactExports.useCallback(
    (text) => setPromptDraft(draftKey, text),
    [draftKey, setPromptDraft]
  );
  const setPendingAttachments = reactExports.useCallback(
    (updater) => setPendingAttachmentsForKey(draftKey, updater),
    [draftKey, setPendingAttachmentsForKey]
  );
  const [streaming, setStreaming] = reactExports.useState(null);
  const [pendingApproval, setPendingApproval] = reactExports.useState(null);
  const [streamError, setStreamError] = reactExports.useState(null);
  const [copiedHandoff, setCopiedHandoff] = reactExports.useState(false);
  const [copiedPromptId, setCopiedPromptId] = reactExports.useState(null);
  const [reconnectingWeb, setReconnectingWeb] = reactExports.useState(false);
  const [attachNotice, setAttachNotice] = reactExports.useState(null);
  const [isDragOver, setIsDragOver] = reactExports.useState(false);
  const [zoomedAttachment, setZoomedAttachment] = reactExports.useState(
    null
  );
  const scrollRef = reactExports.useRef(null);
  const fileInputRef = reactExports.useRef(null);
  const temporaryActiveRef = reactExports.useRef(temporaryChatActive);
  temporaryActiveRef.current = temporaryChatActive;
  const temporarySessionRef = reactExports.useRef(temporarySessionId);
  temporarySessionRef.current = temporarySessionId;
  reactExports.useEffect(() => {
    setTempMessages([]);
    setTempArtifacts([]);
    setStreamError(null);
    if (temporaryChatActive) {
      setSelectedArtifactId(null);
      setSelectedArtifactVersion(null);
    }
  }, [temporaryChatActive, temporarySessionId]);
  reactExports.useEffect(() => {
    setAttachNotice(null);
  }, [draftKey]);
  const handleCopyPrompt = async (messageId, promptText) => {
    if (!promptText) return;
    try {
      await navigator.clipboard.writeText(promptText);
      setCopiedPromptId(messageId);
      setTimeout(() => {
        setCopiedPromptId((prev) => prev === messageId ? null : prev);
      }, 1800);
    } catch {
    }
  };
  const activeThread = threads.find((t) => t.id === activeThreadId) ?? null;
  const readyProviders = providerStatuses.filter((p) => p.enabled && p.ready);
  const groupedModels = reactExports.useMemo(() => {
    const groups = /* @__PURE__ */ new Map();
    for (const model of availableModels) {
      const existing = groups.get(model.providerId);
      if (existing) {
        existing.models.push(model);
      } else {
        groups.set(model.providerId, {
          label: model.providerName,
          models: [model]
        });
      }
    }
    return [...groups.entries()];
  }, [availableModels]);
  const handleReconnectWebSessions = async () => {
    setReconnectingWeb(true);
    try {
      await refreshWebSessions(true);
    } finally {
      setReconnectingWeb(false);
    }
  };
  const loadArtifacts = reactExports.useCallback(async (threadId) => {
    const list = await window.switchboard.artifacts.listByThread(threadId);
    setArtifacts(list);
    return list;
  }, []);
  reactExports.useEffect(() => {
    if (settings.defaultRoutingProfile !== "manual_pin") return;
    void window.switchboard.quota.getSnapshot().then((snap) => {
      setAvailableModels(snap.models);
      if (snap.models.length > 0 && !snap.models.some((m) => m.modelKey === pinnedModelKey)) {
        setPinnedModelKey(snap.models[0].modelKey);
      }
    });
  }, [settings.defaultRoutingProfile, providerStatuses, pinnedModelKey]);
  reactExports.useEffect(() => {
    if (!activeThreadId) {
      setMessages([]);
      setArtifacts([]);
      setSelectedArtifactId(null);
      setSelectedArtifactVersion(null);
      return;
    }
    let cancelled = false;
    void Promise.all([
      window.switchboard.chat.listMessages(activeThreadId),
      window.switchboard.artifacts.listByThread(activeThreadId)
    ]).then(([msgs, arts]) => {
      if (!cancelled) {
        setMessages(msgs);
        setArtifacts(arts);
        setSelectedArtifactId(arts[0]?.id ?? null);
        setSelectedArtifactVersion(arts[0]?.currentVersion ?? null);
        setStreamError(null);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeThreadId]);
  reactExports.useEffect(() => {
    const unsubscribe = window.switchboard.chat.onStreamEvent((event) => {
      if (event.type === "route_selected") {
        setStreaming((prev) => ({
          requestId: event.requestId,
          threadId: event.threadId,
          candidate: event.candidate,
          reasonSummary: event.reasonSummary,
          text: "",
          thinking: "",
          bridgeStatus: null,
          failovers: prev?.requestId === event.requestId ? prev.failovers : [],
          toolEvents: prev?.requestId === event.requestId ? prev.toolEvents : []
        }));
      } else if (event.type === "bridge_status") {
        setStreaming(
          (prev) => prev && prev.requestId === event.requestId ? { ...prev, bridgeStatus: event.status } : prev
        );
      } else if (event.type === "model_confirmed") {
        setStreaming(
          (prev) => prev && prev.requestId === event.requestId ? {
            ...prev,
            candidate: prev.candidate ? {
              ...prev.candidate,
              modelId: event.modelId,
              displayName: event.displayName
            } : prev.candidate,
            reasonSummary: event.note ? `${event.note} • ${prev.reasonSummary}` : prev.reasonSummary
          } : prev
        );
      } else if (event.type === "delta") {
        setStreaming(
          (prev) => prev && prev.requestId === event.requestId ? { ...prev, text: prev.text + event.text, bridgeStatus: null } : prev
        );
      } else if (event.type === "thinking") {
        setStreaming(
          (prev) => prev && prev.requestId === event.requestId ? { ...prev, thinking: prev.thinking + event.text } : prev
        );
      } else if (event.type === "tool_approval_required") {
        setPendingApproval({
          approvalId: event.approvalId,
          serverName: event.serverName,
          qualifiedName: event.qualifiedName,
          args: event.args
        });
      } else if (event.type === "tool_call_started") {
        setPendingApproval(null);
        setStreaming(
          (prev) => prev && prev.requestId === event.requestId ? {
            ...prev,
            toolEvents: [
              ...prev.toolEvents,
              {
                toolUseId: event.toolUseId,
                qualifiedName: event.qualifiedName,
                status: "running"
              }
            ]
          } : prev
        );
      } else if (event.type === "tool_call_result") {
        setStreaming(
          (prev) => prev && prev.requestId === event.requestId ? {
            ...prev,
            toolEvents: prev.toolEvents.map(
              (t) => t.toolUseId === event.toolUseId ? { ...t, status: event.isError ? "error" : "done", output: event.output } : t
            )
          } : prev
        );
      } else if (event.type === "failover") {
        setStreaming(
          (prev) => prev && prev.requestId === event.requestId ? {
            ...prev,
            text: "",
            thinking: "",
            bridgeStatus: null,
            failovers: [
              ...prev.failovers,
              { fromDisplayName: event.fromDisplayName, reason: event.reason }
            ]
          } : prev
        );
      } else if (event.type === "done") {
        setPendingApproval(null);
        setStreaming((prev) => prev?.requestId === event.requestId ? null : prev);
        const isTempTarget = temporaryActiveRef.current && event.threadId === temporarySessionRef.current;
        if (isTempTarget) {
          setTempMessages(
            (prev) => prev.some((m) => m.id === event.message.id) ? prev : [...prev, event.message]
          );
        } else {
          setMessages(
            (prev) => prev.some((m) => m.id === event.message.id) ? prev : [...prev, event.message]
          );
          const refs = event.message.blocks.filter((b) => b.type === "artifact_ref");
          void loadArtifacts(event.threadId).then(() => {
            const firstRef = refs[0];
            if (firstRef && firstRef.type === "artifact_ref") {
              setSelectedArtifactId(firstRef.artifactId);
              setSelectedArtifactVersion(firstRef.version);
              setArtifactsOpen(true);
            }
          });
          void refreshThreads();
        }
        void refreshProviderStatuses();
      } else if (event.type === "aborted") {
        setStreaming((prev) => prev?.requestId === event.requestId ? null : prev);
        if (event.partialMessage) {
          const isTempTarget = temporaryActiveRef.current && event.threadId === temporarySessionRef.current;
          if (isTempTarget) {
            setTempMessages(
              (prev) => prev.some((m) => m.id === event.partialMessage.id) ? prev : [...prev, event.partialMessage]
            );
          } else {
            setMessages(
              (prev) => prev.some((m) => m.id === event.partialMessage.id) ? prev : [...prev, event.partialMessage]
            );
          }
        }
      } else if (event.type === "error") {
        setStreaming((prev) => prev?.requestId === event.requestId ? null : prev);
        setStreamError({
          message: event.message,
          code: event.code,
          handoffMarkdown: event.handoffMarkdown,
          actionTabId: event.actionTabId
        });
        void refreshProviderStatuses();
      }
    });
    return unsubscribe;
  }, [loadArtifacts, refreshThreads, refreshProviderStatuses, setArtifactsOpen]);
  const activeMessages = temporaryChatActive ? tempMessages : messages;
  const activeArtifacts = temporaryChatActive ? tempArtifacts : artifacts;
  reactExports.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activeMessages, streaming?.text]);
  const processSelectedFiles = async (fileList) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;
    const remainingSlots = MAX_ATTACHMENTS - pendingAttachments.length;
    if (remainingSlots <= 0) {
      setAttachNotice(`Maximum ${MAX_ATTACHMENTS} attachments per message.`);
      return;
    }
    const added = [];
    let skippedLarge = false;
    for (const file of incoming.slice(0, remainingSlots)) {
      if (file.size > MAX_ATTACHMENT_BYTES) {
        skippedLarge = true;
        continue;
      }
      const parsed = await readFileAsChatAttachment(file);
      if (parsed) {
        added.push(parsed);
      }
    }
    if (added.length > 0) {
      setPendingAttachments((prev) => [...prev, ...added].slice(0, MAX_ATTACHMENTS));
    }
    if (skippedLarge) {
      setAttachNotice("Files larger than 15 MB were skipped.");
    } else if (incoming.length > remainingSlots) {
      setAttachNotice(`Only up to ${MAX_ATTACHMENTS} attachments can be added per message.`);
    } else {
      setAttachNotice(null);
    }
  };
  const handlePaste = (e) => {
    const files = e.clipboardData?.files;
    if (files && files.length > 0) {
      e.preventDefault();
      void processSelectedFiles(files);
    }
  };
  const handleDragOver = (e) => {
    e.preventDefault();
    if (!isDragOver) setIsDragOver(true);
  };
  const handleDragLeave = (e) => {
    if (e.currentTarget.contains(e.relatedTarget)) return;
    setIsDragOver(false);
  };
  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
      void processSelectedFiles(e.dataTransfer.files);
    }
  };
  const handleSend = async () => {
    const text = draft.trim();
    if (!text && pendingAttachments.length === 0 || streaming) return;
    setStreamError(null);
    setAttachNotice(null);
    const attachmentsToSend = pendingAttachments;
    const sendDraftKey = draftKey;
    if (temporaryChatActive) {
      const targetTempId = temporarySessionId ?? `temp-${Date.now()}`;
      const ephemeralHistory = tempMessages.filter(
        (m) => m.role === "user" || m.role === "assistant"
      ).map((m) => ({
        role: m.role,
        text: m.blocks.filter((b) => b.type === "text").map((b) => b.text).join("\n\n").trim(),
        providerId: m.providerId,
        modelId: m.modelId
      })).filter((item) => item.text.length > 0);
      clearComposerKey(sendDraftKey);
      const ack2 = await window.switchboard.chat.sendMessage({
        threadId: targetTempId,
        prompt: text,
        profile: settings.defaultRoutingProfile,
        pinnedModelKey: settings.defaultRoutingProfile === "manual_pin" ? pinnedModelKey : null,
        temporary: true,
        ephemeralHistory,
        attachments: attachmentsToSend
      });
      setTempMessages((prev) => [...prev, ack2.userMessage]);
      setStreaming({
        requestId: ack2.requestId,
        threadId: targetTempId,
        candidate: null,
        reasonSummary: "Temporary chat • routing via Artificial Analysis...",
        text: "",
        thinking: "",
        bridgeStatus: null,
        failovers: [],
        toolEvents: []
      });
      return;
    }
    let targetThreadId = activeThreadId;
    if (!targetThreadId) {
      const created = await createThread({ mode: "chat" });
      if (!created) return;
      targetThreadId = created.id;
    }
    clearComposerKey(sendDraftKey);
    const ack = await window.switchboard.chat.sendMessage({
      threadId: targetThreadId,
      prompt: text,
      profile: settings.defaultRoutingProfile,
      pinnedModelKey: settings.defaultRoutingProfile === "manual_pin" ? pinnedModelKey : null,
      attachments: attachmentsToSend
    });
    setMessages((prev) => [...prev, ack.userMessage]);
    setStreaming({
      requestId: ack.requestId,
      threadId: targetThreadId,
      candidate: null,
      reasonSummary: "Classifying prompt & scoring Artificial Analysis models...",
      text: "",
      thinking: "",
      bridgeStatus: null,
      failovers: [],
      toolEvents: []
    });
    void refreshThreads();
  };
  const handleAbort = async () => {
    if (!streaming) return;
    await window.switchboard.chat.abort(streaming.requestId);
  };
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };
  const handleOpenFileAsArtifact = async (input) => {
    if (temporaryChatActive) {
      const now = Date.now();
      const tempId = `temp-art-${now}`;
      const tempArt = {
        id: tempId,
        threadId: temporarySessionId ?? "temp",
        title: input.title,
        artifactType: input.artifactType,
        language: input.language,
        currentVersion: 1,
        createdAt: now,
        updatedAt: now,
        versions: [
          {
            id: `${tempId}-v1`,
            artifactId: tempId,
            version: 1,
            content: input.content,
            authoredByModel: "user",
            createdAt: now
          }
        ]
      };
      setTempArtifacts((prev) => [tempArt, ...prev]);
      setSelectedArtifactId(tempId);
      setSelectedArtifactVersion(1);
      setArtifactsOpen(true);
      return;
    }
    let tid = activeThreadId;
    if (!tid) {
      const created = await createThread({ mode: "chat" });
      if (!created) return;
      tid = created.id;
    }
    const saved = await window.switchboard.artifacts.upsert({
      threadId: tid,
      title: input.title,
      artifactType: input.artifactType,
      language: input.language,
      content: input.content,
      authoredByModel: "user"
    });
    await loadArtifacts(tid);
    setSelectedArtifactId(saved.id);
    setSelectedArtifactVersion(saved.currentVersion);
    setArtifactsOpen(true);
  };
  const handleOpenCodeAsArtifact = async (code, language) => {
    await handleOpenFileAsArtifact({
      title: `${language.toUpperCase()} Artifact`,
      artifactType: inferArtifactTypeFromLang(language),
      language,
      content: code
    });
  };
  const handleOpenImageAsArtifact = async (src, alt) => {
    const inferred = inferArtifactTypeFromFile(alt || "image.png", "image/png");
    await handleOpenFileAsArtifact({
      title: alt?.trim() || "Generated Image.png",
      artifactType: inferred.artifactType === "svg" ? "svg" : "image",
      language: inferred.language ?? "png",
      content: src
    });
  };
  const handleOpenAttachmentAsArtifact = async (att) => {
    const inferred = inferArtifactTypeFromFile(att.name, att.mimeType);
    const isTextType = inferred.artifactType === "code" || inferred.artifactType === "html" || inferred.artifactType === "svg" || inferred.artifactType === "mermaid" || inferred.artifactType === "markdown" || inferred.artifactType === "csv";
    let content = att.dataUrl;
    if (isTextType && isDataUrl(att.dataUrl)) {
      const bytes = dataUrlToBytes(att.dataUrl);
      if (bytes) {
        content = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
      }
    }
    await handleOpenFileAsArtifact({
      title: att.name,
      artifactType: inferred.artifactType,
      language: inferred.language,
      content
    });
  };
  const handleCopyAndOpenWebTab = async (tabId) => {
    if (activeThreadId) {
      await window.switchboard.webTabs.copyHandoff(activeThreadId, tabId, draft);
      setCopiedHandoff(true);
      setTimeout(() => setCopiedHandoff(false), 2e3);
    }
    await setActiveMode("web_tabs");
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-h-0 flex-1 overflow-hidden", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-w-0 flex-1 flex-col", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { ref: scrollRef, className: "flex-1 overflow-y-auto px-6 py-6", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-3xl space-y-5", children: [
        temporaryChatActive && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "sb-msg-enter flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-accent/40 bg-accent/10 px-4 py-2.5 text-xs", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 text-primary", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatedGhostIcon, { className: "h-4 w-4 shrink-0 text-accent" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Temporary Chat" }),
              " — Uses provider incognito/temporary chat and is not saved to Switchboard history or memory."
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                "data-icon-anim": "pop",
                onClick: startTemporaryChat,
                className: "sb-magnetic rounded-md bg-surface px-2.5 py-1 text-[11px] font-medium text-primary ring-1 ring-subtle hover:bg-elevated",
                children: "New Temp Chat"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: exitTemporaryChat,
                className: "sb-magnetic rounded-md px-2 py-1 text-[11px] text-muted hover:text-primary",
                children: "Exit"
              }
            )
          ] })
        ] }),
        readyProviders.length === 0 && activeMessages.length === 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "sb-surface sb-msg-enter rounded-2xl border border-accent/30 bg-surface p-5", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Globe, { className: "mt-0.5 h-5 w-5 shrink-0 text-accent" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-sm font-semibold text-primary", children: "Sign in to Claude.ai, ChatGPT, or Gemini in Web Tabs (No API Key Needed)" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-xs leading-relaxed text-muted", children: [
              "Log in once inside ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Web Tabs" }),
              " using your free or paid account and return here — Switchboard will type prompts into the web chat box, switch models/platforms using Artificial Analysis benchmarks, carry shared memory across limits, and stream answers straight into this window. Optionally connect subscription CLIs or free API keys too."
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap gap-2 pt-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  type: "button",
                  "data-icon-anim": "pop",
                  onClick: () => void openWebTab("web-claude"),
                  className: "sb-magnetic inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-on-accent hover:bg-accent-hover",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Globe, { className: "sb-icon h-3.5 w-3.5" }),
                    "Open Web Tabs & Sign In"
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  type: "button",
                  "data-icon-anim": "spin",
                  disabled: reconnectingWeb,
                  onClick: () => void handleReconnectWebSessions(),
                  className: "sb-surface sb-magnetic inline-flex items-center gap-1.5 rounded-lg bg-elevated px-3 py-1.5 text-xs font-medium text-primary ring-1 ring-subtle disabled:opacity-50",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { className: `sb-icon h-3.5 w-3.5 ${reconnectingWeb ? "animate-spin" : ""}` }),
                    "Check Saved Sessions"
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  type: "button",
                  "data-icon-anim": "pop",
                  onClick: () => setSettingsModalOpen(true),
                  className: "sb-surface sb-magnetic inline-flex items-center gap-1.5 rounded-lg bg-app px-3 py-1.5 text-xs text-muted ring-1 ring-subtle hover:text-primary",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(KeyRound, { className: "sb-icon h-3.5 w-3.5" }),
                    "API Keys & CLIs"
                  ]
                }
              )
            ] })
          ] })
        ] }) }),
        activeMessages.length === 0 && !streaming && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "sb-msg-enter py-12 text-center", children: temporaryChatActive ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-accent/15 text-accent ring-1 ring-accent/30", children: /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatedGhostIcon, { className: "h-5 w-5" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "text-xl font-semibold text-primary", children: "Temporary / Incognito Chat" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1.5 text-xs text-muted", children: "Routes in ephemeral mode using each web provider's temporary/incognito chat with zero history or memory persistence." })
        ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "text-xl font-semibold text-primary", children: activeThread ? activeThread.title : "Start a Multi-Provider Conversation" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1.5 text-xs text-muted", children: "Every turn is scored with Artificial Analysis benchmarks, persisted in shared SQLite memory, and rendered with live versioned Artifacts." })
        ] }) }),
        activeMessages.map((msg) => {
          const isUser = msg.role === "user";
          const switchBlocks = msg.blocks.filter((b) => b.type === "switch_notice");
          const thinkingBlocks = msg.blocks.filter((b) => b.type === "thinking");
          const toolUseBlocks = msg.blocks.filter((b) => b.type === "tool_use");
          const toolResultBlocks = msg.blocks.filter((b) => b.type === "tool_result");
          const textBlocks = msg.blocks.filter((b) => b.type === "text");
          const artifactBlocks = msg.blocks.filter((b) => b.type === "artifact_ref");
          const attachmentBlocks = msg.blocks.filter((b) => b.type === "attachment");
          return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "sb-msg-enter space-y-2", children: [
            switchBlocks.map(
              (sw, idx) => sw.type === "switch_notice" ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "div",
                {
                  className: "flex items-center justify-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-800 dark:text-amber-200",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRightLeft, { className: "h-3.5 w-3.5 shrink-0" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                      "Auto-switched ",
                      /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: sw.fromModel }),
                      " →",
                      " ",
                      /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: sw.toModel }),
                      " (",
                      sw.reason,
                      ") — context preserved"
                    ] })
                  ]
                },
                idx
              ) : null
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: `flex ${isUser ? "flex-col items-end gap-1" : "justify-start"}`, children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "div",
                {
                  className: `sb-surface max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${isUser ? "bg-elevated text-primary ring-1 ring-strong" : "bg-surface text-primary ring-1 ring-subtle"}`,
                  children: [
                    !isUser && msg.modelId && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-2 flex flex-wrap items-center gap-2 text-[11px] text-muted", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "rounded bg-app px-2 py-0.5 font-medium text-accent", children: msg.modelId }),
                      msg.routingReason && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate", children: msg.routingReason })
                    ] }),
                    thinkingBlocks.map(
                      (tb, idx) => tb.type === "thinking" ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        "details",
                        {
                          className: "mb-2 rounded-lg bg-app px-3 py-2 text-xs text-muted",
                          children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx("summary", { className: "cursor-pointer font-medium", children: "Model reasoning" }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("pre", { className: "mt-1.5 whitespace-pre-wrap font-sans", children: tb.text })
                          ]
                        },
                        idx
                      ) : null
                    ),
                    toolUseBlocks.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mb-2 space-y-1.5", children: toolUseBlocks.map((tu, idx) => {
                      if (tu.type !== "tool_use") return null;
                      const matchingResult = toolResultBlocks.find(
                        (tr) => tr.type === "tool_result" && tr.toolUseId === tu.id
                      );
                      return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        "details",
                        {
                          className: "rounded-lg bg-app px-3 py-2 text-xs ring-1 ring-subtle",
                          children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsxs("summary", { className: "flex cursor-pointer items-center gap-2 font-mono text-primary", children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx(Wrench, { className: "h-3.5 w-3.5 text-accent" }),
                              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: tu.name }),
                              matchingResult && matchingResult.type === "tool_result" && /* @__PURE__ */ jsxRuntimeExports.jsx(
                                "span",
                                {
                                  className: `ml-auto text-[10px] ${matchingResult.isError ? "text-red-600 dark:text-red-300" : "text-emerald-700 dark:text-emerald-400"}`,
                                  children: matchingResult.isError ? "Error" : "OK"
                                }
                              )
                            ] }),
                            /* @__PURE__ */ jsxRuntimeExports.jsxs("pre", { className: "mt-2 overflow-x-auto whitespace-pre-wrap font-mono text-[11px] text-muted", children: [
                              "Args: ",
                              JSON.stringify(tu.input),
                              matchingResult && matchingResult.type === "tool_result" ? `
Output:
${matchingResult.output}` : ""
                            ] })
                          ]
                        },
                        idx
                      );
                    }) }),
                    attachmentBlocks.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mb-2 flex flex-wrap gap-2", children: attachmentBlocks.map(
                      (att, idx) => att.type === "attachment" ? att.kind === "image" && att.previewDataUrl ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "button",
                        {
                          type: "button",
                          onClick: () => setZoomedAttachment({ url: att.previewDataUrl, name: att.name }),
                          className: "overflow-hidden rounded-xl border border-subtle bg-sidebar transition hover:border-accent",
                          title: att.name,
                          children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "img",
                            {
                              src: att.previewDataUrl,
                              alt: att.name,
                              className: "max-h-40 max-w-[220px] object-cover"
                            }
                          )
                        },
                        idx
                      ) : att.previewDataUrl ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        "button",
                        {
                          type: "button",
                          "data-icon-anim": "pop",
                          onClick: () => void handleOpenAttachmentAsArtifact({
                            name: att.name,
                            mimeType: att.mimeType,
                            dataUrl: att.previewDataUrl
                          }),
                          title: "Open in Artifacts",
                          className: "sb-magnetic inline-flex items-center gap-2 rounded-lg border border-subtle bg-app px-2.5 py-1.5 text-xs text-primary transition hover:border-accent",
                          children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx(FileText, { className: "h-3.5 w-3.5 shrink-0 text-accent" }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "max-w-[180px] truncate font-medium", children: att.name }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px] text-muted", children: formatFileSize(att.size) }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx(PanelRightOpen, { className: "sb-icon h-3 w-3 text-accent" })
                          ]
                        },
                        idx
                      ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        "div",
                        {
                          className: "inline-flex items-center gap-2 rounded-lg border border-subtle bg-app px-2.5 py-1.5 text-xs text-primary",
                          children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx(FileText, { className: "h-3.5 w-3.5 shrink-0 text-accent" }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "max-w-[180px] truncate font-medium", children: att.name }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px] text-muted", children: formatFileSize(att.size) })
                          ]
                        },
                        idx
                      ) : null
                    ) }),
                    textBlocks.map(
                      (tb, idx) => tb.type === "text" ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                        MarkdownMessage,
                        {
                          content: tb.text,
                          providerId: msg.providerId,
                          onOpenAsArtifact: handleOpenCodeAsArtifact,
                          onOpenImageAsArtifact: handleOpenImageAsArtifact
                        },
                        idx
                      ) : null
                    ),
                    artifactBlocks.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-3 flex flex-wrap gap-2", children: artifactBlocks.map(
                      (ref, idx) => ref.type === "artifact_ref" ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        "button",
                        {
                          type: "button",
                          "data-icon-anim": "pop",
                          onClick: () => {
                            setSelectedArtifactId(ref.artifactId);
                            setSelectedArtifactVersion(ref.version);
                            setArtifactsOpen(true);
                          },
                          className: "sb-surface sb-magnetic inline-flex items-center gap-2.5 rounded-xl border border-subtle bg-app px-3.5 py-2.5 text-left text-xs text-primary hover:border-accent",
                          children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent", children: /* @__PURE__ */ jsxRuntimeExports.jsx(FileCode2, { className: "sb-icon h-4 w-4" }) }),
                            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex flex-col", children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium text-primary", children: ref.title }),
                              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[10px] text-muted", children: [
                                "Click to open artifact • v",
                                ref.version
                              ] })
                            ] }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { className: "ml-1 h-3.5 w-3.5 text-muted" })
                          ]
                        },
                        idx
                      ) : null
                    ) })
                  ]
                }
              ),
              isUser && textBlocks.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  "data-icon-anim": "pop",
                  onClick: () => void handleCopyPrompt(
                    msg.id,
                    textBlocks.filter((tb) => tb.type === "text").map((tb) => tb.text).join("\n\n").trim()
                  ),
                  "aria-label": "Copy sent prompt",
                  title: "Copy prompt",
                  className: "sb-magnetic inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] text-muted hover:bg-elevated hover:text-primary",
                  children: copiedPromptId === msg.id ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "sb-icon h-3 w-3 text-emerald-600 dark:text-emerald-400" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-emerald-600 dark:text-emerald-400", children: "Copied" })
                  ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { className: "sb-icon h-3 w-3" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Copy" })
                  ] })
                }
              )
            ] })
          ] }, msg.id);
        }),
        streaming && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "sb-msg-enter space-y-2", children: [
          streaming.failovers.map((fo, idx) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              className: "flex items-center justify-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-800 dark:text-amber-200",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRightLeft, { className: "h-3.5 w-3.5 shrink-0" }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                  "Failover from ",
                  /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: fo.fromDisplayName }),
                  " (",
                  fo.reason,
                  ")"
                ] })
              ]
            },
            idx
          )),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex justify-start", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "sb-surface max-w-[88%] rounded-2xl bg-surface px-4 py-3 text-sm text-primary ring-1 ring-accent/40", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-2 flex items-center gap-2 text-[11px] text-muted", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "h-2 w-2 animate-pulse rounded-full bg-accent" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium text-accent", children: streaming.candidate?.displayName ?? "Routing..." }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate", children: streaming.reasonSummary }),
              streaming.candidate?.providerKind === "web_tab" && /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  "data-icon-anim": "pop",
                  onClick: () => void openWebTab(streaming.candidate.providerId),
                  className: "sb-magnetic ml-auto shrink-0 rounded bg-app px-2 py-0.5 text-[10px] text-primary ring-1 ring-subtle hover:ring-accent",
                  children: "Open Live Tab"
                }
              )
            ] }),
            streaming.thinking && /* @__PURE__ */ jsxRuntimeExports.jsx("pre", { className: "mb-2 whitespace-pre-wrap rounded-lg bg-app p-2 text-xs text-muted", children: streaming.thinking }),
            streaming.toolEvents.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mb-2 space-y-1", children: streaming.toolEvents.map((te) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "flex items-center justify-between rounded-lg bg-app px-2.5 py-1.5 font-mono text-[11px] ring-1 ring-subtle",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-1.5 text-primary", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Wrench, { className: "h-3 w-3 text-accent" }),
                    te.qualifiedName
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "span",
                    {
                      className: te.status === "running" ? "text-amber-600 dark:text-amber-300" : te.status === "error" ? "text-red-600 dark:text-red-300" : "text-emerald-600 dark:text-emerald-400",
                      children: te.status
                    }
                  )
                ]
              },
              te.toolUseId
            )) }),
            pendingApproval && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-3 rounded-xl border border-[#D97757]/50 bg-[#191918] p-3 text-xs space-y-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 font-semibold text-primary", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldAlert, { className: "h-4 w-4 text-accent" }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                  "Approve MCP Tool: ",
                  /* @__PURE__ */ jsxRuntimeExports.jsx("code", { children: pendingApproval.qualifiedName })
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("pre", { className: "max-h-24 overflow-auto rounded bg-sidebar p-2 font-mono text-[11px] text-muted", children: JSON.stringify(pendingApproval.args, null, 2) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-2", children: [
                ["allow_once", "Allow Once"],
                ["allow_always", `Always Allow (${pendingApproval.serverName})`],
                ["deny", "Deny"]
              ].map(([decisionVal, label]) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  "data-icon-anim": "pop",
                  onClick: () => {
                    void window.switchboard.mcp.resolveApproval(
                      pendingApproval.approvalId,
                      decisionVal
                    );
                    setPendingApproval(null);
                  },
                  className: `sb-magnetic rounded-lg px-2.5 py-1 font-medium ${decisionVal === "deny" ? "bg-red-500/20 text-red-700 dark:text-red-200" : "bg-accent text-on-accent"}`,
                  children: label
                },
                decisionVal
              )) })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              MarkdownMessage,
              {
                content: streaming.text || streaming.bridgeStatus || "Waiting for first token...",
                providerId: streaming.candidate?.providerId
              }
            )
          ] }) })
        ] }),
        streamError && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "sb-msg-enter space-y-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-900 dark:text-amber-100", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 font-semibold", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { className: "h-4 w-4 text-amber-600 dark:text-amber-300" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: streamError.message })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap gap-2 pt-1", children: [
            streamError.actionTabId ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                "data-icon-anim": "pop",
                onClick: () => void openWebTab(streamError.actionTabId),
                className: "sb-magnetic inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 font-semibold text-on-accent",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Globe, { className: "sb-icon h-3.5 w-3.5" }),
                  "Open ",
                  WEB_PLATFORM_LABELS[streamError.actionTabId],
                  " Web Tab"
                ]
              }
            ) : ["web-claude", "web-chatgpt", "web-gemini"].map((tabId) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                "data-icon-anim": "pop",
                onClick: () => void openWebTab(tabId),
                className: "sb-magnetic inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 font-semibold text-on-accent",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Globe, { className: "sb-icon h-3.5 w-3.5" }),
                  "Open ",
                  WEB_PLATFORM_LABELS[tabId]
                ]
              },
              tabId
            )),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                "data-icon-anim": "pop",
                onClick: () => void handleCopyAndOpenWebTab(streamError.actionTabId ?? "web-claude"),
                className: "sb-surface sb-magnetic inline-flex items-center gap-1.5 rounded-lg bg-surface px-3 py-1.5 text-primary ring-1 ring-subtle",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { className: "sb-icon h-3.5 w-3.5" }),
                  copiedHandoff ? "Copied!" : "Copy Handoff Packet"
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => setSettingsModalOpen(true),
                className: "sb-surface sb-magnetic rounded-lg bg-surface px-3 py-1.5 text-primary ring-1 ring-subtle",
                children: "Configure Keys / CLIs"
              }
            )
          ] })
        ] })
      ] }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "border-t border-subtle bg-app px-6 py-4 transition-colors duration-200", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          onDragOver: handleDragOver,
          onDragLeave: handleDragLeave,
          onDrop: handleDrop,
          className: `sb-surface mx-auto max-w-3xl rounded-2xl bg-surface p-3 transition-[box-shadow,border-color,background-color] duration-200 ${isDragOver ? "ring-2 ring-dashed ring-accent shadow-[0_0_0_2px_rgba(217,119,87,0.2)]" : "ring-1 ring-subtle focus-within:ring-accent/60 focus-within:shadow-[0_0_0_1px_rgba(217,119,87,0.22)]"}`,
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                ref: fileInputRef,
                type: "file",
                multiple: true,
                accept: "image/*,.pdf,.doc,.docx,.docm,.dotx,.rtf,.odt,.xls,.xlsx,.xlsm,.xltx,.ods,.ppt,.pptx,.pptm,.potx,.ppsx,.odp,.txt,.md,.markdown,.json,.csv,.tsv,.ts,.tsx,.js,.jsx,.py,.java,.c,.cpp,.cs,.go,.rs,.html,.css,.sql,.yaml,.yml,.xml",
                className: "hidden",
                onChange: (e) => {
                  if (e.target.files) {
                    void processSelectedFiles(e.target.files);
                  }
                  e.currentTarget.value = "";
                }
              }
            ),
            pendingAttachments.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mb-2.5 flex flex-wrap gap-2", children: pendingAttachments.map((att) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "group/att relative inline-flex items-center gap-2 rounded-xl border border-subtle bg-app p-1.5 pr-2 text-xs text-primary",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      type: "button",
                      onClick: () => void handleOpenAttachmentAsArtifact({
                        name: att.name,
                        mimeType: att.mimeType,
                        dataUrl: att.textContent ?? `data:${att.mimeType};base64,${att.dataBase64}`
                      }),
                      title: "Preview in Artifacts",
                      className: "inline-flex items-center gap-2 text-left hover:opacity-85",
                      children: [
                        att.kind === "image" ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "img",
                          {
                            src: `data:${att.mimeType};base64,${att.dataBase64}`,
                            alt: att.name,
                            className: "h-9 w-9 rounded-lg object-cover ring-1 ring-subtle"
                          }
                        ) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-9 w-9 items-center justify-center rounded-lg bg-accent/15 text-accent", children: /* @__PURE__ */ jsxRuntimeExports.jsx(FileText, { className: "h-4 w-4" }) }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 max-w-[140px]", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "truncate font-medium", children: att.name }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[10px] text-muted", children: formatFileSize(att.size) })
                        ] })
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "button",
                      "data-icon-anim": "pop",
                      onClick: () => setPendingAttachments((prev) => prev.filter((item) => item.id !== att.id)),
                      "aria-label": `Remove ${att.name}`,
                      className: "sb-magnetic rounded-full p-1 text-muted hover:bg-elevated hover:text-primary",
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "sb-icon h-3 w-3" })
                    }
                  )
                ]
              },
              att.id
            )) }),
            attachNotice && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mb-2 text-[11px] text-amber-700 dark:text-amber-300", children: attachNotice }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "textarea",
              {
                rows: 2,
                value: draft,
                onChange: (e) => setDraft(e.target.value),
                onKeyDown: handleKeyDown,
                onPaste: handlePaste,
                placeholder: isDragOver ? "Drop images or files here to attach..." : "Ask anything — attach or paste files/images, route via Artificial Analysis, and render Artifacts...",
                className: "w-full resize-none bg-transparent text-sm text-primary placeholder-muted/70 outline-none"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    "data-icon-anim": "pop",
                    onClick: () => fileInputRef.current?.click(),
                    className: "sb-surface sb-magnetic inline-flex items-center gap-1.5 rounded-lg bg-app px-2.5 py-1.5 text-xs font-medium text-muted ring-1 ring-subtle hover:bg-elevated hover:text-primary",
                    title: "Attach images or files",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Paperclip, { className: "sb-icon h-3.5 w-3.5 text-accent" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Attach" })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    "data-icon-anim": "pop",
                    className: "sb-surface inline-flex items-center gap-1.5 rounded-lg bg-app px-2.5 py-1.5 ring-1 ring-subtle transition focus-within:ring-accent",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Sparkles, { className: "sb-icon h-3.5 w-3.5 shrink-0 text-accent" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "select",
                        {
                          "aria-label": "Routing Policy",
                          value: settings.defaultRoutingProfile,
                          onChange: (e) => void setDefaultRoutingProfile(e.target.value),
                          className: "cursor-pointer bg-transparent text-xs font-medium text-primary outline-none",
                          children: ROUTING_OPTIONS.map((opt) => /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: opt.id, className: "bg-surface text-primary", children: opt.label }, opt.id))
                        }
                      )
                    ]
                  }
                ),
                settings.defaultRoutingProfile === "manual_pin" && /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "select",
                  {
                    "aria-label": "Pinned Model",
                    value: pinnedModelKey,
                    onChange: (e) => setPinnedModelKey(e.target.value),
                    className: "max-w-[220px] rounded-lg bg-app px-2.5 py-1.5 text-xs text-primary ring-1 ring-subtle outline-none transition focus:ring-accent",
                    children: groupedModels.map(([providerId, group]) => /* @__PURE__ */ jsxRuntimeExports.jsx("optgroup", { label: group.label, children: group.models.map((m) => /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: m.modelKey, children: m.displayName }, m.modelKey)) }, providerId))
                  }
                ),
                temporaryChatActive ? /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-1.5 rounded-lg bg-accent/10 px-2.5 py-1.5 text-xs font-medium text-accent ring-1 ring-accent/30", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatedGhostIcon, { className: "h-3.5 w-3.5" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Incognito • Memory Off" })
                ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    "data-icon-anim": "pop",
                    onClick: () => setMemoryModalOpen(true),
                    className: "sb-surface sb-magnetic inline-flex items-center gap-1.5 rounded-lg bg-app px-2.5 py-1.5 text-xs font-medium text-muted ring-1 ring-subtle hover:bg-elevated hover:text-primary",
                    title: "Open Shared Memory Pool",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Brain, { className: "sb-icon h-3.5 w-3.5 text-accent" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Memory Pool" })
                    ]
                  }
                ),
                activeArtifacts.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[11px] text-muted", children: [
                  activeArtifacts.length,
                  " artifact",
                  activeArtifacts.length === 1 ? "" : "s"
                ] })
              ] }),
              streaming ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  type: "button",
                  "data-icon-anim": "pop",
                  onClick: () => void handleAbort(),
                  className: "sb-magnetic flex shrink-0 items-center gap-1.5 rounded-lg bg-red-500/20 px-3 py-1.5 text-xs font-medium text-red-700 ring-1 ring-red-500/40 hover:bg-red-500/30 dark:text-red-200",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Square, { className: "sb-icon h-3 w-3 fill-current" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Stop" })
                  ]
                }
              ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  type: "button",
                  "data-icon-anim": "launch",
                  disabled: !draft.trim() && pendingAttachments.length === 0,
                  onClick: () => void handleSend(),
                  className: "sb-magnetic flex shrink-0 items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-on-accent hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-elevated disabled:text-muted disabled:opacity-60",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowUp, { className: "sb-icon h-3.5 w-3.5" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Send" })
                  ]
                }
              )
            ] })
          ]
        }
      ) })
    ] }),
    zoomedAttachment && reactDomExports.createPortal(
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "div",
        {
          className: "sb-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6 backdrop-blur-sm",
          onClick: () => setZoomedAttachment(null),
          children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              className: "sb-modal-panel relative flex max-h-[90vh] max-w-[90vw] flex-col items-end gap-2",
              onClick: (e) => e.stopPropagation(),
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      type: "button",
                      "data-icon-anim": "pop",
                      onClick: () => {
                        void handleOpenImageAsArtifact(zoomedAttachment.url, zoomedAttachment.name);
                        setZoomedAttachment(null);
                      },
                      className: "sb-magnetic inline-flex items-center gap-1 rounded-lg bg-surface px-2.5 py-1 text-xs text-primary ring-1 ring-subtle hover:ring-accent",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(PanelRightOpen, { className: "sb-icon h-3.5 w-3.5 text-accent" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Open in Artifacts" })
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "button",
                      "data-icon-anim": "pop",
                      onClick: () => setZoomedAttachment(null),
                      "aria-label": "Close attachment preview",
                      className: "sb-magnetic rounded-lg bg-surface p-1.5 text-primary ring-1 ring-subtle hover:ring-accent",
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "sb-icon h-4 w-4" })
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "img",
                  {
                    src: zoomedAttachment.url,
                    alt: zoomedAttachment.name || "Attached image preview",
                    className: "max-h-[82vh] max-w-[88vw] rounded-xl border border-subtle bg-sidebar object-contain"
                  }
                )
              ]
            }
          )
        }
      ),
      document.body
    ),
    artifactsOpen && /* @__PURE__ */ jsxRuntimeExports.jsx(reactExports.Suspense, { fallback: null, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
      ArtifactsPane,
      {
        artifacts: activeArtifacts,
        selectedArtifactId,
        selectedVersion: selectedArtifactVersion,
        onSelectArtifact: (id) => {
          const found = activeArtifacts.find((a) => a.id === id);
          setSelectedArtifactId(id);
          setSelectedArtifactVersion(found?.currentVersion ?? null);
        },
        onSelectVersion: (v) => setSelectedArtifactVersion(v),
        onCreateArtifact: handleOpenFileAsArtifact,
        onSaveNewVersion: async (input) => {
          if (temporaryChatActive) {
            const now = Date.now();
            let nextVer = 1;
            setTempArtifacts(
              (prev) => prev.map((a) => {
                if (a.id !== input.id) return a;
                nextVer = a.currentVersion + 1;
                return {
                  ...a,
                  currentVersion: nextVer,
                  updatedAt: now,
                  versions: [
                    ...a.versions,
                    {
                      id: `${a.id}-v${nextVer}`,
                      artifactId: a.id,
                      version: nextVer,
                      content: input.content,
                      authoredByModel: "user",
                      createdAt: now
                    }
                  ]
                };
              })
            );
            setSelectedArtifactVersion(nextVer);
            return;
          }
          if (!activeThreadId) return;
          const saved = await window.switchboard.artifacts.upsert({
            ...input,
            threadId: activeThreadId,
            authoredByModel: "user"
          });
          await loadArtifacts(activeThreadId);
          setSelectedArtifactId(saved.id);
          setSelectedArtifactVersion(saved.currentVersion);
        },
        onDeleteArtifact: async (id) => {
          if (temporaryChatActive) {
            const remaining = tempArtifacts.filter((a) => a.id !== id);
            setTempArtifacts(remaining);
            setSelectedArtifactId(remaining[0]?.id ?? null);
            setSelectedArtifactVersion(remaining[0]?.currentVersion ?? null);
            return;
          }
          if (!activeThreadId) return;
          await window.switchboard.artifacts.delete(id);
          const list = await loadArtifacts(activeThreadId);
          setSelectedArtifactId(list[0]?.id ?? null);
          setSelectedArtifactVersion(list[0]?.currentVersion ?? null);
        },
        onClose: () => setArtifactsOpen(false)
      }
    ) })
  ] });
}
function initCursorMotion() {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return () => {
    };
  }
  const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let rafId = 0;
  let pendingEvent = null;
  let activeMagEl = null;
  const iconTimers = /* @__PURE__ */ new WeakMap();
  const resetMagnetic = (el) => {
    if (!el) return;
    el.style.removeProperty("--mag-x");
    el.style.removeProperty("--mag-y");
  };
  const flushPointerFrame = () => {
    rafId = 0;
    const ev = pendingEvent;
    pendingEvent = null;
    if (!ev || reducedQuery.matches) return;
    const root = document.documentElement;
    root.style.setProperty("--app-mx", `${Math.round(ev.clientX)}px`);
    root.style.setProperty("--app-my", `${Math.round(ev.clientY)}px`);
    const target = ev.target instanceof Element ? ev.target : null;
    if (!target) {
      if (activeMagEl) {
        resetMagnetic(activeMagEl);
        activeMagEl = null;
      }
      return;
    }
    const surface = target.closest(".sb-surface");
    if (surface) {
      const rect = surface.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const localX = (ev.clientX - rect.left) / rect.width * 100;
        const localY = (ev.clientY - rect.top) / rect.height * 100;
        surface.style.setProperty("--mx", `${localX.toFixed(1)}%`);
        surface.style.setProperty("--my", `${localY.toFixed(1)}%`);
      }
    }
    const mag = target.closest(".sb-magnetic");
    if (activeMagEl && activeMagEl !== mag) {
      resetMagnetic(activeMagEl);
      activeMagEl = null;
    }
    if (mag && !mag.hasAttribute("disabled")) {
      const rect = mag.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const dx = (ev.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
        const dy = (ev.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
        const magX = Math.max(-2.2, Math.min(2.2, dx * 2.2));
        const magY = Math.max(-2.2, Math.min(2.2, dy * 2.2));
        mag.style.setProperty("--mag-x", `${magX.toFixed(2)}px`);
        mag.style.setProperty("--mag-y", `${magY.toFixed(2)}px`);
        activeMagEl = mag;
      }
    }
  };
  const onPointerMove = (ev) => {
    if (reducedQuery.matches) return;
    pendingEvent = ev;
    if (!rafId) {
      rafId = window.requestAnimationFrame(flushPointerFrame);
    }
  };
  const onPointerLeave = () => {
    if (activeMagEl) {
      resetMagnetic(activeMagEl);
      activeMagEl = null;
    }
  };
  const triggerIconBurst = (ev) => {
    if (reducedQuery.matches) return;
    const target = ev.target instanceof Element ? ev.target : null;
    const trigger = target?.closest("[data-icon-anim]");
    if (!trigger || trigger.hasAttribute("disabled")) return;
    const existingTimer = iconTimers.get(trigger);
    if (existingTimer) {
      window.clearTimeout(existingTimer);
    }
    trigger.classList.remove("sb-icon-active");
    void trigger.offsetWidth;
    trigger.classList.add("sb-icon-active");
    const timer = window.setTimeout(() => {
      trigger.classList.remove("sb-icon-active");
      iconTimers.delete(trigger);
    }, 440);
    iconTimers.set(trigger, timer);
  };
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.addEventListener("pointerleave", onPointerLeave, { passive: true });
  window.addEventListener("blur", onPointerLeave);
  document.addEventListener("pointerdown", triggerIconBurst, { passive: true });
  return () => {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
    }
    resetMagnetic(activeMagEl);
    activeMagEl = null;
    window.removeEventListener("pointermove", onPointerMove);
    document.removeEventListener("pointerleave", onPointerLeave);
    window.removeEventListener("blur", onPointerLeave);
    document.removeEventListener("pointerdown", triggerIconBurst);
  };
}
const WebTabsView = reactExports.lazy(
  () => __vitePreload(() => import("./WebTabsView-C2_LdEBx.js"), true ? __vite__mapDeps([5,1,2,3,4]) : void 0, import.meta.url).then((m) => ({ default: m.WebTabsView }))
);
const SettingsModal = reactExports.lazy(
  () => __vitePreload(() => import("./SettingsModal-BoMGJFpb.js"), true ? __vite__mapDeps([6,1,2,3,4]) : void 0, import.meta.url).then((m) => ({ default: m.SettingsModal }))
);
const MemoryModal = reactExports.lazy(
  () => __vitePreload(() => import("./MemoryModal-rDMtyn1q.js"), true ? __vite__mapDeps([7,1,2,3,4]) : void 0, import.meta.url).then((m) => ({ default: m.MemoryModal }))
);
function App() {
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
  } = useAppStore();
  const readyTabsSigRef = reactExports.useRef("");
  const hasAppliedThemeRef = reactExports.useRef(false);
  const activeModeRef = reactExports.useRef(settings.activeMode);
  activeModeRef.current = settings.activeMode;
  reactExports.useEffect(() => {
    void initialize();
  }, [initialize]);
  reactExports.useEffect(() => {
    return initCursorMotion();
  }, []);
  reactExports.useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = () => {
      const resolved = settings.theme === "system" ? media.matches ? "dark" : "light" : settings.theme;
      const canAnimate = hasAppliedThemeRef.current && activeModeRef.current !== "web_tabs";
      applyThemeWithTransition(resolved, canAnimate);
      hasAppliedThemeRef.current = true;
    };
    applyTheme();
    media.addEventListener("change", applyTheme);
    return () => media.removeEventListener("change", applyTheme);
  }, [settings.theme]);
  reactExports.useEffect(() => {
    const unsubscribe = window.switchboard.webTabs.onStatusChanged((statuses) => {
      setWebSessionStatuses(statuses);
      const readySig = statuses.filter((s) => s.state === "ready").map((s) => `${s.tabId}:${s.detectedModel ?? ""}`).sort().join("|");
      if (readySig !== readyTabsSigRef.current) {
        readyTabsSigRef.current = readySig;
        void refreshProviderStatuses();
      }
    });
    return unsubscribe;
  }, [setWebSessionStatuses, refreshProviderStatuses]);
  reactExports.useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "n") {
        e.preventDefault();
        void createThread({ mode: "chat" });
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        void toggleSidebar();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [createThread, toggleSidebar]);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "sb-ambient-root flex h-screen w-screen overflow-hidden bg-app text-primary", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Sidebar, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-w-0 flex-1 flex-col", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(TopBar, {}),
      error && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "border-b border-red-500/30 bg-red-500/10 px-4 py-2 text-xs text-red-700 dark:text-red-300", children: error }),
      loading ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-1 items-center justify-center text-sm text-muted", children: "Initializing Switchboard SQLite workspace..." }) : /* @__PURE__ */ jsxRuntimeExports.jsx(
        "div",
        {
          className: "sb-view-enter flex min-h-0 flex-1 flex-col",
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(reactExports.Suspense, { fallback: null, children: settings.activeMode === "web_tabs" ? /* @__PURE__ */ jsxRuntimeExports.jsx(WebTabsView, {}) : /* @__PURE__ */ jsxRuntimeExports.jsx(ChatView, {}) })
        },
        settings.activeMode === "web_tabs" ? "web_tabs" : "chat"
      )
    ] }),
    settingsModalOpen && /* @__PURE__ */ jsxRuntimeExports.jsx(reactExports.Suspense, { fallback: null, children: /* @__PURE__ */ jsxRuntimeExports.jsx(SettingsModal, {}) }),
    memoryModalOpen && /* @__PURE__ */ jsxRuntimeExports.jsx(reactExports.Suspense, { fallback: null, children: /* @__PURE__ */ jsxRuntimeExports.jsx(MemoryModal, {}) })
  ] });
}
ReactDOM.createRoot(document.getElementById("root")).render(
  /* @__PURE__ */ jsxRuntimeExports.jsx(React.StrictMode, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(App, {}) })
);
export {
  AnimatedTrashIcon as A,
  MarkdownMessage as M,
  __vitePreload as _,
  parseDocxBytes as a,
  parseXlsxBytes as b,
  parsePptxBytes as c,
  dataUrlToBytes as d,
  AnimatedPenIcon as e,
  formatByteSize as f,
  inferArtifactTypeFromFile as g,
  sheetToHtmlTable as h,
  isDataUrl as i,
  sheetToTsv as j,
  extractBestEffortPdfText as k,
  isAllowedRemoteImageUrl as l,
  buildMediaProxyUrl as m,
  shouldProxyImageByDefault as n,
  parseDelimitedText as p,
  resolveArtifactDownloadInfo as r,
  setThemeTransitionOrigin as s,
  useAppStore as u
};
