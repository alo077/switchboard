import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent
} from 'react'
import { createPortal } from 'react-dom'
import {
  AlertTriangle,
  ArrowRightLeft,
  ArrowUp,
  Brain,
  Check,
  ChevronRight,
  Copy,
  FileCode2,
  FileText,
  Globe,
  KeyRound,
  PanelRightOpen,
  Paperclip,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Square,
  Wrench,
  X
} from 'lucide-react'
import { dataUrlToBytes, inferArtifactTypeFromFile, isDataUrl } from '@shared/officePreview'
import type {
  ArtifactType,
  ArtifactWithVersions,
  ChatAttachment,
  ChatStreamEvent,
  EphemeralHistoryItem,
  McpApprovalDecision,
  MessageRecord,
  QuotaModelSnapshot,
  RoutingProfile,
  ScoredCandidate,
  WebTabId
} from '@shared/types'
import { AnimatedGhostIcon } from '@renderer/components/common/AnimatedGhostIcon'
import { MarkdownMessage } from '@renderer/components/chat/MarkdownMessage'
import { useAppStore } from '@renderer/stores/appStore'

const ArtifactsPane = lazy(() =>
  import('@renderer/components/artifacts/ArtifactsPane').then((m) => ({ default: m.ArtifactsPane }))
)

const MAX_ATTACHMENTS = 6
const MAX_ATTACHMENT_BYTES = 15 * 1024 * 1024
const EMPTY_ATTACHMENTS: ChatAttachment[] = []
const TEXT_ATTACHMENT_EXT_RE =
  /\.(txt|md|markdown|json|csv|tsv|ts|tsx|js|jsx|mjs|cjs|py|java|c|cpp|h|hpp|cs|go|rs|rb|php|sh|bash|ps1|sql|yaml|yml|toml|ini|xml|html|css|scss|svg|log|env)$/i

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function isTextLikeFile(file: File): boolean {
  if (file.type.startsWith('text/')) return true
  if (
    file.type === 'application/json' ||
    file.type === 'application/xml' ||
    file.type === 'application/javascript' ||
    file.type === 'application/typescript'
  ) {
    return true
  }
  return TEXT_ATTACHMENT_EXT_RE.test(file.name)
}

async function readFileAsChatAttachment(file: File): Promise<ChatAttachment | null> {
  if (file.size > MAX_ATTACHMENT_BYTES) return null

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read file'))
    reader.readAsDataURL(file)
  })
  const commaIdx = dataUrl.indexOf(',')
  const dataBase64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl
  if (!dataBase64) return null

  let textContent: string | null = null
  if (isTextLikeFile(file) && file.size <= 48 * 1024) {
    try {
      textContent = await file.text()
    } catch {
      textContent = null
    }
  }

  const mimeType = file.type || (textContent !== null ? 'text/plain' : 'application/octet-stream')
  const kind: 'image' | 'file' = mimeType.startsWith('image/') ? 'image' : 'file'

  return {
    id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: file.name || (kind === 'image' ? 'pasted-image.png' : 'attachment'),
    mimeType,
    size: file.size,
    kind,
    dataBase64,
    textContent
  }
}

const ROUTING_OPTIONS: Array<{ id: RoutingProfile; label: string }> = [
  { id: 'smart_stretcher', label: 'Smart Quota Stretcher' },
  { id: 'max_intelligence', label: 'Max Intelligence (AA)' },
  { id: 'fastest', label: 'Fastest Response (AA TPS)' },
  { id: 'manual_pin', label: 'Manual Pin + Failover' }
]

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
  thinking: string
  bridgeStatus: string | null
  failovers: Array<{ fromDisplayName: string; reason: string }>
  toolEvents: Array<{
    toolUseId: string
    qualifiedName: string
    status: 'running' | 'done' | 'error'
    output?: string
  }>
}

interface StreamFailureState {
  message: string
  code: string
  handoffMarkdown?: string
  actionTabId?: WebTabId
}

const WEB_PLATFORM_LABELS: Record<WebTabId, string> = {
  'web-claude': 'Claude.ai',
  'web-chatgpt': 'ChatGPT',
  'web-gemini': 'Gemini'
}

function inferArtifactTypeFromLang(lang: string): ArtifactType {
  const lower = lang.toLowerCase()
  if (lower === 'html') return 'html'
  if (lower === 'svg') return 'svg'
  if (lower === 'mermaid') return 'mermaid'
  if (lower === 'md' || lower === 'markdown') return 'markdown'
  if (lower === 'csv' || lower === 'tsv') return 'csv'
  return 'code'
}

export function ChatView(): React.JSX.Element {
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
  } = useAppStore()

  const [messages, setMessages] = useState<MessageRecord[]>([])
  const [artifacts, setArtifacts] = useState<ArtifactWithVersions[]>([])
  const [tempMessages, setTempMessages] = useState<MessageRecord[]>([])
  const [tempArtifacts, setTempArtifacts] = useState<ArtifactWithVersions[]>([])
  const [selectedArtifactId, setSelectedArtifactId] = useState<string | null>(null)
  const [selectedArtifactVersion, setSelectedArtifactVersion] = useState<number | null>(null)
  const [availableModels, setAvailableModels] = useState<QuotaModelSnapshot[]>([])
  const [pinnedModelKey, setPinnedModelKey] = useState<string>('web-claude:claude-sonnet-5-5')

  const draftKey = temporaryChatActive
    ? (temporarySessionId ?? '__temp__')
    : (activeThreadId ?? '__new__')
  const draft = draftsByKey[draftKey] ?? ''
  const pendingAttachments = pendingAttachmentsByKey[draftKey] ?? EMPTY_ATTACHMENTS
  const setDraft = useCallback(
    (text: string) => setPromptDraft(draftKey, text),
    [draftKey, setPromptDraft]
  )
  const setPendingAttachments = useCallback(
    (updater: ChatAttachment[] | ((prev: ChatAttachment[]) => ChatAttachment[])) =>
      setPendingAttachmentsForKey(draftKey, updater),
    [draftKey, setPendingAttachmentsForKey]
  )

  const [streaming, setStreaming] = useState<StreamingState | null>(null)
  const [pendingApproval, setPendingApproval] = useState<PendingApproval | null>(null)
  const [streamError, setStreamError] = useState<StreamFailureState | null>(null)
  const [copiedHandoff, setCopiedHandoff] = useState(false)
  const [copiedPromptId, setCopiedPromptId] = useState<string | null>(null)
  const [reconnectingWeb, setReconnectingWeb] = useState(false)
  const [attachNotice, setAttachNotice] = useState<string | null>(null)
  const [isDragOver, setIsDragOver] = useState(false)
  const [zoomedAttachment, setZoomedAttachment] = useState<{ url: string; name: string } | null>(
    null
  )
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const temporaryActiveRef = useRef(temporaryChatActive)
  temporaryActiveRef.current = temporaryChatActive
  const temporarySessionRef = useRef(temporarySessionId)
  temporarySessionRef.current = temporarySessionId

  useEffect(() => {
    setTempMessages([])
    setTempArtifacts([])
    setStreamError(null)
    if (temporaryChatActive) {
      setSelectedArtifactId(null)
      setSelectedArtifactVersion(null)
    }
  }, [temporaryChatActive, temporarySessionId])

  useEffect(() => {
    setAttachNotice(null)
  }, [draftKey])

  const handleCopyPrompt = async (messageId: string, promptText: string): Promise<void> => {
    if (!promptText) return
    try {
      await navigator.clipboard.writeText(promptText)
      setCopiedPromptId(messageId)
      setTimeout(() => {
        setCopiedPromptId((prev) => (prev === messageId ? null : prev))
      }, 1800)
    } catch {
      // ignore clipboard errors
    }
  }

  const activeThread = threads.find((t) => t.id === activeThreadId) ?? null
  const readyProviders = providerStatuses.filter((p) => p.enabled && p.ready)

  const groupedModels = useMemo(() => {
    const groups = new Map<string, { label: string; models: QuotaModelSnapshot[] }>()
    for (const model of availableModels) {
      const existing = groups.get(model.providerId)
      if (existing) {
        existing.models.push(model)
      } else {
        groups.set(model.providerId, {
          label: model.providerName,
          models: [model]
        })
      }
    }
    return [...groups.entries()]
  }, [availableModels])

  const handleReconnectWebSessions = async (): Promise<void> => {
    setReconnectingWeb(true)
    try {
      await refreshWebSessions(true)
    } finally {
      setReconnectingWeb(false)
    }
  }

  const loadArtifacts = useCallback(async (threadId: string) => {
    const list = await window.switchboard.artifacts.listByThread(threadId)
    setArtifacts(list)
    return list
  }, [])

  useEffect(() => {
    if (settings.defaultRoutingProfile !== 'manual_pin') return
    void window.switchboard.quota.getSnapshot().then((snap) => {
      setAvailableModels(snap.models)
      if (snap.models.length > 0 && !snap.models.some((m) => m.modelKey === pinnedModelKey)) {
        setPinnedModelKey(snap.models[0].modelKey)
      }
    })
  }, [settings.defaultRoutingProfile, providerStatuses, pinnedModelKey])

  useEffect(() => {
    if (!activeThreadId) {
      setMessages([])
      setArtifacts([])
      setSelectedArtifactId(null)
      setSelectedArtifactVersion(null)
      return
    }
    let cancelled = false
    void Promise.all([
      window.switchboard.chat.listMessages(activeThreadId),
      window.switchboard.artifacts.listByThread(activeThreadId)
    ]).then(([msgs, arts]) => {
      if (!cancelled) {
        setMessages(msgs)
        setArtifacts(arts)
        setSelectedArtifactId(arts[0]?.id ?? null)
        setSelectedArtifactVersion(arts[0]?.currentVersion ?? null)
        setStreamError(null)
      }
    })
    return () => {
      cancelled = true
    }
  }, [activeThreadId])

  useEffect(() => {
    const unsubscribe = window.switchboard.chat.onStreamEvent((event: ChatStreamEvent) => {
      if (event.type === 'route_selected') {
        setStreaming((prev) => ({
          requestId: event.requestId,
          threadId: event.threadId,
          candidate: event.candidate,
          reasonSummary: event.reasonSummary,
          text: '',
          thinking: '',
          bridgeStatus: null,
          failovers: prev?.requestId === event.requestId ? prev.failovers : [],
          toolEvents: prev?.requestId === event.requestId ? prev.toolEvents : []
        }))
      } else if (event.type === 'bridge_status') {
        setStreaming((prev) =>
          prev && prev.requestId === event.requestId
            ? { ...prev, bridgeStatus: event.status }
            : prev
        )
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
            ? { ...prev, text: prev.text + event.text, bridgeStatus: null }
            : prev
        )
      } else if (event.type === 'thinking') {
        setStreaming((prev) =>
          prev && prev.requestId === event.requestId
            ? { ...prev, thinking: prev.thinking + event.text }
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
                    ? { ...t, status: event.isError ? 'error' : 'done', output: event.output }
                    : t
                )
              }
            : prev
        )
      } else if (event.type === 'failover') {
        setStreaming((prev) =>
          prev && prev.requestId === event.requestId
            ? {
                ...prev,
                text: '',
                thinking: '',
                bridgeStatus: null,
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
        const isTempTarget =
          temporaryActiveRef.current && event.threadId === temporarySessionRef.current
        if (isTempTarget) {
          setTempMessages((prev) =>
            prev.some((m) => m.id === event.message.id) ? prev : [...prev, event.message]
          )
        } else {
          setMessages((prev) =>
            prev.some((m) => m.id === event.message.id) ? prev : [...prev, event.message]
          )
          const refs = event.message.blocks.filter((b) => b.type === 'artifact_ref')
          void loadArtifacts(event.threadId).then(() => {
            const firstRef = refs[0]
            if (firstRef && firstRef.type === 'artifact_ref') {
              setSelectedArtifactId(firstRef.artifactId)
              setSelectedArtifactVersion(firstRef.version)
              setArtifactsOpen(true)
            }
          })
          void refreshThreads()
        }
        void refreshProviderStatuses()
      } else if (event.type === 'aborted') {
        setStreaming((prev) => (prev?.requestId === event.requestId ? null : prev))
        if (event.partialMessage) {
          const isTempTarget =
            temporaryActiveRef.current && event.threadId === temporarySessionRef.current
          if (isTempTarget) {
            setTempMessages((prev) =>
              prev.some((m) => m.id === event.partialMessage!.id)
                ? prev
                : [...prev, event.partialMessage!]
            )
          } else {
            setMessages((prev) =>
              prev.some((m) => m.id === event.partialMessage!.id)
                ? prev
                : [...prev, event.partialMessage!]
            )
          }
        }
      } else if (event.type === 'error') {
        setStreaming((prev) => (prev?.requestId === event.requestId ? null : prev))
        setStreamError({
          message: event.message,
          code: event.code,
          handoffMarkdown: event.handoffMarkdown,
          actionTabId: event.actionTabId
        })
        void refreshProviderStatuses()
      }
    })

    return unsubscribe
  }, [loadArtifacts, refreshThreads, refreshProviderStatuses, setArtifactsOpen])

  const activeMessages = temporaryChatActive ? tempMessages : messages
  const activeArtifacts = temporaryChatActive ? tempArtifacts : artifacts

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [activeMessages, streaming?.text])

  const processSelectedFiles = async (fileList: FileList | File[]): Promise<void> => {
    const incoming = Array.from(fileList)
    if (incoming.length === 0) return

    const remainingSlots = MAX_ATTACHMENTS - pendingAttachments.length
    if (remainingSlots <= 0) {
      setAttachNotice(`Maximum ${MAX_ATTACHMENTS} attachments per message.`)
      return
    }

    const added: ChatAttachment[] = []
    let skippedLarge = false

    for (const file of incoming.slice(0, remainingSlots)) {
      if (file.size > MAX_ATTACHMENT_BYTES) {
        skippedLarge = true
        continue
      }
      const parsed = await readFileAsChatAttachment(file)
      if (parsed) {
        added.push(parsed)
      }
    }

    if (added.length > 0) {
      setPendingAttachments((prev) => [...prev, ...added].slice(0, MAX_ATTACHMENTS))
    }

    if (skippedLarge) {
      setAttachNotice('Files larger than 15 MB were skipped.')
    } else if (incoming.length > remainingSlots) {
      setAttachNotice(`Only up to ${MAX_ATTACHMENTS} attachments can be added per message.`)
    } else {
      setAttachNotice(null)
    }
  }

  const handlePaste = (e: ClipboardEvent<HTMLTextAreaElement>): void => {
    const files = e.clipboardData?.files
    if (files && files.length > 0) {
      e.preventDefault()
      void processSelectedFiles(files)
    }
  }

  const handleDragOver = (e: DragEvent<HTMLDivElement>): void => {
    e.preventDefault()
    if (!isDragOver) setIsDragOver(true)
  }

  const handleDragLeave = (e: DragEvent<HTMLDivElement>): void => {
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return
    setIsDragOver(false)
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>): void => {
    e.preventDefault()
    setIsDragOver(false)
    if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
      void processSelectedFiles(e.dataTransfer.files)
    }
  }

  const handleSend = async (): Promise<void> => {
    const text = draft.trim()
    if ((!text && pendingAttachments.length === 0) || streaming) return

    setStreamError(null)
    setAttachNotice(null)
    const attachmentsToSend = pendingAttachments
    const sendDraftKey = draftKey

    if (temporaryChatActive) {
      const targetTempId = temporarySessionId ?? `temp-${Date.now()}`
      const ephemeralHistory: EphemeralHistoryItem[] = tempMessages
        .filter(
          (m): m is MessageRecord & { role: 'user' | 'assistant' } =>
            m.role === 'user' || m.role === 'assistant'
        )
        .map((m) => ({
          role: m.role,
          text: m.blocks
            .filter((b): b is { type: 'text'; text: string } => b.type === 'text')
            .map((b) => b.text)
            .join('\n\n')
            .trim(),
          providerId: m.providerId,
          modelId: m.modelId
        }))
        .filter((item) => item.text.length > 0)

      clearComposerKey(sendDraftKey)
      const ack = await window.switchboard.chat.sendMessage({
        threadId: targetTempId,
        prompt: text,
        profile: settings.defaultRoutingProfile,
        pinnedModelKey:
          settings.defaultRoutingProfile === 'manual_pin' ? pinnedModelKey : null,
        temporary: true,
        ephemeralHistory,
        attachments: attachmentsToSend
      })

      setTempMessages((prev) => [...prev, ack.userMessage])
      setStreaming({
        requestId: ack.requestId,
        threadId: targetTempId,
        candidate: null,
        reasonSummary: 'Temporary chat • routing via Artificial Analysis...',
        text: '',
        thinking: '',
        bridgeStatus: null,
        failovers: [],
        toolEvents: []
      })
      return
    }

    let targetThreadId = activeThreadId
    if (!targetThreadId) {
      const created = await createThread({ mode: 'chat' })
      if (!created) return
      targetThreadId = created.id
    }

    clearComposerKey(sendDraftKey)
    const ack = await window.switchboard.chat.sendMessage({
      threadId: targetThreadId,
      prompt: text,
      profile: settings.defaultRoutingProfile,
      pinnedModelKey:
        settings.defaultRoutingProfile === 'manual_pin' ? pinnedModelKey : null,
      attachments: attachmentsToSend
    })

    setMessages((prev) => [...prev, ack.userMessage])
    setStreaming({
      requestId: ack.requestId,
      threadId: targetThreadId,
      candidate: null,
      reasonSummary: 'Classifying prompt & scoring Artificial Analysis models...',
      text: '',
      thinking: '',
      bridgeStatus: null,
      failovers: [],
      toolEvents: []
    })
    void refreshThreads()
  }

  const handleAbort = async (): Promise<void> => {
    if (!streaming) return
    await window.switchboard.chat.abort(streaming.requestId)
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void handleSend()
    }
  }

  const handleOpenFileAsArtifact = async (input: {
    title: string
    artifactType: ArtifactType
    language: string | null
    content: string
  }): Promise<void> => {
    if (temporaryChatActive) {
      const now = Date.now()
      const tempId = `temp-art-${now}`
      const tempArt: ArtifactWithVersions = {
        id: tempId,
        threadId: temporarySessionId ?? 'temp',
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
            authoredByModel: 'user',
            createdAt: now
          }
        ]
      }
      setTempArtifacts((prev) => [tempArt, ...prev])
      setSelectedArtifactId(tempId)
      setSelectedArtifactVersion(1)
      setArtifactsOpen(true)
      return
    }

    let tid = activeThreadId
    if (!tid) {
      const created = await createThread({ mode: 'chat' })
      if (!created) return
      tid = created.id
    }
    const saved = await window.switchboard.artifacts.upsert({
      threadId: tid,
      title: input.title,
      artifactType: input.artifactType,
      language: input.language,
      content: input.content,
      authoredByModel: 'user'
    })
    await loadArtifacts(tid)
    setSelectedArtifactId(saved.id)
    setSelectedArtifactVersion(saved.currentVersion)
    setArtifactsOpen(true)
  }

  const handleOpenCodeAsArtifact = async (code: string, language: string): Promise<void> => {
    await handleOpenFileAsArtifact({
      title: `${language.toUpperCase()} Artifact`,
      artifactType: inferArtifactTypeFromLang(language),
      language,
      content: code
    })
  }

  const handleOpenImageAsArtifact = async (src: string, alt?: string): Promise<void> => {
    const inferred = inferArtifactTypeFromFile(alt || 'image.png', 'image/png')
    await handleOpenFileAsArtifact({
      title: alt?.trim() || 'Generated Image.png',
      artifactType: inferred.artifactType === 'svg' ? 'svg' : 'image',
      language: inferred.language ?? 'png',
      content: src
    })
  }

  const handleOpenAttachmentAsArtifact = async (att: {
    name: string
    mimeType: string
    dataUrl: string
  }): Promise<void> => {
    const inferred = inferArtifactTypeFromFile(att.name, att.mimeType)
    const isTextType =
      inferred.artifactType === 'code' ||
      inferred.artifactType === 'html' ||
      inferred.artifactType === 'svg' ||
      inferred.artifactType === 'mermaid' ||
      inferred.artifactType === 'markdown' ||
      inferred.artifactType === 'csv'
    let content = att.dataUrl
    if (isTextType && isDataUrl(att.dataUrl)) {
      const bytes = dataUrlToBytes(att.dataUrl)
      if (bytes) {
        content = new TextDecoder('utf-8', { fatal: false }).decode(bytes)
      }
    }
    await handleOpenFileAsArtifact({
      title: att.name,
      artifactType: inferred.artifactType,
      language: inferred.language,
      content
    })
  }

  const handleCopyAndOpenWebTab = async (tabId: WebTabId): Promise<void> => {
    if (activeThreadId) {
      await window.switchboard.webTabs.copyHandoff(activeThreadId, tabId, draft)
      setCopiedHandoff(true)
      setTimeout(() => setCopiedHandoff(false), 2000)
    }
    await setActiveMode('web_tabs')
  }

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden">
      {/* Main Conversation Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Message List */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-6">
          <div className="mx-auto max-w-3xl space-y-5">
            {temporaryChatActive && (
              <div className="sb-msg-enter flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-accent/40 bg-accent/10 px-4 py-2.5 text-xs">
                <div className="flex items-center gap-2 text-primary">
                  <AnimatedGhostIcon className="h-4 w-4 shrink-0 text-accent" />
                  <span>
                    <strong>Temporary Chat</strong> — Uses provider incognito/temporary chat and is
                    not saved to Switchboard history or memory.
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-icon-anim="pop"
                    onClick={startTemporaryChat}
                    className="sb-magnetic rounded-md bg-surface px-2.5 py-1 text-[11px] font-medium text-primary ring-1 ring-subtle hover:bg-elevated"
                  >
                    New Temp Chat
                  </button>
                  <button
                    type="button"
                    onClick={exitTemporaryChat}
                    className="sb-magnetic rounded-md px-2 py-1 text-[11px] text-muted hover:text-primary"
                  >
                    Exit
                  </button>
                </div>
              </div>
            )}

            {readyProviders.length === 0 && activeMessages.length === 0 && (
              <div className="sb-surface sb-msg-enter rounded-2xl border border-accent/30 bg-surface p-5">
                <div className="flex items-start gap-3">
                  <Globe className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                  <div className="space-y-2">
                    <div className="text-sm font-semibold text-primary">
                      Sign in to Claude.ai, ChatGPT, or Gemini in Web Tabs (No API Key Needed)
                    </div>
                    <p className="text-xs leading-relaxed text-muted">
                      Log in once inside <strong>Web Tabs</strong> using your free or paid account
                      and return here — Switchboard will type prompts into the web chat box, switch
                      models/platforms using Artificial Analysis benchmarks, carry shared memory
                      across limits, and stream answers straight into this window. Optionally connect
                      subscription CLIs or free API keys too.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        data-icon-anim="pop"
                        onClick={() => void openWebTab('web-claude')}
                        className="sb-magnetic inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-on-accent hover:bg-accent-hover"
                      >
                        <Globe className="sb-icon h-3.5 w-3.5" />
                        Open Web Tabs &amp; Sign In
                      </button>
                      <button
                        type="button"
                        data-icon-anim="spin"
                        disabled={reconnectingWeb}
                        onClick={() => void handleReconnectWebSessions()}
                        className="sb-surface sb-magnetic inline-flex items-center gap-1.5 rounded-lg bg-elevated px-3 py-1.5 text-xs font-medium text-primary ring-1 ring-subtle disabled:opacity-50"
                      >
                        <RefreshCw className={`sb-icon h-3.5 w-3.5 ${reconnectingWeb ? 'animate-spin' : ''}`} />
                        Check Saved Sessions
                      </button>
                      <button
                        type="button"
                        data-icon-anim="pop"
                        onClick={() => setSettingsModalOpen(true)}
                        className="sb-surface sb-magnetic inline-flex items-center gap-1.5 rounded-lg bg-app px-3 py-1.5 text-xs text-muted ring-1 ring-subtle hover:text-primary"
                      >
                        <KeyRound className="sb-icon h-3.5 w-3.5" />
                        API Keys &amp; CLIs
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeMessages.length === 0 && !streaming && (
              <div className="sb-msg-enter py-12 text-center">
                {temporaryChatActive ? (
                  <>
                    <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-accent/15 text-accent ring-1 ring-accent/30">
                      <AnimatedGhostIcon className="h-5 w-5" />
                    </div>
                    <h1 className="text-xl font-semibold text-primary">
                      Temporary / Incognito Chat
                    </h1>
                    <p className="mt-1.5 text-xs text-muted">
                      Routes in ephemeral mode using each web provider&apos;s temporary/incognito
                      chat with zero history or memory persistence.
                    </p>
                  </>
                ) : (
                  <>
                    <h1 className="text-xl font-semibold text-primary">
                      {activeThread ? activeThread.title : 'Start a Multi-Provider Conversation'}
                    </h1>
                    <p className="mt-1.5 text-xs text-muted">
                      Every turn is scored with Artificial Analysis benchmarks, persisted in shared
                      SQLite memory, and rendered with live versioned Artifacts.
                    </p>
                  </>
                )}
              </div>
            )}

            {activeMessages.map((msg) => {
              const isUser = msg.role === 'user'
              const switchBlocks = msg.blocks.filter((b) => b.type === 'switch_notice')
              const thinkingBlocks = msg.blocks.filter((b) => b.type === 'thinking')
              const toolUseBlocks = msg.blocks.filter((b) => b.type === 'tool_use')
              const toolResultBlocks = msg.blocks.filter((b) => b.type === 'tool_result')
              const textBlocks = msg.blocks.filter((b) => b.type === 'text')
              const artifactBlocks = msg.blocks.filter((b) => b.type === 'artifact_ref')
              const attachmentBlocks = msg.blocks.filter((b) => b.type === 'attachment')

              return (
                <div key={msg.id} className="sb-msg-enter space-y-2">
                  {switchBlocks.map((sw, idx) =>
                    sw.type === 'switch_notice' ? (
                      <div
                        key={idx}
                        className="flex items-center justify-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-800 dark:text-amber-200"
                      >
                        <ArrowRightLeft className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          Auto-switched <strong>{sw.fromModel}</strong> →{' '}
                          <strong>{sw.toModel}</strong> ({sw.reason}) — context preserved
                        </span>
                      </div>
                    ) : null
                  )}

                  <div className={`flex ${isUser ? 'flex-col items-end gap-1' : 'justify-start'}`}>
                    <div
                      className={`sb-surface max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        isUser
                          ? 'bg-elevated text-primary ring-1 ring-strong'
                          : 'bg-surface text-primary ring-1 ring-subtle'
                      }`}
                    >
                      {!isUser && msg.modelId && (
                        <div className="mb-2 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                          <span className="rounded bg-app px-2 py-0.5 font-medium text-accent">
                            {msg.modelId}
                          </span>
                          {msg.routingReason && (
                            <span className="truncate">{msg.routingReason}</span>
                          )}
                        </div>
                      )}

                      {thinkingBlocks.map((tb, idx) =>
                        tb.type === 'thinking' ? (
                          <details
                            key={idx}
                            className="mb-2 rounded-lg bg-app px-3 py-2 text-xs text-muted"
                          >
                            <summary className="cursor-pointer font-medium">
                              Model reasoning
                            </summary>
                            <pre className="mt-1.5 whitespace-pre-wrap font-sans">
                              {tb.text}
                            </pre>
                          </details>
                        ) : null
                      )}

                      {toolUseBlocks.length > 0 && (
                        <div className="mb-2 space-y-1.5">
                          {toolUseBlocks.map((tu, idx) => {
                            if (tu.type !== 'tool_use') return null
                            const matchingResult = toolResultBlocks.find(
                              (tr) => tr.type === 'tool_result' && tr.toolUseId === tu.id
                            )
                            return (
                              <details
                                key={idx}
                                className="rounded-lg bg-app px-3 py-2 text-xs ring-1 ring-subtle"
                              >
                                <summary className="flex cursor-pointer items-center gap-2 font-mono text-primary">
                                  <Wrench className="h-3.5 w-3.5 text-accent" />
                                  <span>{tu.name}</span>
                                  {matchingResult && matchingResult.type === 'tool_result' && (
                                    <span
                                      className={`ml-auto text-[10px] ${
                                        matchingResult.isError
                                          ? 'text-red-600 dark:text-red-300'
                                          : 'text-emerald-700 dark:text-emerald-400'
                                      }`}
                                    >
                                      {matchingResult.isError ? 'Error' : 'OK'}
                                    </span>
                                  )}
                                </summary>
                                <pre className="mt-2 overflow-x-auto whitespace-pre-wrap font-mono text-[11px] text-muted">
                                  Args: {JSON.stringify(tu.input)}
                                  {matchingResult && matchingResult.type === 'tool_result'
                                    ? `\nOutput:\n${matchingResult.output}`
                                    : ''}
                                </pre>
                              </details>
                            )
                          })}
                        </div>
                      )}

                      {attachmentBlocks.length > 0 && (
                        <div className="mb-2 flex flex-wrap gap-2">
                          {attachmentBlocks.map((att, idx) =>
                            att.type === 'attachment' ? (
                              att.kind === 'image' && att.previewDataUrl ? (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() =>
                                    setZoomedAttachment({ url: att.previewDataUrl!, name: att.name })
                                  }
                                  className="overflow-hidden rounded-xl border border-subtle bg-sidebar transition hover:border-accent"
                                  title={att.name}
                                >
                                  <img
                                    src={att.previewDataUrl}
                                    alt={att.name}
                                    className="max-h-40 max-w-[220px] object-cover"
                                  />
                                </button>
                              ) : att.previewDataUrl ? (
                                <button
                                  key={idx}
                                  type="button"
                                  data-icon-anim="pop"
                                  onClick={() =>
                                    void handleOpenAttachmentAsArtifact({
                                      name: att.name,
                                      mimeType: att.mimeType,
                                      dataUrl: att.previewDataUrl!
                                    })
                                  }
                                  title="Open in Artifacts"
                                  className="sb-magnetic inline-flex items-center gap-2 rounded-lg border border-subtle bg-app px-2.5 py-1.5 text-xs text-primary transition hover:border-accent"
                                >
                                  <FileText className="h-3.5 w-3.5 shrink-0 text-accent" />
                                  <span className="max-w-[180px] truncate font-medium">
                                    {att.name}
                                  </span>
                                  <span className="text-[10px] text-muted">
                                    {formatFileSize(att.size)}
                                  </span>
                                  <PanelRightOpen className="sb-icon h-3 w-3 text-accent" />
                                </button>
                              ) : (
                                <div
                                  key={idx}
                                  className="inline-flex items-center gap-2 rounded-lg border border-subtle bg-app px-2.5 py-1.5 text-xs text-primary"
                                >
                                  <FileText className="h-3.5 w-3.5 shrink-0 text-accent" />
                                  <span className="max-w-[180px] truncate font-medium">
                                    {att.name}
                                  </span>
                                  <span className="text-[10px] text-muted">
                                    {formatFileSize(att.size)}
                                  </span>
                                </div>
                              )
                            ) : null
                          )}
                        </div>
                      )}

                      {textBlocks.map((tb, idx) =>
                        tb.type === 'text' ? (
                          <MarkdownMessage
                            key={idx}
                            content={tb.text}
                            providerId={msg.providerId}
                            onOpenAsArtifact={handleOpenCodeAsArtifact}
                            onOpenImageAsArtifact={handleOpenImageAsArtifact}
                          />
                        ) : null
                      )}

                      {artifactBlocks.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {artifactBlocks.map((ref, idx) =>
                            ref.type === 'artifact_ref' ? (
                              <button
                                key={idx}
                                type="button"
                                data-icon-anim="pop"
                                onClick={() => {
                                  setSelectedArtifactId(ref.artifactId)
                                  setSelectedArtifactVersion(ref.version)
                                  setArtifactsOpen(true)
                                }}
                                className="sb-surface sb-magnetic inline-flex items-center gap-2.5 rounded-xl border border-subtle bg-app px-3.5 py-2.5 text-left text-xs text-primary hover:border-accent"
                              >
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
                                  <FileCode2 className="sb-icon h-4 w-4" />
                                </span>
                                <span className="flex flex-col">
                                  <span className="font-medium text-primary">{ref.title}</span>
                                  <span className="text-[10px] text-muted">
                                    Click to open artifact • v{ref.version}
                                  </span>
                                </span>
                                <ChevronRight className="ml-1 h-3.5 w-3.5 text-muted" />
                              </button>
                            ) : null
                          )}
                        </div>
                      )}
                    </div>
                    {isUser && textBlocks.length > 0 && (
                      <button
                        type="button"
                        data-icon-anim="pop"
                        onClick={() =>
                          void handleCopyPrompt(
                            msg.id,
                            textBlocks
                              .filter((tb) => tb.type === 'text')
                              .map((tb) => tb.text)
                              .join('\n\n')
                              .trim()
                          )
                        }
                        aria-label="Copy sent prompt"
                        title="Copy prompt"
                        className="sb-magnetic inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] text-muted hover:bg-elevated hover:text-primary"
                      >
                        {copiedPromptId === msg.id ? (
                          <>
                            <Check className="sb-icon h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                            <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="sb-icon h-3 w-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              )
            })}

            {/* Live Streaming Bubble */}
            {streaming && (
              <div className="sb-msg-enter space-y-2">
                {streaming.failovers.map((fo, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-800 dark:text-amber-200"
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      Failover from <strong>{fo.fromDisplayName}</strong> ({fo.reason})
                    </span>
                  </div>
                ))}

                <div className="flex justify-start">
                  <div className="sb-surface max-w-[88%] rounded-2xl bg-surface px-4 py-3 text-sm text-primary ring-1 ring-accent/40">
                    <div className="mb-2 flex items-center gap-2 text-[11px] text-muted">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
                      <span className="font-medium text-accent">
                        {streaming.candidate?.displayName ?? 'Routing...'}
                      </span>
                      <span className="truncate">{streaming.reasonSummary}</span>
                      {streaming.candidate?.providerKind === 'web_tab' && (
                        <button
                          type="button"
                          data-icon-anim="pop"
                          onClick={() =>
                            void openWebTab(streaming.candidate!.providerId as WebTabId)
                          }
                          className="sb-magnetic ml-auto shrink-0 rounded bg-app px-2 py-0.5 text-[10px] text-primary ring-1 ring-subtle hover:ring-accent"
                        >
                          Open Live Tab
                        </button>
                      )}
                    </div>
                    {streaming.thinking && (
                      <pre className="mb-2 whitespace-pre-wrap rounded-lg bg-app p-2 text-xs text-muted">
                        {streaming.thinking}
                      </pre>
                    )}
                    {streaming.toolEvents.length > 0 && (
                      <div className="mb-2 space-y-1">
                        {streaming.toolEvents.map((te) => (
                          <div
                            key={te.toolUseId}
                            className="flex items-center justify-between rounded-lg bg-app px-2.5 py-1.5 font-mono text-[11px] ring-1 ring-subtle"
                          >
                            <span className="flex items-center gap-1.5 text-primary">
                              <Wrench className="h-3 w-3 text-accent" />
                              {te.qualifiedName}
                            </span>
                            <span
                              className={
                                te.status === 'running'
                                  ? 'text-amber-600 dark:text-amber-300'
                                  : te.status === 'error'
                                    ? 'text-red-600 dark:text-red-300'
                                    : 'text-emerald-600 dark:text-emerald-400'
                              }
                            >
                              {te.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                    {pendingApproval && (
                      <div className="mb-3 rounded-xl border border-[#D97757]/50 bg-[#191918] p-3 text-xs space-y-2">
                        <div className="flex items-center gap-2 font-semibold text-primary">
                          <ShieldAlert className="h-4 w-4 text-accent" />
                          <span>
                            Approve MCP Tool: <code>{pendingApproval.qualifiedName}</code>
                          </span>
                        </div>
                        <pre className="max-h-24 overflow-auto rounded bg-sidebar p-2 font-mono text-[11px] text-muted">
                          {JSON.stringify(pendingApproval.args, null, 2)}
                        </pre>
                        <div className="flex flex-wrap gap-2">
                          {(
                            [
                              ['allow_once', 'Allow Once'],
                              ['allow_always', `Always Allow (${pendingApproval.serverName})`],
                              ['deny', 'Deny']
                            ] as Array<[McpApprovalDecision, string]>
                          ).map(([decisionVal, label]) => (
                            <button
                              key={decisionVal}
                              type="button"
                              data-icon-anim="pop"
                              onClick={() => {
                                void window.switchboard.mcp.resolveApproval(
                                  pendingApproval.approvalId,
                                  decisionVal
                                )
                                setPendingApproval(null)
                              }}
                              className={`sb-magnetic rounded-lg px-2.5 py-1 font-medium ${
                                decisionVal === 'deny'
                                  ? 'bg-red-500/20 text-red-700 dark:text-red-200'
                                  : 'bg-accent text-on-accent'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    <MarkdownMessage
                      content={streaming.text || streaming.bridgeStatus || 'Waiting for first token...'}
                      providerId={streaming.candidate?.providerId}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Exhausted / Error + Web Tab Handoff Banner */}
            {streamError && (
              <div className="sb-msg-enter space-y-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-900 dark:text-amber-100">
                <div className="flex items-center gap-2 font-semibold">
                  <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-300" />
                  <span>{streamError.message}</span>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {streamError.actionTabId ? (
                    <button
                      type="button"
                      data-icon-anim="pop"
                      onClick={() => void openWebTab(streamError.actionTabId!)}
                      className="sb-magnetic inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 font-semibold text-on-accent"
                    >
                      <Globe className="sb-icon h-3.5 w-3.5" />
                      Open {WEB_PLATFORM_LABELS[streamError.actionTabId]} Web Tab
                    </button>
                  ) : (
                    (['web-claude', 'web-chatgpt', 'web-gemini'] as WebTabId[]).map((tabId) => (
                      <button
                        key={tabId}
                        type="button"
                        data-icon-anim="pop"
                        onClick={() => void openWebTab(tabId)}
                        className="sb-magnetic inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 font-semibold text-on-accent"
                      >
                        <Globe className="sb-icon h-3.5 w-3.5" />
                        Open {WEB_PLATFORM_LABELS[tabId]}
                      </button>
                    ))
                  )}
                  <button
                    type="button"
                    data-icon-anim="pop"
                    onClick={() => void handleCopyAndOpenWebTab(streamError.actionTabId ?? 'web-claude')}
                    className="sb-surface sb-magnetic inline-flex items-center gap-1.5 rounded-lg bg-surface px-3 py-1.5 text-primary ring-1 ring-subtle"
                  >
                    <Copy className="sb-icon h-3.5 w-3.5" />
                    {copiedHandoff ? 'Copied!' : 'Copy Handoff Packet'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettingsModalOpen(true)}
                    className="sb-surface sb-magnetic rounded-lg bg-surface px-3 py-1.5 text-primary ring-1 ring-subtle"
                  >
                    Configure Keys / CLIs
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Composer */}
        <div className="border-t border-subtle bg-app px-6 py-4 transition-colors duration-200">
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`sb-surface mx-auto max-w-3xl rounded-2xl bg-surface p-3 transition-[box-shadow,border-color,background-color] duration-200 ${
              isDragOver
                ? 'ring-2 ring-dashed ring-accent shadow-[0_0_0_2px_rgba(217,119,87,0.2)]'
                : 'ring-1 ring-subtle focus-within:ring-accent/60 focus-within:shadow-[0_0_0_1px_rgba(217,119,87,0.22)]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,.pdf,.doc,.docx,.docm,.dotx,.rtf,.odt,.xls,.xlsx,.xlsm,.xltx,.ods,.ppt,.pptx,.pptm,.potx,.ppsx,.odp,.txt,.md,.markdown,.json,.csv,.tsv,.ts,.tsx,.js,.jsx,.py,.java,.c,.cpp,.cs,.go,.rs,.html,.css,.sql,.yaml,.yml,.xml"
              className="hidden"
              onChange={(e) => {
                if (e.target.files) {
                  void processSelectedFiles(e.target.files)
                }
                e.currentTarget.value = ''
              }}
            />

            {pendingAttachments.length > 0 && (
              <div className="mb-2.5 flex flex-wrap gap-2">
                {pendingAttachments.map((att) => (
                  <div
                    key={att.id}
                    className="group/att relative inline-flex items-center gap-2 rounded-xl border border-subtle bg-app p-1.5 pr-2 text-xs text-primary"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        void handleOpenAttachmentAsArtifact({
                          name: att.name,
                          mimeType: att.mimeType,
                          dataUrl: att.textContent ?? `data:${att.mimeType};base64,${att.dataBase64}`
                        })
                      }
                      title="Preview in Artifacts"
                      className="inline-flex items-center gap-2 text-left hover:opacity-85"
                    >
                      {att.kind === 'image' ? (
                        <img
                          src={`data:${att.mimeType};base64,${att.dataBase64}`}
                          alt={att.name}
                          className="h-9 w-9 rounded-lg object-cover ring-1 ring-subtle"
                        />
                      ) : (
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/15 text-accent">
                          <FileText className="h-4 w-4" />
                        </div>
                      )}
                      <div className="min-w-0 max-w-[140px]">
                        <div className="truncate font-medium">{att.name}</div>
                        <div className="text-[10px] text-muted">{formatFileSize(att.size)}</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      data-icon-anim="pop"
                      onClick={() =>
                        setPendingAttachments((prev) => prev.filter((item) => item.id !== att.id))
                      }
                      aria-label={`Remove ${att.name}`}
                      className="sb-magnetic rounded-full p-1 text-muted hover:bg-elevated hover:text-primary"
                    >
                      <X className="sb-icon h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {attachNotice && (
              <div className="mb-2 text-[11px] text-amber-700 dark:text-amber-300">
                {attachNotice}
              </div>
            )}

            <textarea
              rows={2}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              placeholder={
                isDragOver
                  ? 'Drop images or files here to attach...'
                  : 'Ask anything — attach or paste files/images, route via Artificial Analysis, and render Artifacts...'
              }
              className="w-full resize-none bg-transparent text-sm text-primary placeholder-muted/70 outline-none"
            />
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-icon-anim="pop"
                  onClick={() => fileInputRef.current?.click()}
                  className="sb-surface sb-magnetic inline-flex items-center gap-1.5 rounded-lg bg-app px-2.5 py-1.5 text-xs font-medium text-muted ring-1 ring-subtle hover:bg-elevated hover:text-primary"
                  title="Attach images or files"
                >
                  <Paperclip className="sb-icon h-3.5 w-3.5 text-accent" />
                  <span>Attach</span>
                </button>

                <div
                  data-icon-anim="pop"
                  className="sb-surface inline-flex items-center gap-1.5 rounded-lg bg-app px-2.5 py-1.5 ring-1 ring-subtle transition focus-within:ring-accent"
                >
                  <Sparkles className="sb-icon h-3.5 w-3.5 shrink-0 text-accent" />
                  <select
                    aria-label="Routing Policy"
                    value={settings.defaultRoutingProfile}
                    onChange={(e) =>
                      void setDefaultRoutingProfile(e.target.value as RoutingProfile)
                    }
                    className="cursor-pointer bg-transparent text-xs font-medium text-primary outline-none"
                  >
                    {ROUTING_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id} className="bg-surface text-primary">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {settings.defaultRoutingProfile === 'manual_pin' && (
                  <select
                    aria-label="Pinned Model"
                    value={pinnedModelKey}
                    onChange={(e) => setPinnedModelKey(e.target.value)}
                    className="max-w-[220px] rounded-lg bg-app px-2.5 py-1.5 text-xs text-primary ring-1 ring-subtle outline-none transition focus:ring-accent"
                  >
                    {groupedModels.map(([providerId, group]) => (
                      <optgroup key={providerId} label={group.label}>
                        {group.models.map((m) => (
                          <option key={m.modelKey} value={m.modelKey}>
                            {m.displayName}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                )}

                {temporaryChatActive ? (
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-accent/10 px-2.5 py-1.5 text-xs font-medium text-accent ring-1 ring-accent/30">
                    <AnimatedGhostIcon className="h-3.5 w-3.5" />
                    <span>Incognito • Memory Off</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    data-icon-anim="pop"
                    onClick={() => setMemoryModalOpen(true)}
                    className="sb-surface sb-magnetic inline-flex items-center gap-1.5 rounded-lg bg-app px-2.5 py-1.5 text-xs font-medium text-muted ring-1 ring-subtle hover:bg-elevated hover:text-primary"
                    title="Open Shared Memory Pool"
                  >
                    <Brain className="sb-icon h-3.5 w-3.5 text-accent" />
                    <span>Memory Pool</span>
                  </button>
                )}

                {activeArtifacts.length > 0 && (
                  <span className="text-[11px] text-muted">
                    {activeArtifacts.length} artifact{activeArtifacts.length === 1 ? '' : 's'}
                  </span>
                )}
              </div>

              {streaming ? (
                <button
                  type="button"
                  data-icon-anim="pop"
                  onClick={() => void handleAbort()}
                  className="sb-magnetic flex shrink-0 items-center gap-1.5 rounded-lg bg-red-500/20 px-3 py-1.5 text-xs font-medium text-red-700 ring-1 ring-red-500/40 hover:bg-red-500/30 dark:text-red-200"
                >
                  <Square className="sb-icon h-3 w-3 fill-current" />
                  <span>Stop</span>
                </button>
              ) : (
                <button
                  type="button"
                  data-icon-anim="launch"
                  disabled={!draft.trim() && pendingAttachments.length === 0}
                  onClick={() => void handleSend()}
                  className="sb-magnetic flex shrink-0 items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-on-accent hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-elevated disabled:text-muted disabled:opacity-60"
                >
                  <ArrowUp className="sb-icon h-3.5 w-3.5" />
                  <span>Send</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {zoomedAttachment &&
        createPortal(
          <div
            className="sb-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6 backdrop-blur-sm"
            onClick={() => setZoomedAttachment(null)}
          >
            <div
              className="sb-modal-panel relative flex max-h-[90vh] max-w-[90vw] flex-col items-end gap-2"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-icon-anim="pop"
                  onClick={() => {
                    void handleOpenImageAsArtifact(zoomedAttachment.url, zoomedAttachment.name)
                    setZoomedAttachment(null)
                  }}
                  className="sb-magnetic inline-flex items-center gap-1 rounded-lg bg-surface px-2.5 py-1 text-xs text-primary ring-1 ring-subtle hover:ring-accent"
                >
                  <PanelRightOpen className="sb-icon h-3.5 w-3.5 text-accent" />
                  <span>Open in Artifacts</span>
                </button>
                <button
                  type="button"
                  data-icon-anim="pop"
                  onClick={() => setZoomedAttachment(null)}
                  aria-label="Close attachment preview"
                  className="sb-magnetic rounded-lg bg-surface p-1.5 text-primary ring-1 ring-subtle hover:ring-accent"
                >
                  <X className="sb-icon h-4 w-4" />
                </button>
              </div>
              <img
                src={zoomedAttachment.url}
                alt={zoomedAttachment.name || 'Attached image preview'}
                className="max-h-[82vh] max-w-[88vw] rounded-xl border border-subtle bg-sidebar object-contain"
              />
            </div>
          </div>,
          document.body
        )}

      {/* Sandboxed Artifacts Split Pane */}
      {artifactsOpen && (
        <Suspense fallback={null}>
          <ArtifactsPane
          artifacts={activeArtifacts}
          selectedArtifactId={selectedArtifactId}
          selectedVersion={selectedArtifactVersion}
          onSelectArtifact={(id) => {
            const found = activeArtifacts.find((a) => a.id === id)
            setSelectedArtifactId(id)
            setSelectedArtifactVersion(found?.currentVersion ?? null)
          }}
          onSelectVersion={(v) => setSelectedArtifactVersion(v)}
          onCreateArtifact={handleOpenFileAsArtifact}
          onSaveNewVersion={async (input) => {
            if (temporaryChatActive) {
              const now = Date.now()
              let nextVer = 1
              setTempArtifacts((prev) =>
                prev.map((a) => {
                  if (a.id !== input.id) return a
                  nextVer = a.currentVersion + 1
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
                        authoredByModel: 'user',
                        createdAt: now
                      }
                    ]
                  }
                })
              )
              setSelectedArtifactVersion(nextVer)
              return
            }
            if (!activeThreadId) return
            const saved = await window.switchboard.artifacts.upsert({
              ...input,
              threadId: activeThreadId,
              authoredByModel: 'user'
            })
            await loadArtifacts(activeThreadId)
            setSelectedArtifactId(saved.id)
            setSelectedArtifactVersion(saved.currentVersion)
          }}
          onDeleteArtifact={async (id) => {
            if (temporaryChatActive) {
              const remaining = tempArtifacts.filter((a) => a.id !== id)
              setTempArtifacts(remaining)
              setSelectedArtifactId(remaining[0]?.id ?? null)
              setSelectedArtifactVersion(remaining[0]?.currentVersion ?? null)
              return
            }
            if (!activeThreadId) return
            await window.switchboard.artifacts.delete(id)
            const list = await loadArtifacts(activeThreadId)
            setSelectedArtifactId(list[0]?.id ?? null)
            setSelectedArtifactVersion(list[0]?.currentVersion ?? null)
          }}
          onClose={() => setArtifactsOpen(false)}
        />
        </Suspense>
      )}
    </div>
  )
}
