export async function parseSseStream(
  body: ReadableStream<Uint8Array>,
  onData: (data: string) => void
): Promise<void> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let dataLines: string[] = []

  const flushEvent = (): void => {
    if (dataLines.length === 0) return
    const payload = dataLines.join('\n')
    dataLines = []
    if (payload && payload !== '[DONE]') {
      onData(payload)
    }
  }

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split(/\r?\n/)
    buffer = lines.pop() ?? ''

    for (const line of lines) {
      if (line === '') {
        flushEvent()
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trimStart())
      }
      // Ignore comments (:) and event/id fields for standard data-payload parsing
    }
  }

  buffer += decoder.decode()
  if (buffer) {
    for (const line of buffer.split(/\r?\n/)) {
      if (line === '') {
        flushEvent()
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trimStart())
      }
    }
  }
  flushEvent()
}
