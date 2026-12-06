import { useRef } from 'react'
import { Link, useParams } from 'react-router'
import { useScrollReveal } from '@/hooks/useScrollReveal'
import { divisions, findDivision } from '@/data/divisions'
import PageHero from '@/components/PageHero/PageHero'
import Arrow from '@/components/Arrow/Arrow'
import NotFound from '@/pages/NotFound/NotFound'
import styles from './Division.module.css'

// One template for every /business/:slug route, driven by src/data/divisions.ts.
export default function Division() {
  const { slug } = useParams()
  const root = useRef<HTMLDivElement>(null)
  const division = findDivision(slug)
  useScrollReveal(root, [slug])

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
        <h2 className={styles.name}>{division.name}</h2>
        {division.body ? (
          <p data-reveal className={styles.body}>
            {division.body}
          </p>
        ) : null}
      </section>

      <section className="container">
        <ul data-reveal-stagger className={styles.cards}>
          {division.cards.map((card, i) => (
            <li key={card.title} className={styles.card}>
              <span className={styles.cardIndex}>{String(i + 1).padStart(2, '0')}</span>
              <h3>{card.title}</h3>
              <p>{card.body}</p>
            </li>
          ))}
        </ul>
      </section>

      {division.showcase ? (
        <section className={`container ${styles.showcase}`}>
          <p className="eyebrow">{division.showcaseTitle}</p>
          {division.showcase.map((item) => (
            <article key={item.name} className={styles.feature}>
              {item.image ? (
                <div data-clip className={styles.featureFrame}>
                  <img data-parallax="0.07" src={item.image} alt={item.name} loading="lazy" decoding="async" />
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
          <div data-clip className={styles.videoFrame}>
            <video src={division.video} controls muted loop playsInline preload="metadata" />
          </div>
        </section>
      ) : null}

      {division.downloads ? (
        <section className={`container ${styles.downloads}`}>
          <p className="eyebrow">Brochures</p>
          <ul data-reveal-stagger>
            {division.downloads.map((file) => (
              <li key={file.href}>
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

      <Link to={`/business/${next.slug}`} className={styles.next} data-accent={next.accent}>
        <img src={next.image} alt="" loading="lazy" decoding="async" />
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
