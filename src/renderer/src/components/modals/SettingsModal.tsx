import { useState } from 'react'
import {
  CheckCircle2,
  Database,
  KeyRound,
  Monitor,
  Moon,
  Palette,
  Shield,
  Sun,
  Terminal,
  X,
  XCircle
} from 'lucide-react'
import type { RoutingProfile, ThemeMode } from '@shared/types'
import { useAppStore } from '@renderer/stores/appStore'
import { setThemeTransitionOrigin } from '@renderer/utils/themeTransition'

export function SettingsModal(): React.JSX.Element | null {
  const {
    settingsModalOpen,
    setSettingsModalOpen,
    systemInfo,
    settings,
    providerStatuses,
    setDefaultRoutingProfile,
    setTheme,
    refreshProviderStatuses
  } = useAppStore()

  const [googleKey, setGoogleKey] = useState('')
  const [githubToken, setGithubToken] = useState('')
  const [tokenFeedback, setTokenFeedback] = useState<string | null>(null)

  if (!settingsModalOpen) return null

  const saveToken = async (providerId: string, token: string, label: string): Promise<void> => {
    if (!token.trim()) return
    await window.switchboard.providers.setToken(providerId, token.trim())
    await refreshProviderStatuses()
    setTokenFeedback(`Saved ${label} encrypted via Windows DPAPI.`)
    if (providerId === 'free-google-aistudio') setGoogleKey('')
    if (providerId === 'free-github-models') setGithubToken('')
  }

  const clearToken = async (providerId: string, label: string): Promise<void> => {
    await window.switchboard.providers.clearToken(providerId)
    await refreshProviderStatuses()
    setTokenFeedback(`Cleared ${label}.`)
  }

  const googleStatus = providerStatuses.find((p) => p.providerId === 'free-google-aistudio')
  const githubStatus = providerStatuses.find((p) => p.providerId === 'free-github-models')

  return (
    <div className="sb-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="sb-modal-panel w-full max-w-2xl rounded-2xl border border-subtle bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-subtle px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-primary">
              Providers, Credentials &amp; System Diagnostics
            </h2>
            <p className="text-xs text-muted">
              Appearance, DPAPI-encrypted free-tier credentials, CLI readiness, and SQLite storage
            </p>
          </div>
          <button
            type="button"
            data-icon-anim="pop"
            onClick={() => setSettingsModalOpen(false)}
            className="sb-magnetic rounded-lg p-1.5 text-muted hover:bg-elevated hover:text-primary"
          >
            <X className="sb-icon h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[75vh] space-y-5 overflow-y-auto p-5 text-xs">
          {/* Appearance (Theme) */}
          <div className="space-y-3 rounded-xl bg-app p-4 ring-1 ring-subtle">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 font-semibold text-primary">
                  <Palette className="h-4 w-4 text-accent" />
                  <span>Appearance</span>
                </div>
                <p className="mt-0.5 text-muted">
                  Switch between Light, Dark, or follow your OS system theme.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-sidebar p-1 ring-1 ring-subtle">
                {(
                  [
                    { id: 'light', label: 'Light', icon: Sun },
                    { id: 'system', label: 'System', icon: Monitor },
                    { id: 'dark', label: 'Dark', icon: Moon }
                  ] as Array<{
                    id: ThemeMode
                    label: string
                    icon: React.ComponentType<{ className?: string }>
                  }>
                ).map((item) => {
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
                      className={`sb-magnetic inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium ${
                        active
                          ? 'bg-elevated text-accent ring-1 ring-strong'
                          : 'text-muted hover:text-primary'
                      }`}
                    >
                      <Icon className="sb-icon h-3.5 w-3.5" />
                      <span>{item.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Free-Tier Credentials */}
          <div className="space-y-3 rounded-xl bg-app p-4 ring-1 ring-subtle">
            <div className="flex items-center gap-2 font-semibold text-primary">
              <KeyRound className="h-4 w-4 text-accent" />
              <span>Connected Free-Tier Endpoints (No Billing Required)</span>
            </div>

            {tokenFeedback && (
              <div className="rounded-lg bg-surface px-3 py-2 text-[11px] text-emerald-700 ring-1 ring-subtle dark:text-emerald-300">
                {tokenFeedback}
              </div>
            )}

            {/* Google AI Studio */}
            <div className="space-y-1.5 rounded-lg bg-surface p-3 ring-1 ring-subtle">
              <div className="flex items-center justify-between">
                <span className="font-medium text-primary">Google AI Studio (Free Tier)</span>
                <span
                  className={
                    googleStatus?.hasToken
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-muted'
                  }
                >
                  {googleStatus?.hasToken ? 'Key Saved' : 'Not Configured'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="password"
                  value={googleKey}
                  onChange={(e) => setGoogleKey(e.target.value)}
                  placeholder="Paste AIza... Google AI Studio key"
                  className="flex-1 rounded-lg bg-sidebar px-2.5 py-1.5 text-xs text-primary ring-1 ring-subtle outline-none focus:ring-accent"
                />
                <button
                  type="button"
                  disabled={!googleKey.trim()}
                  onClick={() =>
                    void saveToken('free-google-aistudio', googleKey, 'Google AI Studio key')
                  }
                  className="sb-magnetic rounded-lg bg-accent px-3 py-1.5 font-semibold text-on-accent disabled:opacity-40"
                >
                  Save
                </button>
                {googleStatus?.hasToken && (
                  <button
                    type="button"
                    onClick={() =>
                      void clearToken('free-google-aistudio', 'Google AI Studio key')
                    }
                    className="sb-magnetic rounded-lg bg-app px-2.5 py-1.5 text-muted ring-1 ring-subtle hover:text-red-600 dark:hover:text-red-300"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* GitHub Models */}
            <div className="space-y-1.5 rounded-lg bg-surface p-3 ring-1 ring-subtle">
              <div className="flex items-center justify-between">
                <span className="font-medium text-primary">
                  GitHub Models Free Tier (PAT with <code className="text-accent">models:read</code>)
                </span>
                <span
                  className={
                    githubStatus?.hasToken
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-muted'
                  }
                >
                  {githubStatus?.hasToken ? 'Token Saved' : 'Not Configured'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="password"
                  value={githubToken}
                  onChange={(e) => setGithubToken(e.target.value)}
                  placeholder="Paste github_pat_... token"
                  className="flex-1 rounded-lg bg-sidebar px-2.5 py-1.5 text-xs text-primary ring-1 ring-subtle outline-none focus:ring-accent"
                />
                <button
                  type="button"
                  disabled={!githubToken.trim()}
                  onClick={() =>
                    void saveToken('free-github-models', githubToken, 'GitHub Models PAT')
                  }
                  className="sb-magnetic rounded-lg bg-accent px-3 py-1.5 font-semibold text-on-accent disabled:opacity-40"
                >
                  Save
                </button>
                {githubStatus?.hasToken && (
                  <button
                    type="button"
                    onClick={() => void clearToken('free-github-models', 'GitHub Models PAT')}
                    className="sb-magnetic rounded-lg bg-app px-2.5 py-1.5 text-muted ring-1 ring-subtle hover:text-red-600 dark:hover:text-red-300"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* All Provider Readiness Summary */}
            <div className="space-y-1.5 pt-1">
              <div className="text-[11px] font-medium text-muted">
                Provider Readiness ({providerStatuses.filter((p) => p.ready && p.enabled).length}{' '}
                ready)
              </div>
              {providerStatuses.map((p) => (
                <div
                  key={p.providerId}
                  className="flex items-center justify-between rounded-lg bg-surface px-3 py-1.5 ring-1 ring-subtle/60"
                >
                  <span className="text-primary">{p.displayName}</span>
                  <span
                    className={
                      p.ready && p.enabled
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-muted'
                    }
                  >
                    {p.ready && p.enabled ? 'Ready' : p.statusMessage}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Default Routing Profile */}
          <div className="rounded-xl bg-app p-4 ring-1 ring-subtle">
            <label className="block font-semibold text-primary">
              Default Routing Profile
            </label>
            <p className="mt-0.5 text-muted">
              Persisted locally in SQLite (<code>app_settings</code>).
            </p>
            <select
              value={settings.defaultRoutingProfile}
              onChange={(e) => void setDefaultRoutingProfile(e.target.value as RoutingProfile)}
              className="mt-2.5 w-full rounded-lg bg-surface px-3 py-2 text-xs text-primary ring-1 ring-subtle outline-none focus:ring-accent"
            >
              <option value="smart_stretcher">Smart Quota Stretcher (Maximize free limits)</option>
              <option value="max_intelligence">Max Intelligence (Artificial Analysis Top Score)</option>
              <option value="fastest">Fastest Response (Artificial Analysis TPS)</option>
              <option value="manual_pin">Manual Pin + Auto-Failover</option>
            </select>
          </div>

          {/* Runtime & SQLite */}
          <div className="rounded-xl bg-app p-4 ring-1 ring-subtle">
            <div className="flex items-center gap-2 font-semibold text-primary">
              <Database className="h-4 w-4 text-accent" />
              <span>Local Storage &amp; Runtime</span>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
              <dt className="text-muted">Electron / Node</dt>
              <dd className="font-mono text-primary">
                v{systemInfo?.electronVersion ?? '?'} / v{systemInfo?.nodeVersion ?? '?'}
              </dd>
              <dt className="text-muted">SQLite Schema Version</dt>
              <dd className="font-mono text-primary">
                v{systemInfo?.schemaVersion ?? 0} ({systemInfo?.tablesCount ?? 0} objects)
              </dd>
              <dt className="text-muted">OS Secret Encryption (DPAPI)</dt>
              <dd className="flex items-center gap-1.5 font-mono text-primary">
                <Shield className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                {systemInfo?.encryptionAvailable ? 'Available' : 'Unavailable'}
              </dd>
              <dt className="text-muted">Database Path</dt>
              <dd className="truncate font-mono text-primary" title={systemInfo?.dbPath}>
                {systemInfo?.dbPath ?? 'Loading...'}
              </dd>
            </dl>
          </div>

          {/* Detected CLIs */}
          <div className="rounded-xl bg-app p-4 ring-1 ring-subtle">
            <div className="flex items-center gap-2 font-semibold text-primary">
              <Terminal className="h-4 w-4 text-accent" />
              <span>Detected Vendor CLIs</span>
            </div>
            <div className="mt-3 space-y-1.5">
              {(systemInfo?.detectedClis ?? []).map((cli) => (
                <div
                  key={cli.name}
                  className="flex items-center justify-between rounded-lg bg-surface px-3 py-1.5 ring-1 ring-subtle/60"
                >
                  <span className="font-mono text-primary">{cli.name}</span>
                  {cli.installed ? (
                    <span className="flex items-center gap-1.5 truncate text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span className="max-w-[260px] truncate font-mono text-[11px] text-muted">
                        {cli.path}
                      </span>
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-muted">
                      <XCircle className="h-3.5 w-3.5" />
                      Not detected
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
