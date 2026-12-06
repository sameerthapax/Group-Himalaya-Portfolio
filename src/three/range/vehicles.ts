import { BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// The group's vehicles, built from boxes and wheels after the real ones'
// proportions and best-known features. They are likenesses, not replicas: a
// supplied 3D file of the actual vehicle would replace any of these.
// Measures are in meters: x forward, y up from the road, z to the right.

const DARK = '#10141f'
const GLASS = '#0b1322'
const WARM = '#ffe2a8'
const TAIL = '#ff3b2f'

// x0, x1, y0, y1, half width or [z0, z1], color, and whether it is a light.
type Part = [number, number, number, number, number | [number, number], string, boolean?]

interface Model {
  name: string
  parts: Part[]
  // Wheel radius, width, and the axles' x; `track` is the wheels' z.
  wheels: { radius: number; width: number; track: number; axles: number[] }
}

// A light on each side of the vehicle.
const pair = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, color: string): Part[] => [
  [x0, x1, y0, y1, [z0, z1], color, true],
  [x0, x1, y0, y1, [-z1, -z0], color, true],
]

// Force Gurkha: upright and square, snorkel up the right pillar, spare wheel on
// the back door, roof carrier. `rear` is how far back the body runs.
const gurkha = (name: string, rear: number, paint: string): Model => ({
  name,
  parts: [
    [rear, 2, 0.45, 1.15, 0.88, paint],
    [0.9, 2, 1.15, 1.32, 0.8, paint],
    [rear, 0.9, 1.15, 2, 0.84, paint],
    [rear + 0.15, 0.72, 1.36, 1.84, 0.85, GLASS],
    [0.86, 0.92, 1.38, 1.86, 0.74, GLASS],
    [rear + 0.2, 0.5, 2, 2.09, 0.7, DARK],
    [0.74, 0.9, 1.2, 2.12, [0.85, 0.98], DARK],
    [rear - 0.22, rear, 0.85, 1.62, 0.39, DARK],
    [2, 2.13, 0.45, 0.78, 0.9, DARK],
    [1.98, 2.02, 0.86, 1.12, 0.42, DARK],
    ...pair(2, 2.04, 0.9, 1.12, 0.5, 0.8, WARM),
    ...pair(rear - 0.03, rear, 0.9, 1.1, 0.62, 0.86, TAIL),
  ],
  wheels: { radius: 0.43, width: 0.3, track: 0.8, axles: [1.25, rear + 0.8] },
})

export const MODELS: Model[] = [
  gurkha('Force Gurkha', -2, '#c8261c'),
  {
    // Maxus T60: a double-cab pickup with an open bed.
    name: 'Maxus T60',
    parts: [
      [-2.7, 2.7, 0.5, 1.15, 0.94, '#2b5fc7'],
      [-0.55, 1.35, 1.15, 1.86, 0.9, '#2b5fc7'],
      [-0.45, 1.22, 1.3, 1.76, 0.91, GLASS],
      [1.33, 1.38, 1.3, 1.78, 0.8, GLASS],
      [-2.62, -0.62, 1.15, 1.2, 0.8, DARK],
      [-2.7, -0.55, 1.15, 1.4, [0.84, 0.94], '#2b5fc7'],
      [-2.7, -0.55, 1.15, 1.4, [-0.94, -0.84], '#2b5fc7'],
      [-2.7, -2.6, 1.15, 1.4, 0.94, '#2b5fc7'],
      [2.68, 2.74, 0.7, 1.05, 0.55, DARK],
      ...pair(2.7, 2.74, 0.9, 1.08, 0.58, 0.9, WARM),
      ...pair(-2.73, -2.7, 0.85, 1.12, 0.74, 0.92, TAIL),
    ],
    wheels: { radius: 0.42, width: 0.3, track: 0.86, axles: [1.75, -1.6] },
  },
  {
    // Dongfeng electric city bus: long, glazed, battery pack on the roof.
    name: 'Electric bus',
    parts: [
      [-4.25, 4.25, 0.45, 3, 1.2, '#f2f5f8'],
      [-4.26, 4.26, 0.45, 1.15, 1.21, '#2ea3dc'],
      [-4, 3.85, 1.5, 2.5, 1.215, GLASS],
      [4.22, 4.28, 1.25, 2.68, 1.08, GLASS],
      [-4.28, -4.22, 1.7, 2.6, 1, GLASS],
      [-3, 2, 3, 3.26, 0.9, '#c9d2dc'],
      [4.24, 4.29, 2.72, 2.92, 0.8, '#ffb347', true],
      ...pair(4.25, 4.29, 0.7, 0.92, 0.7, 1.1, WARM),
      ...pair(-4.29, -4.25, 0.8, 1.25, 0.9, 1.12, TAIL),
    ],
    wheels: { radius: 0.5, width: 0.34, track: 1.06, axles: [2.7, -2.5] },
  },
  {
    // Force Traveller: a tall van with a short nose and a long row of windows.
    name: 'Force Traveller',
    parts: [
      [-2.8, 2.1, 0.5, 2.6, 1, '#f4f1ea'],
      [2.1, 2.8, 0.5, 1.5, 0.98, '#f4f1ea'],
      [2.08, 2.16, 1.55, 2.42, 0.9, GLASS],
      [-2.5, 1.95, 1.55, 2.2, 1.01, GLASS],
      [-2.8, 2.8, 0.95, 1.08, 1.012, '#f04e23'],
      [2.78, 2.86, 0.5, 0.8, 1, DARK],
      ...pair(2.8, 2.84, 0.95, 1.2, 0.6, 0.94, WARM),
      ...pair(-2.83, -2.8, 0.9, 1.6, 0.84, 0.98, TAIL),
    ],
    wheels: { radius: 0.4, width: 0.3, track: 0.9, axles: [1.9, -1.7] },
  },
  {
    // Maxus MIFA 9: a long, low electric people carrier with a light bar across each end.
    name: 'Maxus MIFA 9',
    parts: [
      [-2.6, 2.6, 0.4, 1.12, 0.96, '#d9dee6'],
      [-2.55, 1.7, 1.12, 1.82, 0.92, '#d9dee6'],
      [1.7, 2.2, 1.12, 1.4, 0.9, '#d9dee6'],
      [-2.4, 1.55, 1.2, 1.72, 0.93, GLASS],
      [1.66, 1.74, 1.22, 1.76, 0.84, GLASS],
      [2.58, 2.63, 0.98, 1.05, 0.88, '#e8f4ff', true],
      [2.58, 2.64, 0.5, 0.86, 0.6, DARK],
      [-2.63, -2.58, 1.02, 1.1, 0.9, TAIL, true],
    ],
    wheels: { radius: 0.4, width: 0.28, track: 0.88, axles: [1.65, -1.6] },
  },
  gurkha('Force Gurkha 5-door', -2.65, '#2f5d3a'),
]

// One vehicle as a single mesh: colors and lights are per vertex.
export function buildVehicle(model: Model, scale: number): BufferGeometry {
  const pieces: BufferGeometry[] = []
  const paint = (geometry: BufferGeometry, hex: string, light: boolean) => {
    const count = geometry.attributes.position.count
    const color = new Color(hex)
    const colors = new Float32Array(count * 3)
    const glows = new Float32Array(count).fill(light ? 1 : 0)
    for (let i = 0; i < count; i++) colors.set([color.r, color.g, color.b], i * 3)
    geometry.setAttribute('aColor', new BufferAttribute(colors, 3))
    geometry.setAttribute('aGlow', new BufferAttribute(glows, 1))
    pieces.push(geometry)
  }
  for (const [x0, x1, y0, y1, wide, hex, light] of model.parts) {
    const [z0, z1] = typeof wide === 'number' ? [-wide, wide] : wide
    const box = new BoxGeometry(x1 - x0, y1 - y0, z1 - z0)
    box.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
    paint(box, hex, Boolean(light))
  }
  const { radius, width, track, axles } = model.wheels
  for (const x of axles) {
    for (const z of [-track, track]) {
      const wheel = new CylinderGeometry(radius, radius, width, 12)
      wheel.rotateX(Math.PI / 2)
      wheel.translate(x, radius, z)
      paint(wheel, '#07090f', false)
    }
  }
  const merged = mergeGeometries(pieces)
  pieces.forEach((piece) => piece.dispose())
  merged.scale(scale, scale, scale)
  return merged
}
