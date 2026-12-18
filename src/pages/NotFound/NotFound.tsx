import { Link } from 'react-router'
import LogoMark from '@/components/Logo/LogoMark'
import Arrow from '@/components/Arrow/Arrow'
import styles from './NotFound.module.css'
import { useSeo } from '@/lib/seo'

export default function NotFound() {
  useSeo({ title: 'Page not found', path: window.location.pathname, hidden: true })
  return (
    <section className={styles.page}>
      <LogoMark className={styles.mark} />
      <p className="eyebrow">Error 404</p>
      <h1 className="display">
        This trail ends <em>here</em>.
      </h1>
      <Link to="/" className="btn btn--solid">
        Back to base camp <Arrow />
      </Link>
    </section>
  )
}
