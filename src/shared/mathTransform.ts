export interface ExtractedMathToken {
  tex: string
  display: boolean
}

export interface PreprocessedMarkdownMath {
  markdown: string
  tokens: ExtractedMathToken[]
}

export const MATH_TOKEN_REGEX = /^@@SWBMATH_(I|D)_(\d+)@@$/

function findClosingUnescapedDollar(input: string, from: number): number {
  for (let k = from; k < input.length; k++) {
    const ch = input[k]
    if (ch === '\\') {
      k += 1
      continue
    }
    if (ch === '\n' || ch === '\r' || ch === '`') {
      return -1
    }
    if (ch === '$') {
      const prev = input[k - 1]
      const next = input[k + 1]
      if (!prev || /\s/.test(prev)) continue
      if (next && /\d/.test(next)) continue
      const inner = input.slice(from, k)
      if (/^\d[\d,.]*\s/.test(inner) && !/[=<>+*/^_{}\\]/.test(inner)) {
        return -1
      }
      return k
    }
  }
  return -1
}

function findClosingDoubleDollar(input: string, from: number): number {
  for (let k = from; k < input.length - 1; k++) {
    if (input[k] === '\\') {
      k += 1
      continue
    }
    if (input[k] === '$' && input[k + 1] === '$') {
      const inner = input.slice(from, k)
      if (/(?:^|[^\\])\$/.test(inner)) {
        return -1
      }
      return k
    }
  }
  return -1
}

function findClosingEscapedPair(
  input: string,
  from: number,
  closeChar: string,
  stopOnBlankLine: boolean
): number {
  for (let k = from; k < input.length - 1; k++) {
    if (stopOnBlankLine && input[k] === '\n' && input[k + 1] === '\n') {
      return -1
    }
    if (input[k] === '\\') {
      if (input[k + 1] === closeChar) {
        return k
      }
      k += 1
    }
  }
  return -1
}

export function preprocessLatexMarkdown(raw: string): PreprocessedMarkdownMath {
  if (!raw) return { markdown: '', tokens: [] }

  const tokens: ExtractedMathToken[] = []
  let out = ''
  let i = 0

  while (i < raw.length) {
    // 1. Preserve fenced code blocks verbatim
    if (raw[i] === '`' && raw[i + 1] === '`' && raw[i + 2] === '`') {
      const atLineStart = i === 0 || raw[i - 1] === '\n'
      if (atLineStart) {
        let fenceLen = 3
        while (raw[i + fenceLen] === '`') fenceLen += 1
        const fenceStr = '`'.repeat(fenceLen)
        const closeIdx = raw.indexOf(`\n${fenceStr}`, i + fenceLen)
        if (closeIdx >= 0) {
          let end = closeIdx + 1 + fenceLen
          while (raw[end] === '`') end += 1
          out += raw.slice(i, end)
          i = end
          continue
        }
        out += raw.slice(i)
        break
      }
    }

    // 2. Preserve inline code spans verbatim
    if (raw[i] === '`') {
      let ticks = 1
      while (raw[i + ticks] === '`') ticks += 1
      const delim = '`'.repeat(ticks)
      let searchFrom = i + ticks
      let matchedEnd = -1
      while (searchFrom < raw.length) {
        const idx = raw.indexOf(delim, searchFrom)
        if (idx < 0) break
        if (raw[idx - 1] !== '`' && raw[idx + ticks] !== '`') {
          matchedEnd = idx + ticks
          break
        }
        searchFrom = idx + 1
      }
      if (matchedEnd > 0) {
        out += raw.slice(i, matchedEnd)
        i = matchedEnd
        continue
      }
    }

    // 3. Preserve escaped pairs except \[ ... \] and \( ... \)
    if (raw[i] === '\\') {
      const next = raw[i + 1]
      if (next === '[') {
        const close = findClosingEscapedPair(raw, i + 2, ']', false)
        if (close > i + 2) {
          const tex = raw.slice(i + 2, close).trim()
          if (tex) {
            const idx = tokens.length
            tokens.push({ tex, display: true })
            out += `\`@@SWBMATH_D_${idx}@@\``
            i = close + 2
            continue
          }
        }
      } else if (next === '(') {
        const close = findClosingEscapedPair(raw, i + 2, ')', true)
        if (close > i + 2) {
          const tex = raw.slice(i + 2, close).trim()
          if (tex) {
            const idx = tokens.length
            tokens.push({ tex, display: false })
            out += `\`@@SWBMATH_I_${idx}@@\``
            i = close + 2
            continue
          }
        }
      } else if (next) {
        out += raw.slice(i, i + 2)
        i += 2
        continue
      }
    }

    // 4. Display math $$...$$
    if (raw[i] === '$' && raw[i + 1] === '$') {
      const close = findClosingDoubleDollar(raw, i + 2)
      if (close > i + 2) {
        const tex = raw.slice(i + 2, close).trim()
        if (tex) {
          const idx = tokens.length
          tokens.push({ tex, display: true })
          out += `\`@@SWBMATH_D_${idx}@@\``
          i = close + 2
          continue
        }
      }
    }

    // 5. Inline math $...$
    if (raw[i] === '$' && raw[i + 1] && !/\s/.test(raw[i + 1]) && raw[i + 1] !== '$') {
      const close = findClosingUnescapedDollar(raw, i + 1)
      if (close > i + 1) {
        const tex = raw.slice(i + 1, close).trim()
        if (tex) {
          const idx = tokens.length
          tokens.push({ tex, display: false })
          out += `\`@@SWBMATH_I_${idx}@@\``
          i = close + 1
          continue
        }
      }
    }

    out += raw[i]
    i += 1
  }

  return { markdown: out, tokens }
}
