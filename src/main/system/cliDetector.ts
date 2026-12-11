import { accessSync, constants, existsSync, statSync } from 'node:fs'
import { delimiter, extname, join } from 'node:path'
import type { DetectedCliInfo } from '@shared/types'

const TARGET_CLIS = ['claude', 'codex', 'gemini', 'copilot', 'gh', 'agy', 'ollama'] as const
const CACHE_TTL_MS = 60_000

const cliPathCache = new Map<string, { path: string | null; checkedAt: number }>()

export function clearCliCache(): void {
  cliPathCache.clear()
}

function isExecutableFile(candidate: string): boolean {
  try {
    if (!existsSync(candidate)) return false
    const st = statSync(candidate)
    if (!st.isFile()) return false
    if (process.platform !== 'win32') {
      accessSync(candidate, constants.X_OK)
    }
    return true
  } catch {
    return false
  }
}

export function findExecutableOnPath(command: string): string | null {
  const trimmed = command.trim()
  if (!trimmed) return null

  const now = Date.now()
  const cached = cliPathCache.get(trimmed)
  if (cached && now - cached.checkedAt < CACHE_TTL_MS) {
    return cached.path
  }

  const rawPath = process.env.PATH || process.env.Path || ''
  const pathDirs = rawPath
    .split(delimiter)
    .map((d) => d.trim().replace(/^"|"$/g, ''))
    .filter(Boolean)

  let found: string | null = null

  if (process.platform === 'win32') {
    const rawExts = (process.env.PATHEXT || '.COM;.EXE;.BAT;.CMD')
      .split(';')
      .map((e) => e.trim())
      .filter(Boolean)
    const cmdExt = extname(trimmed).toLowerCase()
    const suffixes = cmdExt && rawExts.some((e) => e.toLowerCase() === cmdExt) ? [''] : ['', ...rawExts]

    outer: for (const dir of pathDirs) {
      for (const suffix of suffixes) {
        const candidate = join(dir, `${trimmed}${suffix}`)
        if (isExecutableFile(candidate)) {
          found = candidate
          break outer
        }
      }
    }
  } else {
    for (const dir of pathDirs) {
      const candidate = join(dir, trimmed)
      if (isExecutableFile(candidate)) {
        found = candidate
        break
      }
    }
  }

  cliPathCache.set(trimmed, { path: found, checkedAt: now })
  return found
}

export async function detectInstalledClis(): Promise<DetectedCliInfo[]> {
  return TARGET_CLIS.map((name) => {
    const resolved = findExecutableOnPath(name)
    return {
      name,
      installed: Boolean(resolved),
      path: resolved
    }
  })
}
