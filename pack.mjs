import { website } from './website.mjs'
import {
  readFileSync as read,
  writeFileSync as write,
  mkdirSync,
  readdirSync,
  statSync,
  copyFileSync,
} from 'node:fs'
import { zipSync, unzipSync } from 'fflate'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
const { version } = JSON.parse(read('package.json'))
const prefix = 'LKNZMZD-JARVIS-Connect-' + version + '-'
assert.equal(JSON.parse(read('dist/chrome/manifest.json')).version, version)
mkdirSync('release', { recursive: true })
const entries = (paths) => {
  const result = {}
  function add(p, name) {
    if (statSync(p).isDirectory())
      for (const item of readdirSync(p).sort()) add(p + '/' + item, (name ? name + '/' : '') + item)
    else result[name] = new Uint8Array(read(p))
  }
  for (const [p, n] of paths) add(p, n)
  return result
}
function pack(path, files) {
  for (const name of Object.keys(files))
    assert.ok(!name.includes('..') && !name.startsWith('/') && !name.includes('node_modules'))
  const zip = zipSync(files, { level: 9, mtime: new Date(2026, 0, 1) })
  const decoded = unzipSync(zip)
  assert.deepEqual(Object.keys(decoded).sort(), Object.keys(files).sort())
  for (const [name, bytes] of Object.entries(files)) {
    assert.ok(Buffer.from(bytes).equals(Buffer.from(decoded[name])), 'ZIP mismatch in ' + name)
  }
  write('release/' + prefix + path + '.zip', zip)
}
const source = [
  'README.md',
  'web',
  'website.mjs',
  '.node-version',
  'docs',
  'src',
  'static',
  'build.mjs',
  'pack.mjs',
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'tests',
  '.gitignore',
  '.github',
]
pack('Chrome', entries([['dist/chrome', '']]))
website(prefix)
pack('Cloudflare', entries([['dist/site', '']]))
pack('Source', entries(source.map((p) => [p, p])))
copyFileSync('dist/demo.html', 'release/' + prefix + 'Demo.html')
for (const x of ['Chrome.zip', 'Source.zip', 'Demo.html', 'Cloudflare.zip']) {
  const name = prefix + x
  console.log(
    createHash('sha256')
      .update(read('release/' + name))
      .digest('hex'),
    name,
  )
}
