import { useId, useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { isIntroPlaying, onCurtainUp } from '@/lib/curtain'
import styles from './Peaks.module.css'

// The four strokes of the logo mark (same geometry as LogoMark, 441 x 171 box).
// `top` is where the stroke's miter tip sits, so each band's light starts at its summit.
const PEAKS = [
  { name: 'blue', d: 'M1.5 191 171 21.5 205 55.5', top: 0, depth: 0.1 },
  { name: 'red', d: 'M100.5 191 270 21.5 326 77.5', top: 0, depth: 0.16 },
  { name: 'sky', d: 'M167.5 191 255 104.5 298 147.5', top: 83, depth: 0.26 },
  { name: 'amber', d: 'M267.5 191 353.5 105 439.5 191', top: 84, depth: 0.21 },
] as const

// The mark's outer skyline, repeated outward like contour lines on a survey map.
const SKYLINE = 'M-20 191 171 0 220.5 49.5 270 0 354 84 461 191'
const CONTOURS = [
  { scale: 1.16, opacity: 0.26 },
  { scale: 1.36, opacity: 0.19 },
  { scale: 1.6, opacity: 0.13 },
  { scale: 1.9, opacity: 0.08 },
  { scale: 2.26, opacity: 0.05 },
]

interface PeaksProps {
  // 'page' is the quieter version behind inner-page headers.
  variant?: 'home' | 'page'
}

// Hero backdrop: the logo mark at architectural scale. Each peak is a band of
// its brand color, lit at the summit and dissolving into the dark, with a fine
// edge line; the skyline echoes outward behind it. Every moving part is its own
// element animated by transform, so scrolling never repaints the artwork.
export default function Peaks({ variant = 'home' }: PeaksProps) {
  const root = useRef<HTMLDivElement>(null)
  const id = useId()

  useGSAP(
    () => {
      const mm = gsap.matchMedia(root)
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const layers = gsap.utils.toArray<HTMLElement>('[data-depth]')

        // Entrance, held until the transition curtain lifts. On a first load the
        // intro flies its own logo onto this spot, so the artwork is simply there.
        let off = (): void => {}
        if (!isIntroPlaying()) {
          const enter = gsap.timeline({ paused: true })
          enter
            .from('[data-contours]', { autoAlpha: 0, scale: 0.94, transformOrigin: '50% 100%', duration: 2.6, ease: 'power2.out' }, 0)
            .from('[data-rise]', { y: (i) => 70 + i * 26, autoAlpha: 0, duration: 1.9, stagger: 0.12, ease: 'power3.out' }, 0.1)
          off = onCurtainUp(() => enter.play())
        }

        // Scroll parallax: the nearer the peak, the further it travels.
        layers.forEach((layer) => {
          gsap.to(layer, {
            yPercent: -Number(layer.dataset.depth) * 60,
            ease: 'none',
            scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
          })
        })
        return off
      })

      // Pointer parallax, for devices that have a pointer.
      mm.add('(prefers-reduced-motion: no-preference) and (pointer: fine)', () => {
        const movers = gsap.utils.toArray<HTMLElement>('[data-depth]').map((layer) => ({
          depth: Number(layer.dataset.depth),
          x: gsap.quickTo(layer, 'x', { duration: 1.4, ease: 'power3.out' }),
        }))
        const onMove = (event: PointerEvent) => {
          const offset = event.clientX / window.innerWidth - 0.5
          movers.forEach((m) => m.x(-offset * m.depth * 90))
        }
        window.addEventListener('pointermove', onMove, { passive: true })
        return () => window.removeEventListener('pointermove', onMove)
      })
      return () => mm.revert()
    },
    { scope: root },
  )

  return (
    <div ref={root} className={styles.peaks} data-variant={variant} aria-hidden="true">
      <div data-peaks-stage className={styles.stage}>
        <div data-depth="0.05" className={styles.layer}>
          <svg data-contours viewBox="0 0 441 171" fill="none">
            <defs>
              <linearGradient id={`${id}-line`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="191">
                <stop offset="0" stopColor="#a9b2c7" />
                <stop offset="0.55" stopColor="#a9b2c7" stopOpacity="0.5" />
                <stop offset="1" stopColor="#a9b2c7" stopOpacity="0" />
              </linearGradient>
            </defs>
            {CONTOURS.map(({ scale, opacity }) => (
              <path
                key={scale}
                d={SKYLINE}
                stroke={`url(#${id}-line)`}
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
                opacity={opacity}
                transform={`translate(220.5 191) scale(${scale}) translate(-220.5 -191)`}
              />
            ))}
          </svg>
        </div>

        {PEAKS.map(({ name, d, top, depth }) => {
          const color = `var(--brand-${name})`
          return (
            <div key={name} data-depth={depth} className={styles.layer}>
              <svg data-rise viewBox="0 0 441 171" fill="none">
                <defs>
                  <linearGradient id={`${id}-${name}-body`} gradientUnits="userSpaceOnUse" x1="0" y1={top} x2="0" y2="176">
                    <stop offset="0" style={{ stopColor: color }} stopOpacity="0.6" />
                    <stop offset="0.5" style={{ stopColor: color }} stopOpacity="0.2" />
                    <stop offset="1" style={{ stopColor: color }} stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id={`${id}-${name}-edge`} gradientUnits="userSpaceOnUse" x1="0" y1={top} x2="0" y2="176">
                    <stop offset="0" style={{ stopColor: color }} />
                    <stop offset="0.6" style={{ stopColor: color }} stopOpacity="0.45" />
                    <stop offset="1" style={{ stopColor: color }} stopOpacity="0" />
                  </linearGradient>
                  {/* The band minus a slightly narrower band leaves a hairline along both edges. */}
                  <mask id={`${id}-${name}-rim`} maskUnits="userSpaceOnUse" x="-40" y="-40" width="521" height="271">
                    <path d={d} stroke="#fff" strokeWidth="30" strokeMiterlimit="4" />
                    <path d={d} stroke="#000" strokeWidth="28.8" strokeMiterlimit="4" />
                  </mask>
                </defs>
                <path d={d} stroke={`url(#${id}-${name}-body)`} strokeWidth="30" strokeMiterlimit="4" />
                <rect x="-40" y="-40" width="521" height="271" fill={`url(#${id}-${name}-edge)`} mask={`url(#${id}-${name}-rim)`} />
              </svg>
            </div>
          )
        })}
      </div>
      <div className={styles.shade} />
    </div>
  )
}
