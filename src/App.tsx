import { Analytics } from '@vercel/analytics/react'
import { useLayoutEffect } from 'react'
import { Outlet, useLocation } from 'react-router'
import Header from '@/components/Header/Header'
import Footer from '@/components/Footer/Footer'
import Intro from '@/components/Intro/Intro'
import Transition from '@/components/Transition/Transition'
import { useLenis } from '@/hooks/useLenis'
import { scrollToTarget } from '@/lib/lenis'
import styles from './App.module.css'

// Sits before the page inside <main>, so its layout effect runs before the page's own.
// Scroll triggers must be created at the top of the new page: created at the old scroll
// offset, one-shot triggers fire and remove themselves mid-refresh, which breaks ScrollTrigger.
function ScrollReset() {
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    scrollToTarget(0, true)
  }, [])
  return null
}

export default function App() {
  const { pathname } = useLocation()
  useLenis()

  return (
    <>
      <Intro />
      <Transition />
      <Header />
      {/* Keyed by path so each page remounts and fades in on navigation */}
      <main key={pathname} className={styles.main}>
        <ScrollReset />
        <Outlet />
      </main>
      <Footer />
      <Analytics />
    </>
  )
}
