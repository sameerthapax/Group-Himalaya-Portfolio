import Hero from '@/sections/Hero/Hero'
import Statement from '@/sections/Statement/Statement'
import Lens from '@/sections/Lens/Lens'
import Ventures from '@/sections/Ventures/Ventures'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import Flagship from '@/sections/Flagship/Flagship'
import Launching from '@/sections/Launching/Launching'
import Moments from '@/sections/Moments/Moments'
import Chairman from '@/sections/Chairman/Chairman'
import Giving from '@/sections/Giving/Giving'
import Partners from '@/sections/Partners/Partners'
import { useSeo } from '@/lib/seo'

// Home opens on the logo's peaks (Hero), then tells the group's story in
// pictures with a few words at most per picture: who we are, the eight
// businesses, three decades, the founder, the community. Copy and image
// choices for that part live in data/home.ts.
export default function Home() {
  useSeo({ path: '/' })
  // The sideways gallery is all motion; with reduced motion the businesses are a plain list.
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  return (
    <>
      <Hero />
      <Statement />
      {still ? <Ventures /> : <Lens />}
      <Flagship />
      <Moments />
      <Launching />
      <Chairman />
      <Giving />
      <Partners />
    </>
  )
}
