/* /lackschutzfolie — everything below the lab (PLAN-2027-WOW.md): the story car that fills with film package by package,
   and the configurator — Matthias' own logic (Care-Factory/care/matthias-kaufmann/inbox/02-ppf-konfigurator.html).
   His data comes in as a JSON block (#ag-ppf-data) that _build/angebote-2027.mjs proves equal to his price tables, the
   panels each of his lines means as #pl-car-data (_build/car.mjs). No number is computed here that his file does not
   compute: package price by size, or package + Alltagspaket − Kombi-Rabatt, or the Alltagspaket alone. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dataEl = $('#ag-ppf-data');
  if (!dataEl) return;
  const D = JSON.parse(dataEl.textContent);
  const ZONES = JSON.parse($('#pl-car-data').textContent).zones;
  const eur = (n) => `${n.toLocaleString('de-DE')} €`;
  const esc = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  document.documentElement.classList.add('pl-on');

  /* ---------------------------------------------------------------- the car: film on, part by part, front to back */
  const yOf = new WeakMap();
  function carSet(svg, zones) {
    const on = new Set(zones);
    let changed = false;
    $$('.car-film .cz, .car-shine .cz', svg).forEach((p) => {
      if (!yOf.has(p)) { let y = 240; try { const b = p.getBBox(); y = b.y + b.height / 2; } catch (e) { /* not rendered yet */ } yOf.set(p, y); }
      const want = on.has(p.dataset.z);
      if (p.classList.contains('on') === want) return;
      changed = true;
      p.style.transitionDelay = want && !reduced ? `${(yOf.get(p) / 480) * 0.55}s` : '0s';
      p.classList.toggle('on', want);
    });
    if (changed) sweep(svg);
  }
  const sweeps = new WeakMap();
  function sweep(svg) {
    if (reduced) return;
    const g = $('.car-sheen', svg);
    if (!g) return;
    const t0 = performance.now();
    const id = (sweeps.get(svg) || 0) + 1;
    sweeps.set(svg, id);
    const step = (t) => {
      if (sweeps.get(svg) !== id) return;
      const u = Math.min((t - t0) / 1300, 1);
      const o = -140 + (480 + 280) * (1 - (1 - u) ** 2.2);
      g.setAttribute('y1', o - 120); g.setAttribute('y2', o);
      if (u < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    svg.classList.remove('is-scan'); void svg.getBoundingClientRect(); svg.classList.add('is-scan');
  }
  $$('.car-sheen').forEach((g) => { g.setAttribute('x1', 0); g.setAttribute('x2', 0); g.setAttribute('y1', -260); g.setAttribute('y2', -140); });

  /* ---------------------------------------------------------------- a price that rolls like a counter */
  function roll(el, text) {
    const sr = `<span class="sr-only">${esc(text)}</span>`;
    if (reduced) { el.innerHTML = `<span aria-hidden="true">${esc(text)}</span>${sr}`; return; }
    const chars = [...text];
    const shape = chars.map((c) => (/\d/.test(c) ? 'd' : c)).join('');
    let fresh = false;
    if (el.dataset.shape !== shape) {
      el.dataset.shape = shape;
      el.innerHTML = `<span class="rl" aria-hidden="true">${chars.map((c) => (/\d/.test(c)
        ? `<span class="rd"><span class="rd-s">${'0123456789'.split('').map((n) => `<i>${n}</i>`).join('')}</span></span>`
        : `<span class="rc">${esc(c)}</span>`)).join('')}</span>${sr}`;
      fresh = true;
    } else el.querySelector('.sr-only').textContent = text;
    const set = () => $$('.rl > span', el).forEach((sp, i) => {
      if (!sp.classList.contains('rd')) return;
      const st = sp.firstChild;
      st.style.transitionDelay = `${i * 0.045}s`;
      st.style.transform = `translateY(${-Number(chars[i])}em)`;
    });
    if (fresh) requestAnimationFrame(() => requestAnimationFrame(set)); else set();
  }

  /* ---------------------------------------------------------------- the hero headline writes itself in */
  if (!reduced && window.gsap && window.hxWrite) {
    const lines = $$('.pl-h1-l');
    hxWrite.park(lines);
    gsap.timeline({ delay: 0.35 }).add(hxWrite(lines))
      .from('.pl-lead, .pl-btns, .pl-hero .pl-kick', { opacity: 0, y: 18, duration: 0.9, ease: 'expo.out', stagger: 0.08 }, 0.35);
  }

  /* ---------------------------------------------------------------- things that arrive when they come into view */
  const seen = new IntersectionObserver((list) => list.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('is-in'); seen.unobserve(en.target); }
  }), { rootMargin: '0px 0px -12% 0px' });
  $$('.pl-facts li, .pl-step, .pl-story-head, .pl-konf-head, .pl-konf-app, .pl-preise, .pl-end-in').forEach((el) => seen.observe(el));
  setTimeout(() => $$('.pl-facts li, .pl-step, .pl-story-head, .pl-konf-head, .pl-konf-app, .pl-preise, .pl-end-in')
    .forEach((el) => { if (!('IntersectionObserver' in window)) el.classList.add('is-in'); }), 0);

  /* ---------------------------------------------------------------- the story: one step at a time lays its film */
  const stage = $('.car--stage');
  const stageName = $('.pl-stage-name');
  const steps = $$('.pl-step');
  let active = null;
  function countUp(el) {
    const n = Number(el.dataset.count);
    if (reduced || el.dataset.done) { el.textContent = eur(n); return; }
    el.dataset.done = '1';
    const t0 = performance.now();
    const tick = (t) => {
      const u = Math.min((t - t0) / 1100, 1);
      el.textContent = eur(u < 1 ? Math.round((n * (1 - (1 - u) ** 3)) / 10) * 10 : n);
      if (u < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  function show(step) {
    if (step === active) return;
    active = step;
    steps.forEach((x) => x.classList.toggle('is-active', x === step));
    const key = step.dataset.step;
    carSet(stage, ZONES[key] || []);
    stageName.textContent = step.querySelector('.pl-step-h').textContent;
    stage.closest('.pl-stage').dataset.step = key;
    $$('[data-count]', step).forEach(countUp);
  }
  const pick = new IntersectionObserver((list) => {
    list.forEach((en) => { if (en.isIntersecting) show(en.target); });
  }, { rootMargin: '-40% 0px -40% 0px' });
  steps.forEach((x) => pick.observe(x));
  if (steps[0]) requestAnimationFrame(() => show(steps[0]));

  // with a mouse and room, the stage car turns a little as you scroll past
  if (!reduced && window.gsap && window.ScrollTrigger && matchMedia('(pointer: fine) and (min-width: 900px)').matches) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.fromTo('.pl-stage-car', { '--rz': -38, '--rx': 56 }, {
      '--rz': -16, '--rx': 46, ease: 'none',
      scrollTrigger: { trigger: '.pl-story-grid', start: 'top bottom', end: 'bottom top', scrub: 0.6 },
    });
  }

  /* ---------------------------------------------------------------- the configurator (his logic, his numbers) */
  const konfCar = $('.car--konf');
  const s = { g: 1, p: 'Frontpaket', a: false, t: 1 };
  function knopf(box, cls, html, an, klick) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = cls; b.innerHTML = html;
    b.setAttribute('aria-pressed', String(an));
    b.addEventListener('click', klick);
    box.append(b);
  }
  function preis() {
    const pk = D.pakete.find((p) => p.name === s.p);
    const al = D.alltag[s.t];
    if (s.p === 'nur') return { summe: al, info: `Alltagspaket ${D.tueren[s.t][0]}` };
    if (pk.name === 'Full Body' || !s.a) return { summe: pk.preise[s.g], info: `${pk.name} · ${D.groessen[s.g][0]}${pk.name === 'Full Body' ? ' · Alltagspaket inklusive' : ''}` };
    return { summe: pk.preise[s.g] + al - D.rabatt, info: `${pk.name} + Alltagspaket · ${eur(D.rabatt)} Kombi-Rabatt` };
  }
  function zeigen() {
    const fb = s.p === 'Full Body';
    const nur = s.p === 'nur';
    const mitA = nur || (s.a && !fb);

    $('#ag-groesse').innerHTML = '';
    D.groessen.forEach(([n, h], i) => knopf($('#ag-groesse'), 'ag-chip', `<span class="ag-size" data-g="${i}" aria-hidden="true"></span><span>${esc(n)}<small>${esc(h)}</small></span>`, s.g === i, () => { s.g = i; zeigen(); }));

    $('#ag-pakete').innerHTML = '';
    D.pakete.forEach((p) => knopf($('#ag-pakete'), `ag-paket${p.top ? ' is-top' : ''}`,
      `<b>${esc(p.name)}${p.top ? '<span class="ag-top">Unsere Empfehlung</span>' : ''}</b><span class="ag-p">${eur(p.preise[s.g])}</span><span>${esc(p.text)} · ${esc(p.dauer)}</span>`,
      s.p === p.name, () => { s.p = p.name; zeigen(); }));
    knopf($('#ag-pakete'), 'ag-paket', `<b>Nur Alltagspaket</b><span class="ag-p">ab ${eur(D.alltag[0])}</span><span>Einstiege, Ladekante, Griffmulden, Türkanten · ca. ½ Tag</span>`,
      nur, () => { s.p = 'nur'; zeigen(); });

    const ab = $('#ag-alltag');
    ab.setAttribute('aria-pressed', String(mitA || fb));
    ab.setAttribute('aria-disabled', String(fb || nur));
    $('#ag-alltagtext').textContent = fb ? 'Bei Full Body schon inklusive' : nur ? 'Ausgewählt' : `Einstiege, Ladekante, Griffmulden, Türkanten · – ${eur(D.rabatt)} im Paket`;

    $('#ag-tueren').innerHTML = '';
    if (mitA) D.tueren.forEach(([n, h], i) => knopf($('#ag-tueren'), 'ag-chip', `<span>${esc(n)} · ${eur(D.alltag[i])}<small>${esc(h)}</small></span>`, s.t === i, () => { s.t = i; zeigen(); }));

    const pk = D.pakete.find((p) => p.name === s.p);
    $('#ag-punkte').innerHTML = (nur ? D.alltag_punkte : pk.punkte.concat(mitA ? D.alltag_punkte : [])).map((x) => `<li>${esc(x)}</li>`).join('');

    // the car: its size, its doors, its film
    konfCar.dataset.g = s.g;
    konfCar.classList.toggle('is-2t', mitA && s.t === 0);
    carSet(konfCar, nur ? ZONES.alltag : ZONES[s.p].concat(mitA || fb ? ZONES.alltag : []));

    const r = preis();
    roll($('#ag-preis'), eur(r.summe));
    $('#ag-preisinfo').textContent = r.info;
    const wahl = nur ? `Alltagspaket (${D.tueren[s.t][0]})` : `${s.p} (${D.groessen[s.g][0]})${mitA ? ` + Alltagspaket (${D.tueren[s.t][0]})` : ''}`;
    $('#ag-cta').href = `https://wa.me/${D.whatsapp}?text=${encodeURIComponent(`Hallo, ich interessiere mich für Lackschutzfolie: ${wahl}, ${eur(r.summe)}.`)}`;
  }
  $('#ag-alltag').addEventListener('click', () => { if (s.p === 'Full Body' || s.p === 'nur') return; s.a = !s.a; zeigen(); });
  zeigen();
})();
