import { useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { milestones } from '@/data/about'
import styles from './Journey.module.css'

// The group's timeline. A four-color line grows down the page with the scroll
// and each milestone slides in from its own side as the line reaches it.
export default function Journey() {
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia(root)
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '[data-line]',
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: { trigger: '[data-list]', start: 'top 60%', end: 'bottom 60%', scrub: 0.4 },
          },
        )
        gsap.utils.toArray<HTMLElement>('[data-item]').forEach((item, i) => {
          const tl = gsap.timeline({ scrollTrigger: { trigger: item, start: 'top 72%', once: true } })
          tl.from(item.querySelector('[data-dot]'), { scale: 0, duration: 0.6, ease: 'back.out(3)' })
            .from(
              item.querySelector('[data-card]'),
              { x: i % 2 ? 60 : -60, autoAlpha: 0, duration: 1, ease: 'power3.out' },
              0.05,
            )
            .from(item.querySelector('[data-year]'), { autoAlpha: 0, y: 20, duration: 0.8 }, 0.15)
        })
      })
      return () => mm.revert()
    },
    { scope: root },
  )

  return (
    <section ref={root} id="journey" className={styles.journey}>
      <div className="container">
        <header className={styles.head}>
          <p className="eyebrow">Timeline of growth</p>
          <h2 className={`display ${styles.title}`}>
            From a single rental venture to a <em>national</em> group.
          </h2>
        </header>

        <div data-list className={styles.list}>
          <span data-line className={styles.line} aria-hidden="true" />
          <ol className={styles.items}>
          {milestones.map((m) => (
            <li key={m.year} data-item className={styles.item}>
              <span data-dot className={styles.dot} aria-hidden="true" />
              <p data-year className={styles.year}>
                {m.year}
              </p>
              <div data-card className={styles.card}>
                <h3>{m.title}</h3>
                <p>{m.body}</p>
              </div>
            </li>
          ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
