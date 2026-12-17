/* /lackschutzfolie — the configurator. Matthias' own logic (Care-Factory/care/matthias-kaufmann/inbox/02-ppf-konfigurator.html),
   moved out of the page because the site's CSP allows no inline script. His data comes in as a JSON block (#ag-ppf-data) that
   _build/angebote-2027.mjs proves equal to his price tables before it writes the page. No number is computed here that his file
   does not compute: package price by size, or package + Alltagspaket − Kombi-Rabatt, or the Alltagspaket alone. */
(() => {
  const el = document.getElementById('ag-ppf-data');
  if (!el) return;
  const D = JSON.parse(el.textContent);
  const s = { g: 1, p: 'Frontpaket', a: false, t: 1 };
  const eur = (n) => `${n.toLocaleString('de-DE')} €`;
  const $ = (id) => document.getElementById(id);
  const esc = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  function knopf(box, cls, html, an, klick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.innerHTML = html;
    b.setAttribute('aria-pressed', String(an));
    b.addEventListener('click', klick);
    box.append(b);
  }

  function preis() {
    const pk = D.pakete.find((p) => p.name === s.p);
    const al = D.alltag[s.t];
    if (s.p === 'nur') return { summe: al, info: `Alltagspaket ${D.tueren[s.t][0]}` };
    if (pk.name === 'Full Body' || !s.a) return { summe: pk.preise[s.g], info: `${pk.name} · ${D.groessen[s.g][0]}${pk.name === 'Full Body' ? ' · Alltagspaket inklusive' : ''}` };
    return { summe: pk.preise[s.g] + al - D.rabatt, info: `${pk.name} + Alltagspaket · ${eur(D.rabatt)} Kombi-Rabatt` };
  }

  function zeigen() {
    const fb = s.p === 'Full Body';
    const nur = s.p === 'nur';
    const mitA = nur || (s.a && !fb);

    $('ag-groesse').innerHTML = '';
    D.groessen.forEach(([n, h], i) => knopf($('ag-groesse'), 'ag-chip', `${esc(n)}<small>${esc(h)}</small>`, s.g === i, () => { s.g = i; zeigen(); }));

    $('ag-pakete').innerHTML = '';
    D.pakete.forEach((p) => knopf($('ag-pakete'), 'ag-paket',
      `<b>${esc(p.name)}${p.top ? '<span class="ag-top">Unsere Empfehlung</span>' : ''}</b><span class="ag-p">${eur(p.preise[s.g])}</span><span>${esc(p.text)} · ${esc(p.dauer)}</span>`,
      s.p === p.name, () => { s.p = p.name; zeigen(); }));
    knopf($('ag-pakete'), 'ag-paket', `<b>Nur Alltagspaket</b><span class="ag-p">ab ${eur(D.alltag[0])}</span><span>Einstiege, Ladekante, Griffmulden, Türkanten · ca. ½ Tag</span>`,
      nur, () => { s.p = 'nur'; zeigen(); });

    const ab = $('ag-alltag');
    ab.setAttribute('aria-pressed', String(mitA || fb));
    ab.setAttribute('aria-disabled', String(fb || nur));
    $('ag-alltagtext').textContent = fb ? 'Bei Full Body schon inklusive' : nur ? 'Ausgewählt' : `Einstiege, Ladekante, Griffmulden, Türkanten · – ${eur(D.rabatt)} im Paket`;

    $('ag-tueren').innerHTML = '';
    if (mitA) D.tueren.forEach(([n, h], i) => knopf($('ag-tueren'), 'ag-chip', `${esc(n)} · ${eur(D.alltag[i])}<small>${esc(h)}</small>`, s.t === i, () => { s.t = i; zeigen(); }));

    const pk = D.pakete.find((p) => p.name === s.p);
    $('ag-punkte').innerHTML = (nur ? D.alltag_punkte : pk.punkte.concat(mitA ? D.alltag_punkte : [])).map((x) => `<li>${esc(x)}</li>`).join('');
    $('ag-auto').innerHTML = D.bilder[`${nur ? 'nur' : s.p}|${fb ? 1 : +mitA}`];

    const r = preis();
    $('ag-preis').textContent = eur(r.summe);
    $('ag-preisinfo').textContent = r.info;
    const wahl = nur ? `Alltagspaket (${D.tueren[s.t][0]})` : `${s.p} (${D.groessen[s.g][0]})${mitA ? ` + Alltagspaket (${D.tueren[s.t][0]})` : ''}`;
    $('ag-cta').href = `https://wa.me/${D.whatsapp}?text=${encodeURIComponent(`Hallo, ich interessiere mich für Lackschutzfolie: ${wahl}, ${eur(r.summe)}.`)}`;
  }

  $('ag-alltag').addEventListener('click', () => { if (s.p === 'Full Body' || s.p === 'nur') return; s.a = !s.a; zeigen(); });
  document.documentElement.classList.add('ag-konf-on');
  zeigen();
})();
