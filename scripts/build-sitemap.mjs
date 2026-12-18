// Writes public/sitemap.xml: the fixed pages plus one entry per business in
// src/data/divisions.ts. Runs before every build (see "prebuild" in package.json).
import { readFileSync, writeFileSync } from 'node:fs'

// Keep in step with SITE_URL in src/lib/seo.ts.
const SITE_URL = 'https://group-himalaya-portfolio.vercel.app'

const root = new URL('..', import.meta.url)
const divisions = readFileSync(new URL('src/data/divisions.ts', root), 'utf8')
const slugs = [...divisions.matchAll(/^ {4}slug: '([^']+)'/gm)].map((match) => match[1])
if (!slugs.length) throw new Error('No business slugs found in src/data/divisions.ts')

const pages = [
  { path: '/', priority: '1.0' },
  { path: '/about', priority: '0.8' },
  ...slugs.map((slug) => ({ path: `/business/${slug}`, priority: '0.8' })),
  { path: '/community', priority: '0.6' },
  { path: '/contact', priority: '0.6' },
]

const today = new Date().toISOString().slice(0, 10)
const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...pages.map(({ path, priority }) => `  <url><loc>${SITE_URL}${path}</loc><lastmod>${today}</lastmod><priority>${priority}</priority></url>`),
  '</urlset>',
  '',
].join('\n')

writeFileSync(new URL('public/sitemap.xml', root), xml)
console.log(`sitemap.xml: ${pages.length} pages`)
