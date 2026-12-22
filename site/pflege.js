/* /pflegeplan — the wall calendar (2026-12-22). Markup and every price come from _build/angebote-2027.mjs (#pp-data).
   This file owns the calendar: real days from today on, Sundays and Austrian holidays closed, a tap on a day sets the
   start, the later visits follow the rhythm, the sheets flip like paper (tap, swipe, arrow keys). Then the year poster,
   the prices per vehicle size, the films, the small print. CSP: no inline markup styles, no innerHTML. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const dataEl = $('#pp-data');
  if (!dataEl) return;
  const D = JSON.parse(dataEl.textContent);
  const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const eur = (n) => `${n.toLocaleString('de-DE')} €`;
  const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };

  /* ---------------------------------------------------------------- days */
  const MON = ['Jänner', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const WD = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  const day = (y, m, d) => new Date(y, m, d);
  const plus = (x, n) => day(x.getFullYear(), x.getMonth(), x.getDate() + n);
  const key = (x) => x.getFullYear() * 10000 + x.getMonth() * 100 + x.getDate();
  const len = (y, m) => day(y, m + 1, 0).getDate();
  const feast = {};
  function holidays(y) {                          // Austria's public holidays
    if (feast[y]) return feast[y];
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const n = h + l - 7 * m + 114;
    const easter = day(y, Math.floor(n / 31) - 1, (n % 31) + 1);
    const fix = [[0, 1], [0, 6], [4, 1], [7, 15], [9, 26], [10, 1], [11, 8], [11, 25], [11, 26]].map(([mm, dd]) => key(day(y, mm, dd)));
    return (feast[y] = new Set([...fix, ...[1, 39, 50, 60].map((q) => key(plus(easter, q)))]));
  }
  const closed = (x) => x.getDay() === 0 || holidays(x.getFullYear()).has(key(x));
  const open = (x) => { while (closed(x)) x = plus(x, 1); return x; };
  const long = (x, year) => `${WD[x.getDay()]}, ${x.getDate()}. ${MON[x.getMonth()]}${year ? ` ${x.getFullYear()}` : ''}`;

  const later = (a, b) => (a > b ? a : b);
  const now = new Date();
  const today = day(now.getFullYear(), now.getMonth(), now.getDate());
  const MIN = later(plus(today, 1), day(2027, 0, 7));                         // the 2027 plan: first open day of the new year
  let first = later(plus(today, 7), day(D.first.y, D.first.m, D.first.d));
  while (first.getDay() !== 2 || closed(first)) first = plus(first, 1);       // the example starts on a Tuesday
  const BASE = { y: first.getFullYear(), m: first.getMonth() };
  const PAGES = 15;
  const monthAt = (i) => { const x = day(BASE.y, BASE.m + i, 1); return { y: x.getFullYear(), m: x.getMonth() }; };
  const indexOf = (x) => (x.getFullYear() - BASE.y) * 12 + x.getMonth() - BASE.m;

  const s = { start: first, r: D.def.r, g: D.def.g, i: 0, picked: false, asked: false };

  function visits() {
    const { d, m } = D.rhythms[s.r];
    const out = [];
    const end = day(BASE.y, BASE.m + PAGES + 12, 1);
    for (let k = 1; k < 80; k++) {
      let x;
      if (d) x = plus(s.start, d * k);
      else {
        const y = s.start.getFullYear(), mm = s.start.getMonth() + m * k;
        const t = day(y, mm, 1);
        x = day(y, mm, Math.min(s.start.getDate(), len(t.getFullYear(), t.getMonth())));
      }
      if (x >= end) break;
      out.push(open(x));
    }
    return out;
  }
  let list = visits();
  let hit = new Set(list.map(key));

  /* ---------------------------------------------------------------- the pen */
  const PEN = [
    'M44 7C30 1 9 6 6 22 3 38 20 45 36 43 52 41 58 28 53 17 48 6 32 3 18 8',
    'M38 5C22 1 6 10 6 25 6 39 22 45 37 42 51 39 57 26 52 15 47 5 34 3 24 6',
    'M47 9C36 0 13 3 7 18 1 34 15 45 32 44 49 43 58 31 54 19 50 8 38 4 27 6',
  ];
  const NS = 'http://www.w3.org/2000/svg';
  function pen(k, delay) {
    const v = document.createElementNS(NS, 'svg');
    v.setAttribute('class', 'cl-pen');
    v.setAttribute('viewBox', '0 0 60 48');
    v.setAttribute('preserveAspectRatio', 'none');
    v.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', PEN[k % 3]);
    p.setAttribute('pathLength', '1');
    if (delay) p.style.animationDelay = `${delay}ms`;
    v.style.transform = `rotate(${(k * 7) % 17 - 8}deg)`;
    v.appendChild(p);
    return v;
  }
  /** class + mark of a day: the Grundreinigung a filled spot, a visit a circle */
  function mark(cell, x, draw, delay) {
    const q = key(x);
    if (q === key(s.start)) cell.classList.add('is-grund');
    else if (x > s.start && hit.has(q)) { cell.classList.add('is-visit'); cell.appendChild(pen(x.getDate() + x.getMonth(), draw ? delay : 0)); }
    else return false;
    if (draw) cell.classList.add('is-draw');
    return true;
  }

  /* ---------------------------------------------------------------- a sheet */
  const cal = $('[data-cal]');
  const page = $('[data-page]');
  const prev = $('[data-prev]');
  const next = $('[data-next]');
  function sheet(i, draw = false, wait = 0) {
    const { y, m } = monthAt(i);
    const pic = D.pics[m];
    const root = el('div', 'cl-sheet');
    const img = el('img', 'cl-ph');
    img.sizes = D.picSizes;
    img.srcset = `${pic.a} 800w, ${pic.b} 1400w`;
    img.src = pic.b;
    img.alt = pic.alt;
    img.draggable = false;
    img.style.objectPosition = `50% ${pic.y}%`;
    const low = el('div', 'cl-low');
    const name = el('p', 'cl-m');
    name.append(el('b', '', MON[m]), el('span', '', String(y)));
    const g = el('div', 'cl-g');
    const w = el('div', 'cl-w');
    w.setAttribute('aria-hidden', 'true');
    ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].forEach((t) => w.appendChild(el('span', '', t)));
    const days = el('div', 'cl-days');
    const lead = (day(y, m, 1).getDay() + 6) % 7;
    for (let k = 0; k < lead; k++) days.appendChild(el('span', 'cl-d'));
    let n = 0;
    let stop = null;
    for (let d = 1; d <= len(y, m); d++) {
      const x = day(y, m, d);
      const can = x >= MIN && !closed(x);
      const c = el(can ? 'button' : 'span', 'cl-d');
      c.appendChild(el('i', '', String(d)));
      if (closed(x)) c.classList.add('is-so');
      if (x < MIN) c.classList.add('is-off');
      const on = mark(c, x, draw, wait + n * 160);
      if (on) n++;
      if (can) {
        c.type = 'button';
        c.dataset.day = String(d);
        c.tabIndex = -1;
        const grund = c.classList.contains('is-grund');
        c.setAttribute('aria-label', `${long(x, true)}${grund ? `, ${D.grund}` : on ? ', Pflegetermin' : ''}`);
        c.setAttribute('aria-pressed', String(grund));
        if (!stop || grund) stop = c;
      }
      days.appendChild(c);
    }
    if (stop) stop.tabIndex = 0;
    g.append(w, days);
    low.append(name, g);
    root.append(img, low);
    return root;
  }
  /** the next photos are fetched before they are needed, so a flip never uncovers a blank sheet */
  function warm(i) {
    [i + 1, i + 2, i - 1].forEach((k) => {
      if (k < 0 || k >= PAGES) return;
      const p = D.pics[monthAt(k).m];
      const im = new Image();
      im.sizes = D.picSizes;
      im.srcset = `${p.a} 800w, ${p.b} 1400w`;
      im.src = p.b;
    });
  }
  function frame() {
    prev.disabled = s.i === 0;
    next.disabled = s.i === PAGES - 1;
    cal.dataset.left = String(Math.min(3, PAGES - 1 - s.i));
  }

  /* ---------------------------------------------------------------- the flip: the sheet hangs on the wire and bends in twelve strips */
  const N = 12;
  let fl = null;                                  // { dir, p, layer, strips, shades, cast, raf }
  function lift(dir) {
    const src = dir > 0 ? $('.cl-sheet', page) : sheet(s.i - 1);
    const H = page.offsetHeight;
    const h = H / N;
    const layer = el('div', 'cl-flip');
    layer.setAttribute('aria-hidden', 'true');
    layer.inert = true;
    const strips = [];
    const shades = [];
    let host = layer;
    for (let k = 0; k < N; k++) {
      const st = el('div', 'cl-s');
      st.style.top = k ? `${h}px` : '0px';
      st.style.height = `${h}px`;
      const face = el('div', 'cl-face');
      const c = src.cloneNode(true);
      c.style.marginTop = `${-k * h}px`;
      c.style.height = `${H}px`;
      $$('.is-draw', c).forEach((q) => q.classList.remove('is-draw'));
      const sh = el('div', 'cl-shade');
      face.append(c, sh);
      st.append(face, el('div', 'cl-back'));
      host.appendChild(st);
      host = st;
      strips.push(st);
      shades.push(sh);
    }
    const cast = el('div', 'cl-cast');
    if (dir > 0) page.replaceChildren(sheet(s.i + 1, true, 420));
    page.append(cast, layer);
    fl = { dir, p: dir > 0 ? 0 : 1, layer, strips, shades, cast, raf: 0 };
    pose(fl.p);
  }
  function pose(p) {
    fl.p = p;
    const base = 108 * p ** 1.3;
    const bend = 6.4 * Math.sin(Math.PI * Math.min(1, p * 1.06));
    const dim = (deg) => (.4 * Math.min(1, Math.max(0, deg) / 95)).toFixed(3);
    fl.strips.forEach((st, k) => {
      st.style.transform = `rotateX(${(k ? bend : base).toFixed(2)}deg)`;
      const a = base + bend * k;                  // the paper turns away from the light, evenly from strip to strip
      fl.shades[k].style.background = `linear-gradient(rgba(27, 20, 8, ${dim(a - bend / 2)}), rgba(27, 20, 8, ${dim(a + bend / 2)}))`;
    });
    fl.layer.style.setProperty('--o', String(p > .86 ? Math.max(0, (1 - p) / .14) : 1));      // on the faces: opacity on the layer would flatten the 3D
    fl.cast.style.opacity = String(.26 * (1 - p) * Math.min(1, p * 8));
  }
  function drop(done) {
    cancelAnimationFrame(fl.raf);
    const { dir } = fl;
    fl.layer.remove();
    fl.cast.remove();
    fl = null;
    if (done) { s.i += dir; if (dir < 0) page.replaceChildren(sheet(s.i)); warm(s.i); }
    else if (dir > 0) page.replaceChildren(sheet(s.i));
    frame();
  }
  /** let the sheet fall to p = 0 or 1; done = the month has changed */
  function fall(done, ms) {
    const from = fl.p;
    const to = done === (fl.dir > 0) ? 1 : 0;
    const t0 = performance.now();
    const T = Math.max(160, ms * Math.abs(to - from));
    const me = fl;
    const step = (t) => {
      if (fl !== me) return;
      const q = Math.min(1, Math.max(0, (t - t0) / T));
      pose(from + (to - from) * (q < .5 ? 2 * q * q : 1 - (2 - 2 * q) ** 2 / 2));
      if (q < 1) me.raf = requestAnimationFrame(step);
      else drop(done);
    };
    me.raf = requestAnimationFrame(step);
  }
  function go(dir) {
    if (fl) drop(true);
    if (s.i + dir < 0 || s.i + dir >= PAGES) return;
    if (CALM) { s.i += dir; page.replaceChildren(sheet(s.i)); warm(s.i); frame(); return; }
    lift(dir);
    fall(true, 820);
  }
  prev.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));

  /* finger or mouse: pull the sheet sideways (or up with the mouse); a short pull lets it fall back */
  let grab = null;
  let dragged = false;
  page.addEventListener('pointerdown', (e) => {
    if (CALM || e.button || !e.isPrimary) return;
    if (fl) drop(true);
    dragged = false;
    grab = { x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId, dir: 0, up: false };
  });
  page.addEventListener('pointermove', (e) => {
    if (!grab || e.pointerId !== grab.id) return;
    const dx = e.clientX - grab.x;
    const dy = e.clientY - grab.y;
    if (!grab.dir) {
      const up = e.pointerType === 'mouse' && Math.abs(dy) > Math.abs(dx);
      if (Math.abs(up ? dy : dx) < 10 || (!up && Math.abs(dy) > Math.abs(dx))) return;
      const dir = (up ? dy : dx) < 0 ? 1 : -1;
      if (s.i + dir < 0 || s.i + dir >= PAGES) { grab = null; return; }
      grab.dir = dir;
      grab.up = up;
      dragged = true;
      lift(dir);
      page.setPointerCapture(e.pointerId);
    }
    const way = Math.max(0, (grab.up ? -dy : -dx) * grab.dir);
    const q = Math.min(1, way / (grab.up ? page.offsetHeight * .8 : page.offsetWidth * .7));
    pose(grab.dir > 0 ? q : 1 - q);
    grab.q = q;
    grab.fast = way / Math.max(1, e.timeStamp - grab.t) > .45;
  });
  const letGo = (e) => {
    if (!grab || e.pointerId !== grab.id) return;
    const { dir, q, fast } = grab;
    grab = null;
    if (dir && fl) fall(e.type === 'pointerup' && (q > .32 || (fast && q > .06)), 700);
  };
  page.addEventListener('pointerup', letGo);
  page.addEventListener('pointercancel', letGo);

  /* ---------------------------------------------------------------- choosing the start day */
  page.addEventListener('click', (e) => {
    if (dragged) { dragged = false; return; }
    const b = e.target.closest('button[data-day]');
    if (b) { const { y, m } = monthAt(s.i); pick(day(y, m, Number(b.dataset.day)), e.detail === 0); return; }
    if (e.target.closest('.cl-ph')) go(1);
  });
  function pick(x, focus) {
    s.start = x;
    s.picked = true;
    s.asked = true;
    update();
    page.replaceChildren(sheet(s.i, !CALM));
    if (focus) { const b = $('.is-grund', page); if (b) b.focus({ preventScroll: true }); }
  }
  page.addEventListener('keydown', (e) => {
    const b = e.target.closest('button[data-day]');
    if (!b) return;
    const { y, m } = monthAt(s.i);
    let x = day(y, m, Number(b.dataset.day));
    const mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (mv) { do x = plus(x, mv); while (closed(x)); }
    else if (e.key === 'PageDown') x = open(day(y, m + 1, 1));
    else if (e.key === 'PageUp') x = open(day(y, m - 1, 1));
    else return;
    e.preventDefault();
    x = later(x, open(MIN));
    const i = indexOf(x);
    if (i < 0 || i >= PAGES) return;
    if (i !== s.i) { s.i = i; page.replaceChildren(sheet(i)); warm(i); frame(); }
    const t = $(`button[data-day="${x.getDate()}"]`, page);
    if (t) { $$('button.cl-d', page).forEach((q) => { q.tabIndex = q === t ? 0 : -1; }); t.focus({ preventScroll: true }); }
  });

  /* ---------------------------------------------------------------- the year poster */
  const year = $('[data-year]');
  function poster(quick) {
    const frag = document.createDocumentFragment();
    const m0 = indexOf(s.start);
    let n = 0;
    for (let i = m0; i < m0 + 12; i++) {
      const { y, m } = monthAt(i);
      const box = el('div', 'yr-mo');
      box.appendChild(el('b', '', MON[m]));
      const g = el('div', 'yr-d');
      const lead = (day(y, m, 1).getDay() + 6) % 7;
      for (let k = 0; k < lead; k++) g.appendChild(el('span'));
      for (let d = 1; d <= len(y, m); d++) {
        const c = el('span');
        c.appendChild(el('i', '', String(d)));
        if (mark(c, day(y, m, d), !CALM, n * (quick ? 22 : 70))) n++;
        g.appendChild(c);
      }
      box.appendChild(g);
      frag.appendChild(box);
    }
    year.replaceChildren(frag);
    const end = day(s.start.getFullYear(), s.start.getMonth() + 12, 1);
    $('[data-year-sr]').textContent = `${D.grund} am ${long(s.start, true)}. Danach: ${list.filter((x) => x < end).map((x) => long(x)).join('; ')}.`;
  }
  if ('IntersectionObserver' in window && !CALM) {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { year.classList.add('is-live'); io.disconnect(); } }, { threshold: .25 });
    io.observe(year);
  } else year.classList.add('is-live');

  /* ---------------------------------------------------------------- words, links, legend */
  const waLink = (t) => `https://wa.me/${D.wa}?text=${encodeURIComponent(t)}`;
  function update() {
    list = visits();
    hit = new Set(list.map(key));
    const r = D.rhythms[s.r];
    $('[data-sum]').textContent = `${s.picked ? 'Ihr Wunsch' : 'Zum Beispiel'}: Start am ${long(s.start)}, dann ${r.label}.`;
    const extra = s.picked ? ` Start am liebsten am ${long(s.start, true)}, dann ${r.label}.` : s.asked ? ` Am liebsten ${r.label}.` : '';
    $$('[data-wa]').forEach((a) => { a.href = waLink(D.waText + extra); });
    const [a, b] = $$('.cl-k i');
    a.textContent = String(s.start.getDate());
    b.textContent = String(list[0].getDate());
    $$('[data-rhythm]').forEach((box) => choose(box, r.slug));
    $$('[data-row]').forEach((q) => q.classList.toggle('is-on', q.dataset.row === r.slug));
    poster(s.asked);
  }

  /* ---------------------------------------------------------------- switches (radio groups, arrow keys) */
  function choose(box, v) {
    $$('[role="radio"]', box).forEach((b) => {
      const on = (b.dataset.v ?? b.dataset.g) === v;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    });
  }
  function radios(box, fn) {
    const all = $$('[role="radio"]', box);
    all.forEach((b, i) => b.addEventListener('click', () => fn(i)));
    box.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const i = (all.indexOf(document.activeElement) + d + all.length) % all.length;
      all[i].focus();
      fn(i);
    });
  }
  $$('[data-rhythm]').forEach((box) => radios(box, (i) => {
    if (i === s.r) return;
    s.r = i;
    s.asked = true;
    if (fl) drop(true);
    update();
    page.replaceChildren(sheet(s.i, !CALM));
  }));

  function size(g) {
    s.g = g;
    const z = D.sizes[g];
    $$('[data-size]').forEach((b) => choose(b, z.slug));
    $$('.pp-tsz').forEach((b) => choose(b, String(g)));
    $$('.pp-table').forEach((t) => t.setAttribute('data-g', String(g)));
    const row = (q) => { const [p, r] = q.split('|'); return D.plan.find((x) => x.slug === p).rows.find((x) => x.slug === r); };
    $$('[data-price]').forEach((q) => { q.textContent = eur(row(q.dataset.price).prices[g]); });
    $$('[data-was]').forEach((q) => { q.textContent = `statt ${eur(row(q.dataset.was).was[g])}`; });
    $$('[data-size-name]').forEach((q) => { q.textContent = z.name; });
    $$('[data-wa-rundum]').forEach((a) => { a.href = waLink(`${D.waText} Rundum-sorglos, ${z.name}.`); });
  }
  $$('[data-size], .pp-tsz').forEach((b) => radios(b, size));

  /* ---------------------------------------------------------------- films: only on screen, with a stop button */
  const films = $$('[data-film]');
  const stop = $('[data-films]');
  let off = CALM;
  const seen = new Set();
  const run = () => films.forEach((v) => { if (!off && seen.has(v)) { const p = v.play(); if (p) p.catch(() => {}); } else v.pause(); });
  if (films.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))); run(); }, { threshold: .15 });
    films.forEach((v) => io.observe(v));
    const show = () => { stop.classList.toggle('is-off', off); stop.setAttribute('aria-label', off ? 'Filme abspielen' : 'Filme anhalten'); };
    stop.hidden = false;
    stop.addEventListener('click', () => { off = !off; show(); run(); });
    show();
  }

  /* ---------------------------------------------------------------- „Mehr anzeigen", footnotes */
  $$('.pp-mb').forEach((b) => b.addEventListener('click', () => {
    const t = document.getElementById(b.getAttribute('aria-controls'));
    const on = !t.classList.contains('is-open');
    t.classList.toggle('is-open', on);
    b.setAttribute('aria-expanded', String(on));
    b.textContent = on ? 'Weniger anzeigen' : 'Mehr anzeigen';
  }));
  if (innerWidth < 700) $$('[data-fold]').forEach((d) => { d.open = false; });     // phones: the prices above say it all, the table waits
  $$('.pp-fnm').forEach((a) => a.addEventListener('click', () => { $('#pp-fine').open = true; }));

  /* ---------------------------------------------------------------- start: the pen draws the example, the sheet lifts once */
  $$('[data-ctl]').forEach((q) => { q.hidden = false; });
  update();
  page.replaceChildren(sheet(0, !CALM, 500));
  frame();
  warm(0);
  if (!CALM && page.getBoundingClientRect().top < innerHeight * .7) {
    setTimeout(() => {
      if (fl || grab || s.i || s.asked || document.hidden) return;
      lift(1);
      const me = fl;
      const t0 = performance.now();
      const step = (t) => {
        if (fl !== me) return;
        const q = Math.max(0, (t - t0) / 1100);
        if (q >= 1) { drop(false); return; }
        pose(.2 * Math.sin(Math.PI * q) ** 1.5);
        me.raf = requestAnimationFrame(step);
      };
      me.raf = requestAnimationFrame(step);
    }, 1900);
  }
})();
