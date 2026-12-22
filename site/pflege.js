/* /pflegeplan — TOOL variant (BUILD-SPEC-TOOL.md §3). Markup and every price come from _build/angebote-2027.mjs
   (the #pp-data block holds his table, already read). This file reacts to input: the four services, Rhythmus and Fahrzeug
   (radiogroups, arrow keys), prices, WhatsApp links, the URL state, the size switch above the price table, and the stage:
   the 3D car that gets dirty between two appointments and is washed at each one. CSP: no inline styles, no innerHTML. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const dataEl = $('#pp-data');
  if (!dataEl) return;
  const { plan, sizes, def, wa, waText, grund } = JSON.parse(dataEl.textContent);
  const s = { l: def.l, r: def.r, g: def.g };
  const eur = (n) => `${n.toLocaleString('de-DE')} €`;
  const lower = (t) => t[0].toLowerCase() + t.slice(1);
  const out = (k) => (k.startsWith('tile-') ? $$(`[data-tile="${k.slice(5)}"]`) : $$(`[data-out="${k}"]`));
  const setText = (k, t) => out(k).forEach((el) => { if (el.textContent !== t) el.textContent = t; });

  const stripR = $('.hk-tabs[data-k="r"]');
  const stripG = $('.hk-tabs[data-k="g"]');

  /* ---------------------------------------------------------------- the tab marker */
  function place(strip) {
    const on = $('.hk-tab.is-on', strip);
    const ind = $('.hk-ind', strip);
    if (!on || !ind) return;
    ind.style.width = `${on.offsetWidth}px`;
    ind.style.transform = `translateX(${on.offsetLeft}px)`;
  }
  /** jump without a transition (first paint, option set rebuilt, resize) */
  function jump(strip) {
    strip.classList.remove('is-live');
    place(strip);
    void strip.offsetWidth;                       // commit the jump before the transition comes back
    strip.classList.add('is-live');
  }

  function selectTab(strip, btn) {
    $$('.hk-tab', strip).forEach((b) => {
      const on = b === btn;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    place(strip);
  }

  let shown = '';
  /* the rhythm options belong to the service: rebuilt (hard cut) when the service changes */
  function buildRhythm() {
    const p = plan[s.l];
    const have = $$('.hk-tab', stripR).map((b) => b.dataset.v).join('|');
    const want = p.rows.map((r) => r.slug).join('|');
    if (have !== want) {
      $$('.hk-tab', stripR).forEach((b) => b.remove());
      p.rows.forEach((r) => {
        const b = document.createElement('button');
        b.className = 'hk-tab';
        b.type = 'button';
        b.setAttribute('role', 'radio');
        b.dataset.k = 'r';
        b.dataset.v = r.slug;
        const n = document.createElement('span');
        n.className = 'pp-opt-n';
        n.textContent = r.label;
        if (r.tag) { const t = document.createElement('small'); t.textContent = r.tag; n.append(' ', t); }
        const pr = document.createElement('span');
        pr.className = 'pp-opt-p';
        b.append(n, pr);
        stripR.appendChild(b);
      });
      selectTab(stripR, $$('.hk-tab', stripR)[s.r]);
      jump(stripR);
      return;
    }
    selectTab(stripR, $$('.hk-tab', stripR)[s.r]);
  }

  /* the row a service shows for a rhythm: keep it, else the page default (jeden Monat), else its first row */
  function rowFor(q, slug) {
    const k = q.rows.findIndex((r) => r.slug === slug);
    const d = q.rows.findIndex((r) => r.slug === plan[def.l].rows[def.r].slug);
    return q.rows[k >= 0 ? k : Math.max(d, 0)];
  }
  /** the total changes with a 150 ms fade (CSS), never a counter */
  function fade(els) {
    els.forEach((el) => { el.classList.remove('is-new'); void el.offsetWidth; el.classList.add('is-new'); });
  }

  /* ---------------------------------------------------------------- render: text swaps only */
  function render() {
    const p = plan[s.l];
    const row = p.rows[s.r];
    const g = sizes[s.g];
    const n = row.prices[s.g];

    $$('input[name="pp-l"]').forEach((el) => { el.checked = el.value === p.slug; });
    buildRhythm();
    selectTab(stripG, $$('.hk-tab', stripG)[s.g]);
    // the price table on phones shows the planner's size only (all three stay in the DOM)
    $$('.pp-table').forEach((t) => t.setAttribute('data-g', String(s.g)));
    $$('.pp-tsz-b').forEach((b) => {
      const on = Number(b.dataset.g) === s.g;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    });

    // the chosen service's text (all four are in the DOM, the others [hidden])
    $$('[data-desc]').forEach((el) => { el.hidden = el.dataset.desc !== p.slug; });
    setText('sum', `${row.label} · ${g.name}`);
    setText('name', p.name);
    setText('size', g.name);
    // each rhythm option shows its own price for this size; each photo the price it would show if chosen
    $$('.hk-tab', stripR).forEach((b, i) => { const pr = $('.pp-opt-p', b); if (pr && p.rows[i]) pr.textContent = eur(p.rows[i].prices[s.g]); });
    plan.forEach((q) => {
      const r = rowFor(q, row.slug);
      setText(`tile-${q.slug}`, eur(r.prices[s.g]));
      $$(`[data-tile-u="${q.slug}"]`).forEach((el) => { el.textContent = lower(r.unit); });
    });
    const before = out('price')[0] && out('price')[0].textContent;
    setText('price', eur(n));
    if (before && before !== eur(n)) fade($$('.pp-num'));
    out('was').forEach((el) => { el.hidden = !row.was; el.textContent = row.was ? `statt ${eur(row.was[s.g])}` : ''; });
    setText('unit', row.unit);
    setText('unit-l', lower(row.unit));
    setText('count', row.count);
    out('tag').forEach((el) => { el.hidden = !p.rundum; });
    $$('[data-politur]').forEach((el) => { el.hidden = !p.rundum; });
    setText('year-sr', `${grund}, danach ${row.count}.`);

    // the dots of the year: the Grundreinigung, then exactly row.times visits
    out('dots').forEach((ol) => {
      if (ol.children.length === row.times + 1) return;
      const frag = document.createDocumentFragment();
      for (let i = 0; i <= row.times; i++) {
        const li = document.createElement('li');
        li.className = i ? 'pp-dot' : 'pp-dot pp-dot--grund';
        frag.appendChild(li);
      }
      ol.replaceChildren(frag);
      ol.classList.toggle('is-dense', row.times > 14);
    });

    const href = `https://wa.me/${wa}?text=${encodeURIComponent(`${waText} ${p.name}, ${row.label}, ${g.name}.`)}`;
    out('wa').forEach((a) => { a.href = href; });
    const key = `${s.l}/${row.times}`;
    if (key !== shown) { const l = shown && shown.split('/')[0]; shown = key; scene(l !== String(s.l)); }
  }

  /* ---------------------------------------------------------------- URL state */
  function writeHash() {
    const p = plan[s.l];
    history.replaceState(null, '', `#leistung=${p.slug}&rhythmus=${p.rows[s.r].slug}&fahrzeug=${sizes[s.g].slug}`);
  }
  /** `#leistung=…&rhythmus=…&fahrzeug=…`, and the old `#planer`, `#planer?r=…`, `#planer?l=…&r=…&g=…`. */
  function readHash() {
    const h = location.hash;
    let q;
    if (/^#leistung=/.test(h)) q = new URLSearchParams(h.slice(1));
    else if (/^#planer\?/.test(h)) {
      const o = new URLSearchParams(h.slice(h.indexOf('?') + 1));
      q = new URLSearchParams();
      if (o.get('l')) q.set('leistung', o.get('l'));
      if (o.get('r')) q.set('rhythmus', o.get('r'));
      if (o.get('g')) q.set('fahrzeug', o.get('g'));
    } else return /^#planer$/.test(h);
    const li = plan.findIndex((p) => p.slug === q.get('leistung'));
    if (li >= 0) s.l = li;
    const rs = q.get('rhythmus');
    let ri = rs ? plan[s.l].rows.findIndex((r) => r.slug === rs) : -1;
    if (ri < 0 && rs && li < 0) {           // a rhythm alone: the first service that has it, the default first
      const at = [def.l, ...plan.keys()].find((k) => plan[k].rows.some((r) => r.slug === rs));
      if (at != null) { s.l = at; ri = plan[at].rows.findIndex((r) => r.slug === rs); }
    }
    s.r = ri >= 0 ? ri : Math.min(s.r, plan[s.l].rows.length - 1);
    const gi = sizes.findIndex((x) => x.slug === q.get('fahrzeug'));
    if (gi >= 0) s.g = gi;
    return true;
  }

  /* ---------------------------------------------------------------- input */
  $$('input[name="pp-l"]').forEach((el) => el.addEventListener('change', () => {
    if (!el.checked) return;
    const before = plan[s.l].rows[s.r].slug;
    s.l = plan.findIndex((p) => p.slug === el.value);
    const keep = plan[s.l].rows.findIndex((r) => r.slug === before);
    // a rhythm the new service lacks: the page default (jeden Monat) where it exists, else its first row (Rundum: pro Monat)
    const dflt = plan[s.l].rows.findIndex((r) => r.slug === plan[def.l].rows[def.r].slug);
    s.r = keep >= 0 ? keep : Math.max(dflt, 0);   // = rowFor(), as index
    render(); writeHash();
  }));

  function choose(strip, btn) {
    const tabs = $$('.hk-tab', strip);
    const i = tabs.indexOf(btn);
    if (i < 0) return;
    if (strip === stripR) s.r = i; else s.g = i;
    render(); writeHash();
  }
  [stripR, stripG].forEach((strip) => {
    strip.addEventListener('click', (e) => {
      const b = e.target.closest('.hk-tab');
      if (b && strip.contains(b)) choose(strip, b);
    });
    strip.addEventListener('keydown', (e) => {
      const b = e.target.closest('.hk-tab');
      if (!b) return;
      const tabs = $$('.hk-tab', strip);
      const i = tabs.indexOf(b);
      let j = -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') j = 0;
      else if (e.key === 'End') j = tabs.length - 1;
      else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); choose(strip, b); return; }
      if (j < 0) return;
      e.preventDefault();
      choose(strip, tabs[j]);
      $$('.hk-tab', strip)[j].focus();
    });
  });

  /* the size switch over the price table: a radiogroup, arrow keys, same state as the planner's Fahrzeug */
  const tsz = $('.pp-tsz');
  if (tsz) {
    tsz.addEventListener('click', (e) => {
      const b = e.target.closest('.pp-tsz-b');
      if (!b) return;
      s.g = Number(b.dataset.g);
      render(); writeHash();
    });
    tsz.addEventListener('keydown', (e) => {
      const bs = $$('.pp-tsz-b', tsz);
      const i = bs.indexOf(e.target.closest('.pp-tsz-b'));
      if (i < 0) return;
      let j = -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % bs.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + bs.length) % bs.length;
      else if (e.key === 'Home') j = 0;
      else if (e.key === 'End') j = bs.length - 1;
      if (j < 0) return;
      e.preventDefault();
      s.g = j;
      render(); writeHash();
      bs[j].focus();
    });
  }

  /* ---------------------------------------------------------------- the stage: the car and its year
     A picture first; once the page is idle the 3D car (vendor/car3d.js, the one from /lackschutzfolie) fades in over it.
     t = 0 (just after the Grundreinigung) … 1 (a year later). Between two visits dirt grows, a visit takes it away.
     No WebGL, data saving on, or an error: the picture and the dots stay. */
  const stage = $('[data-stage]');
  const still = $('[data-still]');
  const say = $('[data-say]');
  const range = $('[data-range]');
  const fill = $('[data-fill]');
  const playB = $('[data-play]');
  const ohneB = $('[data-ohne]');
  const seite = $('[data-seite]');
  const stripV = $('.hk-tabs', seite);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const V = { car: null, t: 0, run: 0, innen: false, ohne: false, still: 'aussen' };
  const tell = (x) => { if (say.textContent !== x) say.textContent = x; };
  const times = () => plan[s.l].rows[s.r].times;
  const SOON = 1e-6;
  /** months since the last visit → how dirty (after about two months nothing more is added) */
  const level = (t) => {
    const n = times(), x = t * n, since = V.ohne ? t * 12 : ((x - Math.floor(x + SOON * n)) * 12) / n;
    return Math.min(1, Math.max(0, since) / 2.1) ** 0.85;
  };
  const dirt = (v) => { const p = plan[s.l]; if (V.car) V.car.dirt(p.aussen ? v : 0, p.innen ? v * 0.8 : 0); };
  const monat = (t) => { const m = Math.round(t * 12); return m ? `Monat ${m}` : grund; };
  function mark(t) {
    V.t = t;
    range.value = String(Math.round(t * 1200));
    range.setAttribute('aria-valuetext', V.ohne ? `Ohne Pflege, ${monat(t)}` : monat(t));
    fill.style.transform = `scaleX(${t})`;
    const k = V.ohne ? 0 : Math.floor(t * times() + 0.001);
    out('dots').forEach((ol) => [...ol.children].forEach((li, i) => li.classList.toggle('is-done', i <= k)));
  }
  const stop = () => { V.run++; playB.classList.remove('is-playing'); playB.setAttribute('aria-label', 'Ein Jahr abspielen'); say.setAttribute('aria-live', 'polite'); };
  const wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
  /** the year runs from a to b in ms; false when something else was chosen meanwhile */
  const grow = (a, b, ms, run) => new Promise((ok) => {
    let t0 = 0;
    const f = (now) => {
      if (run !== V.run || !V.car) { ok(false); return; }
      t0 = t0 || now;
      const q = ms ? Math.min(1, (now - t0) / ms) : 1, t = a + (b - a) * q;
      if (q < 1) { dirt(level(t)); mark(t); tell(V.ohne ? `Ohne Pflege: ${monat(t)}` : monat(t)); requestAnimationFrame(f); return; }
      dirt(level(V.ohne ? b : b - 1e-4)); ok(true);
    };
    requestAnimationFrame(f);
  });
  function sicht(innen, now) {
    V.innen = innen;
    $$('.hk-tab', stripV).forEach((b) => { const on = (b.dataset.v === 'innen') === innen; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
    place(stripV);
    if (V.car) { V.car.view(innen ? 'innen' : 'schraeg', now); V.car.set({ doors: innen }); return; }
    const f = innen ? 'innen' : 'aussen';
    if (f === V.still) return;
    V.still = f;
    still.srcset = `assets/3d/pflege-${f}-800.webp 800w, assets/3d/pflege-${f}.webp 1440w`;
    still.src = `assets/3d/pflege-${f}.webp`;
    still.alt = innen ? 'Innenraum des Beispielautos' : 'Weißes Beispielauto bei der Handwäsche';
  }
  /** a new choice: this dirty is the car when its next visit comes, and then it is washed */
  async function scene(neu, first) {
    if (!stage) return;
    const p = plan[s.l], n = times();
    stop(); V.ohne = false; ohneB.setAttribute('aria-pressed', 'false');
    const run = V.run;
    if (neu) sicht(p.innen && !p.aussen, first);
    const both = p.innen && p.aussen;
    if (V.car) { seite.hidden = !both; if (both) jump(stripV); }
    if (!V.car) { mark(0); tell(p.name); return; }
    if (calm.matches) { mark(first ? 0 : 1 / n); dirt(0); tell(first ? `Nach der ${grund}` : 'Nach dem Termin'); return; }
    if (first) { mark(0); dirt(1); tell(`Vor der ${grund}`); } else { mark(1 / n - 0.004); dirt(level(1 / n - 1e-4)); tell('Kurz vor dem Termin'); }
    await wait(first ? 1500 : neu ? 1700 : 1000);
    if (run !== V.run) return;
    tell(first ? grund : p.name);
    if (!await V.car.wash(p.aussen ? 2.8 : 2, p.aussen) || run !== V.run) return;
    mark(first ? 0 : 1 / n);
    tell(first ? `Nach der ${grund}` : 'Nach dem Termin');
  }
  async function play() {
    if (!V.car) return;
    if (playB.classList.contains('is-playing')) { stop(); return; }
    stop();
    const run = V.run, n = times(), p = plan[s.l];
    playB.classList.add('is-playing'); playB.setAttribute('aria-label', 'Anhalten'); say.setAttribute('aria-live', 'off');
    let t = V.t > 0.995 ? 0 : V.t;
    if (V.ohne) { if (!await grow(t, 1, 9000 * (1 - t), run)) return; mark(1); stop(); return; }
    const g = n > 14 ? 260 : n > 8 ? 560 : 1200, w = n > 14 ? 0.32 : n > 8 ? 0.7 : 1.3;
    while (t < 1 - SOON) {
      const k = Math.floor(t * n + 0.001) + 1, b = k / n;
      if (!await grow(t, b, g * (b - t) * n, run)) return;
      if (!await V.car.wash(w, p.aussen && w > 0.5) || run !== V.run) return;   // every two weeks: wiped clean without foam, else it would flicker
      t = b; mark(t);
    }
    stop(); tell(`${plan[s.l].rows[s.r].count}`);
  }
  playB.addEventListener('click', play);
  range.addEventListener('input', () => { stop(); const t = Number(range.value) / 1200; mark(t); dirt(level(t)); tell(V.ohne ? `Ohne Pflege: ${monat(t)}` : monat(t)); });
  ohneB.addEventListener('click', () => {
    if (!V.car) return;
    if (V.ohne) { scene(false); return; }
    stop(); V.ohne = true; ohneB.setAttribute('aria-pressed', 'true');
    if (calm.matches) { mark(0.25); dirt(level(0.25)); tell(`Ohne Pflege: ${monat(0.25)}`); return; }
    mark(0); play();
  });
  stripV.addEventListener('click', (e) => { const b = e.target.closest('.hk-tab'); if (b) sicht(b.dataset.v === 'innen'); });
  stripV.addEventListener('keydown', (e) => {
    if (!/^Arrow/.test(e.key)) return;
    e.preventDefault(); sicht(!V.innen); $('.hk-tab.is-on', stripV).focus();
  });
  const wrap = $('[data-stagew]');
  const fullB = $('[data-full]');
  if (wrap.requestFullscreen && document.fullscreenEnabled) {
    fullB.hidden = false;
    fullB.addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen(); else wrap.requestFullscreen().catch(() => {}); });
    document.addEventListener('fullscreenchange', () => fullB.setAttribute('aria-label', document.fullscreenElement ? 'Vollbild schließen' : 'Vollbild'));
  }
  const controls = (on) => $$('[data-ctl]').forEach((el) => { el.hidden = !on; });
  function start3d() {
    const s3 = document.createElement('script');
    s3.src = 'vendor/car3d.js';
    s3.onload = async () => {
      try {
        V.car = await window.Car3D.mount(stage, {
          src: 'assets/3d/auto.bin', calm: calm.matches, paint: 'weiss', view: V.innen ? 'innen' : 'schraeg',
          onLost: () => { stop(); V.car = null; stage.classList.remove('is-3d'); controls(false); },
        });
      } catch (e) { V.car = null; return; }
      controls(true);
      playB.hidden = calm.matches;
      scene(true, true);
      requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.add('is-3d')));
    };
    document.head.append(s3);
  }
  const can3d = () => {
    if (!('DecompressionStream' in window) || (navigator.connection && navigator.connection.saveData)) return false;
    try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; }
  };

  /* ---------------------------------------------------------------- „Mehr anzeigen": the rest is in the DOM, CSS hides it under .hx-js */
  function setOpen(btn, on) {
    const rest = document.getElementById(btn.getAttribute('aria-controls'));
    if (!rest) return;
    rest.classList.toggle('is-open', on);
    btn.setAttribute('aria-expanded', String(on));
    btn.textContent = on ? 'Weniger anzeigen' : 'Mehr anzeigen';
  }
  $$('.pp-mb').forEach((b) => b.addEventListener('click', () => setOpen(b, b.getAttribute('aria-expanded') !== 'true')));
  /** a footnote link or its way back may point into a closed „Mehr anzeigen" or the closed Kleingedrucktes: open it first */
  function reveal(id) {
    const t = id && document.getElementById(id);
    if (!t) return;
    const d = t.closest('details');
    if (d) d.open = true;
    const rest = t.closest('.pp-rest');
    if (rest) { const b = $(`.pp-mb[aria-controls="${rest.id}"]`); if (b) setOpen(b, true); }
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#pp-fn"]');
    if (a) reveal(a.getAttribute('href').slice(1));
  });
  if (/^#pp-fn/.test(location.hash)) reveal(location.hash.slice(1));

  /* ---------------------------------------------------------------- first paint */
  const restored = readHash();
  render();
  [stripR, stripG, stripV].forEach(jump);
  if (can3d()) {
    const idle = () => (window.requestIdleCallback ? requestIdleCallback(start3d, { timeout: 1500 }) : setTimeout(start3d, 300));
    const near = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; near.disconnect(); if (document.readyState === 'complete') idle(); else addEventListener('load', idle, { once: true }); }, { rootMargin: '300px' });
    near.observe(stage);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => [stripR, stripG, stripV].forEach(jump));
  let rz = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(rz);
    rz = requestAnimationFrame(() => [stripR, stripG, stripV].forEach(jump));
  });
  if (restored) {
    // an old link pointed lower on the page; the tool is at the top now — land there, no smooth scroll
    const go = () => window.scrollTo(0, 0);
    if (document.readyState === 'complete') go();
    else window.addEventListener('load', () => window.setTimeout(go, 0), { once: true });
  }
})();
