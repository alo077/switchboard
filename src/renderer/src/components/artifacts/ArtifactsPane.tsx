import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  FileArchive,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  PanelRightClose,
  Presentation,
  Save,
  Sun,
  ZoomIn,
  ZoomOut
} from 'lucide-react'
import {
  buildMediaProxyUrl,
  isAllowedRemoteImageUrl,
  shouldProxyImageByDefault
} from '@shared/mediaUrl'
import {
  dataUrlToBytes,
  extractBestEffortPdfText,
  formatByteSize,
  inferArtifactTypeFromFile,
  isDataUrl,
  parseDataUrl,
  parseDelimitedText,
  parseDocxBytes,
  parsePptxBytes,
  parseXlsxBytes,
  resolveArtifactDownloadInfo,
  sheetToHtmlTable,
  sheetToTsv,
  type CsvPreviewResult,
  type DocxPreviewResult,
  type PptxPreviewResult,
  type XlsxPreviewResult
} from '@shared/officePreview'
import type { ArtifactType, ArtifactWithVersions } from '@shared/types'
import { AnimatedPenIcon } from '@renderer/components/common/AnimatedPenIcon'
import { AnimatedTrashIcon } from '@renderer/components/common/AnimatedTrashIcon'
import { MarkdownMessage } from '@renderer/components/chat/MarkdownMessage'

interface ArtifactsPaneProps {
  artifacts: ArtifactWithVersions[]
  selectedArtifactId: string | null
  selectedVersion: number | null
  onSelectArtifact: (artifactId: string) => void
  onSelectVersion: (version: number) => void
  onSaveNewVersion: (input: {
    id: string
    title: string
    artifactType: ArtifactType
    language: string | null
    content: string
  }) => Promise<void>
  onCreateArtifact?: (input: {
    title: string
    artifactType: ArtifactType
    language: string | null
    content: string
  }) => Promise<void>
  onDeleteArtifact: (artifactId: string) => Promise<void>
  onClose: () => void
}

const ARTIFACT_FILE_ACCEPT =
  'image/*,.pdf,.doc,.docx,.docm,.dotx,.rtf,.odt,.xls,.xlsx,.xlsm,.xltx,.ods,.ppt,.pptx,.pptm,.potx,.ppsx,.odp,.csv,.tsv,.txt,.md,.markdown,.json,.html,.htm,.svg,.mmd,.mermaid,.py,.ts,.tsx,.js,.jsx,.css,.xml,.yaml,.yml'

const MAX_IMPORT_BYTES = 14 * 1024 * 1024

let mermaidRenderCounter = 0

function isBinaryContent(type: ArtifactType, content: string): boolean {
  if (isDataUrl(content)) return true
  if (type === 'image') {
    const trimmed = content.trim()
    return trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('switchboard-media://')
  }
  return false
}

function resolveDisplayImageUrl(rawSrc: string): string {
  const trimmed = rawSrc.trim()
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('switchboard-media://')) {
    return trimmed
  }
  if (shouldProxyImageByDefault(trimmed)) {
    return buildMediaProxyUrl(trimmed)
  }
  return trimmed
}

function buildHtmlSandboxDoc(rawHtml: string): string {
  const cspMeta =
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data: blob:; font-src data:;">'
  if (/<head[^>]*>/i.test(rawHtml)) {
    return rawHtml.replace(/<head[^>]*>/i, (m) => `${m}\n${cspMeta}`)
  }
  if (/<!doctype html|<html/i.test(rawHtml)) {
    return `${cspMeta}\n${rawHtml}`
  }
  return `<!doctype html>
<html>
  <head>
    <meta charset="UTF-8" />
    ${cspMeta}
    <style>
      body { font-family: system-ui, sans-serif; margin: 16px; background: #ffffff; color: #111827; }
    </style>
  </head>
  <body>${rawHtml}</body>
</html>`
}

function buildSvgSandboxDoc(svg: string, lightBg: boolean): string {
  return `<!doctype html>
<html>
  <head>
    <meta charset="UTF-8" />
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:;" />
    <style>
      html, body { height: 100%; margin: 0; display: flex; align-items: center; justify-content: center; background: ${lightBg ? '#f8fafc' : '#141413'}; overflow: auto; }
      svg { max-width: 96%; max-height: 96%; height: auto; }
    </style>
  </head>
  <body>${svg}</body>
</html>`
}

async function copyImageToClipboardAsPng(imageSrc: string, fallbackText: string): Promise<void> {
  if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
    await navigator.clipboard.writeText(fallbackText)
    return
  }

  let blobUrlToRevoke: string | null = null
  try {
    let loadUrl = resolveDisplayImageUrl(imageSrc)
    if (loadUrl.startsWith('http://') || loadUrl.startsWith('https://') || loadUrl.startsWith('switchboard-media://')) {
      const resp = await fetch(loadUrl)
      if (!resp.ok) throw new Error('Image fetch failed')
      const rawBlob = await resp.blob()
      blobUrlToRevoke = URL.createObjectURL(rawBlob)
      loadUrl = blobUrlToRevoke
    }

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.crossOrigin = 'anonymous'
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Image load failed'))
      el.src = loadUrl
    })

    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth || img.width || 1
    canvas.height = img.naturalHeight || img.height || 1
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas unavailable')
    ctx.drawImage(img, 0, 0)

    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png')
    )
    if (!pngBlob) throw new Error('PNG conversion failed')

    await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })])
  } catch {
    await navigator.clipboard.writeText(fallbackText)
  } finally {
    if (blobUrlToRevoke) {
      URL.revokeObjectURL(blobUrlToRevoke)
    }
  }
}

async function copyRichAndPlainText(plain: string, html?: string): Promise<void> {
  if (
    html &&
    typeof ClipboardItem !== 'undefined' &&
    typeof navigator.clipboard?.write === 'function'
  ) {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/plain': new Blob([plain], { type: 'text/plain' }),
          'text/html': new Blob([html], { type: 'text/html' })
        })
      ])
      return
    } catch {
      // fall through to plain text clipboard copy
    }
  }
  await navigator.clipboard.writeText(plain)
}

function DocxPreviewView({
  result,
  onDownload
}: {
  result: DocxPreviewResult
  onDownload: () => void
}): React.JSX.Element {
  if (result.isLegacyBinary) {
    return (
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-5">
        <div className="rounded-xl border border-subtle bg-app p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-primary">
              <FileText className="h-4 w-4 text-accent" />
              <span>Legacy Binary Word Document (.doc)</span>
            </div>
            <button
              type="button"
              onClick={onDownload}
              className="sb-magnetic rounded-lg bg-accent px-2.5 py-1 text-[11px] font-semibold text-on-accent"
            >
              Download Original
            </button>
          </div>
          <p className="mt-1.5 text-[11px] text-muted">
            Full layout rendering is supported for <code>.docx</code> and <code>.rtf</code>; below is extracted readable text from the legacy binary container.
          </p>
          {result.legacySnippetLines.length > 0 && (
            <pre className="mt-3 max-h-[380px] overflow-auto rounded-lg bg-sidebar p-3 font-sans text-xs leading-relaxed text-primary whitespace-pre-wrap">
              {result.legacySnippetLines.join('\n')}
            </pre>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto bg-app/60 p-4">
      <div className="mx-auto max-w-full rounded-xl border border-subtle bg-surface p-5 shadow-sm space-y-3 text-xs leading-relaxed text-primary">
        {result.blocks.length === 0 ? (
          <div className="text-muted">No readable text found in document body.</div>
        ) : (
          result.blocks.map((block, idx) => {
            if (block.kind === 'heading') {
              const cls =
                block.level === 1
                  ? 'text-base font-bold text-primary pt-1'
                  : block.level === 2
                    ? 'text-sm font-semibold text-primary pt-1'
                    : 'text-xs font-semibold text-primary'
              return (
                <div key={idx} className={cls}>
                  {block.text}
                </div>
              )
            }
            if (block.kind === 'list_item') {
              return (
                <div key={idx} className="flex items-start gap-2 pl-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                  <span>{block.text}</span>
                </div>
              )
            }
            if (block.kind === 'table') {
              return (
                <div key={idx} className="my-2 overflow-x-auto rounded-lg border border-subtle">
                  <table className="w-full border-collapse text-left text-[11px]">
                    <tbody>
                      {block.rows.map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className={rIdx === 0 ? 'bg-app font-semibold text-primary' : 'border-t border-subtle/60'}
                        >
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="border-r border-subtle/40 px-2.5 py-1.5 last:border-r-0">
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            }
            return (
              <p key={idx} className="whitespace-pre-wrap">
                {block.runs.map((run, rIdx) => {
                  let node: React.ReactNode = run.text
                  if (run.bold) node = <strong key={rIdx}>{node}</strong>
                  if (run.italic) node = <em key={rIdx}>{node}</em>
                  return <span key={rIdx}>{node}</span>
                })}
              </p>
            )
          })
        )}
      </div>
    </div>
  )
}

function SpreadsheetPreviewView({
  sheets,
  activeSheetIndex,
  onSelectSheet,
  isLegacyBinary,
  legacySnippetLines,
  onDownload
}: {
  sheets: Array<{ name: string; rows: string[][]; totalRows: number; totalCols: number }>
  activeSheetIndex: number
  onSelectSheet: (idx: number) => void
  isLegacyBinary: boolean
  legacySnippetLines: string[]
  onDownload: () => void
}): React.JSX.Element {
  if (isLegacyBinary) {
    return (
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-5">
        <div className="rounded-xl border border-subtle bg-app p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-primary">
              <FileSpreadsheet className="h-4 w-4 text-accent" />
              <span>Legacy Binary Excel Workbook (.xls)</span>
            </div>
            <button
              type="button"
              onClick={onDownload}
              className="sb-magnetic rounded-lg bg-accent px-2.5 py-1 text-[11px] font-semibold text-on-accent"
            >
              Download Original
            </button>
          </div>
          <p className="mt-1.5 text-[11px] text-muted">
            Full grid rendering is supported for <code>.xlsx</code>, <code>.csv</code>, and <code>.tsv</code>; below are extracted strings from the legacy <code>.xls</code> container.
          </p>
          {legacySnippetLines.length > 0 && (
            <pre className="mt-3 max-h-[380px] overflow-auto rounded-lg bg-sidebar p-3 font-mono text-[11px] text-primary whitespace-pre-wrap">
              {legacySnippetLines.join('\n')}
            </pre>
          )}
        </div>
      </div>
    )
  }

  const sheet = sheets[activeSheetIndex] ?? sheets[0]
  if (!sheet) {
    return (
      <div className="flex flex-1 items-center justify-center p-6 text-xs text-muted">
        No worksheet data found.
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-subtle bg-app px-3 py-1.5 text-[11px]">
        <div className="flex flex-wrap items-center gap-1">
          {sheets.map((s, idx) => (
            <button
              key={s.name + idx}
              type="button"
              onClick={() => onSelectSheet(idx)}
              className={`rounded-md px-2 py-0.5 font-medium transition ${
                idx === activeSheetIndex
                  ? 'bg-accent/15 text-accent ring-1 ring-accent/40'
                  : 'bg-surface text-muted hover:text-primary'
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>
        <span className="text-muted">
          {sheet.totalRows} rows × {sheet.totalCols} cols
        </span>
      </div>

      <div className="flex-1 overflow-auto bg-app/40">
        {sheet.rows.length === 0 ? (
          <div className="p-6 text-center text-xs text-muted">Sheet is empty.</div>
        ) : (
          <table className="w-full border-collapse text-left text-[11px]">
            <thead className="sticky top-0 z-10 bg-surface text-primary shadow-sm">
              <tr>
                <th className="w-9 border-b border-r border-subtle bg-app px-2 py-1.5 text-center font-mono text-[10px] text-muted">
                  #
                </th>
                {sheet.rows[0]?.map((cell, cIdx) => (
                  <th
                    key={cIdx}
                    className="max-w-[220px] truncate border-b border-r border-subtle px-2.5 py-1.5 font-semibold"
                    title={cell}
                  >
                    {cell || `Col ${cIdx + 1}`}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sheet.rows.slice(1).map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-surface/80">
                  <td className="border-b border-r border-subtle/60 bg-app px-2 py-1 text-center font-mono text-[10px] text-muted">
                    {rIdx + 2}
                  </td>
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className="max-w-[240px] truncate border-b border-r border-subtle/60 px-2.5 py-1 text-primary"
                      title={cell}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

function PptxPreviewView({
  result,
  onDownload
}: {
  result: PptxPreviewResult
  onDownload: () => void
}): React.JSX.Element {
  if (result.isLegacyBinary) {
    return (
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-5">
        <div className="rounded-xl border border-subtle bg-app p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-primary">
              <Presentation className="h-4 w-4 text-accent" />
              <span>Legacy Binary PowerPoint Deck (.ppt)</span>
            </div>
            <button
              type="button"
              onClick={onDownload}
              className="sb-magnetic rounded-lg bg-accent px-2.5 py-1 text-[11px] font-semibold text-on-accent"
            >
              Download Original
            </button>
          </div>
          <p className="mt-1.5 text-[11px] text-muted">
            Full slide rendering is supported for <code>.pptx</code>; below are extracted text snippets from the legacy <code>.ppt</code> binary.
          </p>
          {result.legacySnippetLines.length > 0 && (
            <pre className="mt-3 max-h-[380px] overflow-auto rounded-lg bg-sidebar p-3 font-sans text-xs text-primary whitespace-pre-wrap">
              {result.legacySnippetLines.join('\n')}
            </pre>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto bg-app/50 p-4 space-y-4">
      {result.slides.length === 0 ? (
        <div className="p-6 text-center text-xs text-muted">No slides found in deck.</div>
      ) : (
        result.slides.map((slide) => (
          <div
            key={slide.index}
            className="rounded-xl border border-subtle bg-surface p-4 shadow-sm space-y-2.5"
          >
            <div className="flex items-center gap-2 border-b border-subtle/60 pb-2">
              <span className="rounded-md bg-accent/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-accent">
                Slide {slide.index}
              </span>
              <h3 className="truncate text-xs font-semibold text-primary">{slide.title}</h3>
            </div>
            {slide.bullets.length > 0 && (
              <ul className="space-y-1 pl-4 text-xs text-primary list-disc">
                {slide.bullets.map((line, bIdx) => (
                  <li key={bIdx}>{line}</li>
                ))}
              </ul>
            )}
            {slide.tables.map((tbl, tIdx) => (
              <div key={tIdx} className="overflow-x-auto rounded-lg border border-subtle">
                <table className="w-full border-collapse text-left text-[11px]">
                  <tbody>
                    {tbl.map((row, rIdx) => (
                      <tr key={rIdx} className={rIdx === 0 ? 'bg-app font-semibold' : 'border-t border-subtle/60'}>
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="border-r border-subtle/40 px-2 py-1 last:border-r-0">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
            {slide.notes && (
              <details className="rounded-lg bg-app px-2.5 py-1.5 text-[11px] text-muted">
                <summary className="cursor-pointer font-medium">Speaker notes</summary>
                <p className="mt-1 whitespace-pre-wrap text-primary/90">{slide.notes}</p>
              </details>
            )}
          </div>
        ))
      )}
    </div>
  )
}

function ImagePreviewView({
  rawSrc,
  title,
  lightBackdrop
}: {
  rawSrc: string
  title: string
  lightBackdrop: boolean
}): React.JSX.Element {
  const initialSrc = useMemo(() => resolveDisplayImageUrl(rawSrc), [rawSrc])
  const [activeSrc, setActiveSrc] = useState(initialSrc)
  const [triedProxy, setTriedProxy] = useState(() => initialSrc !== rawSrc.trim())
  const [failed, setFailed] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [dimensions, setDimensions] = useState<{ w: number; h: number } | null>(null)

  useEffect(() => {
    const next = resolveDisplayImageUrl(rawSrc)
    setActiveSrc(next)
    setTriedProxy(next !== rawSrc.trim())
    setFailed(false)
    setZoom(1)
    setDimensions(null)
  }, [rawSrc])

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between border-b border-subtle bg-app px-3 py-1.5 text-[11px] text-muted">
        <div className="flex items-center gap-1.5">
          <ImageIcon className="h-3.5 w-3.5 text-accent" />
          <span>{dimensions ? `${dimensions.w} × ${dimensions.h} px` : 'Image Preview'}</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.25, Number((z - 0.25).toFixed(2))))}
            className="rounded p-1 hover:bg-surface hover:text-primary"
            title="Zoom out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="rounded px-1.5 py-0.5 font-mono hover:bg-surface hover:text-primary"
            title="Reset zoom"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
            className="rounded p-1 hover:bg-surface hover:text-primary"
            title="Zoom in"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div
        className={`flex flex-1 items-center justify-center overflow-auto p-4 ${
          lightBackdrop ? 'bg-slate-100' : 'bg-[#141413]'
        }`}
      >
        {failed ? (
          <div className="text-center text-xs text-muted">
            Could not render image preview cleanly. Use Download to save the file.
          </div>
        ) : (
          <img
            src={activeSrc}
            alt={title}
            style={zoom !== 1 ? { transform: `scale(${zoom})`, transformOrigin: 'center' } : undefined}
            onLoad={(e) => {
              setDimensions({
                w: e.currentTarget.naturalWidth,
                h: e.currentTarget.naturalHeight
              })
            }}
            onError={() => {
              if (!triedProxy && isAllowedRemoteImageUrl(rawSrc)) {
                setTriedProxy(true)
                setActiveSrc(buildMediaProxyUrl(rawSrc))
              } else {
                setFailed(true)
              }
            }}
            className="max-h-full max-w-full rounded-lg object-contain transition-transform duration-150"
          />
        )}
      </div>
    </div>
  )
}

export function ArtifactsPane({
  artifacts,
  selectedArtifactId,
  selectedVersion,
  onSelectArtifact,
  onSelectVersion,
  onSaveNewVersion,
  onCreateArtifact,
  onDeleteArtifact,
  onClose
}: ArtifactsPaneProps): React.JSX.Element {
  const activeArtifact =
    artifacts.find((a) => a.id === selectedArtifactId) ?? artifacts[0] ?? null

  const activeVersionObj = useMemo(() => {
    if (!activeArtifact || activeArtifact.versions.length === 0) return null
    if (selectedVersion !== null) {
      const exact = activeArtifact.versions.find((v) => v.version === selectedVersion)
      if (exact) return exact
    }
    return activeArtifact.versions[activeArtifact.versions.length - 1] ?? null
  }, [activeArtifact, selectedVersion])

  const isBinaryArtifact = useMemo(
    () =>
      Boolean(
        activeArtifact &&
          activeVersionObj &&
          isBinaryContent(activeArtifact.artifactType, activeVersionObj.content)
      ),
    [activeArtifact, activeVersionObj]
  )

  const allowSourceAndEdit = useMemo(() => {
    if (!activeArtifact || !activeVersionObj) return false
    if (activeArtifact.artifactType === 'pdf' || activeArtifact.artifactType === 'image') return false
    if (isBinaryArtifact && (activeArtifact.artifactType === 'docx' || activeArtifact.artifactType === 'xlsx' || activeArtifact.artifactType === 'pptx' || activeArtifact.artifactType === 'file')) {
      return false
    }
    return true
  }, [activeArtifact, activeVersionObj, isBinaryArtifact])

  const isVisualPreviewable =
    activeArtifact?.artifactType === 'html' ||
    activeArtifact?.artifactType === 'svg' ||
    activeArtifact?.artifactType === 'mermaid' ||
    activeArtifact?.artifactType === 'markdown' ||
    activeArtifact?.artifactType === 'image' ||
    activeArtifact?.artifactType === 'pdf' ||
    activeArtifact?.artifactType === 'docx' ||
    activeArtifact?.artifactType === 'xlsx' ||
    activeArtifact?.artifactType === 'pptx' ||
    activeArtifact?.artifactType === 'csv' ||
    activeArtifact?.artifactType === 'file'

  const [viewTab, setViewTab] = useState<'preview' | 'source' | 'edit'>('preview')
  const [editDraft, setEditDraft] = useState('')
  const [copied, setCopied] = useState(false)
  const [lightBackdrop, setLightBackdrop] = useState(
    () => typeof document !== 'undefined' && document.documentElement.dataset.theme === 'light'
  )
  const [renderedMermaidSvg, setRenderedMermaidSvg] = useState<string | null>(null)
  const [mermaidError, setMermaidError] = useState<string | null>(null)
  const [docxPreview, setDocxPreview] = useState<DocxPreviewResult | null>(null)
  const [xlsxPreview, setXlsxPreview] = useState<XlsxPreviewResult | null>(null)
  const [pptxPreview, setPptxPreview] = useState<PptxPreviewResult | null>(null)
  const [officeError, setOfficeError] = useState<string | null>(null)
  const [officeLoading, setOfficeLoading] = useState(false)
  const [activeSheetIdx, setActiveSheetIdx] = useState(0)
  const [saving, setSaving] = useState(false)
  const [importNotice, setImportNotice] = useState<string | null>(null)
  const importInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!activeArtifact) return
    setViewTab(isVisualPreviewable ? 'preview' : 'source')
    setActiveSheetIdx(0)
  }, [activeArtifact?.id, isVisualPreviewable])

  useEffect(() => {
    setEditDraft(activeVersionObj?.content ?? '')
  }, [activeVersionObj?.id, activeVersionObj?.content])

  // CSV / TSV parsed preview
  const csvPreview: CsvPreviewResult | null = useMemo(() => {
    if (!activeArtifact || activeArtifact.artifactType !== 'csv' || !activeVersionObj?.content) {
      return null
    }
    const content = activeVersionObj.content
    let text = content
    if (isDataUrl(content)) {
      const bytes = dataUrlToBytes(content)
      if (!bytes) return null
      text = new TextDecoder('utf-8', { fatal: false }).decode(bytes)
    }
    return parseDelimitedText(text, activeArtifact.language)
  }, [activeArtifact, activeVersionObj?.content])

  // Office binary parsing (.docx, .doc, .rtf, .odt, .xlsx, .xls, .pptx, .ppt)
  useEffect(() => {
    setDocxPreview(null)
    setXlsxPreview(null)
    setPptxPreview(null)
    setOfficeError(null)

    if (!activeArtifact || !activeVersionObj?.content) return
    const type = activeArtifact.artifactType
    if (type !== 'docx' && type !== 'xlsx' && type !== 'pptx') return
    if (!isDataUrl(activeVersionObj.content)) return

    const bytes = dataUrlToBytes(activeVersionObj.content)
    if (!bytes) {
      setOfficeError('Unable to decode binary file payload.')
      return
    }

    let cancelled = false
    setOfficeLoading(true)
    void (async () => {
      try {
        if (type === 'docx') {
          const parsed = await parseDocxBytes(bytes, activeArtifact.language)
          if (!cancelled) setDocxPreview(parsed)
        } else if (type === 'xlsx') {
          const parsed = await parseXlsxBytes(bytes)
          if (!cancelled) {
            setXlsxPreview(parsed)
            setActiveSheetIdx(0)
          }
        } else if (type === 'pptx') {
          const parsed = await parsePptxBytes(bytes)
          if (!cancelled) setPptxPreview(parsed)
        }
      } catch (err) {
        if (!cancelled) {
          setOfficeError(err instanceof Error ? err.message : 'Failed to parse Office file.')
        }
      } finally {
        if (!cancelled) setOfficeLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [activeArtifact, activeVersionObj?.content])

  // Render Mermaid diagrams asynchronously with strict security
  useEffect(() => {
    if (
      !activeArtifact ||
      activeArtifact.artifactType !== 'mermaid' ||
      !activeVersionObj?.content
    ) {
      setRenderedMermaidSvg(null)
      setMermaidError(null)
      return
    }

    let cancelled = false
    const code = activeVersionObj.content
    void (async () => {
      try {
        const mermaidMod = await import('mermaid')
        const mermaid = mermaidMod.default
        mermaid.initialize({
          startOnLoad: false,
          theme: lightBackdrop ? 'default' : 'dark',
          securityLevel: 'strict'
        })
        mermaidRenderCounter += 1
        const renderId = `swb_mermaid_${Date.now()}_${mermaidRenderCounter}`
        const result = await mermaid.render(renderId, code)
        if (!cancelled) {
          setRenderedMermaidSvg(result.svg)
          setMermaidError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setRenderedMermaidSvg(null)
          setMermaidError(err instanceof Error ? err.message : 'Invalid Mermaid syntax')
        }
      }
    })()

    return () => {
      cancelled = true
    }
  }, [activeArtifact, activeVersionObj?.content, lightBackdrop])

  // Create & revoke Blob URL for sandboxed HTML/SVG/Mermaid AND native PDF viewer
  const iframeBlobUrl = useMemo(() => {
    if (!activeArtifact || !activeVersionObj || viewTab !== 'preview') return null
    if (activeArtifact.artifactType === 'html') {
      const doc = buildHtmlSandboxDoc(activeVersionObj.content)
      return URL.createObjectURL(new Blob([doc], { type: 'text/html' }))
    }
    if (activeArtifact.artifactType === 'svg') {
      const doc = buildSvgSandboxDoc(activeVersionObj.content, lightBackdrop)
      return URL.createObjectURL(new Blob([doc], { type: 'text/html' }))
    }
    if (activeArtifact.artifactType === 'mermaid' && renderedMermaidSvg) {
      const doc = buildSvgSandboxDoc(renderedMermaidSvg, lightBackdrop)
      return URL.createObjectURL(new Blob([doc], { type: 'text/html' }))
    }
    if (activeArtifact.artifactType === 'pdf' && isDataUrl(activeVersionObj.content)) {
      const bytes = dataUrlToBytes(activeVersionObj.content)
      if (!bytes) return null
      return URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' }))
    }
    return null
  }, [activeArtifact, activeVersionObj, viewTab, lightBackdrop, renderedMermaidSvg])

  useEffect(() => {
    return () => {
      if (iframeBlobUrl) {
        URL.revokeObjectURL(iframeBlobUrl)
      }
    }
  }, [iframeBlobUrl])

  const parsedByteSize = useMemo(() => {
    if (!activeVersionObj?.content) return 0
    if (isDataUrl(activeVersionObj.content)) {
      return dataUrlToBytes(activeVersionObj.content)?.byteLength ?? 0
    }
    return new Blob([activeVersionObj.content]).size
  }, [activeVersionObj?.content])

  const handleCopy = async (): Promise<void> => {
    if (!activeArtifact || !activeVersionObj) return
    const type = activeArtifact.artifactType
    const content = activeVersionObj.content

    if (type === 'image') {
      await copyImageToClipboardAsPng(content, content)
    } else if (type === 'docx' && docxPreview?.plainText) {
      await copyRichAndPlainText(docxPreview.plainText, docxPreview.html || undefined)
    } else if (type === 'xlsx' && xlsxPreview) {
      const sheet = xlsxPreview.sheets[activeSheetIdx] ?? xlsxPreview.sheets[0]
      if (sheet) {
        await copyRichAndPlainText(sheetToTsv(sheet.rows), sheetToHtmlTable(sheet.rows))
      } else {
        await navigator.clipboard.writeText(xlsxPreview.plainText || activeArtifact.title)
      }
    } else if (type === 'csv' && csvPreview) {
      await copyRichAndPlainText(csvPreview.tsv, csvPreview.htmlTable)
    } else if (type === 'pptx' && pptxPreview?.plainText) {
      await navigator.clipboard.writeText(pptxPreview.plainText)
    } else if (type === 'pdf' && isDataUrl(content)) {
      const bytes = dataUrlToBytes(content)
      const pdfText = bytes ? extractBestEffortPdfText(bytes) : ''
      await navigator.clipboard.writeText(pdfText || activeArtifact.title)
    } else {
      await navigator.clipboard.writeText(content)
    }

    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const handleDownload = async (): Promise<void> => {
    if (!activeArtifact || !activeVersionObj) return
    const content = activeVersionObj.content
    const info = resolveArtifactDownloadInfo(
      activeArtifact.artifactType,
      activeArtifact.language,
      activeArtifact.title,
      content,
      activeVersionObj.version
    )

    let blob: Blob
    if (isDataUrl(content)) {
      const bytes = dataUrlToBytes(content)
      blob = bytes
        ? new Blob([bytes as Uint8Array<ArrayBuffer>], { type: info.mimeType })
        : new Blob([content], { type: 'text/plain;charset=utf-8' })
    } else if (
      content.trim().startsWith('http://') ||
      content.trim().startsWith('https://') ||
      content.trim().startsWith('switchboard-media://')
    ) {
      try {
        const primaryUrl = resolveDisplayImageUrl(content)
        const resp = await fetch(primaryUrl)
        if (!resp.ok) throw new Error('Fetch failed')
        blob = await resp.blob()
      } catch {
        blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
      }
    } else {
      blob = new Blob([content], { type: info.mimeType })
    }

    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = info.filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const handleImportFiles = async (files: FileList | null): Promise<void> => {
    const file = files?.[0]
    if (!file || !onCreateArtifact) return
    setImportNotice(null)
    if (file.size > MAX_IMPORT_BYTES) {
      setImportNotice('Files larger than 14 MB cannot be imported into Artifacts.')
      return
    }
    const inferred = inferArtifactTypeFromFile(file.name, file.type)
    const isTextArtifact =
      inferred.artifactType === 'code' ||
      inferred.artifactType === 'html' ||
      inferred.artifactType === 'svg' ||
      inferred.artifactType === 'mermaid' ||
      inferred.artifactType === 'markdown' ||
      inferred.artifactType === 'csv'

    let content: string
    if (isTextArtifact) {
      content = await file.text()
    } else {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result ?? ''))
        reader.onerror = () => reject(reader.error ?? new Error('Failed to read file'))
        reader.readAsDataURL(file)
      })
      if (dataUrl.startsWith('data:;') || dataUrl.startsWith('data:application/octet-stream;')) {
        const commaIdx = dataUrl.indexOf(',')
        content = `data:${inferred.mimeType};base64,${commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : ''}`
      } else {
        content = dataUrl
      }
    }

    await onCreateArtifact({
      title: file.name,
      artifactType: inferred.artifactType,
      language: inferred.language,
      content
    })
  }

  const handleSaveEdit = async (): Promise<void> => {
    if (!activeArtifact || !editDraft.trim()) return
    setSaving(true)
    try {
      await onSaveNewVersion({
        id: activeArtifact.id,
        title: activeArtifact.title,
        artifactType: activeArtifact.artifactType,
        language: activeArtifact.language,
        content: editDraft
      })
      setViewTab(isVisualPreviewable ? 'preview' : 'source')
    } finally {
      setSaving(false)
    }
  }

  return (
    <aside className="sb-pane-enter flex w-[490px] shrink-0 flex-col border-l border-subtle bg-sidebar">
      <input
        ref={importInputRef}
        type="file"
        accept={ARTIFACT_FILE_ACCEPT}
        className="hidden"
        onChange={(e) => {
          void handleImportFiles(e.target.files)
          e.currentTarget.value = ''
        }}
      />

      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-subtle px-4 py-3">
        <div className="min-w-0 flex-1">
          {artifacts.length > 1 ? (
            <select
              value={activeArtifact?.id ?? ''}
              onChange={(e) => onSelectArtifact(e.target.value)}
              className="w-full truncate rounded-lg bg-surface px-2.5 py-1 text-xs font-semibold text-primary ring-1 ring-subtle outline-none"
            >
              {artifacts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title} ({a.artifactType} • v{a.currentVersion})
                </option>
              ))}
            </select>
          ) : (
            <div>
              <div className="truncate text-xs font-semibold text-primary">
                {activeArtifact ? activeArtifact.title : 'Artifacts Split-Pane'}
              </div>
              <div className="text-[11px] text-muted">
                {activeArtifact
                  ? `${activeArtifact.artifactType.toUpperCase()} • v${activeVersionObj?.version ?? 1}`
                  : 'Office, PDF, Images, HTML, SVG, Mermaid & Code'}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1">
          {onCreateArtifact && (
            <button
              type="button"
              data-icon-anim="pop"
              onClick={() => importInputRef.current?.click()}
              className="sb-magnetic inline-flex items-center gap-1 rounded-lg bg-surface px-2 py-1 text-[11px] font-medium text-primary ring-1 ring-subtle hover:bg-elevated"
              title="Open Office, PDF, image, or code file in Artifacts"
            >
              <FolderOpen className="sb-icon h-3.5 w-3.5 text-accent" />
              <span>Open File</span>
            </button>
          )}
          <button
            type="button"
            data-icon-anim="nudge-right"
            onClick={onClose}
            className="sb-magnetic rounded-lg p-1 text-muted hover:bg-surface hover:text-primary"
            title="Close Artifacts"
          >
            <PanelRightClose className="sb-icon h-4 w-4" />
          </button>
        </div>
      </div>

      {importNotice && (
        <div className="border-b border-subtle bg-amber-500/10 px-4 py-1.5 text-[11px] text-amber-700 dark:text-amber-300">
          {importNotice}
        </div>
      )}

      {!activeArtifact || !activeVersionObj ? (
        <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
          <div className="rounded-xl border border-dashed border-subtle bg-app p-6 space-y-3">
            <div className="text-sm font-medium text-primary">No Artifacts in Thread</div>
            <p className="text-xs leading-relaxed text-muted">
              Ask any model for HTML, SVG, Mermaid, CSV, or code, click any attached PDF / Office file / image in chat, or open a local file directly.
            </p>
            {onCreateArtifact && (
              <button
                type="button"
                data-icon-anim="pop"
                onClick={() => importInputRef.current?.click()}
                className="sb-magnetic inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-on-accent hover:bg-accent-hover"
              >
                <FolderOpen className="sb-icon h-3.5 w-3.5" />
                <span>Open Office, PDF, Image, or Code</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Toolbar: Version selector + Mode + Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-subtle bg-app px-3 py-2 text-[11px]">
            <div className="flex items-center gap-1.5">
              <select
                value={activeVersionObj.version}
                onChange={(e) => onSelectVersion(Number(e.target.value))}
                className="rounded bg-surface px-2 py-1 text-primary ring-1 ring-subtle outline-none"
              >
                {activeArtifact.versions.map((v) => (
                  <option key={v.id} value={v.version}>
                    v{v.version}
                    {v.authoredByModel ? ` • ${v.authoredByModel.split(':').pop()}` : ''}
                  </option>
                ))}
              </select>

              <div className="flex items-center rounded bg-surface p-0.5 ring-1 ring-subtle">
                {isVisualPreviewable && (
                  <button
                    type="button"
                    data-icon-anim="pop"
                    onClick={() => setViewTab('preview')}
                    className={`sb-magnetic inline-flex items-center gap-1 rounded px-2 py-0.5 ${
                      viewTab === 'preview'
                        ? 'bg-elevated text-primary'
                        : 'text-muted hover:text-primary'
                    }`}
                  >
                    <Eye className="sb-icon h-3 w-3" />
                    Preview
                  </button>
                )}
                {allowSourceAndEdit && (
                  <>
                    <button
                      type="button"
                      data-icon-anim="pop"
                      onClick={() => setViewTab('source')}
                      className={`sb-magnetic inline-flex items-center gap-1 rounded px-2 py-0.5 ${
                        viewTab === 'source'
                          ? 'bg-elevated text-primary'
                          : 'text-muted hover:text-primary'
                      }`}
                    >
                      <Code2 className="sb-icon h-3 w-3" />
                      Source
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewTab('edit')}
                      className={`sb-pen-btn sb-magnetic inline-flex items-center gap-1 rounded px-2 py-0.5 ${
                        viewTab === 'edit'
                          ? 'bg-elevated text-primary'
                          : 'text-muted hover:text-primary'
                      }`}
                    >
                      <AnimatedPenIcon className="h-3 w-3" active={viewTab === 'edit'} />
                      Edit
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1">
              {(activeArtifact.artifactType === 'svg' ||
                activeArtifact.artifactType === 'mermaid' ||
                activeArtifact.artifactType === 'image') && (
                <button
                  type="button"
                  data-icon-anim="pop"
                  onClick={() => setLightBackdrop((v) => !v)}
                  className="sb-magnetic rounded p-1 text-muted hover:bg-surface hover:text-primary"
                  title="Toggle light/dark backdrop"
                >
                  <Sun className="sb-icon h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                data-icon-anim="pop"
                onClick={() => void handleCopy()}
                className="sb-magnetic inline-flex items-center gap-1 rounded px-1.5 py-1 text-muted hover:bg-surface hover:text-primary"
                title={
                  activeArtifact.artifactType === 'image'
                    ? 'Copy image to clipboard'
                    : activeArtifact.artifactType === 'xlsx' || activeArtifact.artifactType === 'csv'
                      ? 'Copy sheet to clipboard'
                      : 'Copy to clipboard'
                }
              >
                {copied ? (
                  <>
                    <Check className="sb-icon h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                      Copied
                    </span>
                  </>
                ) : (
                  <>
                    <Copy className="sb-icon h-3.5 w-3.5" />
                    <span className="text-[10px]">Copy</span>
                  </>
                )}
              </button>
              <button
                type="button"
                data-icon-anim="pop"
                onClick={() => void handleDownload()}
                className="sb-magnetic inline-flex items-center gap-1 rounded px-1.5 py-1 text-muted hover:bg-surface hover:text-primary"
                title="Download file"
              >
                <Download className="sb-icon h-3.5 w-3.5" />
                <span className="text-[10px]">Download</span>
              </button>
              <button
                type="button"
                onClick={() => void onDeleteArtifact(activeArtifact.id)}
                className="sb-trash-btn sb-magnetic rounded p-1 text-muted hover:bg-red-500/20 hover:text-red-600 dark:hover:text-red-300"
                title="Delete artifact"
              >
                <AnimatedTrashIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            {viewTab === 'preview' && activeArtifact.artifactType === 'markdown' && (
              <div className="flex-1 overflow-y-auto p-5">
                <MarkdownMessage content={activeVersionObj.content} />
              </div>
            )}

            {viewTab === 'preview' && activeArtifact.artifactType === 'image' && (
              <ImagePreviewView
                rawSrc={activeVersionObj.content}
                title={activeArtifact.title}
                lightBackdrop={lightBackdrop}
              />
            )}

            {viewTab === 'preview' && activeArtifact.artifactType === 'pdf' && (
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                <div className="flex items-center justify-between border-b border-subtle bg-app px-3 py-1.5 text-[11px] text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-accent" />
                    <span>PDF Document</span>
                  </span>
                  <span>{formatByteSize(parsedByteSize)}</span>
                </div>
                {iframeBlobUrl ? (
                  <iframe
                    title={activeArtifact.title}
                    src={iframeBlobUrl}
                    className="h-full w-full flex-1 border-0 bg-white"
                  />
                ) : (
                  <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-xs text-muted">
                    <FileText className="h-8 w-8 text-accent" />
                    <div>PDF preview unavailable for non-binary content.</div>
                    <button
                      type="button"
                      onClick={() => void handleDownload()}
                      className="sb-magnetic rounded-lg bg-accent px-3 py-1.5 font-semibold text-on-accent"
                    >
                      Download PDF
                    </button>
                  </div>
                )}
              </div>
            )}

            {viewTab === 'preview' && activeArtifact.artifactType === 'docx' && (
              isBinaryContent('docx', activeVersionObj.content) ? (
                officeLoading ? (
                  <div className="flex flex-1 items-center justify-center text-xs text-muted">
                    Parsing Word document...
                  </div>
                ) : officeError ? (
                  <div className="m-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-200 space-y-2">
                    <div className="font-semibold">Word Preview Error</div>
                    <p>{officeError}</p>
                    <button
                      type="button"
                      onClick={() => void handleDownload()}
                      className="rounded-lg bg-accent px-3 py-1 font-semibold text-on-accent"
                    >
                      Download File
                    </button>
                  </div>
                ) : docxPreview ? (
                  <DocxPreviewView
                    result={docxPreview}
                    onDownload={() => void handleDownload()}
                  />
                ) : null
              ) : (
                <div className="flex-1 overflow-y-auto p-5">
                  <MarkdownMessage content={activeVersionObj.content} />
                </div>
              )
            )}

            {viewTab === 'preview' && activeArtifact.artifactType === 'xlsx' && (
              officeLoading ? (
                <div className="flex flex-1 items-center justify-center text-xs text-muted">
                  Parsing Excel workbook...
                </div>
              ) : officeError ? (
                <div className="m-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-200 space-y-2">
                  <div className="font-semibold">Spreadsheet Preview Error</div>
                  <p>{officeError}</p>
                  <button
                    type="button"
                    onClick={() => void handleDownload()}
                    className="rounded-lg bg-accent px-3 py-1 font-semibold text-on-accent"
                  >
                    Download File
                  </button>
                </div>
              ) : xlsxPreview ? (
                <SpreadsheetPreviewView
                  sheets={xlsxPreview.sheets}
                  activeSheetIndex={activeSheetIdx}
                  onSelectSheet={setActiveSheetIdx}
                  isLegacyBinary={xlsxPreview.isLegacyBinary}
                  legacySnippetLines={xlsxPreview.legacySnippetLines}
                  onDownload={() => void handleDownload()}
                />
              ) : (
                <div className="flex flex-1 items-center justify-center text-xs text-muted">
                  Use Download to open this workbook locally.
                </div>
              )
            )}

            {viewTab === 'preview' && activeArtifact.artifactType === 'csv' && (
              csvPreview ? (
                <SpreadsheetPreviewView
                  sheets={[
                    {
                      name: activeArtifact.language?.toUpperCase() === 'TSV' ? 'TSV' : 'CSV',
                      rows: csvPreview.rows,
                      totalRows: csvPreview.totalRows,
                      totalCols: csvPreview.totalCols
                    }
                  ]}
                  activeSheetIndex={0}
                  onSelectSheet={() => {}}
                  isLegacyBinary={false}
                  legacySnippetLines={[]}
                  onDownload={() => void handleDownload()}
                />
              ) : (
                <div className="flex-1 overflow-auto p-4 font-mono text-xs text-primary">
                  {activeVersionObj.content}
                </div>
              )
            )}

            {viewTab === 'preview' && activeArtifact.artifactType === 'pptx' && (
              isBinaryContent('pptx', activeVersionObj.content) ? (
                officeLoading ? (
                  <div className="flex flex-1 items-center justify-center text-xs text-muted">
                    Parsing PowerPoint deck...
                  </div>
                ) : officeError ? (
                  <div className="m-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-200 space-y-2">
                    <div className="font-semibold">Presentation Preview Error</div>
                    <p>{officeError}</p>
                    <button
                      type="button"
                      onClick={() => void handleDownload()}
                      className="rounded-lg bg-accent px-3 py-1 font-semibold text-on-accent"
                    >
                      Download File
                    </button>
                  </div>
                ) : pptxPreview ? (
                  <PptxPreviewView
                    result={pptxPreview}
                    onDownload={() => void handleDownload()}
                  />
                ) : null
              ) : (
                <div className="flex-1 overflow-y-auto p-5">
                  <MarkdownMessage content={activeVersionObj.content} />
                </div>
              )
            )}

            {viewTab === 'preview' && activeArtifact.artifactType === 'file' && (
              <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
                <div className="w-full max-w-sm rounded-2xl border border-subtle bg-app p-5 space-y-3">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-accent/15 text-accent">
                    <FileArchive className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="truncate text-sm font-semibold text-primary">
                      {activeArtifact.title}
                    </div>
                    <div className="mt-0.5 text-[11px] text-muted">
                      {(activeArtifact.language ?? 'FILE').toUpperCase()} • {formatByteSize(parsedByteSize)}
                    </div>
                  </div>
                  <div className="flex items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      data-icon-anim="pop"
                      onClick={() => void handleDownload()}
                      className="sb-magnetic inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-on-accent hover:bg-accent-hover"
                    >
                      <Download className="sb-icon h-3.5 w-3.5" />
                      <span>Download File</span>
                    </button>
                    <button
                      type="button"
                      data-icon-anim="pop"
                      onClick={() => void handleCopy()}
                      className="sb-surface sb-magnetic inline-flex items-center gap-1.5 rounded-lg bg-surface px-3 py-1.5 text-xs font-medium text-primary ring-1 ring-subtle"
                    >
                      <Copy className="sb-icon h-3.5 w-3.5" />
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {viewTab === 'preview' &&
              (activeArtifact.artifactType === 'html' ||
                activeArtifact.artifactType === 'svg' ||
                activeArtifact.artifactType === 'mermaid') && (
                <div className="flex flex-1 flex-col overflow-hidden">
                  {activeArtifact.artifactType === 'mermaid' && mermaidError ? (
                    <div className="m-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-200">
                      <div className="font-semibold">Mermaid Render Error</div>
                      <pre className="mt-1 whitespace-pre-wrap font-mono text-[11px]">
                        {mermaidError}
                      </pre>
                    </div>
                  ) : iframeBlobUrl ? (
                    <iframe
                      title={activeArtifact.title}
                      src={iframeBlobUrl}
                      sandbox={
                        activeArtifact.artifactType === 'html' ? 'allow-scripts' : ''
                      }
                      className="h-full w-full flex-1 border-0 bg-white"
                    />
                  ) : (
                    <div className="flex flex-1 items-center justify-center text-xs text-muted">
                      Rendering preview...
                    </div>
                  )}
                </div>
              )}

            {viewTab === 'source' && allowSourceAndEdit && (
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="flex items-center justify-between border-b border-subtle bg-app px-4 py-1.5 text-[11px] text-muted">
                  <span className="font-mono uppercase tracking-wide">
                    {activeArtifact.language || activeArtifact.artifactType}
                  </span>
                  <span>
                    {activeVersionObj.content.split(/\r?\n/).length} lines
                  </span>
                </div>
                <div className="flex-1 overflow-auto p-4">
                  <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-primary">
                    {activeVersionObj.content}
                  </pre>
                </div>
              </div>
            )}

            {viewTab === 'edit' && allowSourceAndEdit && (
              <div className="flex flex-1 flex-col gap-3 p-3">
                <textarea
                  value={editDraft}
                  onChange={(e) => setEditDraft(e.target.value)}
                  className="flex-1 resize-none rounded-xl bg-app p-3 font-mono text-xs text-primary ring-1 ring-subtle outline-none focus:ring-accent"
                />
                <div className="flex items-center justify-between text-[11px] text-muted">
                  <span>Creates version v{activeArtifact.currentVersion + 1}</span>
                  <button
                    type="button"
                    data-icon-anim="pop"
                    disabled={saving || !editDraft.trim()}
                    onClick={() => void handleSaveEdit()}
                    className="sb-magnetic inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 font-semibold text-on-accent disabled:opacity-40"
                  >
                    <Save className="sb-icon h-3.5 w-3.5" />
                    <span>Save as v{activeArtifact.currentVersion + 1}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </aside>
  )
}
