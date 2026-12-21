/* ppf.html — the tool (BUILD-SPEC-TOOL.md §2). The 3D car (2026-12-22), size strip, four package radios, the Alltagspaket toggle → one total.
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

  /* „Nur Alltagspaket" (his configurator's fourth choice): its price goes by doors, not by size */
  const only = () => s.p === 'alltag';
  const pk = () => D.pakete.find((p) => p.name === NAME[s.p]);
  const isFull = () => NAME[s.p] === X.full;
  const withAlltag = () => s.a && !isFull() && !only();
  const total = () => only() ? D.alltag[s.t] : pk().preise[s.g] + (withAlltag() ? D.alltag[s.t] - D.rabatt : 0);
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
      if (key === 'film') { V.tint = b.dataset.v === 'tuerkis'; mark(strip, b.dataset.v); if (V.car) V.car.set({ tint: V.tint }); sayFilm(); if (focus) b.focus(); return; }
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
    if (only()) return `https://wa.me/${X.tel}?text=${encodeURIComponent(`${X.wa}: Alltagspaket (${D.tueren[s.t][0]}), ${fmt(total())}.`)}`;
    const p = pk();
    const [gn, gex] = D.groessen[s.g];
    let t = `${X.wa}: ${p.name}, ${gn} (${gex})`;
    if (withAlltag()) t += `, mit Alltagspaket ${D.tueren[s.t][0]}`;
    t += `, ${fmt(total())}.`;
    return `https://wa.me/${X.tel}?text=${encodeURIComponent(t)}`;
  };

  /* ── URL state: #paket=frontpaket&groesse=mittel&alltag=4 (alltag left out when off) */
  const hashOf = () => only() ? `#paket=alltag&alltag=${T[s.t]}` : `#paket=${s.p}&groesse=${G[s.g]}${withAlltag() ? `&alltag=${T[s.t]}` : ''}`;
  function read(hash) {
    let q;
    if (/^#paket=/.test(hash)) {
      q = new URLSearchParams(hash.slice(1));
      if (SLUG[NAME[q.get('paket')]] || q.get('paket') === 'alltag') s.p = q.get('paket');
      if (G.includes(q.get('groesse'))) s.g = G.indexOf(q.get('groesse'));
      if (T.includes(q.get('alltag'))) { s.a = !only(); s.t = T.indexOf(q.get('alltag')); } else s.a = false;
      return true;
    }
    if (/^#konfigurator(\?|$)/.test(hash)) {      // the old form, still used by cards and bookmarks
      q = new URLSearchParams(hash.split('?')[1] || '');
      if (NAME[q.get('p')]) s.p = q.get('p');
      if (q.get('p') === 'alltag') s.p = 'alltag';
      if (G.includes(q.get('g'))) s.g = G.indexOf(q.get('g'));
      if (q.get('a') === '1') s.a = true;
      if (T.includes(q.get('t'))) s.t = T.indexOf(q.get('t'));
      return true;
    }
    return false;
  }
  let started = false;

  function render() {
    const o = only();
    const p = o ? { name: 'Alltagspaket', text: X.d.alltagText, dauer: X.d.alltagDauer } : pk();
    const full = isFull();
    const withA = withAlltag();
    mark(strips.g, G[s.g]);
    put('g-ex', D.groessen[s.g][1]);
    radios.forEach((r) => { r.checked = r.value === s.p; });
    D.pakete.forEach((x) => {
      const v = fmt(x.preise[s.g]);
      document.querySelectorAll(`[data-price="${SLUG[x.name]}"]`).forEach((el) => { el.textContent = v; });
    });
    const name = `${p.name} · ${o ? D.tueren[s.t][0] : D.groessen[s.g][0]}`;
    put('name', name);
    put('what', p.text);
    put('dauer', p.dauer);
    put('bar-name', withA ? `${p.name} + Alltag · ${D.groessen[s.g][0]}` : name);
    if (!o) put('pk', fmt(p.preise[s.g]));
    tool.querySelector('[data-pkrow]').hidden = !withA;       // one price alone needs no sum
    tool.querySelectorAll('[data-pts]').forEach((el) => { el.hidden = el.dataset.pts !== s.p; });
    // Full Body: his „Alltagspaket inklusive", no toggle, no Kombi-Rabatt, no Einführungspreis (his „nicht Full Body")
    tool.querySelector('[data-addw]').hidden = full;
    add.hidden = o;
    tool.querySelector('[data-atmore]').hidden = o;
    add.setAttribute('aria-pressed', String(withA));
    add.setAttribute('aria-expanded', String(withA));
    put('a-price', fmt(D.alltag[s.t]));
    tool.querySelector('[data-incl]').hidden = !full;
    const doors = tool.querySelector('[data-doors]');
    const wasHidden = doors.hidden;
    doors.hidden = !withA && !o;
    if (withA || o) {
      mark(strips.t, T[s.t]);
      if (wasHidden) place(strips.t, true);
    }
    put('t-ex', D.tueren[s.t][1]);
    tool.querySelector('[data-kombi]').hidden = !withA;
    tool.querySelector('[data-intro]').hidden = full;
    put('total', fmt(total()));
    const href = waHref();
    document.querySelectorAll('[data-wa]').forEach((a) => { a.href = href; });
    show3d();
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
    if (isFull() || only()) s.p = 'frontpaket';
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

  /* ── the car. A picture stands there first; once the page is idle and the stage is near the screen, the same car in 3D
     (vendor/car3d.js + assets/3d/auto.bin, together about 820 KB) fades in over it. No WebGL, data saving on, or an error:
     the picture stays and follows the chosen package. The 3D car draws only when something moves. */
  const stage = tool.querySelector('[data-stage]');
  const still = tool.querySelector('[data-still]');
  const say = tool.querySelector('[data-say]');
  const hint = tool.querySelector('[data-hint]');
  const doorB = tool.querySelector('[data-open]');
  const rideB = tool.querySelector('[data-ride]');
  const V = { car: null, p: '', film: '', tint: true, open: false, riding: false };
  const filmNow = () => [...new Set([...X.film[s.p], ...(withAlltag() ? X.film.alltag : [])])];
  const tell = (t) => { if (say.textContent !== t) say.textContent = t; };
  const sayFilm = () => tell(V.tint ? X.say.film : X.say.echt);
  function setDoors(on) {
    V.open = on;
    doorB.setAttribute('aria-pressed', String(on));
    doorB.textContent = on ? 'Türen schließen' : 'Türen öffnen';
    if (V.car) V.car.set({ doors: on });
  }
  function show3d(now) {
    const film = filmNow().join();
    if (!V.car) {
      if (V.p !== s.p) { still.srcset = `assets/3d/auto-${s.p}-800.webp 800w, assets/3d/auto-${s.p}.webp 1440w`; still.src = `assets/3d/auto-${s.p}.webp`; V.p = s.p; }
      return;
    }
    if (film === V.film && !now) return;
    const added = V.film && film.length > V.film.length && V.p === s.p;      // „+ Alltagspaket" switched on: show what came with it
    V.car.set({ film: filmNow() });
    const v = added ? 'alltag' : s.p;
    V.car.view(v, now);
    setDoors(V.car.opens(v));
    V.film = film; V.p = s.p;
    if (!V.riding) sayFilm();
  }
  function start3d() {
    const s3 = document.createElement('script');
    s3.src = 'vendor/car3d.js';
    s3.onerror = () => stage.classList.add('is-still');
    s3.onload = async () => {
      try {
        V.car = await window.Car3D.mount(stage, {
          src: 'assets/3d/auto.bin', calm: calm.matches, paint: 'weiss', view: s.p,
          onDrag: () => { hint.hidden = true; },
          onLost: () => { V.car = null; V.p = ''; stage.classList.remove('is-3d'); tool.querySelectorAll('[data-ctl]').forEach((el) => { el.hidden = true; }); tool.querySelectorAll('button.pf-pt').forEach((b) => { b.disabled = true; }); hint.hidden = true; show3d(); },
        });
      } catch (e) { V.car = null; stage.classList.add('is-still'); return; }
      show3d(true);
      requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.add('is-3d')));
      tool.querySelectorAll('[data-ctl]').forEach((el) => { el.hidden = false; });
      tool.querySelectorAll('button.pf-pt').forEach((b) => { b.disabled = false; });
      hint.hidden = false;
      place(strips.film, true);
    };
    document.head.append(s3);
  }
  const can3d = () => {
    if (!('DecompressionStream' in window) || (navigator.connection && navigator.connection.saveData)) return false;
    try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; }
  };
  /* his points: a tap drives the camera to the part and lights the film up there */
  tool.querySelectorAll('button.pf-pt').forEach((b) => b.addEventListener('click', () => {
    if (!V.car || V.riding) return;
    hint.hidden = true;
    if (stage.getBoundingClientRect().top < 0 || stage.getBoundingClientRect().bottom > innerHeight) stage.scrollIntoView({ block: 'center', behavior: calm.matches ? 'instant' : 'smooth' });
    V.car.view(b.dataset.view);
    setDoors(V.car.opens(b.dataset.view));
    V.car.pulse(b.dataset.z.split(' '));
    tell(b.textContent);
  }));
  doorB.addEventListener('click', () => { if (!V.car || V.riding) return; hint.hidden = true; setDoors(!V.open); if (V.open) V.car.view('alltag'); });
  rideB.addEventListener('click', async () => {
    if (!V.car || V.riding) return;
    hint.hidden = true;
    V.riding = true; rideB.disabled = doorB.disabled = true;
    setDoors(false);
    tell('Vereinfachte Darstellung');
    stage.scrollIntoView({ block: 'center', behavior: calm.matches ? 'instant' : 'smooth' });
    const hits = await V.car.ride();
    V.riding = false; rideB.disabled = doorB.disabled = false;
    // most stones on bare paint (Nur Alltagspaket): his line about the two parts that take the most of them, not „die Folie"
    tell(hits && hits.lack > hits.film ? X.say.front : X.say.stein);
  });
  rideB.hidden = calm.matches;                     // reduced motion: no driving scene
  const sws = [...tool.querySelectorAll('.pf-sw')];
  const pickSw = (b) => { sws.forEach((x) => { const on = x === b; x.setAttribute('aria-checked', String(on)); x.tabIndex = on ? 0 : -1; }); if (V.car) V.car.paint(b.dataset.c); };
  sws.forEach((b, i) => {
    b.addEventListener('click', () => pickSw(b));
    b.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return;
      e.preventDefault(); e.stopPropagation();
      const n = sws[(i + d + sws.length) % sws.length]; n.focus(); pickSw(n);
    });
  });

  const fromUrl = read(location.hash);
  render();
  started = true;
  if (fromUrl === true) history.replaceState(null, '', hashOf());
  Object.values(strips).forEach((st) => place(st, true));
  centre();
  if (can3d()) {
    const idle = () => (window.requestIdleCallback ? requestIdleCallback(start3d, { timeout: 1500 }) : setTimeout(start3d, 300));
    const near = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; near.disconnect(); if (document.readyState === 'complete') idle(); else addEventListener('load', idle, { once: true }); }, { rootMargin: '300px' });
    near.observe(stage);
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
