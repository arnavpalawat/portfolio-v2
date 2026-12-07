---
name: portfolio-sh1v-style
description: Apply the dark, engineering-forward style of sh1v.com to a personal portfolio - near-black ink surfaces, a single brick-red accent, Geist Sans/Mono, numbered sections, mono meta labels, underline-sweep hovers and a shard-tile logo. Use when the user wants their site to look like sh1v.com, or asks for a dark, technical, minimal developer portfolio.
---

# sh1v.com style: "dark terminal-editorial"

Reference site: https://sh1v.com (Next.js App Router, Tailwind-style utilities). This skill defines the visual system so it can be rebuilt with original content. Do not copy their copy, résumé text, photos or logo code verbatim. Reuse the system, not the assets.

## Design principles

1. **Ink, not black.** Surfaces are layered near-blacks; the page never goes pure #000 for large areas.
2. **One accent.** Brick red (`#b0170e`) is the only colour. It marks state (live, active, links on hover) and the logo.
3. **Mono is the data layer.** Labels, timestamps, counts, tags and nav are small lowercase or uppercase Geist Mono. Prose is Geist Sans.
4. **Numbered sections with a live feel.** Sections are `01 Now`, `02 Work`, `03 On GitHub`, `04 Contact`. A pulsing dot shows live data.
5. **Motion is mechanical.** Marquees, scroll cues, shimmer dots and rule sweeps. Nothing bounces.

## Tokens

```css
:root {
  /* surfaces */
  --ink-0: #050505;   /* page */
  --ink-1: #0c0c0d;   /* raised panel */
  --ink-2: #151517;   /* hover / chip */
  --ink-3: #232326;   /* borders, rules */

  /* text */
  --ash-3: #ededef;   /* primary text */
  --ash-2: #a1a1aa;   /* secondary text */
  --ash-1: #6e6e76;   /* meta, disabled */

  /* accent */
  --red: #b0170e;
  --red-dim: #b0170e;
  /* opacities used on the logo and status bars: red/30, red/55, red/80 */

  /* type */
  --font-sans: "Geist", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
  --text-xs: .75rem;   /* 12px */
  --text-sm: .875rem;  /* 14px */
  --text-base: 1rem;
  --text-lg: 1.125rem;
  --text-xl: 1.25rem;
  --text-2xl: 1.5rem;
  --tracking-tight: -.025em;
  --tracking-widest: .1em;
  --leading-relaxed: 1.625;

  /* shape */
  --radius-md: .375rem;
  --radius-lg: .5rem;
  --radius-xl: .75rem;

  /* motion */
  --ease-out-expo: cubic-bezier(.16, 1, .3, 1);
}
body {
  margin: 0;
  background: var(--ink-0);
  color: var(--ash-3);
  font-family: var(--font-sans);
  font-size: var(--text-base);
  line-height: var(--leading-relaxed);
  -webkit-font-smoothing: antialiased;
}
```

Spacing is Tailwind-style with a `.25rem` base unit. Responsive padding: `px-6`, `sm:px-10`, `lg:px-16`, `xl:px-24`. Breakpoints: 40rem, 48rem, 64rem, 80rem, 96rem.

## Layout

- Single column, prose capped at `max-width: 68ch`.
- Sections start with a mono index row (`01` in ash-1, label in ash-2, lowercase), then a rule (`border-ink-3`), then content.
- Long lists use rows that split into two columns on `sm:` (label left, meta right, `sm:text-right`).
- Footer: mono row with copyright, then social links as lowercase text.

## Signature elements

- **Shard logo**: a grid of 11px square tiles with 2px radius and 3px gaps, tinted red at three opacities (30%, 55%, 80%). See `portfolio-shard-logo`.
- **Live dot**: a 6px red dot with a `ping` ring and a `pulse` opacity cycle. Use it next to "Now", "Last played" or "Available".
- **Marquee**: a horizontal ticker of tech names repeated twice, moving with `translate(-100%)` over about 30s. Pause on hover.
- **Scroll cue**: a 1px vertical line with `scroll-cue` keyframes (opacity and translateY loop).
- **Rule sweep**: section rules draw in from left to right on hover or on reveal (`background-size: 100% 1px` transition).
- **Link sweep**: text links get a 1px underline that sweeps in on hover: `background: linear-gradient(currentColor,currentColor) no-repeat 0 100% / 0 1px;` going to `100% 1px`.
- **Tabular meta**: timestamps, counts and percentages use `tabular-nums`.
- **Dot shimmer**: GitHub-style contribution cells shimmer lightly; use `dot-shimmer` on a few random cells only.

## Components

- **Hero**: name and role in ash-3, one-line summary in ash-2, a row of mono tags (`python · typescript · aws`) in ink-2 chips with `radius-md`.
- **Experience list**: role, company and dates. Dates are mono and right-aligned on desktop. Current role gets the live dot.
- **Stat strip**: `0 contributions ytd · 0 last 7 days · 0 d longest streak`, numbers in ash-3, labels in ash-1.
- **Language bars**: thin 4px stacked bars in shades of ink and red, with mono percentages.
- **Form**: ink-1 field, ink-3 border, red focus ring at 1px. Show `sending` / `sent` / `error` states in mono text under the button.

## Motion

- Easing: `cubic-bezier(.16,1,.3,1)`. Hover transitions 300ms (`duration-300`).
- Marquees, shimmer and pulse run forever, so gate them behind `prefers-reduced-motion` and pause on hover.

## Do / don't

- Do use the red accent for at most one thing per viewport.
- Do keep all mono text lowercase unless it is an acronym.
- Don't use shadows, gradients or blur. Use borders (`ink-3`) and layered surfaces instead.
- Don't add a second accent colour.

## Accessibility

- Include a "skip to content" link as the first focusable element.
- Ash-1 (#6e6e76) on ink-0 is only about 3.9:1. Use it for decorative meta only, never for essential text.
- Respect `prefers-reduced-motion` for marquee, shimmer and pulse.
