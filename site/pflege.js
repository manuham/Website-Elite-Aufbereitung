/* /pflegeplan — RUHIG variant (RESEARCH-OEM-2027.md §8). Markup and every price come from _build/angebote-2027.mjs.
   This file only: the planner (D17) with its year ring, the (i) panel (D20), URL state, the phone summary bar (D13),
   the step-1 video played once (D18) and one entry reveal per section (D4). No GSAP, no loops, no idle motion.
   CSP: no inline styles through innerHTML — SVG is built with createElementNS, styles go through element.style. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const mq = (q) => window.matchMedia(q).matches;
  const reduced = mq('(prefers-reduced-motion: reduce)');
  const page = $('.pp-page');
  if (!page) return;
  const ms = (name, fb) => {
    if (reduced) return 0;
    const v = getComputedStyle(page).getPropertyValue(name).trim();
    const n = parseFloat(v);
    return Number.isFinite(n) ? (/ms$/.test(v) ? n : n * 1000) : fb;
  };
  const DUR_OUT = ms('--dur-out', 150);
  const eur = (n) => `${n.toLocaleString('de-DE')} €`;

  /* ================================================================ entry reveal (fine pointer, ≥ 700 px only) */
  if (!reduced && mq('(pointer: fine) and (min-width: 700px)') && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('reveal-on');
    const io = new IntersectionObserver((list) => list.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add('is-in');
      io.unobserve(en.target);
    }), { threshold: 0.15, rootMargin: '0px 0px -10% 0px' });
    $$('[data-reveal]', page).forEach((el) => io.observe(el));
  }

  /* ================================================================ step 1: the film plays once, never loops */
  const vid = $('.pp-film video');
  if (vid) {
    if (!reduced && mq('(pointer: fine)') && 'IntersectionObserver' in window) {
      const vo = new IntersectionObserver(([en]) => {
        if (!en.isIntersecting) return;
        vo.disconnect();
        vid.preload = 'auto';
        vid.play().catch(() => { vid.controls = true; });
      }, { threshold: 0.5 });
      vo.observe(vid);
      vid.addEventListener('ended', () => { vid.controls = true; }, { once: true });
    } else {
      vid.controls = true;
    }
  }

  /* ================================================================ the planner */
  const dataEl = $('#pp-data');
  if (!dataEl) return;
  const { plan, sizes, def, wa, waText } = JSON.parse(dataEl.textContent);
  const s = { l: def.l, r: def.r, g: def.g };

  const ring = $('.pp-ring');
  const ringD = $('.pp-ring-d', ring);
  const SVG = 'http://www.w3.org/2000/svg';
  const polar = (deg, r) => [150 + r * Math.cos((deg - 90) * Math.PI / 180), 150 + r * Math.sin((deg - 90) * Math.PI / 180)];
  const STAR = 'M0-9l2.6 5.4 5.9.8-4.3 4.1 1 5.9L0 13.4l-5.3 2.8 1-5.9-4.3-4.1 5.9-.8z';
  let drawn = `${plan[s.l].rows[s.r].times}|${plan[s.l].rundum}`;   // what the build printed

  function drawRing(n, star, animate) {
    const key = `${n}|${star}`;
    if (key === drawn) return;
    drawn = key;
    const old = $$('circle, path', ringD);
    if (animate) {
      old.forEach((el) => el.classList.add('is-out'));
      window.setTimeout(() => old.forEach((el) => el.remove()), DUR_OUT);
    } else old.forEach((el) => el.remove());
    const fresh = [];
    for (let i = 0; i < n; i++) {
      const [x, y] = polar((i / n) * 360 + 180 / n, 118);
      const c = document.createElementNS(SVG, 'circle');
      c.setAttribute('cx', x.toFixed(1)); c.setAttribute('cy', y.toFixed(1)); c.setAttribute('r', n > 20 ? '4.5' : '6');
      fresh.push(c);
    }
    if (star) {
      const [x, y] = polar(345, 88);
      const p = document.createElementNS(SVG, 'path');
      p.setAttribute('class', 'pp-star'); p.setAttribute('d', STAR);
      p.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      fresh.push(p);
    }
    if (animate) {
      // clockwise from January; the whole sequence ends within 400 ms
      const step = 200 / fresh.length;
      fresh.forEach((el, i) => { el.classList.add('is-pre'); el.style.transitionDelay = `${Math.round(i * step)}ms`; });
    }
    fresh.forEach((el) => ringD.appendChild(el));
    if (animate) requestAnimationFrame(() => requestAnimationFrame(() => fresh.forEach((el) => el.classList.remove('is-pre'))));
  }

  const price = $('#pp-preis');
  const live = $('#pp-live');
  const info = $('.pp-info');
  const infoP = $('#pp-info-p');
  const bar = $('#pp-bar');
  let liveT = 0;
  let hashT = 0;

  function waHref(p, row) {
    return `https://wa.me/${wa}?text=${encodeURIComponent(`${waText} ${p.name}, ${row.label}, ${sizes[s.g].name}.`)}`;
  }

  function render(animate) {
    const p = plan[s.l];
    const row = p.rows[s.r];
    const n = row.prices[s.g];

    // the radios (also after a restore from the URL)
    $$('input[name="l"]').forEach((el) => { el.checked = el.value === p.slug; });
    $$('.pp-rgroup').forEach((g) => { g.hidden = g.dataset.l !== p.slug; });
    $$(`input[name="r-${p.slug}"]`).forEach((el) => { el.checked = el.value === row.slug; });
    $$('input[name="g"]').forEach((el) => { el.checked = el.value === sizes[s.g].slug; });

    // prices in the rows: rhythm rows for the chosen size, size rows for the chosen rhythm
    $$('.pp-rgroup .pp-opt-p').forEach((el) => { el.firstChild.nodeValue = eur(Number(el.dataset.prices.split(',')[s.g])); });
    $$('#pp-fs-g .pp-opt-p').forEach((el) => { el.textContent = eur(row.prices[Number(el.dataset.g)]); });

    // the summary
    const text = eur(n);
    if (price.textContent !== text) {
      price.textContent = text;
      if (animate && !reduced) {
        price.classList.add('is-swap');
        requestAnimationFrame(() => requestAnimationFrame(() => price.classList.remove('is-swap')));
      }
      window.clearTimeout(liveT);
      liveT = window.setTimeout(() => { live.textContent = `${row.unit} ${text}`; }, 300);
    }
    $('#pp-unit').textContent = row.unit;
    $('#pp-sum-l').textContent = `${p.name} · ${sizes[s.g].name}`;
    $('#pp-sum-d').textContent = row.label.includes(row.count) ? row.label : `${row.count} · ${row.label}`;
    $('.pp-ring-n', ring).textContent = String(row.times);
    $('.pp-ring-u', ring).textContent = p.rundum ? 'Termine + Politur' : 'Termine im Jahr';
    $$('[data-when="rundum"]', infoP).forEach((li) => { li.hidden = !p.rundum; });
    drawRing(row.times, p.rundum, animate && !reduced);

    const href = waHref(p, row);
    $('#pp-cta').href = href;
    if (bar) {
      $('#pp-bar-l').textContent = `${p.name} · ${sizes[s.g].name}`;
      $('#pp-bar-p').textContent = text;
      $('#pp-bar-cta').href = href;
    }
  }

  function writeHash() {
    window.clearTimeout(hashT);
    hashT = window.setTimeout(() => {
      const p = plan[s.l];
      history.replaceState(null, '', `#planer?l=${p.slug}&r=${p.rows[s.r].slug}&g=${sizes[s.g].slug}`);
    }, 150);
  }

  /** `#planer?l=…&r=…&g=…` — unknown values fall back silently. Returns true if the hash named the planner. */
  function readHash() {
    const h = location.hash;
    if (!/^#planer\?/.test(h)) return false;
    const q = new URLSearchParams(h.slice(h.indexOf('?') + 1));
    const li = plan.findIndex((p) => p.slug === q.get('l'));
    if (li >= 0) s.l = li;
    const rs = q.get('r');
    if (rs) {
      let ri = plan[s.l].rows.findIndex((r) => r.slug === rs);
      if (ri < 0 && li < 0) {           // a rhythm link alone: take the first service that has it
        const at = [def.l, ...plan.keys()].find((k) => plan[k].rows.some((r) => r.slug === rs));
        if (at != null) { s.l = at; ri = plan[at].rows.findIndex((r) => r.slug === rs); }
      }
      s.r = ri >= 0 ? ri : Math.min(s.r, plan[s.l].rows.length - 1);
    } else s.r = Math.min(s.r, plan[s.l].rows.length - 1);
    const gi = sizes.findIndex((x) => x.slug === q.get('g'));
    if (gi >= 0) s.g = gi;
    return true;
  }

  const planer = $('#planer');
  const toPlaner = (smooth) => planer.scrollIntoView({ behavior: smooth && !reduced ? 'smooth' : 'auto', block: 'start' });

  // input
  $$('input[name="l"]').forEach((el) => el.addEventListener('change', () => {
    const before = plan[s.l].rows[s.r].slug;
    s.l = plan.findIndex((p) => p.slug === el.value);
    const keep = plan[s.l].rows.findIndex((r) => r.slug === before);
    s.r = keep >= 0 ? keep : 0;
    render(true); writeHash();
  }));
  $$('.pp-rgroup input').forEach((el) => el.addEventListener('change', () => {
    s.r = plan[s.l].rows.findIndex((r) => r.slug === el.value);
    render(true); writeHash();
  }));
  $$('input[name="g"]').forEach((el) => el.addEventListener('change', () => {
    s.g = sizes.findIndex((x) => x.slug === el.value);
    render(true); writeHash();
  }));

  // step 2's rhythm links: preselect that rhythm and go to the planner
  $$('.pp-rlink').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    const rs = a.dataset.r;
    let ri = plan[s.l].rows.findIndex((r) => r.slug === rs);
    if (ri < 0) { s.l = def.l; ri = plan[s.l].rows.findIndex((r) => r.slug === rs); }
    if (ri >= 0) s.r = ri;
    render(false);
    history.replaceState(null, '', `#planer?l=${plan[s.l].slug}&r=${plan[s.l].rows[s.r].slug}&g=${sizes[s.g].slug}`);
    toPlaner(true);
  }));
  window.addEventListener('hashchange', () => { if (readHash()) { render(false); toPlaner(true); } });

  // the (i) panel: click or tap, Esc and an outside click close it, focus returns
  function closeInfo(focus) {
    if (infoP.hidden) return;
    infoP.hidden = true;
    info.setAttribute('aria-expanded', 'false');
    if (focus) info.focus();
  }
  info.addEventListener('click', () => {
    const open = infoP.hidden;
    infoP.hidden = !open;
    info.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeInfo(true); });
  document.addEventListener('click', (e) => { if (!infoP.hidden && !infoP.contains(e.target) && e.target !== info) closeInfo(false); });

  // first paint: a restored state is drawn instantly, never animated
  if (readHash()) {
    render(false);
    // after load, so the browser's own scroll restoration cannot undo it
    if (document.readyState === 'complete') requestAnimationFrame(() => toPlaner(false));
    else window.addEventListener('load', () => window.setTimeout(() => toPlaner(false), 0), { once: true });
  } else render(false);

  /* ================================================================ phones: the summary bar (D13) */
  if (bar && 'IntersectionObserver' in window) {
    const small = window.matchMedia('(max-width: 899px)');
    const seen = new Set();
    const end = $('.pp-end');
    const sum = $('.pp-plan-out');
    const update = () => bar.classList.toggle('is-on', small.matches && (seen.has('planer') || seen.has('preise')) && !seen.has('end') && !seen.has('sum'));
    const bo = new IntersectionObserver((list) => {
      list.forEach((en) => {
        const k = en.target === end ? 'end' : en.target === sum ? 'sum' : en.target.id;
        if (en.isIntersecting) seen.add(k); else seen.delete(k);
      });
      update();
    }, { rootMargin: '0px 0px -20% 0px' });
    [planer, $('#preise'), end, sum].filter(Boolean).forEach((el) => bo.observe(el));
    document.documentElement.classList.add('pp-bar-on');
    small.addEventListener('change', update);
  }

})();
