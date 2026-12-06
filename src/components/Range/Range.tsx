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
// has the logo mark's skyline and whose summits take the brand colors. The intro's
// map of Nepal closes in on this same terrain and hands over to it from straight
// above; the camera then swings down to the home view (see lib/flight).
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

      const paint = () => {
        scene?.setArrival(flight.amount, flight.zoom)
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
      <canvas ref={canvas} className={styles.canvas} />
      <div className={styles.shade} />
    </div>
  )
}
