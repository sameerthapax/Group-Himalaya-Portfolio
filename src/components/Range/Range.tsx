import { useRef } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { isIntroPlaying, onCurtainUp } from '@/lib/curtain'
import { flight } from '@/lib/flight'
import { loadRange } from '@/lib/preload'
import type { RangeScene } from '@/three/range/scene'
import styles from './Range.module.css'

interface RangeProps {
  // Called when WebGL or the terrain cannot be had, so the page can show flat artwork.
  onUnavailable: () => void
}

// Hero backdrop: a Himalayan range in 3D (see src/three/range) whose main massif
// has the logo mark's skyline and whose summits take the brand colors. The scene
// also holds the intro's map of Nepal, flat under the terrain: the intro hands over
// while both show the whole country from straight above, and this camera then
// flies down the map onto the range (see lib/flight).
export default function Range({ onUnavailable }: RangeProps) {
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  useGSAP(
    () => {
      const host = root.current
      const surface = canvas.current
      if (!host || !surface) return
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const afterIntro = isIntroPlaying()
      let scene: RangeScene | undefined
      let alive = true
      let running = false
      const glow = { amount: 0 }

      const shade = host.querySelector<HTMLElement>('[data-shade]')
      const night = host.querySelector<HTMLElement>('[data-night]')
      let dark = -1
      // The intro's view is given for the window; the hero can be taller than it,
      // so the same view is worked out for the canvas.
      const aim = () => {
        if (!scene) return
        if (flight.amount <= 0) return scene.setArrival(0, flight.wide)
        const box = host.getBoundingClientRect()
        const perPixel = flight.wide.span / window.innerWidth
        scene.setArrival(flight.amount, {
          x: flight.wide.x + (box.left + box.width / 2 - window.innerWidth / 2) * perPixel,
          z: flight.wide.z + (box.top + box.height / 2 - window.innerHeight / 2) * perPixel,
          span: box.width * perPixel,
        })
      }
      const paint = () => {
        aim()
        // The intro's map is drawn on the dark; the paper comes up under it as the
        // camera reaches the range, at the pace the scene trades its map look for
        // the drawing. The shade that clears the paper under the copy comes with it.
        const dusk = gsap.utils.clamp(0, 1, (flight.amount - 0.06) / 0.3)
        const dim = dusk * dusk * (3 - 2 * dusk)
        if (dim !== dark) {
          dark = dim
          if (night) night.style.opacity = String(dim)
          if (shade) shade.style.opacity = String(1 - dim)
        }
        scene?.render(still ? 0 : gsap.ticker.time)
      }
      // Nothing is drawn while the intro still covers the page.
      const draw = () => {
        if (!flight.covered) paint()
      }
      const run = (on: boolean) => {
        if (on === running || still) return
        running = on
        if (on) gsap.ticker.add(draw)
        else gsap.ticker.remove(draw)
      }

      const size = () => {
        const { clientWidth: width, clientHeight: height } = host
        if (!width || !height) return
        scene?.resize(width, height)
        // Painted even under the intro, so the first visible frame is not the first drawn.
        paint()
      }
      size()
      const observer = new ResizeObserver(size)
      observer.observe(host)

      // Frames are drawn only while the hero is on screen.
      const trigger = ScrollTrigger.create({
        trigger: host,
        start: 'top bottom',
        end: 'bottom top',
        onToggle: (self) => run(self.isActive && Boolean(scene)),
      })
      const travel = ScrollTrigger.create({
        trigger: host,
        start: 'top top',
        end: 'bottom top',
        onUpdate: (self) => scene?.setScroll(still ? 0 : self.progress),
      })

      let off = (): void => {}
      loadRange()
        .then(({ createRange }) => createRange(surface))
        .then((made) => {
          if (!alive) return made.dispose()
          scene = made
          flight.place = (x, z) => {
            aim()
            const box = host.getBoundingClientRect()
            const at = made.project(x, z)
            return { x: box.left + at.x, y: box.top + at.y }
          }
          size()
          run(trigger.isActive)
          // Under the intro the range is simply there; on a page change it fades up.
          gsap.to(surface, { autoAlpha: 1, duration: afterIntro ? 0.5 : 1.8, ease: 'power2.out' })
          // The logo's colors soak into the summits once the page is revealed.
          off = onCurtainUp(() => {
            if (still) {
              made.setGlow(1)
              return paint()
            }
            gsap.to(glow, { amount: 1, duration: 3, delay: 0.2, ease: 'power2.out', onUpdate: () => made.setGlow(glow.amount) })
          })
        })
        .catch(() => {
          if (alive) onUnavailable()
        })

      const onMove = (event: PointerEvent) => {
        const box = host.getBoundingClientRect()
        scene?.setPointer((event.clientX - box.left) / box.width - 0.5, (event.clientY - box.top) / box.height - 0.5)
      }
      const tracking = !still && window.matchMedia('(pointer: fine)').matches
      if (tracking) window.addEventListener('pointermove', onMove, { passive: true })

      return () => {
        alive = false
        flight.place = null
        off()
        run(false)
        gsap.killTweensOf(glow)
        observer.disconnect()
        trigger.kill()
        travel.kill()
        if (tracking) window.removeEventListener('pointermove', onMove)
        scene?.dispose()
      }
    },
    { scope: root },
  )

  return (
    <div ref={root} className={styles.range} aria-hidden="true">
      <div data-night className={styles.night} />
      <canvas ref={canvas} className={styles.canvas} />
      <div data-shade className={styles.shade} />
    </div>
  )
}
