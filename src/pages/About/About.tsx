import { useRef } from 'react'
import { useScrollReveal } from '@/hooks/useScrollReveal'
import { about, chairman } from '@/data/about'
import { stats } from '@/data/site'
import PageHero from '@/components/PageHero/PageHero'
import StatRow from '@/components/StatRow/StatRow'
import Journey from '@/sections/Journey/Journey'
import styles from './About.module.css'

export default function About() {
  const root = useRef<HTMLDivElement>(null)
  useScrollReveal(root)

  return (
    <div ref={root}>
      <PageHero
        eyebrow="About the organization"
        title="Three decades of resilience and growth"
        accentWords={['resilience']}
        lead={about.legacy}
      />

      <section className={`container ${styles.intro}`}>
        <p data-reveal className={styles.lead}>
          {about.intro}
        </p>
        <StatRow stats={stats} />
      </section>

      <section className={`container ${styles.origin}`}>
        <figure className={styles.originFigure}>
          <div data-clip className={styles.frame}>
            <img data-parallax="0.08" src="/images/about/story.webp" alt="" loading="lazy" decoding="async" />
          </div>
        </figure>
        <div>
          <p className="eyebrow">Our origin story</p>
          <h2 data-reveal className={`display ${styles.h2}`}>
            {about.originTitle}
          </h2>
          <div data-reveal-stagger className={styles.prose}>
            {about.origin.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.began}>
        <div className={styles.beganMedia}>
          <img data-parallax="0.1" src="/images/about/first-store.webp" alt="The first Himalaya store" loading="lazy" decoding="async" />
        </div>
        <div className={`container ${styles.beganCopy}`}>
          <p className="eyebrow">{about.beganTitle}</p>
          <p data-reveal className={`serif ${styles.beganLead}`}>
            {about.beganLead}
          </p>
          <p data-reveal className={styles.beganBody}>
            {about.began}
          </p>
        </div>
      </section>

      <section className={`container ${styles.purpose}`}>
        <div data-reveal-stagger className={styles.cards}>
          <article className={styles.card} data-accent="sky">
            <p className="eyebrow">Vision</p>
            <h3>{about.vision.title}</h3>
            <p>{about.vision.body}</p>
          </article>
          <article className={styles.card} data-accent="red">
            <p className="eyebrow">Mission</p>
            <h3>{about.mission.title}</h3>
            <p>{about.mission.body}</p>
          </article>
        </div>
        <div className={styles.values}>
          <p className="eyebrow">Four pillars</p>
          <ul data-reveal-stagger>
            {about.values.map((v) => (
              <li key={v.title}>
                <h3>{v.title}</h3>
                <p>{v.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Journey />

      <section id="chairman" className={styles.message}>
        <div className={`container ${styles.messageGrid}`}>
          <figure className={styles.portrait}>
            <div data-clip className={styles.portraitFrame}>
              <img src="/images/about/chairman.webp" alt={chairman.name} loading="lazy" decoding="async" />
            </div>
            <figcaption>
              <strong>{chairman.name}</strong>
              {chairman.role}
            </figcaption>
          </figure>
          <div>
            <p className="eyebrow">Message from the chairman</p>
            <blockquote data-reveal className={`serif ${styles.quote}`}>
              {chairman.quote}
            </blockquote>
            <div data-reveal-stagger className={styles.prose}>
              {chairman.message.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
