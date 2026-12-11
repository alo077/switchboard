import type { ArtifactType, MessageBlock } from '@shared/types'
import type { SwitchboardDatabase } from '../db/database'

export type ArtifactRefBlock = Extract<MessageBlock, { type: 'artifact_ref' }>

const EXPLICIT_ARTIFACT_REGEX =
  /<switchboard_artifact\s+([^>]*)>([\s\S]*?)<\/switchboard_artifact>/gi

const FENCED_CODE_REGEX = /(```|````)([a-zA-Z0-9_+#.-]*)\r?\n([\s\S]*?)\1/g

const LANG_ALIASES: Record<string, string> = {
  py: 'python',
  python3: 'python',
  js: 'javascript',
  node: 'javascript',
  nodejs: 'javascript',
  ts: 'typescript',
  'c++': 'cpp',
  cxx: 'cpp',
  cc: 'cpp',
  'c#': 'csharp',
  cs: 'csharp',
  'f#': 'fsharp',
  rb: 'ruby',
  rs: 'rust',
  kt: 'kotlin',
  golang: 'go',
  sh: 'bash',
  shell: 'bash',
  zsh: 'bash',
  console: 'bash',
  terminal: 'bash',
  pwsh: 'powershell',
  ps1: 'powershell',
  bat: 'batch',
  cmd: 'batch',
  yml: 'yaml',
  md: 'markdown',
  docker: 'dockerfile',
  make: 'makefile',
  tf: 'hcl',
  terraform: 'hcl',
  proto: 'protobuf',
  tex: 'latex',
  assembly: 'asm'
}

const SHELL_RUN_LANGS = new Set([
  'bash',
  'sh',
  'shell',
  'zsh',
  'console',
  'terminal',
  'cmd',
  'bat',
  'batch',
  'powershell',
  'pwsh'
])

const NON_CODE_LANGS = new Set(['text', 'txt', 'plaintext', 'output', 'log'])

const LANG_FILE_EXTS: Record<string, string[]> = {
  python: ['py'],
  cpp: ['cpp', 'cc', 'cxx', 'hpp', 'h'],
  c: ['c', 'h'],
  csharp: ['cs'],
  fsharp: ['fs'],
  javascript: ['js', 'mjs', 'cjs'],
  typescript: ['ts', 'mts'],
  jsx: ['jsx'],
  tsx: ['tsx'],
  rust: ['rs'],
  go: ['go'],
  java: ['java'],
  sql: ['sql'],
  html: ['html', 'htm'],
  css: ['css'],
  scss: ['scss'],
  sass: ['sass'],
  bash: ['sh', 'bash', 'zsh'],
  powershell: ['ps1'],
  batch: ['bat', 'cmd'],
  json: ['json'],
  yaml: ['yaml', 'yml'],
  toml: ['toml'],
  xml: ['xml'],
  ruby: ['rb'],
  php: ['php'],
  swift: ['swift'],
  kotlin: ['kt', 'kts'],
  scala: ['scala'],
  dart: ['dart'],
  r: ['r'],
  lua: ['lua'],
  perl: ['pl'],
  elixir: ['ex', 'exs'],
  haskell: ['hs'],
  zig: ['zig'],
  solidity: ['sol'],
  vue: ['vue'],
  svelte: ['svelte'],
  graphql: ['graphql', 'gql'],
  prisma: ['prisma'],
  hcl: ['tf', 'hcl'],
  markdown: ['md'],
  csv: ['csv'],
  tsv: ['tsv']
}

const LANG_TITLES: Record<string, string> = {
  python: 'Python Code',
  cpp: 'C++ Code',
  c: 'C Code',
  csharp: 'C# Code',
  fsharp: 'F# Code',
  javascript: 'JavaScript Code',
  typescript: 'TypeScript Code',
  jsx: 'React JSX Component',
  tsx: 'React TSX Component',
  rust: 'Rust Code',
  go: 'Go Code',
  java: 'Java Code',
  sql: 'SQL Query',
  html: 'HTML Document',
  css: 'CSS Stylesheet',
  scss: 'SCSS Stylesheet',
  bash: 'Bash Script',
  powershell: 'PowerShell Script',
  batch: 'Batch Script',
  json: 'JSON Data',
  yaml: 'YAML Config',
  toml: 'TOML Config',
  xml: 'XML Document',
  ruby: 'Ruby Code',
  php: 'PHP Code',
  swift: 'Swift Code',
  kotlin: 'Kotlin Code',
  scala: 'Scala Code',
  dart: 'Dart Code',
  dockerfile: 'Dockerfile',
  makefile: 'Makefile',
  hcl: 'Terraform Config',
  graphql: 'GraphQL Schema',
  prisma: 'Prisma Schema',
  csv: 'CSV Spreadsheet',
  tsv: 'TSV Spreadsheet'
}

function normalizeArtifactLang(rawLang: string | undefined): string {
  const clean = (rawLang ?? '').trim().toLowerCase()
  if (!clean) return ''
  return LANG_ALIASES[clean] ?? clean
}

function parseAttributes(attrString: string): Record<string, string> {
  const attrs: Record<string, string> = {}
  const attrRegex = /([a-zA-Z_][a-zA-Z0-9_-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g
  let match: RegExpExecArray | null
  while ((match = attrRegex.exec(attrString)) !== null) {
    attrs[match[1].toLowerCase()] = match[2] ?? match[3] ?? ''
  }
  return attrs
}

function normalizeArtifactType(rawType: string | undefined, language: string | null): ArtifactType {
  const lower = (rawType ?? '').trim().toLowerCase()
  if (
    lower === 'html' ||
    lower === 'svg' ||
    lower === 'mermaid' ||
    lower === 'markdown' ||
    lower === 'code' ||
    lower === 'image' ||
    lower === 'pdf' ||
    lower === 'docx' ||
    lower === 'xlsx' ||
    lower === 'pptx' ||
    lower === 'csv' ||
    lower === 'file'
  ) {
    return lower
  }
  if (lower === 'word' || lower === 'doc' || lower === 'docm' || lower === 'dotx' || lower === 'rtf' || lower === 'odt') {
    return 'docx'
  }
  if (lower === 'excel' || lower === 'xls' || lower === 'xlsm' || lower === 'xltx' || lower === 'ods' || lower === 'spreadsheet') {
    return 'xlsx'
  }
  if (lower === 'powerpoint' || lower === 'ppt' || lower === 'pptm' || lower === 'potx' || lower === 'ppsx' || lower === 'odp' || lower === 'slides') {
    return 'pptx'
  }
  if (lower === 'tsv') return 'csv'
  if (lower === 'img' || lower === 'png' || lower === 'jpg' || lower === 'jpeg' || lower === 'webp' || lower === 'gif') {
    return 'image'
  }
  const langLower = normalizeArtifactLang(language ?? undefined)
  if (langLower === 'html') return 'html'
  if (langLower === 'svg') return 'svg'
  if (langLower === 'mermaid') return 'mermaid'
  if (langLower === 'markdown') return 'markdown'
  if (langLower === 'csv' || langLower === 'tsv') return 'csv'
  return 'code'
}

function makeUniqueTitle(base: string, usedTitles: Set<string>): string {
  let candidate = base
  let n = 2
  while (usedTitles.has(candidate.toLowerCase())) {
    candidate = `${base} ${n}`
    n += 1
  }
  usedTitles.add(candidate.toLowerCase())
  return candidate
}

function inferTitleFromCode(
  lang: string,
  content: string,
  index: number,
  fullText: string,
  usedTitles: Set<string>
): string {
  const firstLine = content.split(/\r?\n/)[0]?.trim() ?? ''
  const commentFileMatch = firstLine.match(
    /^(?:\/\/|#|<!--|\/\*|--)\s*([A-Za-z0-9_.-]+\.[A-Za-z0-9]{1,8})/
  )
  if (commentFileMatch?.[1] && !usedTitles.has(commentFileMatch[1].toLowerCase())) {
    usedTitles.add(commentFileMatch[1].toLowerCase())
    return commentFileMatch[1]
  }

  const exts = LANG_FILE_EXTS[lang]
  if (exts && exts.length > 0 && fullText) {
    const extPattern = exts.map((e) => e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
    const proseFileRegex = new RegExp(`\\b([A-Za-z0-9_-]+\\.(?:${extPattern}))\\b`, 'gi')
    let fileMatch: RegExpExecArray | null
    while ((fileMatch = proseFileRegex.exec(fullText)) !== null) {
      const candidate = fileMatch[1]
      if (!usedTitles.has(candidate.toLowerCase())) {
        usedTitles.add(candidate.toLowerCase())
        return candidate
      }
    }
  }

  if (lang === 'mermaid') return makeUniqueTitle(`Diagram ${index}`, usedTitles)
  if (lang === 'svg') return makeUniqueTitle(`Vector Graphic ${index}`, usedTitles)
  if (lang === 'html') return makeUniqueTitle(`Interactive Preview ${index}`, usedTitles)
  if (lang === 'markdown') return makeUniqueTitle(`Markdown Document ${index}`, usedTitles)
  if (LANG_TITLES[lang]) return makeUniqueTitle(LANG_TITLES[lang], usedTitles)
  if (lang) return makeUniqueTitle(`${lang.toUpperCase()} Code`, usedTitles)
  return makeUniqueTitle(`Code Snippet ${index}`, usedTitles)
}

export function extractAndPersistArtifacts(
  db: SwitchboardDatabase,
  params: {
    threadId: string
    text: string
    authoredByModel: string | null
  }
): {
  cleanedText: string
  artifactRefs: ArtifactRefBlock[]
} {
  const artifactRefs: ArtifactRefBlock[] = []
  let explicitMatches = 0

  let cleanedText = params.text.replace(
    EXPLICIT_ARTIFACT_REGEX,
    (_full, attrRaw: string, innerContent: string) => {
      explicitMatches += 1
      const attrs = parseAttributes(attrRaw)
      const content = innerContent.trim()
      if (!content) return ''

      const language = attrs.language?.trim() || null
      const artifactType = normalizeArtifactType(attrs.type, language)
      const title = attrs.title?.trim() || `${artifactType.toUpperCase()} Artifact ${explicitMatches}`

      const saved = db.upsertArtifactVersion({
        id: attrs.id?.trim() || undefined,
        threadId: params.threadId,
        title,
        artifactType,
        language,
        content,
        authoredByModel: params.authoredByModel
      })

      artifactRefs.push({
        type: 'artifact_ref',
        artifactId: saved.id,
        title: saved.title,
        version: saved.currentVersion
      })

      return ''
    }
  )

  cleanedText = cleanedText.replace(/\n{3,}/g, '\n\n').trim()

  // Pass 2: Automatically extract renderable blocks and code blocks of any language
  if (explicitMatches === 0) {
    const scannedBlocks: Array<{
      start: number
      end: number
      lang: string
      content: string
    }> = []

    let match: RegExpExecArray | null
    FENCED_CODE_REGEX.lastIndex = 0
    while ((match = FENCED_CODE_REGEX.exec(params.text)) !== null) {
      const lang = normalizeArtifactLang(match[2])
      const content = (match[3] ?? '').trim()
      if (!content) continue
      scannedBlocks.push({
        start: match.index,
        end: match.index + match[0].length,
        lang,
        content
      })
    }

    const hasPrimaryCodeBlock = scannedBlocks.some((b) => {
      if (
        b.lang === 'mermaid' ||
        b.lang === 'svg' ||
        b.lang === 'html' ||
        (b.lang === 'xml' && b.content.startsWith('<svg'))
      ) {
        return true
      }
      return Boolean(b.lang && !NON_CODE_LANGS.has(b.lang) && !SHELL_RUN_LANGS.has(b.lang))
    })

    const usedTitles = new Set<string>()
    const spansToStrip: Array<{ start: number; end: number }> = []
    let idx = 0

    for (const block of scannedBlocks) {
      const { lang, content, start, end } = block
      const lineCount = content.split(/\r?\n/).length
      let artifactType: ArtifactType | null = null

      if (lang === 'mermaid') {
        artifactType = 'mermaid'
      } else if (lang === 'svg' || (lang === 'xml' && content.startsWith('<svg'))) {
        artifactType = 'svg'
      } else if (
        lang === 'html' &&
        /<!doctype html|<html|<body|<div|<style|<script|<head|<svg/i.test(content)
      ) {
        artifactType = 'html'
      } else if (lang === 'markdown' && lineCount >= 3) {
        artifactType = 'markdown'
      } else if ((lang === 'csv' || lang === 'tsv') && lineCount >= 2) {
        artifactType = 'csv'
      } else if (lang && !NON_CODE_LANGS.has(lang) && !SHELL_RUN_LANGS.has(lang)) {
        artifactType = 'code'
      } else if (SHELL_RUN_LANGS.has(lang)) {
        if (
          lineCount >= 2 ||
          content.startsWith('#!') ||
          /\b(for|while|if|function|case)\b|\|\s*\w+/.test(content) ||
          (!hasPrimaryCodeBlock && content.length >= 12)
        ) {
          artifactType = 'code'
        }
      } else if (
        !lang &&
        lineCount >= 2 &&
        /[=(){};]|^\s*(?:def |class |function |const |let |var |import |from |#include|SELECT |CREATE |public |private |fn |func |package )/m.test(
          content
        )
      ) {
        artifactType = 'code'
      }

      if (!artifactType) continue
      idx += 1
      const title = inferTitleFromCode(lang || artifactType, content, idx, params.text, usedTitles)
      const saved = db.upsertArtifactVersion({
        threadId: params.threadId,
        title,
        artifactType,
        language: lang || null,
        content,
        authoredByModel: params.authoredByModel
      })

      artifactRefs.push({
        type: 'artifact_ref',
        artifactId: saved.id,
        title: saved.title,
        version: saved.currentVersion
      })

      if (artifactType === 'code') {
        spansToStrip.push({ start, end })
      }
    }

    if (spansToStrip.length > 0) {
      let cursor = 0
      const kept: string[] = []
      for (const span of spansToStrip) {
        kept.push(params.text.slice(cursor, span.start))
        cursor = span.end
      }
      kept.push(params.text.slice(cursor))
      cleanedText = kept
        .join('')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
    }
  }

  if (!cleanedText && artifactRefs.length > 0) {
    cleanedText = `Generated ${artifactRefs.map((r) => `**${r.title}** (v${r.version})`).join(', ')}.`
  }

  return {
    cleanedText,
    artifactRefs
  }
}
