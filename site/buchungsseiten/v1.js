/* Version 1, „Glas": clear glass cards floating in front of the clouds. They lean towards the pointer and catch the light. */
import { start, setCarArt, hit, markOf, more, pick, esc } from './core.js';
import { shell } from './shell.js';
import { makeSky, lean } from './sky.js';
import { carArt } from './cars.js';

setCarArt(carArt);
const sky = makeSky({ mode: 'fade', dust: 46, parallax: 16 });
start({
  shell() { shell(); lean(document.querySelector('#stage'), '.card:not(.card--small)', 7); },
  sky,
  card: (s) => `<article class="card glass" ${pick(s.id)}>${hit(s)}<i class="glare" aria-hidden="true"></i>${markOf(s)}
      <h2 class="word">${esc(s.word)}</h2><p class="line">${esc(s.line)}</p>
      <div class="foot"><span class="price">${esc(s.price)}</span>${more(s)}</div></article>`,
});
