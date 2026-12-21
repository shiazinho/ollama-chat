import { Cpu, Plus, X } from 'lucide-react'
import type { OllamaModel } from '../types'
import { LogoMark } from './Brand'

interface SidebarProps {
  open: boolean
  onClose: () => void
  models: OllamaModel[]
  modelsLoading: boolean
  modelsError: string | null
  selectedModel: string
  onSelectModel: (name: string) => void
  onNewChat: () => void
}

export function Sidebar({
  open,
  onClose,
  models,
  modelsLoading,
  modelsError,
  selectedModel,
  onSelectModel,
  onNewChat,
}: SidebarProps) {
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-ink/30 backdrop-blur-[1px] md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-line bg-sidebar transition-transform duration-200 ease-out md:static md:z-auto md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Sidebar"
      >
        <div className="flex h-16 shrink-0 items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <LogoMark />
            <div>
              <p className="text-[15px] font-semibold leading-none">
                Ollama Chat
              </p>
              <p className="mt-1 text-[11px] text-muted">Local · Private</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted hover:bg-white hover:text-ink md:hidden"
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-3">
          <button
            type="button"
            onClick={onNewChat}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-accent px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-accent-strong active:scale-[0.99]"
          >
            <Plus size={17} strokeWidth={2.4} />
            New chat
          </button>
        </div>

        <div className="mt-6 flex min-h-0 flex-1 flex-col px-3">
          <div className="flex items-center justify-between px-2 pb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Local models
            </span>
            {models.length > 0 && (
              <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-medium text-muted ring-1 ring-line">
                {models.length}
              </span>
            )}
          </div>

          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto pb-2 pr-1">
            {modelsLoading &&
              [0, 1, 2].map((index) => (
                <div
                  key={index}
                  className="h-12 animate-pulse rounded-xl bg-white/70"
                />
              ))}

            {!modelsLoading && modelsError && (
              <p className="px-2 py-3 text-xs leading-relaxed text-muted">
                Couldn’t load models. Make sure Ollama is running.
              </p>
            )}

            {!modelsLoading && !modelsError && models.length === 0 && (
              <p className="px-2 py-3 text-xs leading-relaxed text-muted">
                No models installed. Pull one with{' '}
                <code className="rounded bg-white px-1 py-0.5 font-mono text-[11px] ring-1 ring-line">
                  ollama pull
                </code>
                .
              </p>
            )}

            {!modelsLoading &&
              models.map((model) => {
                const selected = model.name === selectedModel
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
                    onClick={() => onSelectModel(model.name)}
                    title={model.name}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors ${
                      selected
                        ? 'bg-white ring-1 ring-line shadow-sm'
                        : 'hover:bg-white/70'
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                        selected
                          ? 'bg-accent-soft text-accent'
                          : 'bg-white text-muted ring-1 ring-line'
                      }`}
                    >
                      <Cpu size={14} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium">
                        {model.name}
                      </span>
                      {details && (
                        <span className="block truncate text-[10.5px] text-muted">
                          {details}
                        </span>
                      )}
                    </span>
                  </button>
                )
              })}
          </div>
        </div>

        <div className="shrink-0 border-t border-line p-3">
          <div className="rounded-xl bg-white/70 p-3 ring-1 ring-line">
            <div className="flex items-center gap-2 text-xs font-medium">
              <span
                className={`h-2 w-2 rounded-full ${
                  models.length > 0 ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              {models.length > 0 ? 'Ollama connected' : 'Ollama offline'}
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
              This chat stays in this tab and is erased when you close it.
            </p>
          </div>
        </div>
      </aside>
    </>
  )
}
