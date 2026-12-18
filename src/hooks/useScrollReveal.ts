import type { RefObject } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'

// Declarative scroll reveals for everything inside `scope`:
//   data-reveal            fade and rise
//   data-reveal-stagger    fade and rise its direct children one after another
//   data-draw              draw a rule out from its left end
//   data-clip              wipe an image frame open from the bottom
//   data-parallax="0.2"    drift an element against the scroll (fraction of its height)
export function useScrollReveal(scope: RefObject<HTMLElement | null>, deps: unknown[] = []): void {
  useGSAP(
    () => {
      const mm = gsap.matchMedia(scope)
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
          gsap.from(el, {
            y: 48,
            autoAlpha: 0,
            duration: 1.1,
            ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 88%', once: true },
          })
        })
        gsap.utils.toArray<HTMLElement>('[data-reveal-stagger]').forEach((el) => {
          gsap.from(el.children, {
            y: 40,
            autoAlpha: 0,
            duration: 0.9,
            ease: 'power3.out',
            stagger: 0.09,
            scrollTrigger: { trigger: el, start: 'top 85%', once: true },
          })
        })
        gsap.utils.toArray<HTMLElement>('[data-draw]').forEach((el) => {
          gsap.from(el, {
            scaleX: 0,
            transformOrigin: '0 50%',
            duration: 0.9,
            ease: 'power2.out',
            scrollTrigger: { trigger: el, start: 'top 88%', once: true },
          })
        })
        gsap.utils.toArray<HTMLElement>('[data-clip]').forEach((el) => {
          gsap.fromTo(
            el,
            { clipPath: 'inset(100% 0% 0% 0%)' },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              duration: 1.4,
              ease: 'power4.inOut',
              scrollTrigger: { trigger: el, start: 'top 85%', once: true },
            },
          )
          const img = el.querySelector('img, video')
          if (img) {
            gsap.from(img, {
              scale: 1.35,
              duration: 1.8,
              ease: 'power3.out',
              scrollTrigger: { trigger: el, start: 'top 85%', once: true },
            })
          }
        })
        gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach((el) => {
          const amount = Number(el.dataset.parallax) || 0.15
          gsap.fromTo(
            el,
            { yPercent: -amount * 100 },
            {
              yPercent: amount * 100,
              ease: 'none',
              scrollTrigger: { trigger: el.parentElement ?? el, start: 'top bottom', end: 'bottom top', scrub: true },
            },
          )
        })
      })
      ScrollTrigger.refresh()
      return () => mm.revert()
    },
    { scope, dependencies: deps, revertOnUpdate: true },
  )
}
