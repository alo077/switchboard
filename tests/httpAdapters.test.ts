import { describe, expect, it, vi } from 'vitest'
import {
  GITHUB_MODELS_SECRET_KEY,
  GitHubModelsAdapter
} from '../src/main/providers/http/githubModelsAdapter'
import {
  GOOGLE_AI_STUDIO_SECRET_KEY,
  GoogleAiStudioAdapter
} from '../src/main/providers/http/googleAiStudioAdapter'
import { parseSseStream } from '../src/main/providers/http/sseParser'
import { ProviderExecutionError } from '../src/main/providers/types'
import type { SecretStore } from '../src/main/secrets/secretStore'

function createStream(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder()
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const c of chunks) {
        controller.enqueue(encoder.encode(c))
      }
      controller.close()
    }
  })
}

function createSecrets(values: Record<string, string>): SecretStore {
  return {
    getSecret: (key: string) => values[key] ?? null
  } as unknown as SecretStore
}

describe('HTTP Free-Tier Adapters & SSE Parser (Phase 2)', () => {
  it('parses SSE frames across arbitrary chunk splits', async () => {
    const received: string[] = []
    const stream = createStream([
      'data: {"a":',
      '1}\n\n: keepalive\n\ndata: {"b":2}\r\n\r\ndata: [DONE]\n\n'
    ])

    await parseSseStream(stream, (data) => received.push(data))
    expect(received).toEqual(['{"a":1}', '{"b":2}'])
  })

  it('streams GitHub Models tokens + usage and maps HTTP 429 cleanly', async () => {
    const secrets = createSecrets({ [GITHUB_MODELS_SECRET_KEY]: 'ghp_test_token' })
    const sseBody = createStream([
      'data: {"choices":[{"delta":{"content":"Hello "}}]}\n\n',
      'data: {"choices":[{"delta":{"content":"world!"}}]}\n\n',
      'data: {"choices":[],"usage":{"prompt_tokens":12,"completion_tokens":4}}\n\n',
      'data: [DONE]\n\n'
    ])

    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(sseBody, {
        status: 200,
        headers: { 'content-type': 'text/event-stream' }
      })
    )

    const adapter = new GitHubModelsAdapter(secrets, fetchMock as unknown as typeof fetch)
    const deltas: string[] = []
    const result = await adapter.streamTurn(
      {
        threadId: 't1',
        providerId: 'free-github-models',
        modelId: 'openai/gpt-4.1',
        modelKey: 'free-github-models:openai/gpt-4.1',
        systemContext: 'Be concise.',
        recentMessages: [],
        currentPrompt: 'Say hello',
        signal: new AbortController().signal
      },
      (e) => {
        if (e.type === 'delta') deltas.push(e.text)
      }
    )

    expect(deltas.join('')).toBe('Hello world!')
    expect(result.text).toBe('Hello world!')
    expect(result.inputTokens).toBe(12)
    expect(result.outputTokens).toBe(4)

    // Verify 429 maps to ProviderExecutionError with isQuotaError
    const fetch429 = vi.fn().mockResolvedValueOnce(
      new Response('Rate limit exceeded', {
        status: 429,
        headers: { 'retry-after': '30' }
      })
    )
    const adapter429 = new GitHubModelsAdapter(secrets, fetch429 as unknown as typeof fetch)
    await expect(
      adapter429.streamTurn(
        {
          threadId: 't1',
          providerId: 'free-github-models',
          modelId: 'openai/gpt-4.1',
          modelKey: 'free-github-models:openai/gpt-4.1',
          systemContext: '',
          recentMessages: [],
          currentPrompt: 'Hi',
          signal: new AbortController().signal
        },
        () => {}
      )
    ).rejects.toMatchObject({
      name: 'ProviderExecutionError',
      isQuotaError: true,
      httpStatus: 429
    })
  })

  it('streams Google AI Studio responses and maps RESOURCE_EXHAUSTED 429 errors', async () => {
    const secrets = createSecrets({ [GOOGLE_AI_STUDIO_SECRET_KEY]: 'AIza_test_key' })
    const sseBody = createStream([
      'data: {"candidates":[{"content":{"parts":[{"text":"Gemini "}]}}]}\n\n',
      'data: {"candidates":[{"content":{"parts":[{"text":"ready!"}]}}],"usageMetadata":{"promptTokenCount":15,"candidatesTokenCount":3}}\n\n'
    ])

    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(sseBody, {
        status: 200,
        headers: { 'content-type': 'text/event-stream' }
      })
    )

    const adapter = new GoogleAiStudioAdapter(secrets, fetchMock as unknown as typeof fetch)
    const deltas: string[] = []
    const result = await adapter.streamTurn(
      {
        threadId: 't1',
        providerId: 'free-google-aistudio',
        modelId: 'gemini-2.5-flash',
        modelKey: 'free-google-aistudio:gemini-2.5-flash',
        systemContext: 'System prompt',
        recentMessages: [],
        currentPrompt: 'Ping',
        signal: new AbortController().signal
      },
      (e) => {
        if (e.type === 'delta') deltas.push(e.text)
      }
    )

    expect(result.text).toBe('Gemini ready!')
    expect(result.inputTokens).toBe(15)
    expect(result.outputTokens).toBe(3)

    const fetch429 = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ error: { status: 'RESOURCE_EXHAUSTED' } }), {
        status: 429
      })
    )
    const adapter429 = new GoogleAiStudioAdapter(secrets, fetch429 as unknown as typeof fetch)
    try {
      await adapter429.streamTurn(
        {
          threadId: 't1',
          providerId: 'free-google-aistudio',
          modelId: 'gemini-2.5-flash',
          modelKey: 'free-google-aistudio:gemini-2.5-flash',
          systemContext: '',
          recentMessages: [],
          currentPrompt: 'Ping',
          signal: new AbortController().signal
        },
        () => {}
      )
      expect.fail('Expected ProviderExecutionError')
    } catch (err) {
      expect(err).toBeInstanceOf(ProviderExecutionError)
      expect((err as ProviderExecutionError).isQuotaError).toBe(true)
    }
  })

  it('formats image inlineData for Google AI Studio and image_url parts for GitHub Models', async () => {
    const secrets = createSecrets({
      [GOOGLE_AI_STUDIO_SECRET_KEY]: 'AIza_test_key',
      [GITHUB_MODELS_SECRET_KEY]: 'ghp_test_token'
    })

    const googleFetch = vi.fn().mockResolvedValueOnce(
      new Response(createStream(['data: {"candidates":[{"content":{"parts":[{"text":"OK"}]}}]}\n\n']), {
        status: 200,
        headers: { 'content-type': 'text/event-stream' }
      })
    )
    const googleAdapter = new GoogleAiStudioAdapter(secrets, googleFetch as unknown as typeof fetch)
    await googleAdapter.streamTurn(
      {
        threadId: 't-img',
        providerId: 'free-google-aistudio',
        modelId: 'gemini-3.8-flash',
        modelKey: 'free-google-aistudio:gemini-3.8-flash',
        systemContext: '',
        recentMessages: [],
        currentPrompt: 'Analyze this image',
        attachments: [
          {
            id: 'img-1',
            name: 'photo.png',
            mimeType: 'image/png',
            size: 4,
            kind: 'image',
            dataBase64: 'AQID'
          }
        ],
        signal: new AbortController().signal
      },
      () => {}
    )
    const googleBody = JSON.parse(String(googleFetch.mock.calls[0]?.[1]?.body)) as {
      contents: Array<{ parts: Array<Record<string, unknown>> }>
    }
    expect(googleBody.contents[0]?.parts).toContainEqual({
      inlineData: { mimeType: 'image/png', data: 'AQID' }
    })

    const githubFetch = vi.fn().mockResolvedValueOnce(
      new Response(createStream(['data: {"choices":[{"delta":{"content":"OK"}}]}\n\n', 'data: [DONE]\n\n']), {
        status: 200,
        headers: { 'content-type': 'text/event-stream' }
      })
    )
    const githubAdapter = new GitHubModelsAdapter(secrets, githubFetch as unknown as typeof fetch)
    await githubAdapter.streamTurn(
      {
        threadId: 't-img',
        providerId: 'free-github-models',
        modelId: 'openai/gpt-4.1',
        modelKey: 'free-github-models:openai/gpt-4.1',
        systemContext: '',
        recentMessages: [],
        currentPrompt: 'Analyze this image',
        attachments: [
          {
            id: 'img-1',
            name: 'photo.png',
            mimeType: 'image/png',
            size: 4,
            kind: 'image',
            dataBase64: 'AQID'
          }
        ],
        signal: new AbortController().signal
      },
      () => {}
    )
    const githubBody = JSON.parse(String(githubFetch.mock.calls[0]?.[1]?.body)) as {
      messages: Array<{ role: string; content: unknown }>
    }
    expect(githubBody.messages[0]?.content).toEqual([
      { type: 'text', text: 'Analyze this image' },
      { type: 'image_url', image_url: { url: 'data:image/png;base64,AQID' } }
    ])
  })
})
