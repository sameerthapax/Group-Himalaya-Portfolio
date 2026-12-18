// Runs after every build (see "postbuild" in package.json). The site is drawn in
// the browser, so the one index.html that Vite builds says nothing about any
// particular page. This writes one HTML file per page into dist/, each the
// same app shell with two things added:
//   - that page's own title, description, canonical address and link-preview
//     tags in the <head>, so a shared link shows the right page even to
//     services that do not run scripts;
//   - the page's words (headings, paragraphs, links) in a <noscript> block, so
//     a reader without scripts gets the content. With scripts the app takes
//     over as before and the block is never shown.
// It also writes dist/404.html, which the host serves with a real 404 status.
// The words come from src/data, loaded through Vite so the TypeScript and the
// "@/" paths resolve.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const root = new URL('..', import.meta.url)
const dist = new URL('dist/', root)

const vite = await createServer({ root: fileURLToPath(root), server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const load = (file) => vite.ssrLoadModule(`/src/${file}`)
const { SITE_URL } = await load('lib/seo.ts')
const { site, stats } = await load('data/site.ts')
const { divisions } = await load('data/divisions.ts')
const { about, chairman, milestones } = await load('data/about.ts')
const { community, initiatives } = await load('data/community.ts')
const { statement, flagship, launching } = await load('data/home.ts')
await vite.close()

const escape = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const h1 = (text) => `<h1>${escape(text)}</h1>`
const h2 = (text) => `<h2>${escape(text)}</h2>`
const h3 = (text) => `<h3>${escape(text)}</h3>`
const p = (text) => (text ? `<p>${escape(text)}</p>` : '')
const link = (to, text) => `<a href="${to}">${escape(text)}</a>`
const list = (items) => `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>`

const menu = `<nav>${list([link('/', 'Home'), link('/about', 'About'), ...divisions.map((d) => link(`/business/${d.slug}`, d.name)), link('/community', 'Community'), link('/contact', 'Contact')])}</nav>`
const reach = `<address>${escape(site.name)}, ${escape(site.address)}. Phone ${escape(site.phone)}. Email ${escape(site.email)}. ${escape(site.hours)}.</address>`

const pages = [
  {
    path: '/',
    body: [
      h1(`${site.name}: ${site.tagline}`),
      p(statement.text),
      list(stats.map((stat) => escape(`${stat.prefix ?? ''}${stat.value}${stat.suffix ?? ''} ${stat.label}`))),
      h2('Our businesses'),
      list(divisions.map((d) => `${link(`/business/${d.slug}`, d.name)}: ${escape(d.summary)}`)),
      h2(flagship.title),
      p(flagship.body),
      ...flagship.items.map((item) => h3(item.title) + p(item.body)),
      h2(launching.lines.join(' ')),
      p(launching.body),
      ...launching.items.map((item) => h3(item.title) + p(item.body)),
    ],
  },
  {
    path: '/about',
    title: 'About',
    description: about.legacy,
    body: [
      h1(`About ${site.name}`),
      p(about.intro),
      p(about.legacy),
      h2(about.originTitle),
      ...about.origin.map(p),
      h2(about.beganTitle),
      p(about.began),
      h2(about.vision.title),
      p(about.vision.body),
      h2(about.mission.title),
      p(about.mission.body),
      h2('Values'),
      list(about.values.map((value) => escape(`${value.title}: ${value.body}`))),
      h2('Journey'),
      ...milestones.map((m) => h3(`${m.year}: ${m.title}`) + p(m.body)),
      p(`${chairman.name}, ${chairman.role}`),
    ],
  },
  ...divisions.map((d) => ({
    path: `/business/${d.slug}`,
    title: d.name,
    description: d.summary,
    body: [
      h1(`${d.name}: ${d.heading}`),
      p(d.summary),
      p(d.body),
      h2('What we do'),
      ...d.cards.map((card) => h3(card.title) + p(card.body)),
      ...(d.showcase ? [h2(d.showcaseTitle ?? d.name), ...d.showcase.map((item) => h3(item.name) + p(item.tag) + p(item.body) + (item.points ? list(item.points.map(escape)) : ''))] : []),
      ...(d.downloads ? [h2('Brochures'), list(d.downloads.map((file) => `${link(file.href, file.label)}: ${escape(file.note)}`))] : []),
      ...(d.closing ? [h2(d.closing.title), p(d.closing.body)] : []),
    ],
  })),
  {
    path: '/community',
    title: 'Community',
    description: community.lead,
    body: [h1(community.heading), p(community.lead), p(community.body), ...initiatives.map((item) => h2(item.title) + p(item.tag) + p(item.body))],
  },
  {
    path: '/contact',
    title: 'Contact',
    description: `Reach ${site.name} in ${site.city}, Nepal. Phone ${site.phone}, email ${site.email}. ${site.hours}.`,
    body: [h1(`Contact ${site.name}`)],
  },
]

const shell = readFileSync(new URL('index.html', dist), 'utf8')

// Replaces the content of one tag in the shell; fails loudly if the tag has gone.
function set(html, pattern, value) {
  if (!pattern.test(html)) throw new Error(`prerender: ${pattern} not found in dist/index.html`)
  return html.replace(pattern, (_, before, after) => before + value + after)
}
const metaTag = (key, name) => new RegExp(`(<meta\\s+${key}="${name}"\\s+content=")[^"]*(")`)

function render({ path, title, description = site.description, body, hidden = false }) {
  const full = escape(title ? `${title} | ${site.name}` : `${site.name} | ${site.tagline}`)
  const url = SITE_URL + path
  const words = escape(description)
  let html = shell
  html = set(html, /(<title>)[^<]*(<\/title>)/, full)
  html = set(html, metaTag('name', 'description'), words)
  html = set(html, metaTag('name', 'robots'), hidden ? 'noindex, follow' : 'index, follow')
  html = set(html, /(<link\s+rel="canonical"\s+href=")[^"]*(")/, url)
  html = set(html, metaTag('property', 'og:title'), full)
  html = set(html, metaTag('property', 'og:description'), words)
  html = set(html, metaTag('property', 'og:url'), url)
  html = set(html, metaTag('name', 'twitter:title'), full)
  html = set(html, metaTag('name', 'twitter:description'), words)
  return set(html, /(<div id="root"><\/div>)()/, `\n    <noscript>\n      <main>${body.join('')}</main>\n      ${menu}\n      ${reach}\n    </noscript>`)
}

for (const page of pages) {
  // "/" is index.html; "/about" is about.html, served at /about (cleanUrls in vercel.json).
  const file = new URL(page.path === '/' ? 'index.html' : `${page.path.slice(1)}.html`, dist)
  mkdirSync(dirname(fileURLToPath(file)), { recursive: true })
  writeFileSync(file, render(page))
}
writeFileSync(new URL('404.html', dist), render({ path: '/404', title: 'Page not found', hidden: true, body: [h1('Page not found'), p('This page does not exist.')] }))
console.log(`prerender: ${pages.length} pages and 404.html`)
