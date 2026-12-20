import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || undefined,
  args: ['--disable-gpu', '--disable-software-rasterizer'],
})
const errors = []
async function create(width, height) {
  const page = await browser.newPage({ viewport: { width, height } })
  page.setDefaultTimeout(4500)
  page.on('pageerror', (e) => errors.push(String(e)))
  return page
}
const btn = (page, name) => page.getByRole('button', { name, exact: true })
const local = (file) => pathToFileURL(resolve('dist', file)).href
async function demo() {
  const p = await create(1376, 880)
  let outbound = 0
  await p.route(/^https?:/, (r) => {
    outbound++
    return r.abort()
  })
  await p.goto(local('demo.html'))
  await btn(p, 'Explain selection').click()
  assert.match(await p.locator('dialog textarea').last().inputValue(), /mass damper/)
  await btn(p, 'Run offline demo').click()
  assert.match(await p.locator('.reply').textContent(), /boat/)
  await btn(p, 'Save note').click()
  await p.getByLabel('Title', { exact: true }).fill('Bridge note')
  await btn(p, 'Save demo note').click()
  await btn(p, 'Projects').click()
  await btn(p, 'Find notes').click()
  await p.getByText('Bridge note', { exact: true }).click()
  await btn(p, 'Attach to question').click()
  await p.getByLabel('Your question').fill('How does a boat move?')
  await p.getByLabel('Your question').press('Enter')
  await btn(p, 'Run offline demo').click()
  assert.match(await p.locator('.reply').last().textContent(), /passenger/)
  await btn(p, 'Task').last().click()
  await p.getByLabel('Title', { exact: true }).fill('Check bearings')
  await btn(p, 'Create demo task').click()
  await btn(p, 'Projects').click()
  assert.match(await p.locator('.record').textContent(), /Check bearings/)
  await btn(p, 'New chat').click()
  await btn(p, 'Clear and start over').click()
  await btn(p, 'Next article').click()
  await btn(p, 'Summarize page').click()
  await btn(p, 'Run offline demo').click()
  assert.match(await p.locator('.reply').textContent(), /steel bridge/)
  await btn(p, 'New chat').click()
  await btn(p, 'Clear and start over').click()
  await btn(p, 'Find next steps').click()
  await btn(p, 'Run offline demo').click()
  assert.match(await p.locator('.reply').textContent(), /Inspect/)
  await btn(p, 'New chat').click()
  await btn(p, 'Clear and start over').click()
  await p.locator('.lead').evaluate((el) => {
    const r = document.createRange()
    r.selectNodeContents(el)
    window.getSelection().removeAllRanges()
    window.getSelection().addRange(r)
  })
  await btn(p, 'Explain selection').click()
  assert.match(await p.locator('dialog textarea').last().inputValue(), /steel bridge/)
  await p.keyboard.press('Escape')
  await p.reload()
  for (const [width, height] of [
    [390, 844],
    [320, 640],
    [768, 1024],
    [970, 700],
    [1440, 900],
  ]) {
    await p.setViewportSize({ width, height })
    await p.waitForSelector('.box')
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await btn(p, 'Explain selection').click()
    await btn(p, 'Run offline demo').click()
    await btn(p, 'New chat').click()
    await btn(p, 'Clear and start over').click()
  }
  assert.equal(outbound, 0)
  await p.close()
  console.log(
    'Demo passed: selection, two articles, reader, note round trip, task, clear, five viewport sizes, no HTTP.',
  )
}
async function integratedPanel() {
  const page = await create(355, 740),
    article = await create(800, 600),
    dash = await create(760, 680)
  const posts = [],
    notes = [],
    permissions = [],
    inject = []
  await article.route('**/*', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: `<article><h1>Energy storage</h1><p id="topic">A flywheel stores energy in rotation.</p><p id="p">A second paragraph for context.</p>
    <div hidden>PRIVATE</div><div style="opacity:0">PRIVATE</div><textarea>PRIVATE</textarea><input type=password value=PRIVATE>
    <nav>PRIVATE</nav><div contenteditable>PRIVATE</div><form><p>PRIVATE</p></form><aside>PRIVATE</aside>
    <div aria-hidden="true">PRIVATE</div><div>admin@company.example https://example.net/private?foo=sensitive</div><p>${'Long paragraph. '.repeat(350)}</p></article>`,
    }),
  )
  await article.goto('https://reading.example/?session=PRIVATE')
  await dash.route('**/*', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<p>Local test dashboard</p>' }),
  )
  await dash.goto('http://127.0.0.1:5000/')
  await dash.exposeFunction('recordPost', (path, body) => {
    posts.push([path, body])
  })
  await dash.evaluate(() => {
    window.operator = 'Demo'
    window.api = async (path, options) => {
      const body = options.body && JSON.parse(options.body)
      if (body) await window.recordPost(path, body)
      if (path === '/api/auth/session')
        return { ok: true, session: { name: window.operator, role: 'owner' } }
      if (path === '/api/offline')
        return body
          ? {
              ok: true,
              result: {
                answer: 'Local response <script>bad()</script>',
                model: 'local:1',
                status: 'complete',
              },
            }
          : { ok: true, inventory: { models: [{ name: 'local:1' }], local_only_confirmed: true } }
      if (path === '/api/council')
        return body
          ? { ok: true, result: { draft: 'Cloud response', model: 'test-cloud', status: 'single' } }
          : { ok: true, model: 'test-cloud', roles: ['research'], modes: { single: 1 } }
      if (path === '/api/personal/tasks') return { ok: true, tasks: [] }
      throw Error('bad route')
    }
  })
  // Evaluate the compiled, serialized functions in separate fixture documents,
  // as Chrome would. This does not emulate Chrome permission enforcement.
  await page.exposeFunction('injectStub', async (target, world, code, args) => {
    const dest = target.tabId === 7 ? dash : article
    inject.push({ target, world })
    if (dest === dash) {
      assert.equal(world, 'MAIN')
      if (args[0].kind !== 'check') assert.deepEqual(target.documentIds, ['dash'])
    } else assert.equal(world, undefined)
    const result = await dest.evaluate('(' + code + ')(...' + JSON.stringify(args) + ')')
    return [{ result, documentId: dest === dash ? 'dash' : 'article' }]
  })
  await page.exposeFunction('permitStub', async (item) => {
    permissions.push(item)
    return true
  })
  await page.exposeFunction('brainStub', async (url, opts) => {
    assert.ok(url.startsWith('http://127.0.0.1:8081/api/v1/'))
    assert.equal(opts.headers.Authorization, 'Bearer ' + 'B'.repeat(34))
    if (url.endsWith('summary')) return { total: 0 }
    if (opts.method === 'POST') {
      notes.push({ ...JSON.parse(opts.body), id: 'note-1' })
      return notes[0]
    }
    return notes
  })
  await page.addInitScript(() => {
    const event = () => ({
      addListener(fn) {
        this.fn = fn
      },
      removeListener() {},
    })
    window.chrome = window.chrome || {}
    Object.assign(chrome, {
      windows: { getCurrent: async () => ({ id: 82 }) },
      runtime: { sendMessage: async () => null, onMessage: event() },
      permissions: { request: permitStub, remove: async () => true },
      tabs: {
        onActivated: event(),
        onUpdated: event(),
        query: async (o) =>
          o.active
            ? [{ url: 'https://reading.example/?session=PRIVATE', id: 8 }]
            : [{ url: 'http://127.0.0.1:5000/', id: 7 }],
      },
      scripting: {
        executeScript: ({ target, world, func, args }) =>
          window.injectStub(target, world, String(func), args),
      },
    })
    window.fetch = async (url, opts) => Response.json(await window.brainStub(url, opts))
  })
  await page.goto(local('chrome/panel.html'))
  await page.waitForSelector('.box')
  assert.equal(inject.length, 0)
  assert.equal(permissions.length, 0)
  await btn(page, 'Summarize page').click()
  const excerpt = page.locator('dialog textarea').last()
  const visible = await excerpt.inputValue()
  assert.match(visible, /flywheel/)
  assert.match(visible, /email hidden/)
  assert.doesNotMatch(visible, /PRIVATE|admin|sensitive/)
  await btn(page, 'Close').click()
  await page.evaluate(() => chrome.tabs.onActivated.fn({ windowId: 82, tabId: 10 }))
  await page.locator('.attached').waitFor({ state: 'detached' })
  await btn(page, 'New chat').click()
  await btn(page, 'Clear and start over').click()
  await article.evaluate(() => {
    const t = document.querySelector('#topic').firstChild,
      r = document.createRange()
    r.setStart(t, 2)
    r.setEnd(t, 10)
    window.getSelection().addRange(r)
  })
  await btn(page, 'Explain selection').click()
  assert.equal(await excerpt.inputValue(), 'flywheel')
  await btn(page, 'Run local reader').click()
  assert.match(await page.locator('.reply').textContent(), /flywheel/)
  await btn(page, 'New chat').click()
  await btn(page, 'Clear and start over').click()
  await btn(page, 'Connections').click()
  await btn(page, 'Link dashboard').click()
  await page.getByText('Linked as Demo').waitFor()
  await page.getByLabel('Second Brain API token').fill('B'.repeat(34))
  await btn(page, 'Link Second Brain').click()
  await page.getByText('Connected for this panel session').waitFor()
  await btn(page, 'Use JARVIS Local').click()
  assert.equal(posts.length, 0)
  await btn(page, 'Summarize page').click()
  await page.getByText(/Excerpt limited/).waitFor()
  const firstPreview = await page.locator('dialog details p').textContent()
  await btn(page, 'Next passage').click()
  assert.notEqual(await page.locator('dialog details p').textContent(), firstPreview)
  const preview = await page.locator('dialog details p').textContent()
  assert.equal(preview.length, 1000)
  assert.doesNotMatch(preview, /PRIVATE|sensitive|reading\.example/)
  assert.equal(posts.length, 0)
  await btn(page, 'Send to local JARVIS').click()
  await page.locator('.reply').waitFor()
  assert.deepEqual(posts[0], ['/api/offline', { mode: 'chat', model: 'local:1', question: preview }])
  assert.equal(await page.locator('.reply script').count(), 0)
  await btn(page, 'Save note').click()
  await page.getByLabel('Title', { exact: true }).fill('My first note')
  assert.equal(notes.length, 0)
  await btn(page, 'Save note').last().click()
  await page.getByText('Note saved to Second Brain').waitFor()
  assert.equal(notes.length, 1)
  assert.equal(notes[0].title, 'My first note')
  await btn(page, 'Task').click()
  await page.getByLabel('Title', { exact: true }).fill('Review new flywheel')
  assert.equal(posts.length, 1)
  await btn(page, 'Create task').click()
  await page.getByText('JARVIS task created').waitFor()
  assert.equal(posts[1][0], '/api/personal/tasks')
  assert.equal(posts[1][1].title, 'Review new flywheel')
  await btn(page, 'Connections').click()
  await page.getByLabel('JARVIS Cloud', { exact: true }).check()
  await btn(page, 'Use JARVIS Cloud').click()
  await page.getByLabel('Your question').fill('One question')
  await btn(page, 'Review question').click()
  await page.getByText('Question only.', { exact: false }).waitFor()
  assert.equal(posts.length, 2)
  await btn(page, 'Approve and send to NVIDIA').click()
  await page.getByText('Cloud response', { exact: true }).waitFor()
  assert.deepEqual(posts[2], [
    '/api/council',
    { model: 'test-cloud', role: 'research', mode: 'single', consent: true, question: 'One question' },
  ])
  await btn(page, 'Projects').click()
  await btn(page, 'Find notes').click()
  await btn(page, 'Search Second Brain').click()
  await page.getByText('My first note', { exact: true }).click()
  await btn(page, 'Attach to question').click()
  await dash.evaluate(() => {
    window.operator = 'Other'
  })
  await page.getByLabel('Your question').fill('Do not send')
  await btn(page, 'Review question').click()
  await btn(page, 'Approve and send to NVIDIA').click()
  await page.getByText(/operator changed/).waitFor()
  assert.equal(posts.length, 3)
  await btn(page, 'Close').click()
  await btn(page, 'Connections').click()
  await btn(page, 'Revoke local access').click()
  await btn(page, 'Revoke and clear').click()
  assert.equal(await page.locator('.exchange').count(), 0)
  for (const size of [
    [320, 600],
    [360, 740],
    [420, 900],
  ]) {
    await page.setViewportSize({ width: size[0], height: size[1] })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  }
  console.log(
    'Panel passed: page filters, selection, local model, preview, project writes and readback, cloud consent, operator change, revoke.',
  )
}
try {
  await demo()
  await integratedPanel()
  assert.deepEqual(errors, [])
} catch (e) {
  console.error(errors)
  for (const context of browser.contexts())
    for (const p of context.pages())
      console.error(p.url(), (await p.locator('body').innerText()).slice(-900))
  throw e
} finally {
  await browser.close()
}
