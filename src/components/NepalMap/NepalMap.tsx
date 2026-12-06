import { useRef } from 'react'
import type { ReactNode } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { NEPAL_BORDER, NEPAL_BORDER_LENGTH, NEPAL_BOX, NEPAL_STROKE, POKHARA } from '@/components/Intro/nepal'
import { RELIEF_IMAGE } from '@/three/range/terrain'
import styles from './NepalMap.module.css'

interface NepalMapProps {
  // The pin's label.
  label: string
  // Shown beside the map once the pin has landed.
  children?: ReactNode
}

const share = (value: number, of: number) => `${(value / of) * 100}%`

// The intro's map of Nepal as a picture on a page. When it scrolls in, the
// relief comes up, the border draws itself around the country starting from
// Pokhara's side, and a pin drops on the city.
export default function NepalMap({ label, children }: NepalMapProps) {
  const root = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia(root)
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const outline = root.current?.querySelector<SVGPathElement>('[data-outline]')
        const drawn = { length: 0 }
        // The path starts on the northern border, so a dash centered on its start grows both ways.
        const draw = () => {
          if (!outline) return
          outline.style.strokeDasharray = `${drawn.length} ${NEPAL_BORDER_LENGTH - drawn.length}`
          outline.style.strokeDashoffset = `${drawn.length / 2}`
        }
        draw()
        const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top 70%', once: true } })
        tl.from('[data-relief]', { autoAlpha: 0, scale: 1.06, duration: 1.8, ease: 'power2.out' }, 0)
          .to(drawn, { length: NEPAL_BORDER_LENGTH, duration: 2.4, ease: 'power2.inOut', onUpdate: draw }, 0.1)
          .from('[data-pin]', { y: -70, autoAlpha: 0, duration: 0.7, ease: 'bounce.out' }, 1.5)
          .from('[data-ring]', { scale: 0, autoAlpha: 0, duration: 0.6, ease: 'power2.out' }, 2)
          .from('[data-note]', { y: 30, autoAlpha: 0, duration: 0.9, ease: 'power3.out' }, 1.9)
        return () => {
          if (!outline) return
          outline.style.strokeDasharray = ''
          outline.style.strokeDashoffset = ''
        }
      })
      return () => mm.revert()
    },
    { scope: root },
  )

  return (
    <div ref={root} className={styles.map}>
      <div className={styles.country} style={{ aspectRatio: `${NEPAL_BOX.width} / ${NEPAL_BOX.height}` }}>
        <img data-relief src={RELIEF_IMAGE} alt="Map of Nepal" loading="lazy" decoding="async" />
        <svg viewBox={`${NEPAL_BOX.x} ${NEPAL_BOX.y} ${NEPAL_BOX.width} ${NEPAL_BOX.height}`} aria-hidden="true">
          <path data-outline d={NEPAL_BORDER} pathLength={NEPAL_BORDER_LENGTH} strokeWidth={NEPAL_STROKE} />
        </svg>
        <span
          className={styles.spot}
          style={{ left: share(POKHARA.x - NEPAL_BOX.x, NEPAL_BOX.width), top: share(POKHARA.y - NEPAL_BOX.y, NEPAL_BOX.height) }}
        >
          <i data-ring className={styles.ring} aria-hidden="true" />
          <span data-pin className={styles.pin}>
            {label}
          </span>
        </span>
      </div>
      {children ? (
        <div data-note className={styles.note}>
          {children}
        </div>
      ) : null}
    </div>
  )
}
