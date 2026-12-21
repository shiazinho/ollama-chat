import { useRef, useState } from 'react'
import {
  AlertTriangle,
  Brain,
  Check,
  Copy,
  RotateCcw,
  Sparkles,
} from 'lucide-react'
import type { ChatMessage as ChatMessageType } from '../types'
import { Markdown } from './Markdown'
import { ThinkingDots } from './ThinkingDots'

interface ChatMessageProps {
  message: ChatMessageType
  isLast: boolean
  isStreaming: boolean
  onRegenerate: () => void
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      if (timeout.current) clearTimeout(timeout.current)
      timeout.current = setTimeout(() => setCopied(false), 1600)
    } catch {
      /* clipboard unavailable */
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      title={copied ? 'Copied' : 'Copy response'}
      aria-label={copied ? 'Copied' : 'Copy response'}
      className="rounded-lg p-1.5 text-muted transition-colors hover:bg-sidebar hover:text-ink"
    >
      {copied ? <Check size={15} /> : <Copy size={15} />}
    </button>
  )
}

export function ChatMessage({
  message,
  isLast,
  isStreaming,
  onRegenerate,
}: ChatMessageProps) {
  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-tr-md bg-bubble px-4 py-3 text-[15px] leading-relaxed">
          {message.content}
        </div>
      </div>
    )
  }

  const streamingHere = isStreaming && isLast

  return (
    <div className="group flex gap-3">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#6d86ff] to-[#3a55e8] text-white shadow-sm">
        <Sparkles size={15} />
      </div>

      <div className="min-w-0 flex-1 pt-0.5">
        {message.thinking && (
          <details className="thinking" open={streamingHere && !message.content}>
            <summary>
              <Brain size={13} />
              Thinking
            </summary>
            <div className="thinking-content">{message.thinking}</div>
          </details>
        )}

        {message.content ? (
          <Markdown content={message.content} streaming={streamingHere} />
        ) : streamingHere ? (
          <ThinkingDots />
        ) : message.stopped ? (
          <p className="text-sm italic text-muted">Generation stopped.</p>
        ) : null}

        {message.error && (
          <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-danger">
            <AlertTriangle size={13} />
            The response failed
          </div>
        )}

        {!streamingHere && (message.content || isLast) && (
          <div className="mt-1.5 flex items-center gap-0.5 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
            {message.content && <CopyButton text={message.content} />}
            {isLast && (
              <button
                type="button"
                onClick={onRegenerate}
                title="Regenerate response"
                aria-label="Regenerate response"
                className="rounded-lg p-1.5 text-muted transition-colors hover:bg-sidebar hover:text-ink"
              >
                <RotateCcw size={15} />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
