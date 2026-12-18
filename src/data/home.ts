// Copy and picture choices for the home page below the hero. That part of the
// page is told in pictures: each entry pairs one image with a few words at most.

export const statement = {
  thumb: '/images/story/showroom-floor.webp',
  text: 'Himalaya Organization is a multi-sector group from Pokhara. Eight businesses, moving Nepal forward since 1991.',
  label: 'Est. 1991',
  link: { label: 'Our story', to: '/about' },
}

export const ventures = {
  eyebrow: 'Our businesses',
  title: 'Eight businesses. One direction.',
  // One short sector word per division, shown beside its name.
  tags: {
    automobile: 'Mobility',
    'dongfeng-yunnan': 'Electric buses',
    'real-estate': 'Housing',
    hospitality: 'Hotels & resorts',
    banking: 'Finance',
    agriculture: 'Farming',
    engineering: 'Construction',
    'livents-studios': 'Entertainment',
  } as Record<string, string>,
  // Where a division's own picture does not suit a tall crop (the reduced-motion list):
  // the part of the picture to keep in view.
  focus: {
    banking: '88% 70%',
  } as Record<string, string>,
  // The one detail lifted out of each photograph and carried into the next
  // (see sections/Lens). `box` is inside the whole, uncropped photograph, as
  // fractions of its width and height: [left, top, width, height]. `aspect`
  // is the photograph's width over its height, so it can be shown in full.
  details: {
    automobile: { label: 'The fleet', aspect: 2.026, box: [0.5, 0.42, 0.27, 0.4] },
    'dongfeng-yunnan': { label: 'The city bus', aspect: 2.624, box: [0.45, 0.36, 0.24, 0.54] },
    'real-estate': { label: 'The land', aspect: 1.759, box: [0.41, 0.5, 0.36, 0.36] },
    hospitality: { label: 'The resort', aspect: 1.5, box: [0.5, 0.31, 0.34, 0.22] },
    banking: { label: 'The key', aspect: 1.777, box: [0.52, 0.48, 0.2, 0.34] },
    agriculture: { label: 'The crop', aspect: 1.5, box: [0.19, 0.28, 0.2, 0.58] },
    engineering: { label: 'The plans', aspect: 1.63, box: [0.37, 0.24, 0.26, 0.62] },
    'livents-studios': { label: 'The studio on wheels', aspect: 1.35, box: [0.38, 0.31, 0.54, 0.17] },
  } as Record<string, { label: string; aspect: number; box: [number, number, number, number] }>,
}

// The short version of the group's history: five moments from the first
// venture to today. Facts are from the milestones in about.ts, which About
// shows in full; `mark` is the large year shown beside each moment.
export const moments = {
  eyebrow: 'How we got here',
  title: 'Three decades in pictures.',
  link: { label: 'The full journey', to: '/about#journey' },
  items: [
    {
      mark: '1990s',
      year: 'Early 1990s',
      title: 'It started on two wheels.',
      body: 'Founding chairman Dhruba Thapa opens a two-wheeler rental business in Pokhara. A pre-owned motorcycle dealership and the first showrooms follow.',
      image: '/images/story/first-store.webp',
    },
    {
      mark: '2001',
      year: '2001',
      title: 'Many businesses become one group.',
      body: 'Himalaya Organization is formed to bring the ventures together, and soon adds finance and real estate.',
      image: '/images/about/story.webp',
    },
    {
      mark: '2014',
      year: '2014',
      title: 'From one city to the whole country.',
      body: 'The group becomes the official distributor of Force Motors for Nepal and starts farming with Himalaya Agro Farms.',
      image: '/images/story/service.webp',
    },
    {
      mark: '2020',
      year: '2020',
      title: 'Beyond the road.',
      body: "Mountain Glory Forest Resort opens, one of Nepal's largest forest resorts.",
      image: '/images/divisions/hospitality.webp',
    },
    {
      mark: '2024',
      year: '2024 to today',
      title: 'Electric, and still climbing.',
      body: 'Official distributorship of SAIC Maxus takes the group into electric vehicles. Today it runs eight businesses across Nepal.',
      image: '/images/story/maxus-mifa7.webp',
    },
  ],
}

export const giving = {
  title: 'Committed to giving back.',
  link: { label: 'Community', to: '/community' },
  images: [
    '/images/community/csr3.webp',
    '/images/story/maxus-relief.webp',
    '/images/community/csr4.webp',
    '/images/community/csr5.webp',
  ],
}

// The automotive business, which the group grew out of, in three parts.
export const flagship = {
  eyebrow: 'Automotive first',
  title: 'Flagship division.',
  body: 'Built on mobility, strengthened by service. Automotive leads our growth and legacy.',
  link: { label: 'Explore automotive', to: '/business/automobile' },
  items: [
    {
      title: 'Vehicles and fleet',
      body: 'Sales, rentals, and reconditioned units curated for Nepalese roads and commercial needs.',
      image: '/images/divisions/automobile.webp',
    },
    {
      title: 'Dealership network',
      body: '22+ nationwide dealer touchpoints with consistent after-sales support and availability.',
      image: '/images/divisions/brand-deepal.webp',
    },
    {
      title: 'Service and parts',
      body: 'Certified servicing, genuine parts, diagnostics, and warranty-backed maintenance.',
      image: '/images/divisions/brand-force-service.webp',
      // Keep the vehicle on the lift in a wide crop of a tall photograph.
      focus: '50% 42%',
    },
  ] as { title: string; body: string; image: string; focus?: string }[],
}

// The two buildings under way. `lines` are the lines of the heading.
export const launching = {
  eyebrow: 'Launching soon',
  lines: ['New Himalaya', 'Corporate Office', '& Maxus Showroom'],
  body: "Two landmark spaces that define the next chapter of Himalaya Organization: a world-class headquarters and Nepal's premier Maxus vehicle experience centre.",
  items: [
    {
      label: 'Corporate office',
      title: 'Himalaya Organization',
      body: "A landmark four-storey corporate campus designed for the next generation of Himalaya's leadership, combining executive suites, collaborative workspaces, and client-facing floors.",
      image: '/images/home/corporate-office.webp',
      alt: 'Rendering of the new Himalaya corporate office',
    },
    {
      label: 'Maxus showroom',
      title: 'Maxus Vehicle',
      body: "Nepal's most advanced Maxus dealership: a full-service experience centre featuring live vehicle displays, test-drive bays, and a dedicated after-sales and service wing.",
      image: '/images/home/maxus-showroom.webp',
      alt: 'Rendering of the new Maxus showroom',
    },
  ],
}
