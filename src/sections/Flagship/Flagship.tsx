import { useRef } from 'react'
import { Link } from 'react-router'
import { useScrollReveal } from '@/hooks/useScrollReveal'
import { flagship } from '@/data/home'
import styles from './Flagship.module.css'

// The automotive business in three cards: the heading rises first, then the
// cards one after another, and each photograph wipes open.
export default function Flagship() {
  const root = useRef<HTMLElement>(null)
  useScrollReveal(root)

  return (
    <section ref={root} className={styles.flagship}>
      <header data-reveal className={styles.head}>
        <div>
          <p className="eyebrow">{flagship.eyebrow}</p>
          <h2 className={styles.title}>{flagship.title}</h2>
          <p className={styles.lead}>{flagship.body}</p>
        </div>
        <Link to={flagship.link.to} className="btn">
          {flagship.link.label}
        </Link>
      </header>

      <ul data-reveal-stagger className={styles.cards}>
        {flagship.items.map((item) => (
          <li key={item.title} className={styles.card}>
            <span data-clip className={styles.frame}>
              <img src={item.image} alt="" loading="lazy" decoding="async" style={{ objectPosition: item.focus }} />
            </span>
            <h3>{item.title}</h3>
            <p>{item.body}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
