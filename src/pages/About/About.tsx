import { useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { useScrollReveal } from '@/hooks/useScrollReveal'
import { about, chairman } from '@/data/about'
import { stats } from '@/data/site'
import PageHero from '@/components/PageHero/PageHero'
import StatRow from '@/components/StatRow/StatRow'
import LitText from '@/components/LitText/LitText'
import Blinds from '@/components/Blinds/Blinds'
import SplitText from '@/components/SplitText/SplitText'
import Journey from '@/sections/Journey/Journey'
import styles from './About.module.css'
import { useSeo } from '@/lib/seo'

export default function About() {
  useSeo({ title: 'About', description: about.legacy, path: '/about' })
  const root = useRef<HTMLDivElement>(null)
  useScrollReveal(root)

  useGSAP(
    () => {
      const mm = gsap.matchMedia(root)
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // The origin photographs are dealt onto the page like prints, one after
        // another, and then drift apart a little with the scroll.
        const prints = gsap.utils.toArray<HTMLElement>('[data-print]')
        gsap.from(prints, {
          y: 160,
          rotation: (i) => (i % 2 ? 14 : -14),
          scale: 0.86,
          autoAlpha: 0,
          duration: 1.3,
          ease: 'power3.out',
          stagger: 0.16,
          scrollTrigger: { trigger: '[data-prints]', start: 'top 75%', once: true },
        })
        prints.forEach((print, i) => {
          gsap.fromTo(
            print,
            { yPercent: i * 7 },
            { yPercent: i * -9, ease: 'none', scrollTrigger: { trigger: '[data-prints]', start: 'top bottom', end: 'bottom top', scrub: true } },
          )
        })

        // The first store opens out from a framed window to the full width.
        const opening = { trigger: '[data-window]', start: 'top 92%', end: 'top 12%', scrub: true }
        gsap.fromTo('[data-window] [data-pane]', { scale: 0.62 }, { scale: 1, ease: 'none', scrollTrigger: opening })
        gsap.fromTo('[data-window] img', { scale: 1.45 }, { scale: 1, ease: 'none', scrollTrigger: opening })

        // The four pillars rise like the peaks of the mark, then name themselves.
        const range = gsap.timeline({ scrollTrigger: { trigger: '[data-peaks]', start: 'top 82%', once: true } })
        range
          .from('[data-peak]', { scaleY: 0, duration: 1.4, ease: 'elastic.out(1, 0.75)', stagger: 0.12 })
          .from('[data-pillar]', { y: 30, autoAlpha: 0, duration: 0.8, ease: 'power3.out', stagger: 0.12 }, 0.35)

        // The chairman's words come up one at a time.
        gsap.from('[data-quote] [data-word]', {
          yPercent: 115,
          duration: 0.9,
          ease: 'power4.out',
          stagger: 0.025,
          scrollTrigger: { trigger: '[data-quote]', start: 'top 82%', once: true },
        })
      })
      return () => mm.revert()
    },
    { scope: root },
  )

  return (
    <div ref={root}>
      <PageHero
        eyebrow="About the organization"
        title="Three decades of resilience and growth"
        accentWords={['resilience']}
        lead={about.legacy}
      />

      <section className={`container ${styles.intro}`}>
        <LitText className={styles.lead} text={about.intro} />
        <StatRow stats={stats} />
      </section>

      <section className={`container ${styles.origin}`}>
        <div data-prints className={styles.prints} aria-hidden="true">
          {about.prints.map((image) => (
            <span key={image} data-print className={styles.print}>
              <img src={image} alt="" loading="lazy" decoding="async" />
            </span>
          ))}
        </div>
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

      <section data-window className={styles.began}>
        <div data-pane className={styles.beganMedia}>
          <img src="/images/about/first-store.webp" alt="The first Himalaya store" loading="lazy" decoding="async" />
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
          <div data-peaks className={styles.peaks} aria-hidden="true">
            {about.values.map((v) => (
              <i key={v.title} data-peak />
            ))}
          </div>
          <ul>
            {about.values.map((v) => (
              <li key={v.title} data-pillar>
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
            <Blinds className={styles.portraitFrame}>
              <img src="/images/about/chairman.webp" alt={chairman.name} loading="lazy" decoding="async" />
            </Blinds>
            <figcaption>
              <strong>{chairman.name}</strong>
              {chairman.role}
            </figcaption>
          </figure>
          <div>
            <p className="eyebrow">Message from the chairman</p>
            <blockquote data-quote className={`serif ${styles.quote}`}>
              <SplitText text={chairman.quote} />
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
