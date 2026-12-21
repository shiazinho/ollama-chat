export type ChatRole = 'user' | 'assistant'
export type WireRole = ChatRole | 'system'

export interface ChatMessage {
  id: string
  role: ChatRole
  content: string
  thinking?: string
  model?: string
  error?: boolean
  /** Stopped before any answer text arrived. */
  stopped?: boolean
}

export interface WireMessage {
  role: WireRole
  content: string
}

export interface OllamaModelDetails {
  family?: string
  format?: string
  parameter_size?: string
  quantization_level?: string
}

export interface OllamaModel {
  name: string
  size?: number
  digest?: string
  modified_at?: string
  details?: OllamaModelDetails
}
