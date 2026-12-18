import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { onCurtainUp } from '@/lib/curtain'
import { scrollToTarget } from '@/lib/lenis'
import { site } from '@/data/site'
import Peaks from '@/components/Peaks/Peaks'
import Range from '@/components/Range/Range'
import SplitText from '@/components/SplitText/SplitText'
import Arrow from '@/components/Arrow/Arrow'
import styles from './Hero.module.css'

// Where the scroll cue's altimeter starts and ends, in meters: the summit of
// Annapurna I, and the valley floor the page comes down to.
const SUMMIT = 8091
const VALLEY = 822

// Opening scene: the title rises word by word beside a Himalayan range in 3D,
// one great mountain painted as an ink wash on the page's paper
// (see Range). Without WebGL the flat logo peaks (see Peaks) stand in, on the dark.
//
// The scroll cue is an altimeter: the page starts at the summit, and scrolling
// is the way down. Its reading falls and its marker runs down the scale as the
// hero scrolls away.
export default function Hero() {
  const root = useRef<HTMLElement>(null)
  const [flat, setFlat] = useState(false)

  // The header reads this to dress for a light page (see Header.module.css).
  useEffect(() => {
    if (flat) return
    document.documentElement.dataset.tone = 'light'
    return () => {
      delete document.documentElement.dataset.tone
    }
  }, [flat])

  useGSAP(
    () => {
      const mm = gsap.matchMedia(root)
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Entrance, held until the intro curtain lifts.
        const enter = gsap.timeline({ paused: true, defaults: { ease: 'power4.out' } })
        enter
          .from('[data-word]', { yPercent: 115, duration: 1.3, stagger: 0.09 }, 0.15)
          .from('[data-fade]', { autoAlpha: 0, y: 24, duration: 1, stagger: 0.1 }, 0.8)
        const off = onCurtainUp(() => enter.play())

        gsap.to('[data-copy]', {
          yPercent: -28,
          autoAlpha: 0,
          ease: 'none',
          scrollTrigger: { trigger: root.current, start: 'top top', end: '70% top', scrub: true },
        })

        const reading = root.current?.querySelector<HTMLElement>('[data-altitude]')
        const marker = root.current?.querySelector<HTMLElement>('[data-marker]')
        const scale = root.current?.querySelector<HTMLElement>('[data-scale]')
        let shown = SUMMIT
        ScrollTrigger.create({
          trigger: root.current,
          start: 'top top',
          end: 'bottom top',
          onUpdate: (self) => {
            if (!reading || !marker || !scale) return
            marker.style.transform = `translateY(${self.progress * (scale.offsetHeight - 2)}px)`
            // To the nearest ten meters, so the figures tick over instead of blurring.
            const meters = self.progress === 0 ? SUMMIT : Math.round((SUMMIT - self.progress * (SUMMIT - VALLEY)) / 10) * 10
            if (meters === shown) return
            shown = meters
            reading.textContent = meters.toLocaleString('en-US')
          },
        })
        return off
      })
      return () => mm.revert()
    },
    { scope: root },
  )

  return (
    <section ref={root} className={flat ? styles.hero : `${styles.hero} ${styles.day}`}>
      {flat ? <Peaks /> : <Range onUnavailable={() => setFlat(true)} />}
      <div data-copy className={`container ${styles.copy}`}>
        <p data-fade className="eyebrow">
          Multi-sector group · Pokhara, Nepal · Since {site.founded}
        </p>
        <h1 className={`display ${styles.title}`}>
          <SplitText text={site.tagline} accent={['Forward']} />
        </h1>
        <div className={styles.row}>
          <p data-fade className={styles.lede}>
            {site.description}
          </p>
          <div data-fade className={styles.actions}>
            <button type="button" className="btn btn--solid" onClick={() => scrollToTarget('#divisions')}>
              Explore our businesses <Arrow />
            </button>
            <Link to="/about" className="btn">
              Our story
            </Link>
          </div>
        </div>
      </div>
      <button data-fade type="button" className={styles.cue} aria-label="Scroll down" onClick={() => scrollToTarget('#statement')}>
        <span data-scale className={styles.scale} aria-hidden="true">
          <i data-marker />
        </span>
        <span className={styles.reading}>
          <b>
            <span data-altitude>{SUMMIT.toLocaleString('en-US')}</span> m
          </b>
          <small>Scroll to descend</small>
        </span>
      </button>
    </section>
  )
}
