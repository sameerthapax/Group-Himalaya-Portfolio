import { useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { useScrollReveal } from '@/hooks/useScrollReveal'
import { moments } from '@/data/home'
import styles from './Moments.module.css'

// The group's history as a short scroll story. A large year stays in place on
// the left and rolls over as each moment arrives on the right; a line down the
// middle fills with the scroll and lights a marker at every moment reached.
export default function Moments() {
  const root = useRef<HTMLElement>(null)
  const [active, setActive] = useState(0)
  useScrollReveal(root)

  useGSAP(
    () => {
      const stage = root.current
      if (!stage) return
      // Which moment is in view. Only state changes here; the year rolls with a CSS transition.
      stage.querySelectorAll<HTMLElement>('[data-moment]').forEach((moment, i) => {
        ScrollTrigger.create({
          trigger: moment,
          start: 'top 62%',
          end: 'bottom 62%',
          onToggle: (self) => {
            if (self.isActive) setActive(i)
          },
        })
      })

      const mm = gsap.matchMedia(root)
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '[data-fill]',
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: { trigger: '[data-list]', start: 'top 62%', end: 'bottom 62%', scrub: true },
          },
        )
      })
      return () => mm.revert()
    },
    { scope: root },
  )

  return (
    <section ref={root} className={styles.moments}>
      <header className={styles.head}>
        <div>
          <p className="eyebrow">{moments.eyebrow}</p>
          <h2 data-reveal className={styles.title}>
            {moments.title}
          </h2>
        </div>
        <Link data-reveal to={moments.link.to} className={styles.link}>
          <i aria-hidden="true" />
          {moments.link.label}
        </Link>
      </header>

      <div className={styles.body}>
        {/* The year, held in place while the moments pass */}
        <div className={styles.aside} aria-hidden="true">
          <div className={styles.years} style={{ '--index': active } as CSSProperties}>
            <div className={styles.reel}>
              {moments.items.map((item) => (
                <span key={item.mark}>{item.mark}</span>
              ))}
            </div>
          </div>
          <p className={styles.step}>
            {String(active + 1).padStart(2, '0')} / {String(moments.items.length).padStart(2, '0')}
          </p>
        </div>

        <ol data-list className={styles.list}>
          <span className={styles.line} aria-hidden="true">
            <i data-fill />
          </span>
          {moments.items.map((item, i) => (
            <li key={item.mark} data-moment className={styles.moment} data-reached={i <= active ? '' : undefined}>
              <span className={styles.dot} aria-hidden="true" />
              <span data-reveal className={styles.frame}>
                <img src={item.image} alt="" loading="lazy" decoding="async" />
              </span>
              <div data-reveal-stagger className={styles.copy}>
                <p className={styles.year}>{item.year}</p>
                <h3 className={styles.heading}>{item.title}</h3>
                <p className={styles.text}>{item.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
