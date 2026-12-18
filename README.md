# Group-Himalaya-Portfolio

Website for Himalaya Organization.

## Stack

Vite 7, React 19, TypeScript (strict), React Router 7, GSAP with `@gsap/react`, Lenis, three.js. WebGL
scenes live in `src/three/`.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run lint` | ESLint |
| `npm run preview` | Serve the production build |
| `npm run collect` | Re-download the current site into `reference/` (skips files already there) |
| `node scripts/extract-content.mjs` | Rebuild the extracted text in `reference/content/` |
| `node scripts/build-nepal.mjs` | Rebake the intro's map of Nepal: border paths and relief image (needs `cwebp`) |
| `node scripts/build-terrain.mjs` | Rebake the hero's mountain range into `public/images/terrain/` (needs `cwebp`) |

Node 22.12 or newer.

## Layout

```
index.html
public/                 assets the site serves: images/ media/ fonts/ docs/ (lowercase, created as needed)
reference/              untouched copy of the current site's assets and text; see reference/README.md
scripts/                collect-site.mjs, extract-content.mjs, build-terrain.mjs, build-nepal.mjs
src/
  main.tsx              mounts the router
  routes.tsx            route table, one line per route, pages lazy-loaded
  App.tsx               root layout: Intro, Transition, Header, <Outlet/>, Footer, smooth scroll, scroll reset per page
  lib/gsap.ts           the only place GSAP plugins are registered
  lib/lenis.ts          smooth-scroll singleton tied to the GSAP ticker, named scroll locks, scrollToTarget
  lib/curtain.ts        lets page entrances wait for the intro or transition curtain to lift
  lib/flight.ts         how far the hero's camera still has to fly in, set by the intro
  lib/preload.ts        route chunks, fonts, and home images fetched while the intro plays
  hooks/                useLenis, useMediaQuery, useScrollReveal
  styles/               tokens.css (variables), fonts.css, global.css (reset, base, shared primitives)
  data/                 typed content: site.ts, home.ts, divisions.ts, about.ts, community.ts, types.ts
  three/range/          the hero's 3D mountain range: terrain.ts (world, camera framing), scene.ts (three.js),
                        roads.ts (mountain roads found on the terrain), vehicles.ts (the group's vehicles, built from boxes)
  components/           shared UI: Intro, Transition, Header, Footer, Logo, Range, Peaks, PageHero, SplitText, LitText,
                        Blinds, Wipe, NepalMap, StatRow, Arrow
  sections/             scroll scenes: Hero, Statement, Lens (Ventures with reduced motion), Moments, Chairman, Giving, Partners, Journey
  pages/                Home, About, Division, Community, Contact, NotFound
```

## Routes

`/`, `/about` (with `#journey` and `#chairman`), `/business/:slug`, `/community`, `/contact`. Anything else
renders NotFound.

## Conventions

- One folder per component, section, or page: `Name/Name.tsx` + `Name.module.css`. Default export, no index
  files.
- Styling is CSS Modules. `src/styles/` holds tokens, fonts, base rules, and the few shared primitives. Use the variables in
  `tokens.css` instead of raw values.
- Import `gsap`, `ScrollTrigger`, and `useGSAP` from `@/lib/gsap`, never from `gsap` directly.
- Animate with `useGSAP(() => { ... }, { scope: ref })` and refs or scoped selectors. No
  `document.querySelector`. `src/sections/Hero/Hero.tsx` shows the pattern.
- Wrap motion in `gsap.matchMedia(root)` so `prefers-reduced-motion` is respected. Pass the scope ref:
  selectors inside `matchMedia().add()` are not scoped by `useGSAP` and will otherwise match other components.
- Simple scroll reveals are declarative. Call `useScrollReveal(ref)` in the page and mark elements with
  `data-reveal`, `data-reveal-stagger`, `data-clip`, or `data-parallax`.
- Shared primitives live in `global.css`: `.container`, `.eyebrow`, `.display`, `.serif`, `.btn`,
  `.btn--solid`. `global.css` is imported before the router in `main.tsx` so module styles can override them.
- Type is one family, Hanken Grotesk, for headings, body, and labels (`--font-sans`; `--font-display` points
  at it). Source Serif 4 (`--font-serif`) is for quoted speech only. Headings carry no italic or colored
  accent words. Buttons are plain rectangles: outline by default, filled with `.btn--solid`. Text links are
  an underlined label followed by an arrow. The logo colors are for small marks, not for text.
- Do not use ScrollTrigger `containerAnimation` or rely on scroll position at mount. Pages are remounted on
  navigation and `ScrollReset` in `App.tsx` returns to the top before a page builds its triggers.
- Copy lives in `src/data/` as typed objects, not inline in components.
- Below its hero, Home is told in pictures: one image, a few words at most. Picture choices, crops, and
  lines are in `src/data/home.ts`. Photos there only fade and rise in; nothing is animated by the scroll
  itself (no parallax, no clip reveals, no pinning), which keeps scrolling smooth.
- `Lens` is the one held scene on Home, and it is on black: each business photograph covers the whole
  screen. The scroll moves them directly, with no snapping: the photograph on screen drifts upward while
  the next one slides up over it, led by a short black tab with its number and name, so the edge between
  the two is stepped. On a phone the panel is black and each photograph sits whole across the width in
  one 4:3 frame above its name, under its number set large. `Lens` also turns the page around it black as it arrives and
  back to paper as it leaves, through `--scene-bg` and `--scene-fg` on `<html>`, which `Statement` and
  `Moments` are painted with. `ventures.details` in `data/home.ts` is no longer read.
- `Flagship` (the automotive business in three cards, after `Lens`) and `Launching` (the new corporate
  office and Maxus showroom, on a dark band after `Moments`) carry over two parts of the old home page.
  Their copy is in `data/home.ts`; the two renderings are in `public/images/home/`.
- Search engines: `src/lib/seo.ts` (`useSeo`) gives each page its own title, description, canonical address
  and link-preview tags; `index.html` carries Home's values and the Organization structured data.
  `public/robots.txt` points at `public/sitemap.xml`, which `scripts/build-sitemap.mjs` rewrites before every
  build. After every build `scripts/prerender.mjs` writes one HTML file per page into `dist/` (the same app
  shell with that page's own head tags, and its words in a `<noscript>` block) plus `404.html`, so link
  previews and readers without scripts get the right page; `vercel.json` serves them with `cleanUrls` and
  no longer rewrites every path to `index.html`. The domain is written in four places (listed at the top of `seo.ts`); change all four together.
- Home is a light page. `Hero` sets `data-tone="light"` on `<html>` while the 3D range is in use, and the
  header reads it to set itself in ink on paper (`Header.module.css`). The footer stays dark. The hero's
  scroll cue is an altimeter: it starts at 8,091 m and its reading and marker fall as the hero scrolls away.
- The Home hero's backdrop is `Range`: a 3D Himalayan range with one great pyramid of a mountain at its
  middle, drawn as an ink wash on the page's paper (`PAPER` in `three/range/scene.ts` must match
  `--color-snow`). The four summits take a thin wash of the logo's colors where the pointer rests, and the
  vehicles are the only thing in full color. The intro's map is still drawn on the dark: `Range` fades a dark
  layer out from under the canvas as the camera comes down. The terrain is baked by `scripts/build-terrain.mjs`
  (one pyramid with long ridges and two lower shoulders, ridged noise, simulated erosion) into a height image and a shading image; the scene
  only draws while the hero is on screen. `three/range/terrain.ts` mirrors the script's world numbers.
  Without WebGL the hero falls back to `Peaks`, the flat logo artwork that inner pages use.
- The intro hands over through a map, as camera moves and not cuts. In the overlay, the logo bends into
  the stretch of Nepal's border over Mustang and the line runs on around the country while the view
  pulls back to all of Nepal in relief. The 3D scene (`Range`) holds that same map as a flat ground under
  its terrain, with the terrain's middle on the Annapurna range. While both show the whole country from
  straight above (a long lens, so the 3D view is flat and to scale), the overlay fades over an identical
  picture, and the scene's camera flies down the map onto the range, tipping from overhead to level so
  the mountains stand up in 3D on the way. Everything on the overlay's map is also in the scene (relief,
  border line, the terrain's flat picture), and Pokhara's label is a DOM element placed through
  `flight.place`, so nothing changes at the handover. `lib/flight.ts` carries the view and the progress from
  `Intro` to `Range`. The flat "map look" of the terrain is written three times and must stay in step:
  `build-terrain.mjs` (which bakes `intro/massif.webp`, the terrain's picture on the overlay's map), the
  `MAP` part of the terrain shader in `three/range/scene.ts`, and the tones in `build-nepal.mjs`.
  `scripts/build-nepal.mjs` bakes the border, the corner lengths, the relief image, and a finer relief of
  the ground around Annapurna into `components/Intro/nepal.ts` and `public/images/intro/`. Sources are
  cached in `reference/geo/`: outline from Natural Earth, elevation from the Terrarium tiles (Mapzen,
  AWS Open Data).
- Inner pages are picture-led too, and each has its own motion, written in the page's `useGSAP`:
  About deals its origin photographs in like prints, opens the first store from a framed window, and
  raises four peaks for its pillars; Division is a light page set like a printed profile (its own top block, not `PageHero`), with only
  the quiet moves from `useScrollReveal`: text rises, rules draw, photographs wipe open and drift; Community has a running band of causes and sideways wipes; Contact draws the map of
  Nepal and drops a pin on Pokhara. Shared pieces: `LitText` (words light up with the scroll), `Blinds`
  (shutter reveal), `Wipe` (sideways reveal), `NepalMap` (the intro's map on a page). These reveals move
  cover layers with `transform`; prefer them to `data-clip`, which animates `clip-path`.
- `@/` is an alias for `src/`.
- A new page is a folder in `src/pages/` plus one entry in `src/routes.tsx`. A new business division is one
  entry in `src/data/divisions.ts`; `/business/:slug` renders it.
- Assets move from `reference/` into `public/` only when a page uses them, optimized on the way.
- Performance rules: animate `transform` and `opacity` only. No `backdrop-filter`, no animated `clip-path` or
  `mask` on large areas, and no animating children of one big SVG (the whole SVG repaints). Give each moving
  layer its own element, as `Peaks` does.
- The intro is the preloader. Add a new page's chunk to `pages` in `lib/preload.ts` and use it from
  `routes.tsx`; add above-the-fold images to the list there.
- Page transitions are automatic for any internal `<a>` or `<Link>` (see `Transition`). Page entrance
  animations should start from `onCurtainUp()` so they play when the page is revealed.
- `components/Intro/letters.ts` is generated: outlines of the intro's letters (from the Sora font) and the
  logo mark split into eight arms, so each letter of HIMALAYA can morph into one arm.
