/* ===================================================================================
   „Kontakt" — kontakt.html, „Die Tür".

   Three things move, and nothing else:
     1. the way in reveals (Apple's 30 px / 940 ms, the reveal the whole site uses);
     2. the two addresses arrive one after the other, because they are read as a pair;
     3. (gone 2026-12-19) the old photograph drift. On phones (iPhone rule) only 1 runs; the rest is just there.

   Same safety net as arbeit.js, endstufe.js, mobil.js and recht.js: everything starts
   hidden and only a tween shows it, so a paused animation frame must never leave a
   telephone number invisible. The closing strip and the last band use `top bottom`,
   not a percentage — measured on the legal pages, a short element at the end of a page
   never reaches `top 88%` and stays hidden forever.
   =================================================================================== */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const head = $('.ko-head');
  if (!head) return;

  /* „Mehr anzeigen" (2026-12-19, NO-AI-LOOK § 3.1) — the /pflegeplan .pp-mb pattern: the rest of a long
     sentence is in the DOM, CSS folds it away under .hx-js, this button opens and closes it. Wired before
     any animation code, so it works with reduced motion and without GSAP too. */
  $$('.ko-mb').forEach((b) => b.addEventListener('click', () => {
    const on = b.getAttribute('aria-expanded') !== 'true';
    const rest = document.getElementById(b.getAttribute('aria-controls'));
    if (rest) rest.classList.toggle('is-open', on);
    b.setAttribute('aria-expanded', String(on));
    b.textContent = on ? 'Weniger anzeigen' : 'Mehr anzeigen';
  }));

  const showAll = () => $$('.ko-reveal').forEach((el) => { el.style.opacity = '1'; el.style.transform = 'none'; });

  if (reduced || !window.gsap) { showAll(); return; }
  /* Manuel's iPhone rule: no scroll-driven effects on phones. On a phone everything below the way in is
     simply there; only the headline is written in once, on load. */
  const phone = matchMedia('(max-width: 719px), (hover: none) and (pointer: coarse)').matches;
  gsap.registerPlugin(ScrollTrigger);

  /* `freeScale` used to live here, stripping GSAP's inline `scale: none` so a CSS `:active`
     rule could work. `press.js` animates with the Web Animations API instead, which sits above
     inline styles in the cascade, so nothing has to be stripped any more. */
  const freeScale = () => {};

  /* 1 — the way in. ⚠ 2026-09-25, Manuel: „when you click on Kontakt, you get to a black page". This
     tween was missing — the header's three `.ko-reveal`s started hidden and nothing ever showed them,
     so the page opened on an empty black band above the addresses. Same numbers as mobil.js/endstufe.js. */
  /* The headlines are WRITTEN in, letter by letter (write.js, 2026-09-25). They carry `.ko-reveal` in
     the markup, which CSS starts at opacity 0 — so they are taken out of the fades and shown, and their
     letters are hidden instead. */
  const HEADS = '.ko-title, .ko-h, .ko-area-h, .ko-end-t';
  const fades = (root) => $$('.ko-reveal', root).filter((el) => !el.matches(HEADS));
  const writeIn = (root) => { const hs = $$(HEADS, root); if (hs.length) gsap.set(hs, { opacity: 1 }); return hxWrite(hs); };

  gsap.fromTo(fades(head), { y: 30, opacity: 0 },
    { y: 0, opacity: 1, duration: 0.94, ease: 'power1.inOut', stagger: 0.09, delay: 0.15 });
  gsap.timeline({ delay: 0.2 }).add(hxWrite($$('.ko-title > span', head)));
  gsap.set($('.ko-title', head), { opacity: 1 });

  /* 2 — the two addresses, then every other band as it arrives */
  // 2026-12-09: '.ko-hall' (the Nüziders hall band) fades in like the others
  ['.ko-where', '.ko-hall', '.ko-when', '.ko-ways', '.ko-area'].forEach((sel) => {
    const sec = $(sel);
    if (!sec) return;
    if (phone) { $$('.ko-reveal', sec).forEach((el) => { el.style.opacity = '1'; }); return; }
    const els = fades(sec);
    gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top 80%', once: true }, onComplete: () => freeScale(els) })
      .fromTo(els, { y: 28, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.9, ease: 'power1.inOut', stagger: 0.1 })
      .add(writeIn(sec), 0.05);
  });

  const end = $('.ko-end');
  if (end && phone) $$('.ko-reveal', end).forEach((el) => { el.style.opacity = '1'; });
  else if (end) {
    const els = fades(end);
    gsap.timeline({ scrollTrigger: { trigger: end, start: 'top bottom', once: true }, onComplete: () => freeScale(els) })
      .fromTo(els, { y: 28, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.9, ease: 'power1.inOut', stagger: 0.08 })
      .add(writeIn(end), 0.05);
  }

  /* 3 — (2026-12-19) the .ko-shot drift is gone: that band left the page on 2026-12-09, and a scrubbed
     drift would break the iPhone rule anyway. */

  /* the safety net — measured once in a preview pane that pauses requestAnimationFrame:
     `gsap.ticker.frame` stayed at 0 and the page read as blank. */
  setTimeout(() => { if (!window.gsap || gsap.ticker.frame === 0) showAll(); }, 2000);
})();
