// The world the hero's mountain range lives in. The bounds, peaks, and sun are
// mirrored from scripts/build-terrain.mjs, which bakes the height and shading
// images; change them in both places and rerun the script.
export const WORLD = { x0: -20, x1: 20, z0: -14, z1: 6, maxHeight: 4 } as const

export const HEIGHT_IMAGE = '/images/terrain/height.png'
export const SHADE_IMAGE = '/images/terrain/shade.webp'

// Direction toward the sun.
export const SUN = [-0.56, 0.6, 0.57] as const

// The logo mark's 441 x 171 box in world units, standing on the plane z = 0.
export const MARK = { width: 8.82, height: 3.42 } as const

// The four summits, each lit in the color of the logo stroke it stands for.
export const PEAKS = [
  { x: -0.99, y: 3.42, z: -0.3, tint: '#3d6fe0' },
  { x: 0.99, y: 3.42, z: 0.1, tint: '#f04e23' },
  { x: 0.69, y: 1.76, z: 1.55, tint: '#2ea3dc' },
  { x: 2.66, y: 1.74, z: 0.75, tint: '#f9a51a' },
] as const

const FOV = 30
// Height of the camera, which looks level so the plane z = 0 is drawn without
// distortion and the logo's box lands on its mountains exactly.
export const EYE = 1.15

export interface Frame {
  fov: number
  // The lens is shifted, not tilted: the full image is larger than the screen.
  fullWidth: number
  fullHeight: number
  offsetX: number
  offsetY: number
  distance: number
  // Where the logo's box falls on screen, in px from the top left.
  stage: { left: number; top: number; width: number; height: number }
}

// Camera and logo placement for a hero of the given size. Pure, so the logo's
// landing place is known before any WebGL exists.
export function frame(width: number, height: number): Frame {
  const wide = width >= 900
  // Share of the width the logo's box spans, where its center sits, and how far
  // down the screen eye level is.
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
    distance: focal / scale,
    stage: {
      left: (0.5 + shiftX) * width - (MARK.width / 2) * scale,
      top: horizon * height - (MARK.height - EYE) * scale,
      width: MARK.width * scale,
      height: MARK.height * scale,
    },
  }
}
