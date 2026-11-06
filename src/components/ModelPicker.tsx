import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Cpu } from 'lucide-react'
import type { OllamaModel } from '../types'

interface ModelPickerProps {
  models: OllamaModel[]
  value: string
  onChange: (name: string) => void
  disabled?: boolean
}

export function ModelPicker({
  models,
  value,
  onChange,
  disabled,
}: ModelPickerProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    const onPointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const selected = models.find((model) => model.name === value)

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        title={value || 'Select a model'}
        className="flex max-w-[8.5rem] items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-sidebar hover:text-ink disabled:opacity-50 sm:max-w-[15rem]"
      >
        <Cpu size={14} className="shrink-0" />
        <span className="truncate">{selected?.name ?? 'Select model'}</span>
        <ChevronDown size={13} className="shrink-0 opacity-70" />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Models"
          className="absolute bottom-full left-0 z-30 mb-2 w-72 max-w-[calc(100vw-2.5rem)] overflow-hidden rounded-xl border border-line bg-white p-1.5 shadow-xl shadow-ink/10"
        >
          <p className="px-2.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-muted">
            Ollama models
          </p>

          {models.length === 0 ? (
            <p className="px-2.5 py-2 text-xs text-muted">
              No models available.
            </p>
          ) : (
            <div className="max-h-72 overflow-y-auto">
              {models.map((model) => {
                const active = model.name === value
                const details = [
                  model.details?.parameter_size,
                  model.details?.quantization_level,
                ]
                  .filter(Boolean)
                  .join(' · ')

                return (
                  <button
                    key={model.name}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      onChange(model.name)
                      setOpen(false)
                    }}
                    className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
                      active ? 'bg-accent-soft' : 'hover:bg-sidebar'
                    }`}
                  >
                    <span className="min-w-0 flex-1">
                      <span
                        className={`block truncate text-[13px] ${
                          active ? 'font-medium text-accent' : ''
                        }`}
                      >
                        {model.name}
                      </span>
                      {details && (
                        <span className="block truncate text-[10.5px] text-muted">
                          {details}
                        </span>
                      )}
                    </span>
                    {active && (
                      <Check size={14} className="shrink-0 text-accent" />
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
