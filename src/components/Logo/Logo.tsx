import LogoMark from './LogoMark'
import styles from './Logo.module.css'

// Mark plus wordmark, used in the header and footer.
export default function Logo() {
  return (
    <span className={styles.logo}>
      <LogoMark className={styles.mark} />
      <span className={styles.word}>
        <span className={styles.name}>Himalaya</span>
        <span className={styles.sub}>Organization</span>
      </span>
    </span>
  )
}
