/* Version 6, „Ein Blick": no steps. Service, place, car, date and price lie next to each other on one screen; tap four times, done.
   Only name and photo come after that. On a phone the same cards fold: the open question is big, the answered ones are one line. */
import { start, setCarArt, sayPlain, S, act, go, sync, canLeave, MISSING, mark, hit, markOf, more, pick, esc, eur, ab, icon, PLACES, CARS, VEHICLE_SIZES, MOBILE_SURCHARGE, carPrice, tabs, servicesOf, totals, totalText, duration, itemsText, placeText, whenText, contactForm, receipt, calendar, paintDate, $, $$ } from './core.js';
import { shell } from './shell.js';
import { makeSky } from './sky.js';
import { carArt } from './cars.js';

setCarArt(carArt); sayPlain();
const sky = makeSky({ mode: 'fade', set: ['b', 'b', 'b', 'b', 'e', 'f'], dust: 40, parallax: 14 });
const phone = matchMedia('(max-width:900px)'); let open = 0; let shape = '';
const NAMES = ['Service', 'Ort', 'Auto', 'Termin'];
const tile = (i, inner, extra = '') => `<section class="card tile tile--${i}" data-tile="${i}"><header class="tile-h"><h2><button type="button" data-act="fold" data-v="${i}"><span>${NAMES[i]}</span><span data-ans="${i}"></span></button></h2>${extra}</header><div class="tile-b">${inner}</div></section>`;
const cell = (s) => `<div class="cell" ${pick(s.id)}>${hit(s)}${markOf(s)}<span class="word">${esc(s.word)}</span><span class="line">${esc(s.line)}</span><span class="cell-f"><span class="price">${esc(s.price)}</span>${more(s)}</span></div>`;
const services = () => { const l = servicesOf(S.tab); return `<div class="cells ${l.length > 5 ? 'cells--many' : ''}" data-n="${l.length}">${l.map(cell).join('')}</div>`; };

// before a service is chosen nobody knows how long the job takes, so the week stands there quietly and nothing can be tapped
const idle = () => { const d0 = new Date(); d0.setDate(d0.getDate() - (d0.getDay() + 6) % 7); return `<div class="days is-idle" aria-hidden="true">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((n, i) => { const d = new Date(d0); d.setDate(d0.getDate() + i); return `<span class="day"><span class="day-d">${n}</span><span class="day-n">${d.getDate()}</span></span>`; }).join('')}</div><p class="note">Wählen Sie zuerst einen Service.</p>`; };
const ready = () => [0, 2, 1, 3].find((i) => !canLeave(i)) ?? -1;       // first open question, -1 when all four are answered
const answers = () => [itemsText(), placeText(), S.size ? CARS[S.size.id].word : '', whenText()];
function fold(i) { open = i; $$('.tile').forEach((t) => { const on = +t.dataset.tile === open; t.classList.toggle('is-open', on); const b = $('.tile-h h2 button', t); if (!b) return; b.disabled = !phone.matches; if (phone.matches) b.setAttribute('aria-expanded', String(on)); else b.removeAttribute('aria-expanded'); }); }
phone.addEventListener('change', () => { if (S.step === 0) { fold(open); sync(); } });

start({
  noAuto: true,
  shell() { shell(); $('.bar').remove(); $('.steps').parentElement.innerHTML = '<p class="page-t">Termin buchen</p>'; },
  sky,
  service: () => `<h1 class="sr" tabindex="-1">Termin buchen</h1><div class="bento">
      ${tile(0, services(), tabs())}
      ${tile(2, `<div class="cells cells--car" data-n="5">${VEHICLE_SIZES.map((c) => `<button class="cell" type="button" data-act="size" data-v="${c.id}"><span class="car">${carArt(c.id)}</span><span class="word">${CARS[c.id].word}</span><span class="line">${CARS[c.id].line}</span>${mark}</button>`).join('')}</div>`)}
      ${tile(1, `<div class="cells cells--place" data-n="3">${PLACES.map((p) => `<button class="cell" type="button" data-act="place" data-v="${p.v}">${mark}<span class="word">${p.word}</span><span class="line">${p.v === 'mobil' ? `Anfahrt + ${eur(MOBILE_SURCHARGE)}` : p.line}</span></button>`).join('')}</div>`)}
      ${tile(3, '<div class="cal" id="cal"></div>')}
      <section class="card tile tile--sum"><div class="sumline"><button type="button" data-act="sum" class="big"><span>Gesamt</span><b data-out="total"></b></button></div><button class="btn btn--main go" type="button" data-act="next">Weiter</button><div id="hint" role="status"></div></section></div>`,
  calendar: () => (S.items.length ? calendar() : idle()),
  contact: () => `<h1 class="ask" tabindex="-1">Fast fertig.</h1><div class="talk"><div class="sheet sheet--form">${contactForm()}</div><div class="side">${receipt()}<button class="side-sum" type="button" data-act="sum"><span data-out="what"></span><b data-out="total"></b></button><div class="side-b"><button class="btn" type="button" data-act="back">Zurück</button><button class="btn btn--main go" type="button" data-act="next"><span data-out="next"></span></button><div id="hint" role="status"></div></div></div></div>`,
  tab() { const old = $('.tile--0 .cells'); const d = document.createElement('div'); d.innerHTML = services(); old.replaceWith(d.firstElementChild); $('.tile--0 .cells').classList.add('is-in'); return true; },
  after(el, step) { if (step === 0) { shape = ''; fold(Math.max(0, ready())); } },
  act(name, d) {
    if (name === 'fold') { fold(+d.v); sync(); return true; }
    if (name === 'next' && S.step === 0) { const i = ready(); if (i < 0) go(4); else { S.hint = MISSING[i]; fold(i); const t = $(`.tile--${i}`); t.classList.remove('is-call'); void t.offsetWidth; t.classList.add('is-call'); sync(); clearTimeout(act.h); act.h = setTimeout(() => { S.hint = null; sync(); }, 2800); } return true; }
    if (phone.matches && S.step === 0 && !S.modal && ['place', 'size', 'slot', 'day'].includes(name)) setTimeout(() => { const i = ready(); if (i < 0) return; fold(i); sync(); $(`.tile--${i} h2 button`)?.focus({ preventScroll: true }); }, 520);
    return false;
  },
  sync(root) {
    if (S.step !== 0) return;
    const d = duration(); const sig = `${S.items.length > 0}|${d.multiDay}|${d.spanDays}|${d.durationMin}|${S.mode}|${S.place}`;
    if (sig !== shape) { shape = sig; paintDate(); return; }
    answers().forEach((a, i) => { const el = $(`[data-ans="${i}"]`, root); if (el && el.textContent !== a) el.textContent = a; $(`.tile--${i}`, root)?.classList.toggle('is-done', canLeave(i)); });
    $$('.cells', root).forEach((el) => el.classList.toggle('has-on', !!$('.is-on', el)));
    const go0 = $('.tile--sum .go', root); if (go0) { const ok = ready() < 0; go0.classList.toggle('is-ready', ok); go0.setAttribute('aria-disabled', String(!ok)); }
    const o = $('.big b', root); if (o) { o.textContent = S.items.length ? totalText() : '0\u00a0€'; const t = totals(); $('.big span', root).textContent = t.onRequest ? 'Gesamt, plus Aufpreis' : S.size && t.anySized ? `Gesamt für ${CARS[S.size.id].word}` : 'Gesamt'; }
  },
});
