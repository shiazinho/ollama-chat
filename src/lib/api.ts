import type { OllamaModel, WireMessage } from '../types'

async function readError(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { error?: string }
    if (data?.error) return data.error
  } catch {
    /* not JSON */
  }
  return `Request failed (${response.status})`
}

export async function fetchModels(): Promise<OllamaModel[]> {
  let response: Response
  try {
    response = await fetch('/api/models')
  } catch {
    throw new Error('Could not reach the local server. Is it running?')
  }
  if (!response.ok) throw new Error(await readError(response))
  const data = (await response.json()) as { models?: OllamaModel[] }
  return Array.isArray(data.models) ? data.models : []
}

export interface StreamChatOptions {
  model: string
  messages: WireMessage[]
  think?: boolean
  signal: AbortSignal
  onToken: (token: string, kind: 'content' | 'thinking') => void
}

interface OllamaChunk {
  message?: { content?: string; thinking?: string }
  error?: string
  done?: boolean
}

export async function streamChat({
  model,
  messages,
  think,
  signal,
  onToken,
}: StreamChatOptions): Promise<void> {
  let response: Response
  try {
    response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages, think }),
      signal,
    })
  } catch (error) {
    if (signal.aborted) throw error
    throw new Error('Could not reach the local server. Is it running?')
  }

  if (!response.ok) throw new Error(await readError(response))
  if (!response.body) throw new Error('The server returned an empty response.')

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  const handleLine = (line: string): boolean => {
    const trimmed = line.trim()
    if (!trimmed) return false

    let chunk: OllamaChunk
    try {
      chunk = JSON.parse(trimmed) as OllamaChunk
    } catch {
      return false
    }

    if (chunk.error) throw new Error(chunk.error)
    if (chunk.message?.thinking) onToken(chunk.message.thinking, 'thinking')
    if (chunk.message?.content) onToken(chunk.message.content, 'content')
    return Boolean(chunk.done)
  }

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      let newline: number
      while ((newline = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, newline)
        buffer = buffer.slice(newline + 1)
        if (handleLine(line)) return
      }
    }

    buffer += decoder.decode()
    if (handleLine(buffer)) return
    throw new Error('The answer was cut off. Try again.')
  } finally {
    reader.releaseLock()
  }
}
