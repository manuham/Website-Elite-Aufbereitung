/* Version 2, „Weiß": solid white cards, real soft shadows, bright clouds behind. The big word says what you get. */
import { start, sayPlain, setCarArt, hit, markOf, more, pick, esc } from './core.js';
import { shell } from './shell.js';
import { makeSky, lean } from './sky.js';
import { carArt } from './cars.js';

setCarArt(carArt); sayPlain();
const sky = makeSky({ mode: 'fade', set: ['f', 'b', 'd', 'e', 'a', 'f'], dust: 0, parallax: 22 });
start({
  shell() { shell(); lean(document.querySelector('#stage'), '.card:not(.card--small)', 5); }, sky,
  card: (s) => `<article class="card" ${pick(s.id)}>${hit(s)}${markOf(s)}
      <h2 class="word">${esc(s.word)}</h2><p class="line">${esc(s.line)}</p>
      ${s.parts.length ? `<ul class="parts">${s.parts.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
      <div class="foot"><span class="price">${esc(s.price)}</span>${more(s)}</div></article>`,
});
