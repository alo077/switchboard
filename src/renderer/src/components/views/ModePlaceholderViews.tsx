import { CheckCircle2, Code2, XCircle } from 'lucide-react'
import type { AppMode } from '@shared/types'
import { useAppStore } from '@renderer/stores/appStore'

export function ModePlaceholderView({
  mode
}: {
  mode: Exclude<AppMode, 'chat' | 'router' | 'web_tabs' | 'plugins'>
}): React.JSX.Element {
  const { systemInfo } = useAppStore()
  const detectedClis = systemInfo?.detectedClis ?? []

  if (mode === 'code') {
    return (
      <div className="flex-1 overflow-y-auto p-8">
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-[#D97757]/15 p-2.5 text-[#D97757] ring-1 ring-[#D97757]/30">
              <Code2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[#ECECE8]">
                Code Mode (Claude Code–Style Workspace)
              </h2>
              <p className="mt-1 text-sm text-[#9E9E96]">
                Scheduled for Phase 5: 3-pane project workspace with file tree, `@file` mentions,
                universal coding tool loop + CLI delegation, diff viewer, and undo snapshots.
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-[#212120] p-5 ring-1 ring-[#31312E]">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#9E9E96]">
              Detected Local Coding & AI CLIs
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {detectedClis.map((cli) => (
                <div
                  key={cli.name}
                  className="flex items-center justify-between rounded-lg bg-[#191918] px-3 py-2 text-xs ring-1 ring-[#31312E]"
                >
                  <span className="font-mono font-medium text-[#ECECE8]">{cli.name}</span>
                  {cli.installed ? (
                    <span className="flex items-center gap-1 text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Installed
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-[#9E9E96]">
                      <XCircle className="h-3.5 w-3.5" />
                      Not on PATH
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return <div className="flex-1" />
}
