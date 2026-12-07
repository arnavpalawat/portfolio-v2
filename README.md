# Portfolio research: suryaa.xyz and sh1v.com

Research date: 2026-12-07. Sources: the live homepages and their published CSS and JS bundles (no logins, no private pages).

## Side by side

| | suryaa.xyz | sh1v.com |
|---|---|---|
| Stack | Astro, static, GA4 | Next.js (App Router, Turbopack), Tailwind-style utilities |
| Mood | Editorial, zine, "spreads on paper" | Dark, technical, minimal |
| Background | Paper `#f3f1ec` | Ink `#050505` |
| Text | Ink `#111111` | Ash `#ededef` |
| Accent(s) | Sun `#ffd60a`, brick `#e63946`, ocean `#2a9d8f`, navy `#1d3557`, pink `#ff8fab` | Brick red `#b0170e` only |
| Display type | Syne 800 | Geist Sans |
| Body / meta | Inter 400 / JetBrains Mono 400 | Geist Sans / Geist Mono |
| Structure | Full-viewport numbered spreads (01-04), 1px ink rules | Numbered sections (01 Now, 02 Work, 03 On GitHub, 04 Contact) |
| Signature | ASCII-art cover, colour-block grid, scroll-linked spread counter, J/K paging | Shard-tile logo, marquee, underline sweeps, live dot |
| Live data | Commit count, boxing heatmap, route map, album shelf | Spotify now playing and top tracks, GitHub contribution graph, language bars, contact form |
| Motion | Ease `cubic-bezier(.16,1,.3,1)`, 150/260/420 ms | Same easing; marquee, shimmer, ping, scroll cue |
| Reduced motion | Supported | Supported |

## Skills created

Style (define the system):
- `skills/portfolio-suryaa-style/SKILL.md`: tokens, layout, components and motion for the spread style.
- `skills/portfolio-sh1v-style/SKILL.md`: tokens, signature elements and motion for the dark style.

Unique features (add the behaviour):
- `skills/portfolio-spread-nav/SKILL.md`: scroll-linked section counter with keyboard paging (suryaa.xyz).
- `skills/portfolio-ascii-cover/SKILL.md`: image to ASCII art `<pre>` cover (suryaa.xyz).
- `skills/portfolio-shard-logo/SKILL.md`: seeded shard-tile logo, hydration-safe (sh1v.com).
- `skills/portfolio-live-feeds/SKILL.md`: Spotify now-playing and GitHub contribution widgets behind server routes (both).

## Using them

Copy the folders you want into your Claude skills directory:

```bash
cd portfolio-research
mkdir -p "$HOME/.claude/skills"
cp -R skills/portfolio-suryaa-style skills/portfolio-spread-nav "$HOME/.claude/skills/"
```

Each skill is self-contained. Pick one visual direction (suryaa or sh1v) and then add whichever feature skills you want. The two style skills conflict on colour and type, so do not combine them on the same page.

## Notes

- Use these as systems and inspiration. Do not copy the reference sites' text, photos, album art, route data, résumé content or logo source.
- Personal data in the feed skills (Spotify, GitHub accounts) must be supplied by the site owner through their own environment variables. Nothing was created or authorised on anyone's behalf.
- The sh1v.com contact form and the suryaa.xyz route map were observed but not reproduced; add them from scratch if needed.
