import { useRef } from 'react'
import { Link } from 'react-router'
import { useScrollReveal } from '@/hooks/useScrollReveal'
import { statement } from '@/data/home'
import { site, stats } from '@/data/site'
import StatRow from '@/components/StatRow/StatRow'
import styles from './Statement.module.css'

// Who the group is, in one sentence, with a small picture set into the first line.
export default function Statement() {
  const root = useRef<HTMLElement>(null)
  useScrollReveal(root)

  return (
    <section ref={root} id="statement" className={styles.statement}>
      <h2 data-reveal className={styles.text}>
        <span className={styles.thumb}>
          <img src={statement.thumb} alt="" loading="lazy" decoding="async" />
        </span>
        {statement.text}
      </h2>

      <div data-reveal className={styles.meta}>
        <p>{statement.label}</p>
        <p>{site.address}</p>
        <Link to={statement.link.to} className={styles.link}>
          <i aria-hidden="true" />
          {statement.link.label}
        </Link>
      </div>

      <div className={styles.stats}>
        <StatRow stats={stats} />
      </div>
    </section>
  )
}
