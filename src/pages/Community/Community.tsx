import { useRef } from 'react'
import { useScrollReveal } from '@/hooks/useScrollReveal'
import { community, communityStats, initiatives } from '@/data/community'
import PageHero from '@/components/PageHero/PageHero'
import StatRow from '@/components/StatRow/StatRow'
import styles from './Community.module.css'

export default function Community() {
  const root = useRef<HTMLDivElement>(null)
  useScrollReveal(root)

  return (
    <div ref={root}>
      <PageHero
        eyebrow="Corporate social responsibility"
        title={community.heading}
        accentWords={['Giving']}
        lead={community.lead}
        accent="red"
      />

      <section className={`container ${styles.intro}`}>
        <p data-reveal className={styles.lead}>
          {community.body}
        </p>
        <StatRow stats={communityStats} />
      </section>

      <section className={`container ${styles.list}`}>
        {initiatives.map((item, i) => (
          <article key={item.title} className={styles.item}>
            <div data-clip className={styles.frame}>
              <img src={item.image} alt="" loading="lazy" decoding="async" />
            </div>
            <div data-reveal className={styles.copy}>
              <p className={styles.tag}>
                <span>{String(i + 1).padStart(2, '0')}</span>
                {item.tag}
              </p>
              <h2>{item.title}</h2>
              <p>{item.body}</p>
            </div>
          </article>
        ))}
      </section>
    </div>
  )
}
