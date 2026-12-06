import { useRef } from 'react'
import { Link } from 'react-router'
import { useScrollReveal } from '@/hooks/useScrollReveal'
import { giving } from '@/data/home'
import styles from './Giving.module.css'

// Community work: one line and a wall of photographs.
export default function Giving() {
  const root = useRef<HTMLElement>(null)
  useScrollReveal(root)

  return (
    <section ref={root} className={styles.giving}>
      <div className={styles.wall}>
        {giving.images.map((image) => (
          <span key={image} data-reveal className={styles.frame}>
            <img src={image} alt="" loading="lazy" decoding="async" />
          </span>
        ))}
      </div>
      <div className={styles.copy}>
        <h2 data-reveal className={styles.title}>
          {giving.title}
        </h2>
        <Link data-reveal to={giving.link.to} className={styles.link}>
          <i aria-hidden="true" />
          {giving.link.label}
        </Link>
      </div>
    </section>
  )
}
