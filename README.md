# arnav palawat — portfolio

A single-page portfolio built around a hexagon board. Each colour on the board is one chapter: scrolling zooms the camera into a tile until its colour fills the screen, shows that chapter, then pulls back and moves to the next. The tour ends by diving into the cream centre tile, which opens into About and Contact.

## Chapters

| Colour | Chapter |
|---|---|
| Blue `#2B5BFF` | cumulus labs |
| Green `#1E7A4F` | third & jefferson |
| Violet `#6A3DF0` | headon |
| Gold `#F2B705` | hackprinceton |
| Lime `#9ED13B` | trading algorithms |
| Pink `#FF4F8B` | off the clock |
| Cream `#F3F0E8` | about + contact |

After About, a commit-history section shows the last year of GitHub contributions as a honeycomb, one hex per day, with totals and the best streak. It loads live from GitHub when the page opens (daily counts from the public contributions calendar via github-contributions-api.jogruber.de, the commit count from GitHub search), caches that for 10 minutes, and falls back to the snapshot saved in the page if those requests fail.

## Run it locally

No build step. Serve the `site` folder and open it:

```bash
python3 -m http.server 8765 --directory site
```

Then open http://localhost:8765. Links like `#trading` or `#about` jump straight to a chapter.

## Deploy

Live at https://arnavpalawat.pages.dev, on Cloudflare Pages (project `arnavpalawat`). To publish a new version, from the repo root:

```bash
npx wrangler@4 pages deploy site --project-name arnavpalawat --branch main
```

## Files

- `site/index.html`: the cover (hex board, intro animation, cursor hover field) and the chapter content.
- `site/tour.js`: the scroll camera. Tuning constants (segment lengths, easing, zoom) are at the top.
- `site/tour.css`: styles that only apply while the tour is running.
- `site/favicon.svg`: the site icon, a Catan-style hex tile in the six chapter colours around a cream token.
- `scripts/update-commits.py`: refreshes the commit-history snapshot (the fallback) from GitHub (needs the `gh` CLI, logged in). Run `python3 scripts/update-commits.py`.
- `color-scheme/`: the palette as CSS tokens, with a preview page.
- `mockups/`: screen recordings of earlier versions.
- `ITERATIONS.md`: what changed in each version and why.
- `PLAN-scroll-zoom.md`: the design plan for the scroll camera.

## Accessibility

- With reduced motion turned on, the tour switches off and the chapters stack as normal sections.
- "Skip the tour" is the first link on the page for keyboard users.
- Progress hexes at the bottom-right label each chapter and mark the current one.

## Fonts

Doto for the wordmark and figures, Instrument Sans for everything else, both from Google Fonts.
