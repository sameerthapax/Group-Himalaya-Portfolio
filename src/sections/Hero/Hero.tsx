import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { gsap, useGSAP } from '@/lib/gsap'
import { onCurtainUp } from '@/lib/curtain'
import { scrollToTarget } from '@/lib/lenis'
import { site } from '@/data/site'
import Peaks from '@/components/Peaks/Peaks'
import Range from '@/components/Range/Range'
import SplitText from '@/components/SplitText/SplitText'
import Arrow from '@/components/Arrow/Arrow'
import styles from './Hero.module.css'

// Opening scene: the title rises word by word beside a Himalayan range in 3D
// whose summits carry the logo's shape and colors (see Range). Without WebGL the
// flat logo peaks (see Peaks) stand in.
export default function Hero() {
  const root = useRef<HTMLElement>(null)
  const [flat, setFlat] = useState(false)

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
        return off
      })
      return () => mm.revert()
    },
    { scope: root },
  )

  return (
    <section ref={root} className={styles.hero}>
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
      <button data-fade type="button" className={styles.cue} onClick={() => scrollToTarget('#statement')}>
        <span>Scroll</span>
        <i aria-hidden="true" />
      </button>
    </section>
  )
}
