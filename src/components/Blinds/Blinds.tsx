import { useRef } from 'react'
import type { ReactNode } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import styles from './Blinds.module.css'

interface BlindsProps {
  children: ReactNode
  className?: string
  slats?: number
}

// A picture frame that opens like a shutter: upright slats in the page's color
// cover the picture and fold away from the middle outward when it scrolls in.
export default function Blinds({ children, className, slats = 7 }: BlindsProps) {
  const root = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia(root)
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const cover = root.current?.querySelector('[data-slats]')
        const picture = root.current?.querySelector('img, video')
        gsap.set(cover ?? null, { visibility: 'visible' })
        const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top 80%', once: true } })
        tl.to('[data-slat]', {
          scaleY: 0,
          duration: 1.1,
          ease: 'power3.inOut',
          stagger: { each: 0.07, from: 'center' },
        }).set(cover ?? null, { visibility: 'hidden' })
        if (picture) tl.from(picture, { scale: 1.2, duration: 1.9, ease: 'power3.out' }, 0)
      })
      return () => mm.revert()
    },
    { scope: root },
  )

  return (
    <div ref={root} className={`${styles.blinds} ${className ?? ''}`}>
      {children}
      <span data-slats className={styles.slats} aria-hidden="true">
        {Array.from({ length: slats }, (_, i) => (
          <i key={i} data-slat />
        ))}
      </span>
    </div>
  )
}
