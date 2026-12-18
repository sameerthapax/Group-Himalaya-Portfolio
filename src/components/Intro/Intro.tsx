import { useEffect, useRef, useState } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { endIntro, raiseCurtain } from '@/lib/curtain'
import { flight } from '@/lib/flight'
import { lockScroll, unlockScroll } from '@/lib/lenis'
import { preloadSite } from '@/lib/preload'
import { divisions } from '@/data/divisions'
import { STAGE_VIEWBOX, introLetters, introTagline } from './letters'
import { MAP_UNITS, MASSIF_IMAGE, WORLD } from '@/three/range/terrain'
import { ANNAPURNA, NEPAL_BORDER, NEPAL_BORDER_LENGTH, NEPAL_BOX, NEPAL_CORNER, NEPAL_CORNER_LENGTH, NEPAL_STROKE, POKHARA } from './nepal'
import styles from './Intro.module.css'

// The photo run: every division, then a few of the group's own names.
const SHOTS = [
  ...divisions.map((division) => ({ label: division.name, image: division.image })),
  { label: 'Force Motors', image: '/images/divisions/brand-force.webp' },
  { label: 'Hotel Crowne Imperial', image: '/images/divisions/crowne-imperial.webp' },
  { label: 'SAIC Maxus', image: '/images/divisions/maxus-expo.webp' },
  { label: 'Anaki Bar & Lounge', image: '/images/divisions/anaki.webp' },
]

// Seconds each photo holds before the next cut.
const CUT = 0.27
// Longest the photo run waits for its own images before starting anyway.
const SHOTS_WAIT_MS = 4000
const RELIEF = '/images/intro/nepal-relief.webp'

function decode(src: string): Promise<void> {
  const img = new Image()
  img.src = src
  return img.decode().catch(() => undefined)
}

// Radius of the photo frame in px, matched by the backdrop while it is frame-sized.
const FRAME_RADIUS = 14

// The map of Nepal (see nepal.ts) is laid out on the stage at a close-up where
// the border by Mustang lies over the logo mark. From there the camera pulls
// back to the whole country. The page's own 3D terrain is part of the map, on
// the Annapurna range (see MASSIF), and the 3D scene takes over from there.
const STAGE = { width: 1000, height: 600 }
const STAGE_CENTER = { x: STAGE.width / 2, y: STAGE.height / 2 }
const MAP_CENTER = { x: NEPAL_BOX.x + NEPAL_BOX.width / 2, y: NEPAL_BOX.y + NEPAL_BOX.height / 2 }
// Scale at which the country is 900 stage units wide.
const WIDE = 900 / NEPAL_BOX.width
// The 3D terrain's own picture, laid on the map with its middle on Annapurna.
const MASSIF = {
  x: ANNAPURNA.x + WORLD.x0 * MAP_UNITS,
  y: ANNAPURNA.y - ((WORLD.z1 - WORLD.z0) / 2) * MAP_UNITS,
  width: (WORLD.x1 - WORLD.x0) * MAP_UNITS,
  height: (WORLD.z1 - WORLD.z0) * MAP_UNITS,
}
const percent = (value: number, of: number) => `${(value / of) * 100}%`
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

type Point = [number, number]

// The mark's arm (a straight band, given as its four-cornered path) bending and
// thinning into a length of the border (points along its line). Each long edge
// of the band travels, point for point, to one side of the line, so the shape
// stays a clean ribbon the whole way. Returns the path at a given progress.
function bendArm(arm: string, line: number[]): (progress: number) => string {
  const numbers = arm.match(/-?[\d.]+/g)?.map(Number) ?? []
  let quad: Point[] = [0, 1, 2, 3].map((n) => [numbers[n * 2], numbers[n * 2 + 1]])
  const span = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1])
  // Long edges are 0 to 1 and 3 to 2; turn the corners until that holds, west to east.
  if (span(quad[0], quad[1]) < span(quad[1], quad[2])) quad = [quad[1], quad[2], quad[3], quad[0]]
  if (quad[0][0] > quad[1][0]) quad = [quad[1], quad[0], quad[3], quad[2]]
  const [a0, a1, b1, b0] = quad

  const count = line.length / 2
  const center: Point[] = Array.from({ length: count }, (_, k) => [line[k * 2], line[k * 2 + 1]])
  // Which side of the line each edge lands on, chosen so the band never twists.
  const along = [a1[0] - a0[0], a1[1] - a0[1]]
  const sign = along[0] * (b0[1] - a0[1]) - along[1] * (b0[0] - a0[0]) > 0 ? -1 : 1
  const side = (k: number, direction: number): Point => {
    const before = center[Math.max(0, k - 1)]
    const after = center[Math.min(count - 1, k + 1)]
    const length = span(before, after) || 1
    const half = (NEPAL_STROKE / 2) * direction
    return [center[k][0] - ((after[1] - before[1]) / length) * half, center[k][1] + ((after[0] - before[0]) / length) * half]
  }
  const edges = Array.from({ length: count }, (_, k) => {
    const t = k / (count - 1)
    return {
      fromA: [lerp(a0[0], a1[0], t), lerp(a0[1], a1[1], t)] as Point,
      fromB: [lerp(b0[0], b1[0], t), lerp(b0[1], b1[1], t)] as Point,
      toA: side(k, sign),
      toB: side(k, -sign),
    }
  })
  return (progress) => {
    const a = edges.map(({ fromA, toA }) => `${lerp(fromA[0], toA[0], progress).toFixed(2)} ${lerp(fromA[1], toA[1], progress).toFixed(2)}`)
    const b = edges.map(({ fromB, toB }) => `${lerp(fromB[0], toB[0], progress).toFixed(2)} ${lerp(fromB[1], toB[1], progress).toFixed(2)}`)
    return `M${a.join('L')}L${b.reverse().join('L')}Z`
  }
}

// Opening sequence, played once per page load. It is also the preloader:
//   1. a rapid run of photos from the group's ventures while HIMALAYA
//      ORGANIZATION is set letter by letter. The last frame is not a photo
//      but the page's own backdrop, plain.
//   2. once fonts, pages, and images are ready, that frame opens out to fill
//      the screen while the letters of HIMALAYA morph into the logo's four
//      peaks, in the middle of the screen,
//   3. in one move the mark thins into the stretch of Nepal's border that runs
//      over Mustang, the line runs on around the country, and the camera pulls
//      back until all of Nepal is in view, drawn in relief,
//   4. the page's 3D scene (see Range), which holds this same map flat under
//      its terrain, takes over unseen while both show the whole country. Its
//      camera flies down the map onto the Annapurna range, the mountains
//      standing up in 3D as it tips over, and rests on the home view as the
//      page's copy comes in.
//      On any other page there is no range: the map is lifted off the page
//      like a curtain instead.
// Click or press any key to skip the photo run (never the loading), and again
// to skip the hold on the map.
export default function Intro() {
  const root = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLSpanElement>(null)
  const [gone, setGone] = useState(false)

  useEffect(() => {
    lockScroll('intro')
    return () => unlockScroll('intro')
  }, [])

  useGSAP(
    () => {
      // Only Home has the 3D range for the map to hand over to.
      const onHome = window.location.pathname === '/'
      let ready = false
      let waiting = false
      let resume = (): void => {}
      void preloadSite((fraction) => {
        if (bar.current) bar.current.style.transform = `scaleX(${fraction})`
      }).then(() => {
        ready = true
        if (waiting) resume()
      })

      // Hands the page over: its entrances play and it can be used.
      const release = () => {
        raiseCurtain()
        unlockScroll('intro')
        if (root.current) root.current.style.pointerEvents = 'none'
      }
      const finish = () => {
        Object.assign(flight, { amount: 0, covered: false })
        release()
        endIntro()
        setGone(true)
      }

      const brand = getComputedStyle(document.documentElement)
      const colorOf = (i: number) => brand.getPropertyValue(`--brand-${introLetters[i].color}`).trim()
      const letters = gsap.utils.toArray<SVGPathElement>('[data-letter]')

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        // No motion: show the finished logo, then fade once loaded.
        gsap.set('[data-frame], [data-tagline]', { autoAlpha: 0 })
        letters.forEach((letter, i) => gsap.set(letter, { morphSVG: introLetters[i].to, color: colorOf(i), strokeWidth: 0.8 }))
        gsap.set('[data-geo]', { autoAlpha: 0 })
        resume = () => gsap.to(root.current, { autoAlpha: 0, duration: 0.4, onStart: raiseCurtain, onComplete: finish })
        waiting = true
        if (ready) resume()
        return
      }

      const photos = gsap.utils.toArray<HTMLImageElement>('[data-shot]')
      const label = root.current?.querySelector<HTMLElement>('[data-label]')
      const backdrop = root.current?.querySelector<HTMLElement>('[data-backdrop]')
      const frame = root.current?.querySelector<HTMLElement>('[data-frame]')
      gsap.set('[data-frame], [data-backdrop], [data-outline], [data-relief], [data-pin]', { autoAlpha: 0 })
      gsap.set(letters, { autoAlpha: 0, y: 70 })
      // The page's camera waits high above the range, unseen, until the dive.
      Object.assign(flight, { amount: 1, covered: true })
      gsap.set('[data-tagline] path', { autoAlpha: 0 })

      // The whole sequence is written slow and played at three times the speed.
      const tl = gsap.timeline({ paused: true }).timeScale(3)
      resume = () => tl.play()

      // 1. Photo run. Hard cuts, each with a push-in and a flash, like a shutter.
      tl.to('[data-frame]', { autoAlpha: 1, duration: 0.3 }, 0).from('[data-frame]', { scale: 0.9, duration: 0.7, ease: 'power3.out' }, 0)
      photos.forEach((photo, i) => {
        const at = 0.15 + i * CUT
        tl.set(photo, { autoAlpha: 1 }, at)
          .call(
            () => {
              if (label) label.textContent = `${String(i + 1).padStart(2, '0')} / ${SHOTS[i].label}`
            },
            undefined,
            at,
          )
          .fromTo(photo, { scale: 1.2 }, { scale: 1.04, duration: CUT * 2, ease: 'power2.out' }, at)
          .fromTo('[data-flash]', { opacity: 0.45 }, { opacity: 0, duration: 0.2, ease: 'power1.out' }, at)
        if (i > 0) tl.set(photos[i - 1], { autoAlpha: 0 }, at + 0.01)
      })
      const runEnd = 0.15 + photos.length * CUT

      // The name is set while the photos run: HIMALAYA first, then ORGANIZATION.
      tl.to(letters, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power4.out', stagger: (runEnd * 0.62) / letters.length }, 0.25)
        .to('[data-tagline] path', { autoAlpha: 1, duration: 0.2, stagger: (runEnd * 0.3) / introTagline.length }, runEnd * 0.66)
        .to('[data-count]', { textContent: new Date().getFullYear(), duration: runEnd, snap: { textContent: 1 }, ease: 'power1.inOut' }, 0.15)

      // The last cut: the home backdrop, sized and placed exactly over the photo frame.
      // It is a full-screen layer scaled down, so opening it out is a transform only.
      const fit = { progress: 0, left: 0, top: 0, width: 1, height: 1 }
      const placeBackdrop = () => {
        if (!backdrop) return
        const vw = window.innerWidth
        const vh = window.innerHeight
        const p = fit.progress
        const width = fit.width + (vw - fit.width) * p
        const height = fit.height + (vh - fit.height) * p
        const sx = width / vw
        const sy = height / vh
        const radius = FRAME_RADIUS * (1 - p)
        backdrop.style.transform = `translate(${fit.left * (1 - p)}px, ${fit.top * (1 - p)}px) scale(${sx}, ${sy})`
        // Divided by the scale so the corners stay round while the layer is squeezed.
        backdrop.style.borderRadius = `${radius / sx}px / ${radius / sy}px`
      }
      tl.call(
        () => {
          const rect = frame?.getBoundingClientRect()
          if (rect) Object.assign(fit, { left: rect.left, top: rect.top, width: rect.width, height: rect.height })
          placeBackdrop()
        },
        undefined,
        runEnd,
      )
        .set('[data-backdrop]', { autoAlpha: 1 }, runEnd)
        // The frame stays as an empty outline so the backdrop still reads as a picture.
        .set(photos[photos.length - 1], { autoAlpha: 0 }, runEnd + 0.01)
        .set('[data-frame]', { backgroundColor: 'transparent' }, runEnd + 0.01)
        .fromTo('[data-flash]', { opacity: 0.45 }, { opacity: 0, duration: 0.2, ease: 'power1.out' }, runEnd)
        .call(
          () => {
            if (label) label.textContent = 'Himalaya Organization'
          },
          undefined,
          runEnd,
        )

      // 2. Hold on the finished name until everything has loaded. What follows is
      // the handover to the page.
      tl.addLabel('exit', runEnd + 0.5).call(
        () => {
          if (ready) return
          waiting = true
          tl.pause()
        },
        undefined,
        'exit',
      )

      // 3. The backdrop opens out to the full screen...
      tl.to(fit, { progress: 1, duration: 1.5, ease: 'power3.inOut', onUpdate: placeBackdrop }, 'exit+=0.01')
        .to('[data-frame]', { autoAlpha: 0, duration: 0.25 }, 'exit+=0.01')
        .to('[data-tagline]', { autoAlpha: 0, y: 14, duration: 0.4, ease: 'power2.in' }, 'exit+=0.01')
        .to('[data-meta]', { autoAlpha: 0, duration: 0.4 }, 'exit+=0.01')
      // ...while each letter becomes one arm of the mark, in the middle of the screen.
      letters.forEach((letter, i) => {
        tl.to(
          letter,
          // The hairline stroke closes the antialiasing seam where a peak's two arms meet.
          { morphSVG: introLetters[i].to, color: colorOf(i), strokeWidth: 0.8, duration: 1.15, ease: 'power3.inOut' },
          `exit+=${0.05 + i * 0.05}`,
        )
      })

      // The camera over the map. The map's layer and the mark's own SVG take the
      // same move, so the mark can still be changing while the camera pulls back:
      // scale `zoom` about the map's center, with the stage point `focus` drawn at `at`.
      const geo = root.current?.querySelector<HTMLElement>('[data-geo]')
      const type = root.current?.querySelector<SVGSVGElement>('[data-type]')
      const massif = root.current?.querySelector<HTMLElement>('[data-massif]')
      const pin = root.current?.querySelector<HTMLElement>('[data-pin]')
      const stage = frame?.parentElement
      gsap.set(type ?? null, { transformOrigin: `${percent(MAP_CENTER.x, STAGE.width)} ${percent(MAP_CENTER.y, STAGE.height)}` })
      const look = (zoom: number, focus: { x: number; y: number }, at: { x: number; y: number }) => {
        const x = at.x - MAP_CENTER.x - zoom * (focus.x - MAP_CENTER.x)
        const y = at.y - MAP_CENTER.y - zoom * (focus.y - MAP_CENTER.y)
        gsap.set(geo ?? null, { scale: zoom, xPercent: (x / NEPAL_BOX.width) * 100, yPercent: (y / NEPAL_BOX.height) * 100 })
        gsap.set(type ?? null, { scale: zoom, xPercent: (x / STAGE.width) * 100, yPercent: (y / STAGE.height) * 100 })
        // The terrain's picture rides on the map as its own layer, laid out at full
        // size and scaled down, so it is sharp when the camera is close.
        if (!stage) return
        const unit = stage.clientWidth / STAGE.width
        // Pokhara's label stands on the map without being scaled by it.
        if (pin) {
          const px = stage.offsetLeft + (MAP_CENTER.x + x + zoom * (POKHARA.x - MAP_CENTER.x)) * unit
          const py = stage.offsetTop + (MAP_CENTER.y + y + zoom * (POKHARA.y - MAP_CENTER.y)) * unit
          pin.style.transform = `translate(${px}px, ${py}px) translate(-0.3em, -50%)`
        }
        if (!massif) return
        const left = (MAP_CENTER.x + x + zoom * (MASSIF.x - MAP_CENTER.x)) * unit
        const top = (MAP_CENTER.y + y + zoom * (MASSIF.y - MAP_CENTER.y)) * unit
        massif.style.transform = `translate(${left}px, ${top}px) scale(${(MASSIF.width * zoom * unit) / massif.offsetWidth})`
      }
      look(1, MAP_CENTER, MAP_CENTER)

      // 4. One move from the mark to the country. Each arm thins into a length of
      // Nepal's northern border over Mustang, already speeding up as it lands...
      tl.addLabel('border', 'exit+=1.9')
      letters.forEach((letter, i) => {
        const bend = bendArm(introLetters[i].to, NEPAL_CORNER[i])
        const morph = { amount: 0 }
        tl.to(morph, { amount: 1, duration: 0.95, ease: 'power2.in', onUpdate: () => letter.setAttribute('d', bend(morph.amount)) }, `border+=${i * 0.03}`).to(
          letter,
          { color: '#fff', strokeWidth: 0, duration: 0.95, ease: 'power2.in' },
          `border+=${i * 0.03}`,
        )
      })
      // ...and the line runs straight on around the country, in both directions...
      const outline = root.current?.querySelector<SVGPathElement>('[data-outline]')
      const drawn = { length: NEPAL_CORNER_LENGTH }
      const draw = () => {
        if (!outline) return
        // The path starts mid-corner, so a dash centered on its start grows both ways.
        outline.style.strokeDasharray = `${drawn.length} ${NEPAL_BORDER_LENGTH - drawn.length}`
        outline.style.strokeDashoffset = `${drawn.length / 2}`
      }
      draw()
      tl.addLabel('country', 'border+=1.16')
        .set('[data-outline]', { autoAlpha: 1 }, 'country')
        .set('[data-mark]', { autoAlpha: 0 }, 'country+=0.02')
        .to(drawn, { length: NEPAL_BORDER_LENGTH, duration: 2.2, ease: 'power2.out', onUpdate: draw }, 'country')
        .to('[data-relief]', { autoAlpha: 1, duration: 1.5, ease: 'power1.inOut' }, 'country+=0.35')
        .to('[data-pin]', { autoAlpha: 1, duration: 0.5 }, 'country+=1.8')
      // ...while the camera, which started back as the arms began to thin, keeps
      // pulling out until the whole country is in view.
      const pull = { amount: 0 }
      tl.to(
        pull,
        {
          amount: 1,
          duration: 3.2,
          ease: 'power2.inOut',
          onUpdate: () => look(Math.pow(WIDE, pull.amount), MAP_CENTER, { x: lerp(MAP_CENTER.x, STAGE_CENTER.x, pull.amount), y: lerp(MAP_CENTER.y, STAGE_CENTER.y, pull.amount) }),
        },
        'border+=0.3',
      )

      // 5. Then one move down to the mountains, and it belongs to the page. The
      // scene underneath holds this same map, flat under its 3D terrain, and is
      // told to show exactly this view of it. The overlay fades over an identical
      // picture, and the scene's camera flies down the map onto the range, the
      // peaks standing up as it tips over, and comes to rest on the home view.
      const camera = { amount: 1 }
      const handOver = () => {
        if (!stage) return
        // The map's center is in the middle of the stage, at WIDE scale. The stage
        // is not always in the middle of the window (it can be the taller of the two).
        const perPixel = 1 / ((stage.clientWidth / STAGE.width) * WIDE * MAP_UNITS)
        const off = {
          x: window.innerWidth / 2 - (stage.offsetLeft + stage.clientWidth / 2),
          y: window.innerHeight / 2 - (stage.offsetTop + stage.clientHeight / 2),
        }
        flight.wide = {
          x: (MAP_CENTER.x - ANNAPURNA.x) / MAP_UNITS + off.x * perPixel,
          z: (MAP_CENTER.y - ANNAPURNA.y) / MAP_UNITS + (WORLD.z0 + WORLD.z1) / 2 + off.y * perPixel,
          span: window.innerWidth * perPixel,
        }
        flight.covered = false
      }
      // The label outlives the overlay: it stays on its town as the camera starts
      // down, and goes as the map does.
      const town = { x: (POKHARA.x - ANNAPURNA.x) / MAP_UNITS, z: (POKHARA.y - ANNAPURNA.y) / MAP_UNITS + (WORLD.z0 + WORLD.z1) / 2 }
      const fly = () => {
        flight.amount = camera.amount
        const at = flight.place?.(town.x, town.z)
        if (!pin) return
        if (at) pin.style.transform = `translate(${at.x}px, ${at.y}px) translate(-0.3em, -50%)`
        pin.style.opacity = String(at ? gsap.utils.clamp(0, 1, (camera.amount - 0.72) / 0.2) : 0)
      }
      tl.addLabel('dive', 'country+=2.75')
      if (onHome) {
        tl.call(handOver, undefined, 'dive-=0.1')
          .to('[data-panel]', { autoAlpha: 0, duration: 0.5, ease: 'power1.inOut' }, 'dive')
          .to(camera, { amount: 0, duration: 6.2, ease: 'power2.inOut', onUpdate: fly }, 'dive+=0.15')
          // The page's copy comes in as the camera levels out.
          .call(release, undefined, 'dive+=4.9')
          .call(finish, undefined, 'dive+=6.4')
      } else {
        // Any other page has no mountains to fly down to. The map is lifted off
        // it like a curtain instead: the panel slides up and away while the map
        // on it sinks back a little, and the page's own entrance starts under it.
        tl.to('[data-pin]', { autoAlpha: 0, duration: 0.6 }, 'dive')
          .to('[data-panel]', { yPercent: -100, duration: 3.3, ease: 'power3.inOut' }, 'dive+=0.3')
          .to(stage ?? null, { yPercent: 35, duration: 3.3, ease: 'power3.inOut' }, 'dive+=0.3')
          .call(release, undefined, 'dive+=1.5')
          .call(finish, undefined, 'dive+=3.7')
      }

      // Start once the photos themselves can paint, so no cut lands on an empty frame.
      let cancelled = false
      const shotsReady = Promise.all([...SHOTS.map((shot) => decode(shot.image)), decode(RELIEF), decode(MASSIF_IMAGE)])
      const shotsTimeout = new Promise((resolve) => setTimeout(resolve, SHOTS_WAIT_MS))
      void Promise.race([shotsReady, shotsTimeout]).then(() => {
        if (!cancelled) tl.play()
      })

      // A click or key skips the photo run; once the map is up, it skips to the dive.
      const skip = () => {
        const { exit, country, dive } = tl.labels
        if (tl.time() < exit) {
          tl.seek(exit, false)
          if (ready) tl.play()
        } else if (tl.time() > country + 2.3 && tl.time() < dive) {
          tl.seek(dive, false)
        }
      }
      window.addEventListener('pointerdown', skip)
      window.addEventListener('keydown', skip)
      return () => {
        cancelled = true
        Object.assign(flight, { amount: 0, covered: false })
        window.removeEventListener('pointerdown', skip)
        window.removeEventListener('keydown', skip)
      }
    },
    { scope: root },
  )

  if (gone) return null

  return (
    <div ref={root} className={styles.intro} role="status" aria-label="Loading Himalaya Organization">
      <div data-panel className={styles.panel}>
        <div data-backdrop className={styles.backdrop} aria-hidden="true" />

        <div className={styles.stage} aria-hidden="true">
          <div data-frame className={styles.frame}>
            {SHOTS.map((shot) => (
              <img key={shot.image} data-shot src={shot.image} alt="" decoding="async" />
            ))}
            <span data-flash className={styles.flash} />
            <span data-label className={styles.label} />
          </div>

          <div
            data-geo
            className={styles.geo}
            style={{
              left: percent(NEPAL_BOX.x, STAGE.width),
              top: percent(NEPAL_BOX.y, STAGE.height),
              width: percent(NEPAL_BOX.width, STAGE.width),
              height: percent(NEPAL_BOX.height, STAGE.height),
            }}
          >
            <img data-relief src={RELIEF} alt="" decoding="async" />

            <svg viewBox={`${NEPAL_BOX.x} ${NEPAL_BOX.y} ${NEPAL_BOX.width} ${NEPAL_BOX.height}`}>
              <path data-outline d={NEPAL_BORDER} pathLength={NEPAL_BORDER_LENGTH} strokeWidth={NEPAL_STROKE} />
            </svg>
          </div>

          <img data-massif data-relief className={styles.massif} src={MASSIF_IMAGE} alt="" decoding="async" />

          <svg data-type className={styles.type} viewBox={STAGE_VIEWBOX}>
            <g data-tagline className={styles.tagline}>
              {introTagline.map((d, i) => (
                <path key={i} d={d} />
              ))}
            </g>
            <g data-mark>
              {introLetters.map((letter, i) => (
                <path key={i} data-letter className={styles.letter} d={letter.d} />
              ))}
            </g>
          </svg>
        </div>

        <div data-meta className={styles.meta}>
          <span>Pokhara, Nepal</span>
          <span>
            <span data-count>1991</span>
          </span>
          <span>Driving Nepal Forward</span>
          <span ref={bar} className={styles.progress} />
        </div>
      </div>

      <span data-pin className={styles.pin} aria-hidden="true">
        Pokhara
      </span>
    </div>
  )
}
