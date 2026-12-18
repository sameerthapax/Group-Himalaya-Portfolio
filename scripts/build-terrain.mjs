// Builds the hero's mountain range: a height field with one great pyramid of a
// mountain at its middle (long ridges, a lower summit on each shoulder),
// roughened a little with ridged noise and worn by simulated rainfall.
//
// Writes two files into public/images/terrain/:
//   height.png  mesh heights, 16 bits packed into red (high) and green (low)
//   shade.webp  three gray tiles stacked top to bottom: normal x, normal z, sun shadow (darkened in hollows)
// and public/images/intro/massif.webp: the same terrain from straight above, drawn
// like the intro's relief map of Nepal, so the map can hand over to the 3D scene.
//
// Run: node scripts/build-terrain.mjs   (needs cwebp on the PATH)
// The numbers under "World" are mirrored in src/three/range/terrain.ts.
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

// World -----------------------------------------------------------------------
const W = 2048
const H = 1024
const X0 = -20
const X1 = 20
const Z0 = -14
const Z1 = 6
const MAX_HEIGHT = 4
const MESH_W = 961
const MESH_H = 481
// Direction toward the sun: low from the left, so every face turned right is in shade.
const SUN = normalize([-0.8, 0.5, 0.33])

// The massif: one great pyramid with long ridges, a lower summit on its right
// shoulder, a smaller one on its left, and a snow dome in front on the right.
// `reach` is how far a face runs out from the summit; a ridge runs further.
// `ridges` are bearings (radians, 0 = toward +x, pi/2 = toward the viewer) with
// a strength each. Mirrored in PEAKS in src/three/range/terrain.ts.
const PEAKS = [
  { x: 0.8, z: -0.2, h: 3.6, reach: 3.15, bend: 1.06, ridges: [[0.12, 1], [2.86, 1], [1.12, 0.85], [-1.75, 0.7]] },
  { x: 4.3, z: 0.25, h: 2.15, reach: 2.1, bend: 1.05, ridges: [[0.25, 0.9], [3.0, 0.8], [1.35, 0.7]] },
  { x: -2.9, z: -0.5, h: 1.75, reach: 1.9, bend: 1.05, ridges: [[2.9, 0.9], [0.1, 0.7], [1.7, 0.6]] },
  { x: 5.6, z: 2.5, h: 1.0, reach: 2.7, bend: 0, ridges: [] },
]

// Noise -----------------------------------------------------------------------
function normalize(v) {
  const l = Math.hypot(...v)
  return v.map((c) => c / l)
}

function mulberry(seed) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const random = mulberry(1991)
const PERM = new Uint8Array(512)
{
  const p = Array.from({ length: 256 }, (_, i) => i)
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[p[i], p[j]] = [p[j], p[i]]
  }
  for (let i = 0; i < 512; i++) PERM[i] = p[i & 255]
}
const GRAD = Array.from({ length: 16 }, (_, i) => [Math.cos((i / 16) * Math.PI * 2), Math.sin((i / 16) * Math.PI * 2)])

// Gradient noise, roughly -1 to 1.
function noise(x, y) {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = x - xi
  const yf = y - yi
  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10)
  const v = yf * yf * yf * (yf * (yf * 6 - 15) + 10)
  const corner = (ix, iy, dx, dy) => {
    const g = GRAD[PERM[PERM[ix & 255] + (iy & 255)] & 15]
    return g[0] * dx + g[1] * dy
  }
  const a = corner(xi, yi, xf, yf)
  const b = corner(xi + 1, yi, xf - 1, yf)
  const c = corner(xi, yi + 1, xf, yf - 1)
  const d = corner(xi + 1, yi + 1, xf - 1, yf - 1)
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 1.41
}

function fbm(x, y, octaves) {
  let sum = 0
  let amp = 0.5
  for (let i = 0; i < octaves; i++) {
    sum += noise(x, y) * amp
    x = x * 2.03 + 17.1
    y = y * 2.03 - 9.7
    amp *= 0.5
  }
  return sum
}

// Sharp crests: each octave is folded, and crests carry more of the next octave.
function ridged(x, y, octaves) {
  let sum = 0
  let amp = 0.5
  let weight = 1
  for (let i = 0; i < octaves; i++) {
    let n = 1 - Math.abs(noise(x, y))
    n *= n * weight
    weight = Math.min(1, Math.max(0, n * 1.6))
    sum += n * amp
    x = x * 2.07 + 31.4
    y = y * 2.07 + 11.9
    amp *= 0.5
  }
  return sum
}

const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// Height ----------------------------------------------------------------------
function baseHeight(x, z) {
  // Bend the ground a little so no slope is a ruled line.
  const wx = x + fbm(x * 0.55 + 4.2, z * 0.55, 3) * 0.34
  const wz = z + fbm(x * 0.55 - 7.7, z * 0.55 + 2.1, 3) * 0.34

  // The massif: the higher surface of its summits wins. A face falls away
  // steeply and a little hollow; along a ridge the ground runs out much further,
  // which is what draws the arêtes.
  let massif = 0
  // Distance to the nearest summit, which the rock is kept off so it stays a point.
  let summit = 99
  for (const peak of PEAKS) {
    const dx = wx - peak.x
    const dz = (wz - peak.z) * 0.9
    const d = Math.hypot(dx, dz)
    if (peak.bend) summit = Math.min(summit, d)
    const bearing = Math.atan2(dz, dx)
    let ridge = 0
    for (const [at, strength] of peak.ridges) ridge = Math.max(ridge, Math.pow(Math.max(0, Math.cos(bearing - at)), 9) * strength)
    const reach = peak.reach * (1 + 1.1 * ridge) * (1 + 0.1 * noise(bearing * 1.4 + peak.x * 3, d * 0.45))
    const t = Math.min(1, d / reach)
    // bend 0 is a rounded dome of snow.
    const shape = peak.bend ? Math.pow(1 - t, peak.bend) : 1 - t * t * (3 - 2 * t)
    let surface = peak.h * shape
    if (peak.bend && t < 1) {
      // What a real face carries between its ridges, strongest at mid height
      // and gone at the summit and the foot. All of it radiates from the summit
      // (the pattern is read around the compass, so it has no seam): a few
      // buttresses with bowls between them, then many narrow flutes and gullies.
      const cb = Math.cos(bearing)
      const sb = Math.sin(bearing)
      const face = Math.pow(t * (1 - t) * 4, 0.8) * (peak.h / 3.6)
      const buttress = ridged(cb * 1.25 + d * 0.16 + peak.x, sb * 1.25 - d * 0.12 + 4.7, 4) - 0.52
      const flutes = ridged(cb * 5.2 + d * 0.22 + 8.1, sb * 5.2 + d * 0.17 + peak.z, 3) - 0.5
      const ribs = ridged(cb * 13 - d * 0.3 + 2.2, sb * 13 + d * 0.3 + 6.4, 2) - 0.5
      surface += face * (buttress * 0.62 + flutes * 0.2 * (1 - ridge * 0.6) + ribs * 0.06)
      // A bergschrund's worth of step where the face meets the snow at its foot.
      surface += 0.05 * smoothstep(0.86, 0.8, t) * smoothstep(0.6, 0.8, t)
    }
    massif = Math.max(massif, surface)
  }

  // The ranges around it: lower in front, higher behind, quiet under the massif.
  const fromMassif = Math.hypot((x - 1.2) * 0.75, (z - 0.3) * 1.2)
  const far = smoothstep(1, -9, z)
  const front = smoothstep(1.5, 5, z)
  // Kept low and far off, so the one mountain stands alone.
  const amp = (0.7 + far * 1.1) * (1 - front * 0.72) * (0.12 + 0.88 * smoothstep(4.2, 9.5, fromMassif))
  const ranges = Math.pow(ridged(x * 0.3 + 3.3, z * 0.3 + 8.8, 6), 1.35) * amp * 1.5

  // Broad planes, not rubble: the faces carry only a little rock.
  const crags = (ridged(x * 1.15 + 9.1, z * 1.15 - 4.4, 5) - 0.45) * (0.16 + Math.max(massif, 0) * 0.05) * smoothstep(0.05, 0.9, summit)
  return Math.max(0, Math.max(massif, 0) + ranges * smoothstep(0.2, 1.6, summit) + crags + 0.12)
}

console.time('height')
const height = new Float32Array(W * H)
for (let j = 0; j < H; j++) {
  const z = Z0 + ((j + 0.5) / H) * (Z1 - Z0)
  for (let i = 0; i < W; i++) {
    const x = X0 + ((i + 0.5) / W) * (X1 - X0)
    height[j * W + i] = baseHeight(x, z)
  }
}
console.timeEnd('height')

// Rainfall --------------------------------------------------------------------
// Droplet erosion (after Hans Beyer): each drop runs downhill, carving where it
// is fast and dropping sediment where it slows. Heights here are in cells.
function erode(map, drops) {
  const CELL = (X1 - X0) / W
  const inertia = 0.06
  const capacity = 5
  const minSlope = 0.01
  const erodeRate = 0.28
  const depositRate = 0.12
  const evaporate = 0.015
  const gravity = 4
  const radius = 3
  const brush = []
  let total = 0
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const d = Math.hypot(dx, dy)
      if (d > radius) continue
      brush.push([dx, dy, radius - d])
      total += radius - d
    }
  }
  brush.forEach((b) => (b[2] /= total))
  for (let i = 0; i < map.length; i++) map[i] /= CELL

  for (let n = 0; n < drops; n++) {
    let px = random() * (W - 3) + 1
    let py = random() * (H - 3) + 1
    let dirX = 0
    let dirY = 0
    let speed = 1
    let water = 1
    let sediment = 0
    for (let life = 0; life < 120; life++) {
      const cx = Math.floor(px)
      const cy = Math.floor(py)
      const u = px - cx
      const v = py - cy
      const k = cy * W + cx
      const h00 = map[k]
      const h10 = map[k + 1]
      const h01 = map[k + W]
      const h11 = map[k + W + 1]
      const gx = (h10 - h00) * (1 - v) + (h11 - h01) * v
      const gy = (h01 - h00) * (1 - u) + (h11 - h10) * u
      const before = h00 * (1 - u) * (1 - v) + h10 * u * (1 - v) + h01 * (1 - u) * v + h11 * u * v

      dirX = dirX * inertia - gx * (1 - inertia)
      dirY = dirY * inertia - gy * (1 - inertia)
      const len = Math.hypot(dirX, dirY)
      if (len < 1e-9) break
      dirX /= len
      dirY /= len
      px += dirX
      py += dirY
      if (px < 1 || px >= W - 2 || py < 1 || py >= H - 2) break

      const nx = Math.floor(px)
      const ny = Math.floor(py)
      const nu = px - nx
      const nv = py - ny
      const nk = ny * W + nx
      const after = map[nk] * (1 - nu) * (1 - nv) + map[nk + 1] * nu * (1 - nv) + map[nk + W] * (1 - nu) * nv + map[nk + W + 1] * nu * nv
      const drop = after - before

      const carry = Math.max(-drop, minSlope) * speed * water * capacity
      if (sediment > carry || drop > 0) {
        const amount = drop > 0 ? Math.min(drop, sediment) : (sediment - carry) * depositRate
        sediment -= amount
        map[k] += amount * (1 - u) * (1 - v)
        map[k + 1] += amount * u * (1 - v)
        map[k + W] += amount * (1 - u) * v
        map[k + W + 1] += amount * u * v
      } else {
        const amount = Math.min((carry - sediment) * erodeRate, -drop)
        for (const [bx, by, weight] of brush) {
          const ex = cx + bx
          const ey = cy + by
          if (ex < 0 || ex >= W || ey < 0 || ey >= H) continue
          const e = ey * W + ex
          const taken = Math.min(map[e], amount * weight)
          map[e] -= taken
          sediment += taken
        }
      }
      speed = Math.sqrt(Math.max(0, speed * speed - drop * gravity))
      water *= 1 - evaporate
    }
  }
  for (let i = 0; i < map.length; i++) map[i] *= CELL
}

console.time('erode')
erode(height, 260000)
console.timeEnd('erode')

// One light blur takes the single-cell pits out of the eroded surface.
{
  const copy = Float32Array.from(height)
  for (let j = 1; j < H - 1; j++) {
    for (let i = 1; i < W - 1; i++) {
      const k = j * W + i
      height[k] = copy[k] * 0.5 + (copy[k - 1] + copy[k + 1] + copy[k - W] + copy[k + W]) * 0.125
    }
  }
}

// Shading ---------------------------------------------------------------------
const cellX = (X1 - X0) / W
const cellZ = (Z1 - Z0) / H
const at = (i, j) => height[Math.min(H - 1, Math.max(0, j)) * W + Math.min(W - 1, Math.max(0, i))]

const tiles = Buffer.alloc(W * H * 3)
for (let j = 0; j < H; j++) {
  for (let i = 0; i < W; i++) {
    const dx = (at(i + 1, j) - at(i - 1, j)) / (2 * cellX)
    const dz = (at(i, j + 1) - at(i, j - 1)) / (2 * cellZ)
    const l = Math.hypot(dx, 1, dz)
    tiles[j * W + i] = Math.round((-dx / l) * 127.5 + 127.5)
    tiles[W * H + j * W + i] = Math.round((-dz / l) * 127.5 + 127.5)
  }
}

// Hollows: how far each cell lies below the ground around it. Gullies and the
// feet of walls take less light from the sky, which is what gives a face depth.
const hollow = new Float32Array(W * H)
{
  const R = 9
  const rows = new Float32Array(W * H)
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      let sum = 0
      for (let d = -R; d <= R; d++) sum += at(i + d, j)
      rows[j * W + i] = sum / (2 * R + 1)
    }
  }
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      let sum = 0
      for (let d = -R; d <= R; d++) sum += rows[Math.min(H - 1, Math.max(0, j + d)) * W + i]
      hollow[j * W + i] = Math.min(1, Math.max(0, (sum / (2 * R + 1) - at(i, j)) / 0.07))
    }
  }
}

console.time('shadow')
{
  // Half resolution is plenty: the result is soft by design.
  const SW = W / 2
  const SH = H / 2
  const shadow = new Float32Array(SW * SH)
  const flat = Math.hypot(SUN[0], SUN[2])
  const stepX = (SUN[0] / flat) * 2
  const stepZ = (SUN[2] / flat) * 2
  const rise = (SUN[1] / flat) * 2 * cellX
  for (let j = 0; j < SH; j++) {
    for (let i = 0; i < SW; i++) {
      let x = i * 2 + 1
      let z = j * 2 + 1
      let ray = at(x, z) + 0.01
      let lit = 1
      for (let s = 1; s < 260; s++) {
        x += stepX
        z += stepZ
        ray += rise
        if (x < 0 || x >= W || z < 0 || z >= H || ray > MAX_HEIGHT) break
        const gap = ray - at(Math.round(x), Math.round(z))
        // The closer the ray passes to a ridge, the deeper the penumbra.
        lit = Math.min(lit, 0.5 + (gap * 7) / (s * 2 * cellX))
        if (lit <= 0) break
      }
      shadow[j * SW + i] = Math.max(0, lit)
    }
  }
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const fx = Math.min(SW - 1.001, Math.max(0, (i - 0.5) / 2))
      const fz = Math.min(SH - 1.001, Math.max(0, (j - 0.5) / 2))
      const ix = Math.floor(fx)
      const iz = Math.floor(fz)
      const u = fx - ix
      const v = fz - iz
      const k = iz * SW + ix
      const value = shadow[k] * (1 - u) * (1 - v) + shadow[k + 1] * u * (1 - v) + shadow[k + SW] * (1 - u) * v + shadow[k + SW + 1] * u * v
      tiles[2 * W * H + j * W + i] = Math.round(value * (1 - 0.55 * hollow[j * W + i]) * 255)
    }
  }
}
console.timeEnd('shadow')

// Output ----------------------------------------------------------------------
const CRC = new Uint32Array(256).map((_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data])
  let crc = 0xffffffff
  for (const byte of body) crc = CRC[(crc ^ byte) & 255] ^ (crc >>> 8)
  const out = Buffer.alloc(body.length + 8)
  out.writeUInt32BE(data.length, 0)
  body.copy(out, 4)
  out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, body.length + 4)
  return out
}

// colorType 0 is gray, 2 is RGB; 8 bits per channel.
function png(width, rows, channels, pixels) {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(rows, 4)
  header[8] = 8
  header[9] = channels === 1 ? 0 : channels === 3 ? 2 : 6
  const stride = width * channels
  const raw = Buffer.alloc((stride + 1) * rows)
  for (let j = 0; j < rows; j++) pixels.copy(raw, j * (stride + 1) + 1, j * stride, (j + 1) * stride)
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const out = new URL('../public/images/terrain/', import.meta.url).pathname
mkdirSync(out, { recursive: true })

// Mesh heights: each vertex takes the mean of the cells around it.
const mesh = Buffer.alloc(MESH_W * MESH_H * 3)
let top = 0
for (let j = 0; j < MESH_H; j++) {
  for (let i = 0; i < MESH_W; i++) {
    const ci = Math.round((i / (MESH_W - 1)) * (W - 1))
    const cj = Math.round((j / (MESH_H - 1)) * (H - 1))
    let sum = 0
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) sum += at(ci + di, cj + dj)
    const value = Math.min(MAX_HEIGHT, sum / 9)
    top = Math.max(top, value)
    const packed = Math.round((value / MAX_HEIGHT) * 65535)
    mesh[(j * MESH_W + i) * 3] = packed >> 8
    mesh[(j * MESH_W + i) * 3 + 1] = packed & 255
  }
}
writeFileSync(`${out}height.png`, png(MESH_W, MESH_H, 3, mesh))
writeFileSync(`${out}shade.png`, png(W, H * 3, 1, tiles))
execFileSync('cwebp', ['-quiet', '-q', '80', '-m', '6', `${out}shade.png`, '-o', `${out}shade.webp`])
rmSync(`${out}shade.png`)

// The map picture. Tones and light are mirrored in the scene's
// terrain shader (see MAP in src/three/range/scene.ts) and the tones in
// scripts/build-nepal.mjs, so all three agree.
{
  const STOPS = [
    [0, [14, 24, 52]],
    [600, [20, 36, 76]],
    [2200, [38, 58, 108]],
    [4200, [84, 104, 152]],
    [5200, [196, 210, 240]],
    [7000, [246, 249, 255]],
  ]
  const tone = (meters) => {
    for (let i = 1; i < STOPS.length; i++) {
      if (meters <= STOPS[i][0]) {
        const t = Math.max(0, (meters - STOPS[i - 1][0]) / (STOPS[i][0] - STOPS[i - 1][0]))
        return STOPS[i - 1][1].map((c, k) => c + (STOPS[i][1][k] - c) * t)
      }
    }
    return STOPS.at(-1)[1]
  }
  const picture = Buffer.alloc(W * H * 4)
  for (let j = 0; j < H; j++) {
    const z = Z0 + ((j + 0.5) / H) * (Z1 - Z0)
    for (let i = 0; i < W; i++) {
      const x = X0 + ((i + 0.5) / W) * (X1 - X0)
      const dx = (at(i + 1, j) - at(i - 1, j)) / (2 * cellX)
      const dz = (at(i, j + 1) - at(i, j - 1)) / (2 * cellZ)
      // Slopes facing north west are lit, as on the map of Nepal.
      const light = Math.min(1, Math.max(0, 0.62 + (dx + dz) * 0.4))
      const color = tone(1900 + at(i, j) * 1600)
      // A wide feather into the map around it. Inside the overhead view the picture
      // is solid, as the scene is.
      const alpha = (1 - smoothstep(-10.5, -13.8, z)) * smoothstep(19.8, 11.5, Math.abs(x)) * smoothstep(5.9, 3.6, z)
      const k = (j * W + i) * 4
      for (let c = 0; c < 3; c++) picture[k + c] = Math.min(255, color[c] * (0.35 + light * 1.05))
      picture[k + 3] = Math.round(alpha * 255)
    }
  }
  const intro = new URL('../public/images/intro/', import.meta.url).pathname
  mkdirSync(intro, { recursive: true })
  writeFileSync(`${intro}massif.png`, png(W, H, 4, picture))
  execFileSync('cwebp', ['-quiet', '-q', '84', '-m', '6', `${intro}massif.png`, '-o', `${intro}massif.webp`])
  rmSync(`${intro}massif.png`)
}

console.log(`highest point ${top.toFixed(2)}; wrote height.png and shade.webp to ${out}`)
