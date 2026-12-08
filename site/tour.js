/* tour.js: scroll-driven hex camera tour (no libraries).
   The cover becomes a sticky stage; scroll progress maps to a pan+zoom of #camera:
   cover -> [zoom into sector i's focus tile, read, zoom out partway] x 6 -> dive into the cream core,
   then the About/Contact section scrolls up over the cream. Chapters are fixed overlay panels whose
   opacity follows the camera. Bails out (stacked sections) on reduced motion, missing Cover, or an
   auto-height iframe. Contract with index.html: see window.Cover, .chapter[data-sector], [data-core]. */
(() => {
  'use strict';

  // ---- Tuning ------------------------------------------------------------------------------
  // Timeline lengths in viewport heights (vh). Per chapter: in + hold + out = 1.35.
  const LEN = { cover: 0.4, in: 0.45, hold: 0.5, out: 0.4, core: 0.9, settle: 0.1 };
  const FILL_MARGIN = 1.2;   // fill zoom = 1.2 x the zoom at which the tile just covers the screen
  const WASH_SPAN = 6;       // board units of spare coverage over which the colour wash fades in
  const PAIR_RING = 5;       // "board view" between chapters frames rings 1..5 of this + next sector
  const PAIR_PAD = 0.85, OVERVIEW_PAD = 0.92;
  const HOLD_AT = 0.4;       // nav lands this far into a chapter's hold
  const SMOOTH_MS = 90;      // scroll smoothing time constant (wheel steps)
  const FAR = 2.2;           // jumps longer than this (vh) dip to dark instead of smooth-scrolling
  const DIP_MS = 160;        // matches the .16s transition in tour.css
  const MOVE_AT = 0.12;      // vh scrolled before the cover chrome hides and hover pauses
  const COVER_WAIT_MS = 4000;
  const ease = t => 0.5 - 0.5 * Math.cos(Math.PI * t);           // easeInOutSine
  const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
  const ramp = (t, a, b) => clamp01((t - a) / (b - a));

  const root = document.documentElement;
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  let T = null; // live tour state, null when off

  // ---- Boot / teardown ---------------------------------------------------------------------
  function boot() {
    if (T || mq.matches || !window.Cover) return;
    try { start(window.Cover); } catch (err) { console.warn('[tour] off:', err.message); stop(); }
  }
  const onMq = () => (mq.matches ? stop() : boot());
  if (mq.addEventListener) mq.addEventListener('change', onMq); else mq.addListener(onMq);
  if (window.Cover) queueMicrotask(boot); // defer: helpers below must be initialised first
  else {
    const onReady = () => { clearTimeout(timer); boot(); };
    const timer = setTimeout(() => document.removeEventListener('cover:ready', onReady), COVER_WAIT_MS);
    document.addEventListener('cover:ready', onReady, { once: true });
  }

  function stop() {
    if (!T) return;
    const t = T; T = null;
    t.ac.abort(); cancelAnimationFrame(t.raf); clearTimeout(t.dipTimer);
    root.classList.remove('tour-on', 'tour-moving', 'tour-covered', 'tour-dip');
    root.style.removeProperty('--tour-ink');
    if (t.camera) t.camera.removeAttribute('transform');
    t.ch.forEach(c => {
      c.sec.style.opacity = ''; c.sec.style.translate = ''; c.sec.classList.remove('is-live');
      if (c.el) c.el.setAttribute('fill-opacity', c.base);
    });
    t.added.forEach(n => n.remove());
    if (t.moving && t.Cover.resumeHover) t.Cover.resumeHover();
  }

  // Sandboxed host may size the iframe to its content: then nothing scrolls inside it and sticky is dead.
  const autoSized = () => {
    const se = document.scrollingElement || root;
    return se.scrollHeight <= innerHeight + 2 || (screen.height > 0 && innerHeight > screen.height * 1.5);
  };

  // ---- Setup -------------------------------------------------------------------------------
  function start(Cover) {
    T = { Cover, ac: new AbortController(), added: [], ch: [], raf: 0 };
    const svg = Cover.svg || document.getElementById('stage');
    const camera = Cover.camera || document.getElementById('camera');
    const board = Cover.board || document.getElementById('board');
    const cover = document.getElementById('cover');
    const core = document.querySelector('main [data-core]') || document.getElementById('about');
    const secs = [...document.querySelectorAll('main .chapter[data-sector]')]
      .sort((a, b) => a.dataset.sector - b.dataset.sector);
    if (!svg || !camera || !board || !cover || !secs.length) throw new Error('tour DOM not found');
    Object.assign(T, { svg, camera, board, cover, core });

    const g = Cover.geometry || {};
    const S3 = Math.sqrt(3), R = g.R || 62, HR = g.HR || 57;
    const [ox, oy] = g.center || [990, 470];
    const raw = g.cells && g.cells.length ? g.cells
      : [...board.querySelectorAll('polygon[data-q]')].map(el => ({
          q: +el.dataset.q, r: +el.dataset.r, ring: +el.dataset.ring, sector: +el.dataset.sector,
          kind: el.classList.contains('core') ? 'core' : el.classList.contains('empty') ? 'empty' : 'tile' }));
    const cells = raw.map(c => ({ ...c, x: c.x ?? R * S3 * (c.q + c.r / 2), y: c.y ?? R * 1.5 * c.r }));
    Object.assign(T, { HR, IN_R: HR * S3 / 2, O: { x: ox, y: oy }, cells });
    T.coreCell = cells.find(c => c.kind === 'core') || { x: 0, y: 0 };

    const css = el => getComputedStyle(el);
    const cream = css(root).getPropertyValue('--cream').trim() || '#F3F0E8';
    T.ch = secs.map((sec, n) => {
      const i = +sec.dataset.sector;
      const tiles = cells.filter(c => c.kind === 'tile' && c.sector === i);
      if (!tiles.length) throw new Error('no tiles for sector ' + i);
      const cx = avg(tiles, 'x'), cy = avg(tiles, 'y');
      const ring3 = tiles.filter(c => c.ring === 3);
      const focus = nearest(ring3.length ? ring3 : tiles, cx, cy);
      const el = board.querySelector(`.sector[data-i="${i}"] polygon[data-q="${focus.q}"][data-r="${focus.r}"]`);
      const st = css(sec);
      return {
        n, sec, id: sec.id, tiles, focus, el,
        base: el ? (el.getAttribute('fill-opacity') ?? '1') : '1',
        color: st.getPropertyValue('--c').trim() || (el && el.getAttribute('fill')) || cream,
        ink: st.getPropertyValue('--ink').trim() || st.color,
        title: (sec.querySelector('h2') || sec).textContent.trim().replace(/\s+/g, ' '),
        op: -1, fo: -1,
      };
    });
    T.coreInk = core ? css(core).color : '';
    T.cream = cream;

    // Added DOM: wash (inside the stage), scroll track, progress dots, skip link
    const add = (tag, cls, where, how = 'append') => {
      const el = document.createElement(tag); el.className = cls; where[how](el); T.added.push(el); return el;
    };
    T.wash = add('div', 'tour-wash', cover); T.wash.setAttribute('aria-hidden', 'true');
    T.track = core && core.parentNode ? add('div', 'tour-track', core, 'before') : add('div', 'tour-track', cover.parentNode);
    T.track.setAttribute('aria-hidden', 'true');

    const nav = add('nav', 'tour-progress', document.body);
    nav.setAttribute('aria-label', 'Tour progress');
    const dots = T.ch.map(c => [c.id, c.title, c.color]);
    if (core) dots.push([core.id, (core.querySelector('h2') || {}).textContent || 'About and contact', cream]);
    T.dots = dots.map(([id, label, color]) => {
      const a = document.createElement('a');
      a.href = '#' + id; a.setAttribute('aria-label', label.trim()); a.style.setProperty('--hc', color);
      a.innerHTML = '<svg viewBox="0 0 18 20" aria-hidden="true"><polygon points="9,0 17.66,5 17.66,15 9,20 0.34,15 0.34,5"/></svg>';
      nav.append(a); return a;
    });
    if (core && core.id) {
      const skip = add('a', 'tour-skip', document.body, 'prepend');
      skip.href = '#' + core.id; skip.textContent = 'Skip the tour';
    }

    root.classList.add('tour-on');
    layout();
    if (autoSized()) throw new Error('iframe is auto-sized to content');

    const opt = { passive: true, signal: T.ac.signal };
    addEventListener('scroll', kick, opt);
    addEventListener('resize', onResize, opt);
    document.addEventListener('click', onClick, { signal: T.ac.signal });
    document.addEventListener('focusin', onFocusIn, { signal: T.ac.signal });
    addEventListener('hashchange', () => { const tg = targetFor(hashId()); if (tg) goTo(tg, false); }, { signal: T.ac.signal });

    const hash0 = hashId(); // read before the first render rewrites the hash for the cover
    T.active = -2; T.moving = false; T.shown = scrollY - T.top; T.snap = true;
    render(T.shown);
    const deep = () => {
      const tg = T && hash0 && targetFor(hash0);
      if (tg) { if (T.Cover.skipIntro) T.Cover.skipIntro(); jump(tg.y); }
    };
    requestAnimationFrame(deep);
    if (document.readyState !== 'complete') addEventListener('load', deep, { once: true, signal: T.ac.signal });
  }

  function avg(list, key) { return list.reduce((s, c) => s + c[key], 0) / list.length; }
  function nearest(list, x, y) {
    let best = list[0], bd = Infinity;
    for (const c of list) { const d = Math.hypot(c.x - x, c.y - y); if (d < bd) { bd = d; best = c; } }
    return best;
  }
  function hashId() { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ''; } }

  // ---- Camera math -------------------------------------------------------------------------
  // Camera state {fx, fy, k}: focus point in board-local units, drawn at the viewBox centre, zoom k.
  // #camera transform = translate(C - k*(f + O)) scale(k). Cover state (identity) = {C - O, 1}.
  function viewport() {
    const vb = T.svg.viewBox.baseVal;                       // re-read: the cover swaps it under 600px
    const box = T.svg.getBoundingClientRect();
    const W = box.width || innerWidth, H = box.height || innerHeight;
    const s0 = Math.max(W / vb.width, H / vb.height);       // preserveAspectRatio slice = cover scale
    return { w: W / s0, h: H / s0, cx: vb.x + vb.width / 2, cy: vb.y + vb.height / 2 };
  }

  function build(u) {
    const vis = viewport(), { HR, IN_R, O, cells } = T;
    const halfDiag = Math.hypot(vis.w / 2, vis.h / 2);
    const fill = c => ({ fx: c.x, fy: c.y, k: FILL_MARGIN * halfDiag / IN_R }); // inscribed circle covers corners
    const frame = (list, pad) => {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const c of list) { x0 = Math.min(x0, c.x); x1 = Math.max(x1, c.x); y0 = Math.min(y0, c.y); y1 = Math.max(y1, c.y); }
      const k = pad * Math.min(vis.w / (x1 - x0 + 2 * HR), vis.h / (y1 - y0 + 2 * HR));
      return { fx: (x0 + x1) / 2, fy: (y0 + y1) / 2, k };
    };
    const coverCam = { fx: vis.cx - O.x, fy: vis.cy - O.y, k: 1 };
    const segs = []; let y = 0;
    const push = (kind, len, i, from, to) =>
      segs.push({ kind, i, y0: y, y1: (y += len * u), path: zoomPath(from, to, vis.w) });

    push('cover', LEN.cover, -1, coverCam, coverCam);
    let prev = coverCam;
    T.ch.forEach((c, n) => {
      const next = T.ch[n + 1], f = fill(c.focus);
      const outTo = next
        ? frame(c.tiles.concat(next.tiles).filter(t => t.ring <= PAIR_RING), PAIR_PAD)  // partway out, next sector in view
        : frame(cells, OVERVIEW_PAD);                                                   // whole board before the core
      push('in', LEN.in, n, prev, f);
      push('hold', LEN.hold, n, f, f);
      push('out', LEN.out, n, f, outTo);
      prev = outTo;
    });
    push('core', LEN.core, T.ch.length, prev, fill(T.coreCell));
    return { vis, halfDiag, segs, end: y };
  }

  // van Wijk & Nuij smooth zoom (same maths as d3.interpolateZoom): pans pull back, zoom feels uniform.
  function zoomPath(a, b, vw) {
    const RHO = Math.SQRT2, ux0 = a.fx, uy0 = a.fy, w0 = vw / a.k, w1 = vw / b.k;
    const dx = b.fx - ux0, dy = b.fy - uy0, d2 = dx * dx + dy * dy;
    const out = (x, y, w) => ({ fx: x, fy: y, k: vw / w });
    if (d2 < 1e-6) {
      const S = Math.log(w1 / w0) / RHO;
      return t => out(ux0 + t * dx, uy0 + t * dy, w0 * Math.exp(RHO * t * S));
    }
    const d1 = Math.sqrt(d2);
    const b0 = (w1 * w1 - w0 * w0 + 4 * d2) / (4 * w0 * d1);
    const b1 = (w1 * w1 - w0 * w0 - 4 * d2) / (4 * w1 * d1);
    const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1);
    const S = (r1 - r0) / RHO, c0 = Math.cosh(r0), s0 = Math.sinh(r0);
    return t => {
      const s = RHO * t * S + r0, u = w0 / (2 * d1) * (c0 * Math.tanh(s) - s0);
      return out(ux0 + u * dx, uy0 + u * dy, w0 * c0 / Math.cosh(s));
    };
  }

  function apply(cam) {
    const { vis, O } = T, k = cam.k;
    const tf = `translate(${(vis.cx - k * (cam.fx + O.x)).toFixed(2)} ${(vis.cy - k * (cam.fy + O.y)).toFixed(2)}) scale(${k.toFixed(5)})`;
    if (tf !== T.tf) { T.tf = tf; T.camera.setAttribute('transform', tf); }
  }

  // ---- Layout and resize -------------------------------------------------------------------
  function layout() {
    const w = innerWidth, h = innerHeight;
    // Keep the vh unit through small height-only changes (mobile toolbars) so segments don't shift.
    if (!T.u || w !== T.w || Math.abs(h - T.u) / T.u > 0.2) T.u = h;
    T.w = w;
    Object.assign(T, build(T.u));
    const coverH = T.cover.offsetHeight;
    // About enters the viewport bottom exactly when the core dive (+settle) ends.
    T.track.style.height = Math.max(0, T.end + LEN.settle * T.u + h - coverH) + 'px';
    T.top = T.track.getBoundingClientRect().top + scrollY - coverH; // chapters are fixed: track follows cover
    T.tf = '';
  }
  const aboutTop = () => (T.core ? T.core.getBoundingClientRect().top + scrollY : T.top + T.end);

  function onResize() {
    if (T.resizing) return;
    T.resizing = true;
    requestAnimationFrame(() => {             // after the cover's own resize handler has swapped the viewBox
      if (!T) return;
      T.resizing = false;
      if (autoSized()) { stop(); return; }
      const p = scrollY - T.top, after = p >= T.end ? scrollY - aboutTop() : null;
      const s = segAt(p), idx = T.segs.indexOf(s), t = clamp01((p - s.y0) / (s.y1 - s.y0));
      layout();
      const ns = T.segs[idx];
      const y = after != null ? aboutTop() + after : T.top + ns.y0 + t * (ns.y1 - ns.y0);
      jump(y);
    });
  }

  // ---- Frame loop --------------------------------------------------------------------------
  function kick() { if (T && !T.raf) T.raf = requestAnimationFrame(tick); }
  function tick(now) {
    T.raf = 0;
    const target = scrollY - T.top, dt = T.last ? Math.min(64, now - T.last) : 16;
    let shown = T.shown + (target - T.shown) * (1 - Math.exp(-dt / SMOOTH_MS));
    // Snap tiny remainders and huge jumps (scrollbar drags): never fly through several sectors.
    if (T.snap || Math.abs(target - shown) < 0.5 || Math.abs(target - T.shown) > FAR * T.u) shown = target;
    T.snap = false; T.shown = shown; T.last = now;
    render(shown);
    if (shown !== target) kick(); else T.last = 0;
  }
  function segAt(p) {
    for (const s of T.segs) if (p < s.y1) return s;
    return T.segs[T.segs.length - 1];
  }

  function render(p) {
    const s = segAt(p), t = clamp01((p - s.y0) / (s.y1 - s.y0)), n = s.i;
    const cam = s.path(ease(t));
    apply(cam);

    // Wash = how far the focus tile overshoots covering the screen (board units), so it only
    // appears once the tile's colour already fills every corner: the swap is invisible.
    let wash = 0, content = 0, fo = 0;
    const c = T.ch[n];
    if (c) {
      const spare = T.IN_R - T.halfDiag / cam.k - Math.hypot(cam.fx - c.focus.x, cam.fy - c.focus.y);
      wash = clamp01(spare / WASH_SPAN);
      content = Math.min(wash, s.kind === 'in' ? ramp(t, 0.75, 1) : s.kind === 'hold' ? 1 - ramp(t, 0.8, 1) : 0);
      fo = s.kind === 'in' ? ramp(t, 0, 0.6) : s.kind === 'hold' ? 1 : 1 - ramp(t, 0.4, 1);
      if (T.washN !== n) { T.washN = n; T.wash.style.background = c.color; }
    }
    wash = +wash.toFixed(3);
    if (wash !== T.washOp) { T.washOp = wash; T.wash.style.opacity = wash; }
    root.classList.toggle('tour-covered', wash >= 1);
    T.ch.forEach((ch, j) => paint(ch, j === n ? content : 0, j === n ? fo : 0));

    const moving = p > MOVE_AT * T.u;
    if (moving !== T.moving) {
      T.moving = moving;
      root.classList.toggle('tour-moving', moving);
      const fn = moving ? T.Cover.pauseHover : T.Cover.resumeHover;
      if (fn) fn.call(T.Cover);
    }

    const last = T.ch.length;
    let a = s.kind === 'cover' ? -1 : s.kind === 'hold' ? n
      : s.kind === 'in' ? (t < 0.5 ? n - 1 : n) : s.kind === 'out' ? (t < 0.5 ? n : n + 1) : last;
    if (p >= T.end) a = last;
    if (a !== T.active) setActive(a);

    // Wordmark ink follows what is actually behind it, not the active chapter.
    const ink = c && wash > 0.5 ? c.ink
      : (s.kind === 'core' && t > 0.85) || p >= T.end ? (T.coreInk || T.cream) : T.cream;
    if (ink !== T.ink) { T.ink = ink; root.style.setProperty('--tour-ink', ink); }
  }

  function paint(c, content, fo) {
    content = +content.toFixed(3);
    if (content !== c.op) {
      c.op = content;
      c.sec.style.opacity = content;
      c.sec.style.translate = content < 1 ? `0 ${((1 - content) * 18).toFixed(1)}px` : '';
      c.sec.classList.toggle('is-live', content > 0.5);
    }
    if (c.el) {
      const b = parseFloat(c.base) || 1, v = +(b + (1 - b) * fo).toFixed(3); // focus tile goes fully opaque
      if (v !== c.fo) { c.fo = v; c.el.setAttribute('fill-opacity', v); }
    }
  }

  function setActive(a) {
    T.active = a;
    T.dots.forEach((d, j) => (j === a ? d.setAttribute('aria-current', 'step') : d.removeAttribute('aria-current')));
    const c = T.ch[a], isCore = a === T.ch.length;
    replaceHash(c ? '#' + c.id : isCore && T.core && T.core.id ? '#' + T.core.id : '');
  }
  function replaceHash(h) {
    if (location.hash === h || (!h && !location.hash)) return;
    try { history.replaceState(history.state, '', h || location.pathname + location.search); } catch { /* sandboxed */ }
  }

  // ---- Navigation --------------------------------------------------------------------------
  function targetFor(id) {
    if (!T) return null;
    if (id === '' || id === 'top' || id === 'cover') return { y: T.top, hash: '' };
    if (id === 'work') id = T.ch[0].id;
    const el = document.getElementById(id);
    if (!el) return null;
    const sec = el.closest('.chapter'), c = T.ch.find(x => x.sec === sec);
    if (c) {
      const s = T.segs.find(x => x.kind === 'hold' && x.i === c.n);
      return { y: T.top + s.y0 + HOLD_AT * (s.y1 - s.y0), hash: '#' + c.id, el: c.sec };
    }
    if (T.core && T.core.contains(el)) {
      return { y: el === T.core ? aboutTop() : el.getBoundingClientRect().top + scrollY, hash: '#' + id, el };
    }
    return null; // not part of the tour: let the browser handle it
  }

  function jump(y) {
    scrollTo({ top: y, behavior: 'instant' });
    T.snap = true; kick();
  }

  function goTo(tg, focus) {
    const done = () => {
      replaceHash(tg.hash);
      if (focus && tg.el) {
        if (!tg.el.matches('a,button,input,select,textarea,[tabindex]')) tg.el.setAttribute('tabindex', '-1');
        T.ignoreFocus = true; tg.el.focus({ preventScroll: true }); T.ignoreFocus = false;
      }
    };
    if (Math.abs(tg.y - scrollY) <= FAR * T.u) { scrollTo({ top: tg.y, behavior: 'smooth' }); done(); return; }
    root.classList.add('tour-dip');                     // far: fade out, jump, fade back in
    clearTimeout(T.dipTimer);
    T.dipTimer = setTimeout(() => {
      if (!T) return;
      jump(tg.y); done();
      requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('tour-dip')));
    }, DIP_MS);
  }

  function onClick(e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    let id; try { id = decodeURIComponent(a.getAttribute('href').slice(1)); } catch { return; }
    const tg = targetFor(id);
    if (!tg) return;
    e.preventDefault();
    goTo(tg, e.detail === 0 || a.classList.contains('tour-skip')); // move focus for keyboard activation
  }

  // Tabbing into a hidden chapter brings that chapter on screen.
  function onFocusIn(e) {
    if (T.ignoreFocus || !e.target.closest) return;
    const c = T.ch.find(x => x.sec === e.target.closest('.chapter'));
    if (c && c.n !== T.active) jump(targetFor(c.id).y);
  }
})();
