// Builds the intro's map of Nepal:
//   src/components/Intro/nepal.ts          the border, and the stretch of it by Mustang
//                                          that the logo's eight arms morph into
//   public/images/intro/nepal-relief.webp  shaded relief of the country, cut to the border
//   public/images/intro/nepal-detail.webp  the ground around Annapurna, four times finer
//
// Sources, cached in reference/geo/ and fetched only when missing:
//   nepal-border.json  Nepal's outline from Natural Earth 10m (public domain)
//   tiles/             Terrarium elevation tiles, zoom 8 and 10 (Mapzen / AWS Open Data)
//
// Run: node scripts/build-nepal.mjs   (needs cwebp on the PATH)
import { execFileSync } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { deflateSync, inflateSync } from 'node:zlib'

const root = new URL('..', import.meta.url).pathname
const geo = `${root}reference/geo/`
mkdirSync(`${geo}tiles`, { recursive: true })

async function fetchBytes(url) {
  const response = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } })
  if (!response.ok) throw new Error(`${response.status} for ${url}`)
  return Buffer.from(await response.arrayBuffer())
}

// Border ----------------------------------------------------------------------
if (!existsSync(`${geo}nepal-border.json`)) {
  const world = JSON.parse(
    (await fetchBytes('https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries.geojson')).toString(),
  )
  const nepal = world.features.find((feature) => feature.properties.ADMIN === 'Nepal')
  writeFileSync(`${geo}nepal-border.json`, JSON.stringify(nepal.geometry.coordinates[0].map(([lon, lat]) => [+lon.toFixed(4), +lat.toFixed(4)])))
}
const ring = JSON.parse(readFileSync(`${geo}nepal-border.json`, 'utf8'))
if (ring[0][0] === ring.at(-1)[0] && ring[0][1] === ring.at(-1)[1]) ring.pop()

// Web Mercator pixels at the tile zoom.
const ZOOM = 8
const SIZE = 256 * 2 ** ZOOM
const mercator = ([lon, lat]) => {
  const phi = (lat * Math.PI) / 180
  return [((lon + 180) / 360) * SIZE, ((1 - Math.log(Math.tan(phi) + 1 / Math.cos(phi)) / Math.PI) / 2) * SIZE]
}
const flat = ring.map(mercator)

// The corner: the northern border from west of Mustang, over its bump, and down
// toward Manaslu. The ring runs west to east here.
const CORNER_FROM = [83.03, 29.62]
const CORNER_TO = [84.6, 28.75]
const nearest = ([lon, lat]) => {
  let best = 0
  ring.forEach((point, i) => {
    if (Math.hypot(point[0] - lon, point[1] - lat) < Math.hypot(ring[best][0] - lon, ring[best][1] - lat)) best = i
  })
  return best
}
const from = nearest(CORNER_FROM)
const to = nearest(CORNER_TO)
if (to <= from) throw new Error('Corner runs the wrong way round the ring')

// Stage -----------------------------------------------------------------------
// Everything is written in the intro's 1000 x 600 stage units, at the close-up
// where the corner lies over the logo mark (x 319.2 to 680.8, centered on y 220).
const LOGO = { x: 319.2, width: 361.6, cy: 220.2 }
const cornerFlat = flat.slice(from, to + 1)
const cx0 = Math.min(...cornerFlat.map((p) => p[0]))
const cx1 = Math.max(...cornerFlat.map((p) => p[0]))
const cy0 = Math.min(...cornerFlat.map((p) => p[1]))
const cy1 = Math.max(...cornerFlat.map((p) => p[1]))
const scale = LOGO.width / (cx1 - cx0)
const toStage = ([x, y]) => [LOGO.x + (x - cx0) * scale, LOGO.cy + (y - (cy0 + cy1) / 2) * scale]
const stage = flat.map(toStage)
const place = (lonLat) => toStage(mercator(lonLat)).map((n) => +n.toFixed(1))

const xs = stage.map((p) => p[0])
const ys = stage.map((p) => p[1])
const PAD = 12
const box = {
  x: Math.floor(Math.min(...xs) - PAD),
  y: Math.floor(Math.min(...ys) - PAD),
  width: Math.ceil(Math.max(...xs) - Math.min(...xs) + PAD * 2),
  height: Math.ceil(Math.max(...ys) - Math.min(...ys) + PAD * 2),
}

// The outline starts and ends in the middle of the corner, so it can be drawn
// outward from there in both directions at once.
const middle = Math.round((from + to) / 2)
const ordered = [...stage.slice(middle), ...stage.slice(0, middle)]
const fixed = (n) => +n.toFixed(1)
const borderPath = `M${ordered.map(([x, y]) => `${fixed(x)} ${fixed(y)}`).join('L')}Z`
const lengthOf = (points) => points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - points[i][0], p[1] - points[i][1]), 0)
const corner = stage.slice(from, to + 1)
const cornerLength = lengthOf(corner)
const borderLength = lengthOf([...ordered, ordered[0]])

// Eight equal lengths of the corner, one for each arm of the mark.
const STROKE = 3
function pointAt(distance) {
  let run = 0
  for (let i = 1; i < corner.length; i++) {
    const step = Math.hypot(corner[i][0] - corner[i - 1][0], corner[i][1] - corner[i - 1][1])
    if (run + step >= distance || i === corner.length - 1) {
      const t = step ? Math.min(1, (distance - run) / step) : 0
      return { index: i, point: [corner[i - 1][0] + (corner[i][0] - corner[i - 1][0]) * t, corner[i - 1][1] + (corner[i][1] - corner[i - 1][1]) * t] }
    }
    run += step
  }
  return { index: corner.length - 1, point: corner.at(-1) }
}
// Each as the same number of points, evenly spaced along the line, so the
// intro can bend an arm's two long edges onto it point for point.
const POINTS = 48
const pieces = Array.from({ length: 8 }, (_, n) =>
  Array.from({ length: POINTS }, (_, k) => pointAt((cornerLength * (n + k / (POINTS - 1))) / 8).point.map(fixed)).flat(),
)

writeFileSync(
  `${root}src/components/Intro/nepal.ts`,
  `// Generated by scripts/build-nepal.mjs. Nepal's border in the intro's 1000 x 600
// stage units, at the close-up where the stretch of border by Mustang lies over
// the logo mark. Outline: Natural Earth.

// The country's box on the stage at that close-up.
export const NEPAL_BOX = ${JSON.stringify(box)}

// The whole border, starting and ending in the middle of the Mustang corner.
export const NEPAL_BORDER = '${borderPath}'
export const NEPAL_BORDER_LENGTH = ${Math.ceil(borderLength)}
export const NEPAL_CORNER_LENGTH = ${Math.ceil(cornerLength)}
export const NEPAL_STROKE = ${STROKE}

// The corner cut into eight lengths, west to east, one for each arm of the mark:
// ${POINTS} evenly spaced points each, as x, y pairs.
export const NEPAL_CORNER: number[][] = ${JSON.stringify(pieces)}

export const POKHARA = { x: ${place([83.986, 28.21]).join(', y: ')} }
// The Annapurna massif, where the camera dives into the mountains.
export const ANNAPURNA = { x: ${place([83.93, 28.56]).join(', y: ')} }
`,
)

// Elevation -------------------------------------------------------------------
function decodePng(buffer) {
  let offset = 8
  let width = 0
  let height = 0
  const data = []
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset)
    const type = buffer.toString('ascii', offset + 4, offset + 8)
    if (type === 'IHDR') {
      width = buffer.readUInt32BE(offset + 8)
      height = buffer.readUInt32BE(offset + 12)
      if (buffer[offset + 16] !== 8 || buffer[offset + 17] !== 2) throw new Error('Expected 8-bit RGB tiles')
    }
    if (type === 'IDAT') data.push(buffer.subarray(offset + 8, offset + 8 + length))
    offset += length + 12
  }
  const raw = inflateSync(Buffer.concat(data))
  const stride = width * 3
  const pixels = Buffer.alloc(stride * height)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]
    for (let x = 0; x < stride; x++) {
      const value = raw[y * (stride + 1) + 1 + x]
      const left = x >= 3 ? pixels[y * stride + x - 3] : 0
      const up = y ? pixels[(y - 1) * stride + x] : 0
      const corner = x >= 3 && y ? pixels[(y - 1) * stride + x - 3] : 0
      let predicted = 0
      if (filter === 1) predicted = left
      else if (filter === 2) predicted = up
      else if (filter === 3) predicted = (left + up) >> 1
      else if (filter === 4) {
        const p = left + up - corner
        const pa = Math.abs(p - left)
        const pb = Math.abs(p - up)
        const pc = Math.abs(p - corner)
        predicted = pa <= pb && pa <= pc ? left : pb <= pc ? up : corner
      }
      pixels[y * stride + x] = (value + predicted) & 255
    }
  }
  return pixels
}

const fx = flat.map((p) => p[0])
const fy = flat.map((p) => p[1])
const tx0 = Math.floor((Math.min(...fx) - 8) / 256)
const tx1 = Math.floor((Math.max(...fx) + 8) / 256)
const ty0 = Math.floor((Math.min(...fy) - 8) / 256)
const ty1 = Math.floor((Math.max(...fy) + 8) / 256)
const demWidth = (tx1 - tx0 + 1) * 256
const demHeight = (ty1 - ty0 + 1) * 256
const dem = new Float32Array(demWidth * demHeight)
for (let ty = ty0; ty <= ty1; ty++) {
  for (let tx = tx0; tx <= tx1; tx++) {
    const file = `${geo}tiles/${ZOOM}-${tx}-${ty}.png`
    if (!existsSync(file)) writeFileSync(file, await fetchBytes(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${ZOOM}/${tx}/${ty}.png`))
    const pixels = decodePng(readFileSync(file))
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const k = (y * 256 + x) * 3
        dem[((ty - ty0) * 256 + y) * demWidth + (tx - tx0) * 256 + x] = pixels[k] * 256 + pixels[k + 1] + pixels[k + 2] / 256 - 32768
      }
    }
  }
}
const elevation = (mx, my) => {
  const x = Math.min(demWidth - 2, Math.max(0, mx - tx0 * 256))
  const y = Math.min(demHeight - 2, Math.max(0, my - ty0 * 256))
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const u = x - ix
  const v = y - iy
  const k = iy * demWidth + ix
  return dem[k] * (1 - u) * (1 - v) + dem[k + 1] * u * (1 - v) + dem[k + demWidth] * (1 - u) * v + dem[k + demWidth + 1] * u * v
}

// Relief ----------------------------------------------------------------------
// One image pixel per stage unit at the close-up, in the site's night palette:
// navy lowlands, slate hills, snow above the snow line, lit from the north west.
const W = box.width
const H = box.height
const mix = (a, b, t) => a.map((c, i) => c + (b[i] - c) * t)
const ramp = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)))
const STOPS = [
  [0, [14, 24, 52]],
  [600, [20, 36, 76]],
  [2200, [38, 58, 108]],
  [4200, [84, 104, 152]],
  [5200, [196, 210, 240]],
  [7000, [246, 249, 255]],
]
function tone(meters) {
  for (let i = 1; i < STOPS.length; i++) {
    if (meters <= STOPS[i][0]) return mix(STOPS[i - 1][1], STOPS[i][1], ramp(meters, STOPS[i - 1][0], STOPS[i][0]))
  }
  return STOPS.at(-1)[1]
}

// Inside test by scanline crossings, on the stage polygon.
const rgba = Buffer.alloc(W * H * 4)
for (let j = 0; j < H; j++) {
  const y = box.y + j + 0.5
  const crossings = []
  for (let i = 0; i < stage.length; i++) {
    const a = stage[i]
    const b = stage[(i + 1) % stage.length]
    if (a[1] <= y === b[1] <= y) continue
    crossings.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]))
  }
  crossings.sort((p, q) => p - q)
  for (let c = 0; c + 1 < crossings.length; c += 2) {
    const start = Math.max(0, Math.ceil(crossings[c] - box.x - 0.5))
    const end = Math.min(W - 1, Math.floor(crossings[c + 1] - box.x - 0.5))
    for (let i = start; i <= end; i++) {
      // Back from stage units to Mercator pixels.
      const mx = (box.x + i + 0.5 - LOGO.x) / scale + cx0
      const my = (y - LOGO.cy) / scale + (cy0 + cy1) / 2
      const d = 0.75
      const here = elevation(mx, my)
      const dx = elevation(mx + d, my) - elevation(mx - d, my)
      const dy = elevation(mx, my + d) - elevation(mx, my - d)
      // Slopes facing north west are lit. Heights are exaggerated to read at this size.
      const light = Math.min(1, Math.max(0, 0.62 + (dx + dy) * 0.0011))
      const color = tone(here).map((channel) => Math.min(255, channel * (0.35 + light * 1.05)))
      const k = (j * W + i) * 4
      rgba[k] = color[0]
      rgba[k + 1] = color[1]
      rgba[k + 2] = color[2]
      rgba[k + 3] = 255
    }
  }
}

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
const header = Buffer.alloc(13)
header.writeUInt32BE(W, 0)
header.writeUInt32BE(H, 4)
header[8] = 8
header[9] = 6
const raw = Buffer.alloc((W * 4 + 1) * H)
for (let j = 0; j < H; j++) rgba.copy(raw, j * (W * 4 + 1) + 1, j * W * 4, (j + 1) * W * 4)
const out = `${root}public/images/intro/`
mkdirSync(out, { recursive: true })
writeFileSync(
  `${out}nepal-relief.png`,
  Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]),
)
execFileSync('cwebp', ['-quiet', '-q', '82', '-m', '6', `${out}nepal-relief.png`, '-o', `${out}nepal-relief.webp`])
rmSync(`${out}nepal-relief.png`)
// Detail ----------------------------------------------------------------------
// The ground around Annapurna again, four times finer, for the camera's approach
// in the 3D scene (src/three/range). Same tones and light; feathered at its edges.
{
  const DETAIL = { width: 400, height: 240, density: 4 }
  const FINE = 10
  const step = 2 ** (FINE - ZOOM)
  const center = toStage(mercator([83.93, 28.56]))
  const left = center[0] - DETAIL.width / 2
  const top = center[1] - DETAIL.height / 2
  const toFine = (sx, sy) => [((sx - LOGO.x) / scale + cx0) * step, ((sy - LOGO.cy) / scale + (cy0 + cy1) / 2) * step]
  const [fx0, fy0] = toFine(left, top)
  const [fx1, fy1] = toFine(left + DETAIL.width, top + DETAIL.height)
  const dx0 = Math.floor((fx0 - 8) / 256)
  const dx1 = Math.floor((fx1 + 8) / 256)
  const dy0 = Math.floor((fy0 - 8) / 256)
  const dy1 = Math.floor((fy1 + 8) / 256)
  const fineWidth = (dx1 - dx0 + 1) * 256
  const fineHeight = (dy1 - dy0 + 1) * 256
  const fine = new Float32Array(fineWidth * fineHeight)
  for (let ty = dy0; ty <= dy1; ty++) {
    for (let tx = dx0; tx <= dx1; tx++) {
      const file = `${geo}tiles/${FINE}-${tx}-${ty}.png`
      if (!existsSync(file)) writeFileSync(file, await fetchBytes(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${FINE}/${tx}/${ty}.png`))
      const pixels = decodePng(readFileSync(file))
      for (let y = 0; y < 256; y++) {
        for (let x = 0; x < 256; x++) {
          const k = (y * 256 + x) * 3
          fine[((ty - dy0) * 256 + y) * fineWidth + (tx - dx0) * 256 + x] = pixels[k] * 256 + pixels[k + 1] + pixels[k + 2] / 256 - 32768
        }
      }
    }
  }
  const high = (mx, my) => {
    const x = Math.min(fineWidth - 2, Math.max(0, mx - dx0 * 256))
    const y = Math.min(fineHeight - 2, Math.max(0, my - dy0 * 256))
    const ix = Math.floor(x)
    const iy = Math.floor(y)
    const u = x - ix
    const v = y - iy
    const k = iy * fineWidth + ix
    return fine[k] * (1 - u) * (1 - v) + fine[k + 1] * u * (1 - v) + fine[k + fineWidth] * (1 - u) * v + fine[k + fineWidth + 1] * u * v
  }
  const inside = (x, y) => {
    let hit = false
    for (let i = 0; i < stage.length; i++) {
      const a = stage[i]
      const b = stage[(i + 1) % stage.length]
      if (a[1] <= y !== b[1] <= y && x < a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0])) hit = !hit
    }
    return hit
  }
  const DW = DETAIL.width * DETAIL.density
  const DH = DETAIL.height * DETAIL.density
  const pixels = Buffer.alloc(DW * DH * 4)
  const smooth = (t) => {
    const c = Math.min(1, Math.max(0, t))
    return c * c * (3 - 2 * c)
  }
  for (let j = 0; j < DH; j++) {
    const sy = top + (j + 0.5) / DETAIL.density
    let rowInside = null
    for (let i = 0; i < DW; i++) {
      const sx = left + (i + 0.5) / DETAIL.density
      // The border test is the slow part, so it is taken every eighth pixel.
      if (i % 8 === 0) rowInside = inside(sx, sy)
      if (!rowInside) continue
      const [mx, my] = toFine(sx, sy)
      const d = 1.5
      const here = high(mx, my)
      const light = Math.min(1, Math.max(0, 0.62 + (high(mx + d, my) - high(mx - d, my) + high(mx, my + d) - high(mx, my - d)) * 0.0018))
      const color = tone(here).map((channel) => Math.min(255, channel * (0.35 + light * 1.05)))
      const edge = Math.min(i, DW - 1 - i, j, DH - 1 - j) / (DETAIL.density * 40)
      const k = (j * DW + i) * 4
      pixels[k] = color[0]
      pixels[k + 1] = color[1]
      pixels[k + 2] = color[2]
      pixels[k + 3] = Math.round(smooth(edge) * 255)
    }
  }
  const head = Buffer.alloc(13)
  head.writeUInt32BE(DW, 0)
  head.writeUInt32BE(DH, 4)
  head[8] = 8
  head[9] = 6
  const rows = Buffer.alloc((DW * 4 + 1) * DH)
  for (let j = 0; j < DH; j++) pixels.copy(rows, j * (DW * 4 + 1) + 1, j * DW * 4, (j + 1) * DW * 4)
  writeFileSync(
    `${out}nepal-detail.png`,
    Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]),
  )
  execFileSync('cwebp', ['-quiet', '-q', '80', '-m', '6', `${out}nepal-detail.png`, '-o', `${out}nepal-detail.webp`])
  rmSync(`${out}nepal-detail.png`)
  appendFileSync(
    `${root}src/components/Intro/nepal.ts`,
    `\n// The finer ground around Annapurna (nepal-detail.webp), in the same stage units.\nexport const NEPAL_DETAIL = ${JSON.stringify({ x: +left.toFixed(1), y: +top.toFixed(1), width: DETAIL.width, height: DETAIL.height })}\n`,
  )
}

console.log(`corner: ring ${from} to ${to}; box ${JSON.stringify(box)}; relief ${W} x ${H}`)
