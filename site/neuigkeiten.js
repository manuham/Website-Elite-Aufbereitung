/* The before/after picture: a normal range input moves the edge, so mouse, touch and arrow keys all work. */
(() => {
  const ba = document.querySelector('[data-ba]');
  const range = ba.querySelector('.ba-range');
  const set = () => ba.style.setProperty('--p', `${range.value}%`);
  range.addEventListener('input', set);
  set();
})();
