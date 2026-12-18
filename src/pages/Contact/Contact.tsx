import { useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import type { FormEvent } from 'react'
import { useScrollReveal } from '@/hooks/useScrollReveal'
import { site } from '@/data/site'
import PageHero from '@/components/PageHero/PageHero'
import Arrow from '@/components/Arrow/Arrow'
import NepalMap from '@/components/NepalMap/NepalMap'
import styles from './Contact.module.css'
import { useSeo } from '@/lib/seo'

export default function Contact() {
  useSeo({ title: 'Contact', description: `Reach ${site.name} in ${site.city}, Nepal. Phone ${site.phone}, email ${site.email}. ${site.hours}.`, path: '/contact' })
  const root = useRef<HTMLDivElement>(null)
  useScrollReveal(root)

  useGSAP(
    () => {
      const mm = gsap.matchMedia(root)
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Ways to reach us: each rule is drawn across, then its line comes up from behind it.
        gsap.utils.toArray<HTMLElement>('[data-way]').forEach((way, i) => {
          const tl = gsap.timeline({ delay: i * 0.1, scrollTrigger: { trigger: '[data-ways]', start: 'top 82%', once: true } })
          tl.from(way.querySelector('[data-rule]'), { scaleX: 0, duration: 1.1, ease: 'power3.inOut' }).from(
            way.querySelectorAll('[data-rise]'),
            { yPercent: 110, duration: 0.9, ease: 'power4.out', stagger: 0.08 },
            0.3,
          )
        })
        // The form's fields arrive one by one, each underline drawn from the left.
        const form = gsap.timeline({ scrollTrigger: { trigger: '[data-form]', start: 'top 80%', once: true } })
        form
          .from('[data-form]', { y: 50, autoAlpha: 0, duration: 1, ease: 'power3.out' })
          .from('[data-field]', { y: 24, autoAlpha: 0, duration: 0.7, ease: 'power3.out', stagger: 0.09 }, 0.25)
      })
      return () => mm.revert()
    },
    { scope: root },
  )

  // There is no backend yet. The form opens the visitor's mail app with the
  // message filled in, addressed to the organization.
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const subject = String(data.get('subject') ?? '')
    const body = `${data.get('message')}\n\n${data.get('name')}\n${data.get('phone')}`
    window.location.href = `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  }

  return (
    <div ref={root}>
      <PageHero
        eyebrow="Contact"
        title="We're here to listen and help"
        accentWords={['listen']}
        lead="Get in touch with our team for support, partnership inquiries, or any questions about our work."
        accent="sky"
      />

      <section className={`container ${styles.where}`}>
        <NepalMap label={site.city}>
          <figure className={styles.office}>
            <img src={site.officeImage} alt="The Himalaya Organization office" loading="lazy" decoding="async" />
            <figcaption>
              <span className="eyebrow">Head office</span>
              {site.address}
            </figcaption>
          </figure>
        </NepalMap>
      </section>

      <section className={`container ${styles.grid}`}>
        <ul data-ways className={styles.info}>
          {[
            { label: 'Call us', text: site.phone, href: site.phoneHref },
            { label: 'Email us', text: site.email, href: `mailto:${site.email}` },
            { label: 'Visit us', text: site.address },
            { label: 'Business hours', text: site.hours },
          ].map((way) => (
            <li key={way.label} data-way>
              <i data-rule className={styles.rule} aria-hidden="true" />
              <p className={styles.mask}>
                <span data-rise className="eyebrow">
                  {way.label}
                </span>
              </p>
              <p className={styles.mask}>
                {way.href ? (
                  <a data-rise href={way.href}>
                    {way.text}
                  </a>
                ) : (
                  <span data-rise>{way.text}</span>
                )}
              </p>
            </li>
          ))}
        </ul>

        <form data-form className={styles.form} onSubmit={onSubmit}>
          <h2 className="display">Send us a message</h2>
          <label data-field>
            <span>Name</span>
            <input name="name" type="text" autoComplete="name" required />
            <i aria-hidden="true" />
          </label>
          <label data-field>
            <span>Phone number</span>
            <input name="phone" type="tel" autoComplete="tel" />
            <i aria-hidden="true" />
          </label>
          <label data-field>
            <span>Subject</span>
            <input name="subject" type="text" required />
            <i aria-hidden="true" />
          </label>
          <label data-field>
            <span>Message</span>
            <textarea name="message" rows={5} required />
            <i aria-hidden="true" />
          </label>
          <button data-field type="submit" className="btn btn--solid">
            Compose email <Arrow />
          </button>
          <p data-field className={styles.hint}>
            Opens your email app with the message ready to send.
          </p>
        </form>
      </section>
    </div>
  )
}
