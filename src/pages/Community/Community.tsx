import { useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { useScrollReveal } from '@/hooks/useScrollReveal'
import { causes, community, communityStats, initiatives } from '@/data/community'
import PageHero from '@/components/PageHero/PageHero'
import StatRow from '@/components/StatRow/StatRow'
import Wipe from '@/components/Wipe/Wipe'
import styles from './Community.module.css'
import { useSeo } from '@/lib/seo'

export default function Community() {
  useSeo({ title: 'Community', description: community.lead, path: '/community' })
  const root = useRef<HTMLDivElement>(null)
  useScrollReveal(root)

  useGSAP(
    () => {
      const mm = gsap.matchMedia(root)
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Each initiative's large numeral slides past behind its text.
        gsap.utils.toArray<HTMLElement>('[data-numeral]').forEach((numeral) => {
          gsap.fromTo(
            numeral,
            { yPercent: 35 },
            { yPercent: -35, ease: 'none', scrollTrigger: { trigger: numeral.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } },
          )
        })
        // The band of causes leans with the scroll on top of its own steady run.
        gsap.fromTo('[data-band]', { xPercent: 4 }, { xPercent: -8, ease: 'none', scrollTrigger: { trigger: '[data-band]', start: 'top bottom', end: 'bottom top', scrub: true } })
      })
      return () => mm.revert()
    },
    { scope: root },
  )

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

      <div className={styles.band} aria-hidden="true">
        <div data-band>
          <p className={styles.run}>
            {[...causes, ...causes].map((cause, i) => (
              <span key={i}>{cause}</span>
            ))}
          </p>
        </div>
      </div>

      <section className={`container ${styles.list}`}>
        {initiatives.map((item, i) => (
          <article key={item.title} className={styles.item}>
            <Wipe className={styles.frame} from={i % 2 ? 'right' : 'left'}>
              <img src={item.image} alt="" loading="lazy" decoding="async" />
            </Wipe>
            <div data-reveal-stagger className={styles.copy}>
              <span data-numeral className={styles.numeral} aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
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
