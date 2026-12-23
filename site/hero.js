/* Elité — hero prototype (2026-09-16)
 *
 * GSAP 3.14 + ScrollTrigger: the same library the live site already ships, so this ports to the
 * React Hero.jsx without a new dependency.
 *
 *   1. Navbar      — a straight port of Navbar.jsx (scrolled state, mobile menu, magnetic CTA).
 *   2. Triptych    — three photo columns; one column swaps at a time, left → right → middle → …
 *   3. Van reveal  — the stage is sticky; scrolling raises the van plate until it fills the screen.
 *                    The opening text is gone by the time the van covers 60 % (Manuel's rule).
 *   4. Slogan      — plays once the van has landed, reverses if you scroll back up.
 *   5. Stop        — a scroll that runs down into the landing is held there while the slogan plays.
 *   6. Strip       — section 2: a sideways strip of work photos slides in over the van and travels.
 *   7. Daylight    — section 3: warm white, the three steps in giant type with a photo inside the letters.
 *   8. Detail view — section 4: a work photo beside the spot under a gliding frame, twice as large.
 *   9. Before/after — section 5: one line sweeps across each row of real pairs; then the reviews.
 *  10. Price list   — section 6: the site's own prices, switched by vehicle size.
 */
(() => {
  'use strict';

  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);

  // ⚠ 2026-09-24 (found while moving the packages below the film): <html> carries Tailwind's
  // `scroll-smooth`, so the in-page links glide. But ScrollTrigger re-measures the page by scrolling it,
  // and with scroll-behavior: smooth that scroll glided instead of jumping — every trigger was measured
  // as if the reader stood at the very top. So after ANY refresh away from the top (a package tab, a FAQ
  // row, a window resize) all triggers were off by the whole scroll position and the one-time reveals
  // fired unseen: measured at the packages, 46 simple triggers → 26 left, 17 333 px off. With the glide
  // off while it measures: all 46, within 1 px. So the glide is switched off for exactly one refresh.
  const root = document.documentElement;
  ScrollTrigger.addEventListener('refreshInit', () => { root.style.scrollBehavior = 'auto'; });
  ScrollTrigger.addEventListener('refresh', () => { root.style.scrollBehavior = ''; });

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ⭐ 2026-12-19 — the owner's iPhone rule: NO scroll-driven effects on phones (Manuel, 2026-11-01, on winterschutz:
  // „minimize the scroll effects on the phone … right now you scroll past some stuff"). The pinned van, the sideways
  // strip, the letters sliding in, the before/after sweep, the route that draws to the finger and the film's opening
  // mask need a mouse or a trackpad and room — winter.js's ROOMY test, the same on every page. Everywhere else
  // (`html.hx-calm`) the page is a plain column: the van is its own block under the hero, the strip a column of
  // photos, the film stands open, and each section plays ONCE, on its own clock, when it comes into view
  // (toggleActions 'play none none none', the endstufe.js pattern). Nothing there follows the finger.
  const ROOMY = '(pointer: fine) and (min-width: 700px)';
  const roomy = window.matchMedia(ROOMY);
  const calm = !roomy.matches;
  root.classList.toggle('hx-calm', calm);
  if (roomy.addEventListener) roomy.addEventListener('change', () => location.reload());   // a window dragged across the line
  // a reveal that plays when its element arrives: on a calm page it plays once and stays; on a roomy one it turns back
  const TA = calm ? 'play none none none' : 'play none none reverse';

  // 2026-11-01: the ribbon to the winter package goes by itself after Matthias' last date, so the home page never shows an expired offer
  if (Date.now() > Date.parse('2026-12-20T23:59:59+01:00')) { const ribbon = $('#hx-ribbon'); if (ribbon) ribbon.remove(); }
  // 2026-11-04: the same for everything that carries its own end date — the Winterpaket's card in the hero and its card
  // in the prices (data-until, Vienna time). Removed before anything below measures or animates the page.
  $$('[data-until]').forEach((el) => { if (Date.now() > Date.parse(`${el.dataset.until}T23:59:59+01:00`)) el.remove(); });

  // Where a masked line waits before it rises, as a share of its own height. ⚠ 2026-09-23 (Manuel:
  // „when you click on the site, you can see these white dots where the text is going to be“): it
  // was 115, and at 115 the tops of P, f, k, t and the i/ä dots of „Perfektion trifft / Präzision.“
  // stayed inside the mask as a row of white dots — for the whole font/photo wait on load (up to
  // 3 s) and the first 0.9 s of the intro. The line-height is tighter than the letters, so they stand
  // above their own line box, and the mask reaches .18em below it. Measured on every masked family
  // (letters' box vs the mask's window): the hero headline needs 153, the slogan 147, the section
  // headings 132. 160 clears all of them. Section 2 found the same bug on 2026-09-17 and moved to
  // 150 (hero.css, .hl-line-in) — it was never carried back here. hero.css parks at the same 160.
  // Since the code review of 2026-09-24 section 2 parks at PARK as well: it had kept its own 150,
  // written out five times, when everything else moved to 160 — one number for every masked line now.
  const PARK = 160;

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);

  // hero.css parks the masked lines at translate 160 % (PARK) so nothing flashes before this runs.
  // Since 2026-09-25 every headline is WRITTEN in, letter by letter (write.js, Manuel's pick from
  // lab/text-motion.html): the line itself comes back to its place, its letters are hidden instead,
  // and the mask is opened. PARK is still what the CSS uses until this line has run.
  hxWrite.park('.hx-line-in, .hx-word-in');

  /* ============================================================ 1. navbar (port of Navbar.jsx) */

  const nav = $('#site-nav');
  // Scrolled / top states. Navbar.jsx had a dark pill (bg-obsidian/70, backdrop-blur-xl, all-round
  // border, shadow-xl); Manuel chose a full-width bar, "thinner and way more transparent"
  // (2026-09-16). A light hairline reads as a glass edge on a see-through bar, a dark one as dirt.
  // The lists sit here so Tailwind's content scan generates them.
  const NAV_SCROLLED = ['bg-obsidian/30', 'backdrop-blur-md', 'border-b', 'border-ivory/10'];
  const NAV_TOP = ['bg-transparent', 'border-b', 'border-transparent'];
  // Over section 3's warm white the see-through bar would put ivory links on ivory: the bar
  // turns nearly solid there instead (2026-09-17). Its links stay exactly as they are.
  const NAV_ON_LIGHT = ['bg-obsidian/85', 'backdrop-blur-md', 'border-b', 'border-ivory/10'];
  // …and over section 4's bright photo row (the white van), for the same reason.
  // …and over the hero's own van plate, white since 2026-09-23 (the Mercedes pass): once its top
  // edge reaches the bar, ivory links would sit on ivory. It stays counted for the rest of the
  // hero, while section 2's strip travels over it — a solid bar there reads the same as a
  // see-through one, and being wrong the other way would cost the links.
  const lightGrounds = $$('.hx-van, .hd, .hw-bright, .hb-row, .hr, .hk-in, .hm, .hq, .hf'); // + section 5's sunny photos, its reviews, section 6's ivory cards, sections 7 and 9 and the footer
  let navMode = null;

  function currentNavMode() {
    if (window.scrollY <= 50) return 'top';
    for (const ground of lightGrounds) {
      const r = ground.getBoundingClientRect();
      if (r.top < 56 && r.bottom > 0) return 'light';
    }
    return 'scrolled';
  }
  function updateNav() {
    const mode = currentNavMode();
    if (mode === navMode) return;
    navMode = mode;
    nav.classList.remove(...NAV_SCROLLED, ...NAV_TOP, ...NAV_ON_LIGHT);
    nav.classList.add(...(mode === 'top' ? NAV_TOP : mode === 'light' ? NAV_ON_LIGHT : NAV_SCROLLED));
  }

  const menu = $('#mobile-menu');
  const toggle = $('[data-nav-toggle]');
  let menuOpen = false;
  let menuTl = null;

  function setMenu(open) {
    if (open === menuOpen) return;
    menuOpen = open;
    document.body.style.overflow = open ? 'hidden' : '';
    menu.style.pointerEvents = open ? 'auto' : 'none';
    menu.inert = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
    $('[data-icon="menu"]', toggle).toggleAttribute('hidden', open); // an <svg> has no .hidden property — the attribute is what hides it
    $('[data-icon="x"]', toggle).toggleAttribute('hidden', !open);

    if (open) {
      const items = $$('.menu-item', menu);
      menuTl = gsap.timeline();
      // Circle grows from the menu button: 2.5rem from the right, 1.75rem down (the bar is 56px on phones).
      menuTl.fromTo(menu,
        { clipPath: 'circle(0% at calc(100% - 2.5rem) 1.75rem)' },
        { clipPath: 'circle(150% at calc(100% - 2.5rem) 1.75rem)', duration: 0.7, ease: 'power4.inOut' });
      menuTl.fromTo(items,
        { y: 40, opacity: 0, scale: 0.95, filter: 'blur(8px)' },
        { y: 0, opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.5, stagger: 0.08, ease: 'power3.out' },
        '-=0.3');
    } else if (menuTl) {
      menuTl.timeScale(1.5).reverse();
    }
  }

  /* 2026-12-19 (review): the toggle says what it does and whether the menu is open, the closed menu is inert (out of the tab order), Escape closes it. */
  menu.inert = true;
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', 'mobile-menu');
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOpen) { setMenu(false); toggle.focus(); } });
  toggle.addEventListener('click', () => setMenu(!menuOpen));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  $('[data-nav-home]').addEventListener('click', () => {
    setMenu(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  // „Home" in the bar and in the phone menu (2026-10-02) does what the logo does. It leaves no #hero in the
  // address and takes an older #preise out of it — a reload would otherwise jump back down to the prices.
  $$('a[href="#hero"]').forEach((link) => link.addEventListener('click', (ev) => {
    ev.preventDefault();
    setMenu(false);
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }));
  window.addEventListener('scroll', () => {
    updateNav();
    if (menuOpen) setMenu(false);
  }, { passive: true });
  updateNav();

  // Magnetic buttons — port of useMagneticGlobal() in App.jsx.
  if (!('ontouchstart' in window)) {
    document.addEventListener('mousemove', (e) => {
      const el = e.target.closest && e.target.closest('.btn-magnetic');
      if (!el) return;
      const r = el.getBoundingClientRect();
      gsap.to(el, {
        x: (e.clientX - (r.left + r.width / 2)) * 0.25,
        y: (e.clientY - (r.top + r.height / 2)) * 0.25,
        duration: 0.3,
        ease: 'power2.out',
      });
    });
    document.addEventListener('mouseout', (e) => {
      if (e.target.classList && e.target.classList.contains('btn-magnetic')) {
        gsap.to(e.target, { x: 0, y: 0, duration: 0.5, ease: 'elastic.out(1, 0.3)' });
      }
    });
  }

  /* ============================================================ 2. triptych slideshow */

  // Phones show ONE photo at a time, full screen (Manuel, 2026-10-02: „on the phone lets use only one
  // pic at a time not three" — a third of a phone screen is a 130 px slice). Every photo moves into the
  // left column in the order it is picked (left 1, middle 1, right 1, left 2, …) and that column takes
  // the whole width (.hx-tri--one in hero.css). Decided once, at load: a class, not a media query, so a
  // phone turned sideways keeps its one photo and a narrowed desktop window keeps its three columns.
  //
  // The phone may have its OWN photos (same day: „can I also pick different images for the phone and only
  // the phone?"): then the page carries a fourth panel, data-panel="phone", and a phone uses that one
  // instead. Every hero photo is loading="lazy" in that case, and the set this device does not use stays
  // in a display:none panel (hero.css) — a lazy image that is never laid out is never downloaded.
  const onePhoto = window.matchMedia('(max-width: 699px)').matches;
  const triEl = $('.hx-tri');
  const ownPhone = onePhoto && $$('.hx-panel[data-panel="phone"] .hx-slide').length > 0;
  if (onePhoto && !ownPhone) {
    const cols = ['left', 'middle', 'right'].map((name) => $$(`.hx-panel[data-panel="${name}"] .hx-slide`));
    const home = $('.hx-panel[data-panel="left"]');
    for (let i = 0; i < Math.max(...cols.map((c) => c.length)); i += 1) {
      cols.forEach((c) => { if (c[i]) home.appendChild(c[i]); });
    }
  }
  // the decision holds from here on, whatever the window does (hero.css keys the panels on these)
  triEl.classList.add(onePhoto ? 'hx-tri--one' : 'hx-tri--three');
  if (ownPhone) triEl.classList.add('hx-tri--own');

  const ORDER = onePhoto ? [ownPhone ? 'phone' : 'left'] : ['left', 'right', 'middle'];
  // the photos of the set in use load now, whether the browser's lazy loading reaches a hidden slide or not
  ORDER.forEach((name) => $$(`.hx-panel[data-panel="${name}"] img`).forEach((img) => { img.loading = 'eager'; }));
  // Measured on frame strips (2026-09-16): with expo.inOut the edge crossed the column in
  // ~0.35 s and the screen then sat still for ~1.3 s — a snap and a pause, not a flow.
  // power3.inOut still left ~0.8 s of stillness per beat. power2.inOut spreads the travel over
  // ~70 % of the wipe, and starting the next column during the last one's slow tail leaves no
  // stretch where nothing moves.
  // Manuel, 2026-09-16, on 1.8 s / 1.25 s: "a tiny bit slower, but really just a little" → +14 %.
  const WIPE = 2.05;   // seconds one swap takes
  const STEP = 1.42;   // seconds between swap starts (overlaps the slow tail of the last swap)
  const EASE = 'power2.inOut';
  // A photo stays as long on a phone as in a column: three beats between its own swaps.
  const BEAT = onePhoto ? STEP * 3 : STEP;
  const SETTLE = STEP * 3 + WIPE; // a photo zooms out for its whole time on screen

  const panels = {};
  $$('.hx-panel').forEach((el) => {
    if (!ORDER.includes(el.dataset.panel)) return;
    panels[el.dataset.panel] = {
      idx: -1,
      busy: false,
      slides: $$('.hx-slide', el).map((s) => ({
        el: s,
        inner: $('.hx-slide-in', s),
        img: $('img, video', s), // 2026-12-09: a slide may hold a short silent film instead of a photo
        shade: $('.hx-slide-shade', s),
      })),
    };
  });

  // > 1, not > 0: a phone's stand-in for middle-1 / right-1 is a 1-pixel image (2026-10-18, apply.cjs)
  const ready = (img) => (img.tagName === 'VIDEO' ? img.readyState >= 3 : img.complete && img.naturalWidth > 1);

  // ⭐ 2026-10-18 — speed fix 2 (Manuel: „Make all the Elité speed fixes"; plan: Agency-web/design/
  // elite-speed-2026-10-17/SPEED-PLAN.md). Only the first photo of each column comes with the page; the others
  // wait with their address in data-srcset / data-src (lab/hero-picker/apply.cjs). prime() hands it over, one
  // photo ahead of the slideshow: swap() primes the photo after the one it brings in, so each has a whole beat
  // (4.26 s) to arrive, and loop() still never swaps to a photo that is not there.
  function prime(img) {
    if (!img) return;
    // 2026-12-09: a film loads one beat ahead, like a photo, and waits paused until its slide comes in
    if (img.tagName === 'VIDEO') { if (img.preload !== 'auto') { img.preload = 'auto'; img.load(); } return; }
    let held = false;
    const pic = img.parentElement;
    if (pic && pic.tagName === 'PICTURE') pic.querySelectorAll('source[data-hold]').forEach((el) => { el.remove(); held = true; });
    if (img.dataset.srcset) { img.srcset = img.dataset.srcset; delete img.dataset.srcset; }
    else if (held && img.getAttribute('srcset')) img.srcset = img.getAttribute('srcset'); // pick again, without the stand-in
    if (img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; }
    if (img.decode) img.decode().catch(() => {});
  }

  // One swap: the new photo wipes up from the bottom edge while rising a little inside its own
  // mask; the old photo is pushed up and dimmed underneath. The zoom is a separate, longer tween
  // (1.16 → 1 over the photo's whole time on screen), so the image never stops moving — a
  // second tween starting when the wipe ends would put a visible hitch in the zoom.
  function swap(panel, delay = 0, to = null) {
    const cur = panel.idx >= 0 ? panel.slides[panel.idx] : null;
    const nextIdx = to ?? (panel.idx + 1) % panel.slides.length; // 2026-12-10: the conductor (below) names the slide
    const next = panel.slides[nextIdx];
    panel.busy = true;
    prime(next.img); // normally done a beat ago — a no-op then
    prime(panel.slides[(nextIdx + 1) % panel.slides.length].img); // the one after: one photo ahead

    gsap.killTweensOf(next.inner);
    gsap.set(next.el, { visibility: 'visible', zIndex: 2, yPercent: 100 });
    gsap.set(next.inner, { yPercent: -76, scale: 1.16 });
    gsap.set(next.shade, { opacity: 0 });
    if (cur) gsap.set(cur.el, { zIndex: 1 });
    // 2026-12-09: a film plays once, from the start, and holds its column until it is nearly over (see loop())
    // a photo, too, holds its column for its usual three beats, so the other columns never speed up while a film runs
    panel.film = false;
    panel.until = performance.now() + (STEP * 3 - 0.05) * 1000 + delay * 1000;
    if (next.img.tagName === 'VIDEO') {
      panel.film = true;
      const v = next.img;
      v.currentTime = 0;
      v.play().catch(() => {});
      const dur = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 6;
      const start = performance.now();
      panel.until = start + Math.max(0, dur - FILM_LEAD) * 1000;
      // 2026-12-09: on a phone the van film's length is often not known yet when it comes in, and the 6 s guess
      // cut the 14.7 s film at 7 s (Manuel: „plays almost full - on the phone the same"). Correct it once known.
      if (!(v.duration > 0)) {
        v.addEventListener('loadedmetadata', () => {
          if (panel.slides[nextIdx].img === v && panel.film) panel.until = start + Math.max(0, v.duration - FILM_LEAD) * 1000;
        }, { once: true });
      }
    }

    const tl = gsap.timeline({
      delay,
      defaults: { duration: WIPE, ease: EASE },
      onComplete() {
        if (cur) {
          gsap.killTweensOf(cur.inner);
          gsap.set(cur.el, { visibility: 'hidden', zIndex: 0, yPercent: 0 });
          gsap.set(cur.inner, { yPercent: 0, scale: 1 });
          gsap.set(cur.shade, { opacity: 0 });
          if (cur.img.tagName === 'VIDEO') cur.img.pause();
        }
        panel.idx = nextIdx;
        panel.busy = false;
      },
    });
    tl.to(next.el, { yPercent: 0 }, 0)
      .to(next.inner, { yPercent: 0 }, 0);
    if (cur) {
      tl.to(cur.inner, { yPercent: -24 }, 0)
        .to(cur.shade, { opacity: 0.6 }, 0);
    }
    gsap.to(next.inner, { scale: 1, duration: SETTLE, ease: 'power2.out', delay });
    return tl;
  }

  let turn = 0;
  let triCovered = false;

  // 2026-12-09, Manuel: „find a solution with how long the videos last so the animations that change still look
  // clean and random enough but the videos can stay longer than the images". A column showing a film is HELD
  // until the film is FILM_LEAD seconds from its end (the wipe then carries it out while it finishes). The beat
  // never stops: on a held column's turn the next free column swaps instead, so the rhythm stays even and the
  // order of columns shifts every time a film runs — it reads as random, not as a pattern. When every column
  // is held (or on a phone, the one), the loop looks again every 0.25 s and swaps the moment one frees up.
  const FILM_LEAD = WIPE * 0.45; // the film ends while the next slide covers it (the old one dims as it goes)
  const held = (panel) => panel.until && performance.now() < panel.until;

  /* ⭐ 2026-12-10 — THE CONDUCTOR (three columns only). Manuel: „sometimes there are 3 images at the same time
     sometime there are 3 videos … should be harmonized more like always one video playing or max 2 for a short
     time. you have to calculate in the time it takes the videos/images to change". Before this, every column ran
     its own fixed list, so films met by chance. Now:
       · the films leave the columns' lists and form ONE queue, dealt round the columns (left → right → middle),
         so two films in a row never land in the same column;
       · exactly one film is the „lead". Its column pushes it out FILM_LEAD before its end, and the next film
         starts its push-up FILM_GAP after that — so two films share the screen only during one push-up and the
         screen is never without a film (measured 2026-12-10, 75 s: one film 92 %, two 8 %, never none or three);
       · photos keep the even beat in the columns that hold no film; a column whose film is coming within three
         beats gets no new photo first (it would be covered again after a second).
     The phone (one column) keeps the plain loop below. */
  const conductor = ORDER.length > 1;
  const films = [];
  if (conductor) {
    const perCol = ORDER.map((name) => {
      const p = panels[name];
      p.photos = p.slides.map((sl, i) => i).filter((i) => p.slides[i].img.tagName !== 'VIDEO');
      p.photoAt = -1;
      return p.slides.map((sl, i) => i).filter((i) => p.slides[i].img.tagName === 'VIDEO').map((i) => ({ panel: p, i }));
    });
    for (let r = 0; r < Math.max(...perCol.map((c) => c.length)); r += 1) perCol.forEach((c) => { if (c[r]) films.push(c[r]); });
  }
  let fq = 0;          // next film in the queue
  let lead = null;     // the panel whose film is the one playing longest
  let photoAt = 0;     // when the next photo swap may happen
  let exitAt = 0;      // when the last film began to leave
  /* 2026-12-10, measured: starting the next film one beat BEFORE the lead left put two films on screen 46 % of
     the time (films are 5–7 s; the overlap was ~3.5 s each). It now starts FILM_GAP after the lead begins to
     slide out: the old one is still on its way up and dimming, so the screen is never without a film, and the
     two share it only for that one push-up. */
  const FILM_GAP = 0.6;
  const nextPhoto = (p) => p.photos[(p.photoAt + 1) % p.photos.length];

  function bringFilm() {
    const f = films[fq % films.length];
    fq += 1;
    swap(f.panel, 0, f.i);
    lead = f.panel;
    prime(films[fq % films.length].panel.slides[films[fq % films.length].i].img); // the next one loads now
  }

  function conduct() {
    const now = performance.now();
    const f = films[fq % films.length];
    const nextVid = f.panel.slides[f.i].img;
    let wait = 0.25;
    if (!triCovered) {
      // 1. the film whose time is up leaves: its column gets its next photo
      ORDER.map((n) => panels[n]).forEach((p) => {
        if (p.film && !p.busy && p.until <= now && ready(p.slides[nextPhoto(p)].img)) {
          p.photoAt = (p.photoAt + 1) % p.photos.length;
          swap(p, 0, p.photos[p.photoAt]);
          if (lead === p) exitAt = now;
        }
      });
      // 2. the next film comes in one beat before the lead leaves (or at once, if no film is up)
      const due = lead && lead.film ? lead.until + FILM_GAP * 1000 : exitAt + FILM_GAP * 1000;
      if (now >= due && !f.panel.busy && !f.panel.film && ready(nextVid)) bringFilm();
      else if (!ready(nextVid)) prime(nextVid);
      // 3. photos keep the beat in the free columns
      if (now >= photoAt) {
        const soon = (lead && lead.film ? lead.until + FILM_GAP * 1000 : exitAt + FILM_GAP * 1000) - now < STEP * 3000;
        const free = ORDER.map((n) => panels[n]).filter((p) => !p.busy && !p.film && !held(p) && !(soon && p === f.panel));
        for (let k = 0; k < ORDER.length; k += 1) {
          const p = panels[ORDER[(turn + k) % ORDER.length]];
          if (!free.includes(p)) continue;
          const nx = p.slides[nextPhoto(p)].img;
          if (!ready(nx)) { prime(nx); continue; }
          p.photoAt = (p.photoAt + 1) % p.photos.length;
          swap(p, 0, p.photos[p.photoAt]);
          turn += k + 1;
          photoAt = now + STEP * 1000;
          break;
        }
      }
    }
    gsap.delayedCall(wait, conduct);
  }

  function loop() {
    if (conductor) return conduct();
    const now = performance.now();
    const list = ORDER.map((name) => panels[name]);
    // a film that has reached its end goes first, so it is never left standing on its last frame
    let pick = list.find((p) => p.film && !held(p));
    let k = pick ? -1 : 0;
    if (!pick) for (; k < list.length; k += 1) { const p = list[(turn + k) % list.length]; if (!held(p)) { pick = p; break; } }
    let swapped = false;
    if (pick) {
      const next = pick.slides[(pick.idx + 1) % pick.slides.length];
      // Nothing to see while the van covers the columns; and never swap to a photo that has not
      // arrived — retry the same column next beat instead of skipping it.
      if (!triCovered && !pick.busy && ready(next.img)) {
        swap(pick);
        swapped = true;
        if (k >= 0) turn += k + 1;
      } else prime(next.img);
    }
    // next look: a full beat after a swap — but sooner if a film is due to leave, or as soon as any column frees
    const due = list.filter((p) => p.until > now).map((p) => (p.until - now) / 1000);
    const films = list.filter((p) => p.film && p.until > now).map((p) => (p.until - now) / 1000);
    let wait = swapped ? BEAT : (due.length ? Math.min(...due) : BEAT);
    if (films.length) wait = Math.min(wait, Math.min(...films));
    gsap.delayedCall(Math.max(0.05, wait + 0.02), loop);
  }

  /* ============================================================ 3. van reveal on scroll */

  const hero = $('#hero');
  const tri = $('.hx-tri');
  const triDim = $('.hx-tri-dim');
  const van = $('.hx-van');
  const vanImg = $('.hx-van-img');
  const vanScrim = $('.hx-van-scrim');
  const copyMain = $('.hx-copy-main');
  const copySide = $('.hx-copy-side');
  const copyLede = $('.hx-lede-wrap');   // experiment 2026-09-19: the sentence under the headline
  const winterCard = $('.hx-winter-wrap'); // 2026-11-04: the Winterpaket's card (gone after its date — see the top)
  // calm (the iPhone rule, top of the file): the van does not rise over the hero — it is its own block right under it,
  // still inside #hero, so the landmark and the in-page links stay as they were (hero.css, html.hx-calm)
  if (calm && van) hero.appendChild(van);

  // ⭐ 2026-10-18 — speed fix 2: the van photo waits below the screen (data-srcset in index.html: it is parked at
  // translate(0, 100%) until the visitor scrolls, yet it used to download first thing). It comes on the first
  // scroll, or when the intro starts (boot), whichever is first.
  // A scroll means the visitor is on the way to the van: then it goes first (fetchPriority high). The re-check of
  // 2026-10-18 measured, on a 1.6 Mbit/s line, a desktop van frame still empty for seconds after an early scroll —
  // it was sharing the line with the next three slides. (Today's site on that line: the van not in after 6.5 s.)
  let vanPrimed = false;
  function primeVan(e) {
    const img = $('img', vanImg);
    if (!img) return;
    if (e && e.type === 'scroll') img.fetchPriority = 'high';
    if (vanPrimed) return;
    vanPrimed = true;
    $$('source[data-srcset]', vanImg).forEach((s) => { s.srcset = s.dataset.srcset; delete s.dataset.srcset; });
    if (img.dataset.srcset) { img.srcset = img.dataset.srcset; delete img.dataset.srcset; }
    if (img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; }
  }
  window.addEventListener('scroll', primeVan, { once: true, passive: true });

  let landAt = 0.85;
  function measure() {
    const cs = getComputedStyle(hero);
    const rise = parseFloat(cs.getPropertyValue('--hx-rise'));
    const hold = parseFloat(cs.getPropertyValue('--hx-hold'));
    if (rise > 0 && hold >= 0) landAt = rise / (rise + hold);
  }

  // Scroll-linked, so no time easing — just a soft landing on the last stretch.
  const landEase = (t) => 1 - Math.pow(1 - t, 1.9);

  function fade(el, opacity, lift) {
    el.style.opacity = opacity.toFixed(3);
    el.style.transform = `translate3d(0, ${(-lift).toFixed(1)}px, 0)`;
    el.style.visibility = opacity <= 0.002 ? 'hidden' : '';
  }

  let landed = false;

  function render(progress, dir = 0) {
    const r = clamp01(progress / landAt);
    const cover = reduced ? r : landEase(r); // share of the screen the van covers
    const rest = 1 - cover;

    van.style.transform = `translate3d(0, ${(rest * 100).toFixed(3)}%, 0)`;
    vanImg.style.transform = `translate3d(0, ${(-rest * 16).toFixed(3)}%, 0) scale(${(1 + rest * 0.14).toFixed(4)})`;
    vanScrim.style.opacity = (rest * 0.6).toFixed(3);

    tri.style.transform = `translate3d(0, ${(-cover * 12).toFixed(3)}vh, 0)`;
    triDim.style.opacity = (cover * 0.65).toFixed(3);

    // Fully covered: stop drawing the columns (opacity, not visibility — GSAP sets the current
    // slides to visibility:visible inline, and a visible child shows through a hidden parent).
    const covered = cover > 0.998;
    if (covered !== triCovered) {
      triCovered = covered;
      tri.style.opacity = covered ? '0' : '';
    }

    // The rule: the opening text is gone by the time the van covers 60 % of the screen.
    // The small print leaves first — the van's edge reaches it sooner, and half-faded body
    // copy over the white van read as a smudge on the frame strip.
    const lift = cover * 110;
    fade(copyMain, 1 - clamp01(cover / 0.6), lift);
    fade(copySide, 1 - clamp01(cover / 0.3), lift);
    // the small sentence under the headline sits lowest, so the van reaches it first: it leaves on
    // the small print's clock, not the headline's (no own lift — it already rides copyMain's)
    if (copyLede) fade(copyLede, 1 - clamp01(cover / 0.3), 0);
    // the winter card stands lowest of all and lies ABOVE the van (design.css says why), so it must be gone before the
    // van's white edge has climbed far into it: it leaves on twice the small print's speed (the edge reaches its foot at
    // a cover of about .06 on a 1440 × 900 screen; by .15 the card has gone)
    if (winterCard) fade(winterCard, 1 - clamp01(cover / 0.15), lift);

    if (!landed && r >= 0.999) {
      landed = true;
      showSlogan();
      if (dir > 0) startHold(); // only a scroll going down is caught; a refresh never is
    } else if (landed && r < 0.965) {
      landed = false;
      hideSlogan();
    }
  }

  /* ============================================================ 4. slogan */

  const vanCopy = $('.hx-van-copy');
  const slogan = gsap.timeline({
    paused: true,
    onReverseComplete: () => { vanCopy.style.visibility = 'hidden'; },
  });
  slogan
    .fromTo('.hx-van-floor', { opacity: 0 }, { opacity: 1, duration: 1.2, ease: 'power2.out' }, 0)
    .add(hxWrite('.hx-word-in'), 0.1)
    // Apple's rise: 30px, the move done at ~78 % while the opacity finishes (measured 2026-09-16).
    .fromTo('.hx-van-side > *', { y: 30 }, { y: 0, duration: 0.735, ease: 'power1.inOut', stagger: 0.08 }, 0.5)
    .fromTo('.hx-van-side > *', { opacity: 0 }, { opacity: 1, duration: 0.94, ease: 'power1.inOut', stagger: 0.08 }, 0.5);

  function showSlogan() {
    warmStrip();
    vanCopy.style.visibility = 'visible';
    if (reduced) slogan.progress(1);
    else slogan.timeScale(1).play();
  }
  function hideSlogan() {
    if (reduced) {
      slogan.progress(0);
      vanCopy.style.visibility = 'hidden';
    } else {
      slogan.timeScale(2.2).reverse();
    }
  }

  // EXPERIMENT 2026-09-19 — „Perfektion trifft / Präzision." Manuel: the upper line "a line smaller
  // above and almost as long as the lower word". So both lines are measured at a probe size and set:
  // „Präzision." fills the text column (capped, and never taller than the screen allows), „Perfektion
  // trifft" gets whatever size makes it TOP_RATIO of that width. Inter's optical-size axis is at its
  // display cut above 32 px, so width scales linearly with size there — one probe is exact.
  const heroTitle = $('.hx-title--duo');
  const TOP_RATIO = 0.92;   // "almost as long"
  /* 2026-09-23, Manuel: „can we try to make this whole thig a little smaller". The headline filled
     94 % of the text column and was capped at 210 px — 196 px tall at 1440, 210 at 1920. Both knobs
     come down by about a sixth; the block keeps its proportions, it just stops shouting. */
  const BIG_FILL = 0.79;    // share of the text column „Präzision." may take (was .94)
  const BIG_CAP = 176;      // px (was 210 — the slogan's own cap is 180)
  function fitHero() {
    if (!heroTitle) return;
    const [top, big] = $$('.hx-line', heroTitle);
    const topIn = $('.hx-line-in', top);
    const bigIn = $('.hx-line-in', big);
    const probe = 100;
    top.style.fontSize = `${probe}px`;
    big.style.fontSize = `${probe}px`;
    const wTop = topIn.getBoundingClientRect().width;
    const wBig = bigIn.getBoundingClientRect().width;
    if (!wTop || !wBig) { top.style.fontSize = ''; big.style.fontSize = ''; return; }
    const col = copyMain.clientWidth;
    // height guard: the whole block (both lines ≈ 1.5 × the big size, plus label and sentence) stays
    // within about half of a short landscape screen
    const byHeight = (window.innerHeight * 0.5 - 120) / 1.35;
    const sBig = Math.max(36, Math.min((probe * col * BIG_FILL) / wBig, BIG_CAP, byHeight));
    let sTop = (sBig * wBig * TOP_RATIO) / wTop;
    big.style.fontSize = `${sBig.toFixed(2)}px`;
    top.style.fontSize = `${sTop.toFixed(2)}px`;
    // Second pass, measured at the real sizes: glyph advances are rounded per size, so the 100 px probe
    // lands about 2 % off (measured 0.90 for 0.92). One correction brings it onto the ratio.
    const realBig = bigIn.getBoundingClientRect().width;
    const realTop = topIn.getBoundingClientRect().width;
    if (realBig && realTop) {
      sTop *= (realBig * TOP_RATIO) / realTop;
      top.style.fontSize = `${sTop.toFixed(2)}px`;
    }
    spaceHero(top, topIn, big, bigIn, sTop);
  }

  // Optical spacing. Two different fonts at two sizes on one line-height leave gaps that depend on each
  // font's ascenders, not on the design (a serif italic's k and f reach far higher than Inter's). So the
  // INK is measured — canvas measureText gives each line's real ascent/descent — and the two gaps are set
  // in pixels: label → top of the first line's letters, bottom of the first line → top of „Präzision.".
  // Positions come from the line wrappers and offsetHeight, never from the words themselves: during the
  // intro those are still translated PARK % down inside their masks.
  const inkCtx = document.createElement('canvas').getContext('2d');
  function inkOf(line, inner) {
    const cs = getComputedStyle(line);
    inkCtx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const text = cs.textTransform === 'uppercase' ? inner.textContent.toUpperCase() : inner.textContent;
    const m = inkCtx.measureText(text);
    const lh = parseFloat(cs.lineHeight);
    const pad = parseFloat(cs.paddingTop);
    // inline-block, vertical-align top, one text line: its box starts at the padding edge and is lh tall;
    // the baseline sits where the font's own ascent lands inside that box
    const half = (lh - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2;
    const baseline = line.getBoundingClientRect().top + pad + half + m.fontBoundingBoxAscent;
    return { top: baseline - m.actualBoundingBoxAscent, bottom: baseline + m.actualBoundingBoxDescent };
  }
  function spaceHero(top, topIn, big, bigIn, sTop) {
    const label = $('.hx-label--ruled', copyMain);
    if (!label || !inkCtx.measureText('x').fontBoundingBoxAscent) return;
    heroTitle.style.marginTop = '';
    big.style.marginTop = '';
    const gapLabel = Math.max(14, Math.min(28, sTop * 0.16)); // label → first line's letters
    const gapLines = Math.max(8, sTop * 0.2);                  // first line → „Präzision."
    // label: its untransformed bottom = the head's top + its own height (it is the head's first child)
    const labelBottom = $('.hx-head', copyMain).getBoundingClientRect().top + label.offsetHeight;
    let a = inkOf(top, topIn);
    const mt = parseFloat(getComputedStyle(heroTitle).marginTop);
    heroTitle.style.marginTop = `${(mt + gapLabel - (a.top - labelBottom)).toFixed(1)}px`;
    a = inkOf(top, topIn);
    const b = inkOf(big, bigIn);
    const mb = parseFloat(getComputedStyle(big).marginTop);
    big.style.marginTop = `${(mb + gapLines - (b.top - a.bottom)).toFixed(1)}px`;
  }

  // Wide screens: size the slogan to fill its column (it shares the row with the small print on
  // the right, exactly like the opening headline), capped so it never outgrows the van.
  const sloganEl = $('.hx-slogan');
  const sloganCol = $('.hx-van-main');
  // 2026-09-24: a phone held sideways sets the words side by side as well (hero.css, „a phone held
  // sideways"), so its slogan is fitted to its column the same way — before, it was one 89–111 px block
  // stacked over the sentence, too tall for the picture
  const sideways = window.matchMedia('(orientation: landscape) and (max-height: 500px)');
  function fitSlogan() {
    sloganEl.style.fontSize = '';
    if (window.innerWidth < 1024 && !sideways.matches) return;
    const probe = 100;
    sloganEl.style.fontSize = `${probe}px`;
    const width = sloganEl.getBoundingClientRect().width; // inline-flex: shrink-wraps the words
    if (!width) return;
    const size = Math.min(180, (probe * sloganCol.clientWidth * 0.95) / width);
    sloganEl.style.fontSize = `${size.toFixed(2)}px`;
  }

  /* ============================================================ 5. the stop on the slogan */

  // Manuel, 2026-09-17: a fast scroll ran straight past „Sorgfalt fährt vor." before the words could
  // be read. So a scroll that runs DOWN into the landing is caught on the landed van and held there
  // while the slogan plays — only going down, only for HOLD_MS, and any move back up ends it at once.
  // Behind the landing sits the still --hx-hold zone, so putting an overshoot back is invisible.
  const HOLD_MS = 1600; // the words and the small print have all arrived by ~1.5 s (timeline above; the van label left it on 2026-09-23)
  const DOWN_KEYS = ['ArrowDown', 'PageDown', 'End', ' ', 'Spacebar'];
  const UP_KEYS = ['ArrowUp', 'PageUp', 'Home'];

  let landY = 0;      // scroll position where the van has fully landed — set on every refresh
  let holding = false;
  let holdTimer = 0;
  let touchY = null;
  let jumpUntil = 0;  // an in-page link is jumping; never catch that in the landing hold
  // Anchors whose landing is not simply the section's top (#philosophy lands mid-strip) register it here,
  // so the in-page link and an arrival from another page (index.html#…) land in the same place.
  const anchorTop = {};

  function toLanding() {
    // 'instant': <html> carries scroll-smooth, and a smooth correction would visibly glide back.
    if (window.scrollY > landY + 1) window.scrollTo({ top: landY, behavior: 'instant' });
  }

  function onHoldWheel(e) {
    if (e.deltaY < 0) endHold();
    else if (e.deltaY > 0) e.preventDefault();
  }
  function onHoldTouchStart(e) {
    touchY = e.touches[0].clientY;
  }
  function onHoldTouchMove(e) {
    const y = e.touches[0].clientY;
    const dy = touchY === null ? 0 : y - touchY; // a finger moving up (dy < 0) scrolls the page down
    touchY = y;
    if (dy > 0) endHold();
    else if (e.cancelable) e.preventDefault(); // a drag already scrolling cannot be cancelled; the scroll listener puts it back
  }
  function onHoldKey(e) {
    if (UP_KEYS.includes(e.key) || (e.key === ' ' && e.shiftKey)) endHold();
    else if (DOWN_KEYS.includes(e.key)) e.preventDefault();
  }

  function startHold() {
    if (performance.now() < jumpUntil) return;
    if (window.scrollY - landY > window.innerHeight * 0.6) return; // a jump landed far below: let it
    clearTimeout(holdTimer);
    if (!holding) {
      holding = true;
      touchY = null;
      // Blocking listeners exist only during the stop, so the rest of the page scrolls on the fast path.
      window.addEventListener('wheel', onHoldWheel, { passive: false });
      window.addEventListener('touchstart', onHoldTouchStart, { passive: true });
      window.addEventListener('touchmove', onHoldTouchMove, { passive: false });
      window.addEventListener('keydown', onHoldKey);
    }
    toLanding();
    holdTimer = setTimeout(endHold, HOLD_MS);
  }

  function endHold() {
    if (!holding) return;
    holding = false;
    clearTimeout(holdTimer);
    window.removeEventListener('wheel', onHoldWheel, { passive: false });
    window.removeEventListener('touchstart', onHoldTouchStart, { passive: true });
    window.removeEventListener('touchmove', onHoldTouchMove, { passive: false });
    window.removeEventListener('keydown', onHoldKey);
  }

  // Whatever still moves the page during the stop — a smooth wheel scroll already under way, touch
  // momentum, the scrollbar — goes back to the landing; going above the landing ends the stop.
  window.addEventListener('scroll', () => {
    if (!holding) return;
    if (window.scrollY < landY - 2) endHold();
    else toLanding();
  }, { passive: true });

  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', () => {
    endHold();
    jumpUntil = performance.now() + 2000;
  }));

  /* ============================================================ 6. section 2 · the strip (#philosophy) */

  // Manuel picked idea 1 of three (2026-09-17): the page holds, a strip of work photos slides
  // sideways with a giant „Keine …" line between them, and the last photo opens to full screen.
  // One scroll progress p (0 → 1, smoothed by scrub) drives five stretches:
  //   in      the strip slides in from the right over the landed van (the hero is still pinned)
  //   dwell   it rests while the claim turns — „Waschstraßen waschen Autos." steps back
  //   travel  it moves sideways; every picture drifts against the move and settles from a zoom
  //   grow    the last frame opens leftwards to full screen
  //   end     it rests on the closing sentence
  //   cover   it stays pinned one more screen while section 3's white rises over it (and darkens)
  // 2026-09-24, Manuel: „remove the text completly - when you scroll the pics start". The claim panel is
  // gone (markup in _archive/2026-09-24-section2-claim/), so the strip opens with the photos and there
  // is nothing to rest on: without the panel `dwell` is 0 and the claim's two timelines are not built.
  // Put the panel back and all three come back by themselves.
  const stripEl = $('#philosophy');
  const stripStage = $('.hl-stage');
  const track = $('.hl-track');
  const claim = $('.hl-head', track);
  const heroStage = $('.hx-stage');
  const stageDim = $('.hx-stage-dim');
  const stripDim = $('.hl-dim');
  const growLayer = $('.hl-grow');
  const lastPanel = $('.hl-last');
  const lastImg = $('.hl-grow .hl-img');
  const stripImgs = $$('.hl img');

  // The photos wait; once the van lands they are one scroll away, so fetch them then.
  // ⭐ 2026-10-18 — speed fix 4: „lazy" alone did not make them wait — the strip is pulled up under the hero
  // (hero.css), so the browser fetched all of them at load (334 KB before the first line on a phone). Their
  // address now sits in data-srcset / data-src (index.html) and only this hands it over: when the van lands, or
  // 6 s into the intro (boot), whichever is first. Superseded (rule 2): ~~img.loading = 'eager' alone~~.
  let stripWarm = false;
  function warmStrip() {
    if (stripWarm) return;
    stripWarm = true;
    stripImgs.forEach((img) => {
      if (img.offsetParent === null && !img.closest('.hl-grow')) return; // phone-only picture on a desktop
      img.loading = calm ? 'lazy' : 'eager';   // calm: a column of photos the reader scrolls to, so each loads as it nears
      if (img.dataset.srcset) { img.srcset = img.dataset.srcset; delete img.dataset.srcset; }
      if (img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; }
    });
  }

  // 2026-12-09: two of the tall photos are films now (Manuel: „i think here would some videos also look great").
  // Same rule as the gallery films: they load and play only while on screen; reduced motion keeps the poster.
  const stripFilms = $$('.hl-film');
  if (stripFilms.length && !reduced && 'IntersectionObserver' in window) {
    const fio = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting }) => {
      if (isIntersecting) { if (v.preload !== 'auto') { v.preload = 'auto'; v.load(); } v.play().catch(() => {}); }
      else v.pause();
    }), { rootMargin: '0px 200px', threshold: 0.05 });
    stripFilms.forEach((v) => fio.observe(v));
  }

  const frames = $$('.hl-panel', track).map((el) => ({
    el,
    imgs: $$('.hl-img', el).filter((img) => !img.closest('.hl-grow')), // the last picture moves with its clip
    say: $('.hl-say', el),
    tl: null,
    left: 0,
    width: 0,
    s: -1,
    shown: false,
  }));

  const geo = { W: 1, H: 1, travel: 0, R: 1, a: 0.2, b: 0.3, c: 0.7, d: 0.8, f: 0.85, growFrom: 0, lag: 0 };

  /** The closing sentence as exactly THREE lines, one per .hl-line, never wrapped (Manuel, 2026-09-23:
      it was wrapping to four; he asked for two, then three — this said „TWO" until the code review of
      2026-09-24). Same two passes as fitFilm: glyph advances round per pixel size, so one probe lands
      ~2 % off.
      ⚠ The measurement needs .is-fit ON: without it .hl-close carries max-width 15.5em, and each
      line's box is only as wide as that WRAPPED column, not as wide as its text. */
  function fitClose() {
    const close = $('.hl-close');
    if (!close) return;
    close.style.fontSize = '';
    close.classList.remove('is-fit');
    if (!matchMedia('(min-width: 700px)').matches) return;   // phones keep the wrap
    const room = growLayer.clientWidth - parseFloat(getComputedStyle(close).left) * 2;
    if (!(room > 0)) return;
    const lines = $$('.hl-line-in', close);
    close.classList.add('is-fit');
    let size = 80;
    close.style.fontSize = size + 'px';
    for (let i = 0; i < 2; i++) {
      const w = Math.max(...lines.map((e) => e.getBoundingClientRect().width));
      if (!w) break;
      size = Math.min(80, (size * room * 0.985) / w);
      close.style.fontSize = size.toFixed(2) + 'px';
    }
    // below this the sentence stops being a statement and starts being small print — wrap instead
    if (size < 30) { close.classList.remove('is-fit'); close.style.fontSize = ''; return; }

    // …and never over his hand (Manuel, 2026-09-23: „so you can see him but the hand does not
    // interfere with the text"). The photo is cover-fitted into a box 1.2× the screen wide, so the
    // hand lands lower the wider-and-shorter the window is: at 1920×950 three lines at the width's
    // size put the cloth straight on „Hand, Panel", at 1440×900 they clear it by 60 px. So the hand's
    // place is worked out from the crop and the block's height is capped to stay under it.
    // Layout sizes only (offsetWidth/Height): hero.js scales this picture while the frame opens.
    const img = $('.hl-last .hl-img img');
    if (!img) return;
    // the photo's own size, off its width/height attributes (the picture may not be loaded yet)
    const iw = +img.getAttribute('width');
    const ih = +img.getAttribute('height');
    if (!(iw > 0 && ih > 0)) return;
    const bw = img.offsetWidth;
    const bh = img.offsetHeight;
    const k = Math.max(bw / iw, bh / ih);                   // object-fit: cover
    const rh = ih * k;
    const py = parseFloat(getComputedStyle(img).objectPosition.split(' ')[1]) / 100;
    const handY = -py * (rh - bh) + LAST_HAND * rh + 18;   // + a little air above the type
    const textBottom = growLayer.clientHeight - parseFloat(getComputedStyle(close).bottom);
    const lead = parseFloat(getComputedStyle(close).lineHeight) / size;
    const cap = (textBottom - handY) / (lines.length * lead);
    // an ultra-wide, short window has no room under the hand at all — there the type keeps a
    // readable size and is allowed to cross the hand rather than shrink to nothing.
    // ⚠ The cap only ever makes the type SMALLER (code review 2026-09-24): it was `max(44, cap)`, and
    // where the width fit is already under 44 px — a phone on its side, 740×360 — that grew the type
    // past the width it had just been fitted to, and the first line ran 55 px out of the frame.
    if (cap < size) {
      size = Math.min(size, Math.max(44, cap));
      close.style.fontSize = size.toFixed(2) + 'px';
    }
  }
  // strip-side-2304.webp: where the cloth and fingers end, as a share of its height (measured on the
  // frame 2026-09-23 — the lowest point of the hand is at 50 %; .505 for safety). Another photo needs
  // its own measurement. The photo's size was copied in here too (LAST_W 2304, LAST_H 1536) until the
  // code review of 2026-09-24; fitClose now reads it off the <img>, so it can't drift from the markup.
  const LAST_HAND = 0.505;

  function measureStrip() {
    fitClose();
    const W = stripStage.clientWidth;
    const H = stripStage.clientHeight;
    const wide = W >= 1024;
    frames.forEach((f) => {
      f.left = f.el.offsetLeft; // layout position: transforms do not change it
      f.width = f.el.offsetWidth;
      f.s = -1;
    });
    const travel = Math.max(0, track.offsetWidth - W);
    const speed = wide ? 2.2 : W >= 700 ? 1.6 : 1.1; // sideways pixels per scrolled pixel
    const cover = parseFloat(getComputedStyle(hero).getPropertyValue('--hx-cover')) / 100;
    const len = {
      in: H * cover, // exactly the hero's --hx-cover: the van stays pinned until it is covered
      dwell: claim ? H * 0.28 : 0,   // a rest to read the claim — no claim, no rest
      travel: travel / speed,
      grow: H * (wide ? 0.5 : 0.3),
      end: H * 0.5,
      cover: H, // exactly one stage height: section 3 starts 100lvh up and needs that long to rise
    };
    const R = Math.round(len.in + len.dwell + len.travel + len.grow + len.end + len.cover);
    stripEl.style.setProperty('--hl-runway', `${R}px`);
    const say = $('.hl-say', track);
    Object.assign(geo, {
      W, H, travel, R,
      a: len.in / R,
      b: (len.in + len.dwell) / R,
      c: (len.in + len.dwell + len.travel) / R,
      d: (len.in + len.dwell + len.travel + len.grow) / R,
      f: (R - len.cover) / R,
      growFrom: Math.max(0, growLayer.offsetWidth - lastPanel.offsetWidth),
      lag: say ? Math.min(56, parseFloat(getComputedStyle(say).paddingLeft) * 1.4) : 0,
    });
  }

  const settleIn = (t) => 1 - Math.pow(1 - t, 2);
  const inOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  let headIn = null;
  let headTurn = null;
  let closeIn = null;
  const shown = { head: false, turn: false, close: false };

  // Reveals are played, not scrubbed: a half-risen line whenever the reader pauses reads as a glitch.
  function setShown(key, tl, on) {
    if (reduced || !tl || on === shown[key]) return;   // !tl: the claim's timelines exist only with the claim
    shown[key] = on;
    if (on) tl.timeScale(1).play();
    else tl.timeScale(1.8).reverse();
  }

  function renderStrip(p) {
    const { W, a, b, c, d, travel } = geo;
    const e = settleIn(clamp01(p / a));
    const t = clamp01((p - b) / Math.max(1e-6, c - b));
    const g = inOut(clamp01((p - c) / Math.max(1e-6, d - c)));
    const x = W * (1 - e) - travel * t;
    track.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;

    // Behind it the van drifts left and darkens while it is being covered.
    heroStage.style.transform = e > 0 && !reduced ? `translate3d(${(-0.26 * W * e).toFixed(1)}px, 0, 0)` : '';
    stageDim.style.opacity = (0.72 * e).toFixed(3);

    for (const f of frames) {
      const s = clamp01((W - (x + f.left)) / (W + f.width)); // 0 entering on the right, 1 gone on the left
      if (Math.abs(s - f.s) < 0.0004) continue;
      f.s = s;
      if (reduced) continue;
      // the picture drifts against the travel and settles from a slight zoom as it crosses
      const shift = ((s - 0.5) * 14).toFixed(2);
      const zoom = (1.12 - 0.12 * s).toFixed(4);
      for (const img of f.imgs) img.style.transform = `translate3d(${shift}%, 0, 0) scale(${zoom})`;
      if (f.say) f.say.style.transform = `translate3d(${((s - 0.5) * geo.lag).toFixed(1)}px, 0, 0)`; // the words linger
      if (f.tl) {
        // rise as soon as the frame shows its edge: a word band still empty at a fifth of the way in
        // read as a black hole on the contact sheet
        if (!f.shown && s > 0.05) { f.shown = true; f.tl.timeScale(1).play(); }
        else if (f.shown && s < 0.015) { f.shown = false; f.tl.timeScale(1.8).reverse(); }
      }
    }

    // The claim rises while its panel is still sliding in: started at half-way (first build), the
    // filmstrip showed a black panel covering two thirds of the screen for half a second.
    if (e > 0.06) setShown('head', headIn, true);
    else if (e < 0.02) setShown('head', headIn, false);
    if (p > a + (b - a) * 0.2) setShown('turn', headTurn, true);
    else if (p < a) setShown('turn', headTurn, false);

    growLayer.style.clipPath = `inset(0 0 0 ${(geo.growFrom * (1 - g)).toFixed(1)}px)`;
    if (!reduced) lastImg.style.transform = `scale(${(1.1 - 0.1 * g).toFixed(4)})`;
    // The closing sentence starts while the frame is still opening, so it stands before the strip lets go.
    if (g > 0.55) setShown('close', closeIn, true);
    else if (g < 0.4) setShown('close', closeIn, false);

    // Section 3 rises over the last photo: it steps back into the dark.
    stripDim.style.opacity = (0.5 * clamp01((p - geo.f) / Math.max(1e-6, 1 - geo.f))).toFixed(3);
  }

  function setupStrip() {
    hxWrite.park('.hl-line-in');
    if (claim) {
      headIn = gsap.timeline({ paused: true })
        .fromTo('.hl-head .hl-reveal', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.94, ease: 'power1.inOut', stagger: 0.08 }, 0)
        .add(hxWrite('.hl-title .hl-line-in'), 0.1);
      headTurn = gsap.timeline({ paused: true })
        .fromTo('.hl-them', { opacity: 1 }, { opacity: 0.34, duration: 1.1, ease: 'power2.inOut' });
    }
    closeIn = gsap.timeline({ paused: true })
      .fromTo('.hl-last-floor', { opacity: 0 }, { opacity: 1, duration: 1, ease: 'power2.out' }, 0)
      // a three-line sentence: the lines overlap more than a two-word heading, so it is not slow
      .add(hxWrite('.hl-close .hl-line-in', { flow: 0.5 }), 0.1);
    frames.forEach((f) => {
      const lines = $$('.hl-say .hl-line-in', f.el);
      if (!lines.length) return;
      f.tl = hxWrite(lines, { paused: true });
    });
    if (reduced) {
      // Everything readable as authored; only the strip itself follows the scroll.
      [headIn, headTurn, closeIn, ...frames.map((f) => f.tl)].forEach((tl) => tl && tl.progress(1));
    }

    // 2026-12-19, the iPhone rule: on a calm page the strip is a plain column of photos (hero.css, html.hx-calm) — no
    // pin, no sideways travel, no opening clip. Each „Keine …" line and the closing sentence write themselves in once,
    // when their photo arrives; the films still play only while on screen (above).
    if (calm) {
      fitClose();
      ScrollTrigger.addEventListener('refreshInit', fitClose);
      if (reduced) return;
      frames.forEach((f) => {
        if (!f.tl) return;
        ScrollTrigger.create({ trigger: f.say || f.el, start: 'top 88%', once: true, onEnter: () => f.tl.play() });
      });
      ScrollTrigger.create({ trigger: lastPanel, start: 'top 60%', once: true, onEnter: () => closeIn.play() });
      return;
    }

    measureStrip();
    ScrollTrigger.addEventListener('refreshInit', measureStrip);

    const prog = { p: 0 };
    const tween = gsap.to(prog, {
      p: 1,
      ease: 'none',
      onUpdate: () => renderStrip(prog.p),
      scrollTrigger: {
        trigger: stripEl,
        start: 'top top',
        end: () => `+=${geo.R}`,
        scrub: reduced ? true : 0.6,
        invalidateOnRefresh: true,
        onRefresh: () => renderStrip(prog.p),
      },
    });
    renderStrip(0);

    // "Warum wir" (#philosophy): land where the claim can be read — strip in place, van covered.
    // (Without the claim, since 2026-09-24: land the moment the strip stands in place — a and b are equal.)
    anchorTop['#philosophy'] = () => {
      const st = tween.scrollTrigger;
      return st.start + geo.R * (geo.a + (geo.b - geo.a) * 0.6);
    };
    $$('a[href="#philosophy"]').forEach((link) => link.addEventListener('click', (ev) => {
      ev.preventDefault();
      window.scrollTo({ top: anchorTop['#philosophy'](), behavior: 'instant' });
    }));
  }

  /* ============================================================ 7. section 3 · daylight (#prozess) */

  // Manuel picked idea 2 of three (2026-09-17): the ground turns warm white, each step is giant type
  // across the width with a work photo inside the letters, the step's text rises underneath.
  // Nothing here holds the page — hero and strip are its two pinned scenes — so every effect runs
  // on the step's own pass through the screen:
  //   · every line is fitted to the content width, capped at --hd-cap (short words would be absurd)
  //   · the lines slide in from their own side and settle by a third of the pass
  //   · the photo is laid out once for the whole title and stays put while the letters travel, so the
  //     words move across one still picture; it drifts slowly upwards over the whole pass
  const craft = $('#prozess');
  let craftNear = !('IntersectionObserver' in window); // speed fix 5 (2026-10-18): the letters' photos wait for this
  const craftSteps = craft ? $$('.hd-step', craft).map((el) => {
    const title = $('.hd-title', el);
    const [iw, ih] = title.dataset.size.split(' ').map(Number);
    const [fx, fy] = title.dataset.focus.split(' ').map(Number);
    const widths = (title.dataset.widths || '900 1536').split(' ').map(Number);
    return {
      el,
      title,
      win: $('.hd-window', el),
      winImg: $('.hd-window img', el),
      text: $('.hd-text', el),
      iw, ih, fx, fy, widths,
      base: title.dataset.photo,
      rows: $$('.hd-row', title).map((row) => ({ el: row, end: row.classList.contains('hd-row--end'), left: 0, top: 0 })),
      box: { w: 0, h: 0, bw: 0, bh: 0, ox: 0, oy: 0 },
      q: -1,
    };
  }) : [];

  function fitCraft() {
    if (!craft) return;
    const cs = getComputedStyle(craft);
    const width = craft.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const dpr = window.devicePixelRatio || 1;
    for (const step of craftSteps) {
      for (const row of step.rows) {
        row.el.style.fontSize = '';
        row.el.style.transform = '';
      }
      const cap = parseFloat(getComputedStyle(step.rows[0].el).fontSize); // --hd-cap, resolved
      for (const row of step.rows) {
        row.el.style.fontSize = '100px';
        const rs = getComputedStyle(row.el);
        const natural = row.el.scrollWidth - parseFloat(rs.paddingLeft) - parseFloat(rs.paddingRight); // the letters only
        row.el.style.fontSize = `${Math.min(cap, (100 * width * 0.995) / natural).toFixed(2)}px`;
      }
      // One cover box for the whole title, a fifth taller than it so the picture has room to drift.
      const w = step.title.clientWidth;
      const h = step.title.clientHeight;
      const scale = Math.max(w / step.iw, (h * 1.2) / step.ih);
      const bw = step.iw * scale;
      const bh = step.ih * scale;
      step.box = { w, h, bw, bh, ox: (w - bw) * step.fx, oy: (h - bh) * step.fy };
      const size = `${bw.toFixed(1)}px ${bh.toFixed(1)}px`;
      const need = bw * dpr;
      const pick = step.widths.find((w) => w >= need) || step.widths[step.widths.length - 1];
      const src = `${step.base}-${pick}.webp`;
      // ⭐ 2026-10-18 — speed fix 5: the photo is only set once the section is within a screen (craftNear);
      // until then the letters stay ink (hero.css, background-color). Superseded (rule 2): ~~set at boot~~.
      step.src = src;
      if (craftNear) step.title.style.setProperty('--hd-photo', `url('${src}')`);
      for (const row of step.rows) {
        row.left = row.el.offsetLeft - step.title.offsetLeft; // both measured from the step; transforms ignored
        row.top = row.el.offsetTop - step.title.offsetTop;
        row.el.style.backgroundSize = size;
      }
      layoutStep(step);
      step.q = -1;
    }
  }

  // Inter's vertical metrics at line-height .86: the baseline sits .7938em below the top of a line
  // box and capitals are .7273em tall, so cap tops start .0665em down.
  const BASELINE = 0.7938;
  const CAP = 0.7273;

  function layoutStep(step) {
    const { el, win, text } = step;
    el.classList.remove('has-window', 'has-tuck');
    const content = step.title.clientWidth;
    const gap = Math.round(Math.max(20, content * 0.03));
    const titleTop = step.title.offsetTop; // the step is the offset parent
    const first = step.rows[0];
    const last = step.rows[step.rows.length - 1];
    const fsFirst = parseFloat(first.el.style.fontSize);
    const fsLast = parseFloat(last.el.style.fontSize);
    // a line's box is padded around its letters (room for descenders): measure from the letters
    const firstPad = getComputedStyle(first.el);
    const lastPad = getComputedStyle(last.el);

    // the photo, in colour, beside the first line: from its cap tops to its baseline
    const firstRight = Math.min(content, first.left + first.el.offsetWidth - parseFloat(firstPad.paddingRight));
    const winW = content - firstRight - gap;
    if (win && !first.end && winW >= 260) {
      el.style.setProperty('--hd-win-x', `${firstRight + gap}px`);
      el.style.setProperty('--hd-win-y', `${(titleTop + first.top + parseFloat(firstPad.paddingTop) + (BASELINE - CAP) * fsFirst).toFixed(1)}px`);
      el.style.setProperty('--hd-win-w', `${winW}px`);
      el.style.setProperty('--hd-win-h', `${(CAP * fsFirst).toFixed(1)}px`);
      el.classList.add('has-window');
    }

    // the step's text before the last line, standing on that line's baseline
    const textW = last.end && step.rows.length > 1 ? last.left + parseFloat(lastPad.paddingLeft) - gap : 0;
    if (text && textW >= 300) {
      el.style.setProperty('--hd-text-w', `${textW}px`);
      el.classList.add('has-tuck');
      const baseline = titleTop + last.top + parseFloat(lastPad.paddingTop) + BASELINE * fsLast;
      el.style.setProperty('--hd-text-b', `${(el.offsetHeight - baseline).toFixed(1)}px`);
      // taller than the line it sits beside would reach into the line above: back under the title
      if (text.offsetHeight > CAP * fsLast * 1.25) el.classList.remove('has-tuck');
    }
  }

  const arriveEase = (t) => 1 - Math.pow(1 - t, 3);

  function renderCraft(step, q) {
    if (Math.abs(q - step.q) < 0.0004) return;
    step.q = q;
    const { h, bh, ox, oy } = step.box;
    const room = bh - h;
    // A slow drift of a quarter of the title's height — not a pan through the whole photo: on a wide
    // title the portrait picture has a lot of room, and panning it walked the letters over the wash
    // shot's hub badge.
    const y = Math.min(0, Math.max(-room, oy + (0.5 - q) * h * 0.24));
    const arrive = reduced || calm ? 1 : arriveEase(clamp01(q / 0.34));
    const push = window.innerWidth * 0.14;
    step.rows.forEach((row, i) => {
      const x = (1 - arrive) * push * (row.end ? 1 : -1) * (1 + i * 0.35);
      row.el.style.transform = Math.abs(x) > 0.05 ? `translate3d(${x.toFixed(1)}px, 0, 0)` : '';
      // subtract the row's own travel: the picture stays where it is while the letters move over it
      row.el.style.backgroundPosition = `${(ox - row.left - x).toFixed(1)}px ${(y - row.top).toFixed(1)}px`;
    });
    // the colour photo drifts inside its window, the same slow way the picture drifts in the letters
    if (step.winImg && !reduced && !calm) step.winImg.style.transform = `translate3d(0, ${((q - 0.5) * -14).toFixed(2)}%, 0)`;
  }

  function setupCraft() {
    if (!craft) return;
    fitCraft();
    if (!craftNear) {
      const near = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        craftNear = true;
        near.disconnect();
        craftSteps.forEach((step) => { if (step.src) step.title.style.setProperty('--hd-photo', `url('${step.src}')`); });
      }, { rootMargin: '100% 0px' });
      near.observe(craft);
    }
    ScrollTrigger.addEventListener('refreshInit', fitCraft);
    // calm (the iPhone rule): the letters stand in place over a still picture — drawn once per layout, never per scroll
    if (calm) {
      const still = () => craftSteps.forEach((step) => { step.q = -1; renderCraft(step, 0.5); });
      still();
      ScrollTrigger.addEventListener('refresh', still);
    }
    if (!calm) craftSteps.forEach((step) => {
      ScrollTrigger.create({
        trigger: step.el,
        start: 'top bottom',
        end: 'bottom top',
        onUpdate: (self) => renderCraft(step, self.progress),
        onRefresh: (self) => { step.q = -1; renderCraft(step, self.progress); },
      });
      renderCraft(step, 0);
    });
    if (reduced) {
      gsap.set('.hd-reveal', { opacity: 1, y: 0 });
      return;
    }
    // Each colour window opens from its left edge, like the strip's last frame.
    craftSteps.forEach((step) => {
      if (!step.win) return;
      gsap.fromTo(step.win, { clipPath: 'inset(0% 100% 0% 0%)' }, {
        clipPath: 'inset(0% 0% 0% 0%)',
        duration: 1.25,
        ease: 'power3.inOut',
        scrollTrigger: { trigger: step.win, start: 'top 88%', toggleActions: TA },
      });
    });
    // The label and every paragraph: Apple's rise, 30 px, the move done before the fade.
    $$('.hd-reveal', craft).forEach((el) => {
      gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: TA } })
        .fromTo(el, { y: 30 }, { y: 0, duration: 0.735, ease: 'power1.inOut' }, 0)
        .fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.94, ease: 'power1.inOut' }, 0);
    });
  }

  /* ============================================================ 8. section 4 · detail view (#gallery) */
  // Approved 2026-10-09: a matched crop, four quiet corner marks, captions outside the imagery.
  // One scroll-linked zoom, 1.65 → 2.05. Geometry always derives from the actual object-fit crop.
  const work = $('#gallery');
  const workRows = work ? $$('.hw-row', work).map((el) => {
    const [iw, ih] = el.dataset.size.split(' ').map(Number);
    return { el, iw, ih, photo: $('.hw-photo', el), img: $('.hw-img', el),
      detail: $('.hw-detail', el), zoom: $('.hw-zoom', el), corners: $('.hw-corners', el),
      focus: el.dataset.focus.split(' ').map(Number), progress: 0, g: null };
  }) : [];

  // Other section headings still use this shared fitting helper.
  function fitTitle(title) {
    title.style.fontSize = '100px';
    const bs = getComputedStyle(title.parentElement);
    const width = title.parentElement.clientWidth - parseFloat(bs.paddingLeft) - parseFloat(bs.paddingRight);
    title.style.fontSize = `${Math.min(window.innerHeight * .22, 100 * width * .995 / title.offsetWidth).toFixed(2)}px`;
  }

  function fitWork() {
    for (const row of workRows) {
      const pw = row.photo.clientWidth, ph = row.photo.clientHeight;
      const s = Math.max(pw / row.iw, ph / row.ih);
      const dw = row.iw * s, dh = row.ih * s;
      const [fx, fy] = getComputedStyle(row.img).objectPosition.split(' ').map(v => parseFloat(v) / 100);
      row.g = { pw, ph, dw, dh, ox: (pw - dw) * fx, oy: (ph - dh) * fy,
        dW: row.detail.clientWidth, dH: row.detail.clientHeight };
      row.zoom.style.width = `${dw}px`;
      row.zoom.style.height = `${dh}px`;
      renderWork(row);
    }
  }

  function renderWork(row) {
    const g = row.g;
    if (!g || !g.pw || !g.dW) return;
    const q = reduced || calm ? .65 : clamp01(row.progress);
    const t = q * q * (3 - 2 * q);
    const mag = 1.65 + .4 * t;
    const fw = g.dW / mag, fh = g.dH / mag;
    const [u, v] = row.focus;
    const x = Math.max(0, Math.min(g.pw - fw, g.ox + u * g.dw - fw / 2));
    const y = Math.max(0, Math.min(g.ph - fh, g.oy + v * g.dh - fh / 2));
    row.zoom.style.transform = `translate3d(${((g.ox - x) * mag).toFixed(2)}px, ${((g.oy - y) * mag).toFixed(2)}px, 0) scale(${mag.toFixed(5)})`;
    const X = x, Y = y, R = x + fw, B = y + fh;
    const c = Math.min(20, fw * .08, fh * .08);
    // Only the eight short strokes: no enclosing rectangle, badges, leader or dimming layer.
    row.corners.setAttribute('d', `M${X} ${Y+c}V${Y}H${X+c} M${R-c} ${Y}H${R}V${Y+c} M${R} ${B-c}V${B}H${R-c} M${X+c} ${B}H${X}V${B-c}`);
  }

  function setupWork() {
    if (!work) return;
    // 2026-12-09: three silent film loops. They load and play only while visible; reduced motion keeps the poster.
    const films = $$('.hw-film-video', work);
    if (films.length && !reduced && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting }) => {
        if (isIntersecting) { if (v.preload !== 'auto') { v.preload = 'auto'; v.load(); } v.play().catch(() => {}); }
        else v.pause();
      }), { rootMargin: '120px 0px', threshold: .2 });
      films.forEach((v) => io.observe(v));
    }
    fitWork();
    ScrollTrigger.addEventListener('refreshInit', fitWork);
    if (reduced) {
      gsap.set('.hw-reveal', { opacity: 1, y: 0 });
      gsap.set('.hw-line-in', { y: 0, yPercent: 0 });
      return;
    }
    // calm (the iPhone rule): the frame stands still at its resting zoom (renderWork) — no scrub
    if (!calm) workRows.forEach(row => {
      gsap.to(row, { progress: 1, ease: 'none', onUpdate: () => renderWork(row),
        scrollTrigger: { trigger: row.el, start: 'top 85%', end: 'bottom 15%', scrub: .65,
          invalidateOnRefresh: true } });
    });
    hxWrite.park('.hw-line-in');
    // 2026-12-19 (NO-AI-LOOK § 3.1): the head's label is gone, so only the heading writes itself in.
    gsap.timeline({ scrollTrigger: { trigger: '.hw-head', start: 'top 85%', toggleActions: TA } })
      .add(hxWrite('.hw-title .hw-line-in'), .1);
    // 2026-12-09: the three films fade up one after another, then each plays only while it is on screen.
    gsap.fromTo($$('.hw-film', work), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: .8, ease: 'power2.out', stagger: .12,
      scrollTrigger: { trigger: '.hw-films', start: 'top 85%', toggleActions: TA } });
    $$('.hw-more .hw-reveal', work).forEach(el => {
      gsap.fromTo(el, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: .7, ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 92%', toggleActions: TA } });
    });
  }


  /* ============================================================ 9. section 5 · before / after + reviews */

  // Manuel picked idea 3 (2026-09-17) and sent the photos for it. Each row of pairs has one line that
  // sweeps across the whole row while the row passes through the screen: left of it „Nachher", right of
  // it „Vorher". The reveal is transforms only — the after-layer slides left inside its frame while its
  // photo slides right by the same amount, so it stays put — no clip-path repaint per frame.
  // 2026-09-23: a timed version (the sweep played by itself once the row stood whole on screen) was built
  // and rolled back the same day — Manuel: „no go back to how it was, just speed up the scroll effect".
  const beforeAfter = $('#vorher-nachher');
  const baTitle = beforeAfter ? $('.hb-title', beforeAfter) : null;
  const baRows = beforeAfter ? $$('.hb-row', beforeAfter).map((el) => ({
    el,
    pairs: $$('.hb-pair', el).map((p) => ({ el: p, after: $('.hb-after', p), img: $('.hb-after .hb-img', p), left: 0, w: 0 })),
    rule: $('.hb-rule', el),
    tagAfter: $('.hb-tag--after', el),
    tagBefore: $('.hb-tag--before', el),
    W: 0,
    tags: [0, 0],
    q: -1,
  })) : [];

  function measureBa() {
    if (!beforeAfter) return;
    fitTitle(baTitle);
    for (const row of baRows) {
      row.W = row.el.clientWidth;
      for (const p of row.pairs) {
        p.left = p.el.offsetLeft; // the row is the offset parent (the wide row's frame sits at 0)
        p.w = p.el.offsetWidth;
      }
      row.tags = [row.tagAfter.offsetWidth, row.tagBefore.offsetWidth];
      // 2026-12-16, Matthias by voice note: „da ist vorher und vorher, da kommt gar kein Nachher". On a
      // phone the grid is two columns, and one line crossing the whole row reached the right column only
      // when the row was already leaving the screen — so while it was looked at, the right photos were
      // still „Vorher". Below 700 px (the grid's two-column breakpoint) every pair now sweeps by itself,
      // all at once, while the row's middle travels from 80 % to 40 % of the screen height. The computer
      // keeps the one long line Manuel chose (2026-09-17/23), unchanged.
      row.each = row.W < 700 && row.pairs.length > 1;
      row.el.classList.toggle('hb-row--each', row.each);
      const V = window.innerHeight, H = row.el.offsetHeight, pass = V + H;
      row.s0 = (V + H / 2 - 0.8 * V) / pass;
      row.s1 = (V + H / 2 - 0.4 * V) / pass;
      row.q = -1;
    }
  }

  // The sweep's stretch of the row's pass (0 = row top at the screen's foot, 1 = row foot at the top).
  // Was .24 → .74, half the pass. 2026-09-23, Manuel: „just speed up the scroll effect" — now a quarter,
  // twice as fast, centred on .48, the middle of the stretch where the big row is most on screen (its
  // top just under the bar). Measured at 1887×922, 1440×900 and 390×844: at the new start and end
  // 75–87 % of the big row is on screen (was 48–58 %), the wide row 100 % (was 63–100 %).
  // SWEEP_LEN is the one number for faster (smaller) or slower (larger).
  const SWEEP_MID = 0.48;
  const SWEEP_LEN = 0.25;
  function renderBa(row, q) {
    if (!row.W || Math.abs(q - row.q) < 0.0004) return;
    row.q = q;
    if (row.each) {
      // phone: each pair is its own small sweep; its edge is the after-layer's ::after line
      const w = reduced ? 0.5 : inOut(clamp01((q - row.s0) / (row.s1 - row.s0)));
      for (const p of row.pairs) {
        const off = p.w * (1 - w); // how much of this frame is still „Vorher"
        const moving = off > 0.5 && off < p.w - 0.5;
        p.after.style.transform = off > 0.5 ? `translate3d(${(-off).toFixed(1)}px, 0, 0)` : '';
        p.img.style.transform = off > 0.5 ? `translate3d(${off.toFixed(1)}px, 0, 0)` : '';
        p.after.style.setProperty('--hb-edge', moving ? '1' : '0');
      }
      return;
    }
    // reduced motion: both halves, still
    const w = reduced ? 0.5 : inOut(clamp01((q - (SWEEP_MID - SWEEP_LEN / 2)) / SWEEP_LEN));
    const L = w * row.W;
    for (const p of row.pairs) {
      const off = p.w - Math.min(p.w, Math.max(0, L - p.left)); // how much of this frame is still „Vorher"
      p.after.style.transform = off > 0.05 ? `translate3d(${(-off).toFixed(1)}px, 0, 0)` : '';
      p.img.style.transform = off > 0.05 ? `translate3d(${off.toFixed(1)}px, 0, 0)` : '';
    }
    row.rule.style.transform = `translate3d(${L.toFixed(1)}px, 0, 0)`;
    // a tag only shows where it fits beside the line
    row.tagAfter.style.opacity = L > row.tags[0] + 24 ? '1' : '0';
    row.tagBefore.style.opacity = row.W - L > row.tags[1] + 24 ? '1' : '0';
  }

  // Reviews — 2026-09-20: two marquee rows, so there is nothing left for JS to lay out. The old
  // code dealt the quotes into the shortest of three columns, hid all but six behind a „Weitere
  // Bewertungen" button on the phone, and drifted the columns on scroll. All three are superseded:
  // the rows run in CSS, every review is on screen, and the only thing still measured is the title.
  const reviews = $('#reviews');
  const reviewTitle = reviews ? $('.hr-title', reviews) : null;
  const reviewRows = reviews ? $$('.hr-row', reviews) : [];

  function layoutReviews() {
    if (!reviews) return;
    fitTitle(reviewTitle);
  }

  function setupBeforeAfter() {
    if (!beforeAfter && !reviews) return;
    measureBa();
    layoutReviews();
    ScrollTrigger.addEventListener('refreshInit', () => { measureBa(); layoutReviews(); });

    // calm (the iPhone rule): the sweep is not tied to the finger. Each row shows „Vorher" until its middle reaches
    // 60 % of the screen, then the line plays across by itself, once (1.4 s), and the row stays „Nachher".
    // The row's own stretch is replayed on a clock: the phone's per-pair sweep (s0 → s1), or the one long line.
    if (calm) {
      baRows.forEach((row) => {
        const span = () => (row.each ? [row.s0, row.s1] : [SWEEP_MID - SWEEP_LEN / 2, SWEEP_MID + SWEEP_LEN / 2]);
        const clock = { t: reduced ? 1 : 0 };
        const draw = () => { const [a, b] = span(); row.q = -1; renderBa(row, a + (b - a) * clock.t); };
        ScrollTrigger.addEventListener('refresh', draw);
        draw();
        if (reduced) return;
        ScrollTrigger.create({
          trigger: row.el,
          start: 'center 60%',
          once: true,
          onEnter: () => gsap.to(clock, { t: 1, duration: 1.4, ease: 'none', onUpdate: draw }),
        });
      });
    }

    if (!calm) baRows.forEach((row) => {
      ScrollTrigger.create({
        trigger: row.el,
        start: 'top bottom',
        end: 'bottom top',
        onUpdate: (self) => renderBa(row, self.progress),
        onRefresh: (self) => { row.q = -1; renderBa(row, self.progress); },
      });
      renderBa(row, 0);
    });

    // (the „Weitere Bewertungen" handler stood here — removed with the marquee rows, 2026-09-20)

    if (reduced) {
      gsap.set('.hb-reveal, .hr-reveal, .hr-row', { opacity: 1, y: 0 });
      gsap.set('#vorher-nachher .hb-line-in, #reviews .hb-line-in', { y: 0, yPercent: 0 });
      return;
    }

    // Both headings: label and lines rise, as in section 4.
    [[beforeAfter, '.hb-head', '.hb-reveal'], [reviews, '.hr-head', '.hr-reveal']].forEach(([sec, head, label]) => {
      if (!sec) return;
      const lines = $$('.hb-line-in', $(head, sec));
      const tl = gsap.timeline({ scrollTrigger: { trigger: $(head, sec), start: 'top 85%', toggleActions: TA } });
      // 2026-12-19 (NO-AI-LOOK § 3.1): the labels above both headings are gone; animate one only if it is there.
      const lab = $(label, $(head, sec));
      if (lab) tl.fromTo(lab, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.94, ease: 'power1.inOut' }, 0);
      tl.add(hxWrite(lines), 0.1);
    });

    if (!reviews) return;
    // The two rows rise as the block arrives — the same reveal every other section uses. After that
    // they are the CSS marquee’s business and JS never touches them again.
    reviewRows.forEach((row, i) => {
      gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 94%', toggleActions: TA } })
        .fromTo(row, { y: 30 }, { y: 0, duration: 0.735, ease: 'power1.inOut' }, 0)
        .fromTo(row, { opacity: 0 }, { opacity: 1, duration: 0.94, ease: 'power1.inOut' }, 0);
    });
  }

  /* ============================================================ 10. section 6 · Leistungen & Preise (#preise) */

  // Rebuilt 2026-12-22 (Manuel: „buggy, for example the ‚Mehr anzeigen'"). The cards come from `_build/packages.mjs`.
  //   · one white key slides to the chosen tab; arrow keys work; on a phone the bar scrolls to the tapped tab;
  //   · a tab swaps at once and its cards rise together, the box eases to the new height;
  //   · „Mehr anzeigen" opens ONE card: its neighbours keep their size, the word turns to „Weniger anzeigen";
  //   · whenever the height settles, ScrollTrigger reads the page again (sections 7–9 scroll from it).
  // The build before is in _archive/2026-12-22-preise-vor-umbau/.
  const packs = $('#preise');
  const packTitle = packs ? $('.hk-title', packs) : null;
  const packBar = packs ? $('.hk-tabs', packs) : null;
  const packTabs = packs ? $$('.hk-tab', packs) : [];
  const packInd = packs ? $('.hk-ind', packs) : null;
  const packPanels = packs ? $$('.hk-panel', packs) : [];
  const packBox = packs ? $('.hk-panels', packs) : null;
  const packItems = (panel) => $$('.hk-card, .hk-wide, .hk-group', panel);
  let tabIdx = 0;
  let packDeal = null;
  let packTimer = 0;

  /** The page got longer or shorter: tell the sections below, once, when it is still. */
  function packsSettled(ms = 0) {
    clearTimeout(packTimer);
    packTimer = setTimeout(() => ScrollTrigger.refresh(), ms);
  }

  function dealPanel(panel) {
    if (packDeal) packDeal.progress(1);
    packDeal = gsap.fromTo(packItems(panel), { opacity: 0, y: 22 },
      { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out', stagger: 0.05, clearProps: 'opacity,transform' });
  }

  /** The white key behind the active tab. Measured, never hard-coded — the labels are data. */
  function moveInd(instant) {
    if (!packInd || !packTabs.length) return;
    const tab = packTabs[tabIdx];
    const to = { x: tab.offsetLeft, width: tab.offsetWidth };
    gsap.killTweensOf(packInd, 'x,width');
    if (instant || reduced) gsap.set(packInd, to);
    else gsap.to(packInd, { ...to, duration: 0.4, ease: 'power3.out' });
  }
  const markBarEnd = () => packBar.classList.toggle('is-end', packBar.scrollLeft + packBar.clientWidth >= packBar.scrollWidth - 4);

  function showTab(i) {
    if (i === tabIdx) return;
    const h0 = packBox.offsetHeight;
    const from = packPanels[tabIdx];
    const to = packPanels[i];
    tabIdx = i;
    packTabs.forEach((t, k) => {
      t.classList.toggle('is-on', k === i);
      t.setAttribute('aria-selected', k === i ? 'true' : 'false');
      t.tabIndex = k === i ? 0 : -1;
    });
    moveInd(false);
    const tab = packTabs[i];
    packBar.scrollTo({ left: tab.offsetLeft - (packBar.clientWidth - tab.offsetWidth) / 2, behavior: reduced ? 'instant' : 'smooth' });

    gsap.killTweensOf(packBox);
    packBox.style.height = '';
    from.hidden = true;
    to.hidden = false;
    if (reduced) { packsSettled(); return; }
    dealPanel(to);
    gsap.fromTo(packBox, { height: h0 }, {
      height: packBox.offsetHeight, duration: 0.4, ease: 'power2.inOut',
      onComplete: () => { packBox.style.height = ''; packsSettled(); },
    });
  }

  /** Hold every card of a row at its closed height, so only the opened one grows. */
  function holdGrid(grid) {
    const cards = $$('.hk-card', grid);
    const rests = $$('.hk-rest', grid);
    grid.style.alignItems = '';
    cards.forEach((c) => { c.style.minHeight = ''; });
    rests.forEach((r) => { r.style.display = 'none'; });
    const hs = cards.map((c) => c.offsetHeight);
    rests.forEach((r) => { r.style.display = ''; });
    cards.forEach((c, k) => { c.style.minHeight = `${hs[k]}px`; });
    grid.style.alignItems = 'start';
  }
  function freeGrid(grid) {
    if ($('.hk-rest.is-open', grid)) return;
    $$('.hk-card', grid).forEach((c) => { c.style.minHeight = ''; });
    grid.style.alignItems = '';
  }

  function toggleRest(btn) {
    const rest = document.getElementById(btn.getAttribute('aria-controls'));
    const on = btn.getAttribute('aria-expanded') !== 'true';
    const grid = btn.closest('.hk-grid');
    if (grid && on && !$('.hk-rest.is-open', grid)) holdGrid(grid);
    btn.setAttribute('aria-expanded', String(on));
    const word = $('.hk-mb-t', btn);
    if (word) word.textContent = on ? 'Weniger anzeigen' : 'Mehr anzeigen';
    rest.classList.toggle('is-open', on);
    const ms = reduced ? 0 : 360;
    if (grid && !on) setTimeout(() => freeGrid(grid), ms);
    packsSettled(ms);
  }

  let packW = 0;
  function measurePacks() {
    if (!packs) return;
    fitTitle(packTitle);
    moveInd(true);
    markBarEnd();
    if (packW && packW !== window.innerWidth) $$('.hk-grid', packs).forEach((g) => { if ($('.hk-rest.is-open', g)) holdGrid(g); });
    packW = window.innerWidth;
  }

  function setupPackages() {
    if (!packs) return;
    measurePacks();
    ScrollTrigger.addEventListener('refreshInit', measurePacks);
    packBar.addEventListener('scroll', markBarEnd, { passive: true });
    packTabs.forEach((t, i) => {
      t.addEventListener('click', () => showTab(i));
      t.addEventListener('keydown', (e) => {
        const n = packTabs.length;
        const go = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
        if (go === undefined) return;
        e.preventDefault();
        showTab(go);
        packTabs[go].focus({ preventScroll: true });
      });
    });
    $$('.hk-mb, .hk-row-b', packs).forEach((b) => b.addEventListener('click', () => toggleRest(b)));
    const note = $('.hk-note', packs);
    if (note) note.addEventListener('toggle', () => packsSettled());

    if (reduced) {
      gsap.set('#preise .hb-line-in', { y: 0, yPercent: 0 });
      return;
    }
    const head = $('.hk-head', packs);
    gsap.timeline({ scrollTrigger: { trigger: head, start: 'top 85%', toggleActions: 'play none none reverse' } })
      .add(hxWrite($$('.hb-line-in', head)), 0.1);
    // the first cards rise once, the moment the block comes up
    const first = packItems(packPanels[0]);
    gsap.set(first, { opacity: 0, y: 22 });
    ScrollTrigger.create({
      trigger: packBox, start: 'top 90%', once: true,
      onEnter: () => { if (tabIdx === 0) dealPanel(packPanels[0]); else gsap.set(first, { clearProps: 'opacity,transform' }); },
    });
  }
  /* ============================================================ 11. section 7 · Die Route (#mobil) */

  // Manuel picked idea 1 (2026-09-19): one line draws itself down the section — from the studio in Feldkirch
  // through the three steps, forking at the foot into „Im Studio" / „Bei Ihnen". The path is BUILT from
  // where the pin, the stops and the two tiles really sit (offsets, so the reveal transforms never skew it),
  // and on every scroll the line is drawn exactly down to the point that is at TIP_AT of the screen height:
  // the tip is always in the same place on screen, and a row opens the moment the tip reaches its stop —
  // line and reveals cannot drift apart. The reveals themselves are CSS transitions on .is-on, so scrolling
  // back up simply plays them backwards. No pinning.
  const routeSec = $('#mobil');
  const routeArea = routeSec ? $('.hm-route', routeSec) : null;
  const R = routeArea ? {
    title: $('.hm-title', routeSec),
    svg: $('.hm-svg', routeArea),
    planMain: $('.hm-plan--main', routeArea),
    lineMain: $('.hm-line--main', routeArea),
    planL: $('.hm-plan--l', routeArea),
    lineL: $('.hm-line--l', routeArea),
    planR: $('.hm-plan--r', routeArea),
    lineR: $('.hm-line--r', routeArea),
    tip: $('.hm-tip', routeArea),
    start: $('.hm-start', routeArea),
    pin: $('.hm-pin', routeArea),
    rows: $$('.hm-row', routeArea),
    stops: $$('.hm-stop', routeArea),
    fork: $('.hm-fork', routeArea),
    dests: $$('.hm-dest', routeArea),
  } : null;
  const TIP_AT = 0.68;
  let routeGeo = null;

  /** An element's untransformed box inside the route area (offset chains ignore CSS transforms). */
  function inRoute(el) {
    let x = 0;
    let y = 0;
    let n = el;
    while (n && n !== routeArea) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight, cx: x + el.offsetWidth / 2, cy: y + el.offsetHeight / 2 };
  }

  // a curve that leaves and arrives vertically — the road swings smoothly between two points
  const bend = (a, b) => {
    const dy = b.y - a.y;
    return `C ${a.x.toFixed(1)} ${(a.y + dy * 0.5).toFixed(1)} ${b.x.toFixed(1)} ${(b.y - dy * 0.5).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  };

  function buildRoute() {
    if (!R) return;
    const W = routeArea.offsetWidth;
    const H = routeArea.offsetHeight;
    R.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const pin = inRoute(R.pin);
    const stops = R.stops.map(inRoute);
    const fork = inRoute(R.fork);
    const dests = R.dests.map(inRoute);
    const gap = parseFloat(getComputedStyle(R.fork).marginTop) || 120;
    const narrow = dests.length > 1 && Math.abs(dests[0].y - dests[1].y) > 10;   // tiles stacked: phone/tablet

    const pts = [{ x: pin.cx, y: pin.cy }, ...stops.map((s) => ({ x: s.cx, y: s.cy }))];
    const F = narrow ? { x: pts[pts.length - 1].x, y: fork.y - gap * 0.45 } : { x: fork.cx, y: fork.y - gap * 0.55 };
    pts.push(F);
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) d += ` ${bend(pts[i - 1], pts[i])}`;

    // the two branches: into the tops of the tiles side by side, or hooking into their left edges when stacked
    const branch = (t) => {
      if (!narrow) return `M ${F.x.toFixed(1)} ${F.y.toFixed(1)} ${bend(F, { x: t.cx, y: t.y })}`;
      const my = t.cy;
      const r = 18;
      return `M ${F.x.toFixed(1)} ${F.y.toFixed(1)} L ${F.x.toFixed(1)} ${(my - r).toFixed(1)} Q ${F.x.toFixed(1)} ${my.toFixed(1)} ${(F.x + r).toFixed(1)} ${my.toFixed(1)} L ${t.x.toFixed(1)} ${my.toFixed(1)}`;
    };
    const dL = branch(dests[0]);
    const dR = branch(dests[1]);
    R.planMain.setAttribute('d', d);
    R.lineMain.setAttribute('d', d);
    R.planL.setAttribute('d', dL);
    R.lineL.setAttribute('d', dL);
    R.planR.setAttribute('d', dR);
    R.lineR.setAttribute('d', dR);

    const total = R.lineMain.getTotalLength();
    const lenL = R.lineL.getTotalLength();
    const lenR = R.lineR.getTotalLength();
    [[R.lineMain, total], [R.lineL, lenL], [R.lineR, lenR]].forEach(([p, l]) => {
      p.style.strokeDasharray = `${l.toFixed(1)} ${l.toFixed(1)}`;
    });
    // sampled once per build: y is monotonic along the road, so "how far is drawn" is a lookup, not a search
    const samples = [];
    const n = Math.max(40, Math.ceil(total / 6));
    for (let i = 0; i <= n; i++) {
      const l = (total * i) / n;
      const p = R.lineMain.getPointAtLength(l);
      samples.push({ l, x: p.x, y: p.y });
    }
    const branchEnd = Math.max(dests[0].y, narrow ? dests[1].cy : dests[1].y);
    // a row OPENS when the tip reaches its top edge (so it is never an empty stretch on screen) and its stop
    // turns green when the tip actually arrives there
    const rowOpen = R.rows.map((row) => { const b = inRoute(row); return b.y + b.h * 0.12; });
    routeGeo = { total, lenL, lenR, samples, rowOpen, stopY: stops.map((s) => s.cy), forkY: F.y, branchSpan: Math.max(1, branchEnd - F.y) };
  }

  function atY(y) {
    const s = routeGeo.samples;
    if (y <= s[0].y) return s[0];
    if (y >= s[s.length - 1].y) return s[s.length - 1];
    let lo = 0;
    let hi = s.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (s[mid].y < y) lo = mid; else hi = mid; }
    const a = s[lo];
    const b = s[hi];
    const t = (y - a.y) / Math.max(1e-6, b.y - a.y);
    return { l: a.l + (b.l - a.l) * t, x: a.x + (b.x - a.x) * t, y };
  }

  function renderRoute() {
    if (!routeGeo) return;
    const top = routeArea.getBoundingClientRect().top;          // the area itself never moves by transform
    // calm (the iPhone rule): the whole road is drawn and never follows the finger; the stops open once each (setupRoute)
    const full = reduced || calm;
    const target = full ? Infinity : window.innerHeight * TIP_AT - top;
    const at = atY(target);
    const drawn = full ? routeGeo.total : at.l;
    R.lineMain.style.strokeDashoffset = (routeGeo.total - drawn).toFixed(1);
    const moving = !full && drawn > 1 && drawn < routeGeo.total - 1;
    R.tip.style.opacity = moving ? '1' : '0';
    if (moving) R.tip.style.transform = `translate3d(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px, 0)`;
    if (calm && !reduced) {
      R.lineL.style.strokeDashoffset = '0';
      R.lineR.style.strokeDashoffset = '0';
      return;
    }

    R.start.classList.toggle('is-on', reduced || top < window.innerHeight * 0.92);
    R.rows.forEach((row, i) => {
      row.classList.toggle('is-on', reduced || target >= routeGeo.rowOpen[i]);
      row.classList.toggle('is-hit', reduced || target >= routeGeo.stopY[i] - 2);
    });
    const b = reduced ? 1 : clamp01((target - routeGeo.forkY) / routeGeo.branchSpan);
    R.lineL.style.strokeDashoffset = (routeGeo.lenL * (1 - b)).toFixed(1);
    R.lineR.style.strokeDashoffset = (routeGeo.lenR * (1 - b)).toFixed(1);
    R.fork.classList.toggle('is-on', reduced || b > 0.5);
  }

  function measureRoute() {
    if (!R) return;
    fitTitle(R.title);
  }

  function setupRoute() {
    if (!R) return;
    measureRoute();
    ScrollTrigger.addEventListener('refreshInit', measureRoute);

    if (reduced) {
      if ($$('.hm-reveal').length) gsap.set('.hm-reveal', { opacity: 1, y: 0 }); // the label is gone (2026-12-19)
      gsap.set('#mobil .hb-line-in', { y: 0, yPercent: 0 });
    } else {
      const head = $('.hm-head', routeSec);
      const lines = $$('.hb-line-in', head);
      // 2026-12-19 (NO-AI-LOOK § 3.1): the „Mobiler Service" label is gone; the heading alone writes itself in.
      gsap.timeline({ scrollTrigger: { trigger: head, start: 'top 85%', toggleActions: TA } })
        .add(hxWrite(lines), 0.1);
    }

    // „Mehr anzeigen" under each step (route.mjs, 2026-12-19, NO-AI-LOOK § 3.1): the rest of the live description is in
    // the DOM, CSS folds it away under .hx-js. A step that grows moves the stops below it, so the road is rebuilt.
    $$('.hm-mb', routeSec).forEach((b) => b.addEventListener('click', () => {
      const on = b.getAttribute('aria-expanded') !== 'true';
      const rest = document.getElementById(b.getAttribute('aria-controls'));
      if (rest) rest.classList.toggle('is-open', on);
      b.setAttribute('aria-expanded', String(on));
      b.textContent = on ? 'Weniger anzeigen' : 'Mehr anzeigen';
      ScrollTrigger.refresh();
    }));

    ScrollTrigger.create({
      trigger: routeSec,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: calm ? undefined : renderRoute,
      onRefresh: () => { buildRoute(); renderRoute(); },
    });
    buildRoute();
    renderRoute();

    // calm: the start, each stop and the two ways to book open once, as they come into view (CSS transitions on .is-on)
    if (calm && !reduced) {
      const once = (el, start, cls) => ScrollTrigger.create({ trigger: el, start, once: true, onEnter: () => el.classList.add(...cls) });
      once(R.start, 'top 92%', ['is-on']);
      R.rows.forEach((row) => once(row, 'top 80%', ['is-on', 'is-hit']));
      once(R.fork, 'top 85%', ['is-on']);
    }
  }

  /* ============================================================ 12. section 8 · Der Film (#statement) */

  // Manuel picked idea 1 (2026-09-20) and corrected it the same evening: the window must NOT go edge to
  // edge — it opens from a strip to an almost full-screen frame with Apple-sized rounded corners, standing
  // on a near-black graded ground, and the press is YouTube's own red button. A scrubbed mask, not a pin.
  // The film itself is only fetched from YouTube after that press (the live site's two-click rule, kept).
  const film = $('#statement');
  const F = film ? {
    stage: $('.hs-stage', film),
    frame: $('.hs-film', film),
    amb: $('.hs-amb', film),
    poster: $('.hs-poster', film),
    sheen: $('.hs-sheen', film),
    play: $('.hs-play', film),
    words: $('.hs-words', film),
    big: $('.hs-b', film),
    // every masked line of the big sentence — it was one line („Sie sehen Ihres.") until 2026-09-24, and
    // with `$` only the first of the three new lines would ever have risen
    bigIn: $$('.hs-b .hb-line-in', film),
    foot: $('.hs-foot', film),
    dev: $('.hs-dev', film),
  } : null;

  /** The big sentence as wide as the frame allows — „Sie sehen Ihres." until 2026-09-24, „Ihr Fahrzeug
      erstrahlt / in neuem Glanz." since (Manuel's pick B). The heading is `width: max-content`, so its
      width is its widest line, and that line is what gets fitted. Two passes: glyph advances round per
      pixel size, so one probe lands about 2 % off. */
  function fitFilm() {
    if (!F || !F.big) return;
    const cs = getComputedStyle(F.words);
    // since 2026-09-26 the line takes only a share of the frame (--hs-fit, hero.css) — „smaller", Manuel
    const fit = parseFloat(cs.getPropertyValue('--hs-fit')) || 1;
    const room = (F.words.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) * fit;
    if (!(room > 0)) return;
    let size = 100;
    F.big.style.maxWidth = 'none';        // it carries max-width:100%, which would clamp the measurement
    F.big.style.fontSize = `${size}px`;
    for (let i = 0; i < 2; i++) {
      const w = F.big.getBoundingClientRect().width;
      if (!w) break;
      size = Math.min(170, (size * room * 0.985) / w);
      F.big.style.fontSize = `${size.toFixed(2)}px`;
    }
    F.big.style.maxWidth = '';
  }

  function setupStatement() {
    if (!F) return;
    fitFilm();
    ScrollTrigger.addEventListener('refreshInit', fitFilm);

    // YouTube will not play an embed on a page served from a bare IP address — it answers
    // „Dieses Video ist nicht verfügbar". Only ever true for this local preview, so say so on screen
    // instead of letting it look like a broken video.
    if (F.dev && /^\d{1,3}(\.\d{1,3}){3}$/.test(location.hostname)) F.dev.hidden = false;

    // the press that loads YouTube — nothing reaches it before this
    F.play.addEventListener('click', () => {
      const id = F.play.dataset.video;
      const frame = document.createElement('iframe');
      frame.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
      frame.title = 'Elité Auto Aufbereitung — Film';
      frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      frame.allowFullscreen = true;
      F.frame.append(frame);
      film.classList.add('is-playing');
      ScrollTrigger.refresh();            // the phone frame turns 4:3 → 16:9, so the page got shorter
    });

    // the corner the window ends on, straight out of the stylesheet
    let rEnd = 30;
    // read it off the element, not off the variable: `--hs-r` is unregistered, so getPropertyValue
    // returns the literal `clamp(...)` text and parseFloat would give NaN
    const readR = () => {
      const inline = F.frame.style.borderRadius;
      F.frame.style.borderRadius = '';
      rEnd = parseFloat(getComputedStyle(F.frame).borderTopLeftRadius) || 30;
      F.frame.style.borderRadius = inline;
    };
    readR();
    ScrollTrigger.addEventListener('refreshInit', readR);

    if (reduced) {
      film.classList.add('is-open');
      F.foot.classList.add('is-on');
      gsap.set(F.bigIn, { y: 0, yPercent: 0 });
      F.frame.style.clipPath = `inset(0 0 0 0 round ${rEnd}px)`;
      F.amb.style.opacity = '.55';
      return;
    }
    // calm (the iPhone rule): the frame stands fully open — no mask scrubbed by the finger. The sentence writes itself
    // in once and the button row rises once, when each arrives.
    if (calm) {
      film.classList.add('is-open');
      F.frame.style.clipPath = `inset(0 0 0 0 round ${rEnd}px)`;
      F.amb.style.opacity = '.55';
      const write = hxWrite(F.bigIn, { paused: true });
      ScrollTrigger.create({ trigger: F.words, start: 'top 85%', once: true, onEnter: () => write.play() });
      ScrollTrigger.create({ trigger: F.foot, start: 'top 92%', once: true, onEnter: () => F.foot.classList.add('is-on') });
      return;
    }

    const bigWrite = hxWrite(F.bigIn, { paused: true });
    let written = false;
    ScrollTrigger.create({
      trigger: film,
      start: 'top bottom',
      end: 'top 18%',
      scrub: true,
      onUpdate: (self) => {
        const o = self.progress;                   // 0 = a strip in the middle, 1 = the open window
        const e = 1 - (1 - o) * (1 - o);           // most of the opening happens early, then it settles
        const k = 1 - e;
        const t = (k * 30).toFixed(2);             // top/bottom of the mask, in %
        const x = (k * 22).toFixed(2);
        const r = (rEnd + k * 22).toFixed(1);      // rounder while small, Apple-sized when open
        F.frame.style.clipPath = `inset(${t}% ${x}% ${t}% ${x}% round ${r}px)`;
        F.frame.style.borderRadius = `${r}px`;     // keeps the hairline on the same corner
        F.poster.style.transform = `scale(${(1 + k * 0.12).toFixed(4)})`;
        F.amb.style.opacity = (e * 0.6).toFixed(3);
        F.sheen.style.transform = `translate3d(${(-130 + e * 260).toFixed(1)}%, 0, 0)`;
        film.classList.toggle('is-open', o > 0.25);
        // three lines since 2026-09-24, written in like every other heading (write.js, 2026-09-25). One
        // timeline played forwards and back, so a quick scroll back simply turns the writing round.
        if (o > 0.55 && !written) {
          written = true;
          bigWrite.timeScale(1).play();
        } else if (o < 0.5 && written) {
          written = false;
          bigWrite.timeScale(2.2).reverse();
        }
      },
    });

    ScrollTrigger.create({
      trigger: F.foot,
      start: 'top 92%',
      onToggle: (self) => F.foot.classList.toggle('is-on', self.isActive),
    });
  }

  /* ============================================================ 13. section 9 · Das Register (#faq) */

  // Manuel picked idea 3 (2026-09-20): the FAQ as the back pages of a printed manual. Every rule draws
  // itself left to right as its row arrives, the number sets in the accent, one hairline spine runs down
  // between the numbers and the text as you read, and an answer is written across rather than faded in.
  // One row open at a time — the register stays the same shape however much you read.
  const faq = $('#faq');
  const foot = $('.hf');
  const Q = faq ? {
    title: $('.hq-title', faq),
    reg: $('.hq-reg', faq),
    spine: $('.hq-spine', faq),
    rows: $$('.hq-row', faq),
    grps: $$('.hq-grp', faq),
    cats: $$('.hq-cat', faq),
  } : null;

  /** open or close one row, animating its measured height (never `auto`, which cannot be tweened) */
  function turnRow(row, on) {
    const panel = $('.hq-a', row);
    const inner = $('.hq-a-in', row);
    const btn = $('.hq-btn', row);
    if (!panel || !inner) return;
    btn.setAttribute('aria-expanded', on ? 'true' : 'false');
    row.classList.toggle('is-open', on);
    gsap.killTweensOf(panel);
    const to = on ? inner.offsetHeight : 0;
    if (!on) panel.style.height = `${panel.offsetHeight}px`;   // leave `auto` before closing
    if (reduced) {
      gsap.set(panel, { height: on ? 'auto' : 0 });
      return;
    }
    gsap.to(panel, {
      height: to,
      duration: on ? 0.74 : 0.44,
      ease: on ? 'expo.out' : 'power2.inOut',
      onComplete: () => { if (on) panel.style.height = 'auto'; ScrollTrigger.refresh(); },
    });
  }

  function setupRegister() {
    if (!Q || !Q.rows.length) return;
    // the head is held at the top of the screen while the register runs past it, so the rail and every
    // group anchor have to hang exactly under it — and its height moves with the fitted title
    const head = $('.hq-head', faq);
    const syncHead = () => faq.style.setProperty('--hq-head-h', `${head.offsetHeight}px`);
    /* 2026-12-19, review (one FAQ look, the /pflegeplan one): „Häufige Fragen." is a 40 px heading set by design.css —
       no longer fitted to the width or written in on scroll — and every answer starts closed. */
    syncHead();
    ScrollTrigger.addEventListener('refreshInit', syncHead);
    window.addEventListener('resize', syncHead);

    // one open at a time, all closed at the start
    Q.rows.forEach((row) => {
      const btn = $('.hq-btn', row);
      btn.addEventListener('click', () => {
        const isOpen = row.classList.contains('is-open');
        Q.rows.forEach((other) => { if (other !== row && other.classList.contains('is-open')) turnRow(other, false); });
        turnRow(row, !isOpen);
      });
    });

    // the rules draw themselves, in the order you meet them
    [...Q.rows, ...Q.grps, ...$$('.hf-row, .hf-end', foot || document)].forEach((el) => {
      if (reduced) { el.classList.add('is-in'); return; }
      ScrollTrigger.create({ trigger: el, start: 'top 94%', once: true, onEnter: () => el.classList.add('is-in') });
    });

    // the strip marks the group you are reading
    Q.grps.forEach((g, i) => {
      const cat = Q.cats.find((c) => c.dataset.cat === g.dataset.cat);
      if (!cat) return;
      const next = Q.grps[i + 1];
      ScrollTrigger.create({
        trigger: g,
        start: 'top 38%',
        endTrigger: next || Q.reg,
        end: next ? 'top 38%' : 'bottom 38%',
        onToggle: (self) => cat.classList.toggle('is-now', self.isActive),
      });
    });

    // the spine grows down the page while you read the register
    // 2026-12-19: calm pages (the iPhone rule) and the hidden spine (hero.css, § 3.1 — no number gutter) never scrub it
    if (Q.spine) {
      if (reduced || calm || getComputedStyle(Q.spine).display === 'none') {
        Q.spine.style.transform = 'scaleY(1)';
      } else {
        Q.spine.style.transform = 'scaleY(0)';
        ScrollTrigger.create({
          trigger: Q.reg,
          start: 'top 84%',
          end: 'bottom 64%',
          scrub: true,
          onUpdate: (self) => { Q.spine.style.transform = `scaleY(${self.progress.toFixed(4)})`; },
        });
      }
    }
  }

  /* ============================================================ boot */

  function intro() {
    const GAP = 0.18;
    if (conductor) {
      // 2026-12-10: the first film opens in its column, the others open on their first photo
      films[0].panel.idx = -1;
      ORDER.forEach((name, i) => {
        const p = panels[name];
        if (p === films[0].panel) { fq = 1; lead = p; swap(p, i * GAP, films[0].i); prime(films[1].panel.slides[films[1].i].img); }
        else { p.photoAt = 0; swap(p, i * GAP, p.photos[0]); }
      });
    } else ORDER.forEach((name, i) => swap(panels[name], i * GAP));
    // One short establishing beat once all three photos stand, then the loop never stops.
    gsap.delayedCall(onePhoto ? BEAT : GAP * (ORDER.length - 1) + WIPE + 0.6, loop);

    const tl = gsap.timeline()
      .fromTo('.hx-copy-main .hx-label', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.94, ease: 'power1.inOut' }, 0.8)
      .add(hxWrite('.hx-line-in'), 0.9)
      // ⭐ 2026-10-18 — the sentence under the headline is no longer faded in: it is painted with the page (index.html
      // dropped its hx-reveal). Google measures it as the page's largest text, and while it waited for this tween the
      // phone test read 15.6 s (A/B on a local copy: 15.9 → 2.6 s). A fromTo here would hide it again at once.
      // Superseded (rule 2): ~~.fromTo('.hx-copy-main .hx-lede', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.94, ease: 'power1.inOut' }, 1.15)~~
      .fromTo('.hx-copy-side .hx-reveal', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.94, ease: 'power1.inOut', stagger: 0.09 }, 1.3);
    // 2026-11-04: the Winterpaket's card arrives last, with the same rise (after 20.12. it is gone — no empty tween)
    if ($('.hx-winter.hx-reveal')) tl.fromTo('.hx-winter.hx-reveal', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.94, ease: 'power1.inOut' }, 1.55);
  }

  function showStatic() {
    Object.values(panels).forEach((p) => {
      p.idx = 0;
      prime(p.slides[0].img); // 2026-10-18: drop a phone's 1-pixel stand-in, or a window narrowed later shows two empty columns
      gsap.set(p.slides[0].el, { visibility: 'visible', zIndex: 2 });
    });
    gsap.set('.hx-line-in', { yPercent: 0 });
    gsap.set('.hx-reveal', { opacity: 1, y: 0 });
  }

  const firstImages = ORDER.map((name) => panels[name].slides[0].img);
  const decoded = Promise.all(firstImages.map((img) => (img.decode ? img.decode().catch(() => {}) : Promise.resolve())));
  const timeout = new Promise((resolve) => setTimeout(resolve, 2500));

  // The display weight must be in before fitSlogan measures, or it fits the fallback face.
  // ⭐ 2026-10-18 — speed fix 3: Playfair Display Italic is no longer loaded or waited for. Nothing on this page is
  // drawn in it any more (the headline is Inter; the menu is forced to Inter in design.css; .hx-title--duo matches
  // nothing), yet the intro waited up to 3 s for its 22 KB. Superseded (rule 2): ~~const HEAD_TOP = 'italic 400 100px
  // "Playfair Display"'~~ and ~~document.fonts.load(HEAD_TOP, 'Perfektion trifft')~~ in the race below, plus the late
  // refit after boot. A two-face headline (.hx-title--duo) would need both back.
  const fontsIn = Promise.all([
    document.fonts.ready,
    document.fonts.load('650 100px Inter', 'Sorgfalt fährt vor.').catch(() => {}),
    document.fonts.load('700 100px Inter', 'Präzision.').catch(() => {}),
  ]);
  Promise.all([Promise.race([decoded, timeout]), Promise.race([fontsIn, new Promise((r) => setTimeout(r, 3000))])])
    .then(() => {
      measure();
      fitSlogan();
      fitHero();
      // a hook for type tests (the font lab of 2026-09-19 used it; archived in _archive/2026-09-19-fontlab/)
      window.hxFitHero = fitHero;
      window.dispatchEvent(new Event('hx:ready'));
      // (2026-10-18: the late Playfair refit that stood here is gone with the font — speed fix 3)
      // The van's range ends where the cover phase begins: rise + hold, in stage heights (the
      // stage is 100lvh, so this stays right on phones whose toolbar changes the viewport).
      const stageEl = $('.hx-stage');
      const travel = () => {
        const cs = getComputedStyle(hero);
        const vh = parseFloat(cs.getPropertyValue('--hx-rise')) + parseFloat(cs.getPropertyValue('--hx-hold'));
        return (vh / 100) * stageEl.offsetHeight;
      };
      const setLanding = (self) => { landY = Math.round(self.start + (self.end - self.start) * landAt); };
      // calm (the iPhone rule): no pin, no rising van, no stop on the slogan. The van is its own block under the hero
      // (moved there at load, § 3), and its slogan writes itself in once, when the picture is well on screen.
      if (calm) {
        ScrollTrigger.addEventListener('refreshInit', () => { fitSlogan(); fitHero(); });
        ScrollTrigger.create({ trigger: van, start: 'top 55%', once: true, onEnter: showSlogan });
      }
      const heroTrigger = calm ? null : ScrollTrigger.create({
        trigger: hero,
        start: 'top top',
        end: () => `+=${travel()}`,
        invalidateOnRefresh: true,
        onUpdate: (self) => render(self.progress, self.direction),
        onRefresh: (self) => {
          measure();
          fitSlogan();
          fitHero();
          setLanding(self);
          render(self.progress);
        },
      });
      if (heroTrigger) {
        setLanding(heroTrigger);
        render(0);
      }
      setupStrip();
      setupCraft();
      setupWork();
      setupBeforeAfter();
      setupPackages();
      setupRoute();
      setupStatement();
      setupRegister();
      ScrollTrigger.refresh(); // the strip set its own height, sections 3–6 fitted their type: re-read the page
      if (reduced) showStatic();
      else intro();

      // ⚠ 2026-09-25, Manuel: „The FAQ button in the navigation bar does not work." On every other page it
      // is `index.html#faq` — and this file starts with scrollTo(0, 0) (manual restoration), so the browser's
      // own jump to the anchor was undone and the home page opened on the hero. Now that the pins have
      // their height, go to the anchor ourselves — instantly: gliding 11 000 px through the hero is not arriving.
      const hash = location.hash;
      let target = null;
      try { target = hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1))); } catch { /* a malformed hash: stay on the hero */ }
      if (target) {
        // The page still settles for a moment after this (late refits, a refresh): measured 81 px of drift
        // at 1905×916, enough to hide the first FAQ question under its sticky heading. So aim again on
        // every refresh and once more after the settle, then let go.
        const go = () => {
          jumpUntil = performance.now() + 2000;
          const top = anchorTop[hash] ? anchorTop[hash]() : target.getBoundingClientRect().top + window.scrollY;
          window.scrollTo({ top, behavior: 'instant' });
        };
        go();
        ScrollTrigger.addEventListener('refresh', go);
        setTimeout(() => { go(); ScrollTrigger.removeEventListener('refresh', go); }, 1200);
      }

      // Superseded 2026-10-18 (rule 2): ~~$$('.hx-slide img').forEach((img) => img.decode && img.decode().catch(() => {}))~~
      // — the photos no longer all come with the page; swap() primes and decodes each one a beat ahead (prime()).
      // The van and the strip below wait too (speed fixes 2 and 4). The van is handed over now — the page has painted
      // and the first photos are in — and the strip 6 s into the intro or when the van lands, whichever is first.
      // (First tried: the van after 4 s. The check of 2026-10-18 measured an empty van frame for 66–133 ms when the
      // visitor scrolled between ~2.2 and 4.4 s; handed over here it lands at 0.7–1.0 s. Superseded (rule 2):
      // ~~gsap.delayedCall(4, primeVan)~~.)
      primeVan();
      gsap.delayedCall(6, warmStrip);
    });
})();
