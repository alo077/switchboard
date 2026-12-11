import { randomUUID } from 'node:crypto'
import type { McpToolInfo } from '@shared/types'

export interface ParsedToolCall {
  id: string
  qualifiedName: string
  args: Record<string, unknown>
}

const TOOL_CALL_REGEX =
  /<switchboard_tool_call\s+([^>]*)>([\s\S]*?)<\/switchboard_tool_call>/gi

function parseToolNameAttr(attrString: string): string | null {
  const match = attrString.match(/\bname\s*=\s*(?:"([^"]*)"|'([^']*)')/i)
  const raw = (match?.[1] ?? match?.[2] ?? '').trim()
  return raw || null
}

export function buildMcpToolsSystemPrompt(tools: McpToolInfo[]): string {
  if (tools.length === 0) return ''

  const toolDescriptions = tools
    .map((tool) => {
      const schemaStr = JSON.stringify(tool.inputSchema ?? { type: 'object', properties: {} })
      return `- ${tool.qualifiedName}: ${tool.description || 'No description'} | schema=${schemaStr}`
    })
    .join('\n')

  return [
    '## Connected MCP Plugin Tools',
    'You may invoke any connected tool below by emitting one or more tags in this exact format:',
    '<switchboard_tool_call name="TOOL_NAME">{"arg": "value"}</switchboard_tool_call>',
    'When you emit tool calls, wait for their results before giving your final answer.',
    toolDescriptions
  ].join('\n')
}

export function parseToolCalls(text: string): {
  cleanedText: string
  toolCalls: ParsedToolCall[]
} {
  const toolCalls: ParsedToolCall[] = []

  let cleanedText = text.replace(
    TOOL_CALL_REGEX,
    (_full, attrRaw: string, bodyRaw: string) => {
      const qualifiedName = parseToolNameAttr(attrRaw)
      if (!qualifiedName) return ''

      let args: Record<string, unknown> = {}
      const trimmedBody = bodyRaw.trim()
      if (trimmedBody) {
        try {
          const parsed = JSON.parse(trimmedBody)
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            args = parsed as Record<string, unknown>
          }
        } catch {
          args = { raw: trimmedBody }
        }
      }

      toolCalls.push({
        id: randomUUID(),
        qualifiedName,
        args
      })
      return ''
    }
  )

  cleanedText = cleanedText.replace(/\n{3,}/g, '\n\n').trim()
  return { cleanedText, toolCalls }
}
