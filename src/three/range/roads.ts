import { BufferAttribute, BufferGeometry } from 'three'
import { WORLD } from './terrain'

// Mountain roads on the foot of the range, for the group's vehicles to drive on
// (see vehicles.ts). The routes are found on the terrain itself: a climb keeps
// turning uphill at a steady angle and doubles back every so often; a crossing
// follows one height along the slope. Each is a ledge built out from the slope.

// Heights in world units, one per pixel of the height image.
export interface Field {
  width: number
  height: number
  data: Float32Array
}

interface Point {
  x: number
  z: number
}

interface Plan {
  kind: 'climb' | 'cross'
  // Where on the ground to look for the start: from `z` the search walks toward
  // the range along this x until the ground reaches `level`.
  x: number
  z: number
  level: number
  // Which way it sets off across the slope: 1 is toward +x.
  side: 1 | -1
  // A climb ends at this height; a crossing ends after `length`.
  top: number
  length: number
  // How far a climb runs before it doubles back.
  leg: number
}

// Low on the range: the roads stay on the foot of the massif, just clear of the cloud.
const PLANS: Plan[] = [
  { kind: 'cross', x: -5.6, z: 4.6, level: 0.88, side: 1, top: 9, length: 14, leg: 0 },
  { kind: 'cross', x: 5.4, z: 4.6, level: 1.12, side: -1, top: 9, length: 9, leg: 0 },
]

// Plan-view angle between a climbing road and the level line, and the distance between points.
const CLIMB = (15 * Math.PI) / 180
const STEP = 0.02
// A road is a ledge this wide built out from the slope, on a wall this deep.
export const ROAD_WIDTH = 0.17
const WALL = 0.07
const LIFT = 0.012
// A crossing comes up out of the cloud at one end and goes back down into it at
// the other: the height it starts and ends at, and how far the way up or down runs.
const MIST = 0.4
const RAMP = 2.6

function at(field: Field, x: number, z: number): number {
  const u = Math.min(1, Math.max(0, (x - WORLD.x0) / (WORLD.x1 - WORLD.x0))) * (field.width - 1)
  const v = Math.min(1, Math.max(0, (z - WORLD.z0) / (WORLD.z1 - WORLD.z0))) * (field.height - 1)
  const i = Math.min(field.width - 2, Math.floor(u))
  const j = Math.min(field.height - 2, Math.floor(v))
  const a = u - i
  const b = v - j
  const k = j * field.width + i
  const { data, width } = field
  return (data[k] * (1 - a) + data[k + 1] * a) * (1 - b) + (data[k + width] * (1 - a) + data[k + width + 1] * a) * b
}

// The same ground with its small ridges and gullies averaged away, so a road
// follows the lie of the mountain and not every furrow.
function soften(field: Field, cell: number): Field {
  const width = Math.ceil(field.width / cell)
  const height = Math.ceil(field.height / cell)
  const once = new Float32Array(width * height)
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      let sum = 0
      let count = 0
      for (let y = j * cell; y < Math.min(field.height, (j + 1) * cell); y++) {
        for (let x = i * cell; x < Math.min(field.width, (i + 1) * cell); x++) {
          sum += field.data[y * field.width + x]
          count++
        }
      }
      once[j * width + i] = sum / count
    }
  }
  const data = new Float32Array(width * height)
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      let sum = 0
      let count = 0
      for (let y = Math.max(0, j - 1); y <= Math.min(height - 1, j + 1); y++) {
        for (let x = Math.max(0, i - 1); x <= Math.min(width - 1, i + 1); x++) {
          sum += once[y * width + x]
          count++
        }
      }
      data[j * width + i] = sum / count
    }
  }
  return { width, height, data }
}

// Walks one stretch of road from `from`. `level` gives the height a crossing
// should be at after `gone` units; a climb ignores it.
function walk(plan: Plan, soft: Field, from: Point, heading: number, length: number, level: (gone: number) => number): Point[] {
  const reach = 0.12
  let p = from
  const points: Point[] = [p]
  let side = heading
  let run = 0
  for (let gone = 0; gone < length; gone += STEP) {
    const h = at(soft, p.x, p.z)
    if (plan.kind === 'climb' && h >= plan.top) break
    const gx = at(soft, p.x + reach, p.z) - at(soft, p.x - reach, p.z)
    const gz = at(soft, p.x, p.z + reach) - at(soft, p.x, p.z - reach)
    const steep = Math.hypot(gx, gz)
    if (steep < 1e-5) break
    const up = { x: gx / steep, z: gz / steep }
    const along = { x: -up.z * side, z: up.x * side }
    // A crossing leans uphill or downhill only to get to the height it should be at.
    const lean = plan.kind === 'climb' ? Math.tan(CLIMB) : Math.min(0.5, Math.max(-0.5, (level(gone) - h) * 4))
    const dx = along.x + up.x * lean
    const dz = along.z + up.z * lean
    const d = Math.hypot(dx, dz)
    p = { x: p.x + (dx / d) * STEP, z: p.z + (dz / d) * STEP }
    if (Math.abs(p.x) > WORLD.x1 - 6 || p.z < WORLD.z0 + 2 || p.z > WORLD.z1 - 0.5) break
    points.push(p)
    run += STEP
    if (plan.kind === 'climb' && run >= plan.leg) {
      side = -side
      run = 0
    }
  }
  return points
}

function trace(plan: Plan, soft: Field): Point[] {
  let start = { x: plan.x, z: plan.z }
  while (start.z > WORLD.z0 + 1 && at(soft, start.x, start.z) < plan.level) start = { x: start.x, z: start.z - STEP }
  const ease = (t: number) => t * t * (3 - 2 * t)
  const sink = (share: number) => plan.level - (plan.level - MIST) * ease(Math.min(1, Math.max(0, share)))
  // The road itself, going down into the cloud over its last stretch...
  let points = walk(plan, soft, start, plan.side, plan.length, (gone) => sink((gone - (plan.length - RAMP)) / RAMP))
  // ...and, for a crossing, the way up out of the cloud to where it starts.
  if (plan.kind === 'cross') {
    const rise = walk(plan, soft, start, -plan.side, RAMP, (gone) => sink(gone / RAMP))
    points = [...rise.reverse(), ...points.slice(1)]
  }
  // Round the corners where it doubles back.
  let line = points
  for (let pass = 0; pass < 8; pass++) {
    line = line.map((point, i) => {
      const a = line[Math.max(0, i - 6)]
      const b = line[Math.min(line.length - 1, i + 6)]
      return i === 0 || i === line.length - 1 ? point : { x: (a.x + point.x * 2 + b.x) / 4, z: (a.z + point.z * 2 + b.z) / 4 }
    })
  }
  return line
}

export interface Roads {
  // The roads: a flat top and a wall under its outer edge.
  geometry: BufferGeometry
  // The middle of each road as x, y, z triples, evenly spaced, for the traffic.
  tracks: Float32Array[]
  // Distance between a track's points.
  step: number
}

const average = (values: number[], reach: number) =>
  values.map((_, i) => {
    let sum = 0
    let count = 0
    for (let k = Math.max(0, i - reach); k <= Math.min(values.length - 1, i + reach); k++) {
      sum += values[k]
      count++
    }
    return sum / count
  })

export function buildRoads(field: Field): Roads {
  const soft = soften(field, 8)
  const lines = PLANS.map((plan) => trace(plan, soft)).filter((line) => line.length > 80)

  const positions: number[] = []
  const alongs: number[] = []
  const sides: number[] = []
  const walls: number[] = []
  const indices: number[] = []
  const tracks: Float32Array[] = []
  for (const line of lines) {
    // The way downhill at each point: the ledge is built out on that side.
    const reach = 0.12
    let outs = line.map((p) => {
      const gx = at(soft, p.x + reach, p.z) - at(soft, p.x - reach, p.z)
      const gz = at(soft, p.x, p.z + reach) - at(soft, p.x, p.z - reach)
      const steep = Math.hypot(gx, gz) || 1
      return { x: -gx / steep, z: -gz / steep }
    })
    const ox = average(outs.map((o) => o.x), 10)
    const oz = average(outs.map((o) => o.z), 10)
    outs = outs.map((_, i) => {
      const length = Math.hypot(ox[i], oz[i]) || 1
      return { x: ox[i] / length, z: oz[i] / length }
    })
    // Level across, and high enough to clear the ground under it, evened out along the way.
    const raw = line.map((p, i) =>
      Math.max(at(field, p.x, p.z), at(field, p.x + outs[i].x * ROAD_WIDTH * 0.5, p.z + outs[i].z * ROAD_WIDTH * 0.5)),
    )
    const high = raw.map((_, i) => Math.max(...raw.slice(Math.max(0, i - 4), i + 5)))
    const heights = average(high, 34).map((h) => h + LIFT)

    const first = positions.length / 3
    const track = new Float32Array(line.length * 3)
    line.forEach((p, i) => {
      const outer = { x: p.x + outs[i].x * ROAD_WIDTH, z: p.z + outs[i].z * ROAD_WIDTH }
      const along = i / (line.length - 1)
      // Four points across: the top's two edges, then the wall's top and foot.
      positions.push(p.x, heights[i], p.z, outer.x, heights[i], outer.z, outer.x, heights[i], outer.z, outer.x, heights[i] - WALL, outer.z)
      alongs.push(along, along, along, along)
      sides.push(-1, 1, 0, 0)
      walls.push(0, 0, 1, 2)
      track.set([(p.x + outer.x) / 2, heights[i], (p.z + outer.z) / 2], i * 3)
      if (i > 0) {
        const k = first + i * 4
        indices.push(k - 4, k - 3, k, k, k - 3, k + 1, k - 2, k - 1, k + 2, k + 2, k - 1, k + 3)
      }
    })
    tracks.push(track)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  geometry.setAttribute('aAlong', new BufferAttribute(new Float32Array(alongs), 1))
  geometry.setAttribute('aSide', new BufferAttribute(new Float32Array(sides), 1))
  geometry.setAttribute('aWall', new BufferAttribute(new Float32Array(walls), 1))
  geometry.setIndex(indices)
  return { geometry, tracks, step: STEP }
}
