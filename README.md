# fusion-route-b

Fusion by Zeta landing page, Route B. Static site (HTML, CSS, JS). No build step; GSAP, ScrollTrigger, Lenis and fonts are vendored locally.

- Run locally: `ruby -run -e httpd . -p 4173` or `npx serve .`
- Deploy: import the folder into Vercel (framework preset "Other"); `vercel.json` sets caching.
- Imagery: seven Unsplash photos live in `assets/img/` (credits in `assets/img/CREDITS.md`). The payment cards are CSS renders that use those photos as card faces; swap a photo by replacing the file with the same name.
- Fonts: Geist, Geist Mono, Instrument Serif Italic (OFL), self-hosted in `assets/fonts/`.
- Interactive UI demos use illustrative data only.
