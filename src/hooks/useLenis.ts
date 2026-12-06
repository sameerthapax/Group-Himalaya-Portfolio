import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { ScrollTrigger } from '@/lib/gsap'
import { isLocked, scrollToTarget, startLenis, stopLenis } from '@/lib/lenis'
import { useMediaQuery } from '@/hooks/useMediaQuery'

// Starts smooth scrolling for the app and handles scroll position on navigation:
// top of page on a new route, or the element named by the URL hash.
// Call once, in the root layout.
export function useLenis(): void {
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (reducedMotion) return
    startLenis()
    return stopLenis
  }, [reducedMotion])

  useEffect(() => {
    scrollToTarget(0, true)
    // Pages are lazy-loaded, so wait for the new page to be in the DOM before measuring.
    let tries = 0
    let frame = 0
    // On a first load the intro holds the scroll lock, so wait for it to be released.
    // During a page transition the page is covered, so jump straight there.
    const jump = () => {
      if (isLocked('intro')) {
        frame = requestAnimationFrame(jump)
        return
      }
      scrollToTarget(hash, isLocked('transition'))
    }
    const settle = () => {
      const target = hash ? document.querySelector(hash) : null
      if (hash && !target && tries++ < 60) {
        frame = requestAnimationFrame(settle)
        return
      }
      ScrollTrigger.refresh()
      if (target) jump()
    }
    frame = requestAnimationFrame(settle)
    return () => cancelAnimationFrame(frame)
  }, [pathname, hash])
}
