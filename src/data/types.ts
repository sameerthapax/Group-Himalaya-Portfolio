export type Accent = 'blue' | 'red' | 'sky' | 'amber'

export interface NavLink {
  label: string
  to: string
}

export interface SocialLink {
  label: string
  href: string
}

export interface SiteInfo {
  name: string
  tagline: string
  description: string
  founded: number
  phone: string
  phoneHref: string
  email: string
  address: string
  hours: string
  city: string
  officeImage: string
  social: SocialLink[]
}

export interface Card {
  title: string
  body: string
}

export interface Showcase {
  name: string
  tag: string
  body: string
  image?: string
  points?: string[]
}

export interface Download {
  label: string
  note: string
  href: string
}

export interface Division {
  slug: string
  name: string
  accent: Accent
  image: string
  eyebrow: string
  heading: string
  summary: string
  body?: string
  cards: Card[]
  showcaseTitle?: string
  showcase?: Showcase[]
  downloads?: Download[]
  video?: string
  closing?: Card
}

export interface Stat {
  value: number
  prefix?: string
  suffix?: string
  label: string
  note: string
}

export interface Milestone {
  year: string
  title: string
  body: string
}

export interface Initiative {
  tag: string
  title: string
  body: string
  image: string
}

export interface Partner {
  name: string
  logo: string
}
