---
name: portfolio-spread-nav
description: Add a scroll-linked section navigator to a portfolio - full-viewport numbered sections, a fixed counter strip that shows the current section ("02 WORK"), nearest-to-centre detection with requestAnimationFrame, and J/K or arrow-key paging. Use when the user wants the suryaa.xyz-style spread navigation, a sticky section indicator, or keyboard paging on a one-page site.
---

# Spread navigator

Reproduces the navigation pattern on suryaa.xyz: the page is a stack of numbered "spreads", a fixed strip displays which spread is in view, and keyboard keys move between spreads. The implementation is framework-agnostic vanilla JS. It works in Next.js, Astro, or plain HTML.

## Markup

```html
<section id="cover" data-spread="cover" class="spread spread--cover">...</section>
<section id="work" data-spread data-num="01" class="spread">...</section>
<section id="boxing" data-spread data-num="02" class="spread">...</section>

<nav class="navstrip" data-visible="false" aria-label="Section">
  <span class="navstrip__counter" data-current>00</span>
  <span class="navstrip__sep">/</span>
  <span class="navstrip__total">04</span>
  <span class="navstrip__label" data-label>COVER</span>
  <ul class="navstrip__list">
    <li><a href="#work"     data-section="work"     data-num="01" data-name="WORK">Work</a></li>
    <li><a href="#boxing"   data-section="boxing"   data-num="02" data-name="BOXING">Boxing</a></li>
  </ul>
</nav>
```

## Behaviour

- The **cover** shows the strip hidden (`data-visible="false"`, counter `00`).
- For other spreads, find the spread whose vertical centre is closest to the viewport centre. Use `getBoundingClientRect()` inside a `requestAnimationFrame` throttle on `scroll` and `resize`.
- Keyboard: `ArrowDown` / `j` move to the next spread, `ArrowUp` / `k` to the previous. Ignore key events whose target is an `input` or `textarea`. Call `preventDefault()` only for handled keys.

## Script

```js
const strip = document.querySelector(".navstrip");
if (strip) {
  const links = [...strip.querySelectorAll("a[data-section]")];
  const meta = new Map(links.map(a => [a.dataset.section, { num: a.dataset.num, name: a.dataset.name }]));
  const counter = strip.querySelector("[data-current]");
  const label = strip.querySelector("[data-label]");
  const order = ["cover", ...links.map(a => a.dataset.section)];
  const spreads = [...document.querySelectorAll("[data-spread]")];
  const cover = document.getElementById("cover");

  function show(id) {
    if (!id || !meta.has(id)) {
      strip.dataset.visible = "false";
      counter.textContent = "00";
      label.textContent = "COVER";
      return;
    }
    strip.dataset.visible = "true";
    const m = meta.get(id);
    counter.textContent = m.num;
    label.textContent = m.name;
  }

  function current() {
    const mid = window.innerHeight / 2;
    if (cover) {
      const r = cover.getBoundingClientRect();
      if (r.top < mid && r.bottom > mid) return null; // cover in view
    }
    let best = null, bestDist = Infinity;
    for (const s of spreads) {
      const r = s.getBoundingClientRect();
      const d = Math.abs(r.top + r.height / 2 - mid);
      if (d < bestDist) { bestDist = d; best = s.id; }
    }
    return best;
  }

  let frame = null;
  const update = () => {
    if (frame != null) return;
    frame = requestAnimationFrame(() => { frame = null; show(current()); });
  };
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();

  window.addEventListener("keydown", e => {
    const t = e.target;
    if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement) return;
    const active = counter.textContent === "00"
      ? "cover"
      : [...meta.entries()].find(([, v]) => v.num === counter.textContent)?.[0] ?? "cover";
    const i = order.indexOf(active);
    let next;
    if (e.key === "ArrowDown" || e.key === "j") next = Math.min(order.length - 1, i + 1);
    else if (e.key === "ArrowUp" || e.key === "k") next = Math.max(0, i - 1);
    else return;
    e.preventDefault();
    document.getElementById(order[next])?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}
```

Add a fallback for nav-with-no-JS: the links still work as anchors.

## Styling

```css
.spread { min-height: 100vh; padding: var(--page-margin); border-top: var(--rule); }
.navstrip {
  position: fixed; left: var(--page-margin); bottom: var(--sp-4);
  display: flex; align-items: baseline; gap: var(--sp-2);
  font: 400 var(--fs-meta)/var(--lh-mono) var(--ff-mono);
  letter-spacing: var(--ls-meta); text-transform: uppercase;
  transition: opacity var(--dur-med) var(--ease-out);
}
.navstrip[data-visible="false"] { opacity: 0; pointer-events: none; }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } .navstrip { transition: none; } }
```

## Checklist

- [ ] Every spread has an `id` and `data-spread`; numbers are two digits.
- [ ] Strip is hidden on the cover and visible elsewhere.
- [ ] Keyboard keys do nothing inside form fields.
- [ ] Reduced-motion users get instant scroll (`behavior: "auto"`).
- [ ] Strip does not cover the contact form's submit button on mobile (add bottom padding to the last spread).
