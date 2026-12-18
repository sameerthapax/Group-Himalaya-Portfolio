import { useEffect } from 'react'
import { site } from '@/data/site'

// Where the site lives. Also written into index.html, public/robots.txt and
// scripts/build-sitemap.mjs: change all four when the domain changes.
export const SITE_URL = 'https://group-himalaya-portfolio.vercel.app'

// The picture shown when a link to the site is shared, unless a page gives its
// own. Keep to JPEG or PNG: several link previews do not read WebP or AVIF.
const SHARE_IMAGE = '/og.jpg'

interface Seo {
  // The page's own name; the group's name is added after it. Omit for Home.
  title?: string
  description?: string
  // The page's path, such as /about. The canonical address is built from it.
  path: string
  // A picture for link previews, as a path under public/.
  image?: string
  // True for pages that should stay out of search results.
  hidden?: boolean
}

function tag(selector: string, create: () => HTMLElement): HTMLElement {
  const found = document.head.querySelector<HTMLElement>(selector)
  if (found) return found
  const made = create()
  document.head.append(made)
  return made
}

function meta(key: 'name' | 'property', name: string, content: string): void {
  tag(`meta[${key}="${name}"]`, () => {
    const element = document.createElement('meta')
    element.setAttribute(key, name)
    return element
  }).setAttribute('content', content)
}

// Sets the page's title, description, canonical address and link-preview tags.
// index.html carries Home's values, so a crawler that does not run scripts
// still gets those; this hook replaces them as each page mounts.
export function useSeo({ title, description = site.description, path, image = SHARE_IMAGE, hidden = false }: Seo): void {
  useEffect(() => {
    const full = title ? `${title} | ${site.name}` : `${site.name} | ${site.tagline}`
    const url = SITE_URL + (path === '/' ? '/' : path)
    const picture = SITE_URL + image
    document.title = full
    meta('name', 'description', description)
    meta('name', 'robots', hidden ? 'noindex, follow' : 'index, follow')
    tag('link[rel="canonical"]', () => {
      const element = document.createElement('link')
      element.setAttribute('rel', 'canonical')
      return element
    }).setAttribute('href', url)
    meta('property', 'og:title', full)
    meta('property', 'og:description', description)
    meta('property', 'og:url', url)
    meta('property', 'og:image', picture)
    meta('name', 'twitter:title', full)
    meta('name', 'twitter:description', description)
    meta('name', 'twitter:image', picture)
  }, [title, description, path, image, hidden])
}
