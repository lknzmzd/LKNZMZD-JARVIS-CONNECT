const extensionID = '@id'
const allowedHosts = JSON.parse('@hosts')
const $ = (q) => document.querySelector(q)
const dialog = $('#fallback')
let hide
function status(message) {
  clearTimeout(hide)
  const target = $('#status')
  target.textContent = message
  target.hidden = false
  hide = setTimeout(() => (target.hidden = true), 5500)
}
const instructions = {
  chat: ['Open side panel', 'On an article, click the JARVIS Connect toolbar icon and choose Chat.'],
  jarvis: [
    'Connect JARVIS',
    'Open Connections in the extension. Sign in to your local dashboard and select Link dashboard.',
  ],
  brain: [
    'Link Second Brain',
    'Open Connections in the extension. Enter your API token there and select Link Second Brain.',
  ],
  projects: [
    'Open projects',
    'Open the extension and choose Projects. Link JARVIS before creating a reminder.',
  ],
}
function fallback(view, why) {
  $('#reason').textContent = why
  $('#stepTitle').textContent = instructions[view][0]
  $('#step').textContent = instructions[view][1]
  if (!dialog.open) dialog.showModal()
}
let launching = false
function launch(view) {
  if (launching || !Object.hasOwn(instructions, view)) return
  if (!allowedHosts.includes(location.origin))
    return fallback(
      view,
      'This copy is outside the configured website addresses. Use the extension toolbar icon in Chrome.',
    )
  const missing =
    'Chrome could not reach JARVIS Connect. Install this build in the same Chrome profile, then try again.'
  if (!window.chrome?.runtime?.sendMessage) return fallback(view, missing)
  launching = true
  let finished = false
  const settle = (reply) => {
    if (finished) return
    finished = true
    launching = false
    if (reply?.status === 'opened')
      return status('Panel requested. Complete the next step inside JARVIS Connect.')
    if (reply?.status === 'wait') return status('Please wait a moment before opening the panel again.')
    if (reply?.status === 'toolbar')
      return fallback(
        view,
        'Chrome requires a toolbar click. Open JARVIS Connect within 20 seconds to continue.',
      )
    fallback(view, missing)
  }
  setTimeout(() => settle(null), 3500)
  try {
    window.chrome.runtime.sendMessage(extensionID, { type: 'jarvis.open', view }, (reply) =>
      settle(window.chrome.runtime.lastError ? null : reply),
    )
  } catch {
    settle(null)
  }
}
document
  .querySelectorAll('[data-open]')
  .forEach((button) => button.addEventListener('click', () => launch(button.dataset.open)))
document.querySelectorAll('[data-copy]').forEach((button) =>
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy)
      status('Copied ' + button.dataset.copy)
    } catch {
      window.getSelection().selectAllChildren(button)
      status('Text selected. Use your keyboard to copy it.')
    }
  }),
)
if (dialog) {
  dialog.querySelector('.close').onclick = () => dialog.close()
  dialog.querySelector('a[href="#setup"]').onclick = () => dialog.close()
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog && e.clientX < dialog.getBoundingClientRect().left) dialog.close()
  })
}
if ($('#menu')) {
  const toggle = (open) => {
    document.querySelector('nav').classList.toggle('open', open)
    $('#menu').setAttribute('aria-expanded', String(open))
  }
  $('#menu').onclick = () => toggle($('#menu').getAttribute('aria-expanded') !== 'true')
  document.querySelectorAll('nav a').forEach((a) => (a.onclick = () => toggle(false)))
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') toggle(false)
  })
}
// Project a rippled torus knot as layered teal filaments and independent orbits.
function draw() {
  const c = $('#art').getContext('2d')
  c.setTransform(2.5, 0, 0, 2.5, 750, 630)
  const pi = Math.PI,
    tau = 2 * pi,
    sin = Math.sin,
    cos = Math.cos
  let seed = 462
  const rand = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296
  function circle(x, y, r, color) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    c.fill()
  }
  const mist = c.createRadialGradient(0, 0, 40, 0, 0, 234)
  mist.addColorStop(0, 'rgba(215,255,247,.08)')
  mist.addColorStop(0.58, 'rgba(61,205,173,.14)')
  mist.addColorStop(1, 'rgba(255,255,255,0)')
  circle(0, 0, 235, mist)
  for (let i = 0; i < 800; i++) {
    const a = rand() * tau,
      r = 80 + rand() * 184
    circle(cos(a) * r, sin(a) * r * 0.9, rand() * 0.84, 'rgba(12,121,112,' + rand() * 0.36 + ')')
  }
  for (const [w, h, a, d] of [
    [238, 196, 0.36, 0],
    [268, 141, -0.57, 4],
    [207, 207, 0.7, 3],
    [236, 109, 0.72, 0],
  ]) {
    c.beginPath()
    c.ellipse(0, 0, w, h, a, 0, tau)
    c.lineWidth = 0.85
    c.setLineDash(d ? [d, d + 2] : [])
    c.strokeStyle = 'rgba(6,116,102,.21)'
    c.stroke()
  }
  c.setLineDash([])
  for (const [x, y, r] of [
    [-210, 87, 4],
    [115, 173, 3],
    [62, -198, 3],
    [-113, 174, 3],
    [222, 43, 5],
    [-71, -192, 2],
    [-239, -5, 2],
    [234, -99, 2],
  ]) {
    circle(x, y, r + 4, '#0eac9014')
    circle(x, y, r, '#149580')
  }
  const strand = (u, v) => {
    const a = u * 3 + v
    const radius = 128 + 38 * cos(a) + 13 * sin(2 * u - v)
    const x = radius * cos(2 * u),
      y = radius * sin(2 * u),
      z = 69 * sin(a) + 19 * sin(v)
    return [x * 0.91 + y * 0.31 - z * 0.26, y * 0.8 - x * 0.4 + z * 0.44, z * cos(u)]
  }
  for (let i = 0; i <= 124; i++) {
    const t = i / 124,
      v = (t - 0.5) * 2.46
    c.beginPath()
    for (let n = 0; n <= 900; n++) {
      const u = (n * tau) / 900
      const [x, y] = strand(u, v)
      if (!n) c.moveTo(x, y)
      else c.lineTo(x, y)
    }
    const g = c.createLinearGradient(-90, -170, 115, 148)
    g.addColorStop(0, 'rgba(48,212,182,.48)')
    g.addColorStop(0.35, 'rgba(0,169,141,.34)')
    g.addColorStop(0.67, 'rgba(0,93,96,.44)')
    g.addColorStop(1, 'rgba(0,50,59,.8)')
    c.strokeStyle = g
    c.lineWidth = 0.66 + 0.25 * cos(t * 6)
    c.stroke()
  }
  for (let i = 0; i < 1180; i++) {
    const [x, y] = strand(rand() * tau, (rand() - 0.5) * 2.46)
    circle(x, y, 0.23 + rand() * 0.6, '#eafff8aa')
  }
}
if ($('#art')) draw()
