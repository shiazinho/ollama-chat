export function ThinkingDots() {
  return (
    <div className="flex items-center gap-3 py-1.5" aria-label="Thinking">
      <div className="flex items-center gap-1">
        <span className="typing-dot" />
        <span className="typing-dot" />
        <span className="typing-dot" />
      </div>
      <span className="text-xs text-muted">Thinking…</span>
    </div>
  )
}
