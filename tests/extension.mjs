// Requires a full Chromium build. CI installs Playwright Chromium with its UI.
import { chromium } from 'playwright'
import { resolve } from 'node:path'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
const path = resolve('dist/chrome'),
  dir = mkdtempSync(tmpdir() + '/jarvis-smoke-')
let ctx
try {
  ctx = await chromium.launchPersistentContext(dir, {
    channel: 'chromium',
    headless: true,
    executablePath: process.env.CHROME_BIN || undefined,
    ignoreDefaultArgs: ['--disable-extensions'],
    timeout: 30000,
    args: [
      '--disable-extensions-except=' + path,
      '--load-extension=' + path,
      '--disable-gpu',
      '--disable-software-rasterizer',
    ],
  })
  const worker =
    ctx.serviceWorkers()[0] || (await ctx.waitForEvent('serviceworker', { timeout: 12000 }))
  const id = new URL(worker.url()).hostname
  assert.ok(worker.url().endsWith('/worker.js'))
  const panel = await ctx.newPage()
  const errors = []
  panel.on('pageerror', (err) => errors.push(err.message))
  await panel.goto('chrome-extension://' + id + '/panel.html')
  await panel.getByText('Explain selection', { exact: true }).waitFor()
  const status = await panel.evaluate(async () => ({
    name: chrome.runtime.getManifest().name,
    optional: await chrome.permissions.contains({ origins: ['http://127.0.0.1/*'] }),
    available:
      typeof chrome.sidePanel.open === 'function' &&
      typeof chrome.scripting.executeScript === 'function',
  }))
  assert.deepEqual(status, { name: 'LKNZMZD JARVIS Connect', optional: false, available: true })
  await panel.getByRole('button', { name: 'Projects', exact: true }).click()
  await panel.getByText('Second Brain', { exact: true }).waitFor()
  await panel.getByRole('button', { name: 'Connections', exact: true }).click()
  await panel.getByText('JARVIS dashboard', { exact: true }).waitFor()
  assert.deepEqual(errors, [])
  console.log('Unpacked extension, worker, panel page, default permissions and settings passed.')
} finally {
  await ctx?.close()
  rmSync(dir, { recursive: true, force: true })
}
