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
// set of plans), carries it across while it turns into a detail of the next,
// then opens out again on the new photograph. The names run along the bottom
// in the same direction.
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

      const measure = () => {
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
      const place = (index: number, lens: Box, opacity: number) => {
        const photo = photos[index]
        const [ox, oy] = fits[index].whole
        const [bx, by, bw, bh] = fits[index].detail
        const scale = Math.max(lens[2] / bw, lens[3] / bh)
        const x = (lens[0] + lens[2] / 2 - ox - scale * (bx + bw / 2 - ox)) * width
        const y = (lens[1] + lens[3] / 2 - oy - scale * (by + bh / 2 - oy)) * height
        photo.style.transform = `translate(${x}px, ${y}px) scale(${scale})`
        photo.style.opacity = String(opacity)
        photo.style.visibility = opacity > 0 ? 'visible' : 'hidden'
      }

      const render = (progress: number) => {
        const position = progress * last
        const index = Math.min(last - 1, Math.floor(position))
        const t = position - index
        const from = fits[index].detail
        const to = fits[index + 1].detail

        // Close in on the detail, carry it across, open out on the next photograph.
        const closing = phase(t, 0.12, 0.38)
        const carrying = phase(t, 0.38, 0.64)
        const opening = phase(t, 0.64, 0.9)
        let lens: Box
        if (carrying <= 0) lens = mix(fits[index].whole, from, closing)
        else if (opening <= 0) lens = mix(from, to, carrying)
        else lens = mix(to, fits[index + 1].whole, opening)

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
          place(index, to, 0)
          place(index + 1, to, 1)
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
        const slide = phase(t, 0.3, 0.72)
        track.style.transform = `translateX(${-(offsets[index] + (offsets[index + 1] - offsets[index]) * slide)}px)`
        bar.style.transform = `scaleX(${progress})`

        const nearest = Math.round(position)
        if (nearest !== current) {
          current = nearest
          setActive(nearest)
        }
      }

      measure()
      render(0)
      ScrollTrigger.create({
        trigger: stage,
        start: 'top top',
        end: () => `+=${last * window.innerHeight * STEP}`,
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
