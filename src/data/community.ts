import type { Initiative, Stat } from '@/data/types'

// Source: reference/content/extracted/csr.md
export const community = {
  heading: 'Committed to Giving Back',
  lead: 'Himalaya Organization actively engages in community development and social responsibility initiatives that create a meaningful and lasting impact.',
  body: 'At Himalaya Organization, Corporate Social Responsibility (CSR) is not a programme. It is a principle. For over three decades, we have reinvested in the communities that have shaped our growth, channelling resources toward emergency healthcare, disaster relief, and local capacity building across Nepal.',
}

// Words that run across the page in a band above the initiatives.
export const causes = ['Emergency healthcare', 'Disaster relief', 'Clean water', 'Ambulances', 'Local partnerships', 'Capacity building']

export const initiatives: Initiative[] = [
  {
    tag: 'Disaster Relief 2026',
    title: 'NPR 8 Million Relief Support for Disaster-Affected Communities',
    body: "MAXUS Nepal, with SAIC MAXUS China and in coordination with Himalaya Organization, provided about NPR 8 million in relief. This included NPR 5 million to the Prime Minister's Disaster Relief Fund and about NPR 3 million in direct support across the Trishuli River: solar-powered ultra-filtration water plants (1,000 L/hr each) at two temporary shelters and essential relief materials for about 400 people.",
    image: '/images/community/csr1.webp',
  },
  {
    tag: 'Emergency Response',
    title: 'Three Units Force Ambulance Donation to Lions Club of Pokhara & Beni',
    body: 'Himalaya Organization donated three Force ambulance units to the Lions Club of Pokhara and Beni, reinforcing emergency healthcare access across Western Nepal and strengthening the life-saving network in remote communities.',
    image: '/images/community/csr2.webp',
  },
  {
    tag: 'Covid-19 Relief',
    title: 'Three Units Force Ambulance Donation to Pokhara Metropolitan City',
    body: "During the height of the Covid-19 pandemic, Himalaya Organization provided three Force ambulance units to Pokhara Metropolitan City, directly supporting the city's emergency health infrastructure at a time of critical national need.",
    image: '/images/community/csr3.webp',
  },
  {
    tag: 'Community Partnership',
    title: 'One Unit Force Ambulance Donation to JCI Pokhara',
    body: 'In partnership with JCI Pokhara, Himalaya Organization donated a Force ambulance unit to bolster community-led health initiatives, enabling faster emergency response and expanding healthcare reach for underserved populations.',
    image: '/images/community/csr4.webp',
  },
]

export const communityStats: Stat[] = [
  { value: 7, suffix: '+', label: 'Ambulances donated', note: 'Western Nepal' },
  { value: 3, suffix: '+', label: 'Partner organizations', note: 'Lions Club, JCI, Metropolitan City' },
  { value: 8, prefix: 'NPR ', suffix: 'M', label: 'Disaster relief support', note: '2026' },
  { value: 30, suffix: '+', label: 'Years of giving back', note: 'Since 1991' },
]
