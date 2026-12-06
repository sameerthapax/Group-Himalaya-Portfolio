import { useRef } from 'react'
import type { ReactNode } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { onCurtainUp } from '@/lib/curtain'
import type { Accent } from '@/data/types'
import SplitText from '@/components/SplitText/SplitText'
import Peaks from '@/components/Peaks/Peaks'
import styles from './PageHero.module.css'

interface PageHeroProps {
  eyebrow: string
  title: string
  accentWords?: string[]
  lead?: string
  image?: string
  accent?: Accent
  children?: ReactNode
}

// Header block for inner pages. With an image it is a full-bleed photo that
// drifts on scroll; without one it falls back to the logo peaks.
export default function PageHero({ eyebrow, title, accentWords, lead, image, accent, children }: PageHeroProps) {
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia(root)
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const enter = gsap.timeline({ paused: true, defaults: { ease: 'power4.out' } })
        enter
          .from('[data-word]', { yPercent: 115, duration: 1.2, stagger: 0.06 }, 0)
          .from('[data-fade]', { autoAlpha: 0, y: 24, duration: 1, stagger: 0.1 }, 0.4)
        const off = onCurtainUp(() => enter.play())

        const media = root.current?.querySelector('[data-media]')
        if (media) {
          enter.from(media, { scale: 1.25, duration: 2.2, ease: 'power3.out' }, 0)
          gsap.to(media, {
            yPercent: 18,
            ease: 'none',
            scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
          })
        }
        return off
      })
      return () => mm.revert()
    },
    { scope: root, dependencies: [title], revertOnUpdate: true },
  )

  return (
    <section ref={root} className={styles.hero} data-accent={accent}>
      <div className={styles.media}>
        {image ? <img data-media src={image} alt="" decoding="async" /> : <Peaks variant="page" />}
      </div>
      <div className={`container ${styles.copy}`}>
        <p data-fade className="eyebrow">
          {eyebrow}
        </p>
        <h1 className={`display ${styles.title}`}>
          <SplitText text={title} accent={accentWords} />
        </h1>
        {lead ? (
          <p data-fade className={styles.lead}>
            {lead}
          </p>
        ) : null}
        {children ? <div data-fade>{children}</div> : null}
      </div>
    </section>
  )
}
