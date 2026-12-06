# Design tokens on the live site

## Fonts

- Urbanist: the body font (Tailwind `font-sans`)
- Playfair Display: set inline on the About page
- Georgia, serif: set inline on Home, Chairman, and CSR
- Loaded but not referenced in the CSS: Crimson Pro, Google Sans, Inter, Inter Tight, Josefin Sans, Jost,
  Montserrat, Open Sans, Plus Jakarta Sans, Poppins, Press Start 2P, Questrial, Roboto, Figtree
- The corporate profile PDF uses Montserrat (headings) and Poppins (body)

## Website palette

Hex values in `source/assets/app-*.css`, most used first.

- Gold and bronze accents: `#b08d57`, `#ae8755`, `#b88a42`, `#d2a15a`, `#d6c3a0`, `#c6a36c`, `#a08959`, `#8a6a3f`
- Cream: `#f6f3ec`, `#f4f0e8`
- Dark backgrounds: `#0b0c0f`, `#111318`, `#0e1116`, `#0f1116`, `#0d0d0d`, `#151822`, `#1a1a1a`, `#18181b`
- Warm grays: `#4b4640`, `#514c46`
- Utility: `#6b7280`, `#9ca3af`, `#2563eb`, `#10b981`, `#25d366` (WhatsApp)
- Per-page accent colors are set inline in the page bundles (history timeline, service cards, hospitality tags)

## Logo and brand colors

The logo is a four-color mountain mark (royal blue, orange-red, sky blue, amber) over a royal blue
"HIMALAYA" wordmark with gray "ORGANIZATION". The corporate profile PDF builds on those colors:
orange-red headings, amber buttons, sky blue subheads. The website's gold-on-dark palette does not come from
the logo. Exact logo hex values were not sampled.

Logo files in `images/logos/`:

- `logo.png` (5.6 KB): favicon and SEO image
- `logo2.png`: nav and footer
- `logobgremoved.png`: Home hero
- `himal-Photoroom.png`: app shell

No vector (SVG) logo exists on the site. Ask the organization for the original artwork.
