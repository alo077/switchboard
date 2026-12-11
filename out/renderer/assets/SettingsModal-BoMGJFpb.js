import { r as reactExports, j as jsxRuntimeExports } from "./vendor-react-CCbeDaYX.js";
import { u as useAppStore, s as setThemeTransitionOrigin } from "./index-CUS1FksG.js";
import { X, P as Palette, S as Sun, M as Monitor, c as Moon, K as KeyRound, d as Database, e as Shield, T as Terminal, f as CircleCheck, g as CircleX } from "./vendor-icons-CZe2WLBe.js";
import "./vendor-katex-Dl3DGkI_.js";
import "./vendor-markdown-DPwJG1hc.js";
function SettingsModal() {
  const {
    settingsModalOpen,
    setSettingsModalOpen,
    systemInfo,
    settings,
    providerStatuses,
    setDefaultRoutingProfile,
    setTheme,
    refreshProviderStatuses
  } = useAppStore();
  const [googleKey, setGoogleKey] = reactExports.useState("");
  const [githubToken, setGithubToken] = reactExports.useState("");
  const [tokenFeedback, setTokenFeedback] = reactExports.useState(null);
  if (!settingsModalOpen) return null;
  const saveToken = async (providerId, token, label) => {
    if (!token.trim()) return;
    await window.switchboard.providers.setToken(providerId, token.trim());
    await refreshProviderStatuses();
    setTokenFeedback(`Saved ${label} encrypted via Windows DPAPI.`);
    if (providerId === "free-google-aistudio") setGoogleKey("");
    if (providerId === "free-github-models") setGithubToken("");
  };
  const clearToken = async (providerId, label) => {
    await window.switchboard.providers.clearToken(providerId);
    await refreshProviderStatuses();
    setTokenFeedback(`Cleared ${label}.`);
  };
  const googleStatus = providerStatuses.find((p) => p.providerId === "free-google-aistudio");
  const githubStatus = providerStatuses.find((p) => p.providerId === "free-github-models");
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "sb-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "sb-modal-panel w-full max-w-2xl rounded-2xl border border-subtle bg-surface shadow-2xl", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-subtle px-5 py-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-base font-semibold text-primary", children: "Providers, Credentials & System Diagnostics" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted", children: "Appearance, DPAPI-encrypted free-tier credentials, CLI readiness, and SQLite storage" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          "data-icon-anim": "pop",
          onClick: () => setSettingsModalOpen(false),
          className: "sb-magnetic rounded-lg p-1.5 text-muted hover:bg-elevated hover:text-primary",
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "sb-icon h-4 w-4" })
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "max-h-[75vh] space-y-5 overflow-y-auto p-5 text-xs", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-3 rounded-xl bg-app p-4 ring-1 ring-subtle", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 font-semibold text-primary", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Palette, { className: "h-4 w-4 text-accent" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Appearance" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-0.5 text-muted", children: "Switch between Light, Dark, or follow your OS system theme." })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-3 gap-1.5 rounded-xl bg-sidebar p-1 ring-1 ring-subtle", children: [
          { id: "light", label: "Light", icon: Sun },
          { id: "system", label: "System", icon: Monitor },
          { id: "dark", label: "Dark", icon: Moon }
        ].map((item) => {
          const Icon = item.icon;
          const active = settings.theme === item.id;
          return /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              "data-icon-anim": "pop",
              onClick: (e) => {
                setThemeTransitionOrigin(e.clientX, e.clientY);
                void setTheme(item.id);
              },
              className: `sb-magnetic inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium ${active ? "bg-elevated text-accent ring-1 ring-strong" : "text-muted hover:text-primary"}`,
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { className: "sb-icon h-3.5 w-3.5" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: item.label })
              ]
            },
            item.id
          );
        }) })
      ] }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3 rounded-xl bg-app p-4 ring-1 ring-subtle", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 font-semibold text-primary", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(KeyRound, { className: "h-4 w-4 text-accent" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Connected Free-Tier Endpoints (No Billing Required)" })
        ] }),
        tokenFeedback && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-lg bg-surface px-3 py-2 text-[11px] text-emerald-700 ring-1 ring-subtle dark:text-emerald-300", children: tokenFeedback }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5 rounded-lg bg-surface p-3 ring-1 ring-subtle", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium text-primary", children: "Google AI Studio (Free Tier)" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "span",
              {
                className: googleStatus?.hasToken ? "text-emerald-600 dark:text-emerald-400" : "text-muted",
                children: googleStatus?.hasToken ? "Key Saved" : "Not Configured"
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "password",
                value: googleKey,
                onChange: (e) => setGoogleKey(e.target.value),
                placeholder: "Paste AIza... Google AI Studio key",
                className: "flex-1 rounded-lg bg-sidebar px-2.5 py-1.5 text-xs text-primary ring-1 ring-subtle outline-none focus:ring-accent"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                disabled: !googleKey.trim(),
                onClick: () => void saveToken("free-google-aistudio", googleKey, "Google AI Studio key"),
                className: "sb-magnetic rounded-lg bg-accent px-3 py-1.5 font-semibold text-on-accent disabled:opacity-40",
                children: "Save"
              }
            ),
            googleStatus?.hasToken && /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => void clearToken("free-google-aistudio", "Google AI Studio key"),
                className: "sb-magnetic rounded-lg bg-app px-2.5 py-1.5 text-muted ring-1 ring-subtle hover:text-red-600 dark:hover:text-red-300",
                children: "Clear"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5 rounded-lg bg-surface p-3 ring-1 ring-subtle", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-medium text-primary", children: [
              "GitHub Models Free Tier (PAT with ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-accent", children: "models:read" }),
              ")"
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "span",
              {
                className: githubStatus?.hasToken ? "text-emerald-600 dark:text-emerald-400" : "text-muted",
                children: githubStatus?.hasToken ? "Token Saved" : "Not Configured"
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "password",
                value: githubToken,
                onChange: (e) => setGithubToken(e.target.value),
                placeholder: "Paste github_pat_... token",
                className: "flex-1 rounded-lg bg-sidebar px-2.5 py-1.5 text-xs text-primary ring-1 ring-subtle outline-none focus:ring-accent"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                disabled: !githubToken.trim(),
                onClick: () => void saveToken("free-github-models", githubToken, "GitHub Models PAT"),
                className: "sb-magnetic rounded-lg bg-accent px-3 py-1.5 font-semibold text-on-accent disabled:opacity-40",
                children: "Save"
              }
            ),
            githubStatus?.hasToken && /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => void clearToken("free-github-models", "GitHub Models PAT"),
                className: "sb-magnetic rounded-lg bg-app px-2.5 py-1.5 text-muted ring-1 ring-subtle hover:text-red-600 dark:hover:text-red-300",
                children: "Clear"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5 pt-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[11px] font-medium text-muted", children: [
            "Provider Readiness (",
            providerStatuses.filter((p) => p.ready && p.enabled).length,
            " ",
            "ready)"
          ] }),
          providerStatuses.map((p) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              className: "flex items-center justify-between rounded-lg bg-surface px-3 py-1.5 ring-1 ring-subtle/60",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-primary", children: p.displayName }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "span",
                  {
                    className: p.ready && p.enabled ? "text-emerald-600 dark:text-emerald-400" : "text-muted",
                    children: p.ready && p.enabled ? "Ready" : p.statusMessage
                  }
                )
              ]
            },
            p.providerId
          ))
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-xl bg-app p-4 ring-1 ring-subtle", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block font-semibold text-primary", children: "Default Routing Profile" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "mt-0.5 text-muted", children: [
          "Persisted locally in SQLite (",
          /* @__PURE__ */ jsxRuntimeExports.jsx("code", { children: "app_settings" }),
          ")."
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "select",
          {
            value: settings.defaultRoutingProfile,
            onChange: (e) => void setDefaultRoutingProfile(e.target.value),
            className: "mt-2.5 w-full rounded-lg bg-surface px-3 py-2 text-xs text-primary ring-1 ring-subtle outline-none focus:ring-accent",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "smart_stretcher", children: "Smart Quota Stretcher (Maximize free limits)" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "max_intelligence", children: "Max Intelligence (Artificial Analysis Top Score)" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "fastest", children: "Fastest Response (Artificial Analysis TPS)" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "manual_pin", children: "Manual Pin + Auto-Failover" })
            ]
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-xl bg-app p-4 ring-1 ring-subtle", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 font-semibold text-primary", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Database, { className: "h-4 w-4 text-accent" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Local Storage & Runtime" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("dl", { className: "mt-3 grid grid-cols-2 gap-x-4 gap-y-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("dt", { className: "text-muted", children: "Electron / Node" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("dd", { className: "font-mono text-primary", children: [
            "v",
            systemInfo?.electronVersion ?? "?",
            " / v",
            systemInfo?.nodeVersion ?? "?"
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("dt", { className: "text-muted", children: "SQLite Schema Version" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("dd", { className: "font-mono text-primary", children: [
            "v",
            systemInfo?.schemaVersion ?? 0,
            " (",
            systemInfo?.tablesCount ?? 0,
            " objects)"
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("dt", { className: "text-muted", children: "OS Secret Encryption (DPAPI)" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("dd", { className: "flex items-center gap-1.5 font-mono text-primary", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Shield, { className: "h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" }),
            systemInfo?.encryptionAvailable ? "Available" : "Unavailable"
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("dt", { className: "text-muted", children: "Database Path" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("dd", { className: "truncate font-mono text-primary", title: systemInfo?.dbPath, children: systemInfo?.dbPath ?? "Loading..." })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-xl bg-app p-4 ring-1 ring-subtle", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 font-semibold text-primary", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Terminal, { className: "h-4 w-4 text-accent" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Detected Vendor CLIs" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-3 space-y-1.5", children: (systemInfo?.detectedClis ?? []).map((cli) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "flex items-center justify-between rounded-lg bg-surface px-3 py-1.5 ring-1 ring-subtle/60",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono text-primary", children: cli.name }),
              cli.installed ? /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-1.5 truncate text-emerald-600 dark:text-emerald-400", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "h-3.5 w-3.5 shrink-0" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "max-w-[260px] truncate font-mono text-[11px] text-muted", children: cli.path })
              ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-1 text-muted", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(CircleX, { className: "h-3.5 w-3.5" }),
                "Not detected"
              ] })
            ]
          },
          cli.name
        )) })
      ] })
    ] })
  ] }) });
}
export {
  SettingsModal
};
