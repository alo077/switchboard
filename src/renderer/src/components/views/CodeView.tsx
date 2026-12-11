import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import {
  ArrowRightLeft,
  ArrowUp,
  AtSign,
  Check,
  ChevronDown,
  ChevronRight,
  Code2,
  Copy,
  FileText,
  Folder,
  FolderOpen,
  GitCompare,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Square,
  Terminal,
  Wrench
} from 'lucide-react'
import type {
  ChatStreamEvent,
  CodeCommandResult,
  CodeExecutionEngine,
  CodeFileChange,
  CodePermissionMode,
  McpApprovalDecision,
  MessageRecord,
  RoutingProfile,
  ScoredCandidate,
  WorkspaceFileNode
} from '@shared/types'
import { MarkdownMessage } from '@renderer/components/chat/MarkdownMessage'
import { useAppStore } from '@renderer/stores/appStore'

interface PendingApproval {
  approvalId: string
  serverName: string
  qualifiedName: string
  args: Record<string, unknown>
}

interface StreamingState {
  requestId: string
  threadId: string
  candidate: ScoredCandidate | null
  reasonSummary: string
  text: string
  failovers: Array<{ fromDisplayName: string; reason: string }>
  toolEvents: Array<{
    toolUseId: string
    qualifiedName: string
    status: 'running' | 'done' | 'error'
  }>
}

function FileTreeBranch({
  nodes,
  depth,
  selectedFilePath,
  onSelectFile,
  onInsertMention
}: {
  nodes: WorkspaceFileNode[]
  depth: number
  selectedFilePath: string | null
  onSelectFile: (relPath: string) => void
  onInsertMention: (relPath: string) => void
}): React.JSX.Element {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})

  return (
    <ul className="space-y-0.5">
      {nodes.map((node) => {
        const isDir = node.kind === 'directory'
        const isOpen = expanded[node.relativePath] ?? depth === 0
        const isSelected = !isDir && selectedFilePath === node.relativePath

        return (
          <li key={node.relativePath}>
            <div
              style={{ paddingLeft: `${depth * 12 + 8}px` }}
              className={`group flex items-center justify-between rounded-md pr-1.5 py-1 text-xs transition ${
                isSelected
                  ? 'bg-[#2A2A28] text-[#ECECE8]'
                  : 'text-[#9E9E96] hover:bg-[#212120] hover:text-[#ECECE8]'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  if (isDir) {
                    setExpanded((prev) => ({
                      ...prev,
                      [node.relativePath]: !isOpen
                    }))
                  } else {
                    onSelectFile(node.relativePath)
                  }
                }}
                className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
              >
                {isDir ? (
                  <>
                    {isOpen ? (
                      <ChevronDown className="h-3 w-3 shrink-0" />
                    ) : (
                      <ChevronRight className="h-3 w-3 shrink-0" />
                    )}
                    <Folder className="h-3.5 w-3.5 shrink-0 text-[#D97757]/80" />
                  </>
                ) : (
                  <FileText className="ml-4 h-3.5 w-3.5 shrink-0 opacity-75" />
                )}
                <span className="truncate font-mono text-[11px]">{node.name}</span>
              </button>

              <div className="flex shrink-0 items-center gap-1">
                {node.gitStatus && (
                  <span className="rounded bg-[#2A2A28] px-1 text-[9px] font-semibold text-amber-300">
                    {node.gitStatus}
                  </span>
                )}
                {!isDir && (
                  <button
                    type="button"
                    onClick={() => onInsertMention(node.relativePath)}
                    className="hidden rounded p-0.5 text-[#D97757] hover:bg-[#31312E] group-hover:inline-flex"
                    title={`Mention @${node.relativePath}`}
                  >
                    <AtSign className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>

            {isDir && isOpen && node.children && node.children.length > 0 && (
              <FileTreeBranch
                nodes={node.children}
                depth={depth + 1}
                selectedFilePath={selectedFilePath}
                onSelectFile={onSelectFile}
                onInsertMention={onInsertMention}
              />
            )}
          </li>
        )
      })}
    </ul>
  )
}

export function CodeView(): React.JSX.Element {
  const {
    threads,
    activeThreadId,
    settings,
    systemInfo,
    createThread,
    selectThread,
    refreshThreads,
    setDefaultRoutingProfile
  } = useAppStore()

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeThreadId && t.mode === 'code') ?? null,
    [threads, activeThreadId]
  )

  const [workspacePath, setWorkspacePath] = useState<string>(activeThread?.workspacePath ?? '')
  const [tree, setTree] = useState<WorkspaceFileNode[]>([])
  const [selectedFile, setSelectedFile] = useState<{
    relativePath: string
    content: string
    truncated: boolean
  } | null>(null)

  const [messages, setMessages] = useState<MessageRecord[]>([])
  const [changes, setChanges] = useState<CodeFileChange[]>([])
  const [selectedChangeId, setSelectedChangeId] = useState<string | null>(null)
  const [commands, setCommands] = useState<CodeCommandResult[]>([])
  const [rightTab, setRightTab] = useState<'diffs' | 'file'>('diffs')
  const [terminalOpen, setTerminalOpen] = useState(true)
  const [manualCmd, setManualCmd] = useState('')
  const [runningCmd, setRunningCmd] = useState(false)

  const [permissionMode, setPermissionMode] = useState<CodePermissionMode>('ask')
  const [executionEngine, setExecutionEngine] = useState<CodeExecutionEngine>('universal')
  const [nativeCliProviderId, setNativeCliProviderId] = useState<string>('cli-claude')

  const [draft, setDraft] = useState('')
  const [streaming, setStreaming] = useState<StreamingState | null>(null)
  const [pendingApproval, setPendingApproval] = useState<PendingApproval | null>(null)
  const [codeError, setCodeError] = useState<string | null>(null)
  const [copiedPromptId, setCopiedPromptId] = useState<string | null>(null)
  const timelineRef = useRef<HTMLDivElement | null>(null)

  const installedCliProviders = useMemo(() => {
    const installedNames = new Set(
      (systemInfo?.detectedClis ?? []).filter((c) => c.installed).map((c) => c.name)
    )
    return [
      { providerId: 'cli-claude', label: 'Claude Code CLI', bin: 'claude' },
      { providerId: 'cli-codex', label: 'Codex CLI', bin: 'codex' },
      { providerId: 'cli-gemini', label: 'Gemini CLI', bin: 'gemini' },
      { providerId: 'cli-copilot', label: 'Copilot CLI', bin: 'copilot' }
    ].map((item) => ({
      ...item,
      installed: installedNames.has(item.bin)
    }))
  }, [systemInfo])

  const loadTree = useCallback(async (rootPath: string) => {
    if (!rootPath.trim()) {
      setTree([])
      return
    }
    try {
      const nodes = await window.switchboard.code.listTree(rootPath)
      setTree(nodes)
    } catch (err) {
      setCodeError(err instanceof Error ? err.message : 'Failed to list workspace files')
    }
  }, [])

  // Sync active code thread & workspace
  useEffect(() => {
    if (!activeThread) {
      const latestCodeThread = threads.find((t) => t.mode === 'code')
      if (latestCodeThread) {
        selectThread(latestCodeThread.id)
      }
      return
    }

    const path = activeThread.workspacePath ?? ''
    setWorkspacePath(path)
    if (path) {
      void loadTree(path)
    } else {
      setTree([])
    }

    let cancelled = false
    void Promise.all([
      window.switchboard.chat.listMessages(activeThread.id),
      window.switchboard.code.listChanges(activeThread.id)
    ]).then(([msgs, chgs]) => {
      if (!cancelled) {
        setMessages(msgs)
        setChanges(chgs)
        setSelectedChangeId(chgs[0]?.id ?? null)
      }
    })
    return () => {
      cancelled = true
    }
  }, [activeThread, threads, selectThread, loadTree])

  useEffect(() => {
    const unsubscribe = window.switchboard.chat.onStreamEvent((event: ChatStreamEvent) => {
      if (event.type === 'route_selected') {
        setStreaming((prev) => ({
          requestId: event.requestId,
          threadId: event.threadId,
          candidate: event.candidate,
          reasonSummary: event.reasonSummary,
          text: '',
          failovers: prev?.requestId === event.requestId ? prev.failovers : [],
          toolEvents: prev?.requestId === event.requestId ? prev.toolEvents : []
        }))
      } else if (event.type === 'model_confirmed') {
        setStreaming((prev) =>
          prev && prev.requestId === event.requestId
            ? {
                ...prev,
                candidate: prev.candidate
                  ? {
                      ...prev.candidate,
                      modelId: event.modelId,
                      displayName: event.displayName
                    }
                  : prev.candidate,
                reasonSummary: event.note
                  ? `${event.note} • ${prev.reasonSummary}`
                  : prev.reasonSummary
              }
            : prev
        )
      } else if (event.type === 'delta') {
        setStreaming((prev) =>
          prev && prev.requestId === event.requestId
            ? { ...prev, text: prev.text + event.text }
            : prev
        )
      } else if (event.type === 'tool_approval_required') {
        setPendingApproval({
          approvalId: event.approvalId,
          serverName: event.serverName,
          qualifiedName: event.qualifiedName,
          args: event.args
        })
      } else if (event.type === 'tool_call_started') {
        setPendingApproval(null)
        setStreaming((prev) =>
          prev && prev.requestId === event.requestId
            ? {
                ...prev,
                toolEvents: [
                  ...prev.toolEvents,
                  {
                    toolUseId: event.toolUseId,
                    qualifiedName: event.qualifiedName,
                    status: 'running'
                  }
                ]
              }
            : prev
        )
      } else if (event.type === 'tool_call_result') {
        setStreaming((prev) =>
          prev && prev.requestId === event.requestId
            ? {
                ...prev,
                toolEvents: prev.toolEvents.map((t) =>
                  t.toolUseId === event.toolUseId
                    ? { ...t, status: event.isError ? 'error' : 'done' }
                    : t
                )
              }
            : prev
        )
      } else if (event.type === 'code_file_changed') {
        setChanges((prev) => [event.change, ...prev])
        setSelectedChangeId(event.change.id)
        setRightTab('diffs')
        void loadTree(event.change.workspacePath)
      } else if (event.type === 'code_command_output') {
        setCommands((prev) => [event.result, ...prev])
        setTerminalOpen(true)
      } else if (event.type === 'failover') {
        setStreaming((prev) =>
          prev && prev.requestId === event.requestId
            ? {
                ...prev,
                text: '',
                failovers: [
                  ...prev.failovers,
                  { fromDisplayName: event.fromDisplayName, reason: event.reason }
                ]
              }
            : prev
        )
      } else if (event.type === 'done') {
        setPendingApproval(null)
        setStreaming((prev) => (prev?.requestId === event.requestId ? null : prev))
        setMessages((prev) =>
          prev.some((m) => m.id === event.message.id) ? prev : [...prev, event.message]
        )
        void refreshThreads()
      } else if (event.type === 'aborted') {
        setPendingApproval(null)
        setStreaming((prev) => (prev?.requestId === event.requestId ? null : prev))
      } else if (event.type === 'error') {
        setPendingApproval(null)
        setStreaming((prev) => (prev?.requestId === event.requestId ? null : prev))
        setCodeError(event.message)
      }
    })

    return unsubscribe
  }, [loadTree, refreshThreads])

  useEffect(() => {
    if (timelineRef.current) {
      timelineRef.current.scrollTop = timelineRef.current.scrollHeight
    }
  }, [messages, streaming?.text])

  const ensureCodeThread = async (folderPath?: string): Promise<string | null> => {
    if (activeThread) {
      if (folderPath && activeThread.workspacePath !== folderPath) {
        await window.switchboard.code.setThreadWorkspace(activeThread.id, folderPath)
        await refreshThreads()
      }
      return activeThread.id
    }
    const created = await createThread({
      mode: 'code',
      title: folderPath ? folderPath.split(/[\\/]/).pop() || 'Code Workspace' : 'Code Workspace',
      workspacePath: folderPath ?? (workspacePath || null)
    })
    return created?.id ?? null
  }

  const handlePickWorkspace = async (): Promise<void> => {
    const res = await window.switchboard.code.pickWorkspace()
    if (res.canceled || !res.path) return
    setCodeError(null)
    setWorkspacePath(res.path)
    await ensureCodeThread(res.path)
    await loadTree(res.path)
  }

  const handleOpenFile = async (relPath: string): Promise<void> => {
    if (!workspacePath) return
    const loaded = await window.switchboard.code.readFile(workspacePath, relPath)
    setSelectedFile(loaded)
    setRightTab('file')
  }

  const handleSend = async (): Promise<void> => {
    const text = draft.trim()
    if (!text || streaming || !workspacePath) return

    setCodeError(null)
    const tid = await ensureCodeThread(workspacePath)
    if (!tid) return

    setDraft('')
    const ack = await window.switchboard.chat.sendMessage({
      threadId: tid,
      prompt: text,
      profile: settings.defaultRoutingProfile,
      workspacePath,
      codePermissionMode: permissionMode,
      codeExecutionEngine: executionEngine,
      nativeCliProviderId: executionEngine === 'native_cli' ? nativeCliProviderId : null
    })

    setMessages((prev) => [...prev, ack.userMessage])
    setStreaming({
      requestId: ack.requestId,
      threadId: tid,
      candidate: null,
      reasonSummary: 'Routing coding request via Artificial Analysis...',
      text: '',
      failovers: [],
      toolEvents: []
    })
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void handleSend()
    }
  }

  const handleUndoChange = async (changeId: string): Promise<void> => {
    const res = await window.switchboard.code.undoChange(changeId)
    if (res.ok && res.change) {
      setChanges((prev) => prev.map((c) => (c.id === changeId ? res.change! : c)))
      await loadTree(res.change.workspacePath)
      if (selectedFile && selectedFile.relativePath === res.change.relativePath) {
        void handleOpenFile(selectedFile.relativePath).catch(() => setSelectedFile(null))
      }
    }
  }

  const handleRunManualCommand = async (): Promise<void> => {
    if (!manualCmd.trim() || !workspacePath || runningCmd) return
    setRunningCmd(true)
    try {
      const tid = (await ensureCodeThread(workspacePath)) ?? 'manual'
      const res = await window.switchboard.code.runCommand(tid, workspacePath, manualCmd.trim())
      setCommands((prev) => [res, ...prev])
      setManualCmd('')
      await loadTree(workspacePath)
    } finally {
      setRunningCmd(false)
    }
  }

  const activeChange = changes.find((c) => c.id === selectedChangeId) ?? changes[0] ?? null

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#191918]">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#31312E] bg-[#141413] px-4 py-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => void handlePickWorkspace()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D97757] px-3 py-1.5 font-semibold text-[#141413] hover:bg-[#E58667]"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            <span>Open Folder</span>
          </button>

          {workspacePath ? (
            <div className="flex items-center gap-1.5 rounded-lg bg-[#212120] px-2.5 py-1.5 ring-1 ring-[#31312E]">
              <span className="max-w-[260px] truncate font-mono text-[11px] text-[#ECECE8]">
                {workspacePath}
              </span>
              <button
                type="button"
                onClick={() => void loadTree(workspacePath)}
                className="text-[#9E9E96] hover:text-[#ECECE8]"
                title="Refresh workspace tree"
              >
                <RefreshCw className="h-3 w-3" />
              </button>
            </div>
          ) : (
            <span className="text-[#9E9E96]">Select a project folder to begin coding</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={executionEngine}
            onChange={(e) => setExecutionEngine(e.target.value as CodeExecutionEngine)}
            className="rounded-lg bg-[#212120] px-2.5 py-1.5 text-[#ECECE8] ring-1 ring-[#31312E] outline-none"
          >
            <option value="universal">Engine: Universal Multi-Model Agent</option>
            <option value="native_cli">Engine: Native CLI Delegation</option>
          </select>

          {executionEngine === 'native_cli' && (
            <select
              value={nativeCliProviderId}
              onChange={(e) => setNativeCliProviderId(e.target.value)}
              className="rounded-lg bg-[#212120] px-2.5 py-1.5 text-[#ECECE8] ring-1 ring-[#31312E] outline-none"
            >
              {installedCliProviders.map((cli) => (
                <option key={cli.providerId} value={cli.providerId}>
                  {cli.label} {cli.installed ? '(Installed)' : '(Not on PATH)'}
                </option>
              ))}
            </select>
          )}

          <select
            value={permissionMode}
            onChange={(e) => setPermissionMode(e.target.value as CodePermissionMode)}
            className="rounded-lg bg-[#212120] px-2.5 py-1.5 text-[#ECECE8] ring-1 ring-[#31312E] outline-none"
          >
            <option value="ask">Safety: Ask Before Edits/Cmds</option>
            <option value="auto_approve">Safety: Auto-Approve Session</option>
          </select>

          <select
            value={settings.defaultRoutingProfile}
            onChange={(e) => void setDefaultRoutingProfile(e.target.value as RoutingProfile)}
            className="rounded-lg bg-[#212120] px-2.5 py-1.5 text-[#ECECE8] ring-1 ring-[#31312E] outline-none"
          >
            <option value="smart_stretcher">Smart Quota Stretcher</option>
            <option value="max_intelligence">Max Intelligence (AA)</option>
            <option value="fastest">Fastest (AA TPS)</option>
          </select>
        </div>
      </div>

      {/* 3-Pane Workspace */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Pane: File Tree */}
        <aside className="flex w-60 shrink-0 flex-col border-r border-[#31312E] bg-[#141413]">
          <div className="border-b border-[#31312E] px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#9E9E96]">
            Project Files
          </div>
          <div className="flex-1 overflow-y-auto p-1.5">
            {!workspacePath ? (
              <div className="p-4 text-center text-xs text-[#9E9E96]">
                Click <strong>Open Folder</strong> above to browse project files and `@mention`
                them in prompts.
              </div>
            ) : tree.length === 0 ? (
              <div className="p-4 text-center text-xs text-[#9E9E96]">Folder is empty.</div>
            ) : (
              <FileTreeBranch
                nodes={tree}
                depth={0}
                selectedFilePath={selectedFile?.relativePath ?? null}
                onSelectFile={(rel) => void handleOpenFile(rel)}
                onInsertMention={(rel) =>
                  setDraft((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}@${rel} `)
                }
              />
            )}
          </div>
        </aside>

        {/* Center Pane: Coding Agent Timeline + Composer */}
        <section className="flex min-w-0 flex-1 flex-col">
          <div ref={timelineRef} className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.length === 0 && !streaming && (
              <div className="mx-auto max-w-lg py-14 text-center">
                <Code2 className="mx-auto mb-3 h-8 w-8 text-[#D97757]" />
                <div className="text-base font-semibold text-[#ECECE8]">
                  Claude Code–Style Multi-Model Workspace
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#9E9E96]">
                  Ask Switchboard to inspect files, implement features, or run tests. If your
                  primary subscription hits a quota limit mid-refactor, the next model continues
                  with full shared context and tool history.
                </p>
              </div>
            )}

            {messages.map((msg) => {
              const isUser = msg.role === 'user'
              const switchBlocks = msg.blocks.filter((b) => b.type === 'switch_notice')
              const toolUseBlocks = msg.blocks.filter((b) => b.type === 'tool_use')
              const toolResultBlocks = msg.blocks.filter((b) => b.type === 'tool_result')
              const textBlocks = msg.blocks.filter((b) => b.type === 'text')

              return (
                <div key={msg.id} className="space-y-2">
                  {switchBlocks.map((sw, idx) =>
                    sw.type === 'switch_notice' ? (
                      <div
                        key={idx}
                        className="flex items-center justify-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-200"
                      >
                        <ArrowRightLeft className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          Auto-switched <strong>{sw.fromModel}</strong> →{' '}
                          <strong>{sw.toModel}</strong> ({sw.reason})
                        </span>
                      </div>
                    ) : null
                  )}

                  <div className={`flex ${isUser ? 'flex-col items-end gap-1' : 'justify-start'}`}>
                    <div
                      className={`max-w-[92%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                        isUser
                          ? 'bg-[#2A2A28] text-[#ECECE8] ring-1 ring-[#3B3B37]'
                          : 'bg-[#212120] text-[#ECECE8] ring-1 ring-[#31312E]'
                      }`}
                    >
                      {!isUser && msg.modelId && (
                        <div className="mb-2 flex items-center gap-2 text-[11px] text-[#9E9E96]">
                          <span className="rounded bg-[#191918] px-2 py-0.5 font-medium text-[#D97757]">
                            {msg.modelId}
                          </span>
                        </div>
                      )}

                      {toolUseBlocks.length > 0 && (
                        <div className="mb-2 space-y-1.5">
                          {toolUseBlocks.map((tu, idx) => {
                            if (tu.type !== 'tool_use') return null
                            const res = toolResultBlocks.find(
                              (tr) => tr.type === 'tool_result' && tr.toolUseId === tu.id
                            )
                            return (
                              <details
                                key={idx}
                                className="rounded-lg bg-[#191918] px-3 py-1.5 ring-1 ring-[#31312E]"
                              >
                                <summary className="flex cursor-pointer items-center gap-2 font-mono text-[11px]">
                                  <Wrench className="h-3 w-3 text-[#D97757]" />
                                  <span>{tu.name}</span>
                                  {res && res.type === 'tool_result' && (
                                    <span
                                      className={`ml-auto ${
                                        res.isError ? 'text-red-300' : 'text-emerald-400'
                                      }`}
                                    >
                                      {res.isError ? 'Error' : 'OK'}
                                    </span>
                                  )}
                                </summary>
                                <pre className="mt-1.5 max-h-40 overflow-auto whitespace-pre-wrap font-mono text-[10px] text-[#9E9E96]">
                                  {JSON.stringify(tu.input)}
                                  {res && res.type === 'tool_result' ? `\n---\n${res.output}` : ''}
                                </pre>
                              </details>
                            )
                          })}
                        </div>
                      )}

                      {textBlocks.map((tb, idx) =>
                        tb.type === 'text' ? <MarkdownMessage key={idx} content={tb.text} /> : null
                      )}
                    </div>
                    {isUser && textBlocks.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const raw = textBlocks
                            .filter((tb) => tb.type === 'text')
                            .map((tb) => tb.text)
                            .join('\n\n')
                            .trim()
                          if (raw) {
                            void navigator.clipboard.writeText(raw)
                            setCopiedPromptId(msg.id)
                            setTimeout(() => {
                              setCopiedPromptId((prev) => (prev === msg.id ? null : prev))
                            }, 1800)
                          }
                        }}
                        aria-label="Copy sent prompt"
                        title="Copy prompt"
                        className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] text-[#9E9E96] transition hover:bg-[#2A2A28] hover:text-[#ECECE8]"
                      >
                        {copiedPromptId === msg.id ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-400" />
                            <span className="text-emerald-400">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              )
            })}

            {streaming && (
              <div className="space-y-2">
                {streaming.failovers.map((fo, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-200"
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5" />
                    <span>
                      Failover from <strong>{fo.fromDisplayName}</strong> ({fo.reason})
                    </span>
                  </div>
                ))}

                <div className="rounded-2xl bg-[#212120] p-4 text-xs ring-1 ring-[#D97757]/40 space-y-2">
                  <div className="flex items-center gap-2 text-[11px] text-[#9E9E96]">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-[#D97757]" />
                    <span className="font-medium text-[#D97757]">
                      {streaming.candidate?.displayName ?? 'Routing...'}
                    </span>
                    <span className="truncate">{streaming.reasonSummary}</span>
                  </div>

                  {streaming.toolEvents.map((te) => (
                    <div
                      key={te.toolUseId}
                      className="flex items-center justify-between rounded bg-[#191918] px-2.5 py-1 font-mono text-[11px]"
                    >
                      <span>{te.qualifiedName}</span>
                      <span
                        className={
                          te.status === 'running'
                            ? 'text-amber-300'
                            : te.status === 'error'
                              ? 'text-red-300'
                              : 'text-emerald-400'
                        }
                      >
                        {te.status}
                      </span>
                    </div>
                  ))}

                  {pendingApproval && (
                    <div className="rounded-xl border border-[#D97757]/50 bg-[#191918] p-3 space-y-2">
                      <div className="flex items-center gap-2 font-semibold text-[#ECECE8]">
                        <ShieldAlert className="h-4 w-4 text-[#D97757]" />
                        <span>
                          Approve Action: <code>{pendingApproval.qualifiedName}</code>
                        </span>
                      </div>
                      <pre className="max-h-28 overflow-auto rounded bg-[#141413] p-2 font-mono text-[11px] text-[#9E9E96]">
                        {JSON.stringify(pendingApproval.args, null, 2)}
                      </pre>
                      <div className="flex flex-wrap gap-2">
                        {(
                          [
                            ['allow_once', 'Allow Once'],
                            ['allow_always', 'Auto-Approve Session'],
                            ['deny', 'Deny']
                          ] as Array<[McpApprovalDecision, string]>
                        ).map(([dec, label]) => (
                          <button
                            key={dec}
                            type="button"
                            onClick={() => {
                              void window.switchboard.mcp.resolveApproval(
                                pendingApproval.approvalId,
                                dec
                              )
                              setPendingApproval(null)
                            }}
                            className={`rounded-lg px-2.5 py-1 font-medium ${
                              dec === 'deny'
                                ? 'bg-red-500/20 text-red-200'
                                : 'bg-[#D97757] text-[#141413]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <MarkdownMessage content={streaming.text || 'Working in workspace...'} />
                </div>
              </div>
            )}

            {codeError && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                {codeError}
              </div>
            )}
          </div>

          {/* Code Prompt Composer */}
          <div className="border-t border-[#31312E] bg-[#191918] p-4">
            <div className="rounded-2xl bg-[#212120] p-3 ring-1 ring-[#31312E] focus-within:ring-[#D97757]/60">
              <textarea
                rows={2}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={!workspacePath}
                placeholder={
                  workspacePath
                    ? 'Describe a coding task (type @relative/path or click @ in the file tree)...'
                    : 'Open a project folder first to start coding...'
                }
                className="w-full resize-none bg-transparent text-xs text-[#ECECE8] placeholder-[#9E9E96]/70 outline-none disabled:opacity-50"
              />
              <div className="mt-2 flex items-center justify-between text-[11px] text-[#9E9E96]">
                <span>
                  {executionEngine === 'native_cli' ? 'Native CLI Delegation' : 'Universal Agent'} •{' '}
                  {permissionMode === 'auto_approve' ? 'Auto-Approve' : 'Ask Before Writes'}
                </span>
                {streaming ? (
                  <button
                    type="button"
                    onClick={() => void window.switchboard.chat.abort(streaming.requestId)}
                    className="inline-flex items-center gap-1 rounded-lg bg-red-500/20 px-3 py-1 text-red-200"
                  >
                    <Square className="h-3 w-3 fill-current" />
                    Stop
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!draft.trim() || !workspacePath}
                    onClick={() => void handleSend()}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#D97757] px-3 py-1 font-semibold text-[#141413] disabled:opacity-40"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                    Run
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Right Pane: Diffs / File Preview + Collapsible Terminal */}
        <aside className="flex w-[440px] shrink-0 flex-col border-l border-[#31312E] bg-[#141413]">
          <div className="flex items-center justify-between border-b border-[#31312E] px-3 py-2 text-xs">
            <div className="flex items-center gap-1 rounded-lg bg-[#212120] p-0.5 ring-1 ring-[#31312E]">
              <button
                type="button"
                onClick={() => setRightTab('diffs')}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 ${
                  rightTab === 'diffs' ? 'bg-[#2A2A28] text-[#ECECE8]' : 'text-[#9E9E96]'
                }`}
              >
                <GitCompare className="h-3.5 w-3.5 text-[#D97757]" />
                <span>Diffs ({changes.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setRightTab('file')}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 ${
                  rightTab === 'file' ? 'bg-[#2A2A28] text-[#ECECE8]' : 'text-[#9E9E96]'
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                <span>File Preview</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setTerminalOpen((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] ring-1 ${
                terminalOpen
                  ? 'bg-[#D97757]/15 text-[#D97757] ring-[#D97757]/40'
                  : 'bg-[#212120] text-[#9E9E96] ring-[#31312E]'
              }`}
            >
              <Terminal className="h-3 w-3" />
              Terminal
            </button>
          </div>

          {/* Diffs or File Preview */}
          <div className="min-h-0 flex-1 overflow-y-auto p-3 text-xs">
            {rightTab === 'diffs' ? (
              changes.length === 0 ? (
                <div className="flex h-full items-center justify-center text-center text-[#9E9E96]">
                  No file edits yet in this session.
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={activeChange?.id ?? ''}
                      onChange={(e) => setSelectedChangeId(e.target.value)}
                      className="min-w-0 flex-1 rounded-lg bg-[#212120] px-2.5 py-1.5 font-mono text-[11px] text-[#ECECE8] ring-1 ring-[#31312E] outline-none"
                    >
                      {changes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.relativePath} (+{c.addedCount}/-{c.removedCount})
                          {c.undone ? ' [UNDONE]' : ''}
                        </option>
                      ))}
                    </select>

                    {activeChange && !activeChange.undone && (
                      <button
                        type="button"
                        onClick={() => void handleUndoChange(activeChange.id)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#212120] px-2.5 py-1.5 text-[11px] text-amber-300 ring-1 ring-[#31312E] hover:bg-amber-500/20"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Undo
                      </button>
                    )}
                  </div>

                  {activeChange && (
                    <div className="overflow-hidden rounded-xl border border-[#31312E] bg-[#191918]">
                      <div className="border-b border-[#31312E] px-3 py-1.5 text-[11px] text-[#9E9E96]">
                        Authored by:{' '}
                        <span className="text-[#ECECE8]">
                          {activeChange.authoredByModel ?? 'agent'}
                        </span>
                      </div>
                      <div className="max-h-96 overflow-auto font-mono text-[11px]">
                        {activeChange.diffLines.map((line, idx) => (
                          <div
                            key={idx}
                            className={`flex px-2 py-0.5 ${
                              line.type === 'add'
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : line.type === 'remove'
                                  ? 'bg-red-500/15 text-red-300'
                                  : 'text-[#9E9E96]'
                            }`}
                          >
                            <span className="w-8 shrink-0 select-none opacity-60">
                              {line.type === 'add' ? '+' : line.type === 'remove' ? '-' : ' '}
                              {line.newLineNumber ?? line.oldLineNumber ?? ''}
                            </span>
                            <span className="whitespace-pre-wrap break-all">{line.text}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )
            ) : selectedFile ? (
              <div className="space-y-2">
                <div className="font-mono text-[11px] text-[#D97757]">
                  {selectedFile.relativePath}
                  {selectedFile.truncated ? ' (truncated to 64KB)' : ''}
                </div>
                <pre className="overflow-auto rounded-xl bg-[#191918] p-3 font-mono text-[11px] leading-relaxed text-[#ECECE8] ring-1 ring-[#31312E]">
                  {selectedFile.content}
                </pre>
              </div>
            ) : (
              <div className="flex h-full items-center justify-center text-center text-[#9E9E96]">
                Click any file in the left tree to inspect it here.
              </div>
            )}
          </div>

          {/* Collapsible Command Terminal */}
          {terminalOpen && (
            <div className="flex h-52 shrink-0 flex-col border-t border-[#31312E] bg-[#191918] text-xs">
              <div className="flex items-center gap-2 border-b border-[#31312E] px-3 py-1.5">
                <Terminal className="h-3.5 w-3.5 text-[#D97757]" />
                <input
                  value={manualCmd}
                  onChange={(e) => setManualCmd(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleRunManualCommand()
                  }}
                  disabled={!workspacePath || runningCmd}
                  placeholder="Run command in workspace (e.g. npm test)..."
                  className="flex-1 bg-transparent font-mono text-[11px] text-[#ECECE8] outline-none"
                />
                <button
                  type="button"
                  disabled={!workspacePath || !manualCmd.trim() || runningCmd}
                  onClick={() => void handleRunManualCommand()}
                  className="inline-flex items-center gap-1 rounded bg-[#2A2A28] px-2 py-0.5 text-[10px] text-[#ECECE8] disabled:opacity-40"
                >
                  <Play className="h-2.5 w-2.5" />
                  Run
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-2.5 font-mono text-[11px] space-y-2">
                {commands.length === 0 ? (
                  <div className="text-[#9E9E96]">Command outputs appear here.</div>
                ) : (
                  commands.map((cmd) => (
                    <div
                      key={cmd.id}
                      className="rounded bg-[#141413] p-2 ring-1 ring-[#31312E]"
                    >
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-[#ECECE8]">$ {cmd.command}</span>
                        <span
                          className={
                            cmd.exitCode === 0 ? 'text-emerald-400' : 'text-red-300'
                          }
                        >
                          exit {cmd.exitCode ?? '?'} ({cmd.durationMs}ms)
                        </span>
                      </div>
                      {cmd.stdout && (
                        <pre className="mt-1 whitespace-pre-wrap text-[#9E9E96]">{cmd.stdout}</pre>
                      )}
                      {cmd.stderr && (
                        <pre className="mt-1 whitespace-pre-wrap text-red-300">{cmd.stderr}</pre>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
