import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { gsap } from '@/lib/gsap'
import { lowerCurtain, raiseCurtain } from '@/lib/curtain'
import { lockScroll, scrollToTarget, unlockScroll } from '@/lib/lenis'
import LogoMark from '@/components/Logo/LogoMark'
import styles from './Transition.module.css'

// Page transition. A panel rises to cover the screen, the route changes behind
// it, and the panel carries on upward to reveal the new page already laid out.
// Works for every internal link without the link knowing: clicks are caught
// here before the router sees them. Back/forward and reduced motion skip it.
export default function Transition() {
  const panel = useRef<HTMLDivElement>(null)
  const covered = useRef(false)
  const busy = useRef(false)
  const navigate = useNavigate()
  const { pathname } = useLocation()

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null
      if (!link || link.target || link.hasAttribute('download') || link.origin !== window.location.origin) return
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      // Same page: a hash link is left to the router and smooth scroll; a plain
      // link to the page you are on (Home while on Home) goes back to the top.
      if (link.pathname === window.location.pathname) {
        if (!link.hash) scrollToTarget(0, still)
        return
      }
      if (still) return

      // preventDefault alone stops the router's Link from navigating, while the
      // link's own onClick (closing a menu, for example) still runs.
      event.preventDefault()
      if (busy.current) return
      busy.current = true
      lockScroll('transition')
      lowerCurtain()
      const to = link.pathname + link.search + link.hash
      gsap.set(panel.current, { autoAlpha: 1 })
      gsap.fromTo(
        panel.current,
        { yPercent: 100 },
        {
          yPercent: 0,
          duration: 0.6,
          ease: 'power3.inOut',
          onComplete: () => {
            covered.current = true
            void navigate(to)
          },
        },
      )
    }
    // Capture phase on the document, so this runs before the router's own link handler.
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [navigate])

  // The new page has mounted behind the panel: give it a beat to lay out, then reveal.
  useEffect(() => {
    if (!covered.current) return
    covered.current = false
    const reveal = gsap.delayedCall(0.2, () => {
      raiseCurtain()
      gsap.to(panel.current, {
        yPercent: -100,
        duration: 0.8,
        ease: 'power3.inOut',
        onComplete: () => {
          gsap.set(panel.current, { autoAlpha: 0 })
          unlockScroll('transition')
          busy.current = false
        },
      })
    })
    return () => {
      reveal.kill()
    }
  }, [pathname])

  return (
    <div ref={panel} className={styles.panel} aria-hidden="true">
      <LogoMark className={styles.mark} />
    </div>
  )
}
