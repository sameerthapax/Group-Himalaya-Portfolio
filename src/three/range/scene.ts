import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  Color,
  LinearMipmapLinearFilter,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  RedFormat,
  Scene,
  ShaderMaterial,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { ANNAPURNA, NEPAL_BORDER, NEPAL_BOX, NEPAL_DETAIL, NEPAL_STROKE } from '@/components/Intro/nepal'
import { DETAIL_IMAGE, EYE, HEIGHT_IMAGE, MAP_UNITS, MASSIF_IMAGE, PEAKS, RELIEF_IMAGE, SHADE_IMAGE, SUN, WORLD, frame } from './terrain'
import type { Frame } from './terrain'
import { buildRoads } from './roads'
import { MODELS, buildVehicle } from './vehicles'
import type { Field } from './roads'

// The warm sun the pointer steers: how far out in front of the screen it stands,
// how far it swings side to side and up and down for a pointer at the edges,
// how quickly it follows, and where it rests until the pointer moves.
const LAMP = { depth: 70, swing: 90, follow: 2.4, home: { x: 0.2, y: -0.12 } }

// The traffic: world units per meter of vehicle (far larger than life, so the
// vehicles can be seen against the range), the gap between vehicles, and their speed.
const TRAFFIC = { scale: 0.052, gap: 1.7, speed: 0.2 }

// The page's paper (--color-snow), which the drawing is made on and fades into.
const PAPER = new Vector3(246 / 255, 245 / 255, 242 / 255)

// Field of view of the overhead camera, in degrees: narrow, so peaks do not lean.
const OVERHEAD_FOV = 5

const TERRAIN_VERTEX = /* glsl */ `
  varying vec3 vPos;
  varying vec2 vUv;
  void main() {
    vPos = position;
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

// The range as an ink-wash drawing on the page's paper: snow and rock from slope
// and altitude, one low sun with baked shadows, mist at the foot. The four
// summits take a thin wash of their brand colors where the pointer rests.
const TERRAIN_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform sampler2D uShade;
  uniform vec3 uSun;
  uniform vec3 uPeaks[4];
  uniform vec3 uTints[4];
  uniform float uGlow;
  uniform float uMap;
  uniform float uShow;
  uniform vec3 uLamp;
  uniform vec2 uLampAt;
  uniform float uLampReach;
  uniform vec3 uPaper;
  varying vec3 vPos;
  varying vec2 vUv;

  // MAP: the flat look of the intro's relief map, tone by altitude and light
  // from the north west. Mirrors scripts/build-terrain.mjs exactly, because the
  // map's picture of this terrain hands over to this shader mid-zoom.
  vec3 mapTone(float meters) {
    vec3 c = mix(vec3(14.0, 24.0, 52.0), vec3(20.0, 36.0, 76.0), clamp(meters / 600.0, 0.0, 1.0));
    c = mix(c, vec3(38.0, 58.0, 108.0), clamp((meters - 600.0) / 1600.0, 0.0, 1.0));
    c = mix(c, vec3(84.0, 104.0, 152.0), clamp((meters - 2200.0) / 2000.0, 0.0, 1.0));
    c = mix(c, vec3(196.0, 210.0, 240.0), clamp((meters - 4200.0) / 1000.0, 0.0, 1.0));
    c = mix(c, vec3(246.0, 249.0, 255.0), clamp((meters - 5200.0) / 1800.0, 0.0, 1.0));
    return c / 255.0;
  }

  float grain(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453);
    float b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);
    float c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
    float d = fract(sin(dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  // The shade image stacks three gray tiles: normal x, normal z, sun shadow.
  float tile(float index) {
    return texture2D(uShade, vec2(vUv.x, (index + clamp(vUv.y, 0.001, 0.999)) / 3.0)).r;
  }

  void main() {
    float nx = tile(0.0) * 2.0 - 1.0;
    float nz = tile(1.0) * 2.0 - 1.0;
    float lit = tile(2.0);
    vec3 normal = normalize(vec3(nx, sqrt(max(1.0 - nx * nx - nz * nz, 0.0)), nz));
    float height = vPos.y;

    // Each summit's brand color, strongest at the top and gone by the foot.
    vec3 tint = vec3(0.0);
    float tinted = 0.0;
    for (int i = 0; i < 4; i++) {
      vec3 peak = uPeaks[i];
      float reach = 0.55 + peak.y * 0.3;
      float near = distance(vPos.xz, peak.xz) / reach;
      float amount = exp(-near * near) * smoothstep(peak.y * 0.15, peak.y * 0.9, height);
      tint += uTints[i] * amount;
      tinted += amount;
    }
    tint /= max(tinted, 0.001);
    tinted = min(tinted, 1.0) * uGlow;

    // DAY: an ink wash on paper. Light is the paper left bare; shade is laid
    // on in soft grays. Snow and rock are told apart, as on a real mountain.
    float sun = max(dot(normal, uSun), 0.0) * (0.12 + 0.88 * lit);
    // Snow holds where the ground is gentle enough, more of it higher up, with
    // a broken edge. Walls too steep for it show as rock, and gullies keep
    // their snow (the baked light is darker in hollows, so they read as couloirs).
    float patchy = grain(vPos.xz * 6.5 + 1.7) * 0.6 + grain(vPos.xz * 19.0) * 0.4;
    float snow = smoothstep(0.52, 0.7, normal.y + (height - 1.4) * 0.07 + (patchy - 0.5) * 0.3);
    float rock = 1.0 - snow;
    // Rock is bedded: thin bands that follow the height, bent a little, and
    // roughened so each band catches the light unevenly.
    float bend = grain(vPos.xz * 2.3) * 2.6 + vPos.x * 0.35 + vPos.z * 0.2;
    float beds = grain(vec2(vPos.x * 3.0 + vPos.z * 1.6, (height + bend * 0.12) * 34.0));
    float rough = grain(vPos.xz * 31.0 + beds * 3.0);
    sun = clamp(sun + rock * (rough - 0.5) * 0.3, 0.0, 1.0);
    float light = smoothstep(0.1, 0.78, sun);
    // Only the snow square to the sun is left as bare paper.
    float bare = smoothstep(0.6, 0.95, sun) * snow;
    // The wash pools and thins a little, as wet ink does, and the paper has tooth.
    float pooling = grain(vPos.xz * 1.7 + 3.1) * 0.6 + grain(vPos.xz * 5.3) * 0.4;
    float tooth = grain(vPos.xz * 52.0);
    float snowTone = mix(0.66, 0.9, light) + bare * 0.12;
    float rockTone = mix(0.4, 0.66, light) + (beds - 0.5) * 0.17 + (rough - 0.5) * 0.08;
    float tone = mix(rockTone, snowTone, snow);
    // Hollows and the feet of walls are a tone deeper.
    tone -= (1.0 - lit) * 0.06;
    tone += (pooling - 0.5) * 0.07 * (1.0 - light * 0.7) + (tooth - 0.5) * 0.025;
    // The foot is painted thinner than the upper faces.
    tone = mix(1.0, tone, 0.86 + 0.14 * smoothstep(0.4, 1.8, height));
    vec3 color = uPaper * clamp(tone, 0.0, 1.03);
    // A faint cool cast in the shade.
    color = mix(color, color * vec3(0.96, 0.975, 1.0), (1.0 - light) * 0.5);

    // The pointer carries a wash of watercolor: where it rests, each summit
    // takes up its own logo color, thinly, and the faces turned to it brighten.
    float facing = max(dot(normal, normalize(uLamp - vPos)), 0.0);
    float pool = exp(-dot(gl_FragCoord.xy - uLampAt, gl_FragCoord.xy - uLampAt) / (uLampReach * uLampReach));
    color = mix(color, color * mix(vec3(1.0), tint * 1.25 + 0.2, 0.75), tinted * 0.14 * pool);
    color += vec3(0.05, 0.04, 0.02) * facing * pool;

    // Mist in the valleys, then the range thins into the paper with distance.
    color = mix(color, uPaper, smoothstep(0.95, 0.3, height) * 0.92);
    color = mix(color, uPaper, smoothstep(-1.0, -12.5, vPos.z) * 0.9);
    color = min(color, uPaper * 1.02);

    float slope = (-nx - nz) / max(normal.y, 0.05);
    vec3 plain = mapTone(1900.0 + height * 1600.0) * (0.35 + clamp(0.62 + slope * 0.4, 0.0, 1.0) * 1.05);
    color = mix(color, min(plain, 1.0), uMap);

    // On the map the terrain feathers widely into the ground around it.
    float alpha = (1.0 - smoothstep(-10.5, -13.8, vPos.z)) * smoothstep(19.8, mix(16.5, 11.5, uMap), abs(vPos.x)) * smoothstep(5.9, mix(4.4, 3.6, uMap), vPos.z);
    alpha *= uShow;
    gl_FragColor = vec4(color * alpha, alpha);
  }
`

// The intro's map of Nepal, lying flat under the terrain.
const GROUND_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec2 vGround;
  void main() {
    vUv = uv;
    vGround = position.xz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const GROUND_FRAGMENT = /* glsl */ `
  precision mediump float;
  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform float uRadius;
  varying vec2 vUv;
  varying vec2 vGround;
  void main() {
    vec4 texel = texture2D(uMap, vUv);
    // The map closes in around the range before it goes, so it never shows as
    // a flat sheet running off to the horizon.
    float alpha = texel.a * uOpacity * (1.0 - smoothstep(uRadius * 0.45, uRadius, length(vGround - vec2(0.8, -1.0))));
    gl_FragColor = vec4(texel.rgb * alpha, alpha);
  }
`

// The country's border, drawn white on the map from a texture that only holds
// how much of each texel the line covers.
const BORDER_FRAGMENT = /* glsl */ `
  precision mediump float;
  uniform sampler2D uMap;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    // Read a little finer than the screen asks for, so the line stays as crisp
    // as the intro draws it.
    float alpha = min(1.0, texture2D(uMap, vUv, -0.8).r * 1.15) * uOpacity;
    gl_FragColor = vec4(alpha);
  }
`

// Texels per stage unit in the border's texture.
const BORDER_DETAIL = 2

// The intro's border line, the same path at the same width, as a picture.
function drawBorder(): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = NEPAL_BOX.width * BORDER_DETAIL
  canvas.height = NEPAL_BOX.height * BORDER_DETAIL
  const context = canvas.getContext('2d')
  if (!context) throw new Error('no 2d canvas')
  context.fillStyle = '#000'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.scale(BORDER_DETAIL, BORDER_DETAIL)
  context.translate(-NEPAL_BOX.x, -NEPAL_BOX.y)
  context.strokeStyle = '#fff'
  context.lineWidth = NEPAL_STROKE
  context.lineJoin = 'round'
  context.lineCap = 'round'
  context.stroke(new Path2D(NEPAL_BORDER))
  return canvas
}

const CLOUD_VERTEX = /* glsl */ `
  varying vec3 vPos;
  void main() {
    vPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

// A sea of cloud: three stacked sheets of drifting noise, each thinner than the
// one below, so the tops billow instead of lying flat.
const CLOUD_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform float uLayer;
  uniform float uShow;
  varying vec3 vPos;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }

  float fbm(vec2 p) {
    float sum = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      sum += noise(p) * amp;
      p = p * 2.1 + vec2(13.7, 7.3);
      amp *= 0.5;
    }
    return sum / 0.9375;
  }

  void main() {
    vec2 p = vPos.xz * vec2(0.42, 0.3) + vec2(uTime * 0.012, uLayer * 0.07);
    float density = fbm(p + fbm(p * 0.6 - uTime * 0.006) * 0.9);
    float alpha = smoothstep(0.3 + uLayer * 0.08, 0.66 + uLayer * 0.07, density);
    // Mist: the paper itself, with only a breath of gray in its thin places.
    vec3 color = mix(vec3(0.9, 0.905, 0.915), vec3(0.975, 0.972, 0.962), smoothstep(0.38, 0.8, density) * (0.7 + uLayer * 0.15));
    alpha *= uShow * 0.9 * (1.0 - smoothstep(-8.0, -13.5, vPos.z)) * smoothstep(34.0, 24.0, abs(vPos.x));
    gl_FragColor = vec4(color * alpha, alpha);
  }
`

const PUFF_VERTEX = /* glsl */ `
  attribute vec3 aPuff;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vPuff;
  varying float vDepth;
  void main() {
    vUv = uv;
    vPuff = aPuff;
    vDepth = position.z;
    vec3 p = position;
    p.x += sin(uTime * 0.05 + aPuff.z) * 0.9 + uTime * 0.012;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`

// Banks of cloud standing up from the sea: soft cards with a ragged edge, lit
// from above. Drawn from noise so they stay smooth at any size.
const PUFF_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform float uShow;
  varying vec2 vUv;
  varying vec3 vPuff;
  varying float vDepth;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }

  void main() {
    vec2 p = vUv * vec2(5.0, 2.6) + vPuff.z * 7.0;
    float lumps = noise(p) * 0.6 + noise(p * 2.3 + 4.1) * 0.4;
    // A low dome, flatter underneath, with the noise eating into its rim.
    vec2 q = (vUv - vec2(0.5, 0.36)) * vec2(2.0, vUv.y > 0.36 ? 1.6 : 2.9);
    float body = smoothstep(1.0, 0.1, length(q) + (lumps - 0.5) * 0.7);
    float alpha = uShow * body * vPuff.x * (1.0 - smoothstep(-7.0, -12.5, vDepth));
    vec3 color = mix(vec3(0.88, 0.885, 0.9), vec3(0.975, 0.972, 0.962), smoothstep(0.1, 0.85, vUv.y * 0.9 + lumps * 0.4));
    gl_FragColor = vec4(color * alpha, alpha);
  }
`

// Mountain roads (see roads.ts): a pale top ruled with a pencil line down each edge, on a low wall.
const ROAD_VERTEX = /* glsl */ `
  attribute float aAlong;
  attribute float aSide;
  attribute float aWall;
  varying float vAlong;
  varying float vSide;
  varying float vWall;
  varying float vHeight;
  void main() {
    vAlong = aAlong;
    vSide = aSide;
    vWall = aWall;
    vHeight = position.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const ROAD_FRAGMENT = /* glsl */ `
  precision mediump float;
  uniform float uShow;
  varying float vAlong;
  varying float vSide;
  varying float vWall;
  varying float vHeight;
  void main() {
    float alpha = uShow * smoothstep(0.46, 0.7, vHeight) * smoothstep(0.0, 0.03, vAlong) * smoothstep(1.0, 0.97, vAlong);
    vec3 top = mix(vec3(0.74, 0.75, 0.77), vec3(0.36, 0.38, 0.42), smoothstep(0.7, 0.9, abs(vSide)));
    // The wall darkens toward its foot and fades out there.
    float down = max(0.0, vWall - 1.0);
    vec3 wall = mix(vec3(0.6, 0.61, 0.64), vec3(0.8, 0.81, 0.83), down);
    vec3 color = mix(top, wall, step(0.5, vWall));
    alpha *= 1.0 - down * down;
    gl_FragColor = vec4(color * alpha, alpha);
  }
`

// The vehicles (see vehicles.ts): painted boxes lit by the scene's sun, with their lamps on.
const VEHICLE_VERTEX = /* glsl */ `
  attribute vec3 aColor;
  attribute float aGlow;
  varying vec3 vColor;
  varying float vGlow;
  varying vec3 vNormal;
  varying float vHeight;
  void main() {
    vColor = aColor;
    vGlow = aGlow;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vHeight = world.y;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const VEHICLE_FRAGMENT = /* glsl */ `
  precision mediump float;
  uniform float uShow;
  uniform vec3 uSun;
  varying vec3 vColor;
  varying float vGlow;
  varying vec3 vNormal;
  varying float vHeight;
  void main() {
    vec3 n = normalize(vNormal);
    float light = 0.42 + 0.75 * max(0.0, dot(n, uSun)) + 0.16 * n.y;
    // The vehicles are the one thing on the drawing in full color.
    vec3 color = mix(vColor * light * 1.12, min(vColor * 1.5, 1.0), vGlow);
    // Lost in the cloud below the foot of the range.
    float alpha = uShow * smoothstep(0.46, 0.7, vHeight);
    gl_FragColor = vec4(color * alpha, alpha);
  }
`

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error(`Could not load ${src}`))
    image.src = src
  })
}

// The mesh: one vertex per pixel of the height image, 16 bits in red and green.
function buildTerrain(image: HTMLImageElement): { geometry: BufferGeometry; field: Field } {
  const { width, height } = image
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('No 2D canvas')
  context.drawImage(image, 0, 0)
  const pixels = context.getImageData(0, 0, width, height).data

  const positions = new Float32Array(width * height * 3)
  const heights = new Float32Array(width * height)
  const uvs = new Float32Array(width * height * 2)
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const k = j * width + i
      const u = i / (width - 1)
      const v = j / (height - 1)
      positions[k * 3] = WORLD.x0 + u * (WORLD.x1 - WORLD.x0)
      positions[k * 3 + 1] = heights[k] = ((pixels[k * 4] * 256 + pixels[k * 4 + 1]) / 65535) * WORLD.maxHeight
      positions[k * 3 + 2] = WORLD.z0 + v * (WORLD.z1 - WORLD.z0)
      uvs[k * 2] = u
      uvs[k * 2 + 1] = v
    }
  }
  const indices = new Uint32Array((width - 1) * (height - 1) * 6)
  let n = 0
  for (let j = 0; j < height - 1; j++) {
    for (let i = 0; i < width - 1; i++) {
      const a = j * width + i
      indices[n++] = a
      indices[n++] = a + width
      indices[n++] = a + 1
      indices[n++] = a + 1
      indices[n++] = a + width
      indices[n++] = a + width + 1
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new BufferAttribute(uvs, 2))
  geometry.setIndex(new BufferAttribute(indices, 1))
  return { geometry, field: { width, height, data: heights } }
}

function sequence(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 16807) % 2147483647
    return state / 2147483647
  }
}

// Cloud cards, far ones first so they blend in order. They stand in the xy
// plane, which always faces the camera because the camera never turns.
function buildPuffs(): BufferGeometry {
  const random = sequence(101)
  const puffs = Array.from({ length: 46 }, () => {
    const z = -9 + random() * 16
    const width = 4 + random() * 6
    return {
      x: -20 + random() * 36,
      y: 0.34 + random() * 0.3,
      z,
      width,
      height: width * (0.2 + random() * 0.1),
      alpha: 0.7 + random() * 0.3,
      light: 0.55 + random() * 0.45,
      phase: random() * 6.28,
      flip: random() > 0.5,
    }
  }).sort((a, b) => a.z - b.z)

  const positions = new Float32Array(puffs.length * 12)
  const uvs = new Float32Array(puffs.length * 8)
  const looks = new Float32Array(puffs.length * 12)
  const indices = new Uint16Array(puffs.length * 6)
  puffs.forEach((puff, n) => {
    const corners = [
      [-0.5, -0.3],
      [0.5, -0.3],
      [0.5, 0.7],
      [-0.5, 0.7],
    ]
    corners.forEach(([cx, cy], c) => {
      const k = n * 4 + c
      positions.set([puff.x + cx * puff.width, puff.y + cy * puff.height, puff.z], k * 3)
      const u = cx + 0.5
      uvs.set([puff.flip ? 1 - u : u, cy + 0.3], k * 2)
      looks.set([puff.alpha, puff.light, puff.phase], k * 3)
    })
    indices.set([n * 4, n * 4 + 1, n * 4 + 2, n * 4, n * 4 + 2, n * 4 + 3], n * 6)
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new BufferAttribute(uvs, 2))
  geometry.setAttribute('aPuff', new BufferAttribute(looks, 3))
  geometry.setIndex(new BufferAttribute(indices, 1))
  return geometry
}

// A straight-down view of the map: the world point in the middle of the screen
// and how many world units the screen's width covers.
export interface MapView {
  x: number
  z: number
  span: number
}

const smooth = (from: number, to: number, value: number): number => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

export interface RangeScene {
  resize(width: number, height: number): void
  // 0 at the top of the page, 1 once the hero has scrolled away.
  setScroll(progress: number): void
  // The pointer over the hero, -0.5 to 0.5 across and down it. The camera leans
  // with x; the warm sun follows both, slowly.
  setPointer(x: number, y: number): void
  // 0 hides the brand colors on the summits, 1 shows them in full.
  setGlow(amount: number): void
  // 1 puts the camera high over the map of Nepal, looking straight down at the
  // view `wide` describes; 0 is its resting view in front of the range.
  setArrival(amount: number, wide: MapView): void
  // Where the camera, as last set, draws a point of the ground: px from the
  // canvas's top left corner.
  project(x: number, z: number): { x: number; y: number }
  render(seconds: number): void
  dispose(): void
}

// Builds the range on the given canvas. Rejects when WebGL or the terrain
// images are unavailable, so the caller can fall back to the flat artwork.
export async function createRange(canvas: HTMLCanvasElement): Promise<RangeScene> {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
  renderer.setClearColor(0x000000, 0)

  const [heightImage, shadeImage, reliefImage, detailImage, massifImage] = await Promise.all(
    [HEIGHT_IMAGE, SHADE_IMAGE, RELIEF_IMAGE, DETAIL_IMAGE, MASSIF_IMAGE].map(loadImage),
  )

  const shade = new Texture(shadeImage)
  shade.flipY = false
  // Mipmaps, because from the top of the dive the whole terrain is a few pixels wide.
  shade.minFilter = LinearMipmapLinearFilter
  shade.anisotropy = renderer.capabilities.getMaxAnisotropy()
  shade.needsUpdate = true

  const scene = new Scene()
  const camera = new PerspectiveCamera(30, 1, 1, 1200)

  // The map: the whole country, and over it the finer ground around Annapurna.
  // Stage units of the intro become world units, with the terrain's middle on
  // Annapurna, so the terrain stands exactly where its picture is on the map.
  const middle = (WORLD.z0 + WORLD.z1) / 2
  const lay = (texture: Texture, box: { x: number; y: number; width: number; height: number }, y: number, order: number, fragmentShader: string) => {
    texture.minFilter = LinearMipmapLinearFilter
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy()
    texture.needsUpdate = true
    const geometry = new PlaneGeometry(box.width / MAP_UNITS, box.height / MAP_UNITS)
    geometry.rotateX(-Math.PI / 2)
    geometry.translate((box.x + box.width / 2 - ANNAPURNA.x) / MAP_UNITS, y, (box.y + box.height / 2 - ANNAPURNA.y) / MAP_UNITS + middle)
    const material = new ShaderMaterial({
      vertexShader: GROUND_VERTEX,
      fragmentShader,
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
      uniforms: { uMap: { value: texture }, uOpacity: { value: 0 }, uRadius: { value: 1e5 } },
    })
    const mesh = new Mesh(geometry, material)
    mesh.frustumCulled = false
    mesh.renderOrder = -4 + order
    scene.add(mesh)
    return { texture, geometry, material }
  }
  const grounds = [lay(new Texture(reliefImage), NEPAL_BOX, 0, 0, GROUND_FRAGMENT), lay(new Texture(detailImage), NEPAL_DETAIL, 0.02, 1, GROUND_FRAGMENT)]
  const groundMaterials = grounds.map((ground) => ground.material)
  const borderTexture = new CanvasTexture(drawBorder())
  borderTexture.format = RedFormat
  const border = lay(borderTexture, NEPAL_BOX, 0.04, 3, BORDER_FRAGMENT)
  // From the top of the dive the terrain is too small on screen for its mesh to
  // draw cleanly, so its flat picture stands in for it there, as in the intro.
  const span = { x: WORLD.x1 - WORLD.x0, z: WORLD.z1 - WORLD.z0 }
  const standIn = lay(
    new Texture(massifImage),
    { x: ANNAPURNA.x + WORLD.x0 * MAP_UNITS, y: ANNAPURNA.y - (span.z / 2) * MAP_UNITS, width: span.x * MAP_UNITS, height: span.z * MAP_UNITS },
    0.03,
    2,
    GROUND_FRAGMENT,
  )

  const terrainMaterial = new ShaderMaterial({
    vertexShader: TERRAIN_VERTEX,
    fragmentShader: TERRAIN_FRAGMENT,
    transparent: true,
    premultipliedAlpha: true,
    uniforms: {
      uShade: { value: shade },
      uSun: { value: new Vector3(...SUN).normalize() },
      uPeaks: { value: PEAKS.map((peak) => new Vector3(peak.x, peak.y, peak.z)) },
      uTints: { value: PEAKS.map((peak) => new Color(peak.tint)) },
      uGlow: { value: 0 },
      uMap: { value: 0 },
      uShow: { value: 1 },
      uLamp: { value: new Vector3(0, 10, LAMP.depth) },
      uLampAt: { value: new Vector2() },
      uLampReach: { value: 400 },
      uPaper: { value: PAPER },
    },
  })
  const ground = buildTerrain(heightImage)
  const terrain = new Mesh(ground.geometry, terrainMaterial)
  terrain.frustumCulled = false
  scene.add(terrain)

  // Roads on the foot of the range and the group's vehicles on them, drawn
  // against the terrain so a ridge in front hides them.
  const roads = buildRoads(ground.field)
  const roadMaterial = new ShaderMaterial({
    vertexShader: ROAD_VERTEX,
    fragmentShader: ROAD_FRAGMENT,
    transparent: true,
    premultipliedAlpha: true,
    side: DoubleSide,
    uniforms: { uShow: { value: 1 } },
  })
  const tracks = new Mesh(roads.geometry, roadMaterial)
  tracks.frustumCulled = false
  tracks.renderOrder = 0.4
  scene.add(tracks)
  const vehicleMaterial = new ShaderMaterial({
    vertexShader: VEHICLE_VERTEX,
    fragmentShader: VEHICLE_FRAGMENT,
    transparent: true,
    premultipliedAlpha: true,
    uniforms: { uShow: { value: 1 }, uSun: { value: new Vector3(...SUN).normalize() } },
  })
  const shapes = MODELS.map((model) => buildVehicle(model, TRAFFIC.scale))
  // One-way roads: every vehicle on a road goes the same way at the same pace,
  // spaced evenly, each a different model from the one ahead.
  const fleet = roads.tracks.flatMap((track, road) => {
    const length = (track.length / 3 - 1) * roads.step
    const count = Math.max(2, Math.round(length / TRAFFIC.gap))
    return Array.from({ length: count }, (_, i) => {
      const mesh = new Mesh(shapes[(i + road * 2) % shapes.length], vehicleMaterial)
      mesh.frustumCulled = false
      mesh.renderOrder = 0.6
      mesh.matrixAutoUpdate = false
      scene.add(mesh)
      return { mesh, track, length, start: i / count, way: road % 2 ? -1 : 1 }
    })
  })
  const forward = new Vector3()
  const upward = new Vector3()
  const sideways = new Vector3()
  const drive = (seconds: number) => {
    for (const { mesh, track, length, start, way } of fleet) {
      const last = track.length / 3 - 1
      const turn = start + (way * TRAFFIC.speed * seconds) / length
      const share = turn - Math.floor(turn)
      const spot = share * last
      const k = Math.min(last - 1, Math.floor(spot))
      const t = spot - k
      const a = Math.max(0, k - 9) * 3
      const b = Math.min(last, k + 10) * 3
      // Facing along the road, wheels on it, upright from side to side.
      forward.set(track[b] - track[a], track[b + 1] - track[a + 1], track[b + 2] - track[a + 2]).multiplyScalar(way).normalize()
      sideways.set(-forward.z, 0, forward.x).normalize()
      upward.crossVectors(sideways, forward)
      // Both ends of a road are down in the cloud, which is where a vehicle comes and goes.
      mesh.matrix.makeBasis(forward, upward, sideways)
      mesh.matrix.setPosition(
        track[k * 3] * (1 - t) + track[k * 3 + 3] * t,
        track[k * 3 + 1] * (1 - t) + track[k * 3 + 4] * t,
        track[k * 3 + 2] * (1 - t) + track[k * 3 + 5] * t,
      )
      mesh.matrixWorldNeedsUpdate = true
    }
  }

  const cloudGeometry = new PlaneGeometry(80, 80)
  cloudGeometry.rotateX(-Math.PI / 2)
  cloudGeometry.translate(0, 0, 26)
  const cloudMaterials = [0, 1, 2].map((layer) => {
    const material = new ShaderMaterial({
      vertexShader: CLOUD_VERTEX,
      fragmentShader: CLOUD_FRAGMENT,
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
      uniforms: { uTime: { value: 0 }, uLayer: { value: layer }, uShow: { value: 1 } },
    })
    const sheet = new Mesh(cloudGeometry, material)
    sheet.position.y = 0.36 + layer * 0.13
    sheet.frustumCulled = false
    sheet.renderOrder = 2 + layer
    scene.add(sheet)
    return material
  })

  const puffMaterial = new ShaderMaterial({
    vertexShader: PUFF_VERTEX,
    fragmentShader: PUFF_FRAGMENT,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uShow: { value: 1 } },
  })
  const puffs = new Mesh(buildPuffs(), puffMaterial)
  puffs.frustumCulled = false
  puffs.renderOrder = 6
  scene.add(puffs)

  let view: Frame = frame(1600, 1000)
  let size = { width: 1600, height: 1000 }
  let wide: MapView = { x: 0, z: 0, span: 300 }
  let scroll = 0
  let pointer = 0
  // Where the warm sun is headed and where it is, as shares of the hero's size.
  const lampGoal = { ...LAMP.home }
  const lamp = { ...LAMP.home }
  let lastSeconds = 0
  let drift = 0
  let arrival = 0

  // Puts the camera where the scroll, the pointer, and the arrival have it.
  const pose = () => {
    const half = (degrees: number) => Math.tan((degrees * Math.PI) / 360)
    // At rest: level, aimed at eye height over the massif.
    const restAim = { x: drift * 0.9, y: EYE + scroll * 1.1, z: 0 }
    const restReach = (view.distance - scroll * 5) * half(view.fov)

    // On the map: a long lens from very high, straight down, so the ground is
    // drawn flat and to scale, exactly as the intro's own map of Nepal shows it.
    // The lens is shifted, so the camera stands off to the side of the point
    // that is drawn in the middle of the screen.
    const ground = wide.span / size.width
    const topAim = { x: wide.x + view.shiftX * size.width * ground, y: 0, z: wide.z + view.shiftY * size.height * ground }
    const topReach = (view.fullHeight * ground) / 2

    // The way down is one move: a steady zoom the whole way, the aim sliding
    // onto the massif early, and the camera tipping over from straight down to
    // level while the lens widens, so the peaks stand up as they come closer.
    // `reach` is half the height of what the camera sees at its aim.
    const done = 1 - arrival
    const reach = topReach * Math.pow(restReach / topReach, done)
    const fov = OVERHEAD_FOV * Math.pow(view.fov / OVERHEAD_FOV, smooth(0.3, 1, done))
    const tilt = (Math.PI / 2) * (1 - smooth(0.12, 1, done))
    const slide = smooth(0, 0.6, done)
    const length = reach / half(fov)
    camera.fov = fov
    // The camera can be thousands of units up; the depth range follows it.
    camera.near = Math.max(1, length - 80)
    camera.far = length + 900
    camera.updateProjectionMatrix()
    camera.position.set(
      topAim.x + (restAim.x - topAim.x) * slide,
      topAim.y + (restAim.y - topAim.y) * slide + length * Math.sin(tilt),
      topAim.z + (restAim.z - topAim.z) * slide + length * Math.cos(tilt),
    )
    camera.rotation.set(-tilt, 0, 0)
  }
  const spot = new Vector3()

  return {
    resize(width, height) {
      const ratio = Math.min(window.devicePixelRatio, 1.5)
      renderer.setPixelRatio(ratio)
      renderer.setSize(width, height, false)
      view = frame(width, height)
      size = { width, height }
      camera.aspect = view.fullWidth / view.fullHeight
      camera.setViewOffset(view.fullWidth, view.fullHeight, view.offsetX, view.offsetY, width, height)
      camera.updateProjectionMatrix()
    },
    setScroll(progress) {
      scroll = progress
    },
    setPointer(x, y) {
      pointer = x
      lampGoal.x = x
      lampGoal.y = y
    },
    setArrival(amount, view) {
      arrival = amount
      wide = view
    },
    project(x, z) {
      pose()
      camera.updateMatrixWorld()
      spot.set(x, 0, z).project(camera)
      return { x: ((spot.x + 1) / 2) * size.width, y: ((1 - spot.y) / 2) * size.height }
    },
    setGlow(amount) {
      terrainMaterial.uniforms.uGlow.value = amount
    },
    render(seconds) {
      // The warm sun trails the pointer, covering most of the gap in about a second.
      const ease = 1 - Math.exp(-Math.min(0.1, Math.max(0, seconds - lastSeconds)) * LAMP.follow)
      lastSeconds = seconds
      lamp.x += (lampGoal.x - lamp.x) * ease
      lamp.y += (lampGoal.y - lamp.y) * ease
      const ratio = renderer.getPixelRatio()
      terrainMaterial.uniforms.uLamp.value.set(lamp.x * LAMP.swing, EYE + 5 - lamp.y * LAMP.swing, LAMP.depth)
      terrainMaterial.uniforms.uLampAt.value.set((lamp.x + 0.5) * size.width * ratio, (0.5 - lamp.y) * size.height * ratio)
      terrainMaterial.uniforms.uLampReach.value = Math.max(size.width, size.height) * ratio * 0.2

      // The camera eases toward the pointer, and climbs and closes in with the scroll.
      drift += (pointer - drift) * 0.05
      pose()

      // The map and its flat look give way to the drawing, its mist, and the roads on the
      // last stretch, once the range fills the view.
      const show = 1 - smooth(0.08, 0.34, arrival)
      terrainMaterial.uniforms.uMap.value = smooth(0.1, 0.38, arrival)
      groundMaterials.forEach((material) => {
        material.uniforms.uOpacity.value = smooth(0.05, 0.16, arrival)
        // From the whole country down to a ring just outside the terrain.
        material.uniforms.uRadius.value = 26 * Math.pow(400 / 26, smooth(0.14, 0.62, arrival))
      })
      // The terrain takes over from its picture while both still look the same.
      terrainMaterial.uniforms.uShow.value = 1 - smooth(0.72, 0.95, arrival)
      standIn.material.uniforms.uOpacity.value = smooth(0.58, 0.72, arrival)
      // The border goes first, while it is still a fine line.
      border.material.uniforms.uOpacity.value = smooth(0.62, 0.9, arrival)
      roadMaterial.uniforms.uShow.value = show
      vehicleMaterial.uniforms.uShow.value = show
      drive(seconds)
      puffMaterial.uniforms.uShow.value = show
      cloudMaterials.forEach((material) => (material.uniforms.uShow.value = show))
      cloudMaterials.forEach((material) => (material.uniforms.uTime.value = seconds))
      puffMaterial.uniforms.uTime.value = seconds
      renderer.render(scene, camera)
    },
    dispose() {
      terrain.geometry.dispose()
      roads.geometry.dispose()
      shapes.forEach((shape) => shape.dispose())
      roadMaterial.dispose()
      vehicleMaterial.dispose()
      terrainMaterial.dispose()
      cloudGeometry.dispose()
      cloudMaterials.forEach((material) => material.dispose())
      puffs.geometry.dispose()
      puffMaterial.dispose()
      shade.dispose()
      ;[...grounds, border, standIn].forEach(({ texture, geometry, material }) => {
        texture.dispose()
        geometry.dispose()
        material.dispose()
      })
      renderer.dispose()
    },
  }
}
