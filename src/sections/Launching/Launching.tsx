import { useRef } from 'react'
import { useScrollReveal } from '@/hooks/useScrollReveal'
import { launching } from '@/data/home'
import styles from './Launching.module.css'

// The two buildings under way, on a dark band. The heading rises line by line,
// a short rule draws out under it, and the two renderings wipe open and drift
// a little inside their frames as the page scrolls.
export default function Launching() {
  const root = useRef<HTMLElement>(null)
  useScrollReveal(root)

  return (
    <section ref={root} className={styles.launching}>
      <p data-reveal className={styles.badge}>
        {launching.eyebrow}
      </p>
      <h2 data-reveal-stagger className={styles.title}>
        {launching.lines.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </h2>
      <i data-draw className={styles.rule} aria-hidden="true" />
      <p data-reveal className={styles.lead}>
        {launching.body}
      </p>

      <div className={styles.pair}>
        {launching.items.map((item) => (
          <article key={item.title} className={styles.item}>
            <div data-clip className={styles.frame}>
              <img data-parallax="0.06" src={item.image} alt={item.alt} loading="lazy" decoding="async" />
            </div>
            <div data-reveal>
              <p className={styles.label}>{item.label}</p>
              <h3>{item.title}</h3>
              <p className={styles.body}>{item.body}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
