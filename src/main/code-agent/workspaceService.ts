import { execFile, spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  unlinkSync,
  writeFileSync
} from 'node:fs'
import { dirname, isAbsolute, relative, resolve } from 'node:path'
import { promisify } from 'node:util'
import type {
  CodeCommandResult,
  CodeFileChange,
  McpToolInfo,
  WorkspaceFileNode
} from '@shared/types'
import { computeLineDiff } from './diffEngine'

const execFileAsync = promisify(execFile)

const IGNORED_DIRS = new Set([
  'node_modules',
  '.git',
  'out',
  'dist',
  '.vite',
  '.next',
  'target',
  '__pycache__',
  'build'
])

const MAX_READ_BYTES = 64 * 1024
const MAX_SEARCH_FILE_BYTES = 512 * 1024
const MAX_CMD_OUTPUT_BYTES = 64 * 1024

interface StoredFileChange extends CodeFileChange {
  beforeContent: string | null
  afterContent: string
}

export function resolveSafePath(
  workspaceRoot: string,
  inputPath: string
): { absolutePath: string; relativePath: string } {
  if (!workspaceRoot || !workspaceRoot.trim()) {
    throw new Error('Workspace path is required')
  }
  if (inputPath.includes('\0')) {
    throw new Error('Invalid null byte in path')
  }

  const resolvedRoot = resolve(workspaceRoot)
  const cleanedInput = inputPath.trim() || '.'
  const candidate = isAbsolute(cleanedInput)
    ? resolve(cleanedInput)
    : resolve(resolvedRoot, cleanedInput)

  const rel = relative(resolvedRoot, candidate)
  if (rel.startsWith('..') || isAbsolute(rel)) {
    throw new Error(`Path escapes workspace root: ${inputPath}`)
  }

  return {
    absolutePath: candidate,
    relativePath: rel ? rel.replace(/\\/g, '/') : '.'
  }
}

export class CodeAgentService {
  private readonly changes = new Map<string, StoredFileChange>()

  private async getGitStatusMap(workspaceRoot: string): Promise<Map<string, string>> {
    const statusMap = new Map<string, string>()
    try {
      const { stdout } = await execFileAsync('git', ['status', '--porcelain'], {
        cwd: workspaceRoot,
        timeout: 2000,
        windowsHide: true
      })
      for (const rawLine of stdout.split(/\r?\n/)) {
        if (rawLine.length < 4) continue
        const code = rawLine.slice(0, 2).trim() || 'M'
        let filePath = rawLine.slice(3).trim()
        if (filePath.includes(' -> ')) {
          filePath = filePath.split(' -> ').pop()!.trim()
        }
        statusMap.set(filePath.replace(/\\/g, '/'), code)
      }
    } catch {
      // Non-git folders or missing git binary are fine
    }
    return statusMap
  }

  async listTree(workspaceRoot: string, maxDepth = 4): Promise<WorkspaceFileNode[]> {
    const resolvedRoot = resolve(workspaceRoot)
    if (!existsSync(resolvedRoot)) {
      throw new Error(`Workspace folder does not exist: ${workspaceRoot}`)
    }
    const gitMap = await this.getGitStatusMap(resolvedRoot)

    const walk = (dir: string, relBase: string, depth: number): WorkspaceFileNode[] => {
      if (depth > maxDepth) return []
      let entries
      try {
        entries = readdirSync(dir, { withFileTypes: true })
      } catch {
        return []
      }

      entries.sort((a, b) => {
        if (a.isDirectory() && !b.isDirectory()) return -1
        if (!a.isDirectory() && b.isDirectory()) return 1
        return a.name.localeCompare(b.name)
      })

      const nodes: WorkspaceFileNode[] = []
      for (const entry of entries) {
        if (entry.isDirectory()) {
          if (IGNORED_DIRS.has(entry.name)) continue
          const relPath = relBase ? `${relBase}/${entry.name}` : entry.name
          const children = walk(resolve(dir, entry.name), relPath, depth + 1)
          nodes.push({
            name: entry.name,
            relativePath: relPath,
            kind: 'directory',
            gitStatus: null,
            children
          })
        } else if (entry.isFile()) {
          const relPath = relBase ? `${relBase}/${entry.name}` : entry.name
          nodes.push({
            name: entry.name,
            relativePath: relPath,
            kind: 'file',
            gitStatus: gitMap.get(relPath) ?? null
          })
        }
      }
      return nodes
    }

    return walk(resolvedRoot, '', 0)
  }

  listFlatFiles(workspaceRoot: string, maxFiles = 200): string[] {
    const resolvedRoot = resolve(workspaceRoot)
    const files: string[] = []

    const walk = (dir: string, relBase: string): void => {
      if (files.length >= maxFiles) return
      let entries
      try {
        entries = readdirSync(dir, { withFileTypes: true })
      } catch {
        return
      }
      for (const entry of entries) {
        if (files.length >= maxFiles) break
        if (entry.isDirectory()) {
          if (IGNORED_DIRS.has(entry.name)) continue
          walk(resolve(dir, entry.name), relBase ? `${relBase}/${entry.name}` : entry.name)
        } else if (entry.isFile()) {
          files.push(relBase ? `${relBase}/${entry.name}` : entry.name)
        }
      }
    }

    walk(resolvedRoot, '')
    return files
  }

  readFile(
    workspaceRoot: string,
    relPath: string,
    startLine?: number,
    endLine?: number
  ): { relativePath: string; content: string; truncated: boolean } {
    const { absolutePath, relativePath } = resolveSafePath(workspaceRoot, relPath)
    if (!existsSync(absolutePath)) {
      throw new Error(`File not found: ${relativePath}`)
    }
    const st = statSync(absolutePath)
    if (!st.isFile()) {
      throw new Error(`Not a file: ${relativePath}`)
    }

    const rawBuffer = readFileSync(absolutePath)
    let truncated = false
    let slice = rawBuffer
    if (rawBuffer.length > MAX_READ_BYTES) {
      slice = rawBuffer.subarray(0, MAX_READ_BYTES)
      truncated = true
    }

    let text = slice.toString('utf-8')
    if (startLine !== undefined || endLine !== undefined) {
      const lines = text.split(/\r?\n/)
      const start = Math.max(1, startLine ?? 1)
      const end = Math.min(lines.length, endLine ?? lines.length)
      text = lines
        .slice(start - 1, end)
        .map((line, idx) => `${start + idx}: ${line}`)
        .join('\n')
    }

    return { relativePath, content: text, truncated }
  }

  searchFiles(
    workspaceRoot: string,
    query: string,
    extensionFilter?: string
  ): Array<{ relativePath: string; line: number; text: string }> {
    const q = query.trim().toLowerCase()
    if (!q) return []
    const ext = extensionFilter?.trim().toLowerCase()
    const resolvedRoot = resolve(workspaceRoot)
    const hits: Array<{ relativePath: string; line: number; text: string }> = []

    const walk = (dir: string, relBase: string): void => {
      if (hits.length >= 50) return
      let entries
      try {
        entries = readdirSync(dir, { withFileTypes: true })
      } catch {
        return
      }
      for (const entry of entries) {
        if (hits.length >= 50) break
        const full = resolve(dir, entry.name)
        const rel = relBase ? `${relBase}/${entry.name}` : entry.name
        if (entry.isDirectory()) {
          if (!IGNORED_DIRS.has(entry.name)) {
            walk(full, rel)
          }
        } else if (entry.isFile()) {
          if (ext && !entry.name.toLowerCase().endsWith(ext)) continue
          try {
            const st = statSync(full)
            if (st.size > MAX_SEARCH_FILE_BYTES) continue
            const content = readFileSync(full, 'utf-8')
            if (content.includes('\0')) continue
            const lines = content.split(/\r?\n/)
            for (let idx = 0; idx < lines.length; idx++) {
              if (hits.length >= 50) break
              const lineText = lines[idx]!
              if (lineText.toLowerCase().includes(q)) {
                hits.push({
                  relativePath: rel,
                  line: idx + 1,
                  text: lineText.trim().slice(0, 180)
                })
              }
            }
          } catch {
            // skip unreadable files
          }
        }
      }
    }

    walk(resolvedRoot, '')
    return hits
  }

  writeFileWithSnapshot(params: {
    threadId: string
    workspaceRoot: string
    relPath: string
    content: string
    authoredByModel: string | null
  }): CodeFileChange {
    const { absolutePath, relativePath } = resolveSafePath(params.workspaceRoot, params.relPath)
    const existedBefore = existsSync(absolutePath)
    const beforeContent = existedBefore ? readFileSync(absolutePath, 'utf-8') : null

    mkdirSync(dirname(absolutePath), { recursive: true })
    writeFileSync(absolutePath, params.content, 'utf-8')

    const { diffLines, addedCount, removedCount } = computeLineDiff(
      beforeContent ?? '',
      params.content
    )

    const change: StoredFileChange = {
      id: randomUUID(),
      threadId: params.threadId,
      workspacePath: resolve(params.workspaceRoot),
      relativePath,
      existedBefore,
      diffLines,
      addedCount,
      removedCount,
      authoredByModel: params.authoredByModel,
      createdAt: Date.now(),
      undone: false,
      beforeContent,
      afterContent: params.content
    }
    this.changes.set(change.id, change)

    return this.stripInternal(change)
  }

  editFileWithSnapshot(params: {
    threadId: string
    workspaceRoot: string
    relPath: string
    target: string
    replacement: string
    authoredByModel: string | null
  }): CodeFileChange {
    const { absolutePath, relativePath } = resolveSafePath(params.workspaceRoot, params.relPath)
    if (!existsSync(absolutePath)) {
      throw new Error(`Cannot edit missing file: ${relativePath}`)
    }
    const beforeContent = readFileSync(absolutePath, 'utf-8')
    if (!params.target || !beforeContent.includes(params.target)) {
      throw new Error(`Target snippet not found in ${relativePath}`)
    }

    const afterContent = beforeContent.replace(params.target, params.replacement)
    writeFileSync(absolutePath, afterContent, 'utf-8')

    const { diffLines, addedCount, removedCount } = computeLineDiff(beforeContent, afterContent)
    const change: StoredFileChange = {
      id: randomUUID(),
      threadId: params.threadId,
      workspacePath: resolve(params.workspaceRoot),
      relativePath,
      existedBefore: true,
      diffLines,
      addedCount,
      removedCount,
      authoredByModel: params.authoredByModel,
      createdAt: Date.now(),
      undone: false,
      beforeContent,
      afterContent
    }
    this.changes.set(change.id, change)

    return this.stripInternal(change)
  }

  undoChange(changeId: string): { ok: boolean; change: CodeFileChange | null } {
    const stored = this.changes.get(changeId)
    if (!stored) {
      return { ok: false, change: null }
    }
    if (stored.undone) {
      return { ok: true, change: this.stripInternal(stored) }
    }

    const { absolutePath } = resolveSafePath(stored.workspacePath, stored.relativePath)
    if (stored.existedBefore && stored.beforeContent !== null) {
      mkdirSync(dirname(absolutePath), { recursive: true })
      writeFileSync(absolutePath, stored.beforeContent, 'utf-8')
    } else if (!stored.existedBefore && existsSync(absolutePath)) {
      unlinkSync(absolutePath)
    }

    stored.undone = true
    return { ok: true, change: this.stripInternal(stored) }
  }

  listChanges(threadId: string): CodeFileChange[] {
    return [...this.changes.values()]
      .filter((c) => c.threadId === threadId)
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((c) => this.stripInternal(c))
  }

  private stripInternal(change: StoredFileChange): CodeFileChange {
    const { beforeContent: _b, afterContent: _a, ...publicFields } = change
    return publicFields
  }

  async runCommand(
    threadId: string,
    workspaceRoot: string,
    command: string,
    signal?: AbortSignal
  ): Promise<CodeCommandResult> {
    const cwd = resolve(workspaceRoot)
    if (!existsSync(cwd)) {
      throw new Error(`Workspace directory does not exist: ${workspaceRoot}`)
    }
    const cleanCmd = command.trim()
    if (!cleanCmd) {
      throw new Error('Command cannot be empty')
    }

    const started = Date.now()
    const shellCmd = process.platform === 'win32' ? 'powershell.exe' : '/bin/sh'
    const shellArgs =
      process.platform === 'win32'
        ? ['-NoProfile', '-NonInteractive', '-Command', cleanCmd]
        : ['-c', cleanCmd]

    return await new Promise<CodeCommandResult>((resolvePromise) => {
      const child = spawn(shellCmd, shellArgs, {
        cwd,
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true
      })

      let stdout = ''
      let stderr = ''
      let finished = false

      const timer = setTimeout(() => {
        if (!finished) {
          stderr += '\n[Command timed out after 30s]'
          try {
            child.kill()
          } catch {
            // ignore
          }
        }
      }, 30_000)

      const onAbort = (): void => {
        try {
          child.kill()
        } catch {
          // ignore
        }
      }
      signal?.addEventListener('abort', onAbort, { once: true })

      child.stdout?.on('data', (chunk: Buffer | string) => {
        if (stdout.length < MAX_CMD_OUTPUT_BYTES) {
          stdout += chunk.toString()
        }
      })
      child.stderr?.on('data', (chunk: Buffer | string) => {
        if (stderr.length < MAX_CMD_OUTPUT_BYTES) {
          stderr += chunk.toString()
        }
      })

      child.on('close', (code) => {
        finished = true
        clearTimeout(timer)
        signal?.removeEventListener('abort', onAbort)
        resolvePromise({
          id: randomUUID(),
          threadId,
          command: cleanCmd,
          cwd,
          stdout: stdout.slice(0, MAX_CMD_OUTPUT_BYTES),
          stderr: stderr.slice(0, MAX_CMD_OUTPUT_BYTES),
          exitCode: code,
          durationMs: Date.now() - started,
          createdAt: Date.now()
        })
      })

      child.on('error', (err) => {
        finished = true
        clearTimeout(timer)
        signal?.removeEventListener('abort', onAbort)
        resolvePromise({
          id: randomUUID(),
          threadId,
          command: cleanCmd,
          cwd,
          stdout,
          stderr: `${stderr}\n${err.message}`.trim(),
          exitCode: 1,
          durationMs: Date.now() - started,
          createdAt: Date.now()
        })
      })
    })
  }

  expandAtFileMentions(workspaceRoot: string, prompt: string): string {
    const matches = prompt.match(/(?:^|\s)@([A-Za-z0-9_.\-/\\]+)/g)
    if (!matches) return prompt

    const seen = new Set<string>()
    const sections: string[] = []

    for (const raw of matches) {
      const rel = raw.trim().slice(1)
      if (!rel || seen.has(rel)) continue
      seen.add(rel)

      try {
        const read = this.readFile(workspaceRoot, rel)
        sections.push(
          `### @${read.relativePath}\n\`\`\`\n${read.content.slice(0, 16000)}\n\`\`\``
        )
      } catch {
        // Ignore @mentions that aren't valid workspace files
      }
    }

    if (sections.length === 0) return prompt
    return `${prompt}\n\n<attached_workspace_files>\n${sections.join('\n\n')}\n</attached_workspace_files>`
  }

  isMutatingWorkspaceTool(qualifiedName: string): boolean {
    return (
      qualifiedName === 'workspace__write_file' ||
      qualifiedName === 'workspace__edit_file' ||
      qualifiedName === 'workspace__run_command'
    )
  }

  getBuiltInWorkspaceTools(): McpToolInfo[] {
    return [
      {
        serverId: 'workspace',
        serverName: 'Code Workspace',
        name: 'list_files',
        qualifiedName: 'workspace__list_files',
        description: 'List files in the active project workspace',
        inputSchema: { type: 'object', properties: {} }
      },
      {
        serverId: 'workspace',
        serverName: 'Code Workspace',
        name: 'read_file',
        qualifiedName: 'workspace__read_file',
        description: 'Read a file inside the workspace with optional line range',
        inputSchema: {
          type: 'object',
          properties: {
            path: { type: 'string' },
            startLine: { type: 'number' },
            endLine: { type: 'number' }
          },
          required: ['path']
        }
      },
      {
        serverId: 'workspace',
        serverName: 'Code Workspace',
        name: 'search_files',
        qualifiedName: 'workspace__search_files',
        description: 'Search text across workspace files',
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string' },
            extension: { type: 'string' }
          },
          required: ['query']
        }
      },
      {
        serverId: 'workspace',
        serverName: 'Code Workspace',
        name: 'write_file',
        qualifiedName: 'workspace__write_file',
        description: 'Create or overwrite a file in the workspace (creates undo snapshot)',
        inputSchema: {
          type: 'object',
          properties: {
            path: { type: 'string' },
            content: { type: 'string' }
          },
          required: ['path', 'content']
        }
      },
      {
        serverId: 'workspace',
        serverName: 'Code Workspace',
        name: 'edit_file',
        qualifiedName: 'workspace__edit_file',
        description: 'Replace an exact target snippet in an existing workspace file (creates undo snapshot)',
        inputSchema: {
          type: 'object',
          properties: {
            path: { type: 'string' },
            target: { type: 'string' },
            replacement: { type: 'string' }
          },
          required: ['path', 'target', 'replacement']
        }
      },
      {
        serverId: 'workspace',
        serverName: 'Code Workspace',
        name: 'run_command',
        qualifiedName: 'workspace__run_command',
        description: 'Run a shell command inside the workspace root directory',
        inputSchema: {
          type: 'object',
          properties: {
            command: { type: 'string' }
          },
          required: ['command']
        }
      }
    ]
  }
}
