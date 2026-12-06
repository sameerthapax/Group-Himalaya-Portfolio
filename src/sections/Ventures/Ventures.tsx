import { useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { ScrollTrigger, useGSAP } from '@/lib/gsap'
import { useScrollReveal } from '@/hooks/useScrollReveal'
import { divisions } from '@/data/divisions'
import { ventures } from '@/data/home'
import styles from './Ventures.module.css'

// The eight businesses as a climb. The names stay put on the left while their
// photographs pass on the right; the name of the photograph in view lights up
// in that business's color from the logo. Each photograph has one corner cut
// at the angle of the logo's peaks.
export default function Ventures() {
  const root = useRef<HTMLElement>(null)
  const [active, setActive] = useState(0)
  useScrollReveal(root)

  useGSAP(
    () => {
      // Only a class changes as photographs pass: nothing is animated by the scroll itself.
      const shots = Array.from(root.current?.querySelectorAll<HTMLElement>('[data-shot]') ?? [])
      shots.forEach((shot, i) => {
        ScrollTrigger.create({
          trigger: shot,
          start: 'top 60%',
          end: 'bottom 60%',
          onToggle: (self) => {
            if (self.isActive) setActive(i)
          },
        })
      })
    },
    { scope: root },
  )

  return (
    <section ref={root} id="divisions" className={styles.ventures}>
      <div className={styles.inner}>
        <aside className={styles.index}>
          <p className="eyebrow">{ventures.eyebrow}</p>
          <h2 data-reveal className={styles.title}>
            {ventures.title}
          </h2>
          <ol className={styles.names}>
            {divisions.map((division, i) => (
              <li
                key={division.slug}
                className={styles.entry}
                data-active={i === active ? '' : undefined}
                style={{ '--accent': `var(--brand-${division.accent})` } as CSSProperties}
              >
                <Link to={`/business/${division.slug}`}>
                  <span className={styles.no}>{String(i + 1).padStart(2, '0')}</span>
                  <span className={styles.name}>{division.name}</span>
                  <span className={styles.tag}>{ventures.tags[division.slug]}</span>
                </Link>
              </li>
            ))}
          </ol>
        </aside>

        <div className={styles.shots}>
          {divisions.map((division, i) => (
            <Link
              key={division.slug}
              data-shot
              data-reveal
              to={`/business/${division.slug}`}
              className={styles.shot}
              data-size={i % 3}
              style={{ '--accent': `var(--brand-${division.accent})` } as CSSProperties}
            >
              <span className={styles.frame}>
                <img
                  src={ventures.pictures[division.slug] ?? division.image}
                  style={{ objectPosition: ventures.focus[division.slug] }}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              </span>
              <span className={styles.caption}>
                <span>{String(i + 1).padStart(2, '0')}</span>
                <span>{division.name}</span>
                <span>{ventures.tags[division.slug]}</span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
