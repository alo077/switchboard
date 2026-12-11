import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js'

const server = new Server(
  { name: 'mock-tools', version: '1.0.0' },
  { capabilities: { tools: {} } }
)

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'math_add',
        description: 'Adds two numbers a and b',
        inputSchema: {
          type: 'object',
          properties: {
            a: { type: 'number' },
            b: { type: 'number' }
          },
          required: ['a', 'b']
        }
      },
      {
        name: 'echo_upper',
        description: 'Echoes text in uppercase',
        inputSchema: {
          type: 'object',
          properties: {
            text: { type: 'string' }
          },
          required: ['text']
        }
      }
    ]
  }
})

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params
  if (name === 'math_add') {
    const a = Number(args?.a ?? 0)
    const b = Number(args?.b ?? 0)
    return {
      content: [{ type: 'text', text: String(a + b) }]
    }
  }
  if (name === 'echo_upper') {
    const text = String(args?.text ?? '')
    return {
      content: [{ type: 'text', text: text.toUpperCase() }]
    }
  }
  return {
    isError: true,
    content: [{ type: 'text', text: `Unknown tool: ${name}` }]
  }
})

const transport = new StdioServerTransport()
await server.connect(transport)
