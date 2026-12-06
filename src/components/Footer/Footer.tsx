import { useRef } from 'react'
import { Link } from 'react-router'
import { gsap, useGSAP } from '@/lib/gsap'
import { businessNav, mainNav, site } from '@/data/site'
import Logo from '@/components/Logo/Logo'
import Arrow from '@/components/Arrow/Arrow'
import styles from './Footer.module.css'

export default function Footer() {
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia(root)
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('[data-giant] span', {
          yPercent: 100,
          duration: 1.2,
          ease: 'power4.out',
          stagger: 0.04,
          scrollTrigger: { trigger: '[data-giant]', start: 'top 95%' },
        })
      })
      return () => mm.revert()
    },
    { scope: root },
  )

  return (
    <footer ref={root} className={styles.footer}>
      <div className={`container ${styles.cta}`}>
        <p className="eyebrow">Join the mission</p>
        <h2 className={`display ${styles.ctaTitle}`}>
          Strategic partnerships today shape <em>tomorrow's</em> Nepal.
        </h2>
        <Link to="/contact" className="btn btn--solid">
          Start a conversation <Arrow />
        </Link>
      </div>

      <div className={`container ${styles.grid}`}>
        <div className={styles.about}>
          <Logo />
          <p>{site.description}</p>
        </div>
        <nav aria-label="Company">
          <h3>Company</h3>
          <ul>
            <li>
              <Link to="/">Home</Link>
            </li>
            {mainNav.map((link) => (
              <li key={link.to}>
                <Link to={link.to}>{link.label}</Link>
              </li>
            ))}
            <li>
              <Link to="/about#chairman">Chairman's Message</Link>
            </li>
            <li>
              <Link to="/contact">Contact</Link>
            </li>
          </ul>
        </nav>
        <nav aria-label="Business sectors">
          <h3>Business sectors</h3>
          <ul>
            {businessNav.map((link) => (
              <li key={link.to}>
                <Link to={link.to}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <h3>Contact</h3>
          <ul>
            <li>{site.address}</li>
            <li>
              <a href={site.phoneHref}>{site.phone}</a>
            </li>
            <li>
              <a href={`mailto:${site.email}`}>{site.email}</a>
            </li>
            <li>{site.hours}</li>
          </ul>
        </div>
      </div>

      <p data-giant className={styles.giant} aria-hidden="true">
        {'HIMALAYA'.split('').map((letter, i) => (
          <span key={i}>{letter}</span>
        ))}
      </p>

      <div className={`container ${styles.base}`}>
        <p>
          © {new Date().getFullYear()} {site.name}. Since {site.founded}.
        </p>
        <ul>
          {site.social.map((s) => (
            <li key={s.label}>
              <a href={s.href} target="_blank" rel="noreferrer">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  )
}
