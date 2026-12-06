import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { isIntroPlaying, onCurtainUp } from '@/lib/curtain'
import { lockScroll, unlockScroll } from '@/lib/lenis'
import { mainNav, site } from '@/data/site'
import { divisions } from '@/data/divisions'
import Logo from '@/components/Logo/Logo'
import Arrow from '@/components/Arrow/Arrow'
import styles from './Header.module.css'

export default function Header() {
  const root = useRef<HTMLElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const { pathname } = useLocation()
  const [businessOpen, setBusinessOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const businessActive = pathname.startsWith('/business')

  const closeAll = () => {
    setBusinessOpen(false)
    setMenuOpen(false)
  }

  // Solid background once the page has scrolled; slide away on the way down, return on the way up.
  useGSAP(() => {
    const el = root.current
    if (!el) return
    ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        const y = self.scroll()
        el.classList.toggle(styles.scrolled, y > 40)
        el.classList.toggle(styles.hidden, y > 500 && self.direction === 1 && !el.dataset.open)
      },
    })
    // On a first load the header drops in as the intro hands over to the page.
    // clearProps returns the transform to the stylesheet, which hides it on scroll.
    if (!isIntroPlaying() || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // It waits out of sight, because the intro uncovers the page before handing over.
    gsap.set(el, { yPercent: -100 })
    return onCurtainUp(() => {
      gsap.to(el, { yPercent: 0, duration: 1.1, ease: 'power3.out', clearProps: 'transform' })
    })
  })

  // Mobile menu: lock scroll, stagger the links in.
  useGSAP(
    () => {
      if (!menuOpen) return
      gsap.from('[data-menu-item]', { yPercent: 120, duration: 0.8, ease: 'power4.out', stagger: 0.05, delay: 0.15 })
      gsap.from('[data-menu-fade]', { autoAlpha: 0, y: 16, duration: 0.6, delay: 0.5, stagger: 0.06 })
    },
    { scope: panel, dependencies: [menuOpen] },
  )

  useEffect(() => {
    if (!menuOpen) return
    lockScroll('menu')
    return () => unlockScroll('menu')
  }, [menuOpen])

  useEffect(() => {
    if (!menuOpen && !businessOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeAll()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen, businessOpen])

  return (
    <header
      ref={root}
      className={styles.header}
      data-open={menuOpen || businessOpen ? 'true' : undefined}
      onMouseLeave={() => setBusinessOpen(false)}
    >
      <div className={styles.bar}>
        <Link to="/" className={styles.brand} aria-label={`${site.name}, home`} onClick={closeAll}>
          <Logo />
        </Link>

        <nav className={styles.nav} aria-label="Main">
          <NavLink to="/" end className={styles.link} onClick={closeAll} onMouseEnter={() => setBusinessOpen(false)}>
            Home
          </NavLink>
          <button
            type="button"
            className={`${styles.link} ${businessActive ? 'active' : ''}`}
            aria-expanded={businessOpen}
            aria-controls="business-menu"
            onClick={() => setBusinessOpen((open) => !open)}
            onMouseEnter={() => setBusinessOpen(true)}
          >
            Business
            <svg className={styles.caret} viewBox="0 0 10 6" aria-hidden="true">
              <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>
          {mainNav.map((link) => {
            // Links to a section of a page (with a hash) never show as the active page.
            const Item = link.to.includes('#') ? Link : NavLink
            return (
              <Item
                key={link.to}
                to={link.to}
                className={styles.link}
                onClick={closeAll}
                onMouseEnter={() => setBusinessOpen(false)}
              >
                {link.label}
              </Item>
            )
          })}
        </nav>

        <div className={styles.actions}>
          <Link to="/contact" className={`btn ${styles.cta}`} onClick={closeAll}>
            Contact us <Arrow />
          </Link>
          <button
            type="button"
            className={styles.burger}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span />
            <span />
          </button>
        </div>
      </div>

      {/* Desktop: business mega menu */}
      <div id="business-menu" className={styles.mega} data-open={businessOpen} inert={!businessOpen}>
        <div className={styles.megaInner}>
          <div className={styles.megaIntro}>
            <p className="eyebrow">Business divisions</p>
            <p className={styles.megaLead}>
              Eight sectors, <em className="serif">one</em> group.
            </p>
            <p className={styles.megaNote}>Anchored by automotive leadership since {site.founded}.</p>
          </div>
          <ul className={styles.megaGrid}>
            {divisions.map((d, i) => (
              <li key={d.slug}>
                <Link to={`/business/${d.slug}`} className={styles.megaItem} data-accent={d.accent} onClick={closeAll}>
                  <span className={styles.megaIndex}>{String(i + 1).padStart(2, '0')}</span>
                  <span className={styles.megaThumb}>
                    <img src={d.image} alt="" loading="lazy" decoding="async" />
                  </span>
                  <span className={styles.megaText}>
                    <span className={styles.megaName}>{d.name}</span>
                    <span className={styles.megaTag}>{d.eyebrow}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Mobile: full-screen menu */}
      <div id="mobile-menu" ref={panel} className={styles.menu} data-open={menuOpen} inert={!menuOpen}>
        <nav className={styles.menuNav} aria-label="Mobile">
          {[{ label: 'Home', to: '/' }, ...mainNav, { label: 'Contact', to: '/contact' }].map((link) => (
            <span key={link.to} className={styles.menuMask}>
              <Link data-menu-item to={link.to} className={styles.menuLink} onClick={closeAll}>
                {link.label}
              </Link>
            </span>
          ))}
        </nav>
        <div className={styles.menuDivisions}>
          <p data-menu-fade className="eyebrow">
            Business
          </p>
          <ul>
            {divisions.map((d) => (
              <li key={d.slug} data-menu-fade>
                <Link to={`/business/${d.slug}`} data-accent={d.accent} onClick={closeAll}>
                  {d.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <p data-menu-fade className={styles.menuFoot}>
          <a href={site.phoneHref}>{site.phone}</a>
          <a href={`mailto:${site.email}`}>{site.email}</a>
        </p>
      </div>
    </header>
  )
}
