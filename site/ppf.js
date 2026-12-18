/* /lackschutzfolie — RUHIG variant (RESEARCH-OEM-2027.md §8): everything below the hero.
   The configurator is Matthias' own logic (Care-Factory/care/matthias-kaufmann/inbox/02-ppf-konfigurator.html); his data
   comes in as #ag-ppf-data, which _build/angebote-2027.mjs proves equal to his price tables. No number is computed here
   that his file does not compute: package price by size, or package + Alltagspaket − Kombi-Rabatt, or the Alltagspaket alone.
   Also here: URL state (D14), summary + recap (D12, D15), (i) conditions (D20), link copy (D25), drawing tooltips (D10),
   sub-nav (D22), the phone summary bar (D13, the „sumbar" block), entry reveal (D4).
   CSP: no inline styles through innerHTML — only textContent, classes, attributes and element.style. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const dataEl = $('#ag-ppf-data');
  if (!dataEl) return;
  const D = JSON.parse(dataEl.textContent);
  const X = JSON.parse($('#pf-extra').textContent);
  const mq = (q) => matchMedia(q).matches;
  const reduced = mq('(prefers-reduced-motion: reduce)');
  const fine = mq('(pointer: fine)');
  const eur = (n) => `${n.toLocaleString('de-DE')} €`;
  const page = document.body;

  /* ---------------------------------------------------------------- entry reveal (D4): mouse + room + motion only */
  if (fine && mq('(min-width: 700px)') && !reduced && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('reveal-on');
    const io = new IntersectionObserver((list) => list.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
    }), { threshold: 0.15, rootMargin: '0px 0px -10% 0px' });
    $$('[data-reveal]').forEach((el) => io.observe(el));
  }

  /* ---------------------------------------------------------------- state */
  const box = $('.pf-konf-carbox');
  const tip = $('#pf-tip');
  let tipTimer = 0;
  let tipFor = null;
  const G = ['klein', 'mittel', 'gross'];
  const T = ['2', '4'];
  const PK = Object.fromEntries(D.pakete.map((p) => [X.slug[p.name], p]));
  const s = { g: 1, p: 'frontpaket', a: false, t: 1 };
  const form = $('#pf-form');
  const car = $('.pf-konf-car');
  const derived = () => {
    const full = s.p === 'full-body';
    const nur = s.p === 'alltag';
    return { full, nur, mitA: nur || (s.a && !full), kombi: s.a && !full && !nur, pk: PK[s.p] };
  };
  function preis() {   // his three cases, nothing else
    const { full, nur, pk } = derived();
    const al = D.alltag[s.t];
    if (nur) return al;
    if (full || !s.a) return pk.preise[s.g];
    return pk.preise[s.g] + al - D.rabatt;
  }
  const query = () => {
    const { full, nur, mitA } = derived();
    let q = `g=${G[s.g]}&p=${s.p}`;
    if (!full && !nur) q += `&a=${s.a ? 1 : 0}`;
    if (mitA) q += `&t=${T[s.t]}`;
    return q;
  };
  const shareUrl = () => `${location.href.split('#')[0]}#konfigurator?${query()}`;
  function parse(hash) {
    if (!/^#konfigurator(\?|$)/.test(hash)) return false;
    const q = new URLSearchParams(hash.split('?')[1] || '');
    const g = G.indexOf(q.get('g'));
    if (g >= 0) s.g = g;
    if (PK[q.get('p')] || q.get('p') === 'alltag') s.p = q.get('p');
    if (q.get('a') === '1' || q.get('a') === '0') s.a = q.get('a') === '1';
    const t = T.indexOf(q.get('t'));
    if (t >= 0) s.t = t;
    return true;
  }
  function toForm() {
    form.elements['pf-g'].value = G[s.g];
    form.elements['pf-p'].value = s.p;
    form.elements['pf-t'].forEach((r) => { r.checked = r.value === T[s.t]; });
  }
  let hashTimer = 0;
  const writeHash = () => {
    clearTimeout(hashTimer);
    hashTimer = setTimeout(() => history.replaceState(null, '', `#konfigurator?${query()}`), 150);
  };

  /* ---------------------------------------------------------------- render */
  const out = (k) => $$(`[data-out="${k}"]`);
  const setText = (k, v) => out(k).forEach((el) => { if (el.textContent !== v) el.textContent = v; });
  const rowShow = (k, on) => $$(`[data-row="${k}"]`).forEach((el) => { el.hidden = !on; });
  let liveTimer = 0;
  let lastTotal = '';
  function render(animate) {
    const { full, nur, mitA, kombi, pk } = derived();
    const al = D.alltag[s.t];
    const door = D.tueren[s.t];

    // option prices follow the chosen size / doors
    D.pakete.forEach((p) => { const el = $(`[data-price="${X.slug[p.name]}"]`); if (el) el.textContent = eur(p.preise[s.g]); });
    $('[data-price="alltag"]').textContent = eur(al);
    const chk = form.elements['pf-a'];
    chk.checked = full || nur || s.a;
    chk.disabled = full || nur;
    setText('a-note', full ? 'in Full Body enthalten' : nur ? 'als eigenes Paket gewählt' : X.alltagWhat);
    setText('a-price', full || nur ? '' : `+ ${eur(al)}`);
    $('[data-doors]').hidden = !mitA;

    // summary + recap
    const total = eur(preis());
    const name = nur ? 'Alltagspaket' : pk.name;
    const sizeLine = nur ? `${door[0]} · ${door[1]}` : `${D.groessen[s.g][0]} · ${D.groessen[s.g][1]}`;
    setText('name', name);
    setText('size', sizeLine);
    setText('alltag', full ? 'inklusive' : kombi ? `Alltagspaket ${door[0]}, + ${eur(al)}` : '–');
    rowShow('alltag', !nur);
    rowShow('kombi', kombi);
    setText('kombi', `– ${eur(D.rabatt)}`);
    rowShow('intro', !full);
    out('intro').forEach((el) => { el.hidden = full; });
    const dur = nur ? X.alltagDur : `${pk.dauer}${kombi ? ` · Alltagspaket ${X.alltagDur}` : ''}`;
    setText('dur', `Dauer: ${dur}`);
    setText('dur-v', dur);
    setText('bar-line', `${name} · ${nur ? door[0] : D.groessen[s.g][0]}`);
    setText('total', total);
    if (total !== lastTotal) {
      if (animate && !reduced) out('total').forEach((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: 'linear' }));
      clearTimeout(liveTimer);
      if (lastTotal) liveTimer = setTimeout(() => { $('#pf-live').textContent = `Gesamtpreis ${total}`; }, 300);
      lastTotal = total;
    }
    // the conditions behind the total (D20): only the ones that apply, his words
    const cond = [X.fn[0].text];
    if (kombi) cond.push(X.fn[1].text);
    if (!full) cond.push(X.fn[2].text);
    const ul = $('#pf-cond ul');
    ul.replaceChildren(...cond.map((c) => { const li = document.createElement('li'); li.textContent = c; return li; }));

    // the drawing: one prepared state in, the other out (D10)
    const key = nur ? `alltag+a${T[s.t]}` : full ? 'full-body' : s.a ? `${s.p}+a${T[s.t]}` : s.p;
    $$('.cv-st', car).forEach((g) => g.classList.toggle('is-on', g.dataset.state === key));
    car.classList.toggle('is-2t', mitA && s.t === 0);
    const lines = X.states[key] || [];
    const cov = $('#pf-cov');
    cov.replaceChildren(...lines.map((l, i) => { const li = document.createElement('li'); li.id = `pf-cov-${i}`; li.dataset.zone = l; li.textContent = l; return li; }));
    hideTip();

    // the comparison column, WhatsApp, deep links
    $$('.pf-mx thead th[data-col]').forEach((th) => th.classList.toggle('is-pick', th.dataset.col === s.p));
    const wahl = nur ? `Alltagspaket (${door[0]})` : `${pk.name} (${D.groessen[s.g][0]})${kombi ? ` + Alltagspaket (${door[0]})` : ''}`;
    const wa = `https://wa.me/${D.whatsapp}?text=${encodeURIComponent(`Hallo, ich interessiere mich für Lackschutzfolie: ${wahl}, ${total}. ${shareUrl()}`)}`;
    $$('.pf-wa').forEach((a) => { a.href = wa; });
    $$('[data-konf-link]').forEach((a) => { a.href = `#konfigurator?${query()}`; });
  }

  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'pf-g') s.g = G.indexOf(t.value);
    else if (t.name === 'pf-p') s.p = t.value;
    else if (t.name === 'pf-a') s.a = t.checked;
    else if (t.name === 'pf-t') s.t = T.indexOf(t.value);
    render(true);
    writeHash();
  });

  /* ---------------------------------------------------------------- deep links (D14) */
  const konf = $('#konfigurator');
  const toKonf = (smooth) => konf.scrollIntoView({ behavior: smooth && !reduced ? 'smooth' : 'auto', block: 'start' });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#konfigurator"]');
    if (!a) return;
    e.preventDefault();
    parse(a.getAttribute('href'));
    toForm(); render(false);
    history.replaceState(null, '', `#konfigurator?${query()}`);
    toKonf(true);
  });
  addEventListener('hashchange', () => { if (parse(location.hash)) { toForm(); render(false); toKonf(true); } });
  const fromUrl = parse(location.hash);
  toForm();
  render(false);
  if (fromUrl) requestAnimationFrame(() => toKonf(false));

  /* ---------------------------------------------------------------- (i): the conditions panel (D20) */
  const iBtn = $('.pf-i');
  const cond = $('#pf-cond');
  const setCond = (open, focus) => {
    iBtn.setAttribute('aria-expanded', String(open));
    cond.hidden = !open;
    cond.classList.toggle('is-in', open && !reduced);
    if (!open && focus) iBtn.focus();
  };
  iBtn.addEventListener('click', () => setCond(cond.hidden, false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !cond.hidden) setCond(false, true); });
  document.addEventListener('click', (e) => { if (!cond.hidden && !e.target.closest('.pf-i, #pf-cond')) setCond(false, false); });

  /* ---------------------------------------------------------------- Link kopieren (D25) */
  if (navigator.clipboard && window.isSecureContext) {
    $$('.pf-copy').forEach((b) => {
      b.hidden = false;
      b.addEventListener('click', () => navigator.clipboard.writeText(shareUrl()).then(() => {
        b.textContent = 'Link kopiert';
        $('#pf-live').textContent = 'Link kopiert';
        setTimeout(() => { b.textContent = 'Link kopieren'; }, 2000);
      }, () => {}));
    });
  }

  /* ---------------------------------------------------------------- the drawing: inspectable zones (D10) */
  function hot(zone, on) {
    $$('.cv-st.is-on .cv-z', car).forEach((g) => g.classList.toggle('is-hot', on && g.dataset.zone === zone));
    $$('#pf-cov li').forEach((li) => li.classList.toggle('is-hot', on && li.dataset.zone === zone));
  }
  function showTip(g) {
    tipFor = g;
    tip.textContent = g.dataset.zone;
    tip.hidden = false;
    const b = g.getBoundingClientRect();
    const o = box.getBoundingClientRect();
    const w = tip.offsetWidth;
    const h = tip.offsetHeight;
    tip.style.left = `${Math.max(-40, Math.min(b.left - o.left + b.width / 2 - w / 2, o.width - w + 40))}px`;
    tip.style.top = `${Math.max(-h, b.top - o.top - h - 8)}px`;
    requestAnimationFrame(() => tip.classList.add('is-on'));
    hot(g.dataset.zone, true);
  }
  function hideTip() {
    clearTimeout(tipTimer);
    if (!tipFor && tip.hidden) return;
    tipFor = null;
    tip.classList.remove('is-on');
    tip.hidden = true;
    hot(null, false);
  }
  const zoneOf = (e) => e.target.closest && e.target.closest('.cv-st.is-on .cv-z');
  if (fine) {
    car.addEventListener('pointerover', (e) => {
      const g = zoneOf(e);
      if (!g || g === tipFor) return;
      clearTimeout(tipTimer);
      tipTimer = setTimeout(() => showTip(g), 120);
    });
    car.addEventListener('pointerout', (e) => { if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest('.cv-z')) hideTip(); });
    $('#pf-cov').addEventListener('pointerover', (e) => { const li = e.target.closest('li'); if (li) hot(li.dataset.zone, true); });
    $('#pf-cov').addEventListener('pointerout', () => { if (!tipFor) hot(null, false); });
  } else {
    car.addEventListener('click', (e) => {
      const g = zoneOf(e);
      if (!g) return;
      e.stopPropagation();
      if (g === tipFor) hideTip(); else { hideTip(); showTip(g); }
    });
    document.addEventListener('click', () => hideTip());
  }

  /* ---------------------------------------------------------------- sub-nav (D22, ≥ 900 px) */
  const hero = $('.pf-hero');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => page.classList.toggle('has-sub', !en.isIntersecting && en.boundingClientRect.top < 0), { threshold: 0 }).observe(hero);
    const links = $$('.pf-subnav a[data-sec]');
    const secIO = new IntersectionObserver((list) => list.forEach((en) => {
      if (en.isIntersecting) links.forEach((a) => a.setAttribute('aria-current', String(a.dataset.sec === en.target.id)));
    }), { rootMargin: '-45% 0px -50% 0px' });
    links.forEach((a) => { const sec = document.getElementById(a.dataset.sec); if (sec) secIO.observe(sec); });
    const counter = $('.pf-subnav-c');
    const sets = $$('.pf-fs');
    let inKonf = false;
    let step = 1;
    const paint = () => { counter.textContent = inKonf ? `${step} / ${sets.length}` : ''; };
    new IntersectionObserver(([en]) => { inKonf = en.isIntersecting; paint(); }, { rootMargin: '-45% 0px -50% 0px' }).observe(konf);
    const stepIO = new IntersectionObserver((list) => list.forEach((en) => { if (en.isIntersecting) { step = sets.indexOf(en.target) + 1; paint(); } }), { rootMargin: '-45% 0px -50% 0px' });
    sets.forEach((f) => stepIO.observe(f));

    /* ------------------------------------------------------------ sumbar (D13, < 900 px): one observer, no scroll listener */
    const bar = $('#pf-sumbar');
    const barLink = $('.sumbar-b', bar);
    const seen = new Map();
    const want = [konf, $('#preise')];
    const block = [$('#pf-recap'), $('.pf-end')];
    const barIO = new IntersectionObserver((list) => {
      list.forEach((en) => seen.set(en.target, en.isIntersecting));
      const on = want.some((el) => seen.get(el)) && !block.some((el) => seen.get(el));
      bar.classList.toggle('is-on', on);
      bar.setAttribute('aria-hidden', String(!on));
      barLink.tabIndex = on ? 0 : -1;
    }, { rootMargin: '0px 0px -20% 0px' });
    want.concat(block).forEach((el) => el && barIO.observe(el));
  }
})();
