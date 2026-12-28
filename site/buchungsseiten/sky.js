/* The sky behind the booking: real looking clouds on black (pictures from _build/clouds.py), one per step.
   Only opacity and transform move, so it stays cheap on a phone. mode 'fade': the old sky drifts away to one side while the
   new one comes in. mode 'pano': one long sky that slides on with every step. dust: fine floating dust in the light. */
import { reduced } from './core.js';
const FADE = ['a', 'b', 'c', 'd', 'e', 'f'];

export function makeSky({ mode = 'fade', set = FADE, dust = 0, mist = false, parallax = 14, el = document.querySelector('.sky') } = {}) {
  const url = (n) => `url(assets/sky/${n}.webp)`;
  const layers = [];
  if (mode === 'pano') { const l = add('sky-pano'); l.style.backgroundImage = url('pano'); layers.push(l); }
  else set.forEach((n, i) => { const l = add('sky-l'); l.dataset.n = n; if (i === 0) l.style.backgroundImage = url(n); layers.push(l); });
  add('sky-tint'); add('sky-vig'); if (mist) { const m = document.createElement('div'); m.className = 'mist'; m.setAttribute('aria-hidden', 'true'); m.style.backgroundImage = url('mist'); el.after(m); }
  function add(c, tag = 'div') { const d = document.createElement(tag); d.className = c; el.append(d); return d; }
  // the other skies load after the first picture stands, so the first screen is quick
  addEventListener('load', () => setTimeout(() => { if (mode === 'fade') layers.forEach((l) => { l.style.backgroundImage ||= url(l.dataset.n); }); }, 400), { once: true });
  // One slow clock for everything that moves (30 pictures a second): the clouds drift, the dust floats, the pointer shifts the sky a
  // little. Twenty seconds after the last touch it all comes to rest, so an open page costs the computer nothing.
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches; const dustOn = dust && !reduced ? makeDust(add('sky-dust', 'canvas'), dust) : null; add('sky-grain');
  let px = 0; let py = 0; let x = 0; let y = 0; let last = 0; let t = 0; let pace = 1; let touched = performance.now(); let run = false;
  const tick = (now) => {
    if (document.hidden) { run = false; return; } if (now - last < 32) { requestAnimationFrame(tick); return; } const dt = Math.min(80, now - last) / 1000; last = now;
    const rest = now - touched > 20000; pace += ((rest ? 0 : 1) - pace) * .04; if (rest && pace < .004) { run = false; return; }
    t += dt * pace; x += (px - x) * .07; y += (py - y) * .07;
    if (!reduced) el.style.transform = `translate3d(${(x + Math.sin(t * .11) * 20).toFixed(2)}px,${(y + Math.sin(t * .083 + 1) * 11).toFixed(2)}px,0) scale(${(1.035 + Math.sin(t * .061) * .016).toFixed(4)})`;
    dustOn?.(dt * pace); requestAnimationFrame(tick);
  };
  const wake = () => { touched = performance.now(); if (!run && !reduced && !document.hidden) { run = true; last = performance.now(); requestAnimationFrame((n) => { last = n - 33; tick(n); }); } };
  ['pointermove', 'pointerdown', 'keydown', 'visibilitychange'].forEach((e) => document.addEventListener(e, wake, { passive: true })); wake();
  if (parallax && fine) addEventListener('pointermove', (e) => { px = (e.clientX / innerWidth - .5) * -parallax * 2; py = (e.clientY / innerHeight - .5) * -parallax * 1.4; }, { passive: true });
  return (step, dir = 'none') => {
    wake(); if (mode === 'pano') { layers[0].style.setProperty('--at', Math.min(step, 5) / 5); return; }
    const i = Math.min(step, layers.length - 1);
    layers.forEach((l, k) => { if (k === i) l.style.backgroundImage ||= url(l.dataset.n); const was = l.classList.contains('is-on'); l.classList.toggle('is-on', k === i); l.classList.toggle('is-left', k !== i && (was ? dir !== 'back' : k < i)); l.classList.toggle('is-right', k !== i && !(was ? dir !== 'back' : k < i)); });
  };
}

function makeDust(cv, n) {
  const c = cv.getContext('2d'); let W; let H; const P = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), z: .25 + Math.random() * .75, a: Math.random() * 6.3, s: .4 + Math.random() }));
  const size = () => { const r = Math.min(devicePixelRatio || 1, 1.5); W = cv.width = innerWidth * r; H = cv.height = innerHeight * r; }; size(); addEventListener('resize', size);
  return (dt) => { c.clearRect(0, 0, W, H);
    for (const p of P) { p.a += dt * .5 * p.s; p.x += (Math.sin(p.a) * .0025 + .0035 * p.z) * dt; p.y += (Math.cos(p.a * .8) * .003 - .0045 * p.z) * dt; if (p.x > 1.02) p.x = -.02; if (p.y < -.02) p.y = 1.02;
      const r = (.5 + p.z * p.z * 1.7) * (W / 1500); const lit = .25 + .75 * Math.exp(-(((p.x - .5) / .42) ** 2 + ((p.y - .42) / .36) ** 2)); c.globalAlpha = lit * (.18 + .5 * p.z) * (.7 + .3 * Math.sin(p.a * 2)); c.beginPath(); c.arc(p.x * W, p.y * H, r, 0, 6.3); c.fillStyle = '#fff'; c.fill(); } };
}

/** Cards answer the pointer: they lean a little and the light on them follows. Fine pointers only. */
export function lean(root, sel = '.card', deg = 5) {
  if (reduced || !matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  root.addEventListener('pointermove', (e) => { const el = e.target.closest?.(sel); if (!el) return; const b = el.getBoundingClientRect(); const x = (e.clientX - b.left) / b.width; const y = (e.clientY - b.top) / b.height;
    el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`); el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`); el.style.setProperty('--rx', `${((.5 - y) * deg).toFixed(2)}deg`); el.style.setProperty('--ry', `${((x - .5) * deg).toFixed(2)}deg`); }, { passive: true });
  root.addEventListener('pointerout', (e) => { const el = e.target.closest?.(sel); if (el && !el.contains(e.relatedTarget)) { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); } }, { passive: true });
}
