import { useRef } from 'react'
import type { FormEvent } from 'react'
import { useScrollReveal } from '@/hooks/useScrollReveal'
import { site } from '@/data/site'
import PageHero from '@/components/PageHero/PageHero'
import Arrow from '@/components/Arrow/Arrow'
import styles from './Contact.module.css'

export default function Contact() {
  const root = useRef<HTMLDivElement>(null)
  useScrollReveal(root)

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

      <section className={`container ${styles.grid}`}>
        <ul data-reveal-stagger className={styles.info}>
          <li>
            <p className="eyebrow">Call us</p>
            <a href={site.phoneHref}>{site.phone}</a>
          </li>
          <li>
            <p className="eyebrow">Email us</p>
            <a href={`mailto:${site.email}`}>{site.email}</a>
          </li>
          <li>
            <p className="eyebrow">Visit us</p>
            <span>{site.address}</span>
          </li>
          <li>
            <p className="eyebrow">Business hours</p>
            <span>{site.hours}</span>
          </li>
        </ul>

        <form data-reveal className={styles.form} onSubmit={onSubmit}>
          <h2 className="display">Send us a message</h2>
          <label>
            <span>Name</span>
            <input name="name" type="text" autoComplete="name" required />
          </label>
          <label>
            <span>Phone number</span>
            <input name="phone" type="tel" autoComplete="tel" />
          </label>
          <label>
            <span>Subject</span>
            <input name="subject" type="text" required />
          </label>
          <label>
            <span>Message</span>
            <textarea name="message" rows={5} required />
          </label>
          <button type="submit" className="btn btn--solid">
            Compose email <Arrow />
          </button>
          <p className={styles.hint}>Opens your email app with the message ready to send.</p>
        </form>
      </section>
    </div>
  )
}
