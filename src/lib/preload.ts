// Everything the first minute of browsing needs, fetched while the intro plays
// so scrolling and page changes never wait on the network.
import { divisions } from '@/data/divisions'
import { giving, moments } from '@/data/home'
import { DETAIL_IMAGE, HEIGHT_IMAGE, RELIEF_IMAGE, SHADE_IMAGE } from '@/three/range/terrain'

// Route chunks. routes.tsx loads pages through these, so a preloaded page is
// already in the module cache when its route is visited.
export const pages = {
  home: () => import('@/pages/Home/Home'),
  about: () => import('@/pages/About/About'),
  division: () => import('@/pages/Division/Division'),
  community: () => import('@/pages/Community/Community'),
  contact: () => import('@/pages/Contact/Contact'),
  notFound: () => import('@/pages/NotFound/NotFound'),
}

// The hero's 3D range: three.js and the scene in their own chunk.
export const loadRange = () => import('@/three/range/scene')

const images = [
  ...new Set([
    ...divisions.map((division) => division.image),
    ...moments.items.map((item) => item.image),
    ...giving.images,
    '/images/about/chairman.webp',
    HEIGHT_IMAGE,
    SHADE_IMAGE,
    RELIEF_IMAGE,
    DETAIL_IMAGE,
  ]),
]

function loadImage(src: string): Promise<void> {
  const img = new Image()
  img.src = src
  // decode() resolves once the image is ready to paint, not just downloaded.
  return img.decode().catch(() => undefined)
}

const MAX_WAIT_MS = 8000

// Resolves when fonts, page chunks, and home-page images are ready, or after
// MAX_WAIT_MS on a slow connection. Reports progress as a 0 to 1 fraction.
export function preloadSite(onProgress: (fraction: number) => void): Promise<void> {
  const tasks: Promise<unknown>[] = [
    document.fonts.ready,
    ...Object.values(pages).map((load) => load().catch(() => undefined)),
    loadRange().catch(() => undefined),
    ...images.map(loadImage),
  ]
  let finished = 0
  tasks.forEach((task) => {
    void task.then(() => onProgress(++finished / tasks.length))
  })
  const timeout = new Promise<void>((resolve) => setTimeout(resolve, MAX_WAIT_MS))
  return Promise.race([Promise.all(tasks).then(() => undefined), timeout]).then(() => onProgress(1))
}
