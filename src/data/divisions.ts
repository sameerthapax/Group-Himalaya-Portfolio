import type { Division } from '@/data/types'

// Source: reference/content/extracted/<page>.md for each division.
export const divisions: Division[] = [
  {
    slug: 'automobile',
    name: 'Automobile',
    accent: 'red',
    image: '/images/divisions/automobile.webp',
    eyebrow: 'Flagship division',
    heading: 'Bridging quality brands with expert distribution.',
    summary:
      "Himalaya Organization leads Nepal's auto industry as authorized dealers for Force Motors, Maxus, and Deepal, offering sales, rentals, and service excellence since 1991.",
    body: "Our Automobile Division serves as a vital engine for Nepal's personal and commercial mobility, blending rugged durability with modern service standards. We recognize that a vehicle is more than just a machine; it is a critical asset for business continuity and personal freedom, which is why we offer comprehensive support from the initial acquisition of high performance fleets to precision maintenance programs.",
    cards: [
      {
        title: 'Authorized Dealerships',
        body: 'Authorized sales and service for Force Motors, Maxus, and Deepal with full manufacturer support and warranty.',
      },
      {
        title: 'Reconditioned Vehicles',
        body: "Quality pre-owned vehicle sales with buy, sell, and exchange programs. Nepal's original reconditioned vehicle house since 1991.",
      },
      {
        title: 'Rentals & Fleet',
        body: 'Short and long-term rentals for bikes, cars, and commercial fleets with comprehensive after-sales support.',
      },
      {
        title: 'Financing',
        body: 'Integrated financing partnerships for seamless vehicle purchases with competitive interest rates.',
      },
    ],
    showcaseTitle: 'Automotive partners',
    showcase: [
      {
        name: 'Force Motors',
        tag: 'National distribution',
        body: 'Aayam Intercontinental Pvt. Ltd, under Himalaya Organization, has been the authorized importer and distributor of Force Motors in Nepal since 2014, with four self-outlets and twelve dealer networks.',
        image: '/images/divisions/brand-force.webp',
      },
      {
        name: 'SAIC Maxus',
        tag: 'National distribution',
        body: 'Himalaya Motrox Ltd. serves as the authorized importer and distributor of Maxus in Nepal, focused on advanced mobility with a strong emphasis on innovation, performance, and sustainability, particularly in the electric and premium vehicle segments.',
        image: '/images/divisions/brand-maxus.webp',
      },
      {
        name: 'Changan Deepal',
        tag: 'Regional distribution',
        body: 'As the regional dealership for Changan Deepal, Himalaya Motrox Ltd. presents a modern showroom experience that reflects advanced EV technology, innovation, and the future of smart mobility in Nepal.',
        image: '/images/divisions/brand-deepal.webp',
      },
      {
        name: 'Ford Motors',
        tag: 'Regional distribution',
        body: "As an authorized regional dealership, the Ford showroom showcases global automotive excellence, combining durability, performance, and a premium customer experience, backed by Himalaya Organization's decades of industry leadership.",
        image: '/images/divisions/brand-ford.webp',
      },
      {
        name: 'Force Services',
        tag: 'Authorized service, Pokhara',
        body: 'Force Service Ltd. serves as the authorized service provider for Force Motors in Nepal, offering comprehensive maintenance, genuine parts, and expert technical support across the nationwide dealer network.',
        image: '/images/divisions/brand-force-service.webp',
      },
    ],
    closing: {
      title: 'Automotive first',
      body: 'Built on mobility, strengthened by service. Automotive leads our growth and legacy.',
    },
  },
  {
    slug: 'dongfeng-yunnan',
    name: 'Dongfeng Yunnan',
    accent: 'sky',
    image: '/images/divisions/dongfeng-yunnan.webp',
    eyebrow: 'Commercial EV buses',
    heading: 'Electric buses for the routes Nepal runs on.',
    summary: 'Commercial electric buses for public transport, education, and tourism operators in Nepal.',
    body: "Dongfeng Yunnan Automobile Co., Ltd. is a vehicle manufacturer based in Yunnan, China, with a manufacturing heritage dating back to 1937. In Nepal, Aayam Intercontinental Pvt. Ltd., a member of Himalaya Organization, represents Dongfeng's commercial vehicle range. Through this partnership, Himalaya Organization is expanding access to electric mobility with a focus on passenger comfort, practical transport solutions and long-term value for operators.",
    cards: [
      { title: 'Electric city buses', body: 'For public transport operators moving people through growing cities.' },
      { title: 'School buses', body: 'For educational institutions that need safe, quiet daily transport.' },
      { title: 'Luxury travel buses', body: 'For tourism businesses carrying travelers across the country in comfort.' },
      {
        title: 'Commercial passenger mobility',
        body: 'Practical, comfortable, and future-ready transport solutions for operators.',
      },
    ],
    downloads: [
      { label: '28/30 Seater', note: 'Electric city and school bus brochure', href: '/docs/dongfeng-ev-bus.pdf' },
      { label: '38/40 Seater', note: '9M bus flyer', href: '/docs/dongfeng-9m-bus.pdf' },
      { label: '50 Seater', note: '12M luxury travel bus flyer', href: '/docs/dongfeng-12m-bus.pdf' },
    ],
  },
  {
    slug: 'real-estate',
    name: 'Real Estate & Housing',
    accent: 'amber',
    image: '/images/divisions/real-estate.webp',
    eyebrow: "Building Nepal's dreams",
    heading: 'Sustainable housing spaces for modern Nepal.',
    summary:
      "From modern residences to thriving commercial spaces, Himalaya Organization delivers quality real estate solutions crafted for today's Nepal.",
    body: "Our real estate arm develops sustainable residential and commercial projects that enhance urban living and investment potential across Nepal's key cities, with transparency and long-term value at the core.",
    cards: [
      {
        title: 'Residential Projects',
        body: 'Apartments, villas, and gated communities designed for modern Nepali living.',
      },
      {
        title: 'Commercial Spaces',
        body: 'Complexes, offices, and retail spaces in strategic city-center locations.',
      },
      {
        title: 'Affordable Housing',
        body: 'Eco-friendly, affordable housing initiatives making quality living accessible.',
      },
      {
        title: 'Land & Property',
        body: 'Land development, plot sales, and professional property management services.',
      },
    ],
    closing: {
      title: 'Long-term value, transparent dealings',
      body: 'Strategic locations, transparent dealings, and post-sale support ensure long-term value for homeowners and investors alike. Our reputation, built over 30+ years, is your guarantee of quality and integrity.',
    },
  },
  {
    slug: 'hospitality',
    name: 'Hospitality',
    accent: 'blue',
    image: '/images/divisions/hospitality.webp',
    eyebrow: 'Atithi Devo Bhava',
    heading: 'Nepali warmth, world-class comfort.',
    summary:
      "Himalaya Organization's hospitality ventures offer exceptional stays, blending the rich traditions of Himalayan hospitality with modern luxury.",
    body: 'Our Hospitality Division is dedicated to the art of Nepalese service, where every guest is treated with the reverence of Atithi Devo Bhava. Through flagship properties like Mountain Glory Forest Resort & Spa, we blend world class luxury with the serene beauty of our natural landscapes.',
    cards: [
      {
        title: 'Luxury Resort & Spa',
        body: 'Premium stays in scenic locations blending Himalayan hospitality with modern comforts.',
      },
      {
        title: 'Conference & Events',
        body: 'State-of-the-art conference facilities, event venues, and exceptional dining experiences.',
      },
      {
        title: 'Authentic Culinary Journey',
        body: 'Farm-to-table ingredients and expert craftsmanship at our signature restaurants.',
      },
      {
        title: 'Tailored Packages',
        body: 'Custom packages for tourism, corporate retreats, weddings, and group travel.',
      },
    ],
    showcaseTitle: 'Our properties',
    showcase: [
      {
        name: 'Mountain Glory Forest Resort & Spa',
        tag: '5-star luxury resort, Pokhara',
        body: 'A 5-star luxury nature retreat located near Pokhara, offering a serene escape surrounded by lush hills and views of the Annapurna range and Seti River valley.',
        image: '/images/divisions/hospitality.webp',
        points: [
          'Rooms with private balconies and mountain or garden views',
          'Full-service spa, infinity pool, and fitness facilities',
          'Destination weddings, corporate events, and family getaways',
        ],
      },
      {
        name: 'Hotel Crowne Imperial',
        tag: '4-star urban hotel, Kathmandu',
        body: 'A 4-star luxury hotel at Ravi Bhawan, Kuleshwor, offering a blend of modern architecture, panoramic city views, and comprehensive hospitality services.',
        image: '/images/divisions/crowne-imperial.webp',
        points: [
          '131 well-appointed rooms and suites',
          'Sky Lounge rooftop bar with 360-degree valley views',
          'Swimming pool, fitness center, spa, and banquet spaces',
        ],
      },
      {
        name: 'Anaki Bar & Lounge',
        tag: 'Premium bar & lounge, Lakeside, Pokhara',
        body: 'A premier nightlife destination in Pokhara, offering a sophisticated blend of high-energy music, craft cocktails, and a modern aesthetic.',
        image: '/images/divisions/anaki.webp',
        points: [
          'Nightly live DJ performances',
          'Signature cocktails, fine spirits, and gourmet appetizers',
          'Dedicated dance floor and VIP seating',
        ],
      },
    ],
  },
  {
    slug: 'banking',
    name: 'Banking',
    accent: 'red',
    image: '/images/divisions/banking.avif',
    eyebrow: 'Financial solutions for growth',
    heading: 'Elevating your finances with proven strategies.',
    summary:
      'Himalaya Organization provides reliable banking and finance services, empowering individuals and businesses across Nepal with integrity at the core.',
    body: 'Our financial services are designed to empower individuals and businesses to make informed decisions and secure their futures. Whether planning for growth, managing investments, or navigating complex financial landscapes, our advisors deliver personalized solutions.',
    cards: [
      {
        title: 'Personal & Business Loans',
        body: 'Competitive interest rates with flexible terms tailored to your financial situation and goals.',
      },
      {
        title: 'Investment Advisory',
        body: 'Expert guidance on savings schemes, deposits, and strategic investment opportunities.',
      },
      {
        title: 'Property & Vehicle Finance',
        body: 'Integrated financing tied to our auto and real estate arms for seamless transactions.',
      },
      {
        title: 'Digital Banking',
        body: 'Secure, quick digital tools for modern banking needs, accessible anytime, anywhere.',
      },
    ],
    closing: {
      title: 'Banking rooted in trust',
      body: 'Complementing our core sectors, our banking division offers accessible financing rooted in integrity and customer trust, with expert advisors, flexible terms, and nationwide accessibility to fuel your success.',
    },
  },
  {
    slug: 'agriculture',
    name: 'Agriculture',
    accent: 'sky',
    image: '/images/divisions/agriculture.avif',
    eyebrow: 'Sustainable farming for tomorrow',
    heading: 'From seeds to supply chains.',
    summary:
      "Himalaya Organization advances Nepal's agriculture with innovative, eco-friendly solutions for food security and rural prosperity.",
    body: "Investing in modern agrotech, we support Nepal's farmers and markets across the entire agricultural value chain. From certified seed supply to irrigation systems and export facilitation, we're with you at every step.",
    cards: [
      {
        title: 'Seeds & Equipment',
        body: 'High-yield seeds, premium fertilizers, and modern farming equipment supply.',
      },
      {
        title: 'Modern Farm Systems',
        body: 'Irrigation systems, greenhouses, and farm mechanization for improved yields.',
      },
      {
        title: 'Organic Training',
        body: 'Organic farming training programs and direct market linkages for farmers.',
      },
      {
        title: 'Agri-Finance & Export',
        body: 'Dedicated agri-business financing and export facilitation support.',
      },
    ],
  },
  {
    slug: 'engineering',
    name: 'Engineering',
    accent: 'amber',
    image: '/images/divisions/engineering.webp',
    eyebrow: 'Precision engineering excellence',
    heading: 'Complex projects, expert solutions.',
    summary:
      "Himalaya Organization's engineering division delivers robust solutions for infrastructure, manufacturing, and beyond, with skilled teams and state-of-the-art technology.",
    body: "Leveraging our cross-sector infrastructure expertise, Himalaya Organization's engineering division tackles complex projects from inception to completion with highly skilled teams and modern equipment.",
    cards: [
      {
        title: 'Civil Construction',
        body: 'Roads, bridges, buildings, and infrastructure projects delivered on time and to specification.',
      },
      {
        title: 'Mechanical & Electrical',
        body: 'Comprehensive mechanical and electrical engineering services for industrial and commercial needs.',
      },
      {
        title: 'Fabrication & Maintenance',
        body: 'Precision fabrication, machinery maintenance, and complete industrial setup services.',
      },
      {
        title: 'Engineering Consulting',
        body: 'Expert consulting for auto, real estate, and agricultural engineering projects.',
      },
    ],
    closing: {
      title: 'Engineering excellence across Nepal',
      body: 'From civil construction to industrial commissioning, our engineering division delivers precision, durability, and innovation for infrastructure projects nationwide.',
    },
  },
  {
    slug: 'livents-studios',
    name: 'Livents Studios',
    accent: 'blue',
    image: '/images/divisions/livents-studios.webp',
    eyebrow: 'First in Nepal',
    heading: 'Elevating production standards.',
    summary:
      "As Nepal's first dedicated vanity service provider, Livents Studios offers premium on-location support for the film and media industry.",
    body: "Livents Cinework Pvt. Ltd is Nepal's first and only dedicated vanity service provider for the film and media industry, setting a new benchmark in on-location production support. Each unit is thoughtfully designed with modern interiors, makeup stations, rest areas, and essential amenities to ensure a seamless working environment even in demanding outdoor locations.",
    cards: [
      {
        title: 'Premium Vanity Vans',
        body: 'Modern interiors with makeup stations and rest areas designed for maximum comfort on set.',
      },
      {
        title: 'Production Support',
        body: 'Reliable, professional solutions for film shoots, commercials, and large-scale events.',
      },
      {
        title: 'Trusted by Iconic Artists',
        body: 'Sonu Nigam, legendary playback singer, and Pratik Kuhad, indie artist, have worked from our vans.',
      },
      {
        title: 'Attention to Detail',
        body: 'Professionalism, reliability, and on-time delivery for production houses, filmmakers, and agencies.',
      },
    ],
    video: '/media/livents.mp4',
    closing: {
      title: 'Ready to elevate your production?',
      body: "Nepal's premier vanity service is one call away.",
    },
  },
]

export function findDivision(slug: string | undefined): Division | undefined {
  return divisions.find((d) => d.slug === slug)
}
