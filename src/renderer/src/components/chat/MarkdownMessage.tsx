import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import katex from 'katex'
import { Check, Copy, ExternalLink, ImageOff, PanelRightOpen, X } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  buildMediaProxyUrl,
  isAllowedRemoteImageUrl,
  shouldProxyImageByDefault
} from '@shared/mediaUrl'
import { MATH_TOKEN_REGEX, preprocessLatexMarkdown } from '@shared/mathTransform'

function MathSpan({ tex, display }: { tex: string; display: boolean }): React.JSX.Element {
  const html = useMemo(() => {
    try {
      return katex.renderToString(tex, {
        displayMode: display,
        throwOnError: false,
        strict: 'ignore',
        output: 'htmlAndMathml'
      })
    } catch {
      return null
    }
  }, [tex, display])

  if (!html) {
    return (
      <code className="rounded bg-sidebar px-1.5 py-0.5 font-mono text-[12px] text-accent">
        {display ? `$$${tex}$$` : `$${tex}$`}
      </code>
    )
  }

  return (
    <span
      className={display ? 'sb-math-display my-2 block overflow-x-auto text-center' : 'sb-math-inline inline-block align-baseline'}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

interface MarkdownMessageProps {
  content: string
  providerId?: string | null
  onOpenAsArtifact?: (code: string, language: string) => void
  onOpenImageAsArtifact?: (src: string, alt?: string) => void
}

function getInitialImageSrc(rawSrc: string, providerId?: string | null): { src: string; proxied: boolean } {
  const trimmed = rawSrc.trim()
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('switchboard-media://')) {
    return { src: trimmed, proxied: false }
  }
  if (shouldProxyImageByDefault(trimmed)) {
    return { src: buildMediaProxyUrl(trimmed, providerId), proxied: true }
  }
  return { src: trimmed, proxied: false }
}

function ChatImage({
  src,
  alt,
  providerId,
  onOpenAsArtifact
}: {
  src: string
  alt?: string
  providerId?: string | null
  onOpenAsArtifact?: (src: string, alt?: string) => void
}): React.JSX.Element {
  const initial = getInitialImageSrc(src, providerId)
  const [activeSrc, setActiveSrc] = useState(initial.src)
  const [triedProxy, setTriedProxy] = useState(initial.proxied)
  const [failed, setFailed] = useState(false)
  const [zoomed, setZoomed] = useState(false)

  useEffect(() => {
    const next = getInitialImageSrc(src, providerId)
    setActiveSrc(next.src)
    setTriedProxy(next.proxied)
    setFailed(false)
    setZoomed(false)
  }, [src, providerId])

  const canOpenExternally = isAllowedRemoteImageUrl(src)

  if (failed) {
    return (
      <span className="my-1.5 mr-2 inline-flex items-center gap-1.5 rounded-lg border border-subtle bg-sidebar px-2.5 py-1.5 text-xs text-muted">
        <ImageOff className="h-3.5 w-3.5 shrink-0 text-accent" />
        <span className="truncate max-w-[260px]">{alt || 'Image unavailable'}</span>
        {canOpenExternally && (
          <a
            href={src}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-accent underline underline-offset-2 hover:text-accent-hover"
          >
            <span>Open</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </span>
    )
  }

  return (
    <span className="group/img relative my-1.5 mr-2 inline-block max-w-full align-top">
      <img
        src={activeSrc}
        alt={alt || 'Image'}
        loading="lazy"
        referrerPolicy="no-referrer"
        onClick={() => setZoomed(true)}
        onError={() => {
          if (!triedProxy && isAllowedRemoteImageUrl(src)) {
            setTriedProxy(true)
            setActiveSrc(buildMediaProxyUrl(src, providerId))
          } else {
            setFailed(true)
          }
        }}
        className="max-h-72 w-auto max-w-full cursor-zoom-in rounded-xl border border-subtle bg-sidebar object-contain transition hover:border-accent/60"
      />
      {onOpenAsArtifact && (
        <button
          type="button"
          data-icon-anim="pop"
          onClick={(e) => {
            e.stopPropagation()
            onOpenAsArtifact(activeSrc, alt)
          }}
          title="Open image in Artifacts"
          className="sb-magnetic absolute right-2 top-2 inline-flex items-center gap-1 rounded-lg bg-surface/90 px-2 py-1 text-[11px] font-medium text-primary opacity-0 shadow-sm ring-1 ring-subtle backdrop-blur-sm transition group-hover/img:opacity-100 hover:ring-accent"
        >
          <PanelRightOpen className="sb-icon h-3 w-3 text-accent" />
          <span>Artifacts</span>
        </button>
      )}
      {zoomed &&
        createPortal(
          <div
            className="sb-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6 backdrop-blur-sm"
            onClick={() => setZoomed(false)}
          >
            <div
              className="sb-modal-panel relative flex max-h-[90vh] max-w-[90vw] flex-col items-end gap-2"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2">
                {onOpenAsArtifact && (
                  <button
                    type="button"
                    data-icon-anim="pop"
                    onClick={() => {
                      onOpenAsArtifact(activeSrc, alt)
                      setZoomed(false)
                    }}
                    className="sb-magnetic inline-flex items-center gap-1 rounded-lg bg-surface px-2.5 py-1 text-xs text-primary ring-1 ring-subtle hover:ring-accent"
                  >
                    <PanelRightOpen className="sb-icon h-3.5 w-3.5 text-accent" />
                    <span>Open in Artifacts</span>
                  </button>
                )}
                {canOpenExternally && (
                  <a
                    href={src}
                    target="_blank"
                    rel="noreferrer"
                    className="sb-magnetic inline-flex items-center gap-1 rounded-lg bg-surface px-2.5 py-1 text-xs text-primary ring-1 ring-subtle hover:ring-accent"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Open Original</span>
                  </a>
                )}
                <button
                  type="button"
                  data-icon-anim="pop"
                  onClick={() => setZoomed(false)}
                  aria-label="Close image preview"
                  className="sb-magnetic rounded-lg bg-surface p-1.5 text-primary ring-1 ring-subtle hover:ring-accent"
                >
                  <X className="sb-icon h-4 w-4" />
                </button>
              </div>
              <img
                src={activeSrc}
                alt={alt || 'Image'}
                className="max-h-[82vh] max-w-[88vw] rounded-xl border border-subtle bg-sidebar object-contain"
              />
            </div>
          </div>,
          document.body
        )}
    </span>
  )
}

function CodeBlock({
  language,
  code,
  onOpenAsArtifact
}: {
  language: string
  code: string
  onOpenAsArtifact?: (code: string, language: string) => void
}): React.JSX.Element {
  const [copied, setCopied] = useState(false)

  const handleCopy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="my-2.5 overflow-hidden rounded-xl border border-subtle bg-sidebar">
      <div className="flex items-center justify-between border-b border-subtle bg-app px-3 py-1.5 text-[11px] text-muted">
        <span className="font-mono uppercase tracking-wide">{language || 'text'}</span>
        <div className="flex items-center gap-2">
          {onOpenAsArtifact && (
            <button
              type="button"
              data-icon-anim="pop"
              onClick={() => onOpenAsArtifact(code, language || 'text')}
              className="sb-magnetic inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-accent hover:bg-surface"
            >
              <PanelRightOpen className="sb-icon h-3 w-3" />
              <span>Open in Artifacts</span>
            </button>
          )}
          <button
            type="button"
            data-icon-anim="pop"
            onClick={() => void handleCopy()}
            className="sb-magnetic inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-surface hover:text-primary"
          >
            {copied ? (
              <Check className="sb-icon h-3 w-3 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Copy className="sb-icon h-3 w-3" />
            )}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>
      <pre className="overflow-x-auto p-3 text-xs leading-relaxed text-primary">
        <code className="font-mono">{code}</code>
      </pre>
    </div>
  )
}

export function MarkdownMessage({
  content,
  providerId,
  onOpenAsArtifact,
  onOpenImageAsArtifact
}: MarkdownMessageProps): React.JSX.Element {
  const prepared = useMemo(() => preprocessLatexMarkdown(content), [content])

  return (
    <div className="space-y-2 text-sm leading-relaxed text-primary break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          img: ({ src, alt }) =>
            src ? (
              <ChatImage
                src={src}
                alt={alt}
                providerId={providerId}
                onOpenAsArtifact={onOpenImageAsArtifact}
              />
            ) : null,
          h1: ({ children }) => (
            <h1 className="mt-3 text-lg font-semibold text-primary">{children}</h1>
          ),
          h2: ({ children }) => (
            <h2 className="mt-2.5 text-base font-semibold text-primary">{children}</h2>
          ),
          h3: ({ children }) => (
            <h3 className="mt-2 text-sm font-semibold text-primary">{children}</h3>
          ),
          p: ({ children }) => <p className="leading-relaxed">{children}</p>,
          ul: ({ children }) => <ul className="list-disc space-y-1 pl-5">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal space-y-1 pl-5">{children}</ol>,
          li: ({ children }) => <li>{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-accent/60 pl-3 text-muted italic">
              {children}
            </blockquote>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="text-accent underline underline-offset-2 hover:text-accent-hover"
            >
              {children}
            </a>
          ),
          table: ({ children }) => (
            <div className="my-2 overflow-x-auto rounded-lg border border-subtle">
              <table className="w-full text-left text-xs">{children}</table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="border-b border-subtle bg-app text-muted">
              {children}
            </thead>
          ),
          th: ({ children }) => <th className="px-3 py-2 font-medium">{children}</th>,
          td: ({ children }) => (
            <td className="border-t border-subtle/60 px-3 py-2">{children}</td>
          ),
          pre: ({ children }) => <>{children}</>,
          code: ({ className, children }) => {
            const raw = String(children ?? '').replace(/\n$/, '')
            if (!className) {
              const mathMatch = MATH_TOKEN_REGEX.exec(raw)
              if (mathMatch) {
                const tokenIdx = Number(mathMatch[2])
                const token = prepared.tokens[tokenIdx]
                if (token) {
                  return <MathSpan tex={token.tex} display={token.display} />
                }
              }
            }
            const langMatch = /language-([a-zA-Z0-9_+-]+)/.exec(className ?? '')
            const isBlock = Boolean(langMatch) || raw.includes('\n')
            if (!isBlock) {
              return (
                <code className="rounded bg-sidebar px-1.5 py-0.5 font-mono text-[12px] text-accent">
                  {children}
                </code>
              )
            }
            return (
              <CodeBlock
                language={langMatch?.[1] ?? 'text'}
                code={raw}
                onOpenAsArtifact={onOpenAsArtifact}
              />
            )
          }
        }}
      >
        {prepared.markdown}
      </ReactMarkdown>
    </div>
  )
}
