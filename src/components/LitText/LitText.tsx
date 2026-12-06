import { useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'

interface LitTextProps {
  text: string
  className?: string
}

// A paragraph that is read with the scroll: its words start dim and light up
// one after another as the paragraph crosses the screen.
export default function LitText({ text, className }: LitTextProps) {
  const root = useRef<HTMLParagraphElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia(root)
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '[data-lit]',
          { opacity: 0.16 },
          {
            opacity: 1,
            ease: 'none',
            stagger: 0.1,
            scrollTrigger: { trigger: root.current, start: 'top 85%', end: 'bottom 55%', scrub: 0.4 },
          },
        )
      })
      return () => mm.revert()
    },
    { scope: root, dependencies: [text], revertOnUpdate: true },
  )

  return (
    <p ref={root} className={className}>
      {text.split(' ').map((word, i) => (
        <span key={i} data-lit>
          {word}{' '}
        </span>
      ))}
    </p>
  )
}
