import { useRef } from 'react'
import { Link } from 'react-router'
import { useScrollReveal } from '@/hooks/useScrollReveal'
import { moments } from '@/data/home'
import styles from './Moments.module.css'

// Three decades as a handful of photographs, each with a year and a few words.
export default function Moments() {
  const root = useRef<HTMLElement>(null)
  useScrollReveal(root)

  return (
    <section ref={root} className={styles.moments}>
      <header className={styles.head}>
        <h2 data-reveal className={styles.title}>
          {moments.title}
        </h2>
        <Link data-reveal to={moments.link.to} className={styles.link}>
          <i aria-hidden="true" />
          {moments.link.label}
        </Link>
      </header>

      <ol className={styles.grid}>
        {moments.items.map((item) => (
          <li key={item.title} className={styles.item}>
            <span data-reveal className={styles.frame}>
              <img src={item.image} alt="" loading="lazy" decoding="async" />
            </span>
            <p className={styles.caption}>
              <span>{item.year}</span>
              {item.title}
            </p>
          </li>
        ))}
      </ol>
    </section>
  )
}
