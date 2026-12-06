// Pulls the human-readable text out of the downloaded page bundles in
// reference/source/assets and writes one Markdown file per page to
// reference/content/extracted. Run after collect-site.mjs.
//
//   node scripts/extract-content.mjs
//
// The live site hardcodes its copy as string literals inside minified JSX, so
// this walks every string literal in source order, keeps the ones that read as
// content, and labels each with the property it was assigned to.

import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const REF = path.join(ROOT, 'reference')
const OUT = path.join(REF, 'content', 'extracted')

// output name -> manifest keys whose chunks hold that page's copy
const SOURCES = {
  home: ['resources/js/Pages/HomePage.jsx', '_BusinessFeatures-'],
  about: ['resources/js/Pages/About.jsx'],
  history: ['resources/js/Pages/OrganizationHistory.jsx'],
  'corporate-profile': ['resources/js/Pages/CorporateProfile.jsx'],
  'company-profile': ['resources/js/Pages/CompanyProfile.jsx'],
  chairman: ['resources/js/Pages/ChairmanMessage.jsx'],
  automobile: ['resources/js/Pages/Automobile.jsx'],
  dongfeng: ['resources/js/Pages/Dongfeng.jsx'],
  'force-service': ['resources/js/Pages/ForceService.jsx'],
  realestate: ['resources/js/Pages/RealEstate.jsx'],
  hospitality: ['resources/js/Pages/Hospitality.jsx'],
  banking: ['resources/js/Pages/Banking.jsx'],
  agriculture: ['resources/js/Pages/Agriculture.jsx'],
  engineering: ['resources/js/Pages/Engineering.jsx'],
  livents: ['resources/js/Pages/LiventsStudios.jsx'],
  csr: ['resources/js/Pages/Community.jsx'],
  contact: ['resources/js/Pages/Contact.jsx'],
  career: ['resources/js/Pages/Career.jsx', 'resources/js/Pages/CareerDetail.jsx'],
  blog: ['resources/js/Pages/Blog.jsx', 'resources/js/Pages/BlogDetail.jsx'],
  faq: ['_Faq-'],
  'nav-footer': ['_MainWrapper-'],
  'not-found': ['resources/js/Pages/NotFoundPage.jsx'],
}

// Properties whose values are never copy.
const SKIP_KEYS = new Set([
  'className', 'class', 'style', 'id', 'key', 'type', 'ease', 'start', 'end', 'trigger', 'toggleActions',
  'fontFamily', 'background', 'backgroundImage', 'color', 'viewBox', 'd', 'fill', 'stroke', 'transform',
  'rel', 'target', 'method', 'position', 'display', 'transition', 'boxShadow', 'border', 'filter',
  'strokeLinecap', 'strokeLinejoin', 'objectFit', 'accent', 'bg', 'gradient', 'easing', 'htmlFor', 'role',
  'autoComplete', 'loading', 'xmlns', 'width', 'height', 'minHeight', 'maxWidth', 'fontSize', 'padding', 'margin', 'variant', 'size', 'animation', 'willChange', 'backdropFilter', 'clipPath',
])
// Properties whose values are kept even when they are a single short token.
const LABEL_KEYS = new Set([
  'title', 'label', 'name', 'heading', 'subtitle', 'tag', 'year', 'value', 'stat', 'number', 'question',
  'answer', 'children', 'placeholder', 'badge', 'category', 'location', 'period', 'role', 'eyebrow', 'alt',
  'description', 'desc', 'text', 'content', 'body', 'sub', 'suffix', 'href', 'link', 'url', 'to',
])

function* stringLiterals(src) {
  let i = 0
  let lastKey = null
  while (i < src.length) {
    const ch = src[i]
    if (ch === '`' || ch === '"' || ch === "'") {
      let j = i + 1
      let out = ''
      while (j < src.length && src[j] !== ch) {
        if (src[j] === '\\') {
          const next = src[j + 1]
          out += next === 'n' ? '\n' : next === 't' ? ' ' : next
          j += 2
        } else if (ch === '`' && src[j] === '$' && src[j + 1] === '{') {
          let depth = 1
          let k = j + 2
          while (k < src.length && depth > 0) {
            if (src[k] === '{') depth++
            else if (src[k] === '}') depth--
            k++
          }
          out += src.slice(j, k)
          j = k
        } else {
          out += src[j++]
        }
      }
      // property name directly before the literal, e.g. title:`...`
      const before = src.slice(Math.max(0, i - 40), i)
      const m = before.match(/([A-Za-z_$][\w$]*)\s*:\s*\[?\s*$/)
      yield { value: out, key: m ? m[1] : lastKey && /[,[]\s*$/.test(before) ? lastKey : null }
      if (m) lastKey = m[1]
      i = j + 1
    } else {
      i++
    }
  }
}

const TAILWIND = /(^|\s)(flex|grid|hidden|block|absolute|relative|fixed|sticky|w-|h-|p[xytblr]?-|m[xytblr]?-|text-|bg-|font-|rounded|border|items-|justify-|gap-|z-|top-|left-|right-|bottom-|inset-|overflow-|opacity-|transition|duration-|ease-|group|hover:|md:|lg:|sm:|xl:|max-w-|min-h-|object-|leading-|tracking-|shadow|cursor-|space-[xy]-|col-span|translate|scale-|pointer-events)/

function isContent({ value, key }) {
  const v = value.trim()
  if (!v) return false
  if (key && SKIP_KEYS.has(key)) return false
  if (/^(\.{0,2}\/|#[0-9a-fA-F]{3,8}$|rgba?\(|linear-gradient|radial-gradient|cubic-bezier|M\d|data:)/.test(v)) {
    return /^\/[a-z-]*$/.test(v) && key === 'href' // keep internal links only
  }
  if (/cubic-bezier|rgba?\(|^calc\(|^\((min|max)-width|^\d+(px)? \d|^[a-z-]+ [\d.]+s\b|^(inset )?\d+(px)? /.test(v)) return false // CSS values
  if (/^https?:\/\//.test(v)) return true
  if (/^(mailto:|tel:)/.test(v)) return true
  if (v.includes('${') && !/\s/.test(v.replace(/\$\{[^}]*\}/g, ''))) return false
  if (TAILWIND.test(v) && !/[.!?,]/.test(v)) return false
  if (/^[a-z][a-zA-Z0-9]*$/.test(v) && !(key && LABEL_KEYS.has(key) && key !== 'children')) return false // identifiers
  if (/^[a-z]+(-[a-z0-9]+)+$/.test(v)) return false // kebab tokens
  if (/^[\d.]+(px|rem|em|%|s|ms|vh|vw|deg)?( [\d.]+(px|rem|em|%)?)*$/.test(v) && key !== 'year' && key !== 'value') return false
  if (/^(div|span|section|h[1-6]|p|a|img|button|ul|li|svg|path|nav|footer|header|main|article|input|textarea|form|label|video|source|iframe|br|strong|em)$/.test(v)) return false
  if (/^(use strict|power\d|none|auto|center|top|bottom|left|right|play none)/.test(v) && v.length < 30) return false
  if (!/\s/.test(v) && v.length < 3 && !/\d/.test(v)) return false
  if (!/\s/.test(v) && !(key && LABEL_KEYS.has(key))) return /^[A-Z]/.test(v) && v.length > 3 && !/[_=]/.test(v)
  return true
}

const clean = (s) => s.replace(/\u2014/g, ' - ').replace(/\s+/g, ' ').trim()

const manifest = JSON.parse(await readFile(path.join(REF, 'manifest.json'), 'utf8'))
const fileFor = (key) => {
  const full = key.endsWith('-') ? Object.keys(manifest).find((k) => k.startsWith(key)) : key
  return full && manifest[full] ? manifest[full].file : null
}

await mkdir(OUT, { recursive: true })
const summary = []

for (const [name, keys] of Object.entries(SOURCES)) {
  const lines = []
  const files = []
  const seen = new Set()
  for (const key of keys) {
    const file = fileFor(key)
    if (!file) continue
    files.push(file)
    const src = await readFile(path.join(REF, 'source', file), 'utf8')
    for (const lit of stringLiterals(src)) {
      if (!isContent(lit)) continue
      const text = clean(lit.value)
      const id = `${lit.key}|${text}`
      if (!lit.key && seen.has(id)) continue // repeated JSX text; labeled data rows are kept
      seen.add(id)
      const label = lit.key && lit.key !== 'children' ? `**${lit.key}:** ` : ''
      lines.push(`- ${label}${text}`)
    }
  }
  const header = [
    `# ${name}`,
    '',
    `Extracted from ${files.map((f) => `\`source/${f}\``).join(', ')} by \`scripts/extract-content.mjs\`.`,
    'Strings appear in source order, labeled with the property they were assigned to.',
    '',
  ]
  await writeFile(path.join(OUT, `${name}.md`), [...header, ...lines, ''].join('\n'))
  summary.push(`${name}: ${lines.length} strings`)
}

// ---------------------------------------------------------------- press entries (structured)
{
  const file = fileFor('_NewsArticle-')
  const src = await readFile(path.join(REF, 'source', file), 'utf8')
  const entries = []
  const pattern = /\{id:(\d+),title:`((?:[^`\\]|\\.)*)`,description:`((?:[^`\\]|\\.)*)`,link:`((?:[^`\\]|\\.)*)`,image:(\w+)\}/g
  const imageVars = Object.fromEntries(
    [...src.matchAll(/(\w+)=`\/build\/assets\/([^`]+)`/g)].map((m) => [m[1], m[2]]),
  )
  for (const m of src.matchAll(pattern)) {
    entries.push({ id: Number(m[1]), title: clean(m[2]), description: clean(m[3]), link: m[4], image: imageVars[m[5]] ?? null })
  }
  await writeFile(path.join(REF, 'content', 'press.json'), JSON.stringify(entries, null, 2) + '\n')
  const md = ['# Press', '', `${entries.length} entries from \`source/${file}\`, in the order the site lists them.`, '']
  for (const e of entries) md.push(`## ${e.title}`, '', e.description, '', `- Link: ${e.link}`, `- Image (built name): ${e.image}`, `- id: ${e.id}`, '')
  await writeFile(path.join(REF, 'content', 'press.md'), md.join('\n'))
  summary.push(`press: ${entries.length} entries`)
}

// ---------------------------------------------------------------- blog posts
{
  const blogs = JSON.parse(await readFile(path.join(REF, 'blog', 'blogs.json'), 'utf8'))
  const list = Array.isArray(blogs) ? blogs : (blogs.data ?? [])
  const md = ['# Blog posts', '', `${list.length} posts from \`blog/blogs.json\`. Body HTML is in that file.`, '']
  for (const b of list) {
    md.push(`## ${clean(b.title)}`, '', `- slug: ${b.slug}`, `- status: ${b.status}`, `- created: ${b.created_at}`, `- image: blog/images/${path.basename(b.image ?? '')}`, `- meta description: ${clean(b.meta_description ?? '')}`, '')
  }
  await writeFile(path.join(REF, 'content', 'blog-posts.md'), md.join('\n'))
  summary.push(`blog: ${list.length} posts`)
}

console.log(summary.join('\n'))
