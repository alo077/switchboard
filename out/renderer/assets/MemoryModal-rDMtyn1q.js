import { r as reactExports, j as jsxRuntimeExports } from "./vendor-react-CCbeDaYX.js";
import { u as useAppStore, A as AnimatedTrashIcon } from "./index-CUS1FksG.js";
import { B as Brain, X, h as Plus, i as Search, j as Pin } from "./vendor-icons-CZe2WLBe.js";
import "./vendor-katex-Dl3DGkI_.js";
import "./vendor-markdown-DPwJG1hc.js";
function MemoryModal() {
  const { memoryModalOpen, setMemoryModalOpen, activeThreadId } = useAppStore();
  const [memories, setMemories] = reactExports.useState([]);
  const [searchQuery, setSearchQuery] = reactExports.useState("");
  const [scopeFilter, setScopeFilter] = reactExports.useState("all");
  const [newContent, setNewContent] = reactExports.useState("");
  const [newScope, setNewScope] = reactExports.useState("global");
  const [newTags, setNewTags] = reactExports.useState("");
  const [newPinned, setNewPinned] = reactExports.useState(true);
  const [handoffPreview, setHandoffPreview] = reactExports.useState(null);
  const loadMemories = reactExports.useCallback(async () => {
    if (!memoryModalOpen) return;
    const items = searchQuery.trim() ? await window.switchboard.memory.search(searchQuery.trim()) : await window.switchboard.memory.list(scopeFilter === "all" ? void 0 : scopeFilter);
    setMemories(items);
    if (activeThreadId) {
      const compiled = await window.switchboard.memory.previewHandoff(
        activeThreadId,
        searchQuery.trim() || "Continue active task",
        "cli-claude:claude-sonnet-5-5"
      );
      setHandoffPreview(compiled);
    } else {
      setHandoffPreview(null);
    }
  }, [memoryModalOpen, searchQuery, scopeFilter, activeThreadId]);
  reactExports.useEffect(() => {
    void loadMemories();
  }, [loadMemories]);
  if (!memoryModalOpen) return null;
  const handleAddMemory = async () => {
    if (!newContent.trim()) return;
    const tags = newTags.split(",").map((t) => t.trim()).filter(Boolean);
    await window.switchboard.memory.add({
      content: newContent.trim(),
      scope: newScope,
      tags,
      pinned: newPinned
    });
    setNewContent("");
    setNewTags("");
    await loadMemories();
  };
  const handleTogglePin = async (mem) => {
    await window.switchboard.memory.update(mem.id, { pinned: !mem.pinned });
    await loadMemories();
  };
  const handleDelete = async (id) => {
    await window.switchboard.memory.delete(id);
    await loadMemories();
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "sb-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "sb-modal-panel flex max-h-[85vh] w-full max-w-3xl flex-col rounded-2xl border border-subtle bg-surface shadow-2xl", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-subtle px-5 py-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Brain, { className: "h-5 w-5 text-accent" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-base font-semibold text-primary", children: "Shared Cross-Provider Memory Pool" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted", children: "SQLite FTS5 memories & Thread Continuity Handoff shared across every AI subscription" })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          "data-icon-anim": "pop",
          onClick: () => setMemoryModalOpen(false),
          className: "sb-magnetic rounded-lg p-1.5 text-muted hover:bg-elevated hover:text-primary",
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "sb-icon h-4 w-4" })
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 space-y-5 overflow-y-auto p-5 text-xs", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3 rounded-xl bg-app p-4 ring-1 ring-subtle", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-semibold text-primary", children: "Add Shared Memory Fact" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "textarea",
          {
            rows: 2,
            value: newContent,
            onChange: (e) => setNewContent(e.target.value),
            placeholder: "e.g., Always use TypeScript strict mode, node:sqlite, and Tailwind v4...",
            className: "w-full rounded-lg bg-surface p-2.5 text-xs text-primary ring-1 ring-subtle outline-none focus:ring-accent"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "select",
              {
                value: newScope,
                onChange: (e) => setNewScope(e.target.value),
                className: "rounded-lg bg-surface px-2.5 py-1.5 text-primary ring-1 ring-subtle outline-none",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "global", children: "Global" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "project", children: "Project" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "thread", children: "Thread" })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                value: newTags,
                onChange: (e) => setNewTags(e.target.value),
                placeholder: "Tags (comma-separated)",
                className: "rounded-lg bg-surface px-2.5 py-1.5 text-primary ring-1 ring-subtle outline-none focus:ring-accent"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex items-center gap-1.5 text-muted", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "input",
                {
                  type: "checkbox",
                  checked: newPinned,
                  onChange: (e) => setNewPinned(e.target.checked),
                  className: "accent-accent"
                }
              ),
              "Always inject (pinned)"
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              "data-icon-anim": "plus",
              onClick: () => void handleAddMemory(),
              disabled: !newContent.trim(),
              className: "sb-magnetic inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 font-semibold text-on-accent hover:bg-accent-hover disabled:opacity-40",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "sb-icon h-3.5 w-3.5" }),
                "Save Memory"
              ]
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 rounded-lg bg-app px-3 py-1.5 ring-1 ring-subtle focus-within:ring-accent", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Search, { className: "h-3.5 w-3.5 text-muted" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                value: searchQuery,
                onChange: (e) => setSearchQuery(e.target.value),
                placeholder: "Search memories via FTS5...",
                className: "w-60 bg-transparent text-xs text-primary outline-none"
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center gap-1", children: ["all", "global", "project", "thread"].map((sc) => /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: () => setScopeFilter(sc),
              className: `sb-magnetic rounded-md px-2.5 py-1 capitalize ${scopeFilter === sc ? "bg-elevated text-primary" : "text-muted hover:text-primary"}`,
              children: sc
            },
            sc
          )) })
        ] }),
        memories.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-xl border border-dashed border-subtle p-6 text-center text-muted", children: "No matching memories yet. Add facts above so every AI model shares your context." }) : /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "space-y-2", children: memories.map((mem) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "li",
          {
            className: "sb-surface flex items-start justify-between gap-3 rounded-xl bg-app p-3 ring-1 ring-subtle",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 space-y-1", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-primary", children: mem.content }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-1.5 text-[10px] text-muted", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "rounded bg-elevated px-1.5 py-0.5 uppercase", children: mem.scope }),
                  mem.tags.map((tag) => /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "rounded bg-surface px-1.5 py-0.5 ring-1 ring-subtle/60", children: [
                    "#",
                    tag
                  ] }, tag))
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex shrink-0 items-center gap-1", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    "data-icon-anim": "pop",
                    onClick: () => void handleTogglePin(mem),
                    className: `sb-magnetic rounded p-1.5 ${mem.pinned ? "bg-accent/15 text-accent" : "text-muted hover:bg-elevated"}`,
                    title: mem.pinned ? "Unpin memory" : "Pin memory",
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(Pin, { className: "sb-icon h-3.5 w-3.5" })
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => void handleDelete(mem.id),
                    className: "sb-trash-btn sb-magnetic rounded p-1.5 text-muted hover:bg-red-500/20 hover:text-red-600 dark:hover:text-red-300",
                    title: "Delete memory",
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatedTrashIcon, { className: "h-3.5 w-3.5" })
                  }
                )
              ] })
            ]
          },
          mem.id
        )) })
      ] }),
      handoffPreview && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2 rounded-xl bg-app p-4 ring-1 ring-subtle", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-semibold text-primary", children: "Active Thread Handoff Continuity Packet" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-mono text-[11px] text-muted", children: [
            "~",
            handoffPreview.estimatedTokens,
            " tokens"
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("pre", { className: "max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-sidebar p-3 font-mono text-[11px] text-muted", children: handoffPreview.handoffMarkdown })
      ] })
    ] })
  ] }) });
}
export {
  MemoryModal
};
