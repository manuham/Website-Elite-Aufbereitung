/* Elité — the booking flow (buchen.html), rebuilt 2026-09-17.
   ---------------------------------------------------------------------------------------------
   Manuel asked to "move through the booking pages as it was, just with the new design". So this
   file owns the LOOK and nothing else: every rule that decides a price, a duration, an opening
   hour, a free slot or an upsell is imported from the live site's own modules, copied verbatim
   into assets/data/ by `node _build/booking-data.mjs`. If a price is wrong here, it is wrong on
   the live site too — there is no second copy to drift.

   Same five steps and the same order as src/pages/BookingPage.jsx:
     0 Standort · 1 Service · 2 Fahrzeug · 3 Termin · 4 Kontakt → 5 Bestätigung

   2026-09-26, for the go-live (Manuel: „elite gave the go"): the page talks to the live site's
   own serverless API, exactly as src/pages/BookingPage.jsx does —
     • GET  /api/availability?start=…&days=HORIZON_DAYS → Google Calendar free/busy, polled every
       30 s while the Termin step is open. A day the answer did not cover is UNKNOWN, never free;
       a `fallback` answer (Google unreachable) is not knowledge either, and the step then offers
       the phone instead of a wall of invented slots (the live hook's two failure modes, kept).
     • photos → Cloudinary (the live unsigned preset), Promise.allSettled: a failed upload never
       costs the booking.
     • POST /api/book → the server re-checks the slot and writes the calendar event + mail.
       409 slot_taken sends the customer back to the calendar with the reason.
   Only on the local prototype server (localhost, where /api does not exist) does the old demo
   behaviour come back — every slot the opening hours allow, nothing sent — and the .bk-dev
   line says so on screen. Anywhere else a missing API is an error, never a silent „Danke".

   2026-11-04, the UX pass (Manuel: „when you choose a service on the Preise page, it's not yet
   preselected … when you are on a page you can see the services and different cards on the screen
   and don't have to scroll"). Measured first (lab/booking-ux/walk.cjs), then Fresha / Walmart Auto
   Care / Treatwell were looked at. What changed, and why:
     • A „Buchen" on a price card now carries its package: buchen.html?leistung=<id>. The booking
       opens with it in the cart and on its own tab; a „Nur auf Termin" id opens the phone dialog.
     • SERVICE FIRST, then Standort (Fresha, Treatwell, Booksy all start with the „what"). So a
       „Buchen" lands on the very card it was pressed on, ticked. Termin and Kontakt keep their
       numbers (3, 4), so the calendar and submit code did not move.
     • The main button never leaves the screen: inside the sticky summary on a wide screen (Fresha,
       Square), in a bar at the bottom on a phone (Fresha iOS: „Total … Continue"). The foot under
       each step is gone; „Zurück" sits beside the step title.
     • The button is never a dead grey block: pressed too early it says what is missing.
     • The phone's back button goes one step back (history.pushState per step) instead of
       throwing the whole booking away.
     • The Preishinweis opens once per visit, not on every card; the same words stay in the summary.
     • The calendar opens on the first week that has a free day, and the day view is as tall as the
       screen has room for (fitDay), not 62 px per hour.
   Prices, durations, slots, opening hours and the API calls are untouched.
--------------------------------------------------------------------------------------------- */

import { serviceCategories, tierPackages, allInOnePackages } from './assets/data/services.js';
import {
  MOBILE_SURCHARGE, VEHICLE_SIZES, computeTotals, linePrice,
  formatEuro, formatFrom, formatServicePrice, sizeFactorLabel, sizeFactorForRecord,
} from './assets/data/pricing.js';
import {
  AXIS_START, AXIS_END, DAYS_SHORT, MONTHS, HORIZON_DAYS, DAY,
  startOfDay, addDays, sameDay, isoKey, minToTime, isWorkingDay,
  weekStartMonday, weekDays, durLabel, daysLabel, germanFull,
  computeBookingDuration, sameDayPlan, makeAvailability, multiDayStartState,
  workingSpan, availableDays, multiDayTerms,
} from './assets/data/scheduling.js';
import { serviceRecommendations, exclusionRules, packageDetectionRules } from './assets/data/recommendations.js';
import { FACTS } from './assets/data/facts.js';

const $ = (sel, root = document) => root.querySelector(sel);
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// 2026-11-04: a short window shows two lines per card instead of three, so a row of cards still fits (booking.css)
const SHORT = window.matchMedia('(max-height: 800px)');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// 2026-11-04: Service first (see the header). Before: ['Standort', 'Service', 'Fahrzeug', 'Termin', 'Kontakt']
const STEPS = ['Service', 'Standort', 'Fahrzeug', 'Termin', 'Kontakt'];
const MIN_PX = 0.9;                       // one minute of the day, in pixels of calendar height
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d][\d\s\-/]{6,}$/;
const MAX_PHOTOS = 4;

/* ── state ─────────────────────────────────────────────────────────────────── */

const S = {
  step: 0,
  mode: null,                              // 'studio' | 'mobil'
  place: null,                             // which studio
  items: [],                               // the cart, exactly the shape BookingPage.jsx uses
  size: null,                              // a VEHICLE_SIZES entry
  dt: { date: null, time: null, multiDay: false, spanDays: null, endDate: null },
  contact: { name: '', phone: '', email: '', address: '', notes: '', consent: false },
  photos: [],                              // { url, name, file } — object URL for the preview; the file is uploaded on submit
  sending: false,                          // „Anfrage absenden" is in flight
  sendError: null,                         // why the last attempt did not arrive
  calNote: null,                           // why a picked slot was taken away
  photoWarning: null,                      // photos that did not make it (the booking did)
  tab: 'aio',   // 2026-09-22, Manuel: the packages are what a visitor should meet first
  open: {},                                // which tiles show their full feature list
  weekStart: weekStartMonday(new Date()),
  pending: null,                           // a service waiting behind the Preishinweis
  phoneFor: null,                          // a „Nur auf Termin" service whose dialog is open
  touched: false,                          // show form errors only after the first attempt
  hint: null,                              // 2026-11-04: what is missing, when the main button was pressed too early
  sheet: false,                            // the summary opened from the phone's bottom bar
  weekTouched: false,                      // the visitor moved the week themselves — then the calendar stops jumping
  noticed: false,                          // the Preishinweis has been shown once in this visit
};

/* ── the calendar (GET /api/availability) ──────────────────────────────────── */

/* Until the first answer lands NOTHING is known — makeAvailability with an untrusted map marks
   every day unknown, and the Termin step shows „wird geladen" instead of slots. */
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
let AVAIL = makeAvailability({}, { trusted: false });

/* Manuel, 2026-10-28: Nüziders opens on Monday 2 November 2026 (FACTS.opensNote) — „block them":
   a Nüziders booking cannot start before that day. Every day check below reads placeAvail(), which
   counts those days as fully booked, so same-day and multi-day bookings both skip them. */
const OPENS = { nueziders: new Date(2026, 10, 2) };
const notYetOpen = (day) => S.mode === 'studio' && !!OPENS[S.place] && startOfDay(day) < OPENS[S.place];

/* 2026-11-04 — a package with an end date (`until`: the Winterpaket, _build/deviations.mjs WINTER_2026_11_04). Matthias:
   „Termine bis 20. Dezember 2026". Its tile is offered only until that day, and while it is in the cart no day after it can
   be booked — counted as fully booked below, exactly like Nüziders before it opened, so same-day plans, multi-day spans and
   „Nächster freier Termin" all respect it. */
const lastDayOf = (p) => { const [y, m, d] = p.until.split('-').map(Number); return new Date(y, m - 1, d); };
const inSeason = (p) => !p.until || startOfDay(new Date()) <= lastDayOf(p);
function seasonEnd() {
  let end = null;
  for (const item of S.items) {
    const p = tierPackages.find((x) => x.id === item.id);
    if (p?.until && (!end || lastDayOf(p) < end)) end = lastDayOf(p);
  }
  return end;
}
const afterSeason = (day) => { const end = seasonEnd(); return !!end && startOfDay(day) > end; };

const placeAvail = () => ({
  ...AVAIL,
  busy: (day) => ((notYetOpen(day) || afterSeason(day)) && AVAIL.isKnown(day) ? [[0, 24 * 60]] : AVAIL.busy(day)),
});
const CAL = { loaded: false, fallback: false, stale: false, failed: false, demo: false, sig: '' };
let calCtrl = null;

async function loadCalendar() {
  if (CAL.demo) return;
  if (calCtrl) calCtrl.abort();
  const ctrl = new AbortController();
  calCtrl = ctrl;
  const start = isoKey(startOfDay(new Date()));
  try {
    const res = await fetch(`/api/availability?start=${start}&days=${HORIZON_DAYS}`, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`availability ${res.status}`);
    const data = await res.json();
    if (calCtrl !== ctrl) return;                // a newer request owns the state
    const map = {};
    for (const d of data.daysBusy || []) map[d.date] = d.closed ? [] : (d.busy || []);
    const sig = JSON.stringify([map, !!data.fallback]);
    const changed = sig !== CAL.sig || CAL.stale || CAL.failed || !CAL.loaded;
    AVAIL = makeAvailability(map, { trusted: !data.fallback });
    Object.assign(CAL, { loaded: true, fallback: !!data.fallback, stale: false, failed: false, sig });
    if (changed) { dropTakenPick(); if (S.step === 3) render(); }
  } catch (e) {
    if (e.name === 'AbortError' || calCtrl !== ctrl) return;
    if (LOCAL && !CAL.loaded) {
      /* The local prototype server has no /api. Only here: every day of the horizon is declared
         KNOWN and empty, so the real opening hours are offered and nothing is sent (.bk-dev). */
      const today0 = startOfDay(new Date());
      AVAIL = makeAvailability(Object.fromEntries(
        Array.from({ length: HORIZON_DAYS }, (_, i) => [isoKey(addDays(today0, i)), []])
      ), { trusted: true });
      Object.assign(CAL, { loaded: true, demo: true });
      if (devEl) devEl.hidden = false;
    } else if (CAL.loaded) CAL.stale = true;      // keep the held data — it is real, only older
    else CAL.failed = true;
    if (S.step === 3) render();
  }
}

/** A poll that shows the picked slot KNOWN and taken clears it — never an unknown day (an outage
    must not wipe a pick). Same rule as the live ghost guard. */
function dropTakenPick() {
  if (!S.dt.date) return;
  const d = duration();
  const n = now();
  if (d.multiDay) {
    const st = multiDayStartState(S.dt.date, d.spanDays, placeAvail(), n);
    if (st !== DAY.FREE && st !== DAY.UNKNOWN) takeAway();
    return;
  }
  if (!S.dt.time || !placeAvail().isKnown(S.dt.date)) return;
  const plan = sameDayPlan(S.dt.date, d.durationMin, placeAvail().busy(S.dt.date), n);
  if (!plan.free.some((f) => minToTime(f.start) === S.dt.time)) takeAway();
}
function takeAway() {
  S.dt = { date: null, time: null, multiDay: duration().multiDay, spanDays: null, endDate: null };
  S.calNote = 'Ihr gewählter Termin ist inzwischen vergeben — bitte wählen Sie einen anderen.';
}

const now = () => new Date();
const duration = () => computeBookingDuration(S.items, S.mode);
const totals = (size = S.size) => computeTotals(S.items, S.mode, size);
const has = (id) => S.items.some((i) => i.id === id);

/* ── the cart ──────────────────────────────────────────────────────────────── */

/** A tier package as a cart line (same fields as BookingPage.jsx — the calendar needs the durations). */
const pkgItem = (p) => ({
  id: p.id, name: `${p.tier} – ${p.name}`, priceNum: p.price, type: 'aio',
  durationMin: p.durationMin ?? null, durationDays: p.durationDays ?? null,
  mobilExtraMin: p.mobilExtraMin ?? 0, mobilSurcharge: p.mobilSurcharge ?? 0,
});

/** An individual service as a cart line. Its id is `${categoryId}-${index}` — services have no id. */
const svcItem = (cat, pkg, i) => ({
  id: `${cat.id}-${i}`, name: pkg.name, priceNum: pkg.price, type: 'service',
  priceSuffix: pkg.priceSuffix ?? null,
  durationMin: pkg.durationMin ?? null, durationDays: pkg.durationDays ?? null,
  mobilExtraMin: pkg.mobilExtraMin ?? 0, mobilSurcharge: pkg.mobilSurcharge ?? 0,
});

/** The package or service behind an id, or null. Ids are `tier-…` or `${categoryId}-${index}`. */
function sourceOf(id) {
  const p = tierPackages.find((x) => x.id === id);
  if (p) return { pkg: p };
  const m = String(id).match(/^(.+)-(\d+)$/);
  if (!m) return null;
  const cat = serviceCategories.find((c) => c.id === m[1]);
  const pkg = cat && cat.packages[+m[2]];
  // 2027 (Matthias § 4): a retired service is gone — an old link or a saved cart never brings it back
  return pkg && !pkg.retired ? { cat, pkg, i: +m[2] } : null;
}

function itemById(id) {
  const src = sourceOf(id);
  if (!src) return null;
  return src.cat ? svcItem(src.cat, src.pkg, src.i) : pkgItem(src.pkg);
}

/** Adding shows the site's Preishinweis first; removing is immediate.
    2026-11-04: the notice opens on the FIRST card of a visit only. It used to stop the visitor on every single card —
    the same paragraph four times for four services. Its words stay in the summary (.bk-sum-note), always in view. */
function toggle(id) {
  S.hint = null;
  if (has(id)) {
    S.items = S.items.filter((i) => i.id !== id);
    afterCartChange();
    return;
  }
  if (S.noticed) { const item = itemById(id); if (item) { S.items = [...S.items, item]; afterCartChange(); } return; }
  S.pending = id;
  render();
}
function confirmPending() {
  const item = S.pending && itemById(S.pending);
  S.pending = null;
  S.noticed = true;
  if (item) { S.items = [...S.items, item]; afterCartChange(); } else render();
}

/** Any change to the length of the job invalidates a date already picked (as on the live site). */
let lastShape = 's0';
function afterCartChange() {
  const d = duration();
  const shape = d.multiDay ? `m${d.spanDays}` : `s${d.durationMin}`;
  // 2026-11-04: a date picked before the Winterpaket came into the cart may lie after its last day — it goes too
  const late = !!S.dt.date && (afterSeason(S.dt.date) || (!!S.dt.endDate && afterSeason(S.dt.endDate)));
  if (shape !== lastShape || late) {
    lastShape = shape;
    S.dt = { date: null, time: null, multiDay: d.multiDay, spanDays: null, endDate: null };
  }
  render();
}

/* ── recommendations (the live hook, as a plain function) ──────────────────── */

function advice() {
  const ids = new Set(S.items.map((i) => i.id));
  const excluded = new Set();
  for (const item of S.items) {
    for (const rule of exclusionRules) if (rule.if === item.id) rule.exclude.forEach((x) => excluded.add(x));
  }

  const seen = new Set();
  const recs = [];
  for (const item of S.items) {
    for (const rec of serviceRecommendations[item.id] || []) {
      if (ids.has(rec.recommend) || excluded.has(rec.recommend) || seen.has(rec.recommend)) continue;
      const src = sourceOf(rec.recommend);
      if (!src || src.pkg.phoneOnly) continue;    // appointment-only is never a one-click upsell
      const resolved = itemById(rec.recommend);
      seen.add(rec.recommend);
      recs.push({ ...rec, service: resolved });
    }
  }
  recs.sort((a, b) => a.priority - b.priority);

  let best = null;
  if (S.items.length >= 2) {
    for (const rule of packageDetectionRules) {
      if (ids.has(rule.packageId)) continue;
      const matched = rule.requiredServiceIds.filter((id) => ids.has(id));
      if (matched.length < (rule.partialMatchThreshold || rule.requiredServiceIds.length)) continue;
      const cost = matched.reduce((sum, id) => sum + (S.items.find((i) => i.id === id)?.priceNum || 0), 0);
      const pkg = allInOnePackages.find((p) => p.id === rule.packageId);
      if (!pkg || pkg.phoneOnly || pkg.price >= cost) continue;
      const savings = cost - pkg.price;
      if (!best || savings > best.savings) best = { pkg, replaces: matched, savings };
    }
  }
  return { recs: recs.slice(0, 3), best };
}

/* ── can we leave this step? ───────────────────────────────────────────────── */

function formState() {
  const c = S.contact;
  return {
    name: c.name.trim().length >= 2,
    phone: PHONE_RE.test(c.phone.trim()),
    email: EMAIL_RE.test(c.email.trim()),
    address: S.mode !== 'mobil' || c.address.trim().length >= 5,
    photos: S.photos.length >= 1,
    consent: c.consent === true,
  };
}
function canLeave(step = S.step) {
  const d = duration();
  if (step === 0) return S.items.length > 0;                          // 2026-11-04: Service first
  if (step === 1) return !!S.mode && (S.mode !== 'studio' || !!S.place);
  if (step === 2) return !!S.size;
  if (step === 3) return d.multiDay ? (!!S.dt.date && !!S.dt.endDate) : (!!S.dt.date && !!S.dt.time);
  if (step === 4) return Object.values(formState()).every(Boolean);
  return true;
}

/* ── views ─────────────────────────────────────────────────────────────────── */

/* 2026-11-04 — the main button. It used to sit in a foot under each step (`.bk-foot`: Zurück … Weiter), which the walk
   of 11-04 measured at 109–886 px below the fold on a computer and up to 2 434 px on a phone. Now it is drawn twice and
   CSS shows one: inside the sticky summary on a wide screen (Fresha, Square) and in the bottom bar on a phone (Fresha iOS).
   It is never a dead grey block any more: pressed too early it says what is missing (Walmart's „Please select …").
   No arrows on buttons (Manuel, 2026-09-26: „premium car brands websites do not have this"). */
function missing() {
  if (S.step === 0) return 'Bitte wählen Sie mindestens eine Leistung.';
  if (S.step === 1) return S.mode === 'studio' ? 'Bitte wählen Sie einen Standort.' : 'Bitte wählen Sie: im Studio oder Mobiler Service.';
  if (S.step === 2) return 'Bitte wählen Sie Ihre Fahrzeugklasse.';
  if (S.step === 3) return duration().multiDay ? `Bitte wählen Sie einen ${multiDayTerms(S.mode).chooseDay}.` : 'Bitte wählen Sie einen freien Termin.';
  if (S.step === 4) return 'Bitte füllen Sie die markierten Felder aus.';
  return null;
}
function cta() {
  if (S.step > 4) return '';
  const submit = S.step === 4;
  const ok = canLeave();
  const label = submit ? (S.sending ? 'Wird gesendet …' : 'Anfrage absenden') : 'Weiter';
  return `<div class="bk-cta">
    ${S.hint ? `<p class="bk-hint" role="alert">${esc(S.hint)}</p>` : ''}
    <button class="bk-next${ok ? '' : ' is-blocked'}" type="button" data-act="${submit ? 'submit' : 'next'}"${ok ? '' : ' aria-disabled="true"'}${S.sending ? ' disabled' : ''}>${label}</button>
  </div>`;
}

/* The step title on one line, „Zurück" beside it (where Fresha keeps its back arrow). `quiet` leads are left out on a
   phone — Manuel's rule for this site's phone view: headline, picture, button, no running text (2026-10-02). */
/* 2026-12-19 (NO-AI-LOOK § 3.1, „like Apple"): the title is Apple's buy-flow line — the step's name in ink, then its
   question in grey, both one size („Standort. Wo soll es stattfinden?"). No number, no kicker above it. */
const ASK = ['Welche Leistungen?', 'Wo soll es stattfinden?', 'Welche Größe?', 'Wann passt es Ihnen?', 'Wie erreichen wir Sie?'];
const head = (title, lead, quiet = true) => `
  <div class="bk-step-head">
    <div class="bk-step-top">
      <h1 class="bk-h" tabindex="-1">${S.step < 5 ? `${STEPS[S.step]}. <span class="bk-h-q">${ASK[S.step]}</span>` : title}</h1>
      ${S.step > 0 && S.step < 5 ? '<button class="bk-back" type="button" data-act="back">Zurück</button>' : ''}
    </div>
    ${lead ? `<p class="bk-lead${quiet ? ' bk-lead--quiet' : ''}">${lead}</p>` : ''}
  </div>`;

/* 2026-11-04: the summary's date in its short form („Do, 5. Nov.") — „Donnerstag, 5. November · 08:00" broke into two lines
   in the 230 px card. The step itself and the confirmation keep the full form. */
const shortDate = (d) => {
  const m = MONTHS[d.getMonth()];
  return `${DAYS_SHORT[d.getDay()]}, ${d.getDate()}. ${m.length <= 4 ? m : `${m.slice(0, 3)}.`}`;   // „Mai", „Juni", „März" stay whole
};

/* The town on its own, without the postcode — the summary card is 230 px wide. */
const town = (key) => FACTS.studio[key].split(',').pop().trim().replace(/^\d{4}\s+/, '');

/* ---- step 0 · Standort */
function placeList() {
  return Object.entries(FACTS.studio).map(([key, addr]) => {
    const first = key === 'feldkirch';                      // Nüziders opens again — see FACTS.opensNote
    const on = S.place === key;
    return `<button class="bk-opt bk-place${on ? ' is-on' : ''}" type="button" data-act="place" data-v="${key}">
      <span class="bk-mark">${on ? '✓' : ''}</span>
      <span><span class="bk-place-n">${esc(first ? 'Feldkirch' : FACTS.opensName)}</span>
        <span class="bk-place-a">${esc(addr)}${first || startOfDay(new Date()) >= OPENS.nueziders ? '' : ` · ${esc(FACTS.opensNote)}`}</span></span>
    </button>`;
  }).join('');
}

/* Manuel, 2026-09-22: „make the standort wählen a popup and not on the buttom of the card."
   Choosing „Im Studio" opens this; picking a studio closes it again. The backdrop and Esc
   close it too and leave the studio that was already chosen alone. */
/* A „Nur auf Termin" card used to do nothing at all when clicked, which reads as broken.
   It answers now, with the telephone number the whole site already carries. */
function phoneDialog() {
  const name = itemById(S.phoneFor)?.name || '';
  return `<div class="bk-veil" data-act="closephone">
    <div class="bk-dialog" role="dialog" aria-modal="true">
      <h3>Nur auf Termin</h3>
      <p>${name ? `<b>${esc(name)}</b> stimmen wir` : 'Diese Leistung stimmen wir'} vorab kurz telefonisch ab — dann wissen wir, was Ihr Fahrzeug braucht.</p>
      <a class="bk-next" href="tel:${esc(FACTS.tel)}">${esc(FACTS.tel.replace(/^\+43(\d{3})(\d+)$/, '+43 $1 $2'))}</a>
      <button class="bk-back bk-dialog-x" type="button" data-act="closephone">Schließen</button>
    </div>
  </div>`;
}

function placeDialog() {
  return `<div class="bk-veil" data-act="closeplace">
    <div class="bk-dialog bk-dialog--wide" role="dialog" aria-modal="true" aria-label="Standort wählen">
      <h3>Standort wählen</h3>
      <p>Wo möchten Sie Ihr Fahrzeug abgeben?</p>
      <div class="bk-places">${placeList()}</div>
      <button class="bk-next" type="button" data-act="closeplace">Fertig</button>
    </div>
  </div>`;
}

function viewPlace() {
  const studio = S.mode === 'studio';
  return head('Wo soll es stattfinden?', 'Wählen Sie, ob Sie zu uns kommen oder wir zu Ihnen kommen sollen.') + `
    <div class="bk-modes bk-bleed">
      <button class="bk-opt bk-mode${studio ? ' is-on' : ''}" type="button" data-act="mode" data-v="studio">
        <img class="bk-mode-img" src="assets/img/arbeit/n-studio-weiss-1400.webp" style="object-position:50% 12%" alt="" loading="lazy" decoding="async" />
        <span class="bk-mode-b">
          <span class="bk-mode-t">Im Studio</span>
          <span class="bk-mode-s">Sie bringen Ihr Fahrzeug zu uns</span>
          <span class="bk-mode-f">${studio && S.place ? `${esc(FACTS.studio[S.place])} · ändern` : `${Object.keys(FACTS.studio).length} Standorte`}</span>
        </span>
      </button>
      <button class="bk-opt bk-mode${S.mode === 'mobil' ? ' is-on' : ''}" type="button" data-act="mode" data-v="mobil">
        <img class="bk-mode-img" src="assets/img/arbeit/van-vorort-1400.webp" style="object-position:50% 35%" alt="" loading="lazy" decoding="async" />
        <span class="bk-mode-b">
          <span class="bk-mode-t">Mobiler Service <span class="bk-tagnew">Neu</span></span>
          <span class="bk-mode-s">Wir kommen direkt zu Ihnen</span>
          <span class="bk-mode-f bk-surcharge">+${esc(formatEuro(MOBILE_SURCHARGE))} Anfahrtspauschale</span>
        </span>
      </button>
    </div>`;
}

/* ---- step 1 · Service */
/* 2026-11-04: a card shows 3 lines instead of 5 (package) / 4 (service), so a row of cards fits the screen; „+N weitere"
   opens the rest. On a phone the list is closed altogether and „Details" opens it — five packages then fit one phone
   screen as five short cards (name, one line, price, duration) instead of 3½ screens of lists. `all` (the wide Winterpaket
   tile) shows every line on a wide screen, in columns. */
function tile({ id, band, name, sub, price, feats, phoneOnly, tier, durMin, all, wide }) {
  const on = has(id);
  const opened = !!S.open[id];
  // a window up to 800 px tall (1366 × 768, 1280 × 720, an iPad on its side): two lines. A „Nur auf Termin" card cannot go into the cart, so it
  // shows none — its lines open on „+N weitere" — and it no longer makes the whole row of cards 60 px taller.
  // The wide Winterpaket tile keeps three on any window: they stand side by side in one row, so a third costs no height.
  /* 2026-12-19 (NO-AI-LOOK § 3.1): a card shows its name, one line, the price — every line of the package sits behind
     „Mehr anzeigen" (Apple's option tiles: name, one fact, price). The tier is no coloured band in capitals any more but
     its word in front of the line, as on #preise („Essential. Premium Handwäsche …"); its colour stays on the price. */
  const cut = 0;
  const shown = opened ? feats : feats.slice(0, cut);
  const list = shown.map((f) => `<li class="${f.bold ? 'is-bold' : ''}${f.muted ? ' is-muted' : ''}">${esc(f.text)}</li>`).join('');
  // 2026-12-19: aria-controls names the list it opens (the list is always in the markup, empty while closed)
  const listId = `bk-f-${String(id).replace(/[^\w-]/g, '_')}`;
  const more = !feats.length ? '' : `<button class="bk-tile-more" type="button" data-act="more" data-id="${esc(id)}" aria-expanded="${opened}" aria-controls="${listId}">${
    opened ? 'Weniger anzeigen' : 'Mehr anzeigen'}</button>`;
  return `<div class="bk-opt bk-tile${on ? ' is-on' : ''}${opened ? ' is-open' : ''}" ${band ? `style="--bk-tier:${band}"` : ''} role="button" tabindex="0" aria-pressed="${on}"
            ${phoneOnly ? `data-act="phone" data-id="${esc(id)}"` : `data-act="pick" data-id="${esc(id)}"`}>
    <span class="bk-tile-in">
      <span class="bk-tile-top">
        <span class="bk-tile-n">${esc(name)}</span>
        ${phoneOnly ? '' : `<span class="bk-mark" aria-hidden="true">${on ? '✓' : '+'}</span>`}
      </span>
      ${sub || tier ? `<span class="bk-tile-s">${tier ? `<b>${tier}.</b> ` : ''}${esc(sub || '')}</span>` : ''}
      ${phoneOnly ? '<span class="bk-phone-l">Vorab kurz telefonisch abstimmen — hier tippen.</span>' : ''}
      <span class="bk-tile-line">
        <span class="bk-tile-p">${esc(price)}</span>
        ${durMin ? `<span class="bk-tile-d">ca. ${esc(durLabel(durMin))}</span>` : ''}
        ${phoneOnly ? '<span class="bk-phone">Nur auf Termin</span>' : ''}
      </span>
      <ul class="bk-tile-f" id="${listId}">${list}</ul>
      ${more}
    </span>
  </div>`;
}

function viewServices() {
  /* All-in-One first and in the accent colour: it is the offer, the rest are its parts. */
  // 2026-12-19: „Pakete", the word the price section on „/" uses for the same tab (was „✦ All-in-One", a chip in green)
  const tabs = [{ id: 'aio', label: 'Pakete' }, ...serviceCategories.map((c) => ({ id: c.id, label: c.title }))];
  // 2026-11-04: a tab says how many of its services are in the cart, so a pick made on another tab is not „lost"
  const picked = (t) => S.items.filter((i) => (t.id === 'aio' ? i.type === 'aio' : i.type === 'service' && i.id.startsWith(`${t.id}-`))).length;
  const bar = tabs.map((t) => {
    const n = picked(t);
    return `<button class="bk-tab${t.id === 'aio' ? ' bk-tab--aio' : ''}${S.tab === t.id ? ' is-on' : ''}" type="button" role="tab" aria-selected="${S.tab === t.id}" data-act="tab" data-v="${t.id}">${esc(t.label)}${n ? `<span class="bk-tab-n" aria-label="${n} gewählt">${n}</span>` : ''}</button>`;
  }).join('');

  let tiles;
  if (S.tab === 'aio') {
    const pkgTile = (p, wide = false) => {
      const stops = String(p.headerStyle?.background || '').match(/#[0-9a-f]{3,8}/gi) || ['#555'];
      // 2026-12-19: the darkest stop of the tier's colour (it colours the price on a white card, as on #preise);
      // the dots before the tier name are gone with the band
      return tile({
        id: p.id, band: stops[0], tier: esc(p.tier),
        name: p.name, sub: p.subtitle, price: formatFrom(p.price), durMin: p.durationMin,
        feats: p.features.filter((f) => !f.section), phoneOnly: !!p.phoneOnly, wide,
      });
    };
    // 2026-11-04: a package with an end date (the Winterpaket) stands above the four, the whole width, while it runs.
    // Second QA round: it shows three lines like every card (in one row of three, booking.css), not all six.
    const season = tierPackages.filter((p) => p.until && inSeason(p));
    tiles = (season.length ? `<div class="bk-tiles bk-tiles--season">${season.map((p) => pkgTile(p, true)).join('')}</div>` : '')
      + `<div class="bk-tiles bk-tiles--pkg">` + tierPackages.filter((p) => !p.until).map((p) => pkgTile(p)).join('') + '</div>';
  } else {
    const cat = serviceCategories.find((c) => c.id === S.tab);
    const card = (pkg, i) => tile({
      id: `${cat.id}-${i}`, name: pkg.name, sub: pkg.subtitle || '',
      price: formatServicePrice(pkg), durMin: pkg.durationMin,
      feats: pkg.features.map((f) => (typeof f === 'string' ? { text: f } : f)),
      phoneOnly: !!pkg.phoneOnly,
    });
    const groups = cat.id === 'zusatz' ? (FACTS.zusatzGroups || []) : [];
    if (groups.length) {
      // 2026-11-04: the 17 add-ons in the live price list's own four folders (FACTS.zusatzGroups, read out of Pricing.jsx),
      // as short rows — seventeen cards were four screens on a phone. An add-on without a folder still shows, last.
      const rows = (list) => `<div class="bk-tiles bk-tiles--list">${list.map(([pkg, i]) => card(pkg, i)).join('')}</div>`;
      const all = cat.packages.map((pkg, i) => [pkg, i]).filter(([pkg]) => !pkg.retired);
      tiles = groups.map((g) => {
        const list = all.filter(([pkg]) => pkg.group === g.id);
        return list.length ? `<h2 class="bk-kind">${esc(g.title)}</h2>${rows(list)}` : '';
      }).join('');
      const loose = all.filter(([pkg]) => !groups.some((g) => g.id === pkg.group));
      if (loose.length) tiles += rows(loose);
    } else {
      tiles = `<div class="bk-tiles">` + cat.packages.map((pkg, i) => (pkg.retired ? '' : card(pkg, i))).join('') + '</div>';
    }
  }

  const { recs, best } = advice();
  const recBlock = S.items.length && (recs.length || best) ? `
    <div class="bk-block bk-bleed">
      <h2 class="bk-block-h">Passt dazu. <span class="bk-block-s">Ein Klick nimmt es dazu.</span></h2>
      ${best ? `<div class="bk-save">
        <span class="bk-save-t">${esc(best.pkg.name)} enthält Ihre Auswahl und kostet <b>${esc(formatEuro(best.savings))}</b> weniger.</span>
        <button class="bk-btn" type="button" data-act="swap">Paket nehmen</button>
      </div>` : ''}
      ${recs.length ? `<div class="bk-recs"${best ? ' style="margin-top:2px"' : ''}>${recs.map((r) => `
        <button class="bk-opt bk-rec" type="button" data-act="rec" data-id="${esc(r.service.id)}">
          <span class="bk-rec-t"><span class="bk-rec-n">${esc(r.service.name)}</span><span class="bk-rec-plus" aria-hidden="true">+</span></span>
          <span class="bk-rec-r">${esc(r.reason)}</span>
          <span class="bk-rec-p">${esc(formatFrom(r.service.priceNum))}</span>
        </button>`).join('')}</div>` : ''}
    </div>` : '';

  // The note: since 2026-09-25 Elité is VAT-registered (Matthias; NEW design only — _build/deviations.mjs).
  // Before: „Alle Preise sind Endpreise; keine Umsatzsteuer gemäß § 6 Abs. 1 Z 27 UStG."
  return head('Welche Services?', 'Wählen Sie beliebig viele Leistungen — Kombinationen sind möglich.') + `
    <div class="bk-tabs bk-bleed" role="tablist" aria-label="Leistungen">${bar}</div>
    <div class="bk-bleed">${tiles}</div>
    ${recBlock}
    <p class="bk-note">Alle Preise sind Endpreise inklusive 20 % Umsatzsteuer.</p>`;
}

/* ---- step 2 · Fahrzeug

   2026-09-22, Manuel: the five classes were full-width rows with the factor floating far to the
   right, and most of the page was empty. They are cards now, and each one answers the question a
   person actually has here — not „what is my factor" but „what does it cost me". The price shown
   is the client's own `computeTotals` run with that class, never a number typed here. */
function viewVehicle() {
  const t = totals();
  const cards = VEHICLE_SIZES.map((c) => {
    const on = S.size?.id === c.id;
    const tt = totals(c);
    /* the factor label already says „auf Anfrage" for the class without a factor — printing it
       twice on the same card read as a stutter. */
    const price = !t.anySized || c.factor == null ? '' : esc(formatFrom(tt.total));
    return `<button class="bk-opt bk-veh${on ? ' is-on' : ''}" type="button" data-act="size" data-v="${c.id}">
      <span class="bk-veh-top">
        <span class="bk-veh-n">${esc(c.name)}</span>
        <span class="bk-mark">${on ? '✓' : ''}</span>
      </span>
      <span class="bk-veh-e">${esc(c.examples)}</span>
      <span class="bk-veh-d">${esc(c.description)}</span>
      <span class="bk-veh-foot">
        <span class="bk-veh-f${t.anySized ? '' : ' is-quiet'}">${esc(t.anySized ? sizeFactorLabel(c) : 'kein Größenfaktor')}</span>
        ${price ? `<span class="bk-veh-p">${price}</span>` : ''}
      </span>
    </button>`;
  }).join('');

  return head('Fahrzeug', t.anySized
    ? 'Der Preis wird mit dem Größenfaktor Ihrer Klasse multipliziert.'
    : 'Hilft uns bei der Planung — ein Größenfaktor fällt nur bei manchen Leistungen an.') + `
    <div class="bk-vehs bk-bleed">${cards}</div>
    <p class="bk-note">${t.anySized ? 'Ein größeres Auto braucht anteilig mehr Zeit — deshalb der Faktor.' : ''}</p>`;
}

/* ---- step 3 · Termin */
function viewDate() {
  const d = duration();
  const terms = multiDayTerms(S.mode);
  // 2026-11-04: open on the first week that has a free day (Fresha opens on the first free date). Before, a full week
  // opened on „In dieser Woche passt kein Termin" and a button to press. Only while nothing is picked and until the
  // visitor moves the week themselves.
  if (CAL.loaded && !CAL.failed && !CAL.fallback && !S.dt.date && !S.weekTouched) {
    const first = availableDays(now(), d, placeAvail(), now()).items.find((it) => it.kind === 'day');
    if (first) S.weekStart = weekStartMonday(first.date);
  }
  const week = weekDays(S.weekStart);
  const n = now();
  const thisWeek = weekStartMonday(n);
  const lastWeek = weekStartMonday(addDays(startOfDay(n), HORIZON_DAYS - 1));
  const canPrev = S.weekStart > thisWeek;
  const canNext = S.weekStart < lastWeek;

  const a = week[0], b = week[6];
  const label = a.getMonth() === b.getMonth()
    ? `${a.getDate()}.–${b.getDate()}. ${MONTHS[a.getMonth()]} ${a.getFullYear()}`
    : `${a.getDate()}. ${MONTHS[a.getMonth()].slice(0, 3)} – ${b.getDate()}. ${MONTHS[b.getMonth()].slice(0, 3)} ${b.getFullYear()}`;

  // 2026-11-04: ‹ week › as one group (Fresha's „August 2024 ‹ ›"), the two jumps after it; a phone keeps only the group
  const bar = `<div class="bk-cal-bar">
      <button class="bk-btn bk-btn--arrow" type="button" data-act="week" data-v="prev"${canPrev ? '' : ' disabled'} aria-label="Woche zurück">←</button>
      <span class="bk-cal-w">${esc(label)}</span>
      <button class="bk-btn bk-btn--arrow" type="button" data-act="week" data-v="next"${canNext ? '' : ' disabled'} aria-label="Woche vor">→</button>
      <span class="bk-cal-jumps">
        <button class="bk-btn bk-btn--main" type="button" data-act="week" data-v="free">Nächster freier Termin</button>
        <button class="bk-btn" type="button" data-act="week" data-v="today">Heute</button>
      </span>
    </div>`;

  const tel = `<a href="tel:${esc(FACTS.tel)}">+43 664 2546078</a>`;
  // the calendar's own state first: nothing is offered before it has answered, and nothing when
  // its answer is a fallback (Google unreachable) — then the phone, never invented slots
  if (!CAL.loaded || CAL.failed || CAL.fallback) {
    const msg = !CAL.loaded && !CAL.failed
      ? '<p class="bk-msg">Freie Termine werden geladen …</p>'
      : `<p class="bk-msg bk-warn">Die freien Termine können gerade nicht geladen werden. Bitte versuchen Sie es in einem Moment erneut — oder rufen Sie uns an: ${tel}.</p>
         <p class="bk-retry"><button class="bk-btn" type="button" data-act="reloadcal">Erneut laden</button></p>`;
    return head('Wann passt es Ihnen?', esc(d.multiDay ? `${terms.stay(daysLabel(d.spanDays))}.` : `Dauer ca. ${durLabel(d.durationMin)}.`), false) + `
      <div class="bk-cal bk-bleed">${msg}</div>`;
  }

  const body = d.multiDay ? multiDayGrid(week, d, n) : timeGrid(week, d, n);
  // the Winterpaket in the cart: its last day, in Matthias' words („Élite Winterschutz: Termine bis 20. Dezember 2026.")
  const seasonal = tierPackages.filter((p) => p.until && has(p.id));
  const notes = [
    ...seasonal.map((p) => `<p class="bk-msg">${esc(p.name)}: ${esc(p.subtitle)}</p>`),
    S.calNote ? `<p class="bk-msg bk-warn" role="alert">${esc(S.calNote)}</p>` : '',
    CAL.stale ? '<p class="bk-note">Die Verfügbarkeit konnte gerade nicht aktualisiert werden — die Anzeige ist wenige Minuten alt.</p>' : '',
  ].join('');

  let pick = '';
  if (d.multiDay && S.dt.date) {
    const span = workingSpan(S.dt.date, d.spanDays);
    pick = `${terms.start} ${germanFull(span[0])} ${terms.startTime} · ${terms.end} ${germanFull(span[span.length - 1])} ${terms.endTime}`;
  } else if (!d.multiDay && S.dt.date && S.dt.time) {
    const [h, m] = S.dt.time.split(':').map(Number);
    pick = `${germanFull(S.dt.date)} · ${S.dt.time}–${minToTime(h * 60 + m + d.durationMin)} Uhr`;
  }

  const lead = d.multiDay
    ? `${terms.stay(daysLabel(d.spanDays))} — wählen Sie einen ${terms.chooseDay}.`
    : `Dauer ca. ${durLabel(d.durationMin)} — wählen Sie einen freien Termin.`;

  // 2026-11-04: the „Ihr Termin" box under the calendar is kept for a multi-day job only — there it names the pick-up day,
  // which nothing else on the screen shows. A one-day pick already says „Ihr Termin" on its own slot and in the summary.
  return head('Wann passt es Ihnen?', esc(lead), false) + notes + `
    <div class="bk-cal bk-bleed">${bar}${body}</div>
    ${pick && d.multiDay ? `<div class="bk-pick bk-bleed">
      <span><span class="bk-pick-l">Ihr Zeitraum</span><span class="bk-pick-v">${esc(pick)}</span></span>
      <button class="bk-pick-x" type="button" data-act="clearpick">ändern</button>
    </div>` : ''}
    <p class="bk-note">Alle Zeitangaben sind Richtwerte und können je nach Fahrzeugzustand variieren.</p>`;
}

function caps(week, n) {
  return `<div class="bk-grid bk-caps"><div class="bk-axis-cap"></div>${week.map((day) => {
    const off = !isWorkingDay(day) || startOfDay(day) < startOfDay(n);
    return `<div class="bk-cap${sameDay(day, n) ? ' is-today' : ''}${off ? ' is-off' : ''}">
      <div class="bk-cap-d">${DAYS_SHORT[day.getDay()]}</div>
      <div class="bk-cap-n">${day.getDate()}.</div>
    </div>`;
  }).join('')}</div>`;
}

/* The week as seven day buttons, then the chosen day's free times as pills.

   This replaced a week×hour calendar grid that read like a spreadsheet. Three things were taken
   from booking flows that do this for a living and were looked at first:
     · Walmart Auto Care writes „Full" UNDER a day that has nothing — a dark column says nothing;
     · GoDaddy groups the times into Morning / Afternoon instead of one long list;
     · Cal.com keeps the times as plain pills, never as blocks on an axis.
   The data underneath is unchanged: `sameDayPlan` still decides every free slot. */
function dayState(day, d, n) {
  if (!isWorkingDay(day)) return { kind: 'closed', label: 'geschlossen', free: [] };
  if (startOfDay(day) < startOfDay(n)) return { kind: 'past', label: 'vorbei', free: [] };
  if (notYetOpen(day)) return { kind: 'closed', label: 'geschlossen', free: [] };
  if (afterSeason(day)) return { kind: 'closed', label: '—', free: [] };   // after the Winterpaket's last day: nothing, said once above the calendar
  // not covered by the calendar's answer: never offered as free
  if (!placeAvail().isKnown(day)) return { kind: 'full', label: '—', free: [] };
  const plan = sameDayPlan(day, d.durationMin, placeAvail().busy(day), n);
  if (plan.closed || plan.fullyPast) return { kind: 'past', label: 'vorbei', free: [] };
  if (!plan.free.length) return { kind: 'full', label: 'ausgebucht', free: [] };
  return { kind: 'free', label: `${plan.free.length} frei`, free: plan.free };
}

function timeGrid(week, d, n) {
  const states = week.map((day) => ({ day, ...dayState(day, d, n) }));
  const free = states.filter((x) => x.kind === 'free');

  // the open day: the one already picked if it is in this week, otherwise the first with room
  let open = states.find((x) => sameDay(x.day, S.dt.date) && x.kind === 'free') || free[0] || null;

  const pills = states.map((x) => {
    const on = open && sameDay(x.day, open.day);
    const today = sameDay(x.day, n);
    return `<button class="bk-dp bk-dp--${x.kind}${on ? ' is-on' : ''}${x.kind === 'free' ? '' : ' is-off'}${today ? ' is-today' : ''}"
      type="button" ${x.kind === 'free' ? `data-act="openday" data-d="${isoKey(x.day)}"` : 'disabled'}>
      <span class="bk-dp-d">${DAYS_SHORT[x.day.getDay()]}${today ? '<span class="bk-dp-t"> · heute</span>' : ''}</span>
      <span class="bk-dp-n">${x.day.getDate()}.</span>
      <span class="bk-dp-s">${esc(x.label)}</span>
    </button>`;
  }).join('');

  let body;
  if (!open) {
    // 2026-11-04: the jump sits in the message itself — on a phone the bar above no longer carries it
    body = `<div class="bk-empty bk-empty--flow"><p>In dieser Woche passt kein Termin dieser Länge.</p>
      <button class="bk-btn bk-btn--main" type="button" data-act="week" data-v="free">Nächster freier Termin</button></div>`;
  } else {
    body = dayCalendar(open, d, n);
  }

  return `<div class="bk-dps">${pills}</div>${body}`;
}

/* The chosen day as a real day, the way a calendar shows one.

   Manuel, 2026-09-22: „for the times, I want to have a calendar view of the day that is selected
   … like an Apple Calendar.“ The pills grouped Vormittag/Nachmittag were a list, not a day.

   This works only because the client's own planner hands back NON-OVERLAPPING starts:
   `sameDayPlan` steps its cursor by `durMin + BUFFER`, so every free slot can be drawn as a block
   on one axis without lanes or collision maths. Nothing about the times is decided here — the
   opening hours, the buffer, the busy intervals and the free starts all come from `scheduling.js`. */
function dayCalendar(open, d, n) {
  const plan = sameDayPlan(open.day, d.durationMin, placeAvail().busy(open.day), n);
  const from = plan.open;
  const to = plan.close;
  const span = to - from;
  if (span <= 0) return '';
  const pct = (a, b) => `top:${((a - from) / span * 100).toFixed(3)}%;height:${((b - a) / span * 100).toFixed(3)}%`;

  const hours = [];
  for (let m = Math.ceil(from / 60) * 60; m <= to; m += 60) hours.push(m);

  const lines = hours.map((m) => `<i class="bk-cd-line" style="top:${((m - from) / span * 100).toFixed(3)}%"></i>`).join('');
  const axis = hours.map((m) => `<span class="bk-cd-hr" style="top:${((m - from) / span * 100).toFixed(3)}%">${minToTime(m)}</span>`).join('');

  const past = plan.past ? `<div class="bk-cd-band bk-cd-past" style="${pct(plan.past[0], plan.past[1])}"><span>vorbei</span></div>` : '';
  const busy = (plan.busy || []).map(([a, b]) => `<div class="bk-cd-band bk-cd-busy" style="${pct(Math.max(from, a), Math.min(to, b))}"><span>belegt</span></div>`).join('');

  const slots = plan.free.map((f) => {
    const t = minToTime(f.start);
    const on = sameDay(open.day, S.dt.date) && S.dt.time === t;
    return `<button class="bk-cd-slot${on ? ' is-on' : ''}" type="button" style="${pct(f.start, f.end)}"
      data-act="slot" data-d="${isoKey(open.day)}" data-t="${t}">
      <span class="bk-cd-t">${t} – ${minToTime(f.end)}</span>
      <span class="bk-cd-s">${on ? 'Ihr Termin' : 'frei'}</span>
    </button>`;
  }).join('');

  const tall = Math.round(span / 60 * 62);   // the natural height; fitDay() shortens it to what the screen has room for
  return `<div class="bk-cd" style="--bk-cd-h:${tall}px" data-natural="${tall}">
    <p class="bk-cd-h">${esc(germanFull(open.day))}<span>${open.free.length} freie Startzeit${open.free.length === 1 ? '' : 'en'}</span></p>
    <div class="bk-cd-body">
      <div class="bk-cd-axis">${axis}</div>
      <div class="bk-cd-col">${lines}${past}${busy}${slots}</div>
    </div>
  </div>`;
}

/* 2026-12-19: scheduling.js (the live module, copied verbatim) writes the start day's word in capitals („START",
   „ABGABE"); shown in sentence case here (§ 3.1 — no capitals on the page). The module itself is not touched. */
const sentence = (w) => String(w).charAt(0) + String(w).slice(1).toLowerCase();

function multiDayGrid(week, d, n) {
  const span = S.dt.date ? workingSpan(S.dt.date, d.spanDays) : [];
  const terms = multiDayTerms(S.mode);
  let free = 0;
  const days = week.map((day) => {
    const open = multiDayStartState(day, d.spanDays, placeAvail(), n) === DAY.FREE;
    if (open) free++;
    const on = sameDay(day, S.dt.date);
    const inSpan = !on && span.some((s) => sameDay(s, day));
    return `<button class="bk-opt bk-day${on ? ' is-on' : ''}${inSpan ? ' in-span' : ''}${open ? '' : ' is-off'}" type="button"
      ${open ? `data-act="day" data-d="${isoKey(day)}"` : 'disabled'}>
      <span class="bk-day-d">${DAYS_SHORT[day.getDay()]}</span>
      <span class="bk-day-n">${day.getDate()}.</span>
      <span class="bk-day-s">${on ? sentence(terms.bandStart) : inSpan ? terms.bandMid : open ? 'frei' : ''}</span>
    </button>`;
  }).join('');

  const empty = free === 0
    ? `<div class="bk-empty bk-empty--flow"><p>In dieser Woche ist kein ${terms.chooseDay} frei.</p>
      <button class="bk-btn bk-btn--main" type="button" data-act="week" data-v="free">Nächster freier Termin</button></div>`
    : '';
  return `<div class="bk-days">${days}</div>${empty}`;
}

/* ---- step 4 · Kontakt */
function viewContact() {
  const v = formState();
  const c = S.contact;
  const bad = (ok, msg) => (S.touched && !ok ? `<span class="bk-err">${msg}</span>` : '');
  const field = (key, label, type, ph, ok, msg, wide) => `
    <div class="bk-field${wide ? ' bk-field--wide' : ''}">
      <label for="bk-${key}">${label}</label>
      <input id="bk-${key}" type="${type}" data-field="${key}" value="${esc(c[key])}" placeholder="${esc(ph)}" autocomplete="${type === 'tel' ? 'tel' : type === 'email' ? 'email' : 'on'}" />
      ${bad(ok, msg)}
    </div>`;

  const shots = S.photos.map((p, i) => `<div class="bk-shot"><img src="${p.url}" alt="Foto ${i + 1}" /><button type="button" data-act="rmphoto" data-i="${i}" aria-label="Foto entfernen">×</button></div>`).join('');

  // 2026-11-04: two columns all the way down on a wide screen (e-mail beside the address, notes beside the photos), so the
  // form and its consent box fit one screen; the send error stands at the top of the form, where it is seen.
  return head('Ihre Kontaktdaten', esc(FACTS.reply)) + `
    ${S.sendError ? `<p class="bk-msg bk-warn" role="alert">${esc(S.sendError)} <a href="tel:${esc(FACTS.tel)}">+43 664 2546078</a></p>` : ''}
    <!-- Honeypot: hidden from people, tempting to bots — the live site drops a filled request. -->
    <input type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0" />
    <div class="bk-form">
      ${field('name', 'Vor- &amp; Nachname *', 'text', 'Max Mustermann', v.name, 'Bitte geben Sie Ihren vollständigen Namen ein.')}
      ${field('phone', 'Telefonnummer *', 'tel', '+43 664 000 0000', v.phone, 'Bitte geben Sie eine gültige Telefonnummer ein.')}
      ${field('email', 'E-Mail-Adresse *', 'email', 'max@mustermann.at', v.email, 'Bitte geben Sie eine gültige E-Mail-Adresse ein.', S.mode !== 'mobil')}
      ${S.mode === 'mobil' ? field('address', 'Adresse (Einsatzort) *', 'text', 'Straße, Hausnummer, PLZ, Ort', v.address, 'Bitte geben Sie eine vollständige Adresse ein.') : ''}
      <div class="bk-field bk-field--notes">
        <label for="bk-notes">Anmerkungen</label>
        <textarea id="bk-notes" rows="3" data-field="notes" placeholder="Fahrzeugmodell, Zustand, besondere Wünsche…">${esc(c.notes)}</textarea>
      </div>
      <div class="bk-field bk-field--photos">
        <label>Fahrzeugfotos * <span style="text-transform:none;letter-spacing:0">(1–${MAX_PHOTOS} Fotos)</span></label>
        ${S.photos.length < MAX_PHOTOS ? `<label class="bk-drop" id="bk-drop">
          Fotos auswählen<i class="bk-drop-drag"> oder hierher ziehen</i> <span>${S.photos.length} / ${MAX_PHOTOS}</span>
          <input type="file" accept="image/*" multiple class="bk-file" id="bk-file" />
        </label>` : ''}
        ${shots ? `<div class="bk-shots">${shots}</div>` : ''}
        ${bad(v.photos, 'Bitte laden Sie mindestens 1 Foto hoch.')}
      </div>
      <div class="bk-field bk-field--wide">
        <label class="bk-consent">
          <input type="checkbox" data-field="consent"${c.consent ? ' checked' : ''} />
          <span>Ich akzeptiere die
            <a href="https://www.eliteaufbereitung.at/datenschutz" target="_blank" rel="noreferrer">Datenschutzerklärung</a>,
            <a href="https://www.eliteaufbereitung.at/agb" target="_blank" rel="noreferrer">AGB</a> und
            <a href="https://www.eliteaufbereitung.at/widerruf" target="_blank" rel="noreferrer">Widerrufsbelehrung</a>.</span>
        </label>
        ${bad(v.consent, 'Bitte bestätigen Sie die Bedingungen.')}
      </div>
    </div>`;
}

/* ---- step 5 · Bestätigung */
/* 2026-11-04: the actions („Zum Kalender hinzufügen" first) stand right under the heading, as on Fresha's confirmation —
   on a phone they used to sit under the receipt and three contact tiles, a screen and a half down. */
function viewDone() {
  const t = totals();
  const terms = multiDayTerms(S.mode);
  const row = (k, val, add) => `<div class="bk-sum-row${add ? ' is-add' : ''}"><span>${k}</span><b>${val}</b></div>`;

  const when = S.dt.multiDay && S.dt.date
    ? row(terms.start, `${esc(germanFull(S.dt.date))} ${terms.startTime}`) + row(terms.end, `${esc(germanFull(S.dt.endDate))} ${terms.endTime}`)
    : row('Datum', esc(S.dt.date ? germanFull(S.dt.date) : '—')) + row('Uhrzeit', `${esc(S.dt.time || '—')} Uhr`);

  return `<div class="bk-done">
    <svg class="bk-tick" viewBox="0 0 48 48" aria-hidden="true"><path d="M8 25l11 11L40 13" /></svg>
    <h1 class="bk-h">Anfrage<br>erhalten.</h1>
    <p class="bk-lead">${esc(FACTS.reply)}</p>
    ${S.photoWarning ? `<p class="bk-msg bk-warn">${esc(S.photoWarning)}</p>` : ''}

    <div class="bk-acts">
      ${S.dt.date ? `<a class="bk-act bk-act--main" href="${icsHref()}" download="elite-termin.ics">Zum Kalender hinzufügen</a>` : ''}
      <a class="bk-act" href="tel:${esc(FACTS.tel)}">Anrufen</a>
      <a class="bk-act" href="mailto:${esc(FACTS.mail)}">E-Mail schreiben</a>
      <button class="bk-act" type="button" data-act="again">Neue Anfrage</button>
    </div>

    <div class="bk-table">
      <p class="bk-sum-h">Ihre Buchungsübersicht</p>
      ${S.items.map((i) => row(esc(i.name), esc(formatFrom(linePrice(i, S.size))))).join('')}
      ${S.size ? row(esc(S.size.name), esc(t.anySized ? sizeFactorLabel(S.size) : 'kein Größenfaktor')) : ''}
      ${S.mode === 'mobil' ? row('Anfahrtspauschale', `+${esc(formatEuro(MOBILE_SURCHARGE))}`, true) : ''}
      ${t.mobilPkg > 0 ? row('Mobil-Aufpreis (Premium-Paket)', `+${esc(formatEuro(t.mobilPkg))}`, true) : ''}
      ${row('Service-Art', S.mode === 'mobil' ? 'Mobiler Service' : 'Im Studio')}
      ${when}
      <div class="bk-sum-total"><span>Gesamtsumme</span><b>${esc(formatFrom(t.total))}${t.onRequest ? ' + Aufpreis auf Anfrage' : ''}</b></div>
    </div>

    <div class="bk-contact">
      <a href="tel:${esc(FACTS.tel)}"><small>Telefon</small>+43 664 2546078</a>
      <a href="mailto:${esc(FACTS.mail)}"><small>E-Mail</small>${esc(FACTS.mail)}</a>
      <div><small>${S.mode === 'mobil' ? 'Mobiler Service' : 'Im Studio'}</small>${esc(S.mode === 'mobil' ? S.contact.address : FACTS.studio[S.place] || '')}</div>
    </div>

    <a class="bk-home" href="/">Zurück zur Startseite</a>
  </div>`;
}

/** The chosen appointment as a calendar file, built in the browser — nothing is sent anywhere.
    (Square and Walmart both end on „Add to calendar"; it is the one thing a confirmation can
    actually do for you.) */
function icsHref() {
  const pad = (x) => String(x).padStart(2, '0');
  const stamp = (dt) => `${dt.getFullYear()}${pad(dt.getMonth() + 1)}${pad(dt.getDate())}T${pad(dt.getHours())}${pad(dt.getMinutes())}00`;
  const d = duration();
  const start = new Date(S.dt.date);
  if (S.dt.time) {
    const [h, m] = S.dt.time.split(':').map(Number);
    start.setHours(h, m, 0, 0);
  } else start.setHours(9, 0, 0, 0);
  const end = S.dt.multiDay ? new Date(S.dt.endDate || S.dt.date) : new Date(start.getTime() + d.durationMin * 60000);
  if (S.dt.multiDay) end.setHours(16, 0, 0, 0);
  const where = S.mode === 'mobil' ? (S.contact.address || 'Mobiler Service') : (FACTS.studio[S.place] || '');
  const what = S.items.map((i) => i.name).join(', ');
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Elite Auto Aufbereitung//Termin//DE',
    'BEGIN:VEVENT', `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`,
    `SUMMARY:Elit\u00e9 \u2014 ${what}`, `LOCATION:${where}`,
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`;
}

/* ---- the running summary
   2026-11-04: from the first step on (Service is step 0 now), the WHAT first and the where/when under it, and it ends in
   the main button (cta) — the summary IS the place you leave a step from, as on Fresha and Square. On a phone the same
   block opens as a sheet from the bottom bar. The price note is the client's own Preishinweis, words only dropped:
   „Die angegebenen Preise sind Richtpreise … Der endgültige Preis wird vor Ort individuell festgelegt." */
function viewSide() {
  if (S.step > 4) return null;
  const t = totals();
  const d = duration();
  const row = (k, val, add) => `<div class="bk-sum-row${add ? ' is-add' : ''}"><span>${k}</span><b>${val}</b></div>`;

  const lines = S.items.map((i) => `<div class="bk-sum-row bk-sum-item">
      <span>${esc(i.name)}</span>
      <b>${esc(formatFrom(linePrice(i, S.size)))}</b>
      <button class="bk-chip-x" type="button" data-act="pick" data-id="${esc(i.id)}" aria-label="${esc(i.name)} entfernen">×</button>
    </div>`).join('');

  return `<div class="bk-side-in">
    <div class="bk-side-top"><p class="bk-sum-h">Ihre Auswahl</p><button class="bk-sheet-x" type="button" data-act="sheet" aria-label="Zusammenfassung schließen">×</button></div>
    ${lines || '<p class="bk-sum-empty">Noch keine Leistung gewählt.</p>'}
    ${S.mode ? row('Service-Art', S.mode === 'mobil' ? 'Mobiler Service' : 'Im Studio') : ''}
    ${S.mode === 'studio' && S.place ? row('Standort', esc(town(S.place))) : ''}
    ${S.size ? row(S.size.name, esc(t.anySized ? sizeFactorLabel(S.size) : 'kein Größenfaktor')) : ''}
    ${S.mode === 'mobil' ? row('Anfahrtspauschale', `+${esc(formatEuro(MOBILE_SURCHARGE))}`, true) : ''}
    ${t.mobilPkg > 0 ? row('Mobil-Aufpreis', `+${esc(formatEuro(t.mobilPkg))}`, true) : ''}
    ${S.items.length ? row('Dauer', esc(d.multiDay ? daysLabel(d.spanDays) : durLabel(d.durationMin))) : ''}
    ${S.dt.date ? row('Termin', esc(shortDate(S.dt.date)) + (S.dt.time ? ` · ${S.dt.time}` : '')) : ''}
    ${S.items.length ? `<div class="bk-sum-total"><span>Geschätzt</span><b>${esc(formatFrom(t.total))}</b></div>` : ''}
    ${S.items.length && t.anySized && !S.size ? '<p class="bk-sum-hint">Im Schritt „Fahrzeug" kommt der Größenfaktor Ihrer Klasse dazu.</p>' : ''}
    ${t.onRequest ? '<p class="bk-sum-hint">Großfahrzeuge: den Aufpreis nennen wir nach dem Blick aufs Fahrzeug.</p>' : ''}
    ${S.items.length ? '<p class="bk-sum-hint bk-sum-note">Richtpreise — der endgültige Preis wird vor Ort individuell festgelegt.</p>' : ''}
    ${cta()}
  </div>`;
}

/* ---- the phone's bottom bar (2026-11-04): what is in the cart and what it costs, and the main button. Fresha iOS:
   „Total US$15,45 [Continue]". A tap on the left half opens the whole summary as a sheet. */
function viewBar() {
  if (S.step > 4) return '';
  const t = totals();
  const n = S.items.length;
  const what = n === 0 ? 'Noch keine Leistung' : n === 1 ? S.items[0].name : `${n} Leistungen`;
  return `<button class="bk-bar-sum" type="button" data-act="sheet" aria-expanded="${!!S.sheet}" aria-controls="bk-side">
      <span class="bk-bar-l">${esc(what)}</span>
      <span class="bk-bar-t">${n ? esc(formatFrom(t.total)) : '—'}<span class="bk-bar-more">${n ? 'Details' : ''}</span></span>
    </button>
    ${cta()}`;
}

/* ── render ────────────────────────────────────────────────────────────────── */

const railEl = $('#bk-rail');
const mainEl = $('#bk-main');
const sideEl = $('#bk-side');
const stageEl = $('.bk-stage');
const modalEl = $('#bk-modal');
const devEl = $('.bk-dev');
// 2026-11-04: the phone's bottom bar — buchen.html carries <div id="bk-bar">; an older page without it gets one here
const barEl = $('#bk-bar') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'bk-bar', className: 'bk-bar' }));

function render() {
  /* 2026-12-19: the rail is the five step names in sentence case — no numbers, no ticks (§ 3.1). The order is the row;
     the one you are on is ink with a green rule under it, a done one is a link back, a later one is grey. */
  railEl.innerHTML = STEPS.map((label, i) => {
    const state = S.step === i ? ' is-now' : S.step > i ? ' is-done' : '';
    return `<li${S.step === i ? ' class="is-now"' : ''}><button class="bk-step${state}" type="button"${S.step > i ? ` data-act="goto" data-v="${i}"` : ' disabled'}${S.step === i ? ' aria-current="step"' : ''}>
      <span class="bk-step-t">${label}</span>
    </button></li>`;
  }).join('');

  const views = [viewServices, viewPlace, viewVehicle, viewDate, viewContact, viewDone];   // 2026-11-04: Service first
  mainEl.innerHTML = views[S.step]();
  const sheetOn = !!S.sheet && S.step <= 4;
  modalEl.innerHTML = S.pending ? dialog() : S.placeOpen ? placeDialog() : S.phoneFor ? phoneDialog()
    : sheetOn ? '<div class="bk-sheet-veil" data-act="sheet" aria-hidden="true"></div>' : '';

  const side = viewSide();
  sideEl.hidden = !side;
  sideEl.innerHTML = side || '';
  sideEl.classList.toggle('is-sheet', sheetOn);
  stageEl.classList.toggle('is-solo', !side);
  const bar = viewBar();
  barEl.innerHTML = bar;
  barEl.hidden = !bar;
  document.documentElement.classList.toggle('bk-has-bar', !!bar);
  document.documentElement.classList.toggle('bk-sheet-open', sheetOn);

  if (S.step === 0) fitTabs();
  if (S.step === 3) { fitDay(); showFirstSlot(); }
  if (S.step === 4) wirePhotos();
  if (devEl) devEl.hidden = !CAL.demo;
}

/** 2026-11-04: when the eight tabs are wider than the column (a phone, or a laptop with the summary beside it) the row
    slides: its edge fades, and the open tab is brought into view — a „Buchen" for an add-on opens „Zusatzpakete", which
    otherwise sat off-screen to the right. Scrolled by hand (scrollLeft), so the page itself never moves. */
function fitTabs() {
  const row = $('.bk-tabs', mainEl);
  if (!row) return;
  const over = row.scrollWidth > row.clientWidth + 1;
  row.classList.toggle('is-scroll', over);
  const on = $('.bk-tab.is-on', row);
  if (!over || !on) return;
  const a = on.getBoundingClientRect();
  const b = row.getBoundingClientRect();
  row.scrollLeft += (a.left + a.width / 2) - (b.left + b.width / 2);
}

/** 2026-11-04: the day view is as tall as the first screen has room for — between 220 px and its natural 62 px per hour —
    so the day strip, the slots and the main button are in view together (a ten-hour day was 620 px, the button 364 px
    below the fold at 1440 × 900). Measured where the day starts on the PAGE, because a step always opens at the top. */
function fitDay() {
  const cd = $('.bk-cd', mainEl);
  const body = cd && $('.bk-cd-body', cd);
  if (!body) return;
  const natural = +cd.dataset.natural || 620;
  const barH = barEl && !barEl.hidden && getComputedStyle(barEl).display !== 'none' ? barEl.getBoundingClientRect().height : 0;
  const top = body.getBoundingClientRect().top + window.scrollY;
  const room = window.innerHeight - top - barH - 20;
  cd.style.setProperty('--bk-cd-h', `${Math.round(Math.max(220, Math.min(natural, room)))}px`);
}
let fitTimer = 0;
window.addEventListener('resize', () => { clearTimeout(fitTimer); fitTimer = setTimeout(() => { if (S.step === 3) fitDay(); }, 120); });
SHORT.addEventListener('change', () => { if (S.step === 0) render(); });

/** Bring the earliest free slot into view — a day whose only opening is at 16:00, or a Friday on a
    phone's sideways-scrolling week, would otherwise sit outside the box and read as "nothing free". */
function showFirstSlot() {
  const slot = $('.bk-tp', mainEl) || $('.bk-dp:not(.is-off)', mainEl) || $('.bk-day:not(.is-off)', mainEl);
  if (!slot) return;
  const box = $('.bk-scroll', mainEl);
  if (!box) return;
  const b = box.getBoundingClientRect();
  box.scrollTop += slot.getBoundingClientRect().top - b.top - 76;   // 76 = the sticky day-name row
  const col = slot.closest('.bk-col');
  if (col && box.scrollWidth > box.clientWidth) {
    const c = col.getBoundingClientRect();
    box.scrollLeft += (c.left - b.left) - (b.width - c.width) / 2;
  }
}

function dialog() {
  return `<div class="bk-veil" data-act="okdisclaimer">
    <div class="bk-dialog" role="dialog" aria-modal="true">
      <h3>Preishinweis</h3>
      <p>Die angegebenen Preise sind <b>Richtpreise</b> und können je nach Fahrzeuggröße und Verschmutzungsgrad variieren. Der endgültige Preis wird vor Ort individuell festgelegt.</p>
      <button class="bk-next" type="button" data-act="okdisclaimer">Verstanden</button>
    </div>
  </div>`;
}

/** Step change: the new step slides in from the side it came from, and the page goes back to the top.
    2026-11-04: every step is a history entry, so the phone's back button (and the browser's) goes one step back instead
    of leaving the booking and losing everything in it. `trail` mirrors the entries this page made: trail[i] = the step. */
const trail = [];
let at = 0;
function go(step, fromHistory = false) {
  const cls = step > S.step ? 'is-fwd' : 'is-back';
  S.step = step;
  S.touched = false;
  S.hint = null;
  S.sheet = false;
  if (!fromHistory) {
    trail.length = at + 1;
    trail.push(step);
    at = trail.length - 1;
    history.pushState({ bk: step, i: at }, '');
  }
  if (step === 3 && CAL.loaded && !CAL.demo) loadCalendar();   // fresh free/busy on the way in
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (step === 3) fitDay();                // measured again at the top of the page
  mainEl.classList.remove('is-fwd', 'is-back');
  void mainEl.offsetWidth;                 // restart the animation on an element that never left
  mainEl.classList.add(cls);
  $('.bk-h', mainEl)?.focus({ preventScroll: true });   // a screen reader starts reading at the new step, not the old button
}

/** „Zurück": the browser's back when the entry before is the step before (so the two never disagree), else a new entry. */
function back() {
  if (S.step <= 0) return;
  if (at > 0 && trail[at - 1] === S.step - 1) history.back();
  else go(S.step - 1);
}

window.addEventListener('popstate', (e) => {
  const st = e.state;
  if (!st || typeof st.bk !== 'number') return;
  at = st.i ?? 0;
  if (S.step === 5) {
    // the request is sent: back leaves the booking for the page before it, instead of reopening a filled form
    history.go(-(at + 1));
    return;
  }
  S.pending = null; S.placeOpen = false; S.phoneFor = null;
  // after a reload the older entries still exist, but the cart they were made with does not: never land on a step whose
  // earlier steps are unanswered — stop at the first one that is
  let target = st.bk;
  for (let s = 0; s < target; s++) if (!canLeave(s)) { target = s; break; }
  if (target !== S.step) go(target, true);
  else render();
});
mainEl.addEventListener('animationend', () => mainEl.classList.remove('is-fwd', 'is-back'));

/* ── sending (photos → Cloudinary, the booking → POST /api/book) ───────────── */

/** One photo to the live site's unsigned Cloudinary preset (the same call as BookingPage.jsx). */
async function uploadPhoto(file) {
  const fd = new FormData();
  fd.append('file', file);
  fd.append('upload_preset', 'vdrpbzfw');
  const res = await fetch('https://api.cloudinary.com/v1_1/ddtmjszd6/image/upload', { method: 'POST', body: fd });
  const data = await res.json().catch(() => ({}));
  if (!data.secure_url) throw new Error('Upload fehlgeschlagen');
  return data.secure_url;
}

/** src/lib/photoUploads.js, as a plain function: failures never kill a completed booking. */
function summarizePhotoUploads(results) {
  const urls = results.filter((r) => r.status === 'fulfilled').map((r) => r.value);
  const failed = results.length - urls.length;
  let warning = null;
  if (failed === results.length && failed) {
    warning = failed === 1
      ? 'Ihr Foto konnte nicht übertragen werden — die Buchung ist aber angekommen.'
      : 'Ihre Fotos konnten nicht übertragen werden — die Buchung ist aber angekommen.';
  } else if (failed) {
    warning = `${failed} von ${results.length} Fotos konnten nicht übertragen werden — die Buchung ist aber angekommen.`;
  }
  return { urls, warning };
}

async function submit() {
  S.sending = true;
  S.sendError = null;
  render();

  if (CAL.demo) {                          // the local prototype only: nothing is sent
    S.sending = false;
    return go(5);
  }

  const honeypot = $('input[name="website"]', mainEl)?.value || '';
  const results = await Promise.allSettled(S.photos.map((p) => uploadPhoto(p.file)));
  const { urls: photoUrls, warning } = summarizePhotoUploads(results);

  // the studio sees the numbers the customer confirmed: every line at its SIZED price
  const t = totals();
  const d = duration();
  const services = S.items.map((i) => {
    const priceNum = linePrice(i, S.size);
    return { ...i, priceNum, price: i.priceSuffix ? `${formatFrom(priceNum)} ${i.priceSuffix}` : formatFrom(priceNum) };
  });
  const c = S.contact;
  const payload = {
    date: isoKey(S.dt.date),
    time: d.multiDay ? null : S.dt.time,
    services,
    contact: { name: c.name.trim(), phone: c.phone.trim(), email: c.email.trim(), address: c.address.trim(), notes: c.notes },
    website: honeypot,                     // spam trap: the server silently drops a filled one
    serviceMode: S.mode,
    location: S.mode === 'mobil' ? c.address.trim() : (FACTS.studio[S.place] || FACTS.studio.feldkirch),
    vehicleCategory: S.size?.name,
    vehicleSizeFactor: sizeFactorForRecord(S.size, t.anySized),
    mobileSurcharge: t.anfahrt,
    mobilePackageSurcharge: t.mobilPkg,
    totalStr: t.onRequest ? `${formatFrom(t.total)} + Aufpreis auf Anfrage` : formatFrom(t.total),
    photoUrls,
    durationMin: d.durationMin,
    multiDay: d.multiDay,
    spanDays: d.spanDays,
  };

  let res = null;
  let data = {};
  try {
    res = await fetch('/api/book', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    data = await res.json().catch(() => ({}));
  } catch { /* network down — handled below as „did not arrive" */ }
  S.sending = false;

  if (res && res.ok) {
    S.photoWarning = warning;
    return go(5);
  }
  if (res && res.status === 409 && data.error === 'slot_taken') {
    // taken while the customer typed: back to the calendar, with the reason, and fresh data
    S.dt = { date: null, time: null, multiDay: d.multiDay, spanDays: null, endDate: null };
    S.calNote = 'Dieser Termin wurde soeben von jemand anderem gebucht. Bitte wählen Sie einen anderen Zeitpunkt.';
    loadCalendar();
    return go(3);
  }
  S.sendError = 'Die Anfrage konnte nicht gesendet werden. Bitte versuchen Sie es erneut oder rufen Sie uns direkt an:';
  render();
}

/* ── events ────────────────────────────────────────────────────────────────── */

/* Esc closes the standort popup. There was no keyboard handler on this page at all before
   2026-09-22 — the price notice could only be dismissed with the mouse. Now both can. */
document.addEventListener('keydown', (e) => {
  // 2026-11-04: the cards are <div role="button"> — Enter and Space press them, as they would a real button
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[role="button"][data-act]')) { e.preventDefault(); e.target.click(); return; }
  if (e.key !== 'Escape') return;
  if (S.placeOpen) { S.placeOpen = false; render(); }
  else if (S.phoneFor) { S.phoneFor = null; render(); }
  else if (S.pending) confirmPending();
  else if (S.sheet) { S.sheet = false; render(); }
});

/** 2026-11-04: „Anfrage absenden" pressed with something missing — the errors show and the first field gets the focus. */
function showFirstError() {
  const err = $('.bk-err', mainEl);
  const field = err && err.closest('.bk-field');
  const target = field && $('input, textarea', field);
  if (!field) return;
  field.scrollIntoView({ block: 'center', behavior: reduced ? 'instant' : 'smooth' });
  target?.focus({ preventScroll: true });
}

/** 2026-12-19: every action re-renders the step, so the control that was pressed is a new element and the focus fell to
    <body> — a keyboard user pressed „Mehr anzeigen", a tab or a card and was back at the top of the page. The pressed
    control is remembered by what it is (class + data-act + its data-*), and after the render the focus goes back to its
    new copy. A step change focuses the step title itself (go()); an open dialog keeps its own focus; closing the price
    notice returns to the card that opened it. */
function focusKey(el) {
  const act = el.dataset.act;
  if (act === 'okdisclaimer') return S.pending ? `.bk-opt[data-act="pick"][data-id="${CSS.escape(S.pending)}"]` : null;
  if (act === 'closeplace' || act === 'place') return '.bk-opt[data-act="mode"][data-v="studio"]';
  if (act === 'closephone') return S.phoneFor ? `.bk-opt[data-act="phone"][data-id="${CSS.escape(S.phoneFor)}"]` : null;
  if (el.closest('#bk-modal')) return null;
  const attrs = ['id', 'v', 'd', 't', 'i'].filter((k) => el.dataset[k] != null)
    .map((k) => `[data-${k}="${CSS.escape(el.dataset[k])}"]`).join('');
  return `.${CSS.escape(el.classList[0] || '')}[data-act="${CSS.escape(act)}"]${attrs}`;
}
function restoreFocus(sel) {
  const dlg = $('.bk-dialog', modalEl);
  const active = document.activeElement;
  // a dialog that just opened (price notice, Standort, phone-only) takes the focus on its own main button
  if (dlg) { if (!dlg.contains(active)) ($('.bk-next', dlg) || $('button', dlg))?.focus({ preventScroll: true }); return; }
  if (!sel) return;
  if (active && active !== document.body && document.contains(active)) return;
  document.querySelector(sel)?.focus({ preventScroll: true });
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  const sel = el && el.dataset.act !== 'submit' ? focusKey(el) : null;
  onAct(e);
  restoreFocus(sel);
});

function onAct(e) {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  // the veil closes on the backdrop, but a click inside the dialog must not
  if (el.classList.contains('bk-veil') && e.target !== el) return;
  const act = el.dataset.act;
  const v = el.dataset.v;

  if (act === 'sheet') { S.sheet = !S.sheet; return render(); }
  if (act === 'mode') {
    S.hint = null;
    S.mode = v;
    if (v === 'mobil') { S.place = null; S.placeOpen = false; }
    else {
      if (!S.place) S.place = 'feldkirch';        // the first studio; Nüziders is one tap away
      S.placeOpen = true;                         // … and the popup lets you say so
    }
    return render();
  }
  if (act === 'place') { S.hint = null; S.place = v; S.placeOpen = false; dropTakenPick(); return render(); }
  if (act === 'closeplace') { S.placeOpen = false; return render(); }
  if (act === 'phone') { S.phoneFor = el.dataset.id; return render(); }
  if (act === 'closephone') { S.phoneFor = null; return render(); }
  if (act === 'tab') { S.tab = v; return render(); }
  if (act === 'more') { S.open[el.dataset.id] = !S.open[el.dataset.id]; return render(); }
  if (act === 'pick') return toggle(el.dataset.id);
  if (act === 'rec') return toggle(el.dataset.id);
  if (act === 'okdisclaimer') return confirmPending();
  if (act === 'swap') {
    const { best } = advice();
    if (best) {
      S.items = [...S.items.filter((i) => !best.replaces.includes(i.id)), pkgItem(tierPackages.find((p) => p.id === best.pkg.id))];
      afterCartChange();
    }
    return;
  }
  if (act === 'size') { S.hint = null; S.size = VEHICLE_SIZES.find((c) => c.id === v); return render(); }
  if (act === 'week') {
    const n = now();
    S.weekTouched = true;
    if (v === 'prev') S.weekStart = addDays(S.weekStart, -7);
    else if (v === 'next') S.weekStart = addDays(S.weekStart, 7);
    else if (v === 'today') S.weekStart = weekStartMonday(n);
    else if (v === 'free') {
      const first = availableDays(n, duration(), placeAvail(), n).items.find((it) => it.kind === 'day');
      if (first) S.weekStart = weekStartMonday(first.date);
    }
    return render();
  }
  if (act === 'openday') {
    // open a day without choosing a time yet — the pills below re-render for it
    S.dt = { ...S.dt, date: dateOf(el.dataset.d), time: null, multiDay: false, spanDays: null, endDate: null };
    return render();
  }
  if (act === 'slot') {
    S.calNote = null;
    S.hint = null;
    S.dt = { ...S.dt, date: dateOf(el.dataset.d), time: el.dataset.t, multiDay: false, spanDays: null, endDate: null };
    return render();
  }
  if (act === 'day') {
    S.calNote = null;
    S.hint = null;
    const d = duration();
    const start = dateOf(el.dataset.d);
    const span = workingSpan(start, d.spanDays);
    S.dt = { date: start, time: null, multiDay: true, spanDays: d.spanDays, endDate: span[span.length - 1] || start };
    return render();
  }
  if (act === 'clearpick') { S.dt = { date: null, time: null, multiDay: duration().multiDay, spanDays: null, endDate: null }; return render(); }
  if (act === 'rmphoto') {
    const i = +el.dataset.i;
    URL.revokeObjectURL(S.photos[i].url);
    S.photos.splice(i, 1);
    return render();
  }
  if (act === 'again') { location.reload(); return; }
  if (act === 'goto') return go(+v);
  if (act === 'back') return back();
  if (act === 'next') {
    if (canLeave()) go(S.step + 1);
    else { S.hint = missing(); render(); }
    return;
  }
  if (act === 'reloadcal') { CAL.failed = false; render(); loadCalendar(); return; }
  if (act === 'submit') {
    if (S.sending) return;
    S.touched = true;
    if (!canLeave()) { S.hint = missing(); render(); showFirstError(); return; }
    S.hint = null;
    submit();
  }
}

/** "2026-09-17" → a local Date at midnight (never `new Date(iso)`, which is UTC). */
function dateOf(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

document.addEventListener('input', (e) => {
  const key = e.target.dataset?.field;
  if (!key) return;
  S.contact[key] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
  if (e.target.type === 'checkbox') return render();
  // re-rendering on every keystroke would lose the caret: only the main buttons' state changes (summary + phone bar)
  const ok = canLeave();
  document.querySelectorAll('.bk-next[data-act="submit"]').forEach((btn) => {
    btn.classList.toggle('is-blocked', !ok);
    if (ok) btn.removeAttribute('aria-disabled'); else btn.setAttribute('aria-disabled', 'true');
  });
});

/** Photos: an object URL for the preview here; the file itself goes to Cloudinary on submit. */
function wirePhotos() {
  const drop = $('#bk-drop', mainEl);
  const input = $('#bk-file', mainEl);
  if (!drop || !input) return;
  const add = (files) => {
    const ok = [...files].filter((f) => f.type.startsWith('image/')).slice(0, MAX_PHOTOS - S.photos.length);
    if (!ok.length) return;
    S.photos.push(...ok.map((f) => ({ url: URL.createObjectURL(f), name: f.name, file: f })));
    render();
  };
  input.addEventListener('change', () => add(input.files));
  drop.addEventListener('dragover', (e) => e.preventDefault());
  drop.addEventListener('drop', (e) => { e.preventDefault(); add(e.dataTransfer.files); });
}

/* ── the navbar ────────────────────────────────────────────────────────────── */

/* hero.js is the homepage's script and is not loaded here, so this page carries the one piece of
   it that the shared navbar needs: the phone menu. The bar itself keeps its scrolled look at every
   scroll position (there is no hero underneath it to be transparent over). */
(function nav() {
  const menu = $('#mobile-menu');
  const toggle = $('[data-nav-toggle]');
  if (!menu || !toggle) return;
  let open = false;
  let tl = null;

  function set(want) {
    if (want === open) return;
    open = want;
    document.body.style.overflow = want ? 'hidden' : '';
    menu.style.pointerEvents = want ? 'auto' : 'none';
    menu.inert = !want;
    toggle.setAttribute('aria-expanded', String(want));
    toggle.setAttribute('aria-label', want ? 'Menü schließen' : 'Menü öffnen');
    $('[data-icon="menu"]', toggle).toggleAttribute('hidden', want); // an <svg> has no .hidden property — the attribute is what hides it
    $('[data-icon="x"]', toggle).toggleAttribute('hidden', !want);
    const gsap = window.gsap;
    if (!gsap) { menu.style.clipPath = want ? 'circle(150% at calc(100% - 2.5rem) 1.75rem)' : 'circle(0% at calc(100% - 2.5rem) 1.75rem)'; return; }
    if (want) {
      tl = gsap.timeline();
      tl.fromTo(menu, { clipPath: 'circle(0% at calc(100% - 2.5rem) 1.75rem)' },
        { clipPath: 'circle(150% at calc(100% - 2.5rem) 1.75rem)', duration: 0.7, ease: 'power4.inOut' });
      tl.fromTo([...menu.querySelectorAll('.menu-item')],
        { y: 40, opacity: 0, scale: 0.95, filter: 'blur(8px)' },
        { y: 0, opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.5, stagger: 0.08, ease: 'power3.out' }, '-=0.3');
    } else if (tl) tl.timeScale(1.5).reverse();
  }

  /* 2026-12-19 (review): the toggle says what it does and whether the menu is open, the closed menu is inert (out of the tab order), Escape closes it. */
  menu.inert = true;
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', 'mobile-menu');
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) { set(false); toggle.focus(); } });
  toggle.addEventListener('click', () => set(!open));
  menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => set(false)));
  $('[data-nav-home]')?.addEventListener('click', () => { location.href = '/'; });
  window.addEventListener('scroll', () => { if (open) set(false); }, { passive: true });
}());

/* ── boot ──────────────────────────────────────────────────────────────────── */

// The live site accepts ?service=mobil from the mobile-service page — keep the same entry point. Since 2026-11-04 it only
// answers the Standort question in advance; the visitor still starts with the services (Service first).
const params = new URLSearchParams(location.search);
if (params.get('service') === 'mobil') S.mode = 'mobil';

/* 2026-11-04 — the way in from a price card: buchen.html?leistung=<id>[,<id>…]. The ids are this page's own (`tier-…`,
   `${categoryId}-${index}`); _build/packages.mjs writes one into every „Buchen" and stops the build if one does not resolve
   in assets/data/services.js. An unknown or expired id is skipped, never guessed. The card lands in the cart without the
   Preishinweis dialog — its words stand in the summary — and its tab opens. A „Nur auf Termin" id opens the phone dialog. */
for (const id of (params.get('leistung') || '').split(',').map((s) => s.trim()).filter(Boolean)) {
  const src = sourceOf(id);
  if (!src || (src.pkg.until && !inSeason(src.pkg))) continue;
  S.tab = src.cat ? src.cat.id : 'aio';
  if (src.pkg.phoneOnly) { S.phoneFor = id; continue; }
  if (!has(id)) S.items.push(itemById(id));
}
if (S.items.length) { const d = duration(); lastShape = d.multiDay ? `m${d.spanDays}` : `s${d.durationMin}`; }

// the first history entry of the booking (a reload keeps the index the entry already had)
at = history.state && typeof history.state.i === 'number' ? history.state.i : 0;
trail[at] = S.step;
history.replaceState({ bk: S.step, i: at }, '');
render();
loadCalendar();
// every 30 s while the Termin step is open and the tab is seen, so a slot taken meanwhile disappears
setInterval(() => { if (S.step === 3 && document.visibilityState === 'visible') loadCalendar(); }, 30_000);
// a „Buchen" for a card far down a long tab (an add-on in „Beschichten") lands with that card in view, not below the fold.
// Cosmetic, so it runs AFTER the calendar has been asked for and can never stop the page from working: no
// `checkVisibility()` (iOS before 17.4 does not have it and would have thrown here) and a try around the whole of it.
try {
  if (S.items.length) {
    const picked = $(`.bk-tile[data-id="${CSS.escape(S.items[S.items.length - 1].id)}"]`, mainEl);
    const r = picked && picked.getBoundingClientRect();
    const barShown = !barEl.hidden && getComputedStyle(barEl).display !== 'none';
    const floor = innerHeight - (barShown ? barEl.getBoundingClientRect().height : 0);
    if (r && (r.bottom > floor || r.top < 0)) picked.scrollIntoView({ block: 'center' });
  }
} catch { /* a page that cannot scroll there still works */ }
