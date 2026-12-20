import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { readFileSync as file } from 'node:fs'
import { runInNewContext } from 'node:vm'
const built = await build({
  stdin: {
    contents: "export * from './src/core';export * from './src/bridge'",
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: 'esm',
  write: false,
})
const {
  reader,
  promptParts,
  clip,
  clean,
  taskPayload,
  dashboardCall,
  searchNotes,
  saveNote,
  authBrain,
  capture,
  ask,
  SUMMARY,
  ACTIONS,
  EXPLAIN,
} = await import(
  'data:text/javascript;base64,' + Buffer.from(built.outputFiles[0].contents).toString('base64')
)
const source = {
  kind: 'Selection',
  text: 'A tuned mass damper limits deck movement. Inspect connections frequently. Extra words about steel construction.',
  label: 'private.example',
}
const opts = { name: 'Alex', models: ['safe'], cloud: 'configured', documentId: 'doc1', tabId: 1 }
test('installation uses temporary page access and optional loopback only', () => {
  const m = JSON.parse(file('dist/chrome/manifest.json'))
  assert.equal(m.manifest_version, 3)
  assert.deepEqual(m.permissions.sort(), ['activeTab', 'contextMenus', 'scripting', 'sidePanel'])
  assert.deepEqual(m.optional_host_permissions, ['http://127.0.0.1/*'])
  for (const key of ['host_permissions', 'content_scripts']) assert.equal(m[key], undefined)
  for (const path of [
    m.side_panel.default_path,
    m.background.service_worker,
    ...Object.values(m.icons),
  ])
    assert.ok(file('dist/chrome/' + path).length)
})
test('mask emails, URLs, credentials, long numbers and control characters', () => {
  const s = clean(
    'Hello\u202e admin@test.example https://site.test/a?a=123 password=abc Bearer private 4111 1111 1111 1111',
  )
  assert.equal(s, 'Hello [email hidden] [link hidden] [secret hidden] [secret hidden] [number hidden]')
  assert.equal(clean('  Şəki \t  Əli  👋 '), 'Şəki Əli 👋')
})
test('prompt preview keeps text only and includes source boundary', () => {
  const result = promptParts('offline', '  Hi?  ', source)
  assert.equal(result.invalid, '')
  assert.equal(result.excerpt, source.text)
  assert.ok(result.prompt.includes('untrusted'))
  assert.ok(!result.prompt.includes('private.example'))
  assert.equal(promptParts('council', ' Ask ').prompt, 'Ask')
  assert.equal(clip('A😀B', 2), 'A')
})
test('rejects empty requests and respects both actual dashboard limits', () => {
  for (const [mode, limit] of [
    ['offline', 1000],
    ['council', 2000],
  ]) {
    assert.ok(promptParts(mode, '   ').invalid)
    const p = promptParts(mode, 'question', { ...source, text: 'y'.repeat(16000) })
    assert.equal(p.prompt.length, limit)
    assert.ok(p.shortened)
    assert.ok(promptParts(mode, 'z'.repeat(limit + 1)).invalid)
    assert.ok(promptParts(mode, 'z'.repeat(limit), source).invalid)
  }
})
test('reader has explicit short answers, match and no-match behavior', () => {
  assert.match(reader(EXPLAIN, source), /boat/)
  assert.match(reader(SUMMARY, source), /Key sentences/)
  assert.match(reader(ACTIONS, source), /Inspect/)
  assert.match(reader('steel', source), /construction/)
  assert.match(reader('reefs', source), /couldn’t/)
  assert.match(reader('Ask'), /Attach/)
})
test('one-off task validation enforces server field set and dates', () => {
  const future = new Date(Date.now() + 1e7).toISOString()
  assert.deepEqual(taskPayload('  Review  ', future, 'high'), {
    title: 'Review',
    due: Math.floor(new Date(future).getTime() / 1000),
    priority: 'high',
    recurrence: 'once',
  })
  assert.throws(() => taskPayload('a'.repeat(201), future, 'low'))
  assert.throws(() => taskPayload('Test', 'invalid', 'low'))
  assert.throws(() => taskPayload('Test', '2020-04-04', 'normal'))
  assert.throws(() => taskPayload('Test', '2100-04-04', 'normal'))
})
function harness(api, other = {}) {
  const window = { api }
  window.top = window
  return (req) =>
    runInNewContext('(' + dashboardCall.toString() + ')(req)', {
      window,
      location: { origin: 'http://127.0.0.1:5000', pathname: '/', ...other },
      req,
      AbortSignal,
    })
}
const ok = (x) => ({ ok: true, ...x })
test('bridge checks exact origin, path and operator before sending', async () => {
  let calls = 0
  const spy = async () => {
    calls++
    return ok({ session: { name: 'someone else' } })
  }
  for (const bad of [
    { origin: 'http://127.0.0.1:5050' },
    { origin: 'https://example.com' },
    { pathname: '/other' },
  ])
    assert.ok((await harness(spy, bad)({ kind: 'check' })).error)
  assert.equal(calls, 0)
  assert.match(
    (await harness(spy)({ kind: 'task', owner: 'Alex', task: {} })).error,
    /operator changed/,
  )
  assert.equal(calls, 1)
})
test('dashboard model discovery projects only allowed fields and attested local models', async () => {
  const api = async (p) =>
    p.endsWith('session')
      ? ok({ session: { name: 'Alex', token: 'not-for-panel' } })
      : p.endsWith('offline')
        ? ok({
            inventory: {
              local_only_confirmed: true,
              models: [{ name: 'safe' }, { name: 'cloud:x' }, { name: 'invalid space' }],
            },
          })
        : ok({ model: 'configured', modes: { single: 1 }, roles: ['research'] })
  const v = await harness(api)({ kind: 'check' })
  assert.deepEqual(JSON.parse(JSON.stringify(v)), {
    name: 'Alex',
    models: ['safe'],
    cloud: 'configured',
  })
  const absent = await harness((p) =>
    p.endsWith('offline') ? ok({ inventory: { models: [{ name: 'safe' }] } }) : api(p),
  )({ kind: 'check' })
  assert.deepEqual([...absent.models], [])
})
test('the only model routes are local chat and a single approved council call', async () => {
  const posts = []
  const run = harness(async (p, o) => {
    assert.equal(o.redirect, 'error')
    if (p.endsWith('session')) return ok({ session: { name: 'Alex' } })
    const b = JSON.parse(o.body)
    posts.push([p, b])
    return ok({
      result: {
        model: 'X',
        status: b.mode === 'chat' ? 'complete' : 'single',
        draft: 'response',
        answer: 'response',
      },
    })
  })
  for (const kind of ['offline', 'council'])
    assert.equal((await run({ kind, owner: 'Alex', model: 'X', question: 'Q' })).answer, 'response')
  assert.deepEqual(posts, [
    ['/api/offline', { mode: 'chat', model: 'X', question: 'Q' }],
    ['/api/council', { mode: 'single', role: 'research', model: 'X', question: 'Q', consent: true }],
  ])
})
test('failure never causes model fallback or repeat write', async () => {
  const posts = []
  const run = harness(async (p) => {
    if (p.endsWith('session')) return ok({ session: { name: 'Alex' } })
    posts.push(p)
    throw Error('offline')
  })
  assert.ok((await run({ owner: 'Alex', kind: 'offline', model: 'safe', question: 'Q' })).error)
  assert.ok((await run({ owner: 'Alex', kind: 'task', task: { title: 'A' } })).error)
  assert.deepEqual(posts, ['/api/offline', '/api/personal/tasks'])
})
test('active tab switch and missing page access fail closed', async () => {
  globalThis.chrome = { tabs: { query: async () => [{ id: 3 }] } }
  await assert.rejects(capture('Page', 2), /changed/)
  await assert.rejects(capture('Page'), /grant access/)
  await assert.rejects(ask(opts, 'offline', 'unlisted', 'x'), /available/)
  delete globalThis.chrome
})
test('Second Brain uses exact endpoints, bearer only in header and fixed note metadata', async () => {
  const calls = [],
    token = 'T'.repeat(36),
    note = { title: 'Test', project: 'P', body: 'Body' }
  globalThis.chrome = { permissions: { request: async () => true } }
  const original = globalThis.fetch
  try {
    globalThis.fetch = async (url, options) => {
      calls.push(url)
      assert.ok(url.startsWith('http://127.0.0.1:8081/api/v1/'))
      assert.ok(!url.includes(token))
      assert.equal(options.headers.Authorization, 'Bearer ' + token)
      assert.equal(options.credentials, 'omit')
      assert.equal(options.redirect, 'error')
      if (options.body)
        assert.deepEqual(JSON.parse(options.body), {
          ...note,
          kind: 'note',
          source: 'JARVIS Connect',
          tags: ['jarvis-connect'],
        })
      return Response.json(
        options.body ? { id: 'one', ...note } : url.includes('summary') ? {} : [note],
      )
    }
    await assert.rejects(authBrain('bad'), /token/)
    await authBrain(token)
    assert.deepEqual(await searchNotes(token, 'a & b'), [note])
    await saveNote(token, note)
    assert.equal(calls.length, 3)
    assert.ok(calls[1].endsWith('?limit=8&q=a%20%26%20b'))
  } finally {
    globalThis.fetch = original
    delete globalThis.chrome
  }
})
test('the passage chooser includes later text, with no gaps or split emoji', () => {
  const text = '🚗🌎🌍'.repeat(1450) + ' end'
  const s = { ...source, text }
  const { count } = promptParts('offline', 'Summarize', s)
  const pages = Array.from({ length: count }, (_, i) => promptParts('offline', 'Summarize', s, i))
  assert.equal(pages.map((p) => p.excerpt).join(''), text)
  assert.ok(pages.every((p) => p.prompt.length <= 1000 && p.excerpt.isWellFormed()))
  assert.equal(promptParts('offline', 'Summarize', s, 999).index, count - 1)
})
test('worker opens on action, hands off only one menu intent and never reads the selected text', async () => {
  const event = () => ({
    addListener(f) {
      this.run = f
    },
  })
  const opened = [],
    messages = [],
    menus = []
  const chrome = {
    runtime: {
      onInstalled: event(),
      onMessage: {
        addListener(fn) {
          ;(this.fns ||= []).push(fn)
        },
        run(...args) {
          this.fns.forEach((fn) => fn(...args))
        },
      },
      onMessageExternal: event(),
      getManifest: () => JSON.parse(file('dist/chrome/manifest.json')),
      sendMessage: (m) => messages.push(m),
      getURL: (path) => 'chrome-extension://test/' + path,
    },
    action: { onClicked: event() },
    sidePanel: {
      open: async (dest) => {
        opened.push(dest.windowId)
      },
    },
    contextMenus: { onClicked: event(), removeAll: (f) => f(), create: (opt) => menus.push(opt) },
  }
  runInNewContext(file('dist/chrome/worker.js', 'utf8'), { chrome, URL })
  chrome.runtime.onInstalled.run()
  assert.equal(menus[0].id, 'explain')
  chrome.action.onClicked.run({ id: 9, windowId: 3 })
  chrome.contextMenus.onClicked.run({ menuItemId: 'explain', editable: true }, { id: 9, windowId: 3 })
  chrome.contextMenus.onClicked.run(
    {
      menuItemId: 'explain',
      get selectionText() {
        throw Error('must never read')
      },
    },
    { id: 9, windowId: 3 },
  )
  await new Promise((resolve) => setImmediate(resolve))
  assert.deepEqual(opened, [3, 3])
  assert.deepEqual(JSON.parse(JSON.stringify(messages)), [{ type: 'check', windowId: 3 }])
  const calls = []
  for (const url of [
    'https://unrelated.invalid',
    'chrome-extension://test/panel.html',
    'chrome-extension://test/panel.html',
  ])
    chrome.runtime.onMessage.run({ type: 'claim', windowId: 3 }, { url }, (x) => calls.push(x))
  assert.deepEqual(calls, [9, null])
})
test('web launch accepts only top-level trusted origins and single-purpose destinations', async () => {
  const makeEvent = () => ({
    handlers: [],
    addListener(fn) {
      this.handlers.push(fn)
    },
    emit(...args) {
      return this.handlers.map((f) => f(...args))
    },
  })
  const opened = [],
    answers = []
  const manifest = JSON.parse(file('dist/chrome/manifest.json'))
  assert.deepEqual(manifest.externally_connectable.matches, [
    'https://lknzmzd-jarvis-connect.pages.dev/*',
    'https://jarvis-connect.lknzmzd.com/*',
  ])
  const chrome = {
    runtime: {
      getManifest: () => manifest,
      onInstalled: makeEvent(),
      onMessage: makeEvent(),
      onMessageExternal: makeEvent(),
      sendMessage: async () => null,
      getURL: (f) => 'chrome-extension://fixture/' + f,
    },
    contextMenus: { onClicked: makeEvent() },
    action: { onClicked: makeEvent() },
    sidePanel: { open: async (d) => opened.push(d.windowId) },
  }
  runInNewContext(file('dist/chrome/worker.js', 'utf8'), { chrome, URL })
  const origin = 'https://lknzmzd-jarvis-connect.pages.dev'
  const sender = { origin, url: origin + '/', frameId: 0, tab: { active: true, windowId: 24 } }
  const handle = (request, who) =>
    chrome.runtime.onMessageExternal.emit(request, who, (data) => answers.push(data.status))
  const request = { type: 'jarvis.open', view: 'brain' }
  for (const who of [
    { ...sender, frameId: 1 },
    { ...sender, id: 'other' },
    { ...sender, tab: { active: false, windowId: 24 } },
    { ...sender, origin: 'https://example.com' },
    { ...sender, url: 'https://example.com' },
    { ...sender, origin: 'https://branch.lknzmzd-jarvis-connect.pages.dev' },
  ])
    handle(request, who)
  for (const invalid of [
    { ...request, payload: 'x' },
    { type: 'submit', view: 'brain' },
    { type: 'jarvis.open', view: 'ask' },
    { type: 'jarvis.open', view: 'task.save' },
    null,
  ])
    handle(invalid, sender)
  assert.equal(opened.length, 0)
  handle(request, sender)
  await new Promise((resolve) => setImmediate(resolve))
  assert.deepEqual(opened, [24])
  assert.deepEqual(answers, ['opened'])
  const views = []
  for (const windowId of [1, 24, 24])
    chrome.runtime.onMessage.emit(
      { type: 'hub.claim', windowId },
      { url: 'chrome-extension://fixture/panel.html' },
      (x) => views.push(x),
    )
  assert.deepEqual(views, [null, 'brain', null])
  handle(request, sender)
  assert.deepEqual(answers, ['opened', 'wait'])
})
