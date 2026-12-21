import type { ChatMessage } from '../types'

const CHAT_KEY = 'ollama-chat:messages'
const MODEL_KEY = 'ollama-chat:model'
const THINK_KEY = 'ollama-chat:think'

// Storage can be blocked, full or edited by hand: never let it break the chat.
function attempt<T>(action: () => T, fallback: T): T {
  try {
    return action()
  } catch {
    return fallback
  }
}

function isMessage(value: unknown): value is ChatMessage {
  const message = value as ChatMessage | null
  return (
    typeof message?.id === 'string' &&
    (message.role === 'user' || message.role === 'assistant') &&
    typeof message.content === 'string' &&
    (message.thinking === undefined || typeof message.thinking === 'string')
  )
}

/**
 * The chat is kept in `sessionStorage`: it survives a refresh, belongs to one
 * tab and is erased when that tab closes.
 */
export function loadMessages(): ChatMessage[] {
  return attempt(() => {
    const saved: unknown = JSON.parse(sessionStorage.getItem(CHAT_KEY) ?? '[]')
    if (!Array.isArray(saved)) return []
    return saved.filter(isMessage).map((message) =>
      // The page was closed before the first token arrived.
      message.role === 'assistant' && message.content === ''
        ? { ...message, stopped: true }
        : message,
    )
  }, [])
}

export function saveMessages(messages: ChatMessage[]): void {
  attempt(() => {
    if (messages.length === 0) sessionStorage.removeItem(CHAT_KEY)
    else sessionStorage.setItem(CHAT_KEY, JSON.stringify(messages))
  }, undefined)
}

export const loadModel = () =>
  attempt(() => localStorage.getItem(MODEL_KEY) ?? '', '')

export const saveModel = (model: string) =>
  attempt(() => localStorage.setItem(MODEL_KEY, model), undefined)

export const loadThink = () =>
  attempt(() => localStorage.getItem(THINK_KEY) === 'true', false)

export const saveThink = (think: boolean) =>
  attempt(() => localStorage.setItem(THINK_KEY, String(think)), undefined)
