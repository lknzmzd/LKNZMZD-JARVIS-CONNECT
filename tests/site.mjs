import { chromium } from 'playwright'
import { readFileSync as file, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { unzipSync } from 'fflate'
import assert from 'node:assert/strict'
import { extname } from 'node:path'
const root = 'dist/site'
const manifest = JSON.parse(file('dist/chrome/manifest.json'))
const id = createHash('sha256')
  .update(Buffer.from(manifest.key, 'base64'))
  .digest('hex')
  .slice(0, 32)
  .replace(/./g, (x) => String.fromCharCode(97 + parseInt(x, 16)))
const bundle = 'LKNZMZD-JARVIS-Connect-' + manifest.version + '-'
assert.deepEqual(
  JSON.parse(
    new TextDecoder().decode(
      unzipSync(file(root + '/downloads/' + bundle + 'Chrome.zip'))['manifest.json'],
    ),
  ),
  manifest,
)
assert.ok(file(root + '/site.js', 'utf8').includes(id))
assert.ok(!file(root + '/index.html', 'utf8').includes('@icon'))
const origin = 'https://lknzmzd-jarvis-connect.pages.dev'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || undefined,
  args: ['--disable-gpu', '--disable-software-rasterizer'],
})
try {
  const p = await browser.newPage({ viewport: { width: 1380, height: 940 }, acceptDownloads: true })
  const errors = [],
    outside = []
  p.setDefaultTimeout(7500)
  p.on('pageerror', (e) => errors.push(String(e)))
  const rules = file(root + '/_headers', 'utf8')
    .split('\n')
    .filter((l) => l.startsWith('  ') && !l.includes('Content-Disposition'))
  const headers = Object.fromEntries(
    rules.map((line) => {
      const [key, ...v] = line.split(': ')
      return [key.trim(), v.join(': ')]
    }),
  )
  await p.route('**/*', async (r) => {
    const url = new URL(r.request().url())
    if (![origin, 'https://preview.example'].includes(url.origin)) {
      outside.push(url.origin)
      return r.abort()
    }
    const path = root + (url.pathname === '/' ? '/index.html' : url.pathname)
    if (!existsSync(path)) {
      errors.push(path)
      return r.abort()
    }
    const mime = {
      '.html': 'text/html; charset=utf-8',
      '.js': 'text/javascript',
      '.css': 'text/css',
      '.woff2': 'font/woff2',
      '.zip': 'application/zip',
      '.svg': 'image/svg+xml',
    }[extname(path)]
    return r.fulfill({ path, headers, contentType: mime })
  })
  await p.goto(origin + '/')
  const btn = (name) => p.getByRole('button', { name, exact: true }).first()
  await btn('Open side panel').click()
  assert.match(await p.locator('#reason').textContent(), /could not reach/)
  await btn('Close dialog').click()
  const download = p.waitForEvent('download')
  await p.getByText('Download ZIP').first().click()
  assert.equal((await download).suggestedFilename(), bundle + 'Chrome.zip')
  await p.evaluate(() => {
    window.opened = []
    window.chrome = window.chrome || {}
    window.chrome.runtime = {
      sendMessage: (id, payload, done) => {
        window.opened.push({ id, payload })
        done({ status: 'opened' })
      },
    }
  })
  for (const [name, view] of [
    ['Open side panel', 'chat'],
    ['Connect JARVIS', 'jarvis'],
    ['Link Second Brain', 'brain'],
    ['Open projects', 'projects'],
  ]) {
    await btn(name).click()
    assert.deepEqual(await p.evaluate(() => window.opened.at(-1)), {
      id,
      payload: { type: 'jarvis.open', view },
    })
  }
  await p.evaluate(
    () => (window.chrome.runtime.sendMessage = (id, payload, done) => done({ status: 'toolbar' })),
  )
  await btn('Open projects').click()
  assert.match(await p.locator('#reason').textContent(), /toolbar/)
  await p.keyboard.press('Escape')
  const links = await p.locator('a').evaluateAll((nodes) => nodes.map((a) => a.getAttribute('href')))
  for (const link of links) {
    if (link.startsWith('#')) assert.equal(await p.locator(link).count(), 1)
    else if (!link.startsWith('http')) assert.ok(existsSync(root + '/' + link))
  }
  for (const filename of ['', 'cloudflare.html']) {
    await p.goto(origin + '/' + filename)
    for (const width of [320, 390, 768, 820, 1100, 1440]) {
      await p.setViewportSize({ width, height: 860 })
      assert.ok(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'layout overflow ' + width + ' ' + filename,
      )
    }
  }
  await p.goto(origin + '/demo.html')
  await btn('Explain selection').click()
  await btn('Run offline demo').click()
  assert.match(await p.locator('.reply').textContent(), /boat/)
  await p.goto('https://preview.example/')
  await btn('Open side panel').click()
  assert.match(await p.locator('#reason').textContent(), /outside/)
  assert.deepEqual(outside, [])
  assert.deepEqual(errors, [])
  console.log(
    'Site passed: 6 widths, 4 button routes, fallback, bundle, link targets, demo under CSP, no external traffic.',
  )
} finally {
  await browser.close()
}
