/* /pflegeplan — TOOL variant (BUILD-SPEC-TOOL.md §3). Markup and every price come from _build/angebote-2027.mjs
   (the #pp-data block holds his table, already read). This file only reacts to input:
   · the four photo radios, the Rhythmus and Fahrzeug strips (radiogroups, arrow keys);
   · hard cuts of the price, the unit, the summary, the year line's dots and the WhatsApp links;
   · the slide of the strips' .hk-ind marker (the only CSSOM writes: width/height/transform);
   · URL state through history.replaceState.
   Nothing runs on scroll, nothing loops, no observer. CSP: no inline styles, no innerHTML with markup. */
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
  const out = (k) => $$(`[data-out="${k}"]`);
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
        b.textContent = r.label;
        stripR.appendChild(b);
      });
      selectTab(stripR, $$('.hk-tab', stripR)[s.r]);
      jump(stripR);
      return;
    }
    selectTab(stripR, $$('.hk-tab', stripR)[s.r]);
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

    setText('text', p.text);
    setText('sum', `${p.name} · ${g.name}`);
    setText('price', eur(n));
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
    s.r = keep >= 0 ? keep : Math.max(dflt, 0);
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

  /* ---------------------------------------------------------------- first paint */
  const restored = readHash();
  render();
  // phones: the photo row is a sideways strip — bring the chosen photo in (a jump, never a smooth scroll).
  // Scrolling the strip never selects anything; only a tap does.
  const row = $('.pp-row');
  const chosen = $('input[name="pp-l"]:checked');
  if (row && chosen && row.scrollWidth > row.clientWidth) {
    // centre the chosen tile (as on /lackschutzfolie), so its neighbours on both sides show a sliver
    const pick = chosen.closest('.pp-pick');
    const want = row.scrollLeft + pick.getBoundingClientRect().left - row.getBoundingClientRect().left - (row.clientWidth - pick.offsetWidth) / 2;
    row.scrollLeft = Math.max(0, Math.min(want, row.scrollWidth - row.clientWidth));
  }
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
