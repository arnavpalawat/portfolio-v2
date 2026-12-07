---
name: portfolio-shard-logo
description: Build a sh1v-style "shard" logo - a grid of small square tiles tinted in one accent colour at several opacities, optionally forming a letter or initials, with a deterministic seed so server and client render identically. Use when the user wants a mosaic, pixel or tile logo, or the shard logo from sh1v.com for their portfolio header or favicon.
---

# Shard logo

sh1v.com's logo is a mosaic of 11px rounded squares with 3px gaps, tinted in the accent red at three opacity levels (30%, 55%, 80%) plus solid red. It reads as a fragment of a larger surface, and it animates lightly with a shimmer. This skill builds the same mark from a seed or from a bitmap.

## Rules

1. **Deterministic.** Use a seeded PRNG, never `Math.random()` in render. Next.js and Astro render on the server first, so random output causes hydration mismatches.
2. **One accent.** Only the brand colour and its opacities.
3. **Tiles are DOM elements** with CSS, not canvas, so they can be selected, styled and respect reduced motion.
4. **Keep it small.** A logo of 6x6 to 12x12 tiles is enough. Hundreds of tiles only make sense as a hero background.

## Seeded tile grid (React / TSX)

```tsx
// components/ShardLogo.tsx
type Props = { cols?: number; rows?: number; seed?: number; color?: string; label?: string };

// mulberry32: small, fast, deterministic PRNG
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LEVELS = [0, 0.3, 0.55, 0.8, 1] as const; // empty, then four red opacities

export function ShardLogo({ cols = 8, rows = 8, seed = 7, color = "#b0170e", label = "Logo" }: Props) {
  const rand = rng(seed);
  const cells = Array.from({ length: cols * rows }, () => {
    const r = rand();
    return r < 0.35 ? 0 : LEVELS[1 + Math.floor(rand() * 4)];
  });
  return (
    <div
      role="img"
      aria-label={label}
      className="shard-logo"
      style={{ gridTemplateColumns: `repeat(${cols}, 11px)`, gridTemplateRows: `repeat(${rows}, 11px)` }}
    >
      {cells.map((o, i) => (
        <span
          key={i}
          className="shard"
          style={{ background: o ? color : "transparent", opacity: o || 1, animationDelay: `${(i % 9) * 0.3}s` }}
          data-lit={o > 0 ? "" : undefined}
        />
      ))}
    </div>
  );
}
```

## Bitmap mode (initials or a letter)

To make the tiles spell something, define a bitmap and light only the cells that are set:

```tsx
const S = [
  "11111",
  "10000",
  "11110",
  "10001",
  "11111",
]; // a 5x5 "S" - edit to taste

// map each 1 to a full-opacity tile, each 0 to empty
const cells = S.flatMap(row => row.split("").map(c => (c === "1" ? 1 : 0)));
```

Render with `gridTemplateColumns: repeat(5, 11px)`. For a two-letter mark, put two bitmaps side by side with one empty column between them.

## Styling

```css
.shard-logo {
  display: inline-grid;
  gap: 3px;
  line-height: 0;
}
.shard {
  width: 11px;
  height: 11px;
  border-radius: 2px;
  background: var(--ink-3, #232326);
  display: block;
}
.shard[data-lit] { animation: shard-shimmer 6s ease-in-out infinite; }
@keyframes shard-shimmer {
  0%, 68%, 100% { filter: brightness(1); }
  30% { filter: brightness(1.35); }
}
@media (prefers-reduced-motion: reduce) {
  .shard[data-lit] { animation: none; }
}
```

For the favicon, render the same grid to an SVG with `<rect>` elements (11 units, rx 2, gap 3). Export a 32x32 and 180x180 version with the same seed so the favicon matches the header.

## Checklist

- [ ] Seeded RNG only; no `Math.random` in render.
- [ ] Accent colour and opacities match the site's tokens.
- [ ] `role="img"` with a real label; tiles are decorative.
- [ ] Shimmer disabled under reduced motion.
- [ ] Favicon generated from the same seed.
