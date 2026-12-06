// Downloads the public content of grouphimalaya.com into reference/.
// GET only, sequential, public pages and static files only. Re-runnable:
// files already on disk are not fetched again.
//
//   node scripts/collect-site.mjs

import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ORIGIN = 'https://www.grouphimalaya.com'
const STORAGE_ORIGIN = 'https://grouphimalaya.com/storage/app/public'
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, 'reference')
const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
const DELAY_MS = 200

// Public routes of the live site: [route, local name, Inertia page component]
const PAGES = [
  ['/', 'home', 'HomePage'],
  ['/about', 'about', 'About'],
  ['/organization-history', 'history', 'OrganizationHistory'],
  ['/corporate-profile', 'corporate-profile', 'CorporateProfile'],
  ['/company-profile', 'company-profile', 'CompanyProfile'],
  ['/message-from-chairman', 'chairman', 'ChairmanMessage'],
  ['/automobile', 'automobile', 'Automobile'],
  ['/dongfengyunnan', 'dongfeng', 'Dongfeng'],
  ['/force-service', 'force-service', 'ForceService'],
  ['/realestate', 'realestate', 'RealEstate'],
  ['/hospitality', 'hospitality', 'Hospitality'],
  ['/banking', 'banking', 'Banking'],
  ['/agriculture', 'agriculture', 'Agriculture'],
  ['/engineering', 'engineering', 'Engineering'],
  ['/livents-studios', 'livents', 'LiventsStudios'],
  ['/community', 'csr', 'Community'],
  ['/blog', 'blog', 'Blog'],
  ['/career', 'career', 'Career'],
  ['/contact', 'contact', 'Contact'],
]

// Shared chunks whose images belong to a named area rather than to the page importing them.
const SHARED_CHUNKS = {
  '_MainWrapper-': 'layout',
  '_NewsArticle-': 'press',
  '_Faq-': 'faq',
  '_AppLayout-': 'admin',
  '_GuestLayout-': 'admin',
  '_ApplicationLogo-': 'admin',
  'resources/js/app.jsx': 'layout',
}

// Files served under /images that the build manifest does not list.
const EXTRA_IMAGES = ['HO CORPORATE PROFILE.pdf', 'agriculture.avif', 'realestate.avif']

const NAME_GROUPS = [
  [/^(logo|logo2|logobgremoved|himal-Photoroom)\./, 'logos'],
  [/^(force_motors_logo|ford_logo|2logo|maxus_black|mountain_glory_logo|kal|DongfengYunnanLogo|Dongfeng Yunnan Log|livents_logo)\./, 'partners'],
  [/^(icon_support|writingboard|mappin|earth|knowledge|expansion|community|homes|landscape|loan|seed|mechanical|advisory)\.(png|webp)$/, 'icons'],
  [/^small_icon_/, 'icons'],
  [/^(news_|newsimage)/, 'press'],
  [/^csr\d/, 'csr'],
  [/^livents_/, 'livents'],
]

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex')
const rel = (p) => path.relative(OUT, p).split(path.sep).join('/')

const inventory = []
const failures = []
let fetched = 0
let skipped = 0

let previous = new Map()
try {
  const old = JSON.parse(await readFile(path.join(OUT, 'inventory.json'), 'utf8'))
  previous = new Map(old.files.map((f) => [f.path, f]))
} catch {
  // first run
}

async function get(url) {
  let lastError
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, redirect: 'follow' })
      await sleep(DELAY_MS)
      if (res.ok) return res
      lastError = new Error(`HTTP ${res.status}`)
      if (res.status < 500) break
    } catch (err) {
      lastError = err
    }
    await sleep(1000 * attempt)
  }
  throw lastError
}

// Fetches url to localPath unless it is already on disk. Returns the file bytes, or null on failure.
async function save(url, localPath, extra = {}) {
  const relPath = rel(localPath)
  let buf
  let contentType
  let sizeMismatch = false
  if (existsSync(localPath)) {
    buf = await readFile(localPath)
    contentType = previous.get(relPath)?.contentType ?? null
    skipped++
  } else {
    try {
      const res = await get(url)
      buf = Buffer.from(await res.arrayBuffer())
      contentType = res.headers.get('content-type')
      const declared = res.headers.get('content-length')
      const encoded = res.headers.get('content-encoding')
      if (declared && !encoded && Number(declared) !== buf.length) sizeMismatch = true
      await mkdir(path.dirname(localPath), { recursive: true })
      await writeFile(localPath, buf)
      fetched++
      process.stdout.write(`  ${relPath} (${buf.length} bytes)\n`)
    } catch (err) {
      failures.push({ url, path: relPath, error: String(err.message ?? err) })
      process.stdout.write(`  FAILED ${url}: ${err.message ?? err}\n`)
      return null
    }
  }
  if (sizeMismatch) failures.push({ url, path: relPath, error: 'size differs from content-length' })
  inventory.push({ url, path: relPath, bytes: buf.length, contentType, sha256: sha256(buf), ...extra })
  return buf
}

const imageUrl = (name) => `${ORIGIN}/images/${encodeURIComponent(name)}`

function groupFor(name, usedBy) {
  const ext = path.extname(name).toLowerCase()
  if (ext === '.mp4' || ext === '.webm') return 'videos'
  if (ext === '.pdf') return 'docs'
  for (const [pattern, group] of NAME_GROUPS) if (pattern.test(name)) return `images/${group}`
  const pages = usedBy.filter((u) => u !== 'layout' && u !== 'admin')
  if (pages.length === 1) return `images/${pages[0]}`
  if (pages.length > 1) return 'images/shared'
  return 'images/misc'
}

// ---------------------------------------------------------------- manifest
console.log('Manifest')
const manifestBuf = await save(`${ORIGIN}/build/manifest.json`, path.join(OUT, 'manifest.json'), { kind: 'manifest' })
if (!manifestBuf) throw new Error('Cannot continue without the build manifest')
const manifest = JSON.parse(manifestBuf.toString('utf8'))

// ---------------------------------------------------------------- bundles
console.log('Bundles')
const bundleFiles = new Set()
for (const entry of Object.values(manifest)) {
  if (/\.(js|css)$/.test(entry.file)) bundleFiles.add(entry.file)
  for (const css of entry.css ?? []) bundleFiles.add(css)
}
const bundleText = new Map()
for (const file of [...bundleFiles].sort()) {
  const buf = await save(`${ORIGIN}/build/${file}`, path.join(OUT, 'source', file), { kind: 'bundle' })
  if (buf) bundleText.set(file, buf.toString('utf8'))
}

// ---------------------------------------------------------------- page HTML
console.log('Pages')
for (const [route, name] of PAGES) {
  await save(`${ORIGIN}${route}`, path.join(OUT, 'source', 'pages', `${name}.html`), { kind: 'page', route })
}

// ---------------------------------------------------------------- which page uses which media
const media = Object.entries(manifest)
  .filter(([key]) => key.startsWith('public/images/'))
  .map(([key, entry]) => ({ name: key.slice('public/images/'.length), built: entry.file }))

function mediaInChunk(key) {
  const entry = manifest[key]
  if (!entry) return []
  const text = bundleText.get(entry.file) ?? ''
  const listed = new Set(entry.assets ?? [])
  return media.filter((m) => listed.has(m.built) || text.includes(path.basename(m.built)))
}

const usedBy = new Map(media.map((m) => [m.name, new Set()]))
const mark = (key, label) => mediaInChunk(key).forEach((m) => usedBy.get(m.name).add(label))

for (const [key, entry] of Object.entries(manifest)) {
  const shared = Object.entries(SHARED_CHUNKS).find(([prefix]) => key.startsWith(prefix))
  if (shared) mark(key, shared[1])
  if (!key.startsWith('resources/js/Pages/')) continue
  const component = path.basename(key, '.jsx')
  const page = PAGES.find(([, , c]) => c === component)
  const label = page ? page[1] : component === 'NotFoundPage' ? 'not-found' : null
  if (!label) continue
  mark(key, label)
  for (const imported of entry.imports ?? []) {
    if (Object.keys(SHARED_CHUNKS).some((prefix) => imported.startsWith(prefix))) continue
    mark(imported, label)
  }
}

// ---------------------------------------------------------------- media
console.log('Media')
for (const m of media.sort((a, b) => a.name.localeCompare(b.name))) {
  const pages = [...usedBy.get(m.name)].sort()
  await save(imageUrl(m.name), path.join(OUT, groupFor(m.name, pages), m.name), {
    kind: 'media',
    builtAs: m.built,
    usedBy: pages,
  })
}
for (const name of EXTRA_IMAGES) {
  const pages = name.endsWith('.pdf') ? ['company-profile'] : []
  await save(imageUrl(name), path.join(OUT, groupFor(name, pages), name), { kind: 'media', usedBy: pages })
}

// ---------------------------------------------------------------- blog and careers
console.log('Blog and careers')
const blogsBuf = await save(`${ORIGIN}/blogs`, path.join(OUT, 'blog', 'blogs.json'), { kind: 'data' })
if (blogsBuf) {
  let blogs = []
  try {
    const parsed = JSON.parse(blogsBuf.toString('utf8'))
    blogs = Array.isArray(parsed) ? parsed : (parsed.data ?? [])
  } catch {
    failures.push({ url: `${ORIGIN}/blogs`, path: 'blog/blogs.json', error: 'not JSON' })
  }
  for (const blog of blogs) {
    if (blog.image) {
      await save(`${STORAGE_ORIGIN}/${blog.image}`, path.join(OUT, 'blog', 'images', path.basename(blog.image)), {
        kind: 'media',
        usedBy: ['blog'],
        blogSlug: blog.slug,
        blogStatus: blog.status,
      })
    }
  }
}
await save(`${ORIGIN}/careers`, path.join(OUT, 'blog', 'careers.json'), { kind: 'data' })

// ---------------------------------------------------------------- inventory
const byKind = {}
for (const f of inventory) {
  byKind[f.kind] ??= { files: 0, bytes: 0 }
  byKind[f.kind].files++
  byKind[f.kind].bytes += f.bytes
}
const totalBytes = inventory.reduce((sum, f) => sum + f.bytes, 0)
await writeFile(
  path.join(OUT, 'inventory.json'),
  JSON.stringify(
    {
      source: ORIGIN,
      collectedAt: new Date().toISOString(),
      totals: { files: inventory.length, bytes: totalBytes, byKind },
      failures,
      files: inventory,
    },
    null,
    2,
  ) + '\n',
)

console.log(`\n${inventory.length} files, ${(totalBytes / 1048576).toFixed(1)} MiB`)
console.log(`fetched ${fetched}, already on disk ${skipped}, failures ${failures.length}`)
for (const [kind, t] of Object.entries(byKind)) console.log(`  ${kind}: ${t.files} files, ${(t.bytes / 1048576).toFixed(1)} MiB`)
for (const f of failures) console.log(`  FAILED ${f.url}: ${f.error}`)
process.exitCode = failures.length ? 1 : 0
