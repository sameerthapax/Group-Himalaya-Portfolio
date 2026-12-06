// Smooth-scroll singleton. Lenis is driven by the GSAP ticker so scroll position
// and ScrollTrigger stay on the same frame.
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { gsap, ScrollTrigger } from '@/lib/gsap'

let instance: Lenis | null = null
const locks = new Set<string>()

function tick(time: number): void {
  instance?.raf(time * 1000)
}

export function startLenis(): Lenis {
  if (instance) return instance
  // lerp follows the wheel continuously. A fixed duration restarts its ease on
  // every wheel tick, which reads as stutter on a fast scroll.
  instance = new Lenis({ lerp: 0.1, wheelMultiplier: 1 })
  instance.on('scroll', ScrollTrigger.update)
  gsap.ticker.add(tick)
  gsap.ticker.lagSmoothing(0)
  if (locks.size) instance.stop()
  return instance
}

export function stopLenis(): void {
  if (!instance) return
  gsap.ticker.remove(tick)
  instance.destroy()
  instance = null
}

export function getLenis(): Lenis | null {
  return instance
}

// Named scroll locks (intro, page transition, mobile menu). Scrolling resumes when every lock is released.
export function lockScroll(name: string): void {
  locks.add(name)
  document.documentElement.classList.add('is-locked')
  instance?.stop()
}

export function unlockScroll(name: string): void {
  locks.delete(name)
  if (locks.size) return
  document.documentElement.classList.remove('is-locked')
  instance?.start()
}

export function isLocked(name: string): boolean {
  return locks.has(name)
}

export function scrollToTarget(target: string | number, immediate = false): void {
  if (instance) {
    // force: an immediate jump must still land while a scroll lock is held.
    instance.scrollTo(target, { immediate, force: immediate, offset: typeof target === 'string' ? -80 : 0 })
    return
  }
  if (typeof target === 'number') window.scrollTo(0, target)
  else document.querySelector(target)?.scrollIntoView()
}
