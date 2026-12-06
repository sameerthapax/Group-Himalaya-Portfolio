import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { divisions } from '@/data/divisions'
import { ventures } from '@/data/home'
import styles from './Lens.module.css'

// Scroll distance per photograph, as a fraction of the screen height.
const STEP = 0.95
// Corner radius of the window while it is closed around a detail, in px.
const RADIUS = 10
// On a screen this narrow the story is told more simply: the photographs
// slide past sideways, one after the other, with no closing in on details.
const SLIDES = '(max-width: 700px)'
// Scroll distance per photograph there.
const SLIDE_STEP = 0.7
// Places the closed window jumps to when it leaves a detail, as fractions of
// the frame. Each crossing takes the farthest of three from where it starts,
// so the jump is always a long one and never the same twice running.
const SPOTS: [number, number][] = [
  [0.12, 0.2],
  [0.88, 0.8],
  [0.14, 0.82],
  [0.86, 0.16],
  [0.5, 0.9],
  [0.08, 0.5],
  [0.92, 0.48],
  [0.5, 0.1],
]

type Box = [number, number, number, number]
// A photograph is never cropped: it is fitted whole inside the frame, as large
// as the frame allows. Returns where it sits (`whole`) and where its detail
// sits (`detail`), both as fractions of a frame of the given shape.
function fit(aspect: number, box: Box, frameAspect: number): { whole: Box; detail: Box } {
  const w = Math.min(1, aspect / frameAspect)
  const h = Math.min(1, frameAspect / aspect)
  const whole: Box = [(1 - w) / 2, (1 - h) / 2, w, h]
  return { whole, detail: [whole[0] + box[0] * w, whole[1] + box[1] * h, box[2] * w, box[3] * h] }
}

const items = divisions.map((division) => ({
  slug: division.slug,
  name: division.name,
  tag: ventures.tags[division.slug],
  image: division.image,
  ...ventures.details[division.slug],
}))

const ease = gsap.parseEase('power2.inOut')
const mix = (a: Box, b: Box, t: number): Box => [0, 1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * t) as Box
// Progress of one phase inside a step, eased.
const phase = (t: number, from: number, to: number) => ease(gsap.utils.clamp(0, 1, (t - from) / (to - from)))

// The eight businesses as one held frame that reads sideways. Every photograph
// is shown whole, never cropped. Between two
// photographs the frame closes in on one detail of the first (a van, a key, a
// set of plans), makes one long jump to a far part of the stage while it
// turns into a detail of the next, then opens out from there on the new
// photograph. The names run along the bottom
// in the same direction.
//
// On phones (SLIDES) the same held frame is a plain sideways slide show.
//
// The frame is a window: a full-size layer scaled down, with its contents
// scaled back up, so the whole effect is transforms and opacity only.
// Only used when motion is allowed; Home falls back to Ventures otherwise.
export default function Lens() {
  const root = useRef<HTMLElement>(null)
  const [active, setActive] = useState(0)

  useGSAP(
    () => {
      const stage = root.current
      if (!stage) return
      const frame = stage.querySelector<HTMLElement>('[data-frame]')
      const win = stage.querySelector<HTMLElement>('[data-window]')
      const inner = stage.querySelector<HTMLElement>('[data-inner]')
      const label = stage.querySelector<HTMLElement>('[data-label]')
      const track = stage.querySelector<HTMLElement>('[data-track]')
      const bar = stage.querySelector<HTMLElement>('[data-progress]')
      const photos = Array.from(stage.querySelectorAll<HTMLElement>('[data-photo]'))
      const names = Array.from(stage.querySelectorAll<HTMLElement>('[data-name]'))
      if (!frame || !win || !inner || !label || !track || !bar) return

      const last = items.length - 1
      let width = 1
      let height = 1
      let offsets: number[] = []
      // Where each photograph and its detail sit in the frame, for the frame's current shape.
      let fits = items.map((item) => fit(item.aspect, item.box, 1.6))
      let current = 0
      let shownLabel = -1
      let slides = false
      // How far apart the photographs sit in the slide show: one screen width.
      let pitch = 1

      const measure = () => {
        slides = window.matchMedia(SLIDES).matches
        pitch = stage.offsetWidth
        width = frame.offsetWidth
        height = frame.offsetHeight
        offsets = names.map((name) => name.offsetLeft)
        fits = items.map((item) => fit(item.aspect, item.box, width / height))
        photos.forEach((photo, i) => {
          const [x, y, w, h] = fits[i].whole
          Object.assign(photo.style, { left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` })
        })
      }

      // Place photograph `index` so that its detail fills the window `lens`
      // (both in frame fractions), without stretching it. The photograph's own
      // corner is its transform origin, hence the offsets from `whole`.
      // `settle` eases the photograph from there back to where it sits whole.
      const place = (index: number, lens: Box, opacity: number, settle = 0) => {
        const photo = photos[index]
        const [ox, oy] = fits[index].whole
        const [bx, by, bw, bh] = fits[index].detail
        const scale = Math.max(lens[2] / bw, lens[3] / bh)
        const x = (lens[0] + lens[2] / 2 - ox - scale * (bx + bw / 2 - ox)) * width
        const y = (lens[1] + lens[3] / 2 - oy - scale * (by + bh / 2 - oy)) * height
        const stay = 1 - settle
        photo.style.transform = `translate(${x * stay}px, ${y * stay}px) scale(${1 + (scale - 1) * stay})`
        photo.style.opacity = String(opacity)
        photo.style.visibility = opacity > 0 ? 'visible' : 'hidden'
      }

      // Where the closed window lands after its one jump away from the detail
      // `from`: a far part of the frame, at the size of the next detail `to`.
      const landing = (index: number, from: Box, to: Box): Box => {
        const a = [from[0] + from[2] / 2, from[1] + from[3] / 2]
        const away = (spot: [number, number]) => Math.hypot(spot[0] - a[0], spot[1] - a[1])
        const spot = [0, 1, 2].map((k) => SPOTS[(index * 3 + k) % SPOTS.length]).reduce((far, next) => (away(next) > away(far) ? next : far))
        return [gsap.utils.clamp(0, 1 - to[2], spot[0] - to[2] / 2), gsap.utils.clamp(0, 1 - to[3], spot[1] - to[3] / 2), to[2], to[3]]
      }

      const mark = (progress: number, position: number) => {
        bar.style.transform = `scaleX(${progress})`
        const nearest = Math.round(position)
        if (nearest !== current) {
          current = nearest
          setActive(nearest)
        }
      }

      // Phones: every photograph whole, in a row, sliding past with the scroll.
      // Each rests a moment in the middle before the next one comes in.
      const slide = (progress: number, index: number, t: number) => {
        const at = index + phase(t, 0.12, 0.88)
        win.style.transform = inner.style.transform = 'none'
        win.style.borderRadius = '0'
        label.style.opacity = '0'
        photos.forEach((photo, i) => {
          const away = i - at
          photo.style.transform = `translateX(${away * pitch}px)`
          photo.style.opacity = '1'
          photo.style.visibility = Math.abs(away) < 1 ? 'visible' : 'hidden'
        })
        track.style.transform = `translateX(${-(offsets[index] + (offsets[index + 1] - offsets[index]) * (at - index))}px)`
        mark(progress, at)
      }

      const render = (progress: number) => {
        const position = progress * last
        const index = Math.min(last - 1, Math.floor(position))
        const t = position - index
        if (slides) return slide(progress, index, t)
        const from = fits[index].detail
        const to = fits[index + 1].detail
        // One jump: from the detail to a far part of the frame, where the next
        // detail is already showing; the next photograph opens out from there.
        const land = landing(index, from, to)

        // Close in on the detail, carry it across, open out on the next photograph.
        const closing = phase(t, 0.1, 0.32)
        const carrying = phase(t, 0.32, 0.7)
        const opening = phase(t, 0.7, 0.92)
        let lens: Box
        if (carrying <= 0) lens = mix(fits[index].whole, from, closing)
        else if (opening <= 0) lens = mix(from, land, carrying)
        else lens = mix(land, fits[index + 1].whole, opening)

        const sx = lens[2]
        const sy = lens[3]
        const tx = lens[0] * width
        const ty = lens[1] * height
        const closed = Math.min(closing, 1 - opening)
        win.style.transform = `translate(${tx}px, ${ty}px) scale(${sx}, ${sy})`
        win.style.borderRadius = `${(RADIUS * closed) / sx}px / ${(RADIUS * closed) / sy}px`
        inner.style.transform = `scale(${1 / sx}, ${1 / sy}) translate(${-tx}px, ${-ty}px)`

        photos.forEach((photo, i) => {
          if (i === index || i === index + 1) return
          photo.style.visibility = 'hidden'
        })
        if (carrying <= 0) {
          place(index, from, 1)
          place(index + 1, from, 0)
        } else if (opening <= 0) {
          place(index, lens, 1)
          place(index + 1, lens, carrying)
        } else {
          place(index, land, 0)
          place(index + 1, land, 1, opening)
        }

        // The detail's name follows the window while it is closed.
        const labelled = carrying < 0.5 ? index : index + 1
        if (labelled !== shownLabel) {
          shownLabel = labelled
          label.textContent = items[labelled].label
        }
        label.style.transform = `translate(${tx}px, ${ty + sy * height + 12}px)`
        label.style.opacity = String(closed)

        // Names run along the bottom with the carry.
        const along = phase(t, 0.3, 0.72)
        track.style.transform = `translateX(${-(offsets[index] + (offsets[index + 1] - offsets[index]) * along)}px)`
        mark(progress, position)
      }

      measure()
      render(0)
      // The section is held while the page's own scroll plays it, on every screen size.
      ScrollTrigger.create({
        trigger: stage,
        start: 'top top',
        end: () => `+=${last * window.innerHeight * (window.matchMedia(SLIDES).matches ? SLIDE_STEP : STEP)}`,
        pin: true,
        invalidateOnRefresh: true,
        onRefresh: (self) => {
          measure()
          render(self.progress)
        },
        onUpdate: (self) => render(self.progress),
      })
    },
    { scope: root },
  )

  const item = items[active]

  return (
    <section ref={root} id="divisions" className={styles.lens}>
      <header className={styles.head}>
        <p className={styles.kicker}>{ventures.title}</p>
        <p className={styles.count}>
          {String(active + 1).padStart(2, '0')} <span>/ {String(items.length).padStart(2, '0')}</span>
        </p>
      </header>

      <div className={styles.stage}>
        {/* The whole photograph is the link to the business it shows */}
        <Link data-frame to={`/business/${item.slug}`} className={styles.frame} aria-label={`View ${item.name}`}>
          <div data-window className={styles.window}>
            <div data-inner className={styles.inner}>
              {items.map((entry) => (
                <img key={entry.slug} data-photo src={entry.image} alt="" decoding="async" />
              ))}
            </div>
          </div>
          <span data-label className={styles.label} />
        </Link>
      </div>

      <div className={styles.foot}>
        <div className={styles.names}>
          <h2 data-track className={styles.track}>
            {items.map((entry, i) => (
              <Link key={entry.slug} data-name to={`/business/${entry.slug}`} className={i === active ? styles.current : undefined}>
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
