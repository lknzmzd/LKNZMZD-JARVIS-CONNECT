import { useEffect, useRef } from 'react'

export function Mark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="18" fill="#073f3f" />
      {[0, 60, 120].map((a) => (
        <ellipse
          key={a}
          cx="32"
          cy="32"
          rx="10"
          ry="23"
          transform={'rotate(' + a + ' 32 32)'}
          fill="none"
          stroke="#77f3d9"
          strokeWidth="2.6"
        />
      ))}
      <circle cx="32" cy="32" r="4" fill="white" />
    </svg>
  )
}

function generator(seed: number) {
  return () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296
}
export function Orb() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!.getContext('2d')!
    c.setTransform(3, 0, 0, 3, 420, 211)
    c.clearRect(-140, -71, 280, 142)
    const random = generator(302)
    const tau = Math.PI * 2
    const glow = c.createRadialGradient(0, 0, 1, 0, 0, 66)
    glow.addColorStop(0, '#e1fff9')
    glow.addColorStop(0.59, '#5cddc755')
    glow.addColorStop(1, '#73ffe200')
    c.fillStyle = glow
    c.fillRect(-70, -70, 140, 140)
    for (let i = 0; i < 180; i++) {
      const a = random() * tau,
        r = 50 + random() * 76
      c.fillStyle = 'rgba(16,168,143,' + (0.07 + random() * 0.42) + ')'
      c.beginPath()
      c.arc(Math.cos(a) * r, Math.sin(a) * r * 0.58, random() * 0.9, tau * 0, tau)
      c.fill()
    }
    for (let i = 0; i < 108; i++) {
      const k = (i / 108) * tau
      const angle = Math.sin(k) * 0.76 - 0.4
      c.beginPath()
      for (let j = 0; j <= 260; j++) {
        const a = (tau * j) / 260,
          r = 42 + 7 * Math.cos(a * 3 + k) + 4 * Math.cos(a * 2 - k * 2)
        const x = Math.cos(a) * r,
          y = Math.sin(a) * r * (0.67 + 0.27 * Math.cos(k * 2))
        const px = x * Math.cos(angle) - y * Math.sin(angle),
          py = x * Math.sin(angle) + y * Math.cos(angle)
        if (!j) c.moveTo(px, py)
        else c.lineTo(px, py)
      }
      const g = c.createLinearGradient(-38, -40, 32, 49)
      g.addColorStop(0, 'rgba(39,225,199,.55)')
      g.addColorStop(0.42, 'rgba(0,172,154,.25)')
      g.addColorStop(0.75, 'rgba(0,113,116,.36)')
      g.addColorStop(1, 'rgba(4,58,80,.72)')
      c.strokeStyle = g
      c.lineWidth = 0.49
      c.stroke()
    }
    const inner = c.createRadialGradient(-4, -6, 0, 0, 0, 26)
    inner.addColorStop(0, '#fff')
    inner.addColorStop(0.57, '#ffffffaa')
    inner.addColorStop(1, '#ffffff00')
    c.fillStyle = inner
    c.fillRect(-30, -30, 60, 60)
  }, [])
  return <canvas aria-hidden="true" ref={ref} width="840" height="426" className="orb" />
}

// An original schematic landscape. The main cable is a parabola under uniform
// deck load. Vertical suspenders terminate at the deck instead of crossing it.
export function Bridge({ second }: { second: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!.getContext('2d')!,
      rng = generator(512)
    c.setTransform(2, 0, 0, 2, 0, 0)
    const W = 1080,
      H = 446
    function line(x: number, y: number, u: number, v: number, color: string, w = 1) {
      c.strokeStyle = color
      c.lineWidth = w
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(u, v)
      c.stroke()
    }
    function box(x: number, y: number, w: number, h: number, color: string) {
      c.fillStyle = color
      c.fillRect(x, y, w, h)
    }
    function poly(points: number[][], color: string) {
      c.fillStyle = color
      c.beginPath()
      points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
      c.closePath()
      c.fill()
    }
    function pine(x: number, y: number, h: number, color: string) {
      line(x, y, x, y - h * 0.78, color, Math.max(0.5, h / 46))
      for (let k = 0; k < 6; k++) {
        const b = y - h * (0.64 - k * 0.115),
          w = h * (0.055 + 0.019 * k)
        poly(
          [
            [x, b - h * 0.36],
            [x - w, b],
            [x, b - h * 0.06],
            [x + w, b],
          ],
          color,
        )
      }
    }
    const sky = c.createLinearGradient(0, 0, 0, 286)
    sky.addColorStop(0, second ? '#86acbb' : '#a3d8d6')
    sky.addColorStop(0.61, '#f8eaca')
    sky.addColorStop(1, '#ffc386')
    c.fillStyle = sky
    c.fillRect(0, 0, W, H)
    c.fillStyle = '#fffae1'
    c.beginPath()
    c.arc(second ? 382 : 644, 106, 54, 0, Math.PI * 2)
    c.fill()
    for (let i = 0; i < 45; i++) {
      const x = rng() * W,
        y = rng() * 160,
        w = 30 + rng() * 190
      poly(
        [
          [x, y],
          [x + w * 0.48, y - rng() * 5],
          [x + w, y],
          [x + w * 0.6, y + 1],
        ],
        '#ffffeb50',
      )
    }
    function ridge(points: number[][], color: string, noise: number, forest = 0) {
      const shape: number[][] = []
      for (let i = 0; i < points.length - 1; i++) {
        const [x0, y0] = points[i],
          [x1, y1] = points[i + 1]
        for (let x = x0; x < x1; x += 3) {
          const y =
            y0 +
            ((y1 - y0) * (x - x0)) / (x1 - x0) +
            noise * (rng() - 0.5 + Math.sin(x * 0.09) * 0.44 + Math.sin(x * 0.03))
          shape.push([x, y])
          if (forest && rng() > 0.25) pine(x, y + 3, forest * (0.18 + rng()), color)
        }
      }
      const bottom = Math.max(...points.map((p) => p[1])) + 15
      poly([...shape, [points.at(-1)![0], bottom], [points[0][0], bottom]], color)
    }
    ridge(
      [
        [-10, 105],
        [110, 62],
        [223, 147],
        [384, 100],
        [493, 173],
        [563, 158],
        [704, 204],
        [851, 111],
        [969, 89],
        [1090, 129],
        [1091, 300],
      ],
      '#a9c5b9',
      6,
    )
    ridge(
      [
        [-10, 135],
        [120, 158],
        [220, 130],
        [420, 218],
        [556, 197],
        [703, 246],
        [791, 172],
        [880, 158],
        [1030, 100],
        [1090, 120],
        [1091, 300],
      ],
      '#7aada7',
      6,
    )
    ridge(
      [
        [-10, 91],
        [110, 148],
        [190, 155],
        [366, 232],
        [540, 256],
        [682, 238],
        [720, 245],
        [880, 191],
        [1090, 155],
        [1091, 300],
      ],
      '#508d8d',
      5,
      9,
    )
    ridge(
      [
        [-10, 146],
        [74, 158],
        [182, 198],
        [260, 211],
        [343, 254],
        [546, 283],
        [674, 284],
        [865, 215],
        [946, 220],
        [1090, 169],
        [1091, 307],
      ],
      '#2f7279',
      5,
      12,
    )
    const water = c.createLinearGradient(0, 283, 0, H)
    water.addColorStop(0, '#bcdacf')
    water.addColorStop(1, '#36848d')
    c.fillStyle = water
    c.fillRect(0, 283, W, H - 283)
    for (let i = 0; i < 810; i++) {
      const x = rng() * W,
        y = 285 + rng() * 170
      box(
        x,
        y,
        rng() * 49,
        0.5 + rng() * 0.95,
        Math.abs(x - 634) < rng() * 112 ? '#ffebc1ac' : rng() > 0.6 ? '#deefd557' : '#08596c29',
      )
    }
    const deck = (x: number) => 199 + 0.029 * x
    const towers = [281, 807]
    const cable = (x: number) =>
      x < 281
        ? 46 + 150 * (1 - Math.pow(x / 281, 1.65))
        : x > 807
          ? 61 + 159 * (1 - Math.pow((1080 - x) / 273, 1.65))
          : deck(x) - 28 - 133 * Math.pow((x - 544) / 263, 2)
    for (const dx of [-13, 0]) {
      const col = dx ? '#843c2c' : '#d7592d'
      for (let x = 0; x < W; x += 12) line(x + dx, cable(x), x + dx, deck(x), '#824435', 0.94)
      for (let x = 0; x < W; x += 2) line(x + dx, cable(x), x + 2 + dx, cable(x + 2), col, 3.8)
      for (const x of towers) {
        const y = cable(x) - 7
        poly(
          [
            [x + dx - 5, y],
            [x + dx + 5, y],
            [x + dx + 8, 302],
            [x + dx - 8, 302],
          ],
          col,
        )
        line(x + dx - 5, y, x + dx - 8, 302, '#ffb45c', 1.65)
        for (let k = 0; k < 5; k++) box(x - 19, y + 8 + 32 * k, 25, 5, col)
        box(x + dx - 7, y, 14, 4, '#a8402c')
        box(x + dx - 12, 296, 24, 11, '#5c5343')
        box(x + dx - 15, 305, 30, 4, '#284854')
      }
    }
    for (let x = 0; x < W; x += 12) {
      line(x, deck(x), x + 6, deck(x) + 10, '#813a25', 1.6)
      line(x + 6, deck(x) + 10, x + 12, deck(x + 12), '#753d30', 1.4)
      line(x, deck(x), x, deck(x) - 6, '#692c1c', 0.85)
    }
    for (const h of [-6, 0, 10])
      line(0, deck(0) + h, W, deck(W) + h, h === 0 ? '#ab4226' : '#682b1d', h === -6 ? 1 : 3.5)
    for (const x of [70, 146, 968, 1029]) box(x, deck(x) + 10, 8, 90, '#783b2d')
    ridge(
      [
        [-10, 160],
        [76, 192],
        [160, 230],
        [193, 276],
        [273, 324],
        [334, 333],
        [360, 346],
      ],
      '#174b52',
      6,
      18,
    )
    ridge(
      [
        [712, 334],
        [772, 315],
        [898, 287],
        [943, 233],
        [1090, 189],
      ],
      '#16545c',
      5,
      19,
    )
    ridge(
      [
        [-10, 240],
        [80, 269],
        [151, 341],
        [241, 393],
        [373, 435],
        [404, 470],
      ],
      '#103940',
      10,
      35,
    )
    ridge(
      [
        [776, 462],
        [857, 381],
        [968, 332],
        [1035, 266],
        [1090, 267],
      ],
      '#123f49',
      7,
      34,
    )
    for (let i = 0; i < 94; i++) {
      const x = rng() * 245
      pine(x, 418 + x * 0.26, 89 + rng() * 200 - x * 0.62, '#092f37')
      pine(W - x, 430 + x * 0.2, 79 + rng() * 146 - x * 0.49, '#0a3038')
    }
    for (const [x, y, a] of [
      [420, 59, 12],
      [453, 70, 8],
      [476, 50, 6],
      [916, 70, 7],
      [931, 63, 5],
    ]) {
      c.strokeStyle = '#164756'
      c.lineWidth = 1.8
      c.beginPath()
      c.moveTo(x - a, y - 3)
      c.quadraticCurveTo(x - 3, y - 4, x, y + 3)
      c.quadraticCurveTo(x + 2, y - 2, x + a, y - 4)
      c.stroke()
    }
    const img = c.getImageData(0, 0, W * 2, H * 2)
    for (let i = 0; i < img.data.length; i += 4) {
      const grain = (rng() - 0.5) * 12
      for (let j = 0; j < 3; j++) img.data[i + j] += grain
    }
    c.putImageData(img, 0, 0)
  }, [second])
  return (
    <canvas
      className="bridge"
      width="2160"
      height="892"
      ref={ref}
      role="img"
      aria-label="An orange suspension bridge spans a tree-lined mountain lake at sunrise."
    />
  )
}
