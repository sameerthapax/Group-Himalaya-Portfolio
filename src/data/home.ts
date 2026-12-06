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
  // Where a division's own picture does not suit the crop: another picture,
  // or the part of the picture to keep in view.
  pictures: {
    'dongfeng-yunnan': '/images/story/ev-buses.webp',
  } as Record<string, string>,
  focus: {
    banking: '88% 70%',
  } as Record<string, string>,
  // The one detail lifted out of each photograph and carried into the next
  // (see sections/Lens). A box inside the 16:10 frame, as fractions of its
  // width and height: [left, top, width, height]. Measured on the photographs.
  details: {
    automobile: { label: 'The fleet', box: [0.5, 0.42, 0.34, 0.4] },
    'dongfeng-yunnan': { label: 'The city bus', box: [0.21, 0.2, 0.32, 0.72] },
    'real-estate': { label: 'The land', box: [0.4, 0.5, 0.4, 0.36] },
    hospitality: { label: 'The resort', box: [0.5, 0.3, 0.34, 0.24] },
    banking: { label: 'The key', box: [0.52, 0.48, 0.22, 0.34] },
    agriculture: { label: 'The crop', box: [0.19, 0.26, 0.2, 0.62] },
    engineering: { label: 'The plans', box: [0.37, 0.24, 0.26, 0.62] },
    'livents-studios': { label: 'The studio on wheels', box: [0.38, 0.28, 0.54, 0.2] },
  } as Record<string, { label: string; box: [number, number, number, number] }>,
}

// A few pictures from three decades. Years and titles are from the milestones in about.ts.
export const moments = {
  title: 'Three decades in pictures.',
  link: { label: 'The full journey', to: '/about#journey' },
  items: [
    { year: 'Early 1990s', title: 'The first store', image: '/images/story/first-store.webp' },
    { year: 'Late 2010s', title: 'Ford Motors partnership', image: '/images/story/ford.webp' },
    { year: '2014', title: 'Nationwide distribution', image: '/images/story/service.webp' },
    { year: '2024', title: 'EV sector milestone', image: '/images/story/ev-buses.webp' },
  ],
}

export const giving = {
  title: 'Committed to giving back.',
  link: { label: 'Community', to: '/community' },
  images: [
    '/images/community/csr3.webp',
    '/images/story/team.webp',
    '/images/community/csr4.webp',
    '/images/community/csr5.webp',
  ],
}
