/* The before/after picture: a normal range input moves the edge, so mouse, touch and arrow keys all work. */
(() => {
  const ba = document.querySelector('[data-ba]');
  const range = ba.querySelector('.ba-range');
  const [now, old] = [ba.querySelector('.ba-new'), ba.querySelector('.ba-old')];
  const set = () => ba.style.setProperty('--p', `${range.value}%`);
  range.addEventListener('input', set);
  const names = { start: 'Die Startseite', mobil: 'Mobiler Service' };
  const buttons = [...document.querySelectorAll('[data-scene][type="button"]')];
  buttons.forEach((b) => b.addEventListener('click', () => {
    const s = b.dataset.scene;
    buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    ba.dataset.scene = s;
    now.src = `neuigkeiten-bilder/${s}-2027.webp`; now.alt = `${names[s]} 2027`;
    old.src = `neuigkeiten-bilder/${s}-heute.webp`; old.alt = `${names[s]} heute`;
    range.value = 50; set();
  }));
  set();
})();
