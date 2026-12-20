import { build } from 'esbuild'
import { cpSync, readFileSync as read, writeFileSync as write, rmSync, mkdirSync } from 'node:fs'
const root = 'dist/chrome/'
rmSync('dist', { recursive: true, force: true })
mkdirSync(root, { recursive: true })
cpSync('static', root, { recursive: true })
const opts = {
  bundle: true,
  target: 'chrome116',
  format: 'iife',
  legalComments: 'none',
  minify: true,
  define: { 'process.env.NODE_ENV': '"production"' },
}
await build({ ...opts, entryPoints: ['src/worker.ts'], outfile: root + 'worker.js' })
const styles = read('src/app.css', 'utf8')
const head =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>LKNZMZD · JARVIS Connect</title>'
const body = '</head><body><div id="root"></div>'
const notices = ['react', 'react-dom', 'scheduler', 'lucide-react', '@fontsource-variable/inter']
  .map((p) => p + '\n' + read('node_modules/' + p + '/LICENSE', 'utf8'))
  .join('\n\n')
write(root + 'NOTICES.txt', notices)
for (const demo of [false, true]) {
  const result = await build({
    ...opts,
    entryPoints: ['src/main.tsx'],
    write: false,
    define: { ...opts.define, DEMO: JSON.stringify(demo) },
  })
  const js = result.outputFiles[0].text
  let css = ''
  for (const name of ['latin', 'latin-ext']) {
    const data = read(
      'node_modules/@fontsource-variable/inter/files/inter-' + name + '-wght-normal.woff2',
    )
    const src = demo ? 'data:font/woff2;base64,' + data.toString('base64') : name + '.woff2'
    if (!demo) write(root + src, data)
    css +=
      '@font-face{font-family:Inter;src:url(' +
      src +
      ') format("woff2");font-weight:100 900;font-display:swap;unicode-range:' +
      (name === 'latin'
        ? 'U+0000-00FF,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+FEFF,U+FFFD'
        : 'U+0100-02FF,U+1E00-1EFF,U+20A0-20AB') +
      '}\n'
  }
  css += styles
  if (!demo) {
    write(root + 'panel.js', js)
    write(root + 'panel.css', css)
    write(
      root + 'panel.html',
      head +
        '<link rel="stylesheet" href="panel.css">' +
        body +
        '<script src="panel.js"></script></body></html>',
    )
  } else {
    write('dist/hosted-demo.js', js)
    write('dist/hosted-demo.css', css)
    write(
      'dist/hosted-demo.html',
      head +
        '<link rel="stylesheet" href="demo.css">' +
        body +
        '<script src="demo.js"></script></body></html>',
    )
    write(
      'dist/demo.html',
      head +
        "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'\"><style>" +
        css +
        '</style>' +
        body +
        '<script>' +
        js.replaceAll(/<\/script/gi, '<\\/script') +
        '</script><!--\n' +
        notices.replaceAll('--', '—') +
        '\n--></body></html>',
    )
  }
}
