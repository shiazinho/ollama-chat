import { Lightbulb, Code2, Bug, PenLine } from 'lucide-react'
import { LogoMark } from './Brand'

const suggestions = [
  {
    icon: Code2,
    label: 'Explain a tricky code snippet',
    prompt: 'Explain what this code does, step by step:\n\n',
  },
  {
    icon: Bug,
    label: 'Help me debug an error',
    prompt: 'I keep getting this error. What does it mean and how do I fix it?\n\n',
  },
  {
    icon: Lightbulb,
    label: 'Brainstorm ideas with me',
    prompt: 'Help me brainstorm ideas for ',
  },
  {
    icon: PenLine,
    label: 'Rewrite something clearly',
    prompt: 'Rewrite the following so it is clear and concise:\n\n',
  },
]

interface WelcomeProps {
  onPick: (prompt: string) => void
  disabled: boolean
}

export function Welcome({ onPick, disabled }: WelcomeProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
      <LogoMark size={56} />
      <h1 className="mt-5 text-[26px] font-semibold tracking-tight sm:text-3xl">
        How can I help you today?
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
        Chat with your local Ollama models. Everything stays on this machine.
      </p>

      <div className="mt-8 grid w-full max-w-xl grid-cols-1 gap-2.5 sm:grid-cols-2">
        {suggestions.map(({ icon: Icon, label, prompt }) => (
          <button
            key={label}
            type="button"
            onClick={() => onPick(prompt)}
            disabled={disabled}
            className="flex items-center gap-2.5 rounded-xl border border-line bg-white px-3.5 py-3 text-left text-[13px] font-medium text-ink shadow-sm transition-colors hover:border-accent/40 hover:bg-accent-soft/60 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sidebar text-accent">
              <Icon size={15} />
            </span>
            {label}
          </button>
        ))}
      </div>

      {disabled && (
        <p className="mt-6 text-xs text-muted">
          Select or pull a model to get started.
        </p>
      )}
    </div>
  )
}
