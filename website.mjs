import { mkdirSync, readFileSync as read, writeFileSync as write, copyFileSync as copy } from 'node:fs'
import { createHash } from 'node:crypto'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as Icons from 'lucide-react'
const brand = {
  chrome:
    '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4.3"/><path d="M12 7.7h9M8.2 14.2 3.5 6.5m12.2 7.7-4.4 7.6"/>',
  github:
    '<path d="M9 22v-3.1c-4 .9-4-1.6-5.7-2.1M15 22v-3.8c0-1-.3-1.6-.9-2 3.1-.4 6.5-1.5 6.5-7 0-1.4-.5-2.5-1.4-3.4.2-.8.3-2.2-.2-3.6-1.7 0-3 .8-4 1.5a14.6 14.6 0 0 0-6 0C8 3 6.7 2.2 5 2.2c-.5 1.4-.4 2.8-.2 3.6a4.9 4.9 0 0 0-1.4 3.4c0 5.5 3.4 6.6 6.5 7-.6.4-.9 1-.9 2v1.1"/>',
}
function icon(name) {
  if (brand[name])
    return (
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      brand[name] +
      '</svg>'
    )
  const key = name.replace(/(^|-)(.)/g, (_, p, x) => x.toUpperCase())
  return renderToStaticMarkup(createElement(Icons[key], { 'aria-hidden': 'true' }))
}
export function website(prefix) {
  const root = 'dist/site/'
  mkdirSync(root + 'downloads', { recursive: true })
  const m = JSON.parse(read('static/manifest.json'))
  const id = createHash('sha256')
    .update(Buffer.from(m.key, 'base64'))
    .digest('hex')
    .slice(0, 32)
    .replace(/./g, (x) => String.fromCharCode(97 + parseInt(x, 16)))
  const hosts = m.externally_connectable.matches.map((p) => new URL(p).origin)
  for (const name of ['site.js', 'site.css', 'index.html', 'cloudflare.html', '404.html', '_headers', 'robots.txt', 'sitemap.xml']) {
    let data = read('web/' + name, 'utf8')
      .replaceAll('@version', m.version)
      .replaceAll('@chrome', prefix + 'Chrome.zip')
      .replaceAll('@id', id)
      .replaceAll('@hosts', JSON.stringify(hosts))
      .replace(/@icon\(([a-z-]+)\)/g, (_, name) => icon(name))
    write(root + name, data)
  }
  copy('release/' + prefix + 'Chrome.zip', root + 'downloads/' + prefix + 'Chrome.zip')
  copy('static/logo.svg', root + 'logo.svg')
  copy('dist/chrome/latin.woff2', root + 'inter.woff2')
  copy('dist/chrome/NOTICES.txt', root + 'NOTICES.txt')
  for (const f of ['html', 'css', 'js']) copy('dist/hosted-demo.' + f, root + 'demo.' + f)
}
