import { Sparkles } from 'lucide-react'

export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <span
      className="inline-flex items-center justify-center rounded-[30%] bg-gradient-to-br from-[#6d86ff] to-[#3a55e8] text-white shadow-sm"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <Sparkles size={Math.round(size * 0.55)} strokeWidth={2.2} />
    </span>
  )
}
