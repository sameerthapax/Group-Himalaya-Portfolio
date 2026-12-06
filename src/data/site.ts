import type { NavLink, Partner, SiteInfo, Stat } from '@/data/types'
import { divisions } from '@/data/divisions'

// Source: reference/content/site.md
export const site: SiteInfo = {
  name: 'Himalaya Organization',
  tagline: 'Driving Nepal Forward',
  description:
    "A legacy-driven multi-sector business group powering Nepal's mobility, infrastructure, and growth since 1991.",
  founded: 1991,
  phone: '+977 061 523848',
  phoneHref: 'tel:+977061523848',
  email: 'info@grouphimalaya.com',
  address: 'Nayabazar - 11, Pokhara, Nepal',
  hours: 'Sun - Fri: 10am - 6pm',
  city: 'Pokhara',
  officeImage: '/images/about/office.webp',
  social: [
    { label: 'Facebook', href: 'https://www.facebook.com/himalayaorg/' },
    { label: 'Instagram', href: 'https://www.instagram.com/himalayaorg/' },
    { label: 'LinkedIn', href: 'https://np.linkedin.com/company/himalayaorg' },
  ],
}

export const mainNav: NavLink[] = [
  { label: 'About', to: '/about' },
  { label: 'Journey', to: '/about#journey' },
  { label: 'Community', to: '/community' },
]

export const businessNav: NavLink[] = divisions.map((d) => ({
  label: d.name,
  to: `/business/${d.slug}`,
}))

export const stats: Stat[] = [
  { value: 200, suffix: '+', label: 'Employees', note: 'Across Nepal' },
  { value: 30, suffix: '+', label: 'Years of experience', note: 'Established 1991' },
  { value: 22, suffix: '+', label: 'Dealer network', note: 'Nationwide coverage' },
  { value: 7, suffix: '+', label: 'Business sectors', note: 'Diverse industries' },
]

export const partners: Partner[] = [
  { name: 'Force Motors', logo: '/images/partners/force.png' },
  { name: 'SAIC Maxus', logo: '/images/partners/maxus.png' },
  { name: 'Ford', logo: '/images/partners/ford.png' },
  { name: 'Dongfeng Yunnan', logo: '/images/partners/dongfeng.png' },
  { name: 'Kerala Automobiles Limited', logo: '/images/partners/kal.png' },
  { name: 'Mountain Glory Forest Resort & Spa', logo: '/images/partners/mountain-glory.png' },
]

export const drivers = [
  {
    title: 'Timeless Foundations',
    body: "Engineering enduring infrastructure that honors Nepal's heritage while braving its most challenging terrains.",
  },
  {
    title: 'National Synergy',
    body: 'We bridge the gap between remote peaks and urban hubs, turning local potential into nationwide prosperity.',
  },
  {
    title: 'Himalayan Stewardship',
    body: 'Constructing with a conscience. Our eco-aligned practices ensure the peaks we build under remain pristine for centuries.',
  },
  {
    title: 'Visionary Synergy',
    body: 'We equip our partners with world-class expertise to transform ambitious blueprints into Himalayan landmarks.',
  },
]
