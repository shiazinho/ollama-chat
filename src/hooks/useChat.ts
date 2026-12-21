import { useCallback, useEffect, useRef, useState } from 'react'
import { streamChat } from '../lib/api'
import { loadMessages, saveMessages } from '../lib/storage'
import type { ChatMessage, WireMessage } from '../types'

interface GenerationOptions {
  model: string
  think?: boolean
}

const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2)

function toWire(messages: ChatMessage[]): WireMessage[] {
  return messages
    .filter(
      (message) =>
        (message.role === 'user' || message.role === 'assistant') &&
        message.content.trim() !== '' &&
        !message.error,
    )
    .map(({ role, content }) => ({ role, content }))
}

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>(loadMessages)
  const [isStreaming, setIsStreaming] = useState(false)
  const messagesRef = useRef<ChatMessage[]>(messages)
  const abortRef = useRef<AbortController | null>(null)
  const streamingRef = useRef(false)

  // Not on every token: a refresh mid-answer is covered by `pagehide`.
  useEffect(() => {
    if (!isStreaming) saveMessages(messages)
  }, [messages, isStreaming])

  useEffect(() => {
    const save = () => saveMessages(messagesRef.current)
    window.addEventListener('pagehide', save)
    return () => window.removeEventListener('pagehide', save)
  }, [])

  const commit = useCallback(
    (updater: (previous: ChatMessage[]) => ChatMessage[]) => {
      setMessages((previous) => {
        const next = updater(previous)
        messagesRef.current = next
        return next
      })
    },
    [],
  )

  const runStream = useCallback(
    async (
      wire: WireMessage[],
      assistantId: string,
      options: GenerationOptions,
    ) => {
      const controller = new AbortController()
      abortRef.current = controller
      streamingRef.current = true
      setIsStreaming(true)

      try {
        await streamChat({
          model: options.model,
          messages: wire,
          think: options.think,
          signal: controller.signal,
          onToken: (token, kind) => {
            commit((previous) =>
              previous.map((message) =>
                message.id === assistantId
                  ? kind === 'thinking'
                    ? { ...message, thinking: (message.thinking ?? '') + token }
                    : { ...message, content: message.content + token }
                  : message,
              ),
            )
          },
        })

        commit((previous) =>
          previous.map((message) =>
            message.id === assistantId &&
            message.content === '' &&
            !message.thinking
              ? {
                  ...message,
                  content: 'The model returned an empty response.',
                  error: true,
                }
              : message,
          ),
        )
      } catch (error) {
        if (!controller.signal.aborted) {
          const detail =
            error instanceof Error ? error.message : 'Something went wrong.'
          commit((previous) =>
            previous.map((message) =>
              message.id === assistantId
                ? {
                    ...message,
                    content: message.content
                      ? `${message.content}\n\n---\n\n${detail}`
                      : detail,
                    error: true,
                  }
                : message,
            ),
          )
        }
      } finally {
        if (controller.signal.aborted) {
          commit((previous) =>
            previous.map((message) =>
              message.id === assistantId && message.content === ''
                ? { ...message, stopped: true }
                : message,
            ),
          )
        }
        streamingRef.current = false
        setIsStreaming(false)
        abortRef.current = null
      }
    },
    [commit],
  )

  const send = useCallback(
    (text: string, options: GenerationOptions) => {
      const content = text.trim()
      if (!content || streamingRef.current || !options.model) return

      const userMessage: ChatMessage = {
        id: newId(),
        role: 'user',
        content,
      }
      const assistantId = newId()
      const assistantMessage: ChatMessage = {
        id: assistantId,
        role: 'assistant',
        content: '',
        model: options.model,
      }
      const wire = toWire([...messagesRef.current, userMessage])

      commit((previous) => [...previous, userMessage, assistantMessage])
      void runStream(wire, assistantId, options)
    },
    [commit, runStream],
  )

  const regenerate = useCallback(
    (options: GenerationOptions) => {
      if (streamingRef.current || !options.model) return

      const current = messagesRef.current
      const lastAssistant = current.findLastIndex(
        (message) => message.role === 'assistant',
      )
      if (lastAssistant === -1) return

      const lastUser = current.findLastIndex(
        (message, index) =>
          index < lastAssistant && message.role === 'user',
      )
      if (lastUser === -1) return

      const history = current.slice(0, lastUser + 1)
      const assistantId = newId()

      commit(() => [
        ...history,
        {
          id: assistantId,
          role: 'assistant',
          content: '',
          model: options.model,
        },
      ])
      void runStream(toWire(history), assistantId, options)
    },
    [commit, runStream],
  )

  const stop = useCallback(() => {
    abortRef.current?.abort()
  }, [])

  const clear = useCallback(() => {
    abortRef.current?.abort()
    commit(() => [])
  }, [commit])

  return { messages, isStreaming, send, stop, regenerate, clear }
}
