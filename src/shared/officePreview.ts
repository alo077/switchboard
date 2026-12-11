import type { ArtifactType } from './types'

export interface ParsedDataUrl {
  mimeType: string
  isBase64: boolean
  rawData: string
  base64: string
}

export type DocxBlock =
  | { kind: 'heading'; level: number; text: string }
  | { kind: 'paragraph'; runs: Array<{ text: string; bold?: boolean; italic?: boolean }> }
  | { kind: 'list_item'; text: string }
  | { kind: 'table'; rows: string[][] }

export interface DocxPreviewResult {
  isLegacyBinary: boolean
  blocks: DocxBlock[]
  plainText: string
  html: string
  legacySnippetLines: string[]
}

export interface XlsxSheetData {
  name: string
  rows: string[][]
  totalRows: number
  totalCols: number
}

export interface XlsxPreviewResult {
  isLegacyBinary: boolean
  sheets: XlsxSheetData[]
  plainText: string
  legacySnippetLines: string[]
}

export interface PptxSlideData {
  index: number
  title: string
  bullets: string[]
  tables: string[][][]
  notes: string
}

export interface PptxPreviewResult {
  isLegacyBinary: boolean
  slides: PptxSlideData[]
  plainText: string
  legacySnippetLines: string[]
}

export interface CsvPreviewResult {
  delimiter: ',' | '\t' | ';'
  rows: string[][]
  totalRows: number
  totalCols: number
  tsv: string
  htmlTable: string
}

const MIME_TO_EXT: Record<string, string> = {
  'text/html': 'html',
  'image/svg+xml': 'svg',
  'text/markdown': 'md',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/bmp': 'bmp',
  'image/x-icon': 'ico',
  'image/vnd.microsoft.icon': 'ico',
  'image/avif': 'avif',
  'image/tiff': 'tiff',
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-word.document.macroenabled.12': 'docm',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.template': 'dotx',
  'application/msword': 'doc',
  'application/rtf': 'rtf',
  'text/rtf': 'rtf',
  'application/vnd.oasis.opendocument.text': 'odt',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.ms-excel.sheet.macroenabled.12': 'xlsm',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.template': 'xltx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.oasis.opendocument.spreadsheet': 'ods',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
  'application/vnd.ms-powerpoint.presentation.macroenabled.12': 'pptm',
  'application/vnd.openxmlformats-officedocument.presentationml.template': 'potx',
  'application/vnd.openxmlformats-officedocument.presentationml.slideshow': 'ppsx',
  'application/vnd.ms-powerpoint': 'ppt',
  'application/vnd.oasis.opendocument.presentation': 'odp',
  'text/csv': 'csv',
  'text/tab-separated-values': 'tsv',
  'application/json': 'json',
  'text/plain': 'txt'
}

const EXT_TO_MIME: Record<string, string> = {
  html: 'text/html',
  htm: 'text/html',
  svg: 'image/svg+xml',
  mmd: 'text/plain',
  mermaid: 'text/plain',
  md: 'text/markdown',
  markdown: 'text/markdown',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  bmp: 'image/bmp',
  ico: 'image/x-icon',
  avif: 'image/avif',
  tif: 'image/tiff',
  tiff: 'image/tiff',
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  docm: 'application/vnd.ms-word.document.macroenabled.12',
  dotx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.template',
  doc: 'application/msword',
  rtf: 'application/rtf',
  odt: 'application/vnd.oasis.opendocument.text',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  xlsm: 'application/vnd.ms-excel.sheet.macroenabled.12',
  xltx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.template',
  xls: 'application/vnd.ms-excel',
  ods: 'application/vnd.oasis.opendocument.spreadsheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  pptm: 'application/vnd.ms-powerpoint.presentation.macroenabled.12',
  potx: 'application/vnd.openxmlformats-officedocument.presentationml.template',
  ppsx: 'application/vnd.openxmlformats-officedocument.presentationml.slideshow',
  ppt: 'application/vnd.ms-powerpoint',
  odp: 'application/vnd.oasis.opendocument.presentation',
  csv: 'text/csv',
  tsv: 'text/tab-separated-values',
  json: 'application/json',
  xml: 'application/xml',
  txt: 'text/plain'
}

const CODE_LANG_EXT_MAP: Record<string, string> = {
  typescript: 'ts',
  ts: 'ts',
  tsx: 'tsx',
  javascript: 'js',
  js: 'js',
  jsx: 'jsx',
  python: 'py',
  py: 'py',
  cpp: 'cpp',
  'c++': 'cpp',
  c: 'c',
  csharp: 'cs',
  'c#': 'cs',
  fsharp: 'fs',
  go: 'go',
  java: 'java',
  rust: 'rs',
  ruby: 'rb',
  php: 'php',
  swift: 'swift',
  kotlin: 'kt',
  scala: 'scala',
  dart: 'dart',
  r: 'r',
  matlab: 'm',
  julia: 'jl',
  lua: 'lua',
  perl: 'pl',
  elixir: 'ex',
  haskell: 'hs',
  zig: 'zig',
  solidity: 'sol',
  bash: 'sh',
  sh: 'sh',
  powershell: 'ps1',
  batch: 'bat',
  sql: 'sql',
  css: 'css',
  scss: 'scss',
  sass: 'sass',
  less: 'less',
  json: 'json',
  yaml: 'yaml',
  yml: 'yaml',
  toml: 'toml',
  xml: 'xml',
  vue: 'vue',
  svelte: 'svelte',
  graphql: 'graphql',
  prisma: 'prisma',
  hcl: 'tf',
  dockerfile: 'dockerfile',
  makefile: 'mk',
  latex: 'tex',
  asm: 'asm',
  objc: 'm',
  groovy: 'groovy',
  clojure: 'clj',
  vb: 'vb',
  csv: 'csv',
  tsv: 'tsv',
  diff: 'diff'
}

const WORD_EXTS = new Set(['docx', 'docm', 'dotx', 'doc', 'rtf', 'odt'])
const EXCEL_EXTS = new Set(['xlsx', 'xlsm', 'xltx', 'xls', 'ods'])
const PPT_EXTS = new Set(['pptx', 'pptm', 'potx', 'ppsx', 'ppt', 'odp'])
const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'ico', 'avif', 'tif', 'tiff'])

export function isDataUrl(content: string): boolean {
  return /^data:[^;,]+(?:;[^,]*)*,/i.test(content.trim())
}

export function parseDataUrl(content: string): ParsedDataUrl | null {
  const trimmed = content.trim()
  const match = /^data:([^;,]+)?((?:;[^,]*)*),(.*)$/is.exec(trimmed)
  if (!match) return null
  const mimeType = (match[1] || 'application/octet-stream').trim().toLowerCase()
  const params = (match[2] || '').toLowerCase()
  const isBase64 = params.includes(';base64')
  const rawData = match[3] ?? ''
  return {
    mimeType,
    isBase64,
    rawData,
    base64: isBase64 ? rawData.replace(/\s+/g, '') : ''
  }
}

export function base64ToBytes(base64: string): Uint8Array {
  const clean = base64.replace(/\s+/g, '')
  if (typeof Buffer !== 'undefined') {
    const buf = Buffer.from(clean, 'base64')
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength)
  }
  const binary = atob(clean)
  const out = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i)
  }
  return out
}

export function dataUrlToBytes(content: string): Uint8Array | null {
  const parsed = parseDataUrl(content)
  if (!parsed) return null
  if (parsed.isBase64) {
    return base64ToBytes(parsed.base64)
  }
  const decoded = decodeURIComponent(parsed.rawData)
  return new TextEncoder().encode(decoded)
}

export function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function inferArtifactTypeFromFile(
  filename: string,
  mimeType?: string | null
): { artifactType: ArtifactType; language: string | null; mimeType: string } {
  const extMatch = /\.([A-Za-z0-9]{1,10})$/.exec(filename.trim())
  const ext = extMatch?.[1]?.toLowerCase() ?? ''
  const mimeLower = (mimeType ?? '').trim().toLowerCase()
  const resolvedMime =
    (mimeLower && mimeLower !== 'application/octet-stream' ? mimeLower : '') ||
    EXT_TO_MIME[ext] ||
    'application/octet-stream'

  if (WORD_EXTS.has(ext) || mimeLower.includes('wordprocessingml') || mimeLower === 'application/msword' || mimeLower === 'application/rtf' || mimeLower === 'text/rtf' || mimeLower.includes('opendocument.text')) {
    return { artifactType: 'docx', language: ext || MIME_TO_EXT[resolvedMime] || 'docx', mimeType: resolvedMime }
  }
  if (EXCEL_EXTS.has(ext) || mimeLower.includes('spreadsheetml') || mimeLower === 'application/vnd.ms-excel' || mimeLower.includes('opendocument.spreadsheet')) {
    return { artifactType: 'xlsx', language: ext || MIME_TO_EXT[resolvedMime] || 'xlsx', mimeType: resolvedMime }
  }
  if (PPT_EXTS.has(ext) || mimeLower.includes('presentationml') || mimeLower === 'application/vnd.ms-powerpoint' || mimeLower.includes('opendocument.presentation')) {
    return { artifactType: 'pptx', language: ext || MIME_TO_EXT[resolvedMime] || 'pptx', mimeType: resolvedMime }
  }
  if (ext === 'csv' || ext === 'tsv' || mimeLower === 'text/csv' || mimeLower === 'text/tab-separated-values') {
    return { artifactType: 'csv', language: ext || MIME_TO_EXT[resolvedMime] || 'csv', mimeType: resolvedMime }
  }
  if (ext === 'pdf' || mimeLower === 'application/pdf') {
    return { artifactType: 'pdf', language: 'pdf', mimeType: 'application/pdf' }
  }
  if (ext === 'svg' || mimeLower === 'image/svg+xml') {
    return { artifactType: 'svg', language: 'svg', mimeType: 'image/svg+xml' }
  }
  if (IMAGE_EXTS.has(ext) || mimeLower.startsWith('image/')) {
    return {
      artifactType: 'image',
      language: ext || MIME_TO_EXT[resolvedMime] || 'png',
      mimeType: resolvedMime.startsWith('image/') ? resolvedMime : `image/${ext || 'png'}`
    }
  }
  if (ext === 'html' || ext === 'htm' || mimeLower === 'text/html') {
    return { artifactType: 'html', language: 'html', mimeType: 'text/html' }
  }
  if (ext === 'md' || ext === 'markdown' || mimeLower === 'text/markdown') {
    return { artifactType: 'markdown', language: 'markdown', mimeType: 'text/markdown' }
  }
  if (ext === 'mmd' || ext === 'mermaid') {
    return { artifactType: 'mermaid', language: 'mermaid', mimeType: 'text/plain' }
  }
  if (ext && CODE_LANG_EXT_MAP[ext]) {
    return { artifactType: 'code', language: ext, mimeType: resolvedMime }
  }
  if (ext === 'txt' || ext === 'log' || ext === 'ini' || ext === 'env' || mimeLower.startsWith('text/')) {
    return { artifactType: 'code', language: ext || 'text', mimeType: resolvedMime }
  }
  return { artifactType: 'file', language: ext || null, mimeType: resolvedMime }
}

export function resolveArtifactDownloadInfo(
  artifactType: ArtifactType,
  language: string | null,
  title: string,
  content: string,
  version: number
): { filename: string; ext: string; mimeType: string } {
  const dataUrl = parseDataUrl(content)
  const trimmedTitle = title.trim()
  const titleExtMatch = /^[^\\/:*?"<>|]+\.([A-Za-z0-9]{1,10})$/.exec(trimmedTitle)
  const titleExt = titleExtMatch?.[1]?.toLowerCase() ?? ''
  const langLower = (language ?? '').trim().toLowerCase()

  let ext = ''
  if (dataUrl && MIME_TO_EXT[dataUrl.mimeType]) {
    ext = MIME_TO_EXT[dataUrl.mimeType]
  }
  if (!ext && titleExt) {
    ext = titleExt
  }
  if (!ext) {
    if (artifactType === 'html') ext = 'html'
    else if (artifactType === 'svg') ext = 'svg'
    else if (artifactType === 'mermaid') ext = 'mmd'
    else if (artifactType === 'markdown') ext = 'md'
    else if (artifactType === 'pdf') ext = 'pdf'
    else if (artifactType === 'csv') ext = langLower === 'tsv' ? 'tsv' : 'csv'
    else if (artifactType === 'docx') ext = WORD_EXTS.has(langLower) ? langLower : 'docx'
    else if (artifactType === 'xlsx') ext = EXCEL_EXTS.has(langLower) ? langLower : 'xlsx'
    else if (artifactType === 'pptx') ext = PPT_EXTS.has(langLower) ? langLower : 'pptx'
    else if (artifactType === 'image') ext = IMAGE_EXTS.has(langLower) ? langLower : 'png'
    else if (artifactType === 'file') ext = langLower || 'bin'
    else ext = CODE_LANG_EXT_MAP[langLower] ?? 'txt'
  }

  const mimeType =
    (dataUrl?.mimeType && dataUrl.mimeType !== 'application/octet-stream' ? dataUrl.mimeType : '') ||
    EXT_TO_MIME[ext] ||
    'text/plain;charset=utf-8'

  const safeTitle = trimmedTitle.replace(/[<>:"/\\|?*\x00-\x1f]+/g, '-').trim()
  if (titleExt && safeTitle) {
    return { filename: safeTitle, ext, mimeType }
  }
  const slug = safeTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
  return {
    filename: `${slug || 'artifact'}-v${version}.${ext}`,
    ext,
    mimeType
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex: string) =>
      String.fromCodePoint(Number.parseInt(hex, 16))
    )
    .replace(/&#([0-9]+);/g, (_m, dec: string) =>
      String.fromCodePoint(Number.parseInt(dec, 10))
    )
    .replace(/&amp;/g, '&')
}

function readUint16LE(bytes: Uint8Array, offset: number): number {
  return bytes[offset]! | (bytes[offset + 1]! << 8)
}

function readUint32LE(bytes: Uint8Array, offset: number): number {
  return (
    (bytes[offset]! |
      (bytes[offset + 1]! << 8) |
      (bytes[offset + 2]! << 16) |
      (bytes[offset + 3]! << 24)) >>>
    0
  )
}

async function inflateRawBytes(compressed: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('DecompressionStream is not supported in this runtime')
  }
  const ds = new DecompressionStream('deflate-raw')
  const writer = ds.writable.getWriter()
  const reader = ds.readable.getReader()

  const chunks: Uint8Array[] = []
  const readAll = (async () => {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      if (value) chunks.push(value)
    }
  })()

  await writer.write(new Uint8Array(compressed))
  await writer.close()
  await readAll

  let totalLength = 0
  for (const chunk of chunks) totalLength += chunk.length
  const out = new Uint8Array(totalLength)
  let offset = 0
  for (const chunk of chunks) {
    out.set(chunk, offset)
    offset += chunk.length
  }
  return out
}

export async function extractZipEntries(bytes: Uint8Array): Promise<Map<string, Uint8Array>> {
  const entries = new Map<string, Uint8Array>()
  const utf8Decoder = new TextDecoder('utf-8', { fatal: false })

  // Locate End of Central Directory (PK\x05\x06) scanning backwards
  let eocdOffset = -1
  const minOffset = Math.max(0, bytes.length - 65557)
  for (let i = bytes.length - 22; i >= minOffset; i -= 1) {
    if (
      bytes[i] === 0x50 &&
      bytes[i + 1] === 0x4b &&
      bytes[i + 2] === 0x05 &&
      bytes[i + 3] === 0x06
    ) {
      eocdOffset = i
      break
    }
  }

  if (eocdOffset >= 0) {
    const totalEntries = readUint16LE(bytes, eocdOffset + 10)
    const centralDirOffset = readUint32LE(bytes, eocdOffset + 16)
    let cursor = centralDirOffset
    for (let idx = 0; idx < totalEntries && cursor + 46 <= bytes.length; idx += 1) {
      const sig = readUint32LE(bytes, cursor)
      if (sig !== 0x02014b50) break
      const method = readUint16LE(bytes, cursor + 10)
      const compressedSize = readUint32LE(bytes, cursor + 20)
      const nameLen = readUint16LE(bytes, cursor + 28)
      const extraLen = readUint16LE(bytes, cursor + 30)
      const commentLen = readUint16LE(bytes, cursor + 32)
      const localHeaderOffset = readUint32LE(bytes, cursor + 42)
      const entryName = utf8Decoder.decode(bytes.subarray(cursor + 46, cursor + 46 + nameLen))
      cursor += 46 + nameLen + extraLen + commentLen

      if (entryName.endsWith('/') || localHeaderOffset + 30 > bytes.length) continue
      if (readUint32LE(bytes, localHeaderOffset) !== 0x04034b50) continue

      const localNameLen = readUint16LE(bytes, localHeaderOffset + 26)
      const localExtraLen = readUint16LE(bytes, localHeaderOffset + 28)
      const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen
      const compressedData = bytes.subarray(dataStart, dataStart + compressedSize)

      if (method === 0) {
        entries.set(entryName, compressedData)
      } else if (method === 8) {
        const inflated = await inflateRawBytes(compressedData)
        entries.set(entryName, inflated)
      }
    }
    if (entries.size > 0) return entries
  }

  // Fallback scan via Local File Headers (stored/known sizes)
  let pos = 0
  while (pos + 30 <= bytes.length) {
    if (readUint32LE(bytes, pos) !== 0x04034b50) {
      pos += 1
      continue
    }
    const method = readUint16LE(bytes, pos + 8)
    const compressedSize = readUint32LE(bytes, pos + 18)
    const nameLen = readUint16LE(bytes, pos + 26)
    const extraLen = readUint16LE(bytes, pos + 28)
    const entryName = utf8Decoder.decode(bytes.subarray(pos + 30, pos + 30 + nameLen))
    const dataStart = pos + 30 + nameLen + extraLen
    if (compressedSize > 0 && dataStart + compressedSize <= bytes.length && !entryName.endsWith('/')) {
      const slice = bytes.subarray(dataStart, dataStart + compressedSize)
      if (method === 0) {
        entries.set(entryName, slice)
      } else if (method === 8) {
        try {
          entries.set(entryName, await inflateRawBytes(slice))
        } catch {
          // skip corrupt entry
        }
      }
      pos = dataStart + compressedSize
    } else {
      pos += 30
    }
  }

  return entries
}

function isOle2CompoundFile(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 8 &&
    bytes[0] === 0xd0 &&
    bytes[1] === 0xcf &&
    bytes[2] === 0x11 &&
    bytes[3] === 0xe0 &&
    bytes[4] === 0xa1 &&
    bytes[5] === 0xb1 &&
    bytes[6] === 0x1a &&
    bytes[7] === 0xe1
  )
}

function extractReadableBinaryLines(bytes: Uint8Array, maxLines = 40): string[] {
  const lines: string[] = []
  let current = ''
  for (let i = 0; i < bytes.length && lines.length < maxLines; i += 1) {
    const b = bytes[i]!
    if (b >= 32 && b <= 126) {
      current += String.fromCharCode(b)
    } else if (b === 10 || b === 13 || b === 9) {
      current += ' '
    } else {
      const trimmed = current.replace(/\s+/g, ' ').trim()
      if (trimmed.length >= 6 && /[A-Za-z]{3,}/.test(trimmed)) {
        lines.push(trimmed)
      }
      current = ''
    }
  }
  const trailing = current.replace(/\s+/g, ' ').trim()
  if (lines.length < maxLines && trailing.length >= 6 && /[A-Za-z]{3,}/.test(trailing)) {
    lines.push(trailing)
  }
  return Array.from(new Set(lines))
}

function stripRtfToText(rtf: string): string {
  const cleaned = rtf
    .replace(/\\par\b/g, '\n')
    .replace(/\\line\b/g, '\n')
    .replace(/\\tab\b/g, '\t')
    .replace(/\\'([0-9a-fA-F]{2})/g, (_m, hex: string) =>
      String.fromCharCode(Number.parseInt(hex, 16))
    )
    .replace(/\\u(-?\d+)\??/g, (_m, codeStr: string) => {
      const code = Number.parseInt(codeStr, 10)
      return String.fromCodePoint(code < 0 ? code + 65536 : code)
    })
    .replace(/\{\\\*\\[^}]*\}/g, '')
    .replace(/\\[a-zA-Z]+-?\d* ?/g, '')
    .replace(/[{}]/g, '')
  return cleaned
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n')
}

function parseWordParagraphRuns(pXml: string): Array<{ text: string; bold?: boolean; italic?: boolean }> {
  const runs: Array<{ text: string; bold?: boolean; italic?: boolean }> = []
  const runRe = /<w:r\b[^>]*>([\s\S]*?)<\/w:r>/g
  let runMatch: RegExpExecArray | null
  while ((runMatch = runRe.exec(pXml)) !== null) {
    const runXml = runMatch[1] ?? ''
    const rPr = /<w:rPr\b[^>]*>([\s\S]*?)<\/w:rPr>/.exec(runXml)?.[1] ?? ''
    const bold = /<w:b(?:\s+w:val="(?:true|1)")?\s*\/>|<w:b\b[^>]*\/>/i.test(rPr) &&
      !/<w:b\s+w:val="(?:false|0)"/i.test(rPr)
    const italic = /<w:i(?:\s+w:val="(?:true|1)")?\s*\/>|<w:i\b[^>]*\/>/i.test(rPr) &&
      !/<w:i\s+w:val="(?:false|0)"/i.test(rPr)

    const tokenRe = /<w:t\b[^>]*>([\s\S]*?)<\/w:t>|<w:tab\s*\/>|<w:br\b[^>]*\/>/g
    let tok: RegExpExecArray | null
    let text = ''
    while ((tok = tokenRe.exec(runXml)) !== null) {
      if (tok[0].startsWith('<w:tab')) text += '\t'
      else if (tok[0].startsWith('<w:br')) text += '\n'
      else text += decodeXmlEntities(tok[1] ?? '')
    }
    if (text) {
      runs.push({ text, bold, italic })
    }
  }
  return runs
}

function buildDocxHtml(blocks: DocxBlock[]): string {
  const parts: string[] = []
  let inList = false
  const closeList = (): void => {
    if (inList) {
      parts.push('</ul>')
      inList = false
    }
  }

  for (const block of blocks) {
    if (block.kind === 'list_item') {
      if (!inList) {
        parts.push('<ul>')
        inList = true
      }
      parts.push(`<li>${escapeHtml(block.text)}</li>`)
      continue
    }
    closeList()
    if (block.kind === 'heading') {
      const lvl = Math.min(6, Math.max(1, block.level))
      parts.push(`<h${lvl}>${escapeHtml(block.text)}</h${lvl}>`)
    } else if (block.kind === 'paragraph') {
      const inner = block.runs
        .map((r) => {
          let s = escapeHtml(r.text).replace(/\n/g, '<br/>')
          if (r.bold) s = `<strong>${s}</strong>`
          if (r.italic) s = `<em>${s}</em>`
          return s
        })
        .join('')
      parts.push(`<p>${inner}</p>`)
    } else if (block.kind === 'table') {
      const rowsHtml = block.rows
        .map((row, rowIdx) => {
          const tag = rowIdx === 0 ? 'th' : 'td'
          return `<tr>${row.map((cell) => `<${tag}>${escapeHtml(cell)}</${tag}>`).join('')}</tr>`
        })
        .join('')
      parts.push(`<table>${rowsHtml}</table>`)
    }
  }
  closeList()
  return parts.join('\n')
}

export async function parseDocxBytes(
  bytes: Uint8Array,
  extHint?: string | null
): Promise<DocxPreviewResult> {
  const ext = (extHint ?? '').toLowerCase()
  const decoder = new TextDecoder('utf-8', { fatal: false })

  if (ext === 'rtf' || decoder.decode(bytes.subarray(0, 8)).startsWith('{\\rtf')) {
    const plainText = stripRtfToText(decoder.decode(bytes))
    const blocks: DocxBlock[] = plainText
      .split(/\n+/)
      .filter(Boolean)
      .map((line) => ({ kind: 'paragraph', runs: [{ text: line }] }))
    return {
      isLegacyBinary: false,
      blocks,
      plainText,
      html: buildDocxHtml(blocks),
      legacySnippetLines: []
    }
  }

  if (isOle2CompoundFile(bytes)) {
    const lines = extractReadableBinaryLines(bytes, 50)
    return {
      isLegacyBinary: true,
      blocks: [],
      plainText: lines.join('\n'),
      html: '',
      legacySnippetLines: lines
    }
  }

  const entries = await extractZipEntries(bytes)
  const docEntry = entries.get('word/document.xml') ?? entries.get('content.xml')
  if (!docEntry) {
    throw new Error('Could not find document XML inside Word archive.')
  }

  const xml = decoder.decode(docEntry)

  // Handle ODT content.xml cleanly if present
  if (entries.has('content.xml') && !entries.has('word/document.xml')) {
    const blocks: DocxBlock[] = []
    const textLines: string[] = []
    const odtRe = /<text:(h|p)\b([^>]*)>([\s\S]*?)<\/text:\1>/g
    let match: RegExpExecArray | null
    while ((match = odtRe.exec(xml)) !== null) {
      const text = decodeXmlEntities((match[3] ?? '').replace(/<[^>]+>/g, '')).trim()
      if (!text) continue
      textLines.push(text)
      if (match[1] === 'h') {
        const lvlMatch = /text:outline-level="(\d+)"/.exec(match[2] ?? '')
        blocks.push({ kind: 'heading', level: Number(lvlMatch?.[1] ?? 1), text })
      } else {
        blocks.push({ kind: 'paragraph', runs: [{ text }] })
      }
    }
    return {
      isLegacyBinary: false,
      blocks,
      plainText: textLines.join('\n\n'),
      html: buildDocxHtml(blocks),
      legacySnippetLines: []
    }
  }

  const bodyXml = /<w:body\b[^>]*>([\s\S]*)<\/w:body>/.exec(xml)?.[1] ?? xml
  const blocks: DocxBlock[] = []
  const plainParts: string[] = []

  // Top-level token walk over <w:tbl> and <w:p> without double-counting table paragraphs
  let cursor = 0
  while (cursor < bodyXml.length) {
    const nextTbl = bodyXml.indexOf('<w:tbl', cursor)
    const nextP = bodyXml.indexOf('<w:p', cursor)
    const validTbl =
      nextTbl >= 0 && (bodyXml[nextTbl + 6] === '>' || bodyXml[nextTbl + 6] === ' ')
    const validP = nextP >= 0 && (bodyXml[nextP + 4] === '>' || bodyXml[nextP + 4] === ' ')

    if (!validTbl && !validP) {
      // Advance past false prefix match if any
      const candidate = [nextTbl, nextP].filter((n) => n >= 0)
      if (candidate.length === 0) break
      cursor = Math.min(...candidate) + 1
      continue
    }

    if (validTbl && (!validP || nextTbl < nextP)) {
      const closeTbl = bodyXml.indexOf('</w:tbl>', nextTbl)
      if (closeTbl < 0) break
      const tblXml = bodyXml.slice(nextTbl, closeTbl + 8)
      const rows: string[][] = []
      const trRe = /<w:tr\b[^>]*>([\s\S]*?)<\/w:tr>/g
      let trMatch: RegExpExecArray | null
      while ((trMatch = trRe.exec(tblXml)) !== null) {
        const rowCells: string[] = []
        const tcRe = /<w:tc\b[^>]*>([\s\S]*?)<\/w:tc>/g
        let tcMatch: RegExpExecArray | null
        while ((tcMatch = tcRe.exec(trMatch[1] ?? '')) !== null) {
          const cellParas: string[] = []
          const pRe = /<w:p\b[^>]*>([\s\S]*?)<\/w:p>/g
          let pMatch: RegExpExecArray | null
          while ((pMatch = pRe.exec(tcMatch[1] ?? '')) !== null) {
            const cellText = parseWordParagraphRuns(pMatch[1] ?? '')
              .map((r) => r.text)
              .join('')
              .trim()
            if (cellText) cellParas.push(cellText)
          }
          rowCells.push(cellParas.join(' '))
        }
        if (rowCells.length > 0) rows.push(rowCells)
      }
      if (rows.length > 0) {
        blocks.push({ kind: 'table', rows })
        plainParts.push(rows.map((r) => r.join('\t')).join('\n'))
      }
      cursor = closeTbl + 8
      continue
    }

    const closeP = bodyXml.indexOf('</w:p>', nextP)
    if (closeP < 0) break
    const pXml = bodyXml.slice(nextP, closeP + 6)
    const pPr = /<w:pPr\b[^>]*>([\s\S]*?)<\/w:pPr>/.exec(pXml)?.[1] ?? ''
    const styleVal = /<w:pStyle\b[^>]*w:val="([^"]+)"/i.exec(pPr)?.[1] ?? ''
    const isList = /<w:numPr\b/.test(pPr)
    const runs = parseWordParagraphRuns(pXml)
    const fullText = runs.map((r) => r.text).join('').trim()

    if (fullText) {
      plainParts.push(fullText)
      const headingMatch = /^(?:heading|h)\s*([1-6])$/i.exec(styleVal)
      if (headingMatch) {
        blocks.push({
          kind: 'heading',
          level: Number.parseInt(headingMatch[1]!, 10),
          text: fullText
        })
      } else if (/^title$/i.test(styleVal)) {
        blocks.push({ kind: 'heading', level: 1, text: fullText })
      } else if (/^subtitle$/i.test(styleVal)) {
        blocks.push({ kind: 'heading', level: 2, text: fullText })
      } else if (isList) {
        blocks.push({ kind: 'list_item', text: fullText })
      } else {
        blocks.push({ kind: 'paragraph', runs })
      }
    }
    cursor = closeP + 6
  }

  return {
    isLegacyBinary: false,
    blocks,
    plainText: plainParts.join('\n\n'),
    html: buildDocxHtml(blocks),
    legacySnippetLines: []
  }
}

function colLettersToIndex(letters: string): number {
  let idx = 0
  const upper = letters.toUpperCase()
  for (let i = 0; i < upper.length; i += 1) {
    idx = idx * 26 + (upper.charCodeAt(i) - 64)
  }
  return idx - 1
}

function sheetToTsv(rows: string[][]): string {
  return rows.map((row) => row.join('\t')).join('\n')
}

function sheetToHtmlTable(rows: string[][]): string {
  const trs = rows
    .map((row, idx) => {
      const tag = idx === 0 ? 'th' : 'td'
      return `<tr>${row.map((cell) => `<${tag}>${escapeHtml(cell)}</${tag}>`).join('')}</tr>`
    })
    .join('')
  return `<table>${trs}</table>`
}

export async function parseXlsxBytes(bytes: Uint8Array): Promise<XlsxPreviewResult> {
  if (isOle2CompoundFile(bytes)) {
    const lines = extractReadableBinaryLines(bytes, 50)
    return {
      isLegacyBinary: true,
      sheets: [],
      plainText: lines.join('\n'),
      legacySnippetLines: lines
    }
  }

  const decoder = new TextDecoder('utf-8', { fatal: false })
  const entries = await extractZipEntries(bytes)

  // Parse sharedStrings.xml
  const sharedStrings: string[] = []
  const sstEntry = entries.get('xl/sharedStrings.xml')
  if (sstEntry) {
    const sstXml = decoder.decode(sstEntry)
    const siRe = /<si\b[^>]*>([\s\S]*?)<\/si>/g
    let siMatch: RegExpExecArray | null
    while ((siMatch = siRe.exec(sstXml)) !== null) {
      const tRe = /<t\b[^>]*>([\s\S]*?)<\/t>/g
      let text = ''
      let tMatch: RegExpExecArray | null
      while ((tMatch = tRe.exec(siMatch[1] ?? '')) !== null) {
        text += decodeXmlEntities(tMatch[1] ?? '')
      }
      sharedStrings.push(text)
    }
  }

  // Parse workbook.xml + rels for real sheet names & target paths
  const relTargets = new Map<string, string>()
  const relsEntry = entries.get('xl/_rels/workbook.xml.rels')
  if (relsEntry) {
    const relsXml = decoder.decode(relsEntry)
    const relRe = /<Relationship\b([^>]*)\/?>(?:<\/Relationship>)?/g
    let relMatch: RegExpExecArray | null
    while ((relMatch = relRe.exec(relsXml)) !== null) {
      const attrs = relMatch[1] ?? ''
      const id = /\bId="([^"]+)"/.exec(attrs)?.[1]
      const target = /\bTarget="([^"]+)"/.exec(attrs)?.[1]
      if (id && target) {
        const norm = target.startsWith('/') ? target.slice(1) : `xl/${target.replace(/^\.\//, '')}`
        relTargets.set(id, norm)
      }
    }
  }

  const sheetSpecs: Array<{ name: string; path: string }> = []
  const wbEntry = entries.get('xl/workbook.xml')
  if (wbEntry) {
    const wbXml = decoder.decode(wbEntry)
    const sheetRe = /<sheet\b([^>]*)\/?>(?:<\/sheet>)?/g
    let sMatch: RegExpExecArray | null
    let fallbackNum = 1
    while ((sMatch = sheetRe.exec(wbXml)) !== null) {
      const attrs = sMatch[1] ?? ''
      const name = decodeXmlEntities(/\bname="([^"]+)"/.exec(attrs)?.[1] ?? `Sheet ${fallbackNum}`)
      const rId = /\br:id="([^"]+)"/.exec(attrs)?.[1]
      const resolvedPath =
        (rId ? relTargets.get(rId) : undefined) ?? `xl/worksheets/sheet${fallbackNum}.xml`
      sheetSpecs.push({ name, path: resolvedPath })
      fallbackNum += 1
    }
  }

  if (sheetSpecs.length === 0) {
    const sheetKeys = [...entries.keys()]
      .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    sheetKeys.forEach((key, idx) => {
      sheetSpecs.push({ name: `Sheet ${idx + 1}`, path: key })
    })
  }

  const MAX_RENDER_ROWS = 500
  const MAX_RENDER_COLS = 60
  const sheets: XlsxSheetData[] = []

  for (const spec of sheetSpecs) {
    const entry = entries.get(spec.path)
    if (!entry) continue
    const xml = decoder.decode(entry)
    const rowRe = /<row\b([^>]*)>([\s\S]*?)<\/row>/g
    const parsedRows: string[][] = []
    let totalRows = 0
    let maxCols = 0

    let rowMatch: RegExpExecArray | null
    while ((rowMatch = rowRe.exec(xml)) !== null) {
      totalRows += 1
      if (parsedRows.length >= MAX_RENDER_ROWS) continue

      const rowBody = rowMatch[2] ?? ''
      const cells = new Map<number, string>()
      const cellRe = /<c\b([^>]*)>([\s\S]*?)<\/c>/g
      let cellMatch: RegExpExecArray | null
      let sequentialCol = 0

      while ((cellMatch = cellRe.exec(rowBody)) !== null) {
        const attrs = cellMatch[1] ?? ''
        const body = cellMatch[2] ?? ''
        const ref = /\br="([A-Za-z]+)\d+"/.exec(attrs)?.[1]
        const colIdx = ref ? colLettersToIndex(ref) : sequentialCol
        sequentialCol = colIdx + 1
        if (colIdx >= MAX_RENDER_COLS) continue

        const cellType = /\bt="([^"]+)"/.exec(attrs)?.[1] ?? ''
        let val = ''
        if (cellType === 's') {
          const v = /<v\b[^>]*>([^<]*)<\/v>/.exec(body)?.[1] ?? ''
          const idx = Number.parseInt(v.trim(), 10)
          val = Number.isFinite(idx) ? (sharedStrings[idx] ?? '') : ''
        } else if (cellType === 'inlineStr') {
          const tMatches = [...body.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)]
          val = tMatches.map((m) => decodeXmlEntities(m[1] ?? '')).join('')
        } else if (cellType === 'b') {
          const v = /<v\b[^>]*>([^<]*)<\/v>/.exec(body)?.[1]?.trim()
          val = v === '1' ? 'TRUE' : 'FALSE'
        } else {
          const v = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(body)?.[1]
          val = v !== undefined ? decodeXmlEntities(v) : ''
        }

        cells.set(colIdx, val)
        if (colIdx + 1 > maxCols) maxCols = colIdx + 1
      }

      if (cells.size > 0) {
        const rowArr: string[] = new Array(Math.max(1, maxCols)).fill('')
        for (const [cIdx, val] of cells.entries()) {
          if (cIdx < rowArr.length) rowArr[cIdx] = val
          else {
            while (rowArr.length < cIdx) rowArr.push('')
            rowArr.push(val)
          }
        }
        parsedRows.push(rowArr)
      } else {
        parsedRows.push([])
      }
    }

    // Pad all rows evenly to maxCols
    const normalizedRows = parsedRows.map((r) => {
      if (r.length >= maxCols) return r
      return [...r, ...new Array<string>(maxCols - r.length).fill('')]
    })

    sheets.push({
      name: spec.name,
      rows: normalizedRows,
      totalRows,
      totalCols: maxCols
    })
  }

  const plainText = sheets
    .map((s) => `--- ${s.name} ---\n${sheetToTsv(s.rows)}`)
    .join('\n\n')

  return {
    isLegacyBinary: false,
    sheets,
    plainText,
    legacySnippetLines: []
  }
}

export async function parsePptxBytes(bytes: Uint8Array): Promise<PptxPreviewResult> {
  if (isOle2CompoundFile(bytes)) {
    const lines = extractReadableBinaryLines(bytes, 50)
    return {
      isLegacyBinary: true,
      slides: [],
      plainText: lines.join('\n'),
      legacySnippetLines: lines
    }
  }

  const decoder = new TextDecoder('utf-8', { fatal: false })
  const entries = await extractZipEntries(bytes)

  const slideKeys = [...entries.keys()]
    .filter((k) => /^ppt\/slides\/slide\d+\.xml$/i.test(k))
    .sort((a, b) => {
      const numA = Number.parseInt(/slide(\d+)\.xml/i.exec(a)?.[1] ?? '0', 10)
      const numB = Number.parseInt(/slide(\d+)\.xml/i.exec(b)?.[1] ?? '0', 10)
      return numA - numB
    })

  const slides: PptxSlideData[] = []

  for (let i = 0; i < slideKeys.length; i += 1) {
    const key = slideKeys[i]!
    const slideNum = Number.parseInt(/slide(\d+)\.xml/i.exec(key)?.[1] ?? String(i + 1), 10)
    const entry = entries.get(key)
    if (!entry) continue
    const xml = decoder.decode(entry)

    let title = ''
    const bullets: string[] = []
    const tables: string[][][] = []

    // Shapes (<p:sp>) inside slide tree
    const spRe = /<p:sp\b[^>]*>([\s\S]*?)<\/p:sp>/g
    let spMatch: RegExpExecArray | null
    while ((spMatch = spRe.exec(xml)) !== null) {
      const spXml = spMatch[1] ?? ''
      const phType = /<p:ph\b[^>]*type="([^"]+)"/.exec(spXml)?.[1]?.toLowerCase() ?? ''
      const isTitleShape = phType === 'title' || phType === 'ctrtitle'
      const pRe = /<a:p\b[^>]*>([\s\S]*?)<\/a:p>/g
      let pMatch: RegExpExecArray | null
      while ((pMatch = pRe.exec(spXml)) !== null) {
        const tMatches = [...(pMatch[1] ?? '').matchAll(/<a:t\b[^>]*>([\s\S]*?)<\/a:t>/g)]
        const line = tMatches.map((m) => decodeXmlEntities(m[1] ?? '')).join('').trim()
        if (!line) continue
        if (isTitleShape && !title) {
          title = line
        } else {
          bullets.push(line)
        }
      }
    }

    // Tables (<a:tbl>) inside slide graphic frames
    const tblRe = /<a:tbl\b[^>]*>([\s\S]*?)<\/a:tbl>/g
    let tblMatch: RegExpExecArray | null
    while ((tblMatch = tblRe.exec(xml)) !== null) {
      const rows: string[][] = []
      const trRe = /<a:tr\b[^>]*>([\s\S]*?)<\/a:tr>/g
      let trMatch: RegExpExecArray | null
      while ((trMatch = trRe.exec(tblMatch[1] ?? '')) !== null) {
        const rowCells: string[] = []
        const tcRe = /<a:tc\b[^>]*>([\s\S]*?)<\/a:tc>/g
        let tcMatch: RegExpExecArray | null
        while ((tcMatch = tcRe.exec(trMatch[1] ?? '')) !== null) {
          const tMatches = [...(tcMatch[1] ?? '').matchAll(/<a:t\b[^>]*>([\s\S]*?)<\/a:t>/g)]
          rowCells.push(tMatches.map((m) => decodeXmlEntities(m[1] ?? '')).join('').trim())
        }
        if (rowCells.length > 0) rows.push(rowCells)
      }
      if (rows.length > 0) tables.push(rows)
    }

    // Speaker notes if present
    let notes = ''
    const notesEntry = entries.get(`ppt/notesSlides/notesSlide${slideNum}.xml`)
    if (notesEntry) {
      const notesXml = decoder.decode(notesEntry)
      const noteTexts = [...notesXml.matchAll(/<a:t\b[^>]*>([\s\S]*?)<\/a:t>/g)]
        .map((m) => decodeXmlEntities(m[1] ?? '').trim())
        .filter((t) => t && t !== String(slideNum))
      notes = noteTexts.join(' ')
    }

    slides.push({
      index: slideNum,
      title: title || `Slide ${slideNum}`,
      bullets,
      tables,
      notes
    })
  }

  const plainText = slides
    .map((s) => {
      const lines = [`Slide ${s.index}: ${s.title}`, ...s.bullets.map((b) => `- ${b}`)]
      for (const tbl of s.tables) {
        lines.push(tbl.map((r) => r.join('\t')).join('\n'))
      }
      if (s.notes) lines.push(`Notes: ${s.notes}`)
      return lines.join('\n')
    })
    .join('\n\n')

  return {
    isLegacyBinary: false,
    slides,
    plainText,
    legacySnippetLines: []
  }
}

export function parseDelimitedText(
  text: string,
  hintExt?: string | null
): CsvPreviewResult {
  const firstLine = text.split(/\r?\n/)[0] ?? ''
  let delimiter: ',' | '\t' | ';' = ','
  if (hintExt?.toLowerCase() === 'tsv') {
    delimiter = '\t'
  } else {
    const tabCount = (firstLine.match(/\t/g) ?? []).length
    const commaCount = (firstLine.match(/,/g) ?? []).length
    const semiCount = (firstLine.match(/;/g) ?? []).length
    if (tabCount > commaCount && tabCount >= semiCount) delimiter = '\t'
    else if (semiCount > commaCount && semiCount > tabCount) delimiter = ';'
  }

  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let inQuotes = false
  const MAX_ROWS = 500

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]!
    const next = text[i + 1]

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"'
        i += 1
      } else if (ch === '"') {
        inQuotes = false
      } else {
        cell += ch
      }
      continue
    }

    if (ch === '"') {
      inQuotes = true
    } else if (ch === delimiter) {
      row.push(cell)
      cell = ''
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && next === '\n') i += 1
      row.push(cell)
      if (row.some((c) => c.length > 0)) {
        rows.push(row)
      }
      row = []
      cell = ''
      if (rows.length >= MAX_ROWS) break
    } else {
      cell += ch
    }
  }

  if (rows.length < MAX_ROWS && (cell.length > 0 || row.length > 0)) {
    row.push(cell)
    if (row.some((c) => c.length > 0)) {
      rows.push(row)
    }
  }

  const totalCols = rows.reduce((max, r) => Math.max(max, r.length), 0)
  const padded = rows.map((r) =>
    r.length < totalCols ? [...r, ...new Array<string>(totalCols - r.length).fill('')] : r
  )

  return {
    delimiter,
    rows: padded,
    totalRows: padded.length,
    totalCols,
    tsv: sheetToTsv(padded),
    htmlTable: sheetToHtmlTable(padded)
  }
}

export function extractBestEffortPdfText(bytes: Uint8Array): string {
  const raw = new TextDecoder('latin1').decode(bytes)
  const extracted: string[] = []
  const tjRe = /\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj/g
  let match: RegExpExecArray | null
  while ((match = tjRe.exec(raw)) !== null && extracted.length < 400) {
    const txt = (match[1] ?? '')
      .replace(/\\n/g, '\n')
      .replace(/\\r/g, '')
      .replace(/\\t/g, ' ')
      .replace(/\\\(/g, '(')
      .replace(/\\\)/g, ')')
      .replace(/\\\\/g, '\\')
      .trim()
    if (txt) extracted.push(txt)
  }
  return extracted.join(' ').replace(/\s+/g, ' ').trim()
}

export { sheetToHtmlTable, sheetToTsv }
