import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import http from 'node:http'
import path from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'

const ENTRY = path.join(path.dirname(fileURLToPath(import.meta.url)), '../server/index.mjs')
const line = (content, done = false) => JSON.stringify({ message: { content }, done }) + '\n'

/** Runs the real server; resolves with its URL once it is listening. */
async function start(env) {
  const child = spawn(process.execPath, [ENTRY], { env: { ...process.env, PORT: '0', ...env } })
  let output = ''
  child.stderr.on('data', (chunk) => (output += chunk))
  const url = await new Promise((resolve, reject) => {
    child.stdout.on('data', (chunk) => {
      output += chunk
      const match = /running at (http:\S+)/.exec(output)
      if (match) resolve(match[1].replace('localhost', '127.0.0.1'))
    })
    child.once('exit', () => reject(new Error(output)))
  })
  return { child, url }
}

const chat = (url, body) =>
  fetch(`${url}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })

const ask = (content) => ({ model: 'fake', messages: [{ role: 'user', content }] })

let ollama
let app
let offline

before(async () => {
  ollama = http.createServer(async (req, res) => {
    let body = ''
    for await (const chunk of req) body += chunk
    if (req.url === '/api/tags') return res.end('{"models":[{"name":"fake"}]}')
    const prompt = JSON.parse(body).messages.at(-1).content
    res.write(line('Hel'))
    if (prompt === 'crash') return setTimeout(() => res.destroy(), 50)
    res.end(line('lo') + line('', true))
  })
  ollama.listen(0, '127.0.0.1')
  await once(ollama, 'listening')
  app = await start({ OLLAMA_BASE_URL: `http://127.0.0.1:${ollama.address().port}` })
  offline = await start({ OLLAMA_BASE_URL: 'http://127.0.0.1:1' })
})

after(() => {
  app?.child.kill()
  offline?.child.kill()
  ollama?.close()
})

test('lists models and streams an answer', async () => {
  const { models } = await (await fetch(`${app.url}/api/models`)).json()
  assert.equal(models[0].name, 'fake')

  const response = await chat(app.url, ask('hi'))
  assert.equal(response.status, 200)
  assert.equal(await response.text(), line('Hel') + line('lo') + line('', true))
})

test('ends the stream with an error when Ollama dies mid-answer', { timeout: 5000 }, async () => {
  const lines = (await (await chat(app.url, ask('crash'))).text()).trim().split('\n')
  assert.match(JSON.parse(lines.at(-1)).error, /stopped/)
})

test('explains that Ollama is offline', async () => {
  const response = await chat(offline.url, ask('hi'))
  assert.equal(response.status, 503)
  assert.match((await response.json()).error, /ollama serve/)
})

test('answers invalid requests with JSON errors', async () => {
  assert.equal((await chat(app.url, { messages: [] })).status, 400)
  const malformed = await chat(app.url, '{oops')
  assert.equal(malformed.status, 400)
  assert.ok((await malformed.json()).error)
})

test('refuses other host names', async () => {
  const { port } = new URL(app.url)
  const request = http.get({ host: '127.0.0.1', port, path: '/api/models', headers: { host: 'evil.example' } })
  const [response] = await once(request, 'response')
  response.resume()
  assert.equal(response.statusCode, 403)
})

test('fails clearly when the port is taken', async () => {
  await assert.rejects(start({ PORT: new URL(app.url).port }), /already in use/)
})
