import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'

import { streamChat } from '../src/lib/api.ts'
import { loadMessages, saveMessages } from '../src/lib/storage.ts'

const realFetch = globalThis.fetch
let stored

beforeEach(() => {
  stored = new Map()
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: {
      getItem: (key) => stored.get(key) ?? null,
      setItem: (key, value) => stored.set(key, value),
      removeItem: (key) => stored.delete(key),
    },
  })
})
afterEach(() => {
  globalThis.fetch = realFetch
})

async function stream(...chunks) {
  globalThis.fetch = async () => new Response(new Blob(chunks).stream())
  let text = ''
  await streamChat({
    model: 'm',
    messages: [],
    signal: new AbortController().signal,
    onToken: (token) => (text += token),
  })
  return text
}

test('accepts a final line without a newline', async () => {
  assert.equal(await stream('{"message":{"content":"a"}}\n', '{"message":{"content":"b"},"done":true}'), 'ab')
})

test('reports an answer that ends without "done"', async () => {
  await assert.rejects(stream('{"message":{"content":"a"}}\n'), /cut off/)
})

test('restores saved messages and marks unanswered ones as stopped', () => {
  saveMessages([
    { id: '1', role: 'user', content: 'hi' },
    { id: '2', role: 'assistant', content: '' },
  ])
  assert.deepEqual(loadMessages(), [
    { id: '1', role: 'user', content: 'hi' },
    { id: '2', role: 'assistant', content: '', stopped: true },
  ])
  saveMessages([])
  assert.equal(stored.size, 0)
})

test('ignores damaged storage', () => {
  stored.set('ollama-chat:messages', '{oops')
  assert.deepEqual(loadMessages(), [])
  stored.set('ollama-chat:messages', '[null, {"id":1}, {"id":"x","role":"system","content":""}]')
  assert.deepEqual(loadMessages(), [])
})
