# Ollama Chat

A local, DeepSeek-style chat interface for your Ollama models. Streaming
responses, markdown with syntax-highlighted code, a thinking panel for reasoning
models, model switching, and stop/regenerate — all running on your machine.

Chats are kept **in memory only** and are cleared on refresh (MVP scope, no
persistence).

## Requirements

- Node.js 20+ (tested on Node 22)
- Ollama running locally with at least one model

On this machine Ollama and its models live outside the defaults:

```bash
OLLAMA_MODELS="$HOME/.local/share/ollama/models" \
  "$HOME/.local/opt/ollama/bin/ollama" serve
```

Leave that running in a separate terminal. Check it with:

```bash
curl -s http://127.0.0.1:11434/api/tags
```

## Install and run

```bash
cd ~/projects/deepseek-ollama
npm install

# development: Express on :8080, UI on :5173 with /api proxy
npm run dev
# open http://localhost:5173

# production build + server on :8080
npm run build
npm start
# open http://localhost:8080
```

Port `3000` is used by the existing Open WebUI instance, so this app uses `8080`.

## Configuration

Copy `.env.example` to `.env` if you need different values:

| Variable          | Default                 | Description                    |
| ----------------- | ----------------------- | ------------------------------ |
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434` | Where Ollama listens           |
| `PORT`            | `8080`                  | Express server port            |

`API_TARGET` can change the Vite dev proxy target (default `http://127.0.0.1:8080`).

## Features

- Sidebar with local model list, connection status, and new chat
- Model picker and DeepSeek-style "Think" toggle
- Token streaming with stop and regenerate
- Markdown (GFM), tables, syntax highlighting, and per-block copy
- Collapsible thinking panel for reasoning models
- Auto-scroll with a jump-to-latest button
- Responsive layout: sidebar drawer on mobile
- Clear error states when Ollama is offline

## API

The Express server proxies Ollama so the browser never deals with CORS:

- `GET /api/health` — reachability and Ollama version
- `GET /api/models` — list of installed models
- `POST /api/chat` — streams Ollama's NDJSON chat output

## Project layout

```
server/index.mjs        Express proxy + static file server
src/App.tsx             layout, model loading, scroll behavior
src/hooks/useChat.ts    messages, streaming, stop, regenerate
src/lib/api.ts          model fetch + NDJSON stream parser
src/components/         Sidebar, Welcome, ChatMessage, Composer, Markdown…
```

## Troubleshooting

**"Ollama is not reachable"** — start the server with the `OLLAMA_MODELS`
variable shown above, then press Retry.

**Models list is empty** — `ollama list` with the same `OLLAMA_MODELS` value; pull
one (for example `ollama pull qwen3.5:9b`).

**Slow responses** — CPU-only inference is slow; lower the context size in the
model's Modelfile or set `OLLAMA_NUM_PARALLEL=1` / `OLLAMA_MAX_LOADED_MODELS=1`.
