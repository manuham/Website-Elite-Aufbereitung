/* The frame around the steps: logo and steps on top, the stage, the dock with choice, sum and button. Same in every version. */
import { STEPS, icon, FACTS, TRY, HOME } from './core.js';
export function shell({ sum = 'what' } = {}) {
  const page = document.createElement('div'); page.id = 'page';
  page.innerHTML = `<header class="top"><a class="logo" href="${HOME}" aria-label="${TRY ? 'Elité, alle sechs Seiten ansehen' : 'Elité, zur Startseite'}"></a>
      <nav aria-label="Schritte"><ol class="steps">${STEPS.map((s, i) => `<li><button type="button" data-act="goto" data-v="${i}">${s}</button></li>`).join('')}</ol></nav>
      <a class="call" href="tel:${FACTS.tel}" aria-label="Anrufen: +43 664 2546078">${icon.phone}</a></header>
    <main class="stage" id="stage"></main>
    <footer class="dock"><div class="legal">${TRY ? `<a href="${HOME}">Alle sechs ansehen</a>` : ''}<a href="https://www.eliteaufbereitung.at/impressum" target="_blank" rel="noreferrer">Impressum</a><a href="https://www.eliteaufbereitung.at/datenschutz" target="_blank" rel="noreferrer">Datenschutz</a></div>
      <div class="bar"><div id="hint" role="status"></div><button class="round back" type="button" data-act="back" aria-label="Zurück" hidden>${icon.left}</button><button class="sum" type="button" data-act="sum"><span data-out="${sum}"></span><b data-out="total"></b></button><button class="btn btn--main go" type="button" data-act="next"><span data-out="next">Weiter</span></button></div></footer>`;
  const m = document.createElement('div'); m.id = 'modal'; document.body.append(page, m);
}
