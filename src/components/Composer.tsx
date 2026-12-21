import { useEffect, useRef, useState } from 'react'
import { Brain, Send, Square } from 'lucide-react'
import type { OllamaModel } from '../types'
import { ModelPicker } from './ModelPicker'

interface ComposerProps {
  /** Text to place in the box; a new object replaces what is there. */
  draft: { text: string } | null
  models: OllamaModel[]
  selectedModel: string
  onSelectModel: (name: string) => void
  think: boolean
  onToggleThink: () => void
  onSend: (text: string) => void
  onStop: () => void
  isStreaming: boolean
  disabled: boolean
}

const MAX_HEIGHT = 192

export function Composer({
  draft,
  models,
  selectedModel,
  onSelectModel,
  think,
  onToggleThink,
  onSend,
  onStop,
  isStreaming,
  disabled,
}: ComposerProps) {
  const [text, setText] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const element = textareaRef.current
    if (!element) return
    element.style.height = 'auto'
    element.style.height = `${Math.min(element.scrollHeight, MAX_HEIGHT)}px`
  }, [text])

  useEffect(() => {
    if (!draft) return
    setText(draft.text)
    const element = textareaRef.current
    if (!element) return
    element.value = draft.text
    element.focus()
    element.setSelectionRange(draft.text.length, draft.text.length)
  }, [draft])

  const canSend = text.trim().length > 0 && !isStreaming && !disabled

  const submit = () => {
    if (!canSend) return
    onSend(text)
    setText('')
  }

  return (
    <div className="rounded-2xl border border-line bg-white shadow-[0_4px_24px_rgba(31,35,41,0.06)] transition-colors focus-within:border-accent/60">
      <textarea
        ref={textareaRef}
        rows={1}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (
            event.key === 'Enter' &&
            !event.shiftKey &&
            !event.nativeEvent.isComposing
          ) {
            event.preventDefault()
            submit()
          }
        }}
        placeholder={
          disabled
            ? 'Start Ollama and select a model to begin…'
            : `Message ${selectedModel || 'your model'}…`
        }
        aria-label="Message"
        className="block max-h-48 w-full resize-none bg-transparent px-4 pb-1 pt-3.5 text-[15px] leading-relaxed placeholder:text-muted/70 focus:outline-none"
      />

      <div className="flex items-center gap-1.5 px-2.5 pb-2.5 pt-1">
        <ModelPicker
          models={models}
          value={selectedModel}
          onChange={onSelectModel}
          disabled={models.length === 0}
        />

        <button
          type="button"
          onClick={onToggleThink}
          aria-pressed={think}
          title="Ask reasoning models to show their thinking"
          className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors ${
            think
              ? 'bg-accent-soft text-accent ring-1 ring-accent/30'
              : 'text-muted hover:bg-sidebar hover:text-ink'
          }`}
        >
          <Brain size={14} />
          Think
        </button>

        <div className="ml-auto flex items-center gap-2">
          <span className="hidden text-[11px] text-muted sm:inline">
            Enter to send · Shift+Enter for newline
          </span>

          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop generating"
              title="Stop generating"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-white transition-colors hover:bg-black"
            >
              <Square size={13} fill="currentColor" />
            </button>
          ) : (
            <button
              type="button"
              onClick={submit}
              disabled={!canSend}
              aria-label="Send message"
              title="Send message"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-white transition-colors hover:bg-accent-strong disabled:cursor-not-allowed disabled:bg-line disabled:text-muted"
            >
              <Send size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
