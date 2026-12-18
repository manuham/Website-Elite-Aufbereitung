/* ppf.html — the tool (BUILD-SPEC-TOOL.md §2). Size strip + three photo radios + the Alltagspaket toggle → one total.
   The total is his configurator's rule only (02-ppf-konfigurator.html, preis()): package price at the chosen size,
   plus the Alltagspaket for the chosen doors minus his Kombi-Rabatt — except Full Body, which has it inside.
   Every number comes from the JSON block the generator wrote out of his data; nothing is typed here.
   No scroll handlers, no animation loops. One IntersectionObserver (below) only switches the phone bar on and off. */
(() => {
  const dataEl = document.getElementById('pf-data');
  const tool = document.getElementById('konfigurator');
  if (!dataEl || !tool) return;
  const X = JSON.parse(dataEl.textContent);
  const D = X.d;
  const SLUG = X.slug;                       // name → slug
  const NAME = Object.fromEntries(Object.entries(SLUG).map(([n, s]) => [s, n]));
  const G = X.g;                             // ['klein', 'mittel', 'gross']
  const T = ['2', '4'];
  const fmt = (n) => `${n.toLocaleString('de-DE')} €`;
  const s = { g: 1, p: 'frontpaket', a: false, t: 1 };

  const pk = () => D.pakete.find((p) => p.name === NAME[s.p]);
  const isFull = () => NAME[s.p] === X.full;
  const withAlltag = () => s.a && !isFull();
  const total = () => pk().preise[s.g] + (withAlltag() ? D.alltag[s.t] - D.rabatt : 0);
  const outs = (k) => document.querySelectorAll(`[data-out="${k}"]`);
  /* the total changes with a short fade (150 ms), never a counter; off under reduced motion */
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const put = (k, v) => outs(k).forEach((el) => {
    if (el.textContent === v) return;
    el.textContent = v;
    if (k === 'total' && started && !calm.matches && el.animate) el.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 150, easing: 'ease-out' });
  });

  /* ── the tab strips (homepage .hk-tabs as a radiogroup); the marker is the only thing that slides */
  const strips = {};
  function place(strip, instant) {
    const ind = strip.querySelector('.hk-ind');
    const on = strip.querySelector('.hk-tab.is-on');
    if (!ind || !on || !on.offsetWidth) return;
    if (instant) strip.classList.remove('is-live');
    ind.style.width = `${on.offsetWidth}px`;
    ind.style.transform = `translateX(${on.offsetLeft}px)`;
    if (instant) requestAnimationFrame(() => requestAnimationFrame(() => strip.classList.add('is-live')));
  }
  function mark(strip, v) {
    strip.querySelectorAll('.hk-tab').forEach((b) => {
      const on = b.dataset.v === v;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    place(strip, false);
  }
  tool.querySelectorAll('[data-tabs]').forEach((strip) => {
    const key = strip.dataset.tabs;
    strips[key] = strip;
    const tabs = [...strip.querySelectorAll('.hk-tab')];
    const choose = (b, focus) => {
      if (key === 'g') s.g = G.indexOf(b.dataset.v);
      if (key === 't') s.t = T.indexOf(b.dataset.v);
      if (focus) b.focus();
      render();
    };
    tabs.forEach((b, i) => {
      b.addEventListener('click', () => choose(b, false));
      b.addEventListener('keydown', (e) => {
        let j = -1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % tabs.length;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + tabs.length) % tabs.length;
        if (e.key === 'Home') j = 0;
        if (e.key === 'End') j = tabs.length - 1;
        if (j < 0) return;
        e.preventDefault();
        choose(tabs[j], true);
      });
    });
  });

  /* ── the photo radios */
  const radios = [...tool.querySelectorAll('input[name="pf-p"]')];
  radios.forEach((r) => r.addEventListener('change', () => { if (r.checked) { s.p = r.value; render(); } }));

  /* ── + Alltagspaket */
  const add = tool.querySelector('[data-add]');
  add.addEventListener('click', () => { s.a = !s.a; render(); });

  /* ── the WhatsApp text: the selection as the visitor sees it */
  const waHref = () => {
    const p = pk();
    const [gn, gex] = D.groessen[s.g];
    let t = `${X.wa}: ${p.name}, ${gn} (${gex})`;
    if (withAlltag()) t += `, mit Alltagspaket ${D.tueren[s.t][0]}`;
    t += `, ${fmt(total())}.`;
    return `https://wa.me/${X.tel}?text=${encodeURIComponent(t)}`;
  };

  /* ── URL state: #paket=frontpaket&groesse=mittel&alltag=4 (alltag left out when off) */
  const hashOf = () => `#paket=${s.p}&groesse=${G[s.g]}${withAlltag() ? `&alltag=${T[s.t]}` : ''}`;
  function read(hash) {
    let q;
    if (/^#paket=/.test(hash)) {
      q = new URLSearchParams(hash.slice(1));
      if (SLUG[NAME[q.get('paket')]]) s.p = q.get('paket');
      if (G.includes(q.get('groesse'))) s.g = G.indexOf(q.get('groesse'));
      if (T.includes(q.get('alltag'))) { s.a = true; s.t = T.indexOf(q.get('alltag')); } else s.a = false;
      return true;
    }
    if (/^#konfigurator(\?|$)/.test(hash)) {      // the old form, still used by cards and bookmarks
      q = new URLSearchParams(hash.split('?')[1] || '');
      if (NAME[q.get('p')]) s.p = q.get('p');
      if (q.get('p') === 'alltag') return 'alltag';  // „Nur Alltagspaket": its own prices and inquiry links live in S2
      if (G.includes(q.get('g'))) s.g = G.indexOf(q.get('g'));
      if (q.get('a') === '1') s.a = true;
      if (T.includes(q.get('t'))) s.t = T.indexOf(q.get('t'));
      return true;
    }
    return false;
  }
  let started = false;

  function render() {
    const p = pk();
    const full = isFull();
    const withA = withAlltag();
    mark(strips.g, G[s.g]);
    put('g-ex', D.groessen[s.g][1]);
    radios.forEach((r) => { r.checked = r.value === s.p; });
    D.pakete.forEach((x) => {
      const v = fmt(x.preise[s.g]);
      document.querySelectorAll(`[data-price="${SLUG[x.name]}"]`).forEach((el) => { el.textContent = v; });
    });
    const name = `${p.name} · ${D.groessen[s.g][0]}`;
    put('name', name);
    put('what', p.text);
    put('dauer', p.dauer);
    put('bar-name', `${p.name}${withA ? ' + Alltag' : ''} · ${D.groessen[s.g][0]}`);
    put('pk', fmt(p.preise[s.g]));
    // Full Body: his „Alltagspaket inklusive", no toggle, no Kombi-Rabatt, no Einführungspreis (his „nicht Full Body")
    tool.querySelector('[data-addw]').hidden = full;
    add.setAttribute('aria-pressed', String(withA));
    add.setAttribute('aria-expanded', String(withA));
    put('a-price', fmt(D.alltag[s.t]));
    tool.querySelector('[data-incl]').hidden = !full;
    const doors = tool.querySelector('[data-doors]');
    const wasHidden = doors.hidden;
    doors.hidden = !withA;
    if (withA) {
      mark(strips.t, T[s.t]);
      if (wasHidden) place(strips.t, true);
    }
    put('t-ex', D.tueren[s.t][1]);
    tool.querySelector('[data-kombi]').hidden = !withA;
    tool.querySelector('[data-intro]').hidden = full;
    put('total', fmt(total()));
    const href = waHref();
    document.querySelectorAll('[data-wa]').forEach((a) => { a.href = href; });
    if (started) history.replaceState(null, '', hashOf());
  }

  /* phones: the row jumps (no smooth scroll) so the chosen photo sits in the middle — on load and after a choice made
     further down the page */
  function centre() {
    const row = tool.querySelector('.pf-picks');
    const on = tool.querySelector(`.pf-pick[data-p="${s.p}"]`);
    if (!row || !on || row.scrollWidth <= row.clientWidth) return;
    row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
  }
  /* back in the tool: the chosen photo centred, focus on its radio so keyboard and screen-reader users keep their place */
  function land(focusEl) {
    tool.scrollIntoView({ block: 'start', behavior: 'instant' });
    centre();
    const el = focusEl || tool.querySelector('.pf-pick input:checked');
    if (el) el.focus({ preventScroll: true });
  }

  /* links further down that choose: a package name in the price table, „Zur Auswahl oben hinzufügen" */
  document.querySelectorAll('[data-pick]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    s.p = a.dataset.pick;
    render();
    land();
  }));
  document.querySelectorAll('[data-add-alltag]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    s.a = true;
    if (isFull()) s.p = 'frontpaket';
    render();
    land(add);
  }));

  /* the footnotes sit in a closed <details>: a click on ¹ / ² (or a #pf-fn-n address) opens it first */
  const openFn = (id) => {
    const t = id && document.getElementById(id);
    const d = t && t.closest('details');
    if (d) d.open = true;
  };
  document.querySelectorAll('a[href^="#pf-fn-"]').forEach((a) => a.addEventListener('click', () => openFn(a.hash.slice(1))));
  addEventListener('hashchange', () => { if (/^#pf-fn-/.test(location.hash)) openFn(location.hash.slice(1)); });
  if (/^#pf-fn-/.test(location.hash)) openFn(location.hash.slice(1));

  const fromUrl = read(location.hash);
  render();
  started = true;
  if (fromUrl === true) history.replaceState(null, '', hashOf());
  Object.values(strips).forEach((st) => place(st, true));
  centre();
  if (fromUrl === 'alltag') {
    history.replaceState(null, '', '#alltagspaket');
    const more = document.querySelector('#alltagspaket .pf-more--at');   // its „Nur das Alltagspaket" links
    if (more) more.open = true;
    const at = document.getElementById('alltagspaket');
    const go = () => { if (at) at.scrollIntoView({ block: 'start', behavior: 'instant' }); };
    go();
    if (document.readyState !== 'complete') addEventListener('load', go, { once: true });   // after the browser's own fragment / restore jump
  }
  /* the phone bar (review 2026-12-18): it repeats the card's total and button, so it shows only while the card's total
     and button (.pf-card-b) are still BELOW the screen — i.e. while the visitor looks at the photos. Once they are on
     screen, or passed, the bar goes, so it never doubles the open card or parks as a loose strip after the section.
     One observer, no scroll handler, no animation: the bar simply appears or goes. Same rule for pflege.js. */
  const bar = tool.querySelector('[data-bar]');
  const card = tool.querySelector('.pf-card-b');
  if (bar && card && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => {
      const below = !e.isIntersecting && e.boundingClientRect.top > 0;
      bar.classList.toggle('is-on', below);
    }).observe(card);
  }

  let rz = 0;
  addEventListener('resize', () => {
    cancelAnimationFrame(rz);
    rz = requestAnimationFrame(() => Object.values(strips).forEach((st) => place(st, true)));
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => Object.values(strips).forEach((st) => place(st, true)));
})();
