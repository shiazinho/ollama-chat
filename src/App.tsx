import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertTriangle, ArrowDown, Menu } from 'lucide-react'
import { fetchModels } from './lib/api'
import { loadModel, loadThink, saveModel, saveThink } from './lib/storage'
import { useChat } from './hooks/useChat'
import { Sidebar } from './components/Sidebar'
import { Welcome } from './components/Welcome'
import { ChatMessage } from './components/ChatMessage'
import { Composer } from './components/Composer'
import { LogoMark } from './components/Brand'
import type { OllamaModel } from './types'

export default function App() {
  const [models, setModels] = useState<OllamaModel[]>([])
  const [modelsLoading, setModelsLoading] = useState(true)
  const [modelsError, setModelsError] = useState<string | null>(null)
  const [selectedModel, setSelectedModel] = useState(loadModel)
  const [think, setThink] = useState(loadThink)
  const [draft, setDraft] = useState<{ text: string } | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [pinned, setPinned] = useState(true)

  // The remembered model counts only once Ollama confirms it is installed.
  const activeModel = models.some((model) => model.name === selectedModel)
    ? selectedModel
    : ''

  const scrollRef = useRef<HTMLDivElement>(null)
  const { messages, isStreaming, send, stop, regenerate, clear } = useChat()

  const loadModels = useCallback(async () => {
    setModelsLoading(true)
    setModelsError(null)
    try {
      const list = await fetchModels()
      setModels(list)
      setSelectedModel((previous) =>
        previous && list.some((model) => model.name === previous)
          ? previous
          : (list[0]?.name ?? ''),
      )
    } catch (error) {
      setModels([])
      setModelsError(
        error instanceof Error ? error.message : 'Could not load models.',
      )
    } finally {
      setModelsLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadModels()
  }, [loadModels])

  useEffect(() => {
    if (!pinned) return
    const element = scrollRef.current
    if (element) element.scrollTop = element.scrollHeight
  }, [messages, pinned])

  const handleScroll = () => {
    const element = scrollRef.current
    if (!element) return
    const distance =
      element.scrollHeight - element.scrollTop - element.clientHeight
    setPinned(distance < 80)
  }

  const handleSend = (text: string) => {
    if (!activeModel) return
    setPinned(true)
    send(text, { model: activeModel, think })
  }

  const handleRegenerate = () => {
    regenerate({ model: activeModel, think })
  }

  const handleNewChat = () => {
    clear()
    setPinned(true)
    setSidebarOpen(false)
  }

  const handleSelectModel = (name: string) => {
    setSelectedModel(name)
    saveModel(name)
    setSidebarOpen(false)
  }

  const handleToggleThink = () => {
    setThink(!think)
    saveThink(!think)
  }

  const scrollToBottom = () => {
    setPinned(true)
    const element = scrollRef.current
    if (element) element.scrollTop = element.scrollHeight
  }

  return (
    <div className="flex h-dvh overflow-hidden bg-canvas text-ink">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        models={models}
        modelsLoading={modelsLoading}
        modelsError={modelsError}
        selectedModel={selectedModel}
        onSelectModel={handleSelectModel}
        onNewChat={handleNewChat}
      />

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line/70 px-3 md:px-5">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg p-2 text-muted transition-colors hover:bg-sidebar hover:text-ink md:hidden"
            aria-label="Open sidebar"
          >
            <Menu size={19} />
          </button>

          <div className="flex min-w-0 items-center gap-2">
            <span className="hidden md:inline-flex">
              <LogoMark size={22} />
            </span>
            <span className="truncate text-sm font-medium">
              {activeModel || 'Ollama Chat'}
            </span>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sidebar px-2.5 py-1 text-[11px] font-medium text-muted ring-1 ring-line">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  models.length > 0 ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              Local
            </span>
          </div>
        </header>

        <div className="relative min-h-0 flex-1">
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className="h-full overflow-y-auto"
          >
            <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col px-4 pb-6 pt-4 md:px-6">
              {messages.length === 0 ? (
                <Welcome
                  onPick={(text) => setDraft({ text })}
                  disabled={!activeModel}
                />
              ) : (
                <div className="space-y-7 pb-2">
                  {messages.map((message, index) => (
                    <ChatMessage
                      key={message.id}
                      message={message}
                      isLast={index === messages.length - 1}
                      isStreaming={isStreaming}
                      onRegenerate={handleRegenerate}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {!pinned && messages.length > 0 && (
            <button
              type="button"
              onClick={scrollToBottom}
              className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full border border-line bg-white p-2 text-muted shadow-md transition-colors hover:text-ink"
              aria-label="Scroll to bottom"
            >
              <ArrowDown size={16} />
            </button>
          )}
        </div>

        <div className="shrink-0 px-3 pb-3 md:px-6 md:pb-5">
          <div className="mx-auto w-full max-w-3xl">
            {modelsError && (
              <div className="mb-3 flex flex-col gap-2 rounded-xl border border-danger/20 bg-danger-soft px-3.5 py-3 text-xs text-danger sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2">
                  <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium">Ollama is not reachable</p>
                    <p className="mt-0.5 break-words text-danger/80">
                      {modelsError}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void loadModels()}
                  className="shrink-0 self-start rounded-lg border border-danger/30 bg-white px-2.5 py-1.5 font-medium text-danger transition-colors hover:bg-danger-soft sm:self-auto"
                >
                  Retry
                </button>
              </div>
            )}

            <Composer
              draft={draft}
              models={models}
              selectedModel={activeModel}
              onSelectModel={handleSelectModel}
              think={think}
              onToggleThink={handleToggleThink}
              onSend={handleSend}
              onStop={stop}
              isStreaming={isStreaming}
              disabled={!activeModel}
            />

            <p className="mt-2 text-center text-[11px] text-muted">
              Local models can make mistakes. Verify important information.
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
