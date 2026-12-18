// The world the hero's mountain range lives in. The bounds, peaks, and sun are
// mirrored from scripts/build-terrain.mjs, which bakes the height and shading
// images; change them in both places and rerun the script.
export const WORLD = { x0: -20, x1: 20, z0: -14, z1: 6, maxHeight: 4 } as const

export const HEIGHT_IMAGE = '/images/terrain/height.png'
export const SHADE_IMAGE = '/images/terrain/shade.webp'
// The intro's map of Nepal and the finer ground around Annapurna (scripts/build-nepal.mjs).
export const RELIEF_IMAGE = '/images/intro/nepal-relief.webp'
export const DETAIL_IMAGE = '/images/intro/nepal-detail.webp'
// The terrain itself as a flat picture from above, in the map's look.
export const MASSIF_IMAGE = '/images/intro/massif.webp'

// Direction toward the sun.
export const SUN = [-0.8, 0.5, 0.33] as const

// The width the camera frames: the foot of the massif, in world units.
export const MARK = { width: 7.7, height: 3.6 } as const

// The massif's summits (mirrored from the script), each with the logo color it
// takes as a wash where the pointer rests.
export const PEAKS = [
  { x: 0.8, y: 3.6, z: -0.2, tint: '#3d6fe0' },
  { x: 4.3, y: 2.15, z: 0.25, tint: '#f04e23' },
  { x: -2.9, y: 1.75, z: -0.5, tint: '#2ea3dc' },
  { x: 5.6, y: 1.0, z: 2.5, tint: '#f9a51a' },
] as const

const FOV = 30
// Height of the camera at rest, where it looks level.
export const EYE = 1.15

export interface Frame {
  fov: number
  // The lens is shifted, not tilted: the full image is larger than the screen.
  fullWidth: number
  fullHeight: number
  offsetX: number
  offsetY: number
  // How far the lens axis sits from the middle of the screen, as shares of its size.
  shiftX: number
  shiftY: number
  distance: number
}

// Camera framing for a hero of the given size.
export function frame(width: number, height: number): Frame {
  const wide = width >= 900
  // Share of the width the massif's base spans (the logo's box), where its center
  // sits, and how far down the screen eye level is.
  const span = wide ? 0.72 : 1.3
  const shiftX = wide ? 0.14 : 0.08
  const horizon = wide ? 0.72 : 0.83
  const shiftY = horizon - 0.5

  const fullWidth = width * (1 + 2 * Math.abs(shiftX))
  const fullHeight = height * (1 + 2 * Math.abs(shiftY))
  const focal = fullHeight / 2 / Math.tan((FOV * Math.PI) / 360)
  const scale = (span * width) / MARK.width
  return {
    fov: FOV,
    fullWidth,
    fullHeight,
    offsetX: width * (Math.abs(shiftX) - shiftX),
    offsetY: height * (Math.abs(shiftY) - shiftY),
    shiftX,
    shiftY,
    distance: focal / scale,
  }
}

// Where the terrain lies on the intro's map of Nepal (see Intro.tsx): stage
// units per world unit, with the terrain's middle on the Annapurna range.
export const MAP_UNITS = 5
