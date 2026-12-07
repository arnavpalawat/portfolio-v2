---
name: portfolio-suryaa-style
description: Apply the editorial "spread" style of suryaa.xyz to a personal portfolio or landing page - Syne/Inter/JetBrains Mono type, paper-and-ink palette with sun/brick/ocean/navy accents, numbered full-viewport spreads, hairline rules, and a monospace meta layer. Use when the user wants their site to look like suryaa.xyz, or asks for a Swiss, zine-like or editorial portfolio style.
---

# suryaa.xyz style: "spreads on paper"

Reference site: https://suryaa.xyz (Astro, static). This skill defines the visual system so it can be reproduced with original content. Do not copy their copy, photos, album art, ASCII art or route map. Reuse the system, not the assets.

## Design principles

1. **Paper, not white.** Background is warm off-white, text is near-black. No pure #fff or #000.
2. **Numbered spreads.** The page is a sequence of full-viewport sections, each labelled `01`, `02`, ... with an uppercase name (COVER, WORK, BOXING, RUNNING, LISTENING).
3. **Hairline structure.** Sections are divided by 1px ink rules, not cards or shadows.
4. **Three typefaces, three jobs.** Syne 800 for display, Inter for reading, JetBrains Mono for every meta label, counter and data readout.
5. **Colour is rare and loud.** Sun yellow, brick red and ocean teal appear as solid colour blocks (grid cells), never as gradients.

## Tokens

```css
:root {
  /* colour */
  --paper: #f3f1ec;
  --paper-dim: #ebe8df;
  --ink: #111111;
  --ink-soft: #111111b3;      /* ink at 70% for secondary text */
  --sun: #ffd60a;
  --brick: #e63946;
  --ocean: #2a9d8f;
  --navy: #1d3557;
  --pink: #ff8fab;
  --rule: 1px solid var(--ink);

  /* type */
  --ff-display: "Syne", system-ui, sans-serif;   /* weight 800 only */
  --ff-body: "Inter", system-ui, sans-serif;     /* 400 */
  --ff-mono: "JetBrains Mono", ui-monospace, monospace; /* 400 */
  --fs-display-xl: clamp(96px, 18vw, 240px);
  --fs-display: clamp(56px, 12vw, 180px);
  --fs-subhead: clamp(20px, 2.4vw, 32px);
  --fs-body: 16px;       /* 15px under 768px */
  --fs-body-sm: 15px;
  --fs-meta: 11px;       /* mono, uppercase */
  --fs-ascii: 8px;
  --lh-display: .85;
  --lh-subhead: 1.15;
  --lh-body: 1.6;
  --lh-mono: 1;
  --ls-display: -.04em;
  --ls-subhead: -.01em;
  --ls-meta: .16em;

  /* space (4px base) */
  --sp-1: 4px; --sp-2: 8px; --sp-3: 16px; --sp-4: 24px;
  --sp-5: 32px; --sp-6: 48px; --sp-7: 64px; --sp-8: 96px; --sp-9: 128px;

  /* layout */
  --max-content: 1440px;
  --page-margin: 32px;   /* 20px under 768px */
  --grid-gutter: 24px;   /* 16px under 540px */

  /* motion */
  --ease-out: cubic-bezier(.16, 1, .3, 1);
  --dur-fast: .15s;
  --dur-med: .26s;
  --dur-slow: .42s;
}
@media (max-width: 768px) {
  :root { --fs-body: 15px; --page-margin: 20px; }
}
body {
  margin: 0;
  background: var(--paper);
  color: var(--ink);
  font: 400 var(--fs-body)/var(--lh-body) var(--ff-body);
}
```

## Layout

- Each section is `min-height: 100vh` (or 100svh), with `--page-margin` padding and a max width of `--max-content`, centred.
- A spread has a top meta row: `01 / 04` on the left, section name on the right, both in mono meta style, separated by a 1px rule.
- Content sits on a 12-column grid with `--grid-gutter`. Use blocks of colour (sun, brick, ocean, navy, mono ink) as grid cells in the COVER spread.
- Stack to one column under 768px. Keep the numbering visible on mobile.

## Components

- **Cover**: huge Syne 800 name (`--fs-display-xl`, `--ls-display`, line-height .85), a mono row with a live-ish stat (for example a commit count), and a grid of colour blocks. Include one ASCII or dithered visual (see `portfolio-ascii-cover`).
- **Section header**: mono number, then a Syne heading at `--fs-display`, then a body paragraph at max 60-68ch.
- **Data spreads** (heatmaps, stats, route maps): use monospace `<pre>` blocks for text heatmaps. Stats are large Syne numerals with a mono caption underneath.
- **Shelf / gallery**: photos or covers in a row with mono captions (artist, album, year), no borders or radii.
- **Nav strip**: a fixed bottom or top bar showing the current spread (`02 WORK`). See `portfolio-spread-nav`.
- **Links**: ink text with a 1px underline, offset 3px; hover fills the background to a colour block (sun) with no colour change on the text.

## Motion

- Use `--ease-out` for everything. Hover 150ms, reveals 260-420ms.
- Reveals are opacity plus 8-16px translate, triggered once per spread.
- Keep scrolling smooth but native. Do not hijack the wheel.
- Always wrap motion in `@media (prefers-reduced-motion: reduce)` and turn off transforms and smooth scroll.

## Do / don't

- Do keep one typeface per role. Do use mono for every label, counter and number that is data.
- Do use hairline rules and whitespace for structure.
- Don't add drop shadows, rounded cards, glassmorphism or gradients.
- Don't use Syne below 24px; it becomes hard to read.
- Don't use more than three accent colours in one spread.

## Accessibility

- Contrast: ink on paper is about 17:1. Keep brick and ocean for large text or blocks, not small body copy.
- Mono `<pre>` art needs `aria-label` and a text alternative.
- Keyboard: arrow keys and `j`/`k` should move between spreads (see `portfolio-spread-nav`), but never when focus is in an input.
