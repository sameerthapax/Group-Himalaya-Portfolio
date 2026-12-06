import { useRef } from 'react'
import type { CSSProperties } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { Link, useParams } from 'react-router'
import { useScrollReveal } from '@/hooks/useScrollReveal'
import { divisions, findDivision } from '@/data/divisions'
import PageHero from '@/components/PageHero/PageHero'
import Arrow from '@/components/Arrow/Arrow'
import LitText from '@/components/LitText/LitText'
import NotFound from '@/pages/NotFound/NotFound'
import styles from './Division.module.css'

// One template for every /business/:slug route, driven by src/data/divisions.ts.
export default function Division() {
  const { slug } = useParams()
  const root = useRef<HTMLDivElement>(null)
  const division = findDivision(slug)
  useScrollReveal(root, [slug])

  useGSAP(
    () => {
      const page = root.current
      if (!page) return
      const mm = gsap.matchMedia(root)
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // The division's name is written in, letter by letter.
        gsap.from('[data-letter]', {
          yPercent: 110,
          rotation: 8,
          autoAlpha: 0,
          duration: 0.9,
          ease: 'power4.out',
          stagger: 0.03,
          scrollTrigger: { trigger: '[data-name]', start: 'top 85%', once: true },
        })

        // The cards stand up from lying flat, one after another.
        gsap.from('[data-card]', {
          rotationX: -78,
          y: 70,
          autoAlpha: 0,
          transformOrigin: '50% 100%',
          transformPerspective: 900,
          duration: 1.1,
          ease: 'power3.out',
          stagger: 0.1,
          scrollTrigger: { trigger: '[data-cards]', start: 'top 82%', once: true },
        })

        // Each showcase picture settles into its frame as it arrives.
        gsap.utils.toArray<HTMLElement>('[data-feature] img').forEach((picture) => {
          gsap.from(picture, { scale: 1.3, duration: 1.8, ease: 'power3.out', scrollTrigger: { trigger: picture, start: 'top 88%', once: true } })
        })

        // The film grows from a small screen to the full width.
        gsap.fromTo('[data-screen]', { scale: 0.72 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '[data-screen]', start: 'top 95%', end: 'top 25%', scrub: true } })

        // Brochures: each rule is drawn across before its row comes up.
        gsap.utils.toArray<HTMLElement>('[data-row]').forEach((row, i) => {
          const tl = gsap.timeline({ delay: i * 0.08, scrollTrigger: { trigger: row, start: 'top 90%', once: true } })
          tl.from(row.querySelector('[data-rule]'), { scaleX: 0, duration: 1, ease: 'power3.inOut' }).from(row.querySelector('a'), { y: 26, autoAlpha: 0, duration: 0.8, ease: 'power3.out' }, 0.25)
        })

        // The next division: its name runs across behind the link, and its picture opens up.
        const passing = { trigger: '[data-next]', start: 'top bottom', end: 'bottom top', scrub: true }
        gsap.fromTo('[data-ghost]', { xPercent: 0 }, { xPercent: -30, ease: 'none', scrollTrigger: passing })
        gsap.fromTo('[data-next] img', { scale: 1.3 }, { scale: 1, ease: 'none', scrollTrigger: { ...passing, end: 'bottom bottom' } })
      })

      // The showcase as a deck: each entry holds at the top while the next slides
      // over it, and sinks back a little as it is covered. Only where every entry
      // fits on the screen, since a held entry cannot be scrolled.
      mm.add('(prefers-reduced-motion: no-preference) and (min-width: 900px)', () => {
        const deck = page.querySelector<HTMLElement>('[data-deck]')
        const entries = gsap.utils.toArray<HTMLElement>('[data-feature]')
        if (!deck || entries.length < 2) return
        const top = parseFloat(getComputedStyle(page).getPropertyValue('--deck-top')) * parseFloat(getComputedStyle(document.documentElement).fontSize)
        deck.dataset.deck = 'on'
        const room = window.innerHeight - top - 16 * entries.length
        if (entries.some((entry) => entry.offsetHeight > room)) {
          deck.dataset.deck = ''
          return
        }
        entries.slice(0, -1).forEach((entry, i) => {
          const covering = { trigger: entries[i + 1], start: 'top bottom', end: `top ${top + (i + 1) * 16}px`, scrub: true }
          gsap.to(entry, { scale: 0.93, ease: 'none', scrollTrigger: covering })
          gsap.to(entry.querySelector('[data-dim]'), { opacity: 0.55, ease: 'none', scrollTrigger: covering })
        })
        return () => {
          deck.dataset.deck = ''
        }
      })
      return () => mm.revert()
    },
    { scope: root, dependencies: [slug], revertOnUpdate: true },
  )

  if (!division) return <NotFound />

  const index = divisions.indexOf(division)
  const next = divisions[(index + 1) % divisions.length]

  return (
    <div ref={root} className={styles.page} data-accent={division.accent}>
      <PageHero
        eyebrow={`${String(index + 1).padStart(2, '0')} / ${division.eyebrow}`}
        title={division.heading}
        lead={division.summary}
        image={division.image}
        accent={division.accent}
      />

      <section className={`container ${styles.overview}`}>
        <h2 data-name className={styles.name} aria-label={division.name}>
          {division.name.split(' ').map((word, w) => (
            <span key={w} aria-hidden="true">
              {[...word].map((letter, i) => (
                <span key={i} data-letter>
                  {letter}
                </span>
              ))}
            </span>
          ))}
        </h2>
        {division.body ? <LitText className={styles.body} text={division.body} /> : null}
      </section>

      <section className="container">
        <ul data-cards className={styles.cards}>
          {division.cards.map((card, i) => (
            <li key={card.title} data-card className={styles.card}>
              <span className={styles.cardIndex}>{String(i + 1).padStart(2, '0')}</span>
              <h3>{card.title}</h3>
              <p>{card.body}</p>
            </li>
          ))}
        </ul>
      </section>

      {division.showcase ? (
        <section data-deck="" className={`container ${styles.showcase}`}>
          <p className="eyebrow">{division.showcaseTitle}</p>
          {division.showcase.map((item, i) => (
            <article key={item.name} data-feature className={styles.feature} style={{ '--order': i } as CSSProperties}>
              <i data-dim className={styles.dim} aria-hidden="true" />
              {item.image ? (
                <div className={styles.featureFrame}>
                  <img src={item.image} alt={item.name} loading="lazy" decoding="async" />
                </div>
              ) : null}
              <div data-reveal className={styles.featureCopy}>
                <p className={styles.tag}>{item.tag}</p>
                <h3>{item.name}</h3>
                <p>{item.body}</p>
                {item.points ? (
                  <ul>
                    {item.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </article>
          ))}
        </section>
      ) : null}

      {division.video ? (
        <section className={`container ${styles.video}`}>
          <div data-screen className={styles.videoFrame}>
            <video src={division.video} controls muted loop playsInline preload="metadata" />
          </div>
        </section>
      ) : null}

      {division.downloads ? (
        <section className={`container ${styles.downloads}`}>
          <p className="eyebrow">Brochures</p>
          <ul>
            {division.downloads.map((file) => (
              <li key={file.href} data-row>
                <i data-rule className={styles.rule} aria-hidden="true" />
                <a href={file.href} target="_blank" rel="noreferrer">
                  <strong>{file.label}</strong>
                  <span>{file.note}</span>
                  <em>PDF</em>
                  <Arrow className={styles.downloadArrow} />
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {division.closing ? (
        <section className={`container ${styles.closing}`}>
          <h2 data-reveal className="display">
            {division.closing.title}
          </h2>
          <p data-reveal>{division.closing.body}</p>
          <Link data-reveal to="/contact" className="btn btn--solid">
            Talk to our team <Arrow />
          </Link>
        </section>
      ) : null}

      <Link data-next to={`/business/${next.slug}`} className={styles.next} data-accent={next.accent}>
        <img src={next.image} alt="" loading="lazy" decoding="async" />
        <span data-ghost className={styles.ghost} aria-hidden="true">
          {`${next.name} `.repeat(4)}
        </span>
        <span className="container">
          <span className="eyebrow">Next division</span>
          <span className={`display ${styles.nextName}`}>
            {next.name} <Arrow className={styles.nextArrow} />
          </span>
        </span>
      </Link>
    </div>
  )
}
