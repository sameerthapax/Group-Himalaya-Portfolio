import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  LinearFilter,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { EYE, HEIGHT_IMAGE, OVERHEAD, PEAKS, SHADE_IMAGE, SUN, WORLD, frame, overheadSpan } from './terrain'
import type { Frame } from './terrain'

// The warm sun the pointer steers: how far out in front of the screen it stands,
// how far it swings side to side and up and down for a pointer at the edges,
// how quickly it follows, and where it rests until the pointer moves.
const LAMP = { depth: 70, swing: 90, follow: 2.4, home: { x: 0.2, y: -0.12 } }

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

// Snow and rock from slope and altitude, one low sun with baked shadows, and
// each logo summit glowing in its own brand color.
const TERRAIN_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform sampler2D uShade;
  uniform vec3 uSun;
  uniform vec3 uPeaks[4];
  uniform vec3 uTints[4];
  uniform float uGlow;
  uniform float uMap;
  uniform vec3 uLamp;
  uniform vec2 uLampAt;
  uniform float uLampReach;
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

    float snow = smoothstep(0.5, 0.74, normal.y + (height - 1.2) * 0.17);
    vec3 white = mix(vec3(0.8, 0.87, 1.0), tint * 1.15 + 0.12, tinted * 0.8);
    vec3 albedo = mix(vec3(0.15, 0.18, 0.28), white, snow);
    float sun = max(dot(normal, uSun), 0.0) * (0.12 + 0.88 * lit);
    vec3 sky = mix(vec3(0.13, 0.2, 0.42), tint * 0.5, tinted * 0.6) * (0.45 + 0.55 * normal.y);
    vec3 color = albedo * (sky + vec3(1.0, 0.95, 0.86) * sun * 0.7);

    // A second, warm sun that the pointer steers. It stands far out in front of
    // the screen, on the viewer's side, so it lights the faces turned toward
    // them, brightest around the spot the pointer is over.
    float facing = max(dot(normal, normalize(uLamp - vPos)), 0.0);
    float pool = exp(-dot(gl_FragCoord.xy - uLampAt, gl_FragCoord.xy - uLampAt) / (uLampReach * uLampReach));
    color += mix(albedo, vec3(0.9), 0.25) * vec3(1.0, 0.82, 0.56) * facing * (0.1 + 1.25 * pool);

    // Valley mist, then the haze of distance.
    color = mix(color, vec3(0.2, 0.28, 0.5), smoothstep(1.1, 0.25, height) * 0.5);
    color = mix(color, vec3(0.07, 0.11, 0.24), smoothstep(-1.5, -13.0, vPos.z) * 0.88);

    float slope = (-nx - nz) / max(normal.y, 0.05);
    vec3 plain = mapTone(1900.0 + height * 1600.0) * (0.35 + clamp(0.62 + slope * 0.4, 0.0, 1.0) * 1.05);
    color = mix(color, min(plain, 1.0), uMap);

    float alpha = (1.0 - smoothstep(-10.5, -13.8, vPos.z)) * smoothstep(19.8, 16.5, abs(vPos.x)) * smoothstep(5.9, 4.4, vPos.z);
    gl_FragColor = vec4(color * alpha, alpha);
  }
`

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
    vec3 color = mix(vec3(0.09, 0.14, 0.3), vec3(0.6, 0.7, 0.96), smoothstep(0.45, 0.95, density) * (0.55 + uLayer * 0.22));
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
    vec3 color = mix(vec3(0.08, 0.12, 0.27), vec3(0.62, 0.72, 0.97), smoothstep(0.2, 1.0, vUv.y * 0.9 + lumps * 0.4) * vPuff.y);
    gl_FragColor = vec4(color * alpha, alpha);
  }
`

const STAR_VERTEX = /* glsl */ `
  attribute float aSize;
  uniform float uRatio;
  varying float vSize;
  void main() {
    vSize = aSize;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uRatio;
  }
`

const STAR_FRAGMENT = /* glsl */ `
  precision mediump float;
  uniform float uShow;
  varying float vSize;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float alpha = uShow * smoothstep(0.5, 0.05, d) * (0.3 + vSize * 0.2);
    gl_FragColor = vec4(vec3(0.82, 0.88, 1.0) * alpha, 0.0);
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
function buildTerrain(image: HTMLImageElement): BufferGeometry {
  const { width, height } = image
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('No 2D canvas')
  context.drawImage(image, 0, 0)
  const pixels = context.getImageData(0, 0, width, height).data

  const positions = new Float32Array(width * height * 3)
  const uvs = new Float32Array(width * height * 2)
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const k = j * width + i
      const u = i / (width - 1)
      const v = j / (height - 1)
      positions[k * 3] = WORLD.x0 + u * (WORLD.x1 - WORLD.x0)
      positions[k * 3 + 1] = ((pixels[k * 4] * 256 + pixels[k * 4 + 1]) / 65535) * WORLD.maxHeight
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
  return geometry
}

function buildStars(): BufferGeometry {
  const count = 520
  const positions = new Float32Array(count * 3)
  const sizes = new Float32Array(count)
  const random = sequence(7)
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (random() - 0.5) * 120
    positions[i * 3 + 1] = 1.5 + random() * 34
    positions[i * 3 + 2] = -40
    sizes[i] = 1 + random() * random() * 2.6
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('aSize', new BufferAttribute(sizes, 1))
  return geometry
}

// A fixed random sequence, so the sky and clouds are the same on every visit.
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

export interface RangeScene {
  resize(width: number, height: number): void
  // 0 at the top of the page, 1 once the hero has scrolled away.
  setScroll(progress: number): void
  // The pointer over the hero, -0.5 to 0.5 across and down it. The camera leans
  // with x; the warm sun follows both, slowly.
  setPointer(x: number, y: number): void
  // 0 hides the brand colors on the summits, 1 shows them in full.
  setGlow(amount: number): void
  // 1 puts the camera high above the range looking straight down, where the
  // terrain is drawn like the intro's map; 0 is its resting view. `zoom` below 1
  // pulls the overhead view back, to follow the map while it is still closing in.
  setArrival(amount: number, zoom: number): void
  render(seconds: number): void
  dispose(): void
}

// Builds the range on the given canvas. Rejects when WebGL or the terrain
// images are unavailable, so the caller can fall back to the flat artwork.
export async function createRange(canvas: HTMLCanvasElement): Promise<RangeScene> {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
  renderer.setClearColor(0x000000, 0)

  const [heightImage, shadeImage] = await Promise.all([loadImage(HEIGHT_IMAGE), loadImage(SHADE_IMAGE)])

  const shade = new Texture(shadeImage)
  shade.flipY = false
  shade.generateMipmaps = false
  shade.minFilter = LinearFilter
  shade.magFilter = LinearFilter
  shade.needsUpdate = true

  const scene = new Scene()
  const camera = new PerspectiveCamera(30, 1, 1, 1200)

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
      uLamp: { value: new Vector3(0, 10, LAMP.depth) },
      uLampAt: { value: new Vector2() },
      uLampReach: { value: 400 },
    },
  })
  const terrain = new Mesh(buildTerrain(heightImage), terrainMaterial)
  terrain.frustumCulled = false
  scene.add(terrain)

  const stars = new Points(
    buildStars(),
    new ShaderMaterial({
      vertexShader: STAR_VERTEX,
      fragmentShader: STAR_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      premultipliedAlpha: true,
      uniforms: { uRatio: { value: 1 }, uShow: { value: 1 } },
    }),
  )
  stars.frustumCulled = false
  stars.renderOrder = 1
  scene.add(stars)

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
  let pullBack = 1
  let scroll = 0
  let pointer = 0
  // Where the warm sun is headed and where it is, as shares of the hero's size.
  const lampGoal = { ...LAMP.home }
  const lamp = { ...LAMP.home }
  let lastSeconds = 0
  let drift = 0
  let arrival = 0

  return {
    resize(width, height) {
      const ratio = Math.min(window.devicePixelRatio, 1.5)
      renderer.setPixelRatio(ratio)
      renderer.setSize(width, height, false)
      stars.material.uniforms.uRatio.value = ratio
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
    setArrival(amount, zoom) {
      arrival = amount
      pullBack = zoom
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
      const half = (degrees: number) => Math.tan((degrees * Math.PI) / 360)
      // At rest: level, aimed at eye height over the massif.
      const restAim = { x: drift * 0.9, y: EYE + scroll * 1.1, z: 0 }
      const restReach = (view.distance - scroll * 5) * half(view.fov)

      // Overhead: a long lens from very high, so the ground reads as a flat map.
      // The lens is shifted, so the camera stands off to the side of the point
      // that is drawn in the middle of the screen.
      const ground = overheadSpan(size.width, size.height) / size.width / pullBack
      const topAim = { x: OVERHEAD.x + view.shiftX * size.width * ground, y: 1, z: OVERHEAD.z + view.shiftY * size.height * ground }
      const topReach = (view.fullHeight * ground) / 2

      // In between, the camera swings down on an arc about its aim while the lens
      // widens. `reach` is half the height of what it sees at the aim.
      const a = arrival
      const fov = view.fov * Math.pow(OVERHEAD_FOV / view.fov, a)
      const reach = restReach * Math.pow(topReach / restReach, a)
      const length = reach / half(fov)
      const tilt = (Math.PI / 2) * a
      camera.fov = fov
      camera.updateProjectionMatrix()
      camera.position.set(
        restAim.x + (topAim.x - restAim.x) * a,
        restAim.y + (topAim.y - restAim.y) * a + length * Math.sin(tilt),
        restAim.z + (topAim.z - restAim.z) * a + length * Math.cos(tilt),
      )
      camera.rotation.set(-tilt, 0, 0)

      // The map look gives way to sunlight, cloud, and stars as the camera tilts.
      const flat = Math.min(1, Math.max(0, (a - 0.45) / 0.5))
      const show = 1 - Math.min(1, Math.max(0, (a - 0.35) / 0.5))
      terrainMaterial.uniforms.uMap.value = flat * flat * (3 - 2 * flat)
      stars.material.uniforms.uShow.value = show
      puffMaterial.uniforms.uShow.value = show
      cloudMaterials.forEach((material) => (material.uniforms.uShow.value = show))
      cloudMaterials.forEach((material) => (material.uniforms.uTime.value = seconds))
      puffMaterial.uniforms.uTime.value = seconds
      renderer.render(scene, camera)
    },
    dispose() {
      terrain.geometry.dispose()
      terrainMaterial.dispose()
      stars.geometry.dispose()
      stars.material.dispose()
      cloudGeometry.dispose()
      cloudMaterials.forEach((material) => material.dispose())
      puffs.geometry.dispose()
      puffMaterial.dispose()
      shade.dispose()
      renderer.dispose()
    },
  }
}
