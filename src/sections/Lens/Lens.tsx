import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { divisions } from '@/data/divisions'
import { ventures } from '@/data/home'
import styles from './Lens.module.css'

// Scroll distance per photograph, as a fraction of the screen height.
const STEP = 0.85
// How far a photograph drifts inside its panel while it arrives and while it is
// covered, as a percentage of its own height (it is cut 20% taller than the screen).
const DRIFT = 8.33
// The page's paper and ink, and the dark the page turns to around this section.
const PAPER = '#f6f5f2'
const INK = '#0f1524'
const DARK = '#000000'
const items = divisions.map((division) => ({
  slug: division.slug,
  name: division.name,
  tag: ventures.tags[division.slug],
  image: division.image,
}))

// The eight businesses as one held screen, on black. Each photograph covers
// the whole screen and the scroll moves them directly, with no snapping: the
// photograph on screen drifts slowly upward while the next one slides up over
// it from the bottom, led by a short black tab that carries its number and
// name, so the edge between the two is stepped. Each photograph also moves
// slower than the panel it sits in, which gives the pair some depth. The names
// turn over with the scroll.
//
// On an upright screen (a phone) a wide photograph cannot cover the screen
// without losing most of itself, so the layout changes instead (CSS only):
// the panel is black and the photograph sits across the full width in one
// 4:3 frame, the same for every business, just above its name, with its
// number set large in the room above.
//
// The page around the section is light, so it is turned to black as the section
// arrives and back to paper as it leaves: this component drives --scene-bg and
// --scene-fg on <html>, which the sections before and after it are painted with.
//
// Transforms only. Used when motion is allowed; Home falls back to Ventures otherwise.
export default function Lens() {
  const root = useRef<HTMLElement>(null)
  const [active, setActive] = useState(0)

  useGSAP(
    () => {
      const stage = root.current
      if (!stage) return
      const track = stage.querySelector<HTMLElement>('[data-track]')
      const bar = stage.querySelector<HTMLElement>('[data-progress]')
      const panels = Array.from(stage.querySelectorAll<HTMLElement>('[data-panel]'))
      const photos = Array.from(stage.querySelectorAll<HTMLElement>('[data-photo]'))
      const names = Array.from(stage.querySelectorAll<HTMLElement>('[data-name]'))
      if (!track || !bar) return

      const last = items.length - 1
      // Distance from one name to the next.
      let line = 1
      // Which business is in front, fractional while one slides over another.
      let at = 0
      let shown = 0
      // An upright screen (a phone): each photograph sits whole in a frame, see the CSS.
      let upright = false

      const render = () => {
        panels.forEach((panel, i) => {
          // 1 while the panel waits below the screen, 0 once it covers it.
          const below = gsap.utils.clamp(0, 1, i - at)
          // 0 until the next panel starts over this one, 1 once this one is covered.
          const covered = gsap.utils.clamp(0, 1, at - i)
          const seen = below < 1 && (covered < 1 || i === last)
          panel.style.visibility = seen ? 'visible' : 'hidden'
          if (!seen) return
          panel.style.transform = `translateY(${below * 100}%)`
          // In its frame the photograph settles from a little large as it arrives;
          // covering the screen it grows a little as it is covered.
          const scale = upright ? 1 + below * 0.14 : 1 + covered * 0.05
          photos[i].style.transform = `translateY(${(below - covered) * DRIFT}%) scale(${scale})`
        })
        track.style.transform = `translateY(${-at * line}px)`
        bar.style.transform = `scaleX(${at / last})`
        const nearest = Math.round(at)
        if (nearest !== shown) {
          shown = nearest
          setActive(nearest)
        }
      }

      const measure = () => {
        line = names.length > 1 ? names[1].offsetTop - names[0].offsetTop : 1
        upright = stage.offsetWidth < stage.offsetHeight
        render()
      }

      // The names are measured in the web font; measure again once it is in.
      let live = true
      void document.fonts.ready.then(() => live && ScrollTrigger.refresh())

      measure()
      const trigger = ScrollTrigger.create({
        trigger: stage,
        start: 'top top',
        end: () => `+=${last * window.innerHeight * STEP}`,
        pin: true,
        invalidateOnRefresh: true,
        onRefresh: measure,
        onUpdate: (self) => {
          at = self.progress * last
          render()
        },
      })

      // The page turns to black as the section arrives and back to paper as it
      // leaves. Both are read off the scroll; the darker of the two wins.
      const page = document.documentElement
      const shade = { arriving: 0, leaving: 0 }
      const background = gsap.utils.interpolate(PAPER, DARK)
      const text = gsap.utils.interpolate(INK, PAPER)
      const paint = () => {
        const dark = shade.arriving * (1 - shade.leaving)
        page.style.setProperty('--scene-bg', background(dark))
        page.style.setProperty('--scene-fg', text(dark))
      }
      ScrollTrigger.create({
        trigger: stage,
        start: 'top 80%',
        end: 'top 12%',
        onUpdate: (self) => {
          shade.arriving = self.progress
          paint()
        },
        onRefresh: (self) => {
          shade.arriving = self.progress
          paint()
        },
      })
      ScrollTrigger.create({
        start: () => trigger.end + window.innerHeight * 0.2,
        end: () => trigger.end + window.innerHeight * 0.8,
        onUpdate: (self) => {
          shade.leaving = self.progress
          paint()
        },
        onRefresh: (self) => {
          shade.leaving = self.progress
          paint()
        },
      })
      return () => {
        live = false
        page.style.removeProperty('--scene-bg')
        page.style.removeProperty('--scene-fg')
      }
    },
    { scope: root },
  )

  const item = items[active]

  return (
    <section ref={root} id="divisions" className={styles.lens}>
      <div className={styles.stage}>
        {/* The whole photograph is the link to the business it shows */}
        <Link to={`/business/${item.slug}`} className={styles.frame} aria-label={`View ${item.name}`}>
          {items.map((entry, i) => (
            <div key={entry.slug} data-panel className={styles.panel}>
              {/* The tab that leads the photograph up the screen */}
              <p className={styles.tab} aria-hidden="true">
                <b>{String(i + 1).padStart(2, '0')}</b>
                {entry.name}
              </p>
              <b className={styles.numeral} aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </b>
              <div className={styles.photo}>
                <img data-photo src={entry.image} alt="" decoding="async" />
              </div>
            </div>
          ))}
        </Link>
      </div>
      <div className={styles.scrim} aria-hidden="true" />
      <header className={styles.head}>
        <p className={styles.kicker}>{ventures.title}</p>
        <p className={styles.count}>
          {String(active + 1).padStart(2, '0')} <span>/ {String(items.length).padStart(2, '0')}</span>
        </p>
      </header>

      <div className={styles.foot}>
        <div className={styles.names}>
          <h2 data-track className={styles.track}>
            {items.map((entry, i) => (
              <Link key={entry.slug} data-name to={`/business/${entry.slug}`} tabIndex={i === active ? undefined : -1}>
                {entry.name}
              </Link>
            ))}
          </h2>
        </div>
        <div className={styles.rule}>
          <span className={styles.tag}>{item.tag}</span>
          <Link to={`/business/${item.slug}`} className={styles.more}>
            <i aria-hidden="true" />
            View {item.name}
          </Link>
          <span className={styles.bar}>
            <i data-progress />
          </span>
        </div>
      </div>
    </section>
  )
}
