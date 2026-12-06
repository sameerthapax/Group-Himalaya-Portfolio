import { useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import type { Stat } from '@/data/types'
import styles from './StatRow.module.css'

// A row of figures that count up from zero when they scroll into view.
export default function StatRow({ stats }: { stats: Stat[] }) {
  const root = useRef<HTMLDListElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia(root)
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.utils.toArray<HTMLElement>('[data-count]').forEach((el, i) => {
          const end = Number(el.dataset.count)
          gsap.fromTo(
            el,
            { textContent: 0 },
            {
              textContent: end,
              duration: 2,
              delay: i * 0.12,
              ease: 'power2.out',
              snap: { textContent: 1 },
              scrollTrigger: { trigger: root.current, start: 'top 85%', once: true },
            },
          )
        })
        gsap.from('[data-stat]', {
          y: 40,
          autoAlpha: 0,
          duration: 1,
          ease: 'power3.out',
          stagger: 0.12,
          scrollTrigger: { trigger: root.current, start: 'top 85%', once: true },
        })
      })
      return () => mm.revert()
    },
    { scope: root },
  )

  return (
    <dl ref={root} className={styles.row}>
      {stats.map((s) => (
        <div key={s.label} data-stat className={styles.stat}>
          <dd className={styles.value}>
            {s.prefix ? <small>{s.prefix}</small> : null}
            <span data-count={s.value}>{s.value}</span>
            {s.suffix ? <sup>{s.suffix}</sup> : null}
          </dd>
          <dt className={styles.label}>
            {s.label}
            <span>{s.note}</span>
          </dt>
        </div>
      ))}
    </dl>
  )
}
