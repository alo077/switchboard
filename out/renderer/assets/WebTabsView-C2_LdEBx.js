import { r as reactExports, j as jsxRuntimeExports } from "./vendor-react-CCbeDaYX.js";
import { u as useAppStore } from "./index-CUS1FksG.js";
import { A as ArrowLeft, a as ArrowRight, R as RotateCw, H as House, L as LogOut, C as ClipboardCopy, D as Download, b as Check } from "./vendor-icons-CZe2WLBe.js";
import "./vendor-katex-Dl3DGkI_.js";
import "./vendor-markdown-DPwJG1hc.js";
const WEB_TABS = [
  { id: "web-claude", label: "Claude.ai" },
  { id: "web-chatgpt", label: "ChatGPT" },
  { id: "web-gemini", label: "Gemini Web" }
];
function WebTabsView() {
  const {
    threads,
    activeThreadId,
    settingsModalOpen,
    memoryModalOpen,
    requestedWebTab,
    webSessionStatuses,
    clearRequestedWebTab,
    refreshProviderStatuses,
    createThread,
    selectThread
  } = useAppStore();
  const [activeTab, setActiveTab] = reactExports.useState(requestedWebTab ?? "web-claude");
  const [tabState, setTabState] = reactExports.useState(null);
  const [activeBridgeStatus, setActiveBridgeStatus] = reactExports.useState(null);
  const [urlInput, setUrlInput] = reactExports.useState("");
  const [captureOpen, setCaptureOpen] = reactExports.useState(false);
  const [capturedPrompt, setCapturedPrompt] = reactExports.useState("");
  const [capturedReply, setCapturedReply] = reactExports.useState("");
  const [statusNote, setStatusNote] = reactExports.useState(null);
  const [clearingSession, setClearingSession] = reactExports.useState(false);
  const hostRef = reactExports.useRef(null);
  const lastStateRef = reactExports.useRef(null);
  reactExports.useEffect(() => {
    if (requestedWebTab) {
      setActiveTab(requestedWebTab);
      clearRequestedWebTab();
    }
  }, [requestedWebTab, clearRequestedWebTab]);
  reactExports.useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      try {
        const next = await window.switchboard.webTabs.probeTab(activeTab, false);
        if (cancelled) return;
        setActiveBridgeStatus(next);
        if (lastStateRef.current !== next.state) {
          lastStateRef.current = next.state;
          void refreshProviderStatuses();
        }
      } catch {
      }
    };
    void poll();
    const interval = setInterval(() => {
      void poll();
    }, 3e3);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [activeTab, refreshProviderStatuses]);
  const modalCovering = settingsModalOpen || memoryModalOpen;
  const syncLayout = reactExports.useCallback(async () => {
    const el = hostRef.current;
    if (!el || modalCovering) {
      await window.switchboard.webTabs.setLayout({
        visible: false,
        activeTabId: activeTab
      });
      return;
    }
    const rect = el.getBoundingClientRect();
    const state = await window.switchboard.webTabs.setLayout({
      visible: rect.width >= 20 && rect.height >= 20,
      activeTabId: activeTab,
      bounds: {
        x: rect.left,
        y: rect.top,
        width: rect.width,
        height: rect.height
      }
    });
    setTabState(state);
    setUrlInput(state.url);
  }, [activeTab, modalCovering]);
  reactExports.useEffect(() => {
    void syncLayout();
    const el = hostRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      void syncLayout();
    });
    observer.observe(el);
    const onWindowResize = () => {
      void syncLayout();
    };
    window.addEventListener("resize", onWindowResize);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", onWindowResize);
      void window.switchboard.webTabs.setLayout({
        visible: false,
        activeTabId: activeTab
      });
    };
  }, [syncLayout, activeTab]);
  const handleNavigate = async (action) => {
    const state = await window.switchboard.webTabs.navigate(activeTab, action);
    setTabState(state);
    setUrlInput(state.url);
  };
  const handleLoadUrl = async () => {
    const raw = urlInput.trim();
    if (!raw) return;
    try {
      const normalized = raw.startsWith("https://") ? raw : `https://${raw}`;
      const state = await window.switchboard.webTabs.loadUrl(activeTab, normalized);
      setTabState(state);
      setUrlInput(state.url);
    } catch (err) {
      setStatusNote(err instanceof Error ? err.message : "Invalid URL");
      setTimeout(() => setStatusNote(null), 3500);
    }
  };
  const handleSwitchAccount = async () => {
    if (clearingSession) return;
    setClearingSession(true);
    try {
      const state = await window.switchboard.webTabs.clearSession(activeTab);
      setTabState(state);
      setUrlInput(state.url);
      lastStateRef.current = "login_required";
      void refreshProviderStatuses();
      const label = WEB_TABS.find((t) => t.id === activeTab)?.label ?? activeTab;
      setStatusNote(`Cleared session for ${label} — sign in with any account.`);
      setTimeout(() => setStatusNote(null), 4e3);
    } catch (err) {
      setStatusNote(err instanceof Error ? err.message : "Failed to clear session");
      setTimeout(() => setStatusNote(null), 3500);
    } finally {
      setClearingSession(false);
    }
  };
  const handleCopyHandoff = async () => {
    let tid = activeThreadId;
    if (!tid) {
      const created = await createThread({ title: "Web Tab Session" });
      if (!created) return;
      tid = created.id;
    }
    const res = await window.switchboard.webTabs.copyHandoff(
      tid,
      activeTab,
      "Continue this conversation from the Switchboard shared context above."
    );
    setStatusNote(`Copied Handoff Packet (~${res.estimatedTokens} tokens) — paste with Ctrl+V.`);
    setTimeout(() => setStatusNote(null), 3500);
  };
  const handleCaptureReply = async () => {
    if (!capturedReply.trim()) return;
    let tid = activeThreadId;
    if (!tid) {
      const created = await createThread({ title: "Web Tab Session" });
      if (!created) return;
      tid = created.id;
    }
    await window.switchboard.webTabs.captureReply({
      threadId: tid,
      tabId: activeTab,
      userPrompt: capturedPrompt.trim() || void 0,
      assistantReply: capturedReply.trim()
    });
    setCapturedPrompt("");
    setCapturedReply("");
    setCaptureOpen(false);
    setStatusNote("Saved Web Tab reply into Shared SQLite Thread!");
    setTimeout(() => setStatusNote(null), 3500);
  };
  const activeIndex = Math.max(
    0,
    WEB_TABS.findIndex((t) => t.id === activeTab)
  );
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-h-0 flex-1 flex-col bg-app", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2 border-b border-subtle bg-sidebar px-4 py-2 text-xs", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative grid w-[276px] grid-cols-3 rounded-lg bg-surface p-0.5 ring-1 ring-subtle", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "span",
            {
              "aria-hidden": "true",
              style: { transform: `translateX(${activeIndex * 100}%)` },
              className: "pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc((100%-4px)/3)] rounded-md bg-accent shadow-xs transition-transform duration-300 ease-[cubic-bezier(0.34,1.32,0.64,1)]"
            }
          ),
          WEB_TABS.map((tab) => {
            const st = activeTab === tab.id && activeBridgeStatus ? activeBridgeStatus : webSessionStatuses.find((s) => s.tabId === tab.id);
            const dotClass = st?.state === "ready" ? activeTab === tab.id ? "bg-on-accent" : "bg-emerald-500 dark:bg-emerald-400" : st?.state === "login_required" || st?.state === "challenge_required" || st?.state === "rate_limited" ? activeTab === tab.id ? "bg-amber-200" : "bg-amber-500 dark:bg-amber-400" : activeTab === tab.id ? "bg-on-accent/60" : "bg-muted/60";
            return /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                "data-icon-anim": "pop",
                onClick: () => setActiveTab(tab.id),
                className: `sb-magnetic relative z-10 inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium ${activeTab === tab.id ? "text-on-accent" : "text-muted hover:text-primary"}`,
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: `sb-icon h-1.5 w-1.5 rounded-full ${dotClass}` }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: tab.label })
                ]
              },
              tab.id
            );
          })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              "data-icon-anim": "nudge-left",
              onClick: () => void handleNavigate("back"),
              className: "sb-surface sb-magnetic rounded p-1.5 text-muted hover:bg-surface hover:text-primary",
              title: "Back",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowLeft, { className: "sb-icon h-3.5 w-3.5" })
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              "data-icon-anim": "nudge-right",
              onClick: () => void handleNavigate("forward"),
              className: "sb-surface sb-magnetic rounded p-1.5 text-muted hover:bg-surface hover:text-primary",
              title: "Forward",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "sb-icon h-3.5 w-3.5" })
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              "data-icon-anim": "spin",
              onClick: () => void handleNavigate("reload"),
              className: "sb-surface sb-magnetic rounded p-1.5 text-muted hover:bg-surface hover:text-primary",
              title: "Reload",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(RotateCw, { className: "sb-icon h-3.5 w-3.5" })
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              "data-icon-anim": "pop",
              onClick: () => void handleNavigate("home"),
              className: "sb-surface sb-magnetic rounded p-1.5 text-muted hover:bg-surface hover:text-primary",
              title: "Home",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(House, { className: "sb-icon h-3.5 w-3.5" })
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              "data-icon-anim": "pop",
              disabled: clearingSession,
              onClick: () => void handleSwitchAccount(),
              className: "sb-surface sb-magnetic inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-muted hover:bg-surface hover:text-primary disabled:opacity-50",
              title: "Clear cookies & Google SSO session to switch accounts",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(LogOut, { className: "sb-icon h-3.5 w-3.5 text-accent" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: clearingSession ? "Clearing..." : "Switch Account" })
              ]
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "select",
          {
            value: activeThreadId ?? "",
            onChange: (e) => e.target.value && selectThread(e.target.value),
            className: "max-w-[180px] rounded-lg bg-surface px-2.5 py-1.5 text-xs text-primary ring-1 ring-subtle outline-none",
            children: threads.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "", children: "Auto-create thread" }) : threads.map((t) => /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: t.id, children: t.title }, t.id))
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            "data-icon-anim": "pop",
            onClick: () => void handleCopyHandoff(),
            className: "sb-surface sb-magnetic inline-flex items-center gap-1.5 rounded-lg bg-surface px-2.5 py-1.5 font-medium text-primary ring-1 ring-subtle hover:bg-elevated",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(ClipboardCopy, { className: "sb-icon h-3.5 w-3.5 text-accent" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Copy Handoff Packet" })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            "data-icon-anim": "pop",
            onClick: () => setCaptureOpen((v) => !v),
            className: `sb-surface sb-magnetic inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium ring-1 ${captureOpen ? "bg-accent text-on-accent ring-accent" : "bg-surface text-primary ring-subtle hover:bg-elevated"}`,
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { className: "sb-icon h-3.5 w-3.5" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Save Reply to Thread" })
            ]
          }
        )
      ] })
    ] }),
    statusNote && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 border-b border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs text-emerald-700 dark:text-emerald-300", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "h-3.5 w-3.5" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: statusNote })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 border-b border-subtle bg-app px-4 py-1.5 text-xs", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "input",
        {
          value: urlInput,
          onChange: (e) => setUrlInput(e.target.value),
          onKeyDown: (e) => {
            if (e.key === "Enter") void handleLoadUrl();
          },
          placeholder: "https://... (paste email magic login link here if Google SSO is blocked)",
          className: "flex-1 rounded-md bg-surface px-2.5 py-1 font-mono text-[11px] text-primary ring-1 ring-subtle outline-none transition focus:ring-accent"
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: () => void handleLoadUrl(),
          className: "sb-surface sb-magnetic rounded-md bg-elevated px-2.5 py-1 text-[11px] font-medium text-primary ring-1 ring-subtle hover:bg-subtle",
          children: "Go"
        }
      )
    ] }),
    captureOpen && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "sb-msg-enter space-y-2.5 border-b border-subtle bg-surface p-4 text-xs", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-semibold text-primary", children: [
          "Ingest Reply from ",
          activeTab,
          " into Shared Thread Memory"
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] text-muted", children: tabState?.url })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "input",
        {
          value: capturedPrompt,
          onChange: (e) => setCapturedPrompt(e.target.value),
          placeholder: "Optional: what prompt did you ask in the web tab?",
          className: "w-full rounded-lg bg-app px-3 py-1.5 text-primary ring-1 ring-subtle outline-none focus:ring-accent"
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "textarea",
        {
          rows: 3,
          value: capturedReply,
          onChange: (e) => setCapturedReply(e.target.value),
          placeholder: "Paste the AI response here so CLI/API models inherit this context on your next turn...",
          className: "w-full rounded-lg bg-app p-2.5 text-primary ring-1 ring-subtle outline-none focus:ring-accent"
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-end gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => setCaptureOpen(false),
            className: "sb-magnetic rounded-lg bg-app px-3 py-1.5 text-muted ring-1 ring-subtle hover:text-primary",
            children: "Cancel"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            disabled: !capturedReply.trim(),
            onClick: () => void handleCaptureReply(),
            className: "sb-magnetic rounded-lg bg-accent px-3 py-1.5 font-semibold text-on-accent hover:bg-accent-hover disabled:opacity-40",
            children: "Save to Shared Thread"
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        ref: hostRef,
        className: "flex flex-1 items-center justify-center bg-app text-xs text-muted",
        children: modalCovering ? "Web Tab hidden while modal is open." : "Loading embedded WebContentsView session..."
      }
    )
  ] });
}
export {
  WebTabsView
};
