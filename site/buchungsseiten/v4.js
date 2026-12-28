/* Version 4, „Karussell": one thing at a time, very big. The neighbours stand behind it in the dark. One long sky slides along with every
   move. Arrow keys, swipe, a click on a neighbour or the round buttons turn it; „Wählen" takes what is in front. */
import { start, setCarArt, S, act, servicesOf, svc, has, tabs, title, pic, esc, eur, icon, PLACES, CARS, VEHICLE_SIZES, MOBILE_SURCHARGE, carPrice, base, $, $$, reduced } from './core.js';
import { shell } from './shell.js';
import { makeSky } from './sky.js';
import { carArt } from './cars.js';

setCarArt(carArt);
const sky = makeSky({ mode: 'pano', dust: 54, parallax: 14 });
const front = { aio: 1, place: 0, vehicle: 2 };                       // what stands in front first
const key = () => (S.step === 0 ? S.tab : S.step === 1 ? 'place' : 'vehicle');
const list = () => (S.step === 0 ? servicesOf(S.tab).map((s) => ({ id: s.id, act: 'pick', word: s.word, line: S.tab === 'aio' ? s.parts.join(', ') : s.line, price: s.price, img: s.img, info: true, call: s.phoneOnly }))
  : S.step === 1 ? PLACES.map((p) => ({ id: p.v, act: 'place', word: p.word, line: p.line, price: p.v === 'mobil' ? `+ ${eur(MOBILE_SURCHARGE)}` : '', img: p.img }))
    : VEHICLE_SIZES.map((c) => ({ id: c.id, act: 'size', word: CARS[c.id].word, line: CARS[c.id].line, price: carPrice(c), car: c.id })));
const attr = (x) => (x.act === 'pick' ? `data-id="${x.id}"` : `data-v="${x.id}"`);
const at = () => { const n = list().length; return Math.min(front[key()] ?? 0, n - 1); };
const chosen = (x) => (x.act === 'pick' ? has(x.id) : x.act === 'place' ? (x.id === 'mobil' ? S.mode === 'mobil' : S.place === x.id) : S.size?.id === x.id);

const say = (x) => `<div class="say" aria-live="polite"><h2 class="giant">${esc(x.word)}</h2><p class="line">${esc(x.line)}</p>
    <div class="buy">${x.price || x.car ? `<span class="price"${x.car ? ` data-carprice="${x.car}"` : ''}>${esc(x.price)}</span>` : ''}<button class="btn btn--main take" type="button" data-act="${x.act}" ${attr(x)} data-go="1">Wählen</button>${x.info ? `<button class="more" type="button" data-act="info" data-id="${x.id}" aria-label="Details zu ${esc(x.word)}">Details</button>` : ''}</div></div>`;
const reel = () => { const l = list(); const c = l.findIndex(chosen); if (c >= 0) front[key()] = c; const f = at();   // what is chosen already stands in front
  return `<div class="cards reel ${l[0].car ? 'reel--car' : ''}" data-n="${l.length}"><div class="ring">${l.map((x) => `<button class="slab" type="button" tabindex="-1" data-act="${x.act}" ${attr(x)} aria-label="${esc(x.word)}">${x.car ? carArt(x.car) : `<img src="${pic(x.img, 1400)}" data-img="${x.img}" alt="" decoding="async" draggable="false">`}</button>`).join('')}</div>
    ${say(l[f])}<button class="round turn turn--l" type="button" data-act="turn" data-v="-1" aria-label="Vorherige Auswahl">${icon.left}</button><button class="round turn turn--r" type="button" data-act="turn" data-v="1" aria-label="Nächste Auswahl">${icon.right}</button></div>`; };

function place() {
  const f = at(); const all = $$('.step:not(.is-out) .slab'); if (!all.length) return;
  all.forEach((el, i) => { const d = i - f; el.style.setProperty('--d', d); el.style.setProperty('--a', Math.abs(d)); el.style.setProperty('--s', Math.sign(d)); el.classList.toggle('is-front', d === 0); el.style.zIndex = 10 - Math.abs(d); });
  $$('.step:not(.is-out) .turn').forEach((b) => { b.disabled = b.dataset.v === '-1' ? f === 0 : f === all.length - 1; });
  $('.sky-pano')?.style.setProperty('--at', ((S.step + (all.length > 1 ? f / (all.length - 1) : 0) * .55) / 5).toFixed(3));
}
function turn(i) {
  const l = list(); const n = Math.max(0, Math.min(l.length - 1, i)); if (n === at()) return; const dir = n > at() ? 1 : -1; front[key()] = n; place();
  const old = $('.step:not(.is-out) .say'); const box = document.createElement('div'); box.innerHTML = say(l[n]); const neu = box.firstElementChild; const keep = document.activeElement?.closest('.say'); old.style.setProperty('--from', `${dir * 60}px`); old.classList.add('is-in'); old.replaceChildren(...neu.childNodes); if (keep) $('.take', old).focus({ preventScroll: true }); mark();   // the box stays, so a screen reader reads the new words
}
function mark() { const l = list(); const x = l[at()]; const b = $('.step:not(.is-out) .take'); if (!b || !x) return; const on = chosen(x); const w = x.call ? 'Anrufen' : on ? (x.act === 'pick' ? 'Entfernen' : 'Gewählt') : 'Wählen'; if (b.textContent !== w) b.textContent = w; b.setAttribute('aria-label', `${x.word}: ${w}`); b.removeAttribute('aria-pressed'); $$('.step:not(.is-out) .slab').forEach((el, i) => el.classList.toggle('is-on', !!l[i] && chosen(l[i]))); }

start({
  shell, sky(step, dir) { sky(step, dir); requestAnimationFrame(place); },
  service: () => `${title()}${tabs()}${S.tab === 'extras' ? `<div class="cards cards--small" data-n="17">${servicesOf('extras').map((s) => base.small(s)).join('')}</div>` : reel()}`,
  place: () => `${title()}${reel()}`, vehicle: () => `${title()}${reel()}`,
  after: () => { place(); mark(); },
  sync: mark,
  act(name, d) {
    if (name === 'turn') { turn(at() + +d.v); return true; }
    if (['pick', 'place', 'size'].includes(name) && !d.go && S.step < 3 && S.tab !== 'extras' | S.step > 0 && !S.modal) { const i = list().findIndex((x) => x.id === (d.id ?? d.v)); if (i >= 0 && i !== at()) { turn(i); return true; } }
    return false;
  },
});
addEventListener('keydown', (e) => { if (S.step > 2 || S.modal || !$('.step:not(.is-out) .reel') || e.target.matches('input,.tab')) return; if (e.key === 'ArrowRight') { e.preventDefault(); turn(at() + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); turn(at() - 1); } });
let sx = null; let moved = false;
addEventListener('pointerdown', (e) => { sx = e.target.closest?.('.reel') ? e.clientX : null; moved = false; }, { passive: true });
addEventListener('pointerup', (e) => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 44) { moved = true; setTimeout(() => { moved = false; }, 60); turn(at() + (dx < 0 ? 1 : -1)); } }, { passive: true });
document.addEventListener('click', (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
