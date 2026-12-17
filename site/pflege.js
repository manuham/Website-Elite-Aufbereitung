/* ===================================================================================
   /pflegeplan — „Damit es so bleibt." (PLAN-2027-WOW.md)

   The hero: a real photo of glossy black paint. Over it, painted live: haze, dust, road spray, water spots. Weeks run
   by and the dirt builds up; then the care appointment comes and a squeegee of light wipes it shiny again — the saw
   tooth of a care plan, with its own little shine graph. Move the mouse (or a finger) over the paint to wipe it yourself.

   Below: the three steps of the start, the planner (his services, his rhythms, his prices — read from #pp-data, which
   _build/angebote-2027.mjs takes out of his table), and the shine-over-a-year picture, drawn as you scroll.
   „Reduce motion": the clean photo, still pictures, everything readable.
   =================================================================================== */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const esc = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const eur = (n) => `${n.toLocaleString('de-DE')} €`;
  const rnd = (a, b) => a + Math.random() * (b - a);
  document.documentElement.classList.add('pl-on');

  /* ================================================================ 1 · the car that gets dirty */
  const hero = $('.pp-hero');
  if (hero && !reduced) {
    const vis = $('.pp-dirt', hero);
    const v = vis.getContext('2d');
    const dirt = document.createElement('canvas');
    const mask = document.createElement('canvas');
    const d = dirt.getContext('2d');
    const m = mask.getContext('2d');
    let W = 0, H = 0, k = 1;

    function paintDirt() {
      d.clearRect(0, 0, W, H);
      const area = (W * H) / (k * k);
      // a thin grey haze over everything
      d.fillStyle = 'rgba(206,200,188,0.10)'; d.fillRect(0, 0, W, H);
      // dust
      for (let i = 0; i < area / 260; i++) {
        d.fillStyle = `rgba(${rnd(200, 235) | 0},${rnd(195, 228) | 0},${rnd(185, 215) | 0},${rnd(0.12, 0.5)})`;
        const s = rnd(0.5, 1.7) * k;
        d.fillRect(rnd(0, W), rnd(0, H), s, s);
      }
      // road spray, thick at the bottom
      for (let i = 0; i < area / 170; i++) {
        const y = H - Math.pow(Math.random(), 2.4) * H * 0.95;
        const low = y / H;
        d.fillStyle = `rgba(${rnd(120, 165) | 0},${rnd(108, 145) | 0},${rnd(88, 118) | 0},${rnd(0.08, 0.42) * (0.35 + low)})`;
        d.beginPath(); d.arc(rnd(0, W), y, rnd(0.6, 2.8) * k * (0.6 + low), 0, Math.PI * 2); d.fill();
      }
      // rain runs
      for (let i = 0; i < 46; i++) {
        const x = rnd(0, W), y = rnd(0, H * 0.7), len = rnd(40, 180) * k;
        const g = d.createLinearGradient(x, y, x, y + len);
        g.addColorStop(0, 'rgba(210,205,195,0)'); g.addColorStop(0.3, 'rgba(210,205,195,0.16)'); g.addColorStop(1, 'rgba(160,150,130,0.0)');
        d.strokeStyle = g; d.lineWidth = rnd(1.2, 3.4) * k; d.lineCap = 'round';
        d.beginPath(); d.moveTo(x, y); d.quadraticCurveTo(x + rnd(-6, 6) * k, y + len / 2, x + rnd(-4, 4) * k, y + len); d.stroke();
      }
      // water spots: little rings with a lime edge
      for (let i = 0; i < area / 9000; i++) {
        const r = rnd(2.5, 11) * k, x = rnd(0, W), y = rnd(0, H);
        d.strokeStyle = `rgba(235,232,222,${rnd(0.18, 0.42)})`; d.lineWidth = rnd(0.8, 1.6) * k;
        d.beginPath(); d.ellipse(x, y, r, r * rnd(0.7, 1), rnd(0, 3), 0, Math.PI * 2); d.stroke();
        d.fillStyle = 'rgba(230,228,220,0.05)'; d.fill();
      }
    }
    function size() {
      const r = hero.getBoundingClientRect();
      k = Math.min(window.devicePixelRatio || 1, 1.25);
      W = Math.round(r.width * k); H = Math.round(r.height * k);
      [vis, dirt, mask].forEach((c) => { c.width = W; c.height = H; });
      paintDirt();
    }
    size();
    let rs = 0;
    new ResizeObserver(() => { clearTimeout(rs); rs = setTimeout(size, 150); }).observe(hero);

    /* the clock of the plan: dirt builds for four „weeks", then the appointment wipes it off */
    const BUILD = 6.4, SWEEP = 1.15, REST = 1.4, CYCLE = BUILD + SWEEP + REST, START = 1.6;
    const wk = $('.pp-hud-wk', hero), st = $('.pp-hud-t', hero), hud = $('.pp-hud', hero);
    const spark = [];
    let level = 0, lastSample = 0, label = '';
    const t0 = performance.now();

    /* wiping by hand */
    let last = null;
    function wipe(x, y) {
      const R = (coarse ? 70 : 90) * k;
      const stamp = (px, py) => {
        const g = m.createRadialGradient(px, py, 0, px, py, R);
        g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(0,0,0,0.85)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        m.fillStyle = g; m.fillRect(px - R, py - R, R * 2, R * 2);
      };
      if (last) {
        const dx = x - last[0], dy = y - last[1], n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (12 * k)));
        for (let i = 1; i <= n; i++) stamp(last[0] + (dx * i) / n, last[1] + (dy * i) / n);
      } else stamp(x, y);
      last = [x, y];
      hero.classList.add('has-wiped');
    }
    const at = (e) => { const r = hero.getBoundingClientRect(); return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
    hero.addEventListener('pointermove', (e) => {
      if (e.target.closest('a, button')) { last = null; return; }
      if (e.pointerType === 'mouse' || e.buttons) wipe(...at(e));
    });
    hero.addEventListener('pointerdown', (e) => { if (!e.target.closest('a, button')) { last = null; wipe(...at(e)); } });
    ['pointerleave', 'pointerup', 'pointercancel'].forEach((ev) => hero.addEventListener(ev, () => { last = null; }));

    let visible = true;
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) go(); }).observe(hero);
    let raf = 0;
    const go = () => { if (!raf) raf = requestAnimationFrame(frame); };

    function setLabel(s) { if (s !== label) { label = s; st.textContent = s; } }
    function frame() {
      raf = 0;
      if (!visible) return;
      const t = (performance.now() - t0) / 1000;
      const c = t < START ? -1 : (t - START) % CYCLE;
      let sweepX = -1;
      if (c < 0) level = 0;
      else if (c < BUILD) {
        const u = c / BUILD;
        level = 0.95 * (1 - Math.exp(-u * 2.3)) / (1 - Math.exp(-2.3));
        wk.textContent = `· Woche ${Math.min(4, 1 + Math.floor(u * 4))}`;
        // the dirt comes back over places wiped by hand, slowly
        m.globalCompositeOperation = 'destination-out'; m.fillStyle = 'rgba(0,0,0,0.012)'; m.fillRect(0, 0, W, H); m.globalCompositeOperation = 'source-over';
        setLabel(level < 0.3 ? 'Frisch gepflegt' : level < 0.68 ? 'Leicht verschmutzt' : 'Zeit für den nächsten Termin');
        hud.dataset.s = level < 0.3 ? 'ok' : level < 0.68 ? 'mid' : 'due';
      } else if (c < BUILD + SWEEP) {
        const u = (c - BUILD) / SWEEP;
        const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        sweepX = (-0.1 + 1.25 * e) * W;
        m.fillStyle = '#000'; m.fillRect(0, 0, Math.max(sweepX, 0), H);
        wk.textContent = '· Pflegetermin';
        setLabel('Pflegetermin');
        hud.dataset.s = 'care';
      } else {
        level = 0;
        m.clearRect(0, 0, W, H);
        setLabel('Wie frisch aufbereitet');
        hud.dataset.s = 'ok';
      }

      v.clearRect(0, 0, W, H);
      if (level > 0.001) {
        v.globalAlpha = level; v.drawImage(dirt, 0, 0); v.globalAlpha = 1;
        v.globalCompositeOperation = 'destination-out'; v.drawImage(mask, 0, 0); v.globalCompositeOperation = 'source-over';
      }
      if (sweepX > -0.1 * W) {
        // the squeegee: a wet bright band and a hard light line
        const bw = 150 * k;
        const g = v.createLinearGradient(sweepX - bw, 0, sweepX + 20 * k, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.75, 'rgba(210,255,238,0.16)'); g.addColorStop(0.97, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        v.globalCompositeOperation = 'lighter';
        v.fillStyle = g; v.fillRect(sweepX - bw, 0, bw + 20 * k, H);
        v.globalCompositeOperation = 'source-over';
      }

      // the shine graph in the corner
      if (t - lastSample > 0.08) {
        lastSample = t;
        spark.push(1 - level * (sweepX > 0 ? Math.max(0, 1 - sweepX / W) : 1));
        if (spark.length > 90) spark.shift();
        const pts = spark.map((s, i) => `${((i / 89) * 200).toFixed(1)} ${(6 + (1 - s) * 44).toFixed(1)}`);
        $('.pp-spark-l', hero).setAttribute('d', `M${pts.join('L')}`);
        $('.pp-spark-a', hero).setAttribute('d', `M${pts.join('L')}L${((spark.length - 1) / 89 * 200).toFixed(1)} 54L0 54Z`);
      }
      go();
    }
    hero.classList.add('is-live');
    go();
  }

  /* ================================================================ headline + things arriving */
  if (!reduced && window.gsap && window.hxWrite) {
    const lines = $$('.pp-h1-l');
    hxWrite.park(lines);
    gsap.timeline({ delay: 0.3 }).add(hxWrite(lines))
      .from('.pp-lead, .pp-hero .pl-btns, .pp-hero .pp-kick', { opacity: 0, y: 18, duration: 0.9, ease: 'expo.out', stagger: 0.08 }, 0.3);
  }
  const seen = new IntersectionObserver((list) => list.forEach((en) => {
    if (!en.isIntersecting) return;
    en.target.classList.add('is-in');
    seen.unobserve(en.target);
  }), { rootMargin: '0px 0px -14% 0px' });
  $$('.pp-start-head, .pp-st, .pp-plan-head, .pp-plan-app, .pp-why-head, .pp-chart, .pp-vorteile li, .pp-preise, .pl-end-in').forEach((el) => seen.observe(el));

  // the foam film plays only while you can see it
  const vid = $('.pp-st-video video');
  if (vid && !reduced) {
    new IntersectionObserver(([en]) => {
      if (en.isIntersecting) { vid.preload = 'auto'; vid.play().catch(() => {}); } else vid.pause();
    }, { threshold: 0.25 }).observe(vid);
  }

  /* ================================================================ 3 · the planner */
  const dataEl = $('#pp-data');
  if (dataEl) {
    const { plan, cols, wa, waText } = JSON.parse(dataEl.textContent);
    const s = { i: 2, r: 1, g: 1 };
    const ring = $('.pp-ring');
    const ringM = $('.pp-ring-m', ring), ringD = $('.pp-ring-d', ring);
    const MON = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
    const polar = (deg, r) => [150 + r * Math.cos((deg - 90) * Math.PI / 180), 150 + r * Math.sin((deg - 90) * Math.PI / 180)];
    ringM.innerHTML = MON.map((l, i) => {
      const [x1, y1] = polar(i * 30, 108), [x2, y2] = polar(i * 30, 132), [tx, ty] = polar(i * 30 + 15, 146);
      return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/><text x="${tx.toFixed(1)}" y="${(ty + 4).toFixed(1)}">${l}</text>`;
    }).join('');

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
        sp.firstChild.style.transitionDelay = `${i * 0.045}s`;
        sp.firstChild.style.transform = `translateY(${-Number(chars[i])}em)`;
      });
      if (fresh) requestAnimationFrame(() => requestAnimationFrame(set)); else set();
    }

    function show() {
      const p = plan[s.i];
      if (s.r >= p.rows.length) s.r = 0;
      const row = p.rows[s.r];
      $$('.pp-card').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.i === s.i)));
      const rh = $('#pp-rhythm');
      rh.innerHTML = p.rows.map((r, i) => `<button type="button" data-i="${i}" aria-pressed="${i === s.r}">${esc(r.label)}</button>`).join('');
      $$('button', rh).forEach((b) => b.addEventListener('click', () => { s.r = +b.dataset.i; show(); }));
      $$('#pp-size button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.i === s.g)));

      roll($('#pp-preis'), eur(row.prices[s.g]));
      const rundum = /Rundum/.test(p.name);
      $('#pp-unit').textContent = rundum ? row.label : `je Termin · ${row.rhythm} · ${cols[s.g]}`;
      // the year ring: one dot per appointment, the free polish as a star
      const n = row.times;
      $('.pp-ring-n', ring).textContent = n;
      $('.pp-ring-u', ring).textContent = rundum ? 'Termine + Politur' : 'Termine im Jahr';
      ringD.innerHTML = Array.from({ length: n }, (_, i) => {
        const [x, y] = polar((i / n) * 360 + 360 / n / 2, 120);
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${n > 20 ? 5 : 7}" style="transition-delay:${(i * (0.5 / n)).toFixed(3)}s"/>`;
      }).join('') + (rundum ? (() => { const [x, y] = polar(195, 84); return `<path class="pp-star" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(.9)" d="M0-11l3.2 6.6 7.3.9-5.4 5 1.4 7.2L0 15.2l-6.5 3.5 1.4-7.2-5.4-5 7.3-.9z"/>`; })() : '');
      ring.classList.remove('is-drawn'); void ring.getBoundingClientRect();
      requestAnimationFrame(() => ring.classList.add('is-drawn'));
      $('#pp-cta').href = `https://wa.me/${wa}?text=${encodeURIComponent(`${waText} ${p.name}, ${row.label}, ${cols[s.g]}.`)}`;
    }
    $$('.pp-card').forEach((b) => b.addEventListener('click', () => { s.i = +b.dataset.i; s.r = Math.min(s.r, plan[s.i].rows.length - 1); show(); }));
    $$('#pp-size button').forEach((b) => b.addEventListener('click', () => { s.g = +b.dataset.i; show(); }));
    show();
  }

  /* ================================================================ 4 · the shine over a year (a picture, not a measurement) */
  const chart = $('.pp-chart');
  if (chart) {
    const N = 12, TOP = 60, BOT = 300;
    const off = [], on = [], dots = [];
    for (let i = 0; i <= 200; i++) {
      const u = i / 200;
      off.push([u * 1000, TOP + (BOT - TOP) * (1 - Math.exp(-u * 2.6))]);
    }
    for (let k = 0; k < N; k++) {
      for (let j = 0; j <= 16; j++) {
        const u = (k + j / 16) / N;
        on.push([u * 1000, TOP + 58 * (1 - Math.exp(-(j / 16) * 2.6))]);
      }
      if (k < N - 1) { on.push([((k + 1) / N) * 1000, TOP]); dots.push(((k + 1) / N) * 1000); }
    }
    const d = (pts) => `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;
    $('.pp-chart-off', chart).setAttribute('d', d(off));
    $('.pp-chart-on', chart).setAttribute('d', d(on));
    $('.pp-chart-area', chart).setAttribute('d', `${d(on)}L1000 360L0 360Z`);
    $('.pp-chart-dots', chart).innerHTML = dots.map((x, i) => `<circle cx="${x.toFixed(1)}" cy="${TOP}" r="5" style="transition-delay:${(0.4 + i * 0.12).toFixed(2)}s"/>`).join('');
    $$('.pp-chart-off, .pp-chart-on', chart).forEach((p) => { const L = p.getTotalLength(); p.style.setProperty('--len', L); });
  }
})();
