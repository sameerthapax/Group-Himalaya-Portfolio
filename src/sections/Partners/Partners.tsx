import { partners } from '@/data/site'
import styles from './Partners.module.css'

// Endless logo band. The list is rendered twice so the loop has no seam.
export default function Partners() {
  return (
    <section className={styles.partners} aria-label="Brands and partners">
      <p className={`eyebrow ${styles.label}`}>Trusted by leading partners</p>
      <div className={styles.viewport}>
        {[0, 1].map((copy) => (
          <ul key={copy} className={styles.track} aria-hidden={copy === 1}>
            {partners.map((p) => (
              <li key={p.name}>
                <img src={p.logo} alt={copy === 0 ? p.name : ''} loading="lazy" decoding="async" />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </section>
  )
}
