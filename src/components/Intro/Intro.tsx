import { useEffect, useRef, useState } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { endIntro, raiseCurtain } from '@/lib/curtain'
import { lockScroll, unlockScroll } from '@/lib/lenis'
import { preloadSite } from '@/lib/preload'
import { divisions } from '@/data/divisions'
import { STAGE_VIEWBOX, introLetters, introTagline } from './letters'
import styles from './Intro.module.css'

// The photo run: every division, then a few of the group's own names.
const SHOTS = [
  ...divisions.map((division) => ({ label: division.name, image: division.image })),
  { label: 'Force Motors', image: '/images/divisions/brand-force.webp' },
  { label: 'Hotel Crowne Imperial', image: '/images/divisions/crowne-imperial.webp' },
  { label: 'SAIC Maxus', image: '/images/divisions/brand-maxus.webp' },
  { label: 'Anaki Bar & Lounge', image: '/images/divisions/anaki.webp' },
]

// Seconds each photo holds before the next cut.
const CUT = 0.27
// Longest the photo run waits for its own images before starting anyway.
const SHOTS_WAIT_MS = 4000

function decode(src: string): Promise<void> {
  const img = new Image()
  img.src = src
  return img.decode().catch(() => undefined)
}

// Radius of the photo frame in px, matched by the backdrop while it is frame-sized.
const FRAME_RADIUS = 14
// Where the logo mark sits on the stage once the letters have morphed (see letters.ts).
const MARK = { x: 319.2, y: 150, width: 361.6 }

// Opening sequence, played once per page load. It is also the preloader:
//   1. a rapid run of photos from the group's ventures while HIMALAYA
//      ORGANIZATION is set letter by letter. The last frame is not a photo
//      but the page's own backdrop, plain.
//   2. once fonts, pages, and images are ready, that frame opens out to fill
//      the screen while the letters of HIMALAYA morph into the logo's four
//      peaks and fly to where the page's backdrop draws them,
//   3. the overlay dissolves onto the real page, already in the same state,
//      and the page's copy comes in.
// Click or press any key to skip the photo run (never the loading).
export default function Intro() {
  const root = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLSpanElement>(null)
  const [gone, setGone] = useState(false)

  useEffect(() => {
    lockScroll('intro')
    return () => unlockScroll('intro')
  }, [])

  useGSAP(
    () => {
      let ready = false
      let waiting = false
      let resume = (): void => {}
      void preloadSite((fraction) => {
        if (bar.current) bar.current.style.transform = `scaleX(${fraction})`
      }).then(() => {
        ready = true
        if (waiting) resume()
      })

      const finish = () => {
        endIntro()
        unlockScroll('intro')
        setGone(true)
      }

      const brand = getComputedStyle(document.documentElement)
      const colorOf = (i: number) => brand.getPropertyValue(`--brand-${introLetters[i].color}`).trim()
      const letters = gsap.utils.toArray<SVGPathElement>('[data-letter]')

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        // No motion: show the finished logo, then fade once loaded.
        gsap.set('[data-frame], [data-tagline]', { autoAlpha: 0 })
        letters.forEach((letter, i) => gsap.set(letter, { morphSVG: introLetters[i].to, color: colorOf(i), strokeWidth: 0.8 }))
        resume = () => gsap.to(root.current, { autoAlpha: 0, duration: 0.4, onStart: raiseCurtain, onComplete: finish })
        waiting = true
        if (ready) resume()
        return
      }

      const photos = gsap.utils.toArray<HTMLImageElement>('[data-shot]')
      const label = root.current?.querySelector<HTMLElement>('[data-label]')
      const backdrop = root.current?.querySelector<HTMLElement>('[data-backdrop]')
      const frame = root.current?.querySelector<HTMLElement>('[data-frame]')
      gsap.set('[data-frame], [data-backdrop]', { autoAlpha: 0 })
      gsap.set(letters, { autoAlpha: 0, y: 70 })
      gsap.set('[data-tagline] path', { autoAlpha: 0 })

      // The photo run plays at double speed; the handover to the page returns to normal speed.
      const tl = gsap.timeline({ paused: true }).timeScale(2)
      resume = () => tl.play()

      // 1. Photo run. Hard cuts, each with a push-in and a flash, like a shutter.
      tl.to('[data-frame]', { autoAlpha: 1, duration: 0.3 }, 0).from('[data-frame]', { scale: 0.9, duration: 0.7, ease: 'power3.out' }, 0)
      photos.forEach((photo, i) => {
        const at = 0.15 + i * CUT
        tl.set(photo, { autoAlpha: 1 }, at)
          .call(
            () => {
              if (label) label.textContent = `${String(i + 1).padStart(2, '0')} / ${SHOTS[i].label}`
            },
            undefined,
            at,
          )
          .fromTo(photo, { scale: 1.2 }, { scale: 1.04, duration: CUT * 2, ease: 'power2.out' }, at)
          .fromTo('[data-flash]', { opacity: 0.45 }, { opacity: 0, duration: 0.2, ease: 'power1.out' }, at)
        if (i > 0) tl.set(photos[i - 1], { autoAlpha: 0 }, at + 0.01)
      })
      const runEnd = 0.15 + photos.length * CUT

      // The name is set while the photos run: HIMALAYA first, then ORGANIZATION.
      tl.to(letters, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power4.out', stagger: (runEnd * 0.62) / letters.length }, 0.25)
        .to('[data-tagline] path', { autoAlpha: 1, duration: 0.2, stagger: (runEnd * 0.3) / introTagline.length }, runEnd * 0.66)
        .to('[data-count]', { textContent: new Date().getFullYear(), duration: runEnd, snap: { textContent: 1 }, ease: 'power1.inOut' }, 0.15)

      // The last cut: the home backdrop, sized and placed exactly over the photo frame.
      // It is a full-screen layer scaled down, so opening it out is a transform only.
      const fit = { progress: 0, left: 0, top: 0, width: 1, height: 1 }
      const placeBackdrop = () => {
        if (!backdrop) return
        const vw = window.innerWidth
        const vh = window.innerHeight
        const p = fit.progress
        const width = fit.width + (vw - fit.width) * p
        const height = fit.height + (vh - fit.height) * p
        const sx = width / vw
        const sy = height / vh
        const radius = FRAME_RADIUS * (1 - p)
        backdrop.style.transform = `translate(${fit.left * (1 - p)}px, ${fit.top * (1 - p)}px) scale(${sx}, ${sy})`
        // Divided by the scale so the corners stay round while the layer is squeezed.
        backdrop.style.borderRadius = `${radius / sx}px / ${radius / sy}px`
      }
      tl.call(
        () => {
          const rect = frame?.getBoundingClientRect()
          if (rect) Object.assign(fit, { left: rect.left, top: rect.top, width: rect.width, height: rect.height })
          placeBackdrop()
        },
        undefined,
        runEnd,
      )
        .set('[data-backdrop]', { autoAlpha: 1 }, runEnd)
        // The frame stays as an empty outline so the backdrop still reads as a picture.
        .set(photos[photos.length - 1], { autoAlpha: 0 }, runEnd + 0.01)
        .set('[data-frame]', { backgroundColor: 'transparent' }, runEnd + 0.01)
        .fromTo('[data-flash]', { opacity: 0.45 }, { opacity: 0, duration: 0.2, ease: 'power1.out' }, runEnd)
        .call(
          () => {
            if (label) label.textContent = 'Himalaya Organization'
          },
          undefined,
          runEnd,
        )

      // 2. Hold on the finished name until everything has loaded. From here on the
      // sequence plays at normal speed: it is the handover to the page.
      tl.addLabel('exit', runEnd + 0.5).call(
        () => {
          tl.timeScale(1)
          if (ready) return
          waiting = true
          tl.pause()
        },
        undefined,
        'exit',
      )

      // The backdrop opens out to the full screen...
      tl.to(fit, { progress: 1, duration: 1.5, ease: 'power3.inOut', onUpdate: placeBackdrop }, 'exit+=0.01')
        .to('[data-frame]', { autoAlpha: 0, duration: 0.25 }, 'exit+=0.01')
        .to('[data-tagline]', { autoAlpha: 0, y: 14, duration: 0.4, ease: 'power2.in' }, 'exit+=0.01')
        .to('[data-meta]', { autoAlpha: 0, duration: 0.4 }, 'exit+=0.01')
      // ...while each letter becomes one arm of the mark...
      letters.forEach((letter, i) => {
        tl.to(
          letter,
          // The hairline stroke closes the antialiasing seam where a peak's two arms meet.
          { morphSVG: introLetters[i].to, color: colorOf(i), strokeWidth: 0.8, duration: 1.15, ease: 'power3.inOut' },
          `exit+=${0.05 + i * 0.05}`,
        )
      })
      // ...and the mark travels to where the page's backdrop draws its peaks
      // (the header logo if a page has no such backdrop).
      const landing = () => {
        const target = (document.querySelector('[data-peaks-stage]') ?? document.querySelector('[data-logo-mark]'))?.getBoundingClientRect()
        const stage = root.current?.querySelector('[data-type]')?.getBoundingClientRect()
        if (!target || !stage) return { x: 0, y: 0, scale: 1 }
        const unit = stage.width / 1000
        return {
          x: (target.left - stage.left) / unit - MARK.x,
          y: (target.top - stage.top) / unit - MARK.y,
          scale: target.width / unit / MARK.width,
        }
      }
      tl.to(
        '[data-mark]',
        {
          x: () => landing().x,
          y: () => landing().y,
          scale: () => landing().scale,
          svgOrigin: `${MARK.x} ${MARK.y}`,
          duration: 1.45,
          ease: 'power3.inOut',
        },
        'exit+=0.2',
      )

      // 3. Dissolve onto the page, which sits underneath in the same state.
      tl.call(raiseCurtain, undefined, 'exit+=1.25')
        .to('[data-panel]', { autoAlpha: 0, duration: 0.7, ease: 'power1.inOut' }, 'exit+=1.6')
        .call(finish)

      // Start once the photos themselves can paint, so no cut lands on an empty frame.
      let cancelled = false
      const shotsReady = Promise.all(SHOTS.map((shot) => decode(shot.image)))
      const shotsTimeout = new Promise((resolve) => setTimeout(resolve, SHOTS_WAIT_MS))
      void Promise.race([shotsReady, shotsTimeout]).then(() => {
        if (!cancelled) tl.play()
      })

      const skip = () => {
        const exitAt = tl.labels.exit
        if (tl.time() >= exitAt) return
        tl.seek(exitAt, false)
        if (ready) tl.play()
      }
      window.addEventListener('pointerdown', skip)
      window.addEventListener('keydown', skip)
      return () => {
        cancelled = true
        window.removeEventListener('pointerdown', skip)
        window.removeEventListener('keydown', skip)
      }
    },
    { scope: root },
  )

  if (gone) return null

  return (
    <div ref={root} className={styles.intro} role="status" aria-label="Loading Himalaya Organization">
      <div data-panel className={styles.panel}>
        <div data-backdrop className={styles.backdrop} aria-hidden="true" />

        <div className={styles.stage} aria-hidden="true">
          <div data-frame className={styles.frame}>
            {SHOTS.map((shot) => (
              <img key={shot.image} data-shot src={shot.image} alt="" decoding="async" />
            ))}
            <span data-flash className={styles.flash} />
            <span data-label className={styles.label} />
          </div>

          <svg data-type className={styles.type} viewBox={STAGE_VIEWBOX}>
            <g data-tagline className={styles.tagline}>
              {introTagline.map((d, i) => (
                <path key={i} d={d} />
              ))}
            </g>
            <g data-mark>
              {introLetters.map((letter, i) => (
                <path key={i} data-letter className={styles.letter} d={letter.d} />
              ))}
            </g>
          </svg>
        </div>

        <div data-meta className={styles.meta}>
          <span>Pokhara, Nepal</span>
          <span>
            <span data-count>1991</span>
          </span>
          <span>Driving Nepal Forward</span>
          <span ref={bar} className={styles.progress} />
        </div>
      </div>
    </div>
  )
}
