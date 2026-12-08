# Plan: scroll-driven hex camera ("the tour")

Status: plan only, nothing built. Written 2026-12-07 against the in-progress Cover in `site/index.html`.

## 0. Summary

Scrolling down from the Cover moves a camera over the hex board. For each of the 8 color sectors the camera pulls back to the board, travels to the sector, frames it, then dives into one tile until its color fills the screen. A full-bleed panel in that color holds the chapter content. Scrolling on, the content leaves and the camera rises back out to the board. After sector 7 it ends on the cream core, which hands off to Contact.

Recommendation: a small hand-rolled engine (about 250 lines, no dependencies) with a `position: sticky` stage. Camera position comes straight from scroll position, so there are no tweens and nothing to keep in sync. The chapter content is real, ordered DOM, so the page still works with no JS, with reduced motion, and with a screen reader.

---

## 1. What the Cover already does (facts the plan builds on)

From `site/index.html`, as of today:

| Fact | Consequence for the tour |
|---|---|
| `<g id="board" transform="translate(990 470)">`: cell coordinates are **board-local**, centered on (0,0). | All camera math below works in board-local coords and adds the board origin `O = (990, 470)`. |
| Tiles are drawn with circumradius `HR = 57` (spacing `R = 62`), so there is a 5-unit gap. | Inner radius of a drawn tile = `57·√3/2 ≈ 49.4`. "Fill the screen" uses this number. |
| On phones (`innerWidth < 600`) the script **changes the viewBox** to `0 -150 1980 1240` to center the board. Its center is still (990, 470). | Camera math must read the live viewBox, not assume 1440×900. Proposed contract change in section 4.3: the camera owns phone framing. |
| `fill-opacity` is 1 for rings 1–2, 0.85 for rings 3–4, 0.65 for rings 5–7. | A ring-3 focus tile is *not* its pure color over the dark page. During the dive, ramp the focus tile's `fill-opacity` to 1 so it matches the solid wash (section 6). |
| Intro: Web Animations on `.sector` groups, core and empties. It finishes about 2.3 s after load. Under reduced motion it returns early with no intro and no hover. | The intro never touches `#camera`, so the two don't conflict. The tour only has to wait for the intro if the page loads already scrolled (section 10). |
| Hover loop: `pointermove` runs a rAF loop over all 169 cells (lift, glow, spin, light), using `board.getScreenCTM()`. `pointerdown` on the stage starts ripples. | It stays correct under a camera transform, but it costs a full 169-cell pass per frame. Pause it whenever the camera leaves the Cover state (section 10). |
| Nav pill links: `#work`, `#projects`, `#about`, `#contact`. The Scroll pill links to `#work`. | `#work` becomes the start of the tour (chapter 0). Chapter hashes are added (section 8). |
| `#cover` is `height: 100svh` with `#stage` absolutely positioned inside it. | The stage has to move into a sticky wrapper that spans the Cover and the tour (section 3). |

---

## 2. Approach: compare, pick, justify

| | Native CSS scroll-driven animations | GSAP + ScrollTrigger | Hand-rolled rAF + sticky (recommended) |
|---|---|---|---|
| How | `animation-timeline: view()` / `scroll()` on `#camera` and the panels | Pin the stage, one scrubbed timeline with about 40 tweens | One passive scroll listener sets a dirty flag; a rAF reads `scrollY`, finds the segment, computes the camera, writes one `transform` attribute |
| Viewport-dependent camera values | Hard. Keyframes are static CSS. You'd need custom properties recomputed in JS on resize, and per-keyframe `translate`/`scale` on an SVG `<g>` hits `transform-box` quirks. | Easy (function-based values plus `invalidateOnRefresh`) | Easy. It's just a function. |
| Smooth zoom path (log-scale, van Wijk) | Not expressible: CSS interpolates translate and scale linearly, which gives the drifting "swing". | Needs a custom tween of a proxy object, so you write the math anyway. | Native. |
| Browser support | Chrome 115+, Safari 26+. Firefox shipping status unclear: check at build time. Older iOS has nothing. | All | All (sticky has been fine on iOS since 13) |
| Load cost / failure modes | 0 KB | About 70 KB gzip from cdnjs (`gsap/3.13.0/gsap.min.js` + `ScrollTrigger.min.js`, pinned, with SRI). If the CDN is blocked in the iframe, the page must still work. | 0 KB, no network |
| iOS Safari | n/a on older iOS | `pin` swaps to `position: fixed` and inserts a pin-spacer. Workable, but the address bar resize causes refresh jumps (`ignoreMobileResize`, `normalizeScroll` are the usual band-aids). Pin reparenting also fights the Cover builder's DOM. | `position: sticky`: no reparenting and no fixed/transform jumps. Momentum scrolling sends scroll events continuously. |
| Snapping, scrub smoothing | No | Built in (`snap`, `scrub: 0.5`) | Smoothing is 6 lines. Snapping is optional (CSS `scroll-snap` on hold anchors, section 12). |

**Pick: hand-rolled.** Reasons:
1. The whole animation is a pure function `camera(scrollY, viewport)`. A timeline library adds nothing to that, and the zoom path needs custom math in any case.
2. Sandboxed iframe: no CDN dependency means one fewer failure mode, and no pin-spacer layout surgery.
3. iOS: sticky plus reading `scrollY` in rAF is the least fragile pattern on Safari.
4. Small and readable. The Cover is already hand-written vanilla JS in the same style.

Fallback: if snapping or scrub easing turns out to need more than this, switch to GSAP 3.13.0 from cdnjs. GSAP has been free including plugins since 2025. Keep the same `cameraFor` and `interpolateZoom` and drive them from `ScrollTrigger.onUpdate(self => render(self.progress))`, with `pin: false` and the same sticky stage. Only the progress source changes.

---

## 3. Page structure

```html
<header class="top">…mark + nav pill…</header>         <!-- unchanged, fixed -->

<main>
  <div id="tour">                                       <!-- grid: stage and track share one cell -->
    <div class="stage-wrap" aria-hidden="true">         <!-- sticky, 100lvh -->
      <svg id="stage" …><g id="camera"><g id="board" …>…</g></g></svg>
      <div class="wash"></div>                          <!-- solid sector color, opacity driven -->
    </div>

    <div class="track">
      <section id="cover" aria-label="Cover">…caption + Scroll pill…</section>

      <section class="chapter" id="cumulus" data-sector="0" aria-labelledby="cumulus-h">
        <div class="chapter__panel">…</div>
      </section>
      … 7 more …
      <div class="outro" data-core></div>               <!-- scroll room for the core dive -->
    </div>
  </div>

  <section id="projects">…</section>   <!-- normal flow after the tour -->
  <section id="about">…</section>
  <section id="contact">…</section>
</main>
```

```css
#tour { display: grid; }
#tour > * { grid-area: 1 / 1; }                 /* stage and track overlap */
.stage-wrap { position: sticky; top: 0; height: 100vh; height: 100lvh; overflow: hidden;
              align-self: start; z-index: 0; }
.track { position: relative; z-index: 1; }

/* JS on: chapters become tall scroll segments, panels stick and fade */
.tour-on .chapter { height: calc(var(--len) * var(--u)); }       /* --u = measured px per "vh" */
.tour-on .chapter__panel { position: sticky; top: 0; height: 100svh; opacity: 0; }
/* JS off (default): chapters are normal colored sections; see section 9 */
```

Notes:
- `--u` is measured once in JS (`innerHeight`) and only re-measured on width changes or big height changes. This stops iOS address-bar show/hide from resizing every segment mid-scroll.
- The stage is `100lvh` (large viewport), so the wash still covers the bottom when the toolbar collapses. Panel content sits inside `100svh` so it's never under the toolbar.
- `html { background:#0D0F14; overscroll-behavior-y: none; }` stops rubber-banding from showing a different color.
- Each `.chapter` is laid out so its **hold** sub-segment sits where the sticky panel is visible. With JS, segment offsets are computed, not read from layout (section 5).

---

## 4. Camera math

### 4.1 State and transform

Camera state: `{ fx, fy, k, rot }`. The **focus point** `(fx, fy)` is in board-local coords, `k` is zoom, `rot` is degrees. The focus point is always drawn at the viewBox center `C`:

```js
// C = viewBox center = (vb.x + vb.w/2, vb.y + vb.h/2) → (720,450) desktop, (990,470) phone today
function apply({ fx, fy, k, rot }) {
  camera.setAttribute('transform',
    `translate(${C.x} ${C.y}) rotate(${rot}) scale(${k}) translate(${-(fx + O.x)} ${-(fy + O.y)})`);
}
```

This is equivalent to the `{tx, ty, scale, rotate}` form if anyone needs it (no rotation case):
`scale = k; tx = C.x − k·(fx + O.x); ty = C.y − k·(fy + O.y)`, applied as `translate(tx ty) scale(k)`.

Cover state (desktop, identity transform): `{ fx: 720−990, fy: 450−470, k: 1, rot: 0 }` = `{ -270, -20, 1, 0 }`.

### 4.2 Visible area under `xMidYMid slice`

```js
function visibleRect(vb, W, H) {          // W,H = CSS px of the stage
  const s0 = Math.max(W / vb.w, H / vb.h); // slice = cover scale
  return { w: W / s0, h: H / s0 };         // size of the visible window in viewBox units, centered on C
}
```
Examples: 1440×900 gives 1440×900. A 720×900 pane gives 720×900 (cropped sides). A 360×780 phone with a 1440×900 viewBox gives about 415×900.

### 4.3 Phone framing: the camera should own it

Today the Cover swaps the viewBox under 600 px. Proposal for the Cover builder: **keep viewBox fixed at `0 0 1440 900`**, and let the tour's `coverCamera(vp)` return `{ fx: 0, fy: 0, k: kPhone, rot: 0 }` on narrow screens (board centered, `kPhone ≈ 0.73` reproduces today's 1980-wide framing). Then only one system moves the board, and the hover field (which uses `getScreenCTM`) still works. If the builder would rather keep the viewBox swap, the tour simply reads `stage.viewBox.baseVal` on every resize. The math above already handles both.

### 4.4 Targets per sector

Precompute once from the DOM (`data-q`, `data-r`, `data-ring`, parent `.sector[data-i]`):

```js
const S3 = Math.sqrt(3), R = 62, HR = 57, IN_R = HR * S3 / 2;  // 49.4
const center = (q, r) => ({ x: R * S3 * (q + r / 2), y: R * 1.5 * r });
const midAngle = i => -Math.PI + (i + 0.5) * Math.PI / 4;      // sector i's middle, atan2 space

function sectorInfo(i) {
  const tiles = [...board.querySelectorAll(`.sector[data-i="${i}"] polygon`)]
    .map(el => ({ el, ring: +el.dataset.ring, ...center(+el.dataset.q, +el.dataset.r) }));
  const cx = avg(tiles.map(t => t.x)), cy = avg(tiles.map(t => t.y));
  // focus tile: owner override, else filled ring-3 tile nearest the centroid, else nearest filled tile
  const pick = tiles.find(t => t.el.dataset.focus != null)
    || nearest(tiles.filter(t => t.ring === 3), cx, cy)
    || nearest(tiles, cx, cy);
  return { tiles, cx, cy, focus: pick };
}
```

Sector directions (y points down, so increasing index runs **clockwise** on screen): 0 = left/up-left, 1 = up-left, 2 = up-right, 3 = right, 4 = right/down, 5 = down, 6 = down-left, 7 = left/down-left. Sector 0 starts on the visible left side of the desktop board. Sectors 2 to 5 are partly off-screen on the Cover, which is fine because the camera brings them in.

```js
function cameraFor(i, vp, mode /* 'frame' | 'fill' */) {
  const s = SECT[i], rot = rotFor(i);
  const { w, h } = visibleRect(vp.vb, vp.W, vp.H);
  if (mode === 'fill') {
    // the tile's inscribed circle must cover the visible rect's half-diagonal (+8% margin)
    const k = 1.08 * Math.hypot(w / 2, h / 2) / IN_R;
    return { fx: s.focus.x, fy: s.focus.y, k, rot };
  }
  // 'frame': fit the sector's tiles (rotated by rot) into the window with padding
  const a = rot * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a);
  let hx = 0, hy = 0;
  for (const t of s.tiles) {
    const dx = t.x - s.cx, dy = t.y - s.cy;
    hx = Math.max(hx, Math.abs(dx * cos - dy * sin) + HR);
    hy = Math.max(hy, Math.abs(dx * sin + dy * cos) + HR);
  }
  const pad = vp.W < 600 ? 0.92 : 0.8;   // leave room for the nav pill
  return { fx: s.cx, fy: s.cy, k: pad * Math.min(w / (2 * hx), h / (2 * hy)), rot };
}

function overviewCamera(vp) {             // whole board visible, centered: the "map" moment
  const { w, h } = visibleRect(vp.vb, vp.W, vp.H);
  const bw = R * S3 * 7 + HR, bh = R * 1.5 * 7 + HR;   // half-extents of ring 7
  return { fx: 0, fy: 0, k: 0.92 * Math.min(w / (2 * bw), h / (2 * bh)), rot: 0 };
}
```

Typical numbers. Desktop 1440×900: frame `k ≈ 2–2.6`, fill `k ≈ 18.6`, overview `k ≈ 0.6`. Phone 360×780: fill `k ≈ 10.8`, overview `k ≈ 0.24` (the board gets small, which is fine as a map moment).

### 4.5 Rotation

Hex grids look right only at multiples of 60°, and sectors are 45° apart, so a full "dial" rotation leaves tiles tilted while zoomed in. Recommendation:
- Default `rotFor(i) = 0`: pure pan. Neighboring sectors are close, so the travel is short anyway.
- Option (owner's call): a gentle dial, `rotFor(i) = -ROT * i * 45` with `ROT = 1/3` (15° per chapter). Rotation changes **only during the zoomed-out travel segment**, never while `k > 1.5`. Interpolate along the shortest angular path.

### 4.6 Interpolation (avoiding a nauseating fly-through)

Don't interpolate `tx, ty, k` linearly. When zooming in, linear translate makes the target slide off-screen and swing back in. Use the van Wijk & Nuij smooth zoom (the same math as `d3.interpolateZoom`). It keeps the zoom speed constant in perceived terms and naturally pulls back during long pans:

```js
// a, b: [fx, fy, w] where w = visible width in board units = vis.w / k
function interpolateZoom(a, b) {
  const rho = Math.SQRT2, rho2 = 2, rho4 = 4;
  const [ux0, uy0, w0] = a, [ux1, uy1, w1] = b, dx = ux1 - ux0, dy = uy1 - uy0, d2 = dx * dx + dy * dy;
  if (d2 < 1e-12) { const S = Math.log(w1 / w0) / rho;
    return t => [ux0 + t * dx, uy0 + t * dy, w0 * Math.exp(rho * t * S)]; }
  const d1 = Math.sqrt(d2);
  const b0 = (w1 * w1 - w0 * w0 + rho4 * d2) / (2 * w0 * rho2 * d1);
  const b1 = (w1 * w1 - w0 * w0 - rho4 * d2) / (2 * w1 * rho2 * d1);
  const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1);
  const S = (r1 - r0) / rho;
  return t => { const s = t * S, c0 = Math.cosh(r0),
    u = w0 / (rho2 * d1) * (c0 * Math.tanh(rho * s + r0) - Math.sinh(r0));
    return [ux0 + u * dx, uy0 + u * dy, w0 * c0 / Math.cosh(rho * s + r0)]; };
}
```

Rules that keep it comfortable:
- Segments are camera-to-camera hops through one of these: `cover → overview`, `overview → frame(i)`, `frame(i) → fill(i)`, `fill(i) → overview`. Each hop is a smooth-zoom with an eased `t`.
- Easing: `easeInOutSine` for travel and rise, `easeInQuad` for the last part of the dive (it accelerates into the color, which reads as "entering").
- Bound the zoom rate. The dive (`k` 2.4 → 18.6, ×7.7) gets at least 0.7 vh, which works out to about ×1.4 per 100 px scrolled on a 900 px screen. Keep every segment under about ×2 per 100 px.
- Rotation only while zoomed out (section 4.5). No motion blur or parallax layers.
- Scroll smoothing: ease the displayed progress toward the real one with a time-based lerp (`τ ≈ 80 ms`). This smooths mouse-wheel steps and is barely felt on touch. Never call `preventDefault` on wheel or touch.

### 4.7 viewBox animation vs transform on `#camera`

| | Animate `viewBox` | `transform` attribute on `#camera` (pick) | CSS `transform` on the `<svg>` element |
|---|---|---|---|
| Crisp at 18× | Yes | Yes (vector re-raster) | **No**: the GPU scales a bitmap, so it goes blurry until Safari re-rasters |
| Rotation | No | Yes | Yes |
| Stroke widths | Scale (unless non-scaling) | Scale (unless non-scaling) | Scale |
| Conflicts | Fights the Cover's phone viewBox swap; changes slice math | None: the contract already gives `#camera` to us | Breaks `getScreenCTM` assumptions less, but blurry |
| Cost | Repaint SVG | Repaint SVG (169 simple polygons is cheap) | Composite only |

Use the **SVG `transform` attribute** (not CSS `transform` on the `<g>`). That avoids Safari's `transform-box`/`transform-origin` differences on SVG children. Empties get `vector-effect="non-scaling-stroke"` so outlines stay 1.2 px at any zoom. Filled tiles have no stroke, so nothing to do there.

---

## 5. Timeline

Units: `u` = one measured viewport height. Segment lengths are config values, tuned in milestone M4.

| # | Segment | Length (u) | Camera | Wash / content |
|---|---|---|---|---|
| — | Cover | 0.6 | Cover state, static | Cover caption fades out over the last 0.3 |
| per chapter *i* (×8) | **travel** | 0.6 | `overview → frame(i)` (rotation, if any, happens here). For i = 0 it starts from the Cover state instead. | Progress hex *i* turns on |
| | **dive** | 0.7 | `frame(i) → fill(i)`. Focus tile `fill-opacity` → 1. Other sectors fade to 0.4 from 60% on. | Wash 0 → 1 over the last 10% (when `k ≥ 0.9·k_fill`, so the swap is invisible) |
| | **hold** | 1.2 | Frozen at `fill(i)`. SVG set to `visibility: hidden` (no paint cost). | Panel: in over 0–15% (opacity + 24 px rise), still 15–85%, out 85–100% |
| | **rise** | 0.6 | `fill(i) → overview` | Wash 1 → 0 over the first 10% (SVG visible again just before) |
| — | Outro: travel to core | 0.6 | `overview → fill(core)` (the core is cream, IN_R the same) | Cream wash in at the end |
| — | Outro: hand-off | 0.4 | Frozen | Contact/footer scrolls up over the cream; the tour stage releases |

Per chapter: 3.1 u. Whole tour: 0.6 + 8 × 3.1 + 1.0 ≈ **26.4 u** (about 23,800 px on a 900 px screen). That's long on purpose, because each hold is a reading stop. The nav and progress hexes let people skip. If testers find it tedious, cut travel+rise to 0.45 each (total ≈ 24 u) before cutting holds.

Building the timeline:

```js
function buildTimeline(vp) {
  const segs = []; let y = 0;
  const push = (kind, len, i, from, to) => { segs.push({ kind, i, y0: y, y1: y += len * vp.u, from, to }); };
  const ov = overviewCamera(vp);
  push('cover', CFG.cover, -1, coverCamera(vp), coverCamera(vp));
  for (let i = 0; i < 8; i++) {
    const fr = cameraFor(i, vp, 'frame'), fi = cameraFor(i, vp, 'fill');
    push('travel', CFG.travel, i, i ? ov : coverCamera(vp), fr);
    push('dive',   CFG.dive,   i, fr, fi);
    push('hold',   CFG.hold,   i, fi, fi);
    push('rise',   CFG.rise,   i, fi, ov);
  }
  push('outro', CFG.outroTravel, 8, ov, coreFill(vp));
  push('handoff', CFG.handoff, 8, coreFill(vp), coreFill(vp));
  segs.forEach(s => s.path = interpolateZoom(toW(s.from, vp), toW(s.to, vp)));  // cached
  return segs;
}
// Chapter section heights: --len = travel+dive+hold+rise, set from CFG so the DOM matches the math.
```

Render loop:

```js
let target = 0, shown = 0, dirty = true;
addEventListener('scroll', () => { dirty = true; }, { passive: true });
function tick(now) {
  if (dirty) { target = scrollY - tourTop; dirty = false; }
  shown += (target - shown) * (1 - Math.exp(-(now - last) / 80)); last = now;
  if (Math.abs(target - shown) < 0.5) shown = target;
  render(shown);                       // binary-search segs, compute t, apply(), set opacities
  requestAnimationFrame(tick);         // run only while the tour is on screen (IntersectionObserver)
}
```

`render` writes only `#camera`'s transform, `.wash` opacity/background, the active panel's opacity/transform, the progress state, and threshold class toggles (each written only when its value changes).

---

## 6. The "fills the screen" hand-off

Sequence for chapter *i*, going down (reverse it going up; everything is scroll-driven, so reversal is automatic):

1. **Dive.** The camera smooth-zooms into the focus tile. Its `fill-opacity` ramps 0.85 → 1 over the dive. Other sectors and empties fade to about 0.4 from 60% on. That one opacity write per `.sector` group keeps attention on the color without touching each polygon.
2. **Covered.** By `k = 0.9·k_fill`, the tile already covers the window (the 8% margin is built into `k_fill`). `.wash` with `background: var(--c-i)` fades 0 → 1 on top of the SVG. Because the colors match exactly, the swap is invisible. The SVG then gets `visibility: hidden` until the rise.
3. **Content in.** The panel fades and rises 24 px over the first 15% of the hold. It sits on the wash.
4. **Out.** The panel fades out. The wash drops to 0 in the first 10% of the rise, the SVG shows again at full fill, and the camera rises out.

Optional flourish (later, off by default): a 1–2 px inner hex outline in the panel's text color that scales from the tile's last on-screen size, as if the content were "emerging from the tile". It's done with a CSS transform on an HTML element, which is cheap.

### Text color per sector (WCAG contrast, approximate)

| i | Color | vs cream #F3F0E8 | vs night #0D0F14 | Use |
|---|---|---|---|---|
| 0 | blue #2B5BFF | ≈ 4.5 (borderline) | ≈ 3.7 | **cream**, large or bold text only; or darken the panel blue a touch (e.g. #2550E6) |
| 1 | green #1E7A4F | ≈ 4.7 | ≈ 3.6 | **cream** |
| 2 | pink #FF4F8B | ≈ 2.7 | ≈ 6.2 | **night** |
| 3 | violet #6A3DF0 | ≈ 5.2 | ≈ 3.2 | **cream** |
| 4 | gold #F2B705 | ≈ 1.6 | ≈ 10.5 | **night** |
| 5 | orange #E2561F | ≈ 3.3 | ≈ 5.1 | **night** (cream fails body text) |
| 6 | lime #9ED13B | ≈ 1.6 | ≈ 10.6 | **night** |
| 7 | deep green #0F4D36 | ≈ 8.6 | ≈ 2.0 | **cream** |
| core | cream #F3F0E8 | — | ≈ 17 | **night** |

Check the final values with a contrast tool in M4. Blue sits right on the 4.5 line and green just above it. Either use large text there (≥ 24 px, or ≥ 18.66 px bold), or darken the wash and focus tile slightly for those two chapters only. The tile and wash must keep the same color, so change both.

```css
.chapter[data-sector="0"] { --bg:#2B5BFF; --fg:#F3F0E8; }
.chapter[data-sector="2"] { --bg:#FF4F8B; --fg:#0D0F14; }
/* … */
```
The header pill and progress hexes also switch to `--fg` while a chapter holds. Set `data-tone="dark|light"` on `<html>`, so the frosted pill stays readable on gold or lime.

---

## 7. Chapter panel template

One template for all eight chapters. Copy stays plain and short. The lines below are **placeholders for the owner to replace**, not facts.

```html
<section class="chapter" id="cumulus" data-sector="0" aria-labelledby="cumulus-h" style="--len:3.1">
  <div class="chapter__panel">
    <p class="chapter__kicker">01 · Software engineering intern</p>
    <h2 id="cumulus-h">Cumulus Labs</h2>
    <p class="chapter__lede">I worked on GPU and AI tooling at a small YC startup.</p>   <!-- placeholder -->
    <div class="chapter__visual" aria-hidden="true"><!-- inline SVG or one big number --></div>
    <p class="chapter__fact"><span class="num">—</span> placeholder stat</p>
    <a class="chapter__more" href="#third-jefferson">Next: Third &amp; Jefferson</a>
  </div>
</section>
```

Layout: content in a left column (max 34 ch) on desktop, bottom-aligned on phones so the thumb zone has it, padded clear of the fixed header. Title in Instrument Sans 500 at `clamp(40px, 7vw, 96px)`. A Doto chapter number is optional, as an echo of the wordmark. The visual is inline SVG or CSS only, because remote images aren't allowed.

Suggested visual per chapter (owner to confirm, section 14):

| i | Chapter | Visual idea |
|---|---|---|
| 0 | Cumulus Labs | One big number (e.g. a speed-up) |
| 1 | Third & Jefferson | One number (deals or models built) |
| 2 | Own stores | Count of stores or orders, as a small hex tally |
| 3 | HeadOn | Tiny line or bar sketch, inline SVG |
| 4 | HackPrinceton | "1st" in Doto |
| 5 | Illinois Business Consulting | Client count or one outcome number |
| 6 | Investment Club | Members or AUM number |
| 7 | Off the clock | Four small glyphs: chip, Catan hex, ball, shoe |

Accessibility:
- The stage is `aria-hidden="true"`. The chapters are real `<section>`s with `<h2>` in reading order, so a screen reader reads Cover → 8 chapters → Projects → About → Contact.
- Hidden panels are **opacity 0, not `visibility: hidden` or `display: none`**, so Tab still reaches their links. A `focusin` listener on `.chapter` scrolls to that chapter's hold midpoint (instant), so focused content is always visible.
- Add a "Skip the tour" link (visible on focus) as the first item after the header. It goes to `#projects`.
- Never put text only in the SVG.

---

## 8. Navigation and deep links

Hashes (letters, digits, hyphens only):
`#work` (= tour start / chapter 0), `#cumulus`, `#third-jefferson`, `#stores`, `#headon`, `#hackprinceton`, `#ibc`, `#investment-club`, `#off-the-clock`, then `#projects`, `#about`, `#contact`.

```js
function holdMid(i) { const s = segs.find(s => s.kind === 'hold' && s.i === i); return tourTop + (s.y0 + s.y1) / 2; }

function goTo(i, { smooth }) {
  const y = holdMid(i);
  const far = Math.abs(currentChapter() - i) > 1;
  if (reduce || far) {                 // don't fly through 5 sectors: quick dip to dark instead
    stageWrap.classList.add('dip');    // 180 ms opacity dip on .stage-wrap
    setTimeout(() => { scrollTo({ top: y, behavior: 'instant' }); stageWrap.classList.remove('dip'); }, reduce ? 0 : 180);
  } else scrollTo({ top: y, behavior: smooth ? 'smooth' : 'instant' });
  try { history.replaceState(null, '', '#' + HASH[i]); } catch { /* sandboxed srcdoc may refuse */ }
}
```

- Click handlers on nav links, chapter "Next" links and progress hexes call `goTo` and `preventDefault()`. With no JS, the native `#id` jumps still land on the stacked sections.
- On load: if `location.hash` matches a chapter, call `goTo(i, { smooth:false })` after the first layout. If it's `#work`, go to the start of chapter 0's travel.
- `hashchange` → `goTo`.
- Progress indicator: 8 tiny hexes (10 px, each in its sector color) in a vertical column on the right edge on desktop and a horizontal row at bottom center on phones. Each is an `<a href="#cumulus" aria-label="Cumulus Labs">`, and the current one gets `aria-current="step"` and is filled (the others show as outlines). It's hidden on the Cover and after the tour.
- Since the 8 chapters together *are* Work, the nav pill shows "Work" as active during the tour.

---

## 9. Reduced motion and fallbacks

Three levels, from simplest to fullest:

1. **No JS.** The default CSS is a stacked layout. The Cover is as it is now, then 8 sections, each `min-height: 100svh`, with background `--bg` and text `--fg`, then the rest of the site. Hash links work natively.
2. **`prefers-reduced-motion: reduce`.** Same stacked layout. JS never adds `.tour-on`, and the board stays static in its Cover framing (the Cover already skips its intro and hover). Each section's content gets a 200 ms opacity-only fade via IntersectionObserver, or no fade at all. Nav jumps are instant. Listen to `matchMedia(...).addEventListener('change')` and tear down or build up live.
3. **Full tour.** JS adds `.tour-on` to `<html>` only after it has measured and built the timeline.

Extra guard for the host: if the sandboxed iframe is auto-sized to its content height, the frame never scrolls internally and sticky does nothing. Check for this with `document.scrollingElement.scrollHeight <= innerHeight + 2` after setting `.tour-on`. If true, remove `.tour-on` and use level 1/2.

---

## 10. Interaction with the Cover's intro and hover field

Contract to agree with the Cover builder (milestone M0):

- The Cover exposes `window.cover = { ready: Promise, pause(), resume(), cells }`, or the equivalent events (`cover:ready` on `document`).
- **Intro.** The tour takes control of `#camera` immediately, but if `scrollY > 0` at load (deep link or restored scroll), it tells the Cover to skip the intro (`cover.skipIntro()`: finish the WAAPI animations with `anim.finish()`). Neither side may animate `#camera` itself.
- **Hover field.** The tour calls `cover.pause()` as soon as the camera leaves the Cover state (progress past the Cover segment, or `k ≠ k_cover`). Pause means: drop the pointer state, let lift and glow decay to 0 once, stop the rAF loop, and ignore `pointerdown` ripples. `cover.resume()` runs when scrolling back into the Cover segment. Pausing also removes the 169-cell per-frame pass during the tour, which matters for performance.
- When pausing, reset inline per-tile styles the hover loop set (`style.fill`, `style.transform`). Otherwise a tile hovered at the moment of scrolling stays lifted while it's zoomed 18×.
- `#light` (the cursor glow inside `#board`) fades to 0 on pause.
- The Cover's caption and Scroll pill fade out during the Cover segment. The fixed header stays.

---

## 11. Mobile and narrow panes

- Framing comes from the camera (section 4.3): the board is centered on phones, and `cameraFor` reads the real visible rect, so frame and fill targets work in portrait. A portrait window is taller than it is wide, so `k_fill` comes from the half-diagonal and the hex still covers the corners.
- In the 720 px pane (desktop-like height, narrow), slice crops the sides. `visibleRect` handles it. Check that the frame view of sector 0/7 isn't hidden under the header.
- Touch: native scrolling only. No `touch-action` changes on the track, no scroll-jacking. The stage has `pointer-events: none` during the tour, so a tap never starts a ripple.
- iOS address bar: segment lengths use the measured `u` and ignore height-only resizes under 20%. The stage is `100lvh` and panels are `100svh`.
- On resize: save `(segmentIndex, t)` first, rebuild the timeline, then `scrollTo` the same `(segment, t)`, so a rotate never drops you into a different chapter.

---

## 12. Performance

- Per frame: one `setAttribute('transform')` on `#camera`, plus a few opacity writes that happen only when values change. Never loop over the 169 polygons during scroll.
- Threshold toggles (class changes when crossed, not per frame): SVG `visibility: hidden` during holds, and other sectors at 0.4 opacity during the deep dive.
- `will-change` doesn't help SVG children (they aren't composited), so don't rely on it there. Do put `will-change: opacity` on `.wash` and the active panel, and `will-change: transform` on the panel. Measure SVG repaint cost in Safari's Timelines and Chrome's Performance panel. Target under 4 ms per frame on a mid-range phone.
- Empties: `vector-effect="non-scaling-stroke"`. No filters, shadows or `backdrop-filter` inside the SVG. The header pill's backdrop blur over a full-screen color is fine, but test it on iOS.
- Only run the rAF while the tour is on screen (IntersectionObserver on `#tour`).
- Optional snapping: `scroll-snap-type: y proximity` with invisible snap markers at each hold's midpoint. Ship it only if it feels right on iOS, since proximity snapping with tall sticky content can feel grabby. Off by default.

---

## 13. Milestones

| M | Work | Acceptance criteria |
|---|---|---|
| M0 | Agree on the contract with the Cover builder: stage in a sticky wrapper, `#camera` owned by the tour, phone framing via the camera (or a readable viewBox), `cover.pause/resume/skipIntro/ready`, `data-focus` override attribute. | Written in the Cover file's header comment. The Cover still looks identical at load. |
| M1 | Static structure: `#tour` grid, 8 chapter sections with placeholder copy and colors, no-JS stacked layout, skip link. | With JS off: all content is readable in order, hash links jump, every color pair passes contrast. |
| M2 | Engine: measure, `buildTimeline`, `render`, scroll loop, a debug HUD (fixed corner: segment, t, k), turned on by a `DEBUG` const. | Scrolling scrubs a dummy camera smoothly. Scrolling backwards is exact. Resize keeps position. |
| M3 | Camera math: `visibleRect`, `sectorInfo`, `cameraFor`, `overviewCamera`, `interpolateZoom`, plus a debug overlay drawing each frame box and focus tile. | At 1440×900, 720×900 and 360×780: each sector's frame view shows the whole sector, and each fill fully covers the window (no dark corners at the end of the dive). |
| M4 | Hand-off: wash, focus-tile opacity ramp, sector dimming, panel transitions, per-sector `--fg`, header tone. Tune segment lengths. | No visible pop at the wash swap in either direction. Text readable on all 8 colors. Zoom never feels faster than about ×2 per 100 px. |
| M5 | Nav and progress hexes, `goTo`, hash on load, `hashchange`, focus-follow. | Every hash deep-links to the chapter's hold. A far jump dips instead of flying. Tab through the page always shows the focused link. |
| M6 | Reduced motion, iframe auto-height guard, live `matchMedia` change. | With reduced motion: no zoom at all, stacked sections, instant jumps. Toggling the OS setting mid-page works. |
| M7 | Cover integration: pause/resume hover, intro skip on deep link, outro into the cream core, then Contact. | No hover effects while zoomed. Deep link at load shows no half-run intro. The core dive lands on cream and Contact follows. |
| M8 | Performance and devices: iOS Safari (real iPhone), Android Chrome, desktop Safari, Chrome, Firefox, the 720 px pane. | 60 fps on desktop, no long frames over 16 ms on a mid-range phone during the dive, no address-bar jumps. |

## 14. Test checklist

- [ ] Scroll slowly through the whole tour, down then up, at 1440×900, 1280×720, 720×900, 390×844, 360×780.
- [ ] Fast flick on iOS: the camera keeps up during momentum and never shows the wrong chapter's panel over a color.
- [ ] Wash swap invisible on all 8 colors, both directions (screen-record and step frames).
- [ ] No dark corners at full fill, in portrait and landscape.
- [ ] Contrast: all panels pass AA for body text. The header pill is readable on gold and lime.
- [ ] Keyboard: Tab order is Cover → chapters → rest. Focus is always visible on screen. The skip link works.
- [ ] Screen reader (VoiceOver iOS and macOS): reads all 8 chapters as headings in order, never reads SVG tiles.
- [ ] Deep links: each hash on fresh load, back/forward between hashes, and an invalid hash (ignored).
- [ ] Nav: adjacent jump is smooth. A far jump dips. "Work" is shown as active during the tour.
- [ ] Reduced motion: on at load, and toggled mid-page.
- [ ] JS disabled: full content, stacked.
- [ ] Iframe: in the sandboxed host at 720 px. Also with the frame auto-sized (fallback kicks in).
- [ ] Rotating a phone mid-chapter stays on the same chapter.
- [ ] Hover field: no lift, glow or ripples while zoomed in. It works again back on the Cover, and no tile is stuck lifted.
- [ ] Performance trace on iPhone during a dive: no frame over 16 ms. Zero per-frame work while the tour is off screen.

---

## 15. Open questions for the owner

1. **Chapter order.** Sector order is fixed by the board (clockwise from the left). Is the 0–7 order above the order you want people to read in, or should the color-to-chapter mapping change (for example, lead with HackPrinceton or HeadOn)?
2. **Panel content.** One sentence and one number or visual per chapter: what are they? Dates, roles, the number worth showing. Each placeholder in section 7 needs a real line.
3. **Projects / About / Contact.** Do these stay as normal sections after the tour, or get their own hexes (for example, the cream core = About/Contact, or a ninth "projects" ring)? The plan assumes the core leads into Contact and the rest stay normal.
4. **Rotation.** Pure pan (default) or a gentle 15° "dial" per chapter?
5. **Tour length.** About 26 screens of scrolling for 8 chapters. OK, or shorten holds and travel?
6. **Ending.** Dive into the cream core (plan default), or end zoomed out on the whole board?
7. **Focus tile.** Fine with the automatic ring-3 tile nearest the sector's center, or pick specific tiles (`data-focus`)?
8. **Snapping.** Should each chapter softly snap to its reading position (needs iOS testing), or free scroll?
9. **Phone framing.** OK to move phone board centering from the viewBox swap into the camera (one change in the Cover script)?
