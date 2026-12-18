import { useEffect, useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { onCurtainUp } from '@/lib/curtain'
import { Link, useParams } from 'react-router'
import { useScrollReveal } from '@/hooks/useScrollReveal'
import { divisions, findDivision } from '@/data/divisions'
import Arrow from '@/components/Arrow/Arrow'
import SplitText from '@/components/SplitText/SplitText'
import NotFound from '@/pages/NotFound/NotFound'
import { useSeo } from '@/lib/seo'
import styles from './Division.module.css'

// One template for every /business/:slug route, driven by src/data/divisions.ts.
// A light page, set like a printed profile: heading and summary, one wide
// photograph, the overview, the services as a ruled list, then the partners
// or properties as alternating picture rows.
//
// Motion is kept to four quiet moves, all from useScrollReveal: text rises
// and fades in, rules draw out from the left, photographs wipe open, and a
// photograph drifts a little inside its frame as the page scrolls.
export default function Division() {
  const { slug } = useParams()
  const root = useRef<HTMLDivElement>(null)
  const division = findDivision(slug)
  useScrollReveal(root, [slug])
  useSeo({
    title: division?.name ?? 'Page not found',
    description: division?.summary,
    path: `/business/${slug ?? ''}`,
    hidden: !division,
  })

  // The header bar is set in ink on paper while this page is up (see Header.module.css).
  useEffect(() => {
    document.documentElement.dataset.tone = 'light'
    return () => {
      delete document.documentElement.dataset.tone
    }
  }, [])

  useGSAP(
    () => {
      const mm = gsap.matchMedia(root)
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // The top of the page, held until the page curtain lifts: the heading
        // comes up word by word, the rest fades in, the photograph wipes open.
        const enter = gsap.timeline({ paused: true })
        enter
          .from('[data-word]', { yPercent: 110, duration: 1, ease: 'power4.out', stagger: 0.04 }, 0)
          .from('[data-fade]', { autoAlpha: 0, y: 16, duration: 0.8, ease: 'power2.out', stagger: 0.08 }, 0.3)
          .fromTo('[data-cover]', { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'power3.inOut' }, 0.2)
          .from('[data-cover] img', { scale: 1.15, duration: 1.8, ease: 'power3.out' }, 0.2)
        return onCurtainUp(() => enter.play())
      })
      return () => mm.revert()
    },
    { scope: root, dependencies: [slug], revertOnUpdate: true },
  )

  if (!division) return <NotFound />

  const index = divisions.indexOf(division)
  const next = divisions[(index + 1) % divisions.length]
  const number = (value: number) => String(value).padStart(2, '0')

  return (
    <div ref={root} className={styles.page} data-accent={division.accent}>
      <header className={`container ${styles.hero}`}>
        <p data-fade className={styles.crumb}>
          <Link to="/#divisions">Business</Link>
          <span>
            {number(index + 1)} / {number(divisions.length)}
          </span>
        </p>
        <div className={styles.heroCopy}>
          <div>
            <p data-fade className="eyebrow">
              {division.eyebrow}
            </p>
            <h1 className={styles.title}>
              <SplitText text={division.heading} />
            </h1>
          </div>
          <p data-fade className={styles.lead}>
            {division.summary}
          </p>
        </div>
        <div data-cover className={styles.cover}>
          <img data-parallax="0.05" src={division.image} alt="" decoding="async" />
        </div>
      </header>

      <section className={`container ${styles.split}`}>
        <div data-reveal className={styles.side}>
          <p className="eyebrow">Overview</p>
          <h2 className={styles.name}>{division.name}</h2>
        </div>
        {division.body ? (
          <p data-reveal className={styles.body}>
            {division.body}
          </p>
        ) : null}
      </section>

      <section className={`container ${styles.split}`}>
        <div data-reveal className={styles.side}>
          <p className="eyebrow">What we do</p>
        </div>
        <ol className={styles.services}>
          {division.cards.map((card, i) => (
            <li key={card.title}>
              <i data-draw className={styles.rule} aria-hidden="true" />
              <div data-reveal className={styles.service}>
                <span>{number(i + 1)}</span>
                <h3>{card.title}</h3>
                <p>{card.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {division.showcase ? (
        <section className={`container ${styles.showcase}`}>
          <header data-reveal className={styles.showcaseHead}>
            <h2>{division.showcaseTitle}</h2>
            <span>{number(division.showcase.length)}</span>
          </header>
          {division.showcase.map((item, i) => (
            <article key={item.name} className={styles.feature} data-plain={item.image ? undefined : ''}>
              {item.image ? (
                <div data-clip className={styles.featureFrame}>
                  <img data-parallax="0.05" src={item.image} alt={item.name} loading="lazy" decoding="async" />
                </div>
              ) : null}
              <div data-reveal className={styles.featureCopy}>
                <p className={styles.tag}>
                  <span>{number(i + 1)}</span>
                  {item.tag}
                </p>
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
          <div data-clip className={styles.videoFrame}>
            <video src={division.video} controls muted loop playsInline preload="metadata" />
          </div>
        </section>
      ) : null}

      {division.downloads ? (
        <section className={`container ${styles.split}`}>
          <div data-reveal className={styles.side}>
            <p className="eyebrow">Brochures</p>
          </div>
          <ul className={styles.downloads}>
            {division.downloads.map((file) => (
              <li key={file.href}>
                <i data-draw className={styles.rule} aria-hidden="true" />
                <a data-reveal href={file.href} target="_blank" rel="noreferrer">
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
          <i data-draw className={styles.rule} aria-hidden="true" />
          <div className={styles.closingCopy}>
            <h2 data-reveal>{division.closing.title}</h2>
            <div data-reveal>
              <p>{division.closing.body}</p>
              <Link to="/contact" className={`btn ${styles.cta}`}>
                Talk to our team <Arrow />
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      <Link to={`/business/${next.slug}`} className={styles.next}>
        <span className={styles.nextMedia}>
          <img data-parallax="0.08" src={next.image} alt="" loading="lazy" decoding="async" />
        </span>
        <span className={`container ${styles.nextCopy}`}>
          <span className={styles.nextLabel}>Next business</span>
          <span className={styles.nextName}>
            {next.name} <Arrow className={styles.nextArrow} />
          </span>
        </span>
      </Link>
    </div>
  )
}
