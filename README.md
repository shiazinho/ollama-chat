# Ollama Chat

A local, DeepSeek-style chat interface for your [Ollama](https://ollama.com) models.
Streaming responses, markdown with syntax-highlighted code, a collapsible thinking
panel for reasoning models, model switching, and stop/regenerate — all running on
your own machine. No API keys, no cloud, no telemetry.

> **Status:** MVP. The current chat survives a refresh, but it lives in its browser
> tab only and is erased when you close it — there is no chat history yet.

## Features

- Sidebar with your locally installed models and live Ollama connection status
- Model picker with a DeepSeek-style **Think** toggle for reasoning models
- Token-by-token streaming with **Stop** and **Regenerate**
- Markdown (GFM): tables, lists, syntax highlighting, and per-block copy buttons
- Collapsible thinking panel that streams reasoning tokens separately
- Auto-scroll that follows the stream, plus a jump-to-latest button
- Keeps the chat on refresh and remembers your model and **Think** choice
- Responsive layout — the sidebar becomes a drawer on mobile
- Clear, actionable error states when Ollama is offline or a model is missing

## Tech stack

React 19 · TypeScript · Vite · Tailwind CSS v4 · Express 5 · Node.js

## Requirements

- **Node.js 20+** (tested on Node 22)
- **Ollama** running locally, with at least one model pulled

## Getting started

### 1. Start Ollama

```bash
ollama serve          # usually already running as a service
ollama pull llama3.2  # or any model you like
```

Verify it is reachable:

```bash
curl -s http://127.0.0.1:11434/api/tags
```

### 2. Run the app

```bash
git clone https://github.com/shiazinho/ollama-chat.git
cd ollama-chat
npm install
npm run dev
```

Open <http://localhost:5173>.

`npm run dev` starts the Express API on port `8080` and the Vite dev server on
`5173`, with `/api` proxied to the API.

### 3. Production build

```bash
npm run build
npm start
```

Open <http://localhost:8080>. The Express server serves the built UI from `dist/`
and falls back to `index.html`, so it works as a single process.

## Configuration

The server reads plain environment variables (see `.env.example`), so pass them on
the command line or export them in your shell:

```bash
OLLAMA_BASE_URL=http://192.168.1.42:11434 PORT=9000 npm start
```

| Variable          | Default                  | Description                                   |
| ----------------- | ------------------------ | --------------------------------------------- |
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434` | Where the Ollama server listens                |
| `PORT`            | `8080`                   | Port for the Express server and production UI  |
| `HOST`            | `127.0.0.1`              | Address to listen on; `0.0.0.0` opens it to your network |
| `API_TARGET`      | `http://127.0.0.1:8080`  | Vite dev proxy target for `/api` (dev only)     |

If Ollama runs somewhere else — a different port, a container, or another machine
on your network — point `OLLAMA_BASE_URL` at it.

## Scripts

| Command             | What it does                                     |
| ------------------- | ------------------------------------------------ |
| `npm run dev`       | API with `--watch` + Vite dev server (hot reload) |
| `npm run build`     | Type-check and build the UI into `dist/`          |
| `npm start`         | Serve `dist/` and the API from Express            |
| `npm run typecheck` | Run `tsc --noEmit` without building               |
| `npm test`          | Server and client tests (needs Node 22.18+, not Ollama) |

## API

The browser never talks to Ollama directly — the Express server proxies requests,
so there are no CORS issues and the Ollama host stays private.

| Endpoint          | Method | Description                                                    |
| ----------------- | ------ | -------------------------------------------------------------- |
| `/api/health`     | `GET`  | Reachability plus the Ollama version                           |
| `/api/models`     | `GET`  | Installed models (`/api/tags` passthrough)                     |
| `/api/chat`       | `POST` | Streams Ollama's NDJSON chat output; body: `{ model, messages, think }` |

The `/api/chat` stream is aborted upstream when the client disconnects, so pressing
Stop releases the model immediately.

## Project structure

```
server/index.mjs        Express proxy + static file server
src/App.tsx             layout, model loading, scroll behavior
src/hooks/useChat.ts    messages, streaming, stop, regenerate
src/lib/api.ts          model fetch + NDJSON stream parser
src/lib/storage.ts      saved chat, model and Think choice
src/components/         Sidebar, Welcome, ChatMessage, Composer, Markdown, …
src/types.ts            shared chat and model types
```

## Troubleshooting

**"Could not reach Ollama"** — make sure `ollama serve` is running and
`OLLAMA_BASE_URL` matches its address, then press Retry.

**Model list is empty** — pull a model with `ollama pull <model>` and confirm it
shows up in `ollama list`.

**Slow responses** — CPU-only inference is slow by nature. Try a smaller model or
a smaller context, or set `OLLAMA_NUM_PARALLEL=1` and
`OLLAMA_MAX_LOADED_MODELS=1` to avoid swapping models in and out of memory.

**Port already in use** — start with a different `PORT` (and matching `API_TARGET`
if you change the API port while developing).

## Limitations

- One chat at a time, kept in the browser tab; closing the tab erases it.
- No authentication — this is meant for local, single-user use. The server only
  listens on this machine unless you set `HOST`. Don't expose it to the internet as-is.
- Single-turn request/response only; no tool calling, files, or image input yet.

## License

No license file has been added yet. Until one is, treat the code as
all-rights-reserved. Open an issue if you'd like a specific license applied.
