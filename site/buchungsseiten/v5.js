/* Version 5, „Stapel": one big card in front, like the wallet on a phone. Every answered question moves to the back and stays readable
   at its top edge; one tap brings it to the front again. Inside the card: only big words in rows. Fog lies on the floor in front. */
import { start, setCarArt, S, mark, hit, markOf, more, pick, esc, eur, icon, ASK, PLACES, CARS, MOBILE_SURCHARGE, carPrice, tabs, servicesOf, totalText, whenRows, itemsText, placeText, whenText, contactForm, receipt, REPLY, base, $, $$ } from './core.js';
import { shell } from './shell.js';
import { makeSky } from './sky.js';
import { carArt } from './cars.js';

setCarArt(carArt);
const sky = makeSky({ mode: 'fade', set: ['c', 'b', 'd', 'a', 'e', 'f'], dust: 40, parallax: 14, mist: true });
const deck = (inner, extra = '') => `<div class="deck"><div class="deck-top"><h1 class="ask" tabindex="-1">${ASK[S.step]}</h1>${extra}</div>${inner}</div>`;
const row = (a, w, line, price, more = '', art = '', sign = mark) => `<div class="card row" ${a}>${art}<span class="word">${esc(w)}</span><span class="line">${esc(line)}</span>${more}<span class="price">${price}</span>${sign}</div>`;
start({
  shell() {
    shell(); const s = $('#stage');
    s.insertAdjacentHTML('afterbegin', `<div class="pile">${[0, 1, 2, 3].map((i) => `<button class="past" type="button" data-act="goto" data-v="${i}" data-past="${i}"><span></span><b></b></button>`).join('')}</div>`);
  },
  sky(step, dir) { sky(step, dir); document.documentElement.style.setProperty('--s', Math.min(step, 5)); },
  service() { const l = servicesOf(S.tab); return deck(l.length > 5 ? `<div class="cards cards--small" data-n="${l.length}">${l.map((s) => base.small(s)).join('')}</div>`
    : `<div class="cards rows" data-n="${l.length}">${l.map((s) => row(pick(s.id), s.word, s.line, esc(s.price), more(s), hit(s), markOf(s))).join('')}</div>`, tabs()); },
  place: () => deck(`<div class="cards rows" data-n="3">${PLACES.map((p) => row(`data-act="place" data-v="${p.v}" role="button" tabindex="0"`, p.word, p.line, p.v === 'mobil' ? `+ ${eur(MOBILE_SURCHARGE)}` : '')).join('')}</div>`),
  carCard: (c, w) => row(`data-act="size" data-v="${c.id}" role="button" tabindex="0"`, w.word, w.line, `<span data-carprice="${c.id}">${carPrice(c)}</span>`, '', `<span class="car">${carArt(c.id)}</span>`),
  vehicle() { const d = document.createElement('div'); d.innerHTML = base.vehicle.call(this); const c = $('.cards', d); c.className = 'cards rows rows--car'; return deck(c.outerHTML); },
  date() { return deck(base.date().replace(/^<h1.*?<\/h1>/, '')); },
  contact: () => deck(`<div class="form5">${contactForm()}</div>`),
  done: () => `<div class="deck deck--done"><h1 class="ask" tabindex="-1">Danke.</h1><p class="line">${esc(REPLY)}</p><div class="done-when">${whenRows()}</div>${S.photoWarning ? `<p class="note is-warn">${esc(S.photoWarning)}</p>` : ''}${base.done().match(/<div class="done-acts">[\s\S]*<\/div>/)[0].replace(/<\/div>$/, '')}</div>`,
  sync() {
    const say = [[itemsText(), S.items.length ? totalText() : ''], [placeText(), S.mode === 'mobil' ? `+ ${eur(MOBILE_SURCHARGE)}` : ''], [S.size ? CARS[S.size.id].word : '', ''], [whenText(), '']];
    $$('.past').forEach((el, i) => { const dep = Math.min(S.step, 4) - i; el.style.setProperty('--dep', dep); el.classList.toggle('is-back', dep > 0); el.disabled = dep <= 0 || S.step === 5; $('span', el).textContent = say[i][0]; $('b', el).textContent = say[i][1]; el.setAttribute('aria-label', `${ASK[i]} ${say[i][0]}, ändern`); });
  },
});
