import { useRef } from 'react'
import type { ReactNode } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import styles from './Wipe.module.css'

interface WipeProps {
  children: ReactNode
  className?: string
  // The side the picture is uncovered from.
  from?: 'left' | 'right'
}

// A picture frame uncovered sideways, as if a panel slid off it. Two layers
// move against each other, so the picture itself stays where it is.
export default function Wipe({ children, className, from = 'left' }: WipeProps) {
  const root = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia(root)
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const side = from === 'left' ? -1 : 1
        const picture = root.current?.querySelector('img, video')
        const tl = gsap.timeline({
          defaults: { duration: 1.3, ease: 'power4.inOut' },
          scrollTrigger: { trigger: root.current, start: 'top 82%', once: true },
        })
        tl.from('[data-outer]', { xPercent: 101 * side }, 0).from('[data-inner]', { xPercent: -101 * side }, 0)
        if (picture) tl.from(picture, { scale: 1.25, duration: 2, ease: 'power3.out' }, 0.1)
      })
      return () => mm.revert()
    },
    { scope: root, dependencies: [from], revertOnUpdate: true },
  )

  return (
    <div ref={root} className={`${styles.wipe} ${className ?? ''}`}>
      <div data-outer className={styles.layer}>
        <div data-inner className={styles.layer}>
          {children}
        </div>
      </div>
    </div>
  )
}
