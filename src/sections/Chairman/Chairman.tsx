import { useRef } from 'react'
import { Link } from 'react-router'
import { useScrollReveal } from '@/hooks/useScrollReveal'
import { chairman } from '@/data/about'
import Arrow from '@/components/Arrow/Arrow'
import styles from './Chairman.module.css'

export default function Chairman() {
  const root = useRef<HTMLElement>(null)
  useScrollReveal(root)

  return (
    <section ref={root} className={styles.chairman}>
      <div className={`container ${styles.grid}`}>
        <figure className={styles.portrait}>
          <div data-clip className={styles.frame}>
            <img src="/images/about/chairman.webp" alt={chairman.name} loading="lazy" decoding="async" />
          </div>
        </figure>
        <div className={styles.copy}>
          <p className="eyebrow">Chairman's voice</p>
          <blockquote data-reveal className={styles.quote}>
            <span aria-hidden="true" className={styles.mark}>
              “
            </span>
            {chairman.shortQuote}
          </blockquote>
          <p data-reveal className={styles.note}>
            {chairman.note}
          </p>
          <div data-reveal className={styles.sign}>
            <p>
              <strong>{chairman.name}</strong>
              <span>{chairman.role}</span>
            </p>
            <Link to="/about#chairman" className="btn">
              Read the message <Arrow />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
