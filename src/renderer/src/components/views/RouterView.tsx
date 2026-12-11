import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Flame,
  KeyRound,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles
} from 'lucide-react'
import type {
  AaLeaderboardRow,
  AaSyncStatus,
  QuotaPoolSnapshot,
  RouteDecision,
  RoutingProfile
} from '@shared/types'
import { useAppStore } from '@renderer/stores/appStore'

export function RouterView(): React.JSX.Element {
  const { settings } = useAppStore()

  const [snapshot, setSnapshot] = useState<QuotaPoolSnapshot | null>(null)
  const [leaderboard, setLeaderboard] = useState<AaLeaderboardRow[]>([])
  const [syncStatus, setSyncStatus] = useState<AaSyncStatus | null>(null)

  const [prompt, setPrompt] = useState(
    'Refactor this TypeScript async worker pool and fix the race condition across providers.'
  )
  const [profile, setProfile] = useState<RoutingProfile>(settings.defaultRoutingProfile)
  const [mode, setMode] = useState<'chat' | 'code'>('code')
  const [pinnedKey, setPinnedKey] = useState<string>('cli-claude:claude-sonnet-5-5')
  const [decision, setDecision] = useState<RouteDecision | null>(null)
  const [syncingWebModels, setSyncingWebModels] = useState(false)

  const [apiKeyDraft, setApiKeyDraft] = useState('')
  const [syncMessage, setSyncMessage] = useState<string | null>(null)
  const [syncing, setSyncing] = useState(false)
  const [aaSearch, setAaSearch] = useState('')
  const [sortBy, setSortBy] = useState<'intelligence' | 'coding' | 'speed'>('intelligence')

  const refreshAll = useCallback(async () => {
    const [nextSnapshot, aaData] = await Promise.all([
      window.switchboard.quota.getSnapshot(),
      window.switchboard.aa.getLeaderboard()
    ])
    setSnapshot(nextSnapshot)
    if (
      nextSnapshot.models.length > 0 &&
      !nextSnapshot.models.some((m) => m.modelKey === pinnedKey)
    ) {
      setPinnedKey(nextSnapshot.models[0].modelKey)
    }
    setLeaderboard(aaData.models)
    setSyncStatus(aaData.syncStatus)
  }, [pinnedKey])

  const runSimulation = useCallback(async () => {
    if (!prompt.trim()) return
    const result = await window.switchboard.router.simulate({
      prompt,
      profile,
      mode,
      pinnedModelKey: profile === 'manual_pin' ? pinnedKey : null,
      includeWebTabs: true
    })
    setDecision(result)
  }, [prompt, profile, mode, pinnedKey])

  useEffect(() => {
    void refreshAll().then(() => runSimulation())
  }, [refreshAll, runSimulation])

  const handleToggleProvider = async (providerId: string, enabled: boolean): Promise<void> => {
    const next = await window.switchboard.quota.toggleProvider(providerId, enabled)
    setSnapshot(next)
    await runSimulation()
  }

  const handleSimulateCooldown = async (modelKey: string): Promise<void> => {
    const next = await window.switchboard.quota.simulateCooldown(
      modelKey,
      180,
      'Simulated 429 rate limit'
    )
    setSnapshot(next)
    await runSimulation()
  }

  const handleClearCooldown = async (modelKey: string): Promise<void> => {
    const next = await window.switchboard.quota.clearCooldown(modelKey)
    setSnapshot(next)
    await runSimulation()
  }

  const handleSaveApiKey = async (): Promise<void> => {
    if (!apiKeyDraft.trim()) return
    await window.switchboard.aa.setApiKey(apiKeyDraft.trim())
    setApiKeyDraft('')
    setSyncMessage('Artificial Analysis API key encrypted and saved via Windows DPAPI.')
    await refreshAll()
  }

  const handleClearApiKey = async (): Promise<void> => {
    await window.switchboard.aa.clearApiKey()
    setSyncMessage('Cleared Artificial Analysis API key.')
    await refreshAll()
  }

  const handleSyncNow = async (): Promise<void> => {
    setSyncing(true)
    setSyncMessage(null)
    try {
      const res = await window.switchboard.aa.syncNow()
      if (res.ok) {
        setSyncMessage(`Synced ${res.modelsUpdated} models and updated ${res.aliasesUpdated} aliases.`)
      } else {
        setSyncMessage(res.error ?? 'Sync failed')
      }
      await refreshAll()
      await runSimulation()
    } finally {
      setSyncing(false)
    }
  }

  const filteredLeaderboard = useMemo(() => {
    const q = aaSearch.trim().toLowerCase()
    const filtered = leaderboard.filter((row) => {
      if (!q) return true
      return (
        row.name.toLowerCase().includes(q) ||
        row.creator.toLowerCase().includes(q) ||
        row.slug.toLowerCase().includes(q)
      )
    })

    return [...filtered].sort((a, b) => {
      if (sortBy === 'coding') return (b.codingIndex ?? -1) - (a.codingIndex ?? -1)
      if (sortBy === 'speed') return (b.medianTps ?? -1) - (a.medianTps ?? -1)
      return (b.intelligenceIndex ?? -1) - (a.intelligenceIndex ?? -1)
    })
  }, [leaderboard, aaSearch, sortBy])

  const modelsByProvider = useMemo(() => {
    const map = new Map<string, NonNullable<QuotaPoolSnapshot['models']>>()
    for (const model of snapshot?.models ?? []) {
      const list = map.get(model.providerId) ?? []
      list.push(model)
      map.set(model.providerId, list)
    }
    return map
  }, [snapshot])

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      {/* Top Pool Summary Bar */}
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl bg-[#212120] p-4 ring-1 ring-[#31312E]">
          <div className="text-[11px] uppercase tracking-wider text-[#9E9E96]">Healthy Models</div>
          <div className="mt-1 text-2xl font-semibold text-emerald-400">
            {snapshot?.summary.healthyProgrammatic ?? 0}
            <span className="text-sm font-normal text-[#9E9E96]">
              {' '}
              / {snapshot?.summary.totalProgrammatic ?? 0}
            </span>
          </div>
        </div>
        <div className="rounded-xl bg-[#212120] p-4 ring-1 ring-[#31312E]">
          <div className="text-[11px] uppercase tracking-wider text-[#9E9E96]">In Cooldown</div>
          <div className="mt-1 text-2xl font-semibold text-amber-400">
            {snapshot?.summary.cooldownOrExhausted ?? 0}
          </div>
        </div>
        <div className="rounded-xl bg-[#212120] p-4 ring-1 ring-[#31312E]">
          <div className="text-[11px] uppercase tracking-wider text-[#9E9E96]">Web Tab Fallbacks</div>
          <div className="mt-1 text-2xl font-semibold text-[#ECECE8]">
            {snapshot?.summary.enabledWebTabs ?? 0}
          </div>
        </div>
        <div className="rounded-xl bg-[#212120] p-4 ring-1 ring-[#31312E]">
          <div className="text-[11px] uppercase tracking-wider text-[#9E9E96]">
            AA Benchmark Cache
          </div>
          <div className="mt-1 text-sm font-semibold text-[#ECECE8]">
            {syncStatus?.modelCount ?? 0} models ({syncStatus?.lastSyncSource ?? 'seed'})
          </div>
          <div className="mt-0.5 text-[11px] text-[#9E9E96]">
            {syncStatus?.hasApiKey ? 'Live API key saved (DPAPI)' : 'Using bundled offline seed'}
          </div>
        </div>
      </div>

      {/* Section 1: Live Prompt Routing Simulator */}
      <section className="rounded-2xl bg-[#212120] p-5 ring-1 ring-[#31312E]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#D97757]" />
            <h2 className="text-sm font-semibold text-[#ECECE8]">
              Live Artificial Analysis Prompt Router Simulator
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={profile}
              onChange={(e) => setProfile(e.target.value as RoutingProfile)}
              className="rounded-lg bg-[#191918] px-2.5 py-1.5 text-[#ECECE8] ring-1 ring-[#31312E] outline-none"
            >
              <option value="smart_stretcher">Smart Quota Stretcher</option>
              <option value="max_intelligence">Max Intelligence (AA)</option>
              <option value="fastest">Fastest Response (AA TPS)</option>
              <option value="manual_pin">Manual Pin + Failover</option>
            </select>

            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as 'chat' | 'code')}
              className="rounded-lg bg-[#191918] px-2.5 py-1.5 text-[#ECECE8] ring-1 ring-[#31312E] outline-none"
            >
              <option value="chat">Chat Mode</option>
              <option value="code">Code Mode</option>
            </select>

            {profile === 'manual_pin' && (
              <select
                value={pinnedKey}
                onChange={(e) => setPinnedKey(e.target.value)}
                className="rounded-lg bg-[#191918] px-2.5 py-1.5 text-[#ECECE8] ring-1 ring-[#31312E] outline-none"
              >
                {(snapshot?.models ?? []).map((m) => (
                  <option key={m.modelKey} value={m.modelKey}>
                    {m.displayName}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Enter a prompt (e.g. 'What is 2+2?' vs 'Design a distributed consensus protocol...')"
            className="flex-1 rounded-xl bg-[#191918] px-3.5 py-2.5 text-sm text-[#ECECE8] ring-1 ring-[#31312E] outline-none focus:ring-[#D97757]"
          />
          <button
            type="button"
            onClick={() => void runSimulation()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#D97757] px-4 py-2.5 text-xs font-semibold text-[#141413] transition hover:bg-[#E58667]"
          >
            <Activity className="h-3.5 w-3.5" />
            Test Route
          </button>
        </div>

        {decision && (
          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            {/* Classification & Selected Winner */}
            <div className="rounded-xl bg-[#191918] p-4 ring-1 ring-[#31312E] lg:col-span-2">
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="rounded bg-[#2A2A28] px-2 py-0.5 font-medium text-[#ECECE8]">
                  Task: {decision.classification.taskType}
                </span>
                <span className="rounded bg-[#2A2A28] px-2 py-0.5 font-medium text-[#D97757]">
                  Complexity: {decision.classification.complexity}
                </span>
                <span className="rounded bg-[#2A2A28] px-2 py-0.5 text-[#9E9E96]">
                  ~{decision.classification.estimatedInputTokens} est. tokens
                </span>
                {decision.failoverFromPinned && (
                  <span className="rounded bg-amber-500/20 px-2 py-0.5 text-amber-300">
                    Failover from pinned model
                  </span>
                )}
              </div>

              {decision.selected ? (
                <div className="mt-3">
                  <div className="flex items-center justify-between">
                    <div className="text-base font-semibold text-emerald-400">
                      #1 {decision.selected.displayName}
                    </div>
                    <div className="font-mono text-xs text-[#9E9E96]">
                      Score {decision.selected.finalScore}
                    </div>
                  </div>
                  <div className="mt-1 text-xs text-[#9E9E96]">{decision.reasonSummary}</div>
                  <div className="mt-2.5 flex flex-wrap gap-2 text-[11px]">
                    <span className="rounded bg-[#212120] px-2 py-1 text-[#ECECE8]">
                      AA Intel: {decision.selected.intelligenceIndex ?? '—'}
                    </span>
                    <span className="rounded bg-[#212120] px-2 py-1 text-[#ECECE8]">
                      AA Coding: {decision.selected.codingIndex ?? '—'}
                    </span>
                    <span className="rounded bg-[#212120] px-2 py-1 text-[#ECECE8]">
                      Speed: {decision.selected.medianTps ?? '—'} tok/s
                    </span>
                    <span className="rounded bg-[#212120] px-2 py-1 text-[#9E9E96]">
                      Tier: {decision.selected.costTier}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="mt-3 rounded-lg bg-amber-500/10 p-3 text-xs text-amber-300">
                  All programmatic models are disabled or in cooldown. Suggested Web Tabs:{' '}
                  {decision.webFallbackSuggestions.map((w) => w.displayName).join(', ') || 'None'}
                </div>
              )}
            </div>

            {/* Failover Chain */}
            <div className="rounded-xl bg-[#191918] p-4 ring-1 ring-[#31312E]">
              <div className="text-xs font-semibold text-[#ECECE8]">
                Failover Queue ({decision.fallbacks.length})
              </div>
              <ul className="mt-2 max-h-36 space-y-1.5 overflow-y-auto text-xs">
                {decision.fallbacks.slice(0, 6).map((fb, idx) => (
                  <li key={fb.modelKey} className="flex items-center justify-between text-[#9E9E96]">
                    <span className="flex items-center gap-1.5 truncate">
                      <ArrowRight className="h-3 w-3 shrink-0 text-[#D97757]" />
                      <span className="truncate text-[#ECECE8]">
                        #{idx + 2} {fb.displayName}
                      </span>
                    </span>
                    <span className="ml-2 shrink-0 font-mono text-[11px]">{fb.finalScore}</span>
                  </li>
                ))}
              </ul>
              {decision.excluded.length > 0 && (
                <div className="mt-3 border-t border-[#31312E] pt-2 text-[11px] text-[#9E9E96]">
                  Excluded ({decision.excluded.length}):{' '}
                  {decision.excluded
                    .slice(0, 2)
                    .map((e) => `${e.displayName} (${e.reason})`)
                    .join(', ')}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Section 2: Provider Quota Pool & Cooldown Testing */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#ECECE8]">
            Provider Quota Pool (Toggle or Simulate 429 Failover)
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={syncingWebModels}
              onClick={() => {
                void (async () => {
                  setSyncingWebModels(true)
                  try {
                    const webTabs = await window.switchboard.webTabs.getStatuses()
                    for (const wt of webTabs) {
                      if (wt.state === 'ready') {
                        await window.switchboard.webTabs.discoverModels(wt.tabId).catch(() => {})
                      }
                    }
                    await refreshAll()
                    await runSimulation()
                  } finally {
                    setSyncingWebModels(false)
                  }
                })()
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#212120] px-2.5 py-1.5 text-xs text-[#ECECE8] ring-1 ring-[#31312E] hover:bg-[#2A2A28] disabled:opacity-50"
              title="Discover live dropdown models from signed-in Web Tabs"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-[#D97757] ${syncingWebModels ? 'animate-spin' : ''}`} />
              {syncingWebModels ? 'Syncing Web...' : 'Sync Live Web Models'}
            </button>
            <button
              type="button"
              onClick={() => void refreshAll()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#212120] px-2.5 py-1.5 text-xs text-[#9E9E96] ring-1 ring-[#31312E] hover:text-[#ECECE8]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {(snapshot?.providers ?? []).map((provider) => {
            const pModels = modelsByProvider.get(provider.id) ?? []
            return (
              <div
                key={provider.id}
                className="rounded-xl bg-[#212120] p-4 ring-1 ring-[#31312E] space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-[#ECECE8]">
                      {provider.displayName}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#9E9E96]">
                      {provider.kind} • {provider.vendor}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleToggleProvider(provider.id, !provider.enabled)}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                      provider.enabled
                        ? 'bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30'
                        : 'bg-[#191918] text-[#9E9E96] ring-1 ring-[#31312E]'
                    }`}
                  >
                    {provider.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>

                <div className="space-y-1.5">
                  {pModels.map((m) => (
                    <div
                      key={m.modelKey}
                      className="flex items-center justify-between gap-2 rounded-lg bg-[#191918] px-2.5 py-2 text-[11px]"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium text-[#ECECE8]">{m.displayName}</div>
                        <div className="flex items-center gap-2 text-[#9E9E96]">
                          <span>
                            {m.status === 'healthy' ? (
                              <span className="inline-flex items-center gap-1 text-emerald-400">
                                <CheckCircle2 className="h-3 w-3" /> Healthy
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-amber-400">
                                <AlertTriangle className="h-3 w-3" /> {m.status} (
                                {m.cooldownRemainingSec}s)
                              </span>
                            )}
                          </span>
                          {m.rpdLimit !== null && (
                            <span>
                              RPD {m.rpdUsed}/{m.rpdLimit}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="shrink-0">
                        {m.status === 'healthy' ? (
                          <button
                            type="button"
                            onClick={() => void handleSimulateCooldown(m.modelKey)}
                            className="inline-flex items-center gap-1 rounded bg-[#2A2A28] px-2 py-1 text-[10px] text-amber-300 hover:bg-amber-500/20"
                            title="Simulate HTTP 429 rate limit"
                          >
                            <Flame className="h-3 w-3" />
                            429
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleClearCooldown(m.modelKey)}
                            className="inline-flex items-center gap-1 rounded bg-[#2A2A28] px-2 py-1 text-[10px] text-emerald-300 hover:bg-emerald-500/20"
                            title="Clear cooldown"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Reset
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Section 3: Artificial Analysis Benchmarks & Live Sync */}
      <section className="rounded-2xl bg-[#212120] p-5 ring-1 ring-[#31312E] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-[#ECECE8]">
                Artificial Analysis Benchmark Data
              </h2>
              <a
                href="https://artificialanalysis.ai/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] text-[#D97757] hover:underline"
              >
                Powered by Artificial Analysis
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <p className="mt-0.5 text-xs text-[#9E9E96]">
              Used by Switchboard to match each prompt to the strongest or fastest available model.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-lg bg-[#191918] px-2.5 py-1.5 ring-1 ring-[#31312E]">
              <KeyRound className="h-3.5 w-3.5 text-[#9E9E96]" />
              <input
                type="password"
                value={apiKeyDraft}
                onChange={(e) => setApiKeyDraft(e.target.value)}
                placeholder={
                  syncStatus?.hasApiKey ? 'AA API key saved (paste to replace)' : 'Paste free AA API key'
                }
                className="w-48 bg-transparent text-xs text-[#ECECE8] outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => void handleSaveApiKey()}
              disabled={!apiKeyDraft.trim()}
              className="rounded-lg bg-[#2A2A28] px-3 py-1.5 text-xs font-medium text-[#ECECE8] disabled:opacity-40"
            >
              Save Key
            </button>
            {syncStatus?.hasApiKey && (
              <button
                type="button"
                onClick={() => void handleClearApiKey()}
                className="rounded-lg bg-[#191918] px-2.5 py-1.5 text-xs text-[#9E9E96] ring-1 ring-[#31312E] hover:text-red-300"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleSyncNow()}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D97757] px-3 py-1.5 text-xs font-semibold text-[#141413] hover:bg-[#E58667] disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
              Sync Live
            </button>
          </div>
        </div>

        {syncMessage && (
          <div className="rounded-lg bg-[#191918] px-3 py-2 text-xs text-[#ECECE8] ring-1 ring-[#31312E]">
            {syncMessage}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 rounded-lg bg-[#191918] px-3 py-1.5 ring-1 ring-[#31312E]">
            <Search className="h-3.5 w-3.5 text-[#9E9E96]" />
            <input
              value={aaSearch}
              onChange={(e) => setAaSearch(e.target.value)}
              placeholder="Filter AA models..."
              className="w-56 bg-transparent text-xs text-[#ECECE8] outline-none"
            />
          </div>

          <div className="flex items-center gap-1 text-xs">
            <span className="text-[#9E9E96]">Sort by:</span>
            {(['intelligence', 'coding', 'speed'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setSortBy(key)}
                className={`rounded-md px-2.5 py-1 capitalize ${
                  sortBy === key
                    ? 'bg-[#2A2A28] text-[#ECECE8]'
                    : 'text-[#9E9E96] hover:text-[#ECECE8]'
                }`}
              >
                {key}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#31312E] text-[11px] uppercase tracking-wider text-[#9E9E96]">
              <tr>
                <th className="py-2 pr-4">Model</th>
                <th className="py-2 pr-4">Creator</th>
                <th className="py-2 pr-4">Intel</th>
                <th className="py-2 pr-4">Coding</th>
                <th className="py-2 pr-4">Agentic</th>
                <th className="py-2 pr-4">Speed</th>
                <th className="py-2">Linked Providers</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#31312E]/60">
              {filteredLeaderboard.map((row) => (
                <tr key={row.slug} className="hover:bg-[#191918]/60">
                  <td className="py-2.5 pr-4 font-medium text-[#ECECE8]">{row.name}</td>
                  <td className="py-2.5 pr-4 text-[#9E9E96]">{row.creator}</td>
                  <td className="py-2.5 pr-4 font-mono text-[#ECECE8]">
                    {row.intelligenceIndex?.toFixed(1) ?? '—'}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-[#ECECE8]">
                    {row.codingIndex?.toFixed(1) ?? '—'}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-[#ECECE8]">
                    {row.agenticIndex?.toFixed(1) ?? '—'}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-[#9E9E96]">
                    {row.medianTps ? `${row.medianTps} tok/s` : '—'}
                  </td>
                  <td className="py-2.5">
                    <div className="flex flex-wrap gap-1">
                      {row.linkedModels.length === 0 ? (
                        <span className="text-[11px] text-[#9E9E96]">Unlinked</span>
                      ) : (
                        row.linkedModels.map((lm) => (
                          <span
                            key={lm.modelKey}
                            className={`rounded px-1.5 py-0.5 text-[10px] ${
                              lm.status === 'healthy'
                                ? 'bg-[#2A2A28] text-[#ECECE8]'
                                : 'bg-amber-500/15 text-amber-300'
                            }`}
                          >
                            {lm.providerId}
                          </span>
                        ))
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
