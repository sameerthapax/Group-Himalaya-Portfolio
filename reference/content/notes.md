# Things on the live site not to carry over as-is

- WhatsApp button uses a placeholder number, `9779800000000`.
- Site-wide meta description is "Default company description here"; the JSON-LD names the organization
  "Gorup Himalaya".
- Canonical URLs point at `https://www.himalayaorganization.com/...`, not the live domain.
- All three blog posts are dummy content (title repeated, or lorem ipsum); one is a draft that the public
  `/blogs` endpoint still returns.
- No career listings exist. The "Meaningful Work" card on the career page is template copy about tutoring
  children.
- Hospitality intro says "Two exceptional properties" and then lists three.
- Chairman's name appears as "Mr. Dhruba Thapa", "Mr. Dhurba Bahadur Thapa" (chairman page SEO text), and
  "Dr. Dhruba Thapa" (profile PDF). Confirm the preferred form.
- Counts differ between pages: "22+ Dealer Network" on Home, "22+ branches" on About; "6+ Industries" on one
  About strip, "7+ sectors" elsewhere.
- The Home timeline titles one entry "Global Brand Dealerships"; the History page calls it "Automotive
  Dealerships".
- Livents page references `/images/livents_logos.jpeg` as its SEO image, which returns 404.
- `/favicon.ico` is an empty file; the real favicon is `/images/logo.png`.
- Instagram link is a login-redirect URL.
- "Banking" and "Engineering" pages describe services in general terms and name no licensed bank or
  engineering company. Confirm what the organization actually offers before reusing that copy.
- Statistics ("third position in market share", "$100 million", "Nepal's first") are the organization's own
  claims and are unsourced on the site.

## For whoever runs the current server

- Debug mode is on: `/sitemap.xml` returns a 500 page that exposes source code and a stack trace.
- `/blogs` returns draft posts publicly.
