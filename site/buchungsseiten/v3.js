/* Version 3, „Foto": his own photos as tall cards. The card under the pointer opens, the chosen one stays open. */
import { start, setCarArt, mark, hit, markOf, more, pick, pic, esc, eur, MOBILE_SURCHARGE } from './core.js';
import { shell } from './shell.js';
import { makeSky } from './sky.js';
import { carArt } from './cars.js';

setCarArt(carArt);
const sky = makeSky({ mode: 'fade', set: ['e', 'b', 'c', 'd', 'a', 'f'], dust: 30, parallax: 16 });
const shot = (n) => `<span class="shot" data-img="${n}"><img src="${pic(n, 1400)}" alt="" decoding="async"></span>`;
start({
  shell, sky,
  card: (s) => `<article class="card photo" ${pick(s.id)}>${hit(s)}${shot(s.img)}${markOf(s)}
      <div class="say"><h2 class="word">${esc(s.word)}</h2><p class="line">${esc(s.line)}</p><div class="foot"><span class="price">${esc(s.price)}</span>${more(s)}</div></div></article>`,
  placeCard: (p) => `<button class="card card--one photo" type="button" data-act="place" data-v="${p.v}">${shot(p.img)}${mark}
      <span class="say"><span class="word">${p.word}</span><span class="line">${p.line}</span><span class="foot"><span class="price">${p.v === 'mobil' ? `+ ${eur(MOBILE_SURCHARGE)}` : ''}</span></span></span></button>`,
});
