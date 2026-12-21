/* /pflegeplan — TOOL variant (BUILD-SPEC-TOOL.md §3). Markup and every price come from _build/angebote-2027.mjs
   (the #pp-data block holds his table, already read). This file only reacts to input:
   · the four photo radios, the Rhythmus and Fahrzeug strips (radiogroups, arrow keys);
   · hard cuts of the price, the unit, the summary, the year line's dots and the WhatsApp links;
   · the slide of the strips' .hk-ind marker (the only CSSOM writes: width/height/transform);
   · URL state through history.replaceState;
   · the phone bar: one IntersectionObserver toggles .is-shown (a 150 ms CSS fade) while the planner is on screen
     and the card is not — a class switch, never a scroll-driven transform;
   · the size switch above the price table (phones): it sets the same Fahrzeug as the planner.
   Nothing runs on scroll, nothing loops. CSP: no inline styles, no innerHTML with markup. */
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

  const stripR = $('.pp-tabs[data-k="r"]');
  const stripG = $('.pp-tabs[data-k="g"]');

  /* ---------------------------------------------------------------- the tab marker */
  function place(strip) {
    const on = $('.hk-tab.is-on', strip);
    const ind = $('.hk-ind', strip);
    if (!on || !ind) return;
    ind.style.width = `${on.offsetWidth}px`;
    ind.style.height = `${on.offsetHeight}px`;
    ind.style.transform = `translate(${on.offsetLeft}px, ${on.offsetTop}px)`;
  }
  /** jump without a transition (first paint, option set rebuilt, resize) */
  function jump(strip) {
    strip.classList.add('is-jump');
    place(strip);
    void strip.offsetWidth;                       // commit the jump before the transition comes back
    strip.classList.remove('is-jump');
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
    setText('sum', `${p.name} · ${g.name}`);
    setText('name', p.name);
    setText('size', g.name);
    // each rhythm option shows its own price for this size; each photo the price it would show if chosen
    $$('.hk-tab', stripR).forEach((b, i) => { const pr = $('.pp-opt-p', b); if (pr && p.rows[i]) pr.textContent = eur(p.rows[i].prices[s.g]); });
    plan.forEach((q) => {
      const r = rowFor(q, row.slug);
      setText(`tile-${q.slug}`, `${eur(r.prices[s.g])} ${lower(r.unit)}`);
    });
    const before = out('price')[0] && out('price')[0].textContent;
    setText('price', eur(n));
    if (before && before !== eur(n)) fade(out('price'));
    out('was').forEach((el) => { el.hidden = !row.was; el.textContent = row.was ? `statt ${eur(row.was[s.g])}` : ''; });
    setText('unit', row.unit);
    setText('unit-l', lower(row.unit));
    setText('count', row.count);
    out('tag').forEach((el) => { el.hidden = !p.rundum; });
    setText('year-sr', `${grund}, danach ${row.count}.`);

    // the visit dots (exactly row.times; the green Grundreinigung dot sits before the line, in the markup): rebuilt with createElement, all at once
    out('dots').forEach((ol) => {
      if (ol.children.length === row.times) return;
      const frag = document.createDocumentFragment();
      for (let i = 0; i < row.times; i++) {
        const li = document.createElement('li');
        li.className = 'pp-dot';
        frag.appendChild(li);
      }
      ol.replaceChildren(frag);
    });

    const href = `https://wa.me/${wa}?text=${encodeURIComponent(`${waText} ${p.name}, ${row.label}, ${g.name}.`)}`;
    out('wa').forEach((a) => { a.href = href; });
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

  /* the phone bar: shown only while the planner section is on screen and the white card is not.
     Never two totals at once, never parked mid-page; the CSS only fades it (150 ms). */
  const bar = $('.pp-bar');
  const tool = $('.pp-tool');
  const card = $('.pp-card');
  if (bar && tool && card && 'IntersectionObserver' in window) {
    let toolIn = false;
    let cardIn = false;
    const sync = () => bar.classList.toggle('is-shown', toolIn && !cardIn);
    new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (e.target === tool) toolIn = e.isIntersecting;
        else cardIn = e.isIntersecting;
      });
      sync();
    }, { rootMargin: '0px 0px -68px 0px' }).observe(tool);
    new IntersectionObserver((es) => {
      es.forEach((e) => { cardIn = e.isIntersecting; });
      sync();
    }, { rootMargin: '0px 0px -68px 0px' }).observe(card);
  }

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
  [stripR, stripG].forEach(jump);
  requestAnimationFrame(() => {
    [stripR, stripG].forEach((strip) => { jump(strip); strip.classList.add('is-live'); });
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => [stripR, stripG].forEach(jump));
  let rz = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(rz);
    rz = requestAnimationFrame(() => [stripR, stripG].forEach(jump));
  });
  if (restored) {
    // an old link pointed lower on the page; the tool is at the top now — land there, no smooth scroll
    const go = () => window.scrollTo(0, 0);
    if (document.readyState === 'complete') go();
    else window.addEventListener('load', () => window.setTimeout(go, 0), { once: true });
  }
})();
