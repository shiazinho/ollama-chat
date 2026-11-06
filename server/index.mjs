import express from 'express'
import { Readable } from 'node:stream'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const distDir = path.join(__dirname, '..', 'dist')

const OLLAMA_BASE_URL = (process.env.OLLAMA_BASE_URL ?? 'http://127.0.0.1:11434').replace(/\/+$/, '')
const PORT = Number(process.env.PORT ?? 8080)

const app = express()
app.disable('x-powered-by')
app.use(express.json({ limit: '10mb' }))

const OFFLINE_HINT =
  'Could not reach Ollama. Start it with: OLLAMA_MODELS="$HOME/.local/share/ollama/models" ~/.local/opt/ollama/bin/ollama serve'

function failure(res, status, error) {
  res.status(status).json({ error })
}

app.get('/api/health', async (_req, res) => {
  try {
    const upstream = await fetch(`${OLLAMA_BASE_URL}/api/version`, {
      signal: AbortSignal.timeout(3000),
    })
    if (!upstream.ok) throw new Error(`Ollama replied ${upstream.status}`)
    const data = await upstream.json()
    res.json({ ok: true, baseUrl: OLLAMA_BASE_URL, version: data.version })
  } catch {
    failure(res, 503, OFFLINE_HINT)
  }
})

app.get('/api/models', async (_req, res) => {
  try {
    const upstream = await fetch(`${OLLAMA_BASE_URL}/api/tags`, {
      signal: AbortSignal.timeout(10000),
    })
    if (!upstream.ok) {
      return failure(res, upstream.status, `Ollama replied ${upstream.status}`)
    }
    const data = await upstream.json()
    res.set('Cache-Control', 'no-store')
    res.json({ models: Array.isArray(data.models) ? data.models : [] })
  } catch {
    failure(res, 503, OFFLINE_HINT)
  }
})

app.post('/api/chat', async (req, res) => {
  const { model, messages, think } = req.body ?? {}

  if (typeof model !== 'string' || model.trim() === '') {
    return failure(res, 400, 'A model is required.')
  }
  if (!Array.isArray(messages) || messages.length === 0) {
    return failure(res, 400, 'At least one message is required.')
  }

  const cleaned = messages
    .filter(
      (message) =>
        message &&
        (message.role === 'user' || message.role === 'assistant' || message.role === 'system') &&
        typeof message.content === 'string',
    )
    .map(({ role, content }) => ({ role, content }))

  if (cleaned.length === 0) {
    return failure(res, 400, 'At least one valid message is required.')
  }

  const controller = new AbortController()
  res.on('close', () => {
    if (!res.writableEnded) controller.abort()
  })

  try {
    const upstream = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: cleaned,
        stream: true,
        think: think === true,
      }),
      signal: controller.signal,
    })

    if (!upstream.ok) {
      const raw = await upstream.text()
      let message = `Ollama replied ${upstream.status}`
      try {
        const parsed = JSON.parse(raw)
        message = parsed.error ?? message
      } catch {
        if (raw.trim()) message = raw.trim()
      }
      return failure(res, upstream.status, message)
    }

    if (!upstream.body) {
      return failure(res, 502, 'Ollama returned an empty response body.')
    }

    res.status(200)
    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8')
    res.setHeader('Cache-Control', 'no-cache, no-transform')
    res.setHeader('Connection', 'keep-alive')
    res.setHeader('X-Accel-Buffering', 'no')
    res.flushHeaders?.()

    const stream = Readable.fromWeb(upstream.body)
    stream.on('error', () => controller.abort())
    stream.pipe(res)
  } catch (error) {
    if (controller.signal.aborted) {
      if (!res.headersSent) failure(res, 499, 'Request aborted.')
      else res.end()
      return
    }
    const message =
      error instanceof Error && error.name === 'TimeoutError'
        ? 'Ollama took too long to respond.'
        : error instanceof Error
          ? error.message
          : OFFLINE_HINT
    if (!res.headersSent) failure(res, 502, message)
    else res.end()
  }
})

app.use('/api', (_req, res) => failure(res, 404, 'Unknown API endpoint.'))

if (fs.existsSync(distDir)) {
  app.use(express.static(distDir, { index: false, maxAge: '1h' }))
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next()
    res.sendFile(path.join(distDir, 'index.html'))
  })
}

app.listen(PORT, () => {
  console.log(`\n  Ollama Chat running at http://localhost:${PORT}`)
  console.log(`  Ollama backend: ${OLLAMA_BASE_URL}`)
  if (!fs.existsSync(distDir)) {
    console.log('  No dist/ found — run "npm run build" or use "npm run dev".\n')
  } else {
    console.log('')
  }
})
