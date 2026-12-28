/* Elité, booking page 2027: the part every version shares.
   Rules, prices, opening hours and free slots are NOT written here. They come from the live site's own modules in
   assets/data/ (copied from the repo, never edited). This file holds the state, the clicks, the calendar and the sending,
   ported from site/booking.js (branch variant/2027-tool). A version (v1.js … v6.js) only decides how a step looks.

   Rendering: a step is painted once when it opens. After that only classes and texts change (sync), so cards can move
   softly instead of being thrown away and drawn again. Calendar and photo list redraw their own small area. */
import { serviceCategories, tierPackages, allInOnePackages } from './assets/data/services.js';
import {
  MOBILE_SURCHARGE, VEHICLE_SIZES, computeTotals, linePrice, formatEuro, formatFrom, sizeFactorForRecord,
} from './assets/data/pricing.js';
import {
  DAYS_SHORT, MONTHS, HORIZON_DAYS, DAY, startOfDay, addDays, sameDay, isoKey, minToTime, isWorkingDay,
  weekStartMonday, weekDays, durLabel, daysLabel, germanFull, computeBookingDuration, sameDayPlan, makeAvailability,
  multiDayStartState, workingSpan, availableDays, multiDayTerms,
} from './assets/data/scheduling.js';
import { serviceRecommendations, exclusionRules, packageDetectionRules } from './assets/data/recommendations.js';
import { FACTS } from './assets/data/facts.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
/* TRY = these six pages are only for choosing: example dates, nothing is ever sent, on this computer and online alike.
   The chosen version gets TRY = false when it is built into the site. Everything between the „live" marks is the real calendar
   and the real sending; _build/online.mjs cuts it out of the copy that Matthias opens. */
export const TRY = true;
/** Where the logo leads: here back to the six pages, on the real site to the home page. */
export const HOME = TRY ? (LOCAL ? '/' : '/buchungsseiten') : '/';

/* ── words: one big word per product, one short line. Everything else of a service sits behind „Details". ───────────
   The words shorten the client's own names; nothing is added. The full name stays in the details, the summary and the mail. */
export const WORDS = {
  'tier-bronze': { word: 'Essential', plain: 'Sauber', line: 'Innen und außen gereinigt', parts: ['Handwäsche', 'Innenreinigung'], img: 'spruehflasche' },
  'tier-silber': { word: 'Restore', plain: 'Poliert', line: 'Dazu feine Kratzer weg', parts: ['Handwäsche', 'Innenreinigung', 'Politur'], img: 'polierpads' },
  'tier-gold': { word: 'Perfect', plain: 'Hochglanz', line: 'Dazu Kratzer weg', parts: ['Handwäsche', 'Innenreinigung', 'Politur in 2 Stufen', 'Fenster beschichtet'], img: 'politur-kotfluegel' },
  'tier-elite': { word: 'Endstufe', plain: 'Keramik', line: 'Alles, mit Keramik', parts: ['Handwäsche', 'Innenreinigung', 'Politur in 3 Gängen', 'Keramik'], img: 'scheinwerfer' },
  'handwaesche-0': { word: 'Basic', line: 'Waschen, Felgen, trocknen', img: 'n-schaum-auto' },
  'handwaesche-1': { word: 'Premium', line: 'Dazu Teer und Flugrost weg', img: 'n-handwaesche' },
  'innenreinigung-0': { word: 'Basic', line: 'Saugen, abstauben, Fenster', img: 'schalter' },
  'innenreinigung-1': { word: 'Premium', line: 'Dazu Sitze, Leder, Teppiche', img: 'sitz-spray' },
  'innenreinigung-2': { word: 'Leder', line: 'Sitze beschichten', img: 'naht-perforiert' },
  'politur-0': { word: 'Leicht', line: 'Sehr feine Kratzer', img: 'politur-dach' },
  'politur-1': { word: 'Schwer', line: 'Mittlere bis tiefe Kratzer', img: 'polierpads' },
  'politur-2': { word: 'Spot', line: 'Kleine Stelle, nur als Zusatz', img: 'n-politur-tuer' },
  'politur-3': { word: 'Scheinwerfer', line: 'Wieder klar, mit UV-Schutz', img: 'n-scheinwerfer' },
  'keramik-0': { word: 'Neuwagen', line: 'Bis 4.000 km', img: 'politur-dach' },
  'keramik-1': { word: 'Keramik', line: 'Hält 2 bis 3 Jahre', img: 'politur-kotfluegel' },
  'keramik-2': { word: 'Matt', line: 'Für matte Lacke', img: 'scheinwerfer' },
  'verkauf-0': { word: 'Verkaufsfertig', line: 'Oder Leasingrückgabe' },
  'lenkrad-0': { word: 'Lenkrad', line: 'Neu gefärbt' },
  'zusatz-0': { word: 'Seitenscheiben', line: 'Beschichten' },
  'zusatz-1': { word: 'Frontscheibe', line: 'Beschichten' },
  'zusatz-2': { word: 'Alle Fenster', line: 'Beschichten' },
  'zusatz-3': { word: 'Felgen', line: 'Keramik, 1 Schicht' },
  'zusatz-4': { word: 'Felgen Plus', line: 'Keramik, 2 Schichten' },
  'zusatz-5': { word: 'Stoffsitz', line: 'Imprägnieren' },
  'zusatz-6': { word: 'Armaturen', line: 'Und Türverkleidung' },
  'zusatz-7': { word: 'Dachhimmel', line: 'Intensiv reinigen' },
  'zusatz-8': { word: 'Leder', line: 'Keramik' },
  'zusatz-9': { word: 'Hundehaare', line: 'Entfernen' },
  'zusatz-10': { word: 'Motorraum', line: 'Waschen, konservieren' },
  'zusatz-11': { word: 'Cabrio', line: 'Verdeck imprägnieren' },
  'zusatz-12': { word: 'Auspuff', line: 'Blende polieren' },
  'zusatz-13': { word: 'Kunststoff', line: 'Außen beschichten' },
  'zusatz-16': { word: 'Ozon', line: 'Gegen Gerüche' },
};
/** The five doors of step one. „Extras" holds everything that is not a package, a wash, an interior, a polish or ceramic. */
export const TABS = [
  { id: 'aio', label: 'Pakete' }, { id: 'handwaesche', label: 'Handwäsche' }, { id: 'innenreinigung', label: 'Innen' },
  { id: 'politur', label: 'Politur' }, { id: 'keramik', label: 'Keramik' }, { id: 'extras', label: 'Extras' },
];
const EXTRA_CATS = ['verkauf', 'lenkrad', 'zusatz'];
export const STEPS = ['Service', 'Standort', 'Fahrzeug', 'Termin', 'Kontakt'];
export const ASK = ['Was braucht Ihr Auto?', 'Wo?', 'Welches Auto?', 'Wann?', 'Fast fertig.', 'Danke.'];
export const PLACES = [
  { v: 'feldkirch', word: 'Feldkirch', line: 'Ketschelenstraße 1', img: 'n-studio-weiss' },
  { v: 'nueziders', word: 'Nüziders', line: 'Bundesstraße 2a', img: 'halle-nueziders' },
  { v: 'mobil', word: 'Bei Ihnen', line: 'Wir kommen vorbei', img: 'hero-van-long-poster' },
];
export const CARS = {
  kleinwagen: { word: 'Kleinwagen', line: 'VW Polo, Opel Corsa' }, kompakt: { word: 'Kompakt', line: 'VW Golf, Audi A3' },
  mittelklasse: { word: 'Limousine', line: 'VW Passat, BMW 5er' }, suv: { word: 'SUV / Van', line: 'VW Tiguan, BMW X5' },
  gross: { word: 'Transporter', line: 'VW Bus, Wohnmobil' },
};

/* ── money, shown the short way („ab 650 €"). The numbers are the client's own, never rounded or converted here. ── */
const N = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
export const eur = (n) => `${N.format(n)}\u00a0€`;
export const ab = (n) => `ab\u00a0${eur(n)}`;
/** What one chosen service costs for the chosen car, written like on its card: fixed prices without „ab", „pro Sitz" stays. */
export const itemPrice = (i, size = S.size) => { const p = sourceOf(i.id).pkg; return (p.fixedPrice ? eur : ab)(linePrice(i, size)) + (p.priceSuffix ? ` ${p.priceSuffix}` : ''); };
export const totalText = (t = totals()) => (S.items.every((i) => { const p = sourceOf(i.id).pkg; return p.fixedPrice && !p.priceSuffix; }) ? eur : ab)(t.total) + (t.onRequest ? ' +' : '');
export const priceOf = (pkg) => (pkg.fixedPrice ? eur : ab)(pkg.price) + (pkg.priceSuffix ? ` ${pkg.priceSuffix}` : '');

/* ── state ─────────────────────────────────────────────────────────────────── */
export const S = {
  step: 0, tab: 'aio', items: [], mode: null, place: null, size: null,
  dt: { date: null, time: null, multiDay: false, spanDays: null, endDate: null }, openDay: null,
  contact: { name: '', phone: '', email: '', address: '', notes: '', consent: false }, photos: [],
  weekStart: weekStartMonday(new Date()), weekTouched: false, touched: false, hint: null, calNote: null,
  sending: false, sendError: null, photoWarning: null, modal: null,
};
const MAX_PHOTOS = 4;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d][\d\s\-/]{6,}$/;
const now = () => new Date();
export const duration = () => computeBookingDuration(S.items, S.mode);
export const totals = (size = S.size) => computeTotals(S.items, S.mode, size);
export const has = (id) => S.items.some((i) => i.id === id);

/* ── services ──────────────────────────────────────────────────────────────── */
const inSeason = (p) => !p.until || startOfDay(new Date()) <= lastDayOf(p);
const lastDayOf = (p) => { const [y, m, d] = p.until.split('-').map(Number); return new Date(y, m - 1, d); };

/** Everything a card needs about one service: { id, word, line, parts, img, full, price, phoneOnly, dur, feats } */
let plain = false;
/** Some versions say what you get („Poliert") instead of the package name („Restore"). The name then moves to the small line. */
export const sayPlain = () => { plain = true; };
export function svc(id) {
  const src = sourceOf(id); if (!src) return null;
  const p = src.pkg; let w = WORDS[id] || { word: p.name, line: '' }; if (plain && w.plain) w = { ...w, word: w.plain, line: `Paket ${w.word}`, pack: `Paket ${w.word}` };
  const feats = (p.features || []).map((f) => (typeof f === 'string' ? f : f.text).replace(/ — /g, ': '));
  return {
    id, ...w, parts: w.parts || [], full: src.cat ? p.name : `${p.tier}, ${p.name}`, price: priceOf(p), num: p.price, phoneOnly: !!p.phoneOnly,
    dur: feats.some((f) => f.startsWith('Dauer:')) ? '' : p.durationMin ? `ca. ${durLabel(p.durationMin)}` : p.durationDays ? daysLabel(p.durationDays) : '',
    feats, cat: src.cat?.id || 'aio',
  };
}
/** The services behind a tab, in the client's own order. */
export function servicesOf(tab) {
  if (tab === 'aio') return tierPackages.filter(inSeason).map((p) => svc(p.id));
  const cats = tab === 'extras' ? EXTRA_CATS : [tab];
  return cats.flatMap((c) => { const cat = serviceCategories.find((x) => x.id === c); return cat.packages.map((p, i) => (p.retired ? null : svc(`${c}-${i}`))).filter(Boolean); });
}
const tabOf = (id) => { const s = sourceOf(id); return !s ? 'aio' : !s.cat ? 'aio' : EXTRA_CATS.includes(s.cat.id) ? 'extras' : s.cat.id; };

const pkgItem = (p) => ({
  id: p.id, name: `${p.tier} – ${p.name}`, priceNum: p.price, type: 'aio', durationMin: p.durationMin ?? null, durationDays: p.durationDays ?? null,
  mobilExtraMin: p.mobilExtraMin ?? 0, mobilSurcharge: p.mobilSurcharge ?? 0,
});
const svcItem = (cat, p, i) => ({
  id: `${cat.id}-${i}`, name: p.name, priceNum: p.price, type: 'service', priceSuffix: p.priceSuffix ?? null, durationMin: p.durationMin ?? null,
  durationDays: p.durationDays ?? null, mobilExtraMin: p.mobilExtraMin ?? 0, mobilSurcharge: p.mobilSurcharge ?? 0,
});
function sourceOf(id) {
  const p = tierPackages.find((x) => x.id === id); if (p) return { pkg: p };
  const m = String(id).match(/^(.+)-(\d+)$/); if (!m) return null;
  const cat = serviceCategories.find((c) => c.id === m[1]); const pkg = cat && cat.packages[+m[2]];
  return pkg && !pkg.retired ? { cat, pkg, i: +m[2] } : null;
}
const itemById = (id) => { const s = sourceOf(id); return !s ? null : s.cat ? svcItem(s.cat, s.pkg, s.i) : pkgItem(s.pkg); };

let lastShape = 's0';
/** The first question before step n that is not answered (any more), or -1. */
const gap = (n) => { for (let i = 0; i < n; i++) if (!canLeave(i)) return i; return -1; };
function cartChanged() {
  const d = duration(); const shape = d.multiDay ? `m${d.spanDays}` : `s${d.durationMin}`;
  const late = !!S.dt.date && (afterSeason(S.dt.date) || (!!S.dt.endDate && afterSeason(S.dt.endDate)));
  if (shape !== lastShape || late) { lastShape = shape; S.openDay = null; if (S.dt.date) S.calNote = 'Ihr Termin passt nicht mehr zur neuen Auswahl. Bitte wählen Sie neu.'; S.dt = { date: null, time: null, multiDay: d.multiDay, spanDays: null, endDate: null }; }
}
function toggle(id) {
  S.hint = null;
  if (has(id)) S.items = S.items.filter((i) => i.id !== id);
  else {
    const src = sourceOf(id); if (!src) return;
    if (src.pkg.phoneOnly) { openModal('phone', id); return; }
    // two packages at once make no sense: a new package takes the place of the old one
    if (!src.cat) S.items = S.items.filter((i) => i.type !== 'aio');
    S.items = [...S.items, itemById(id)];
  }
  cartChanged(); if (S.step === 3) paintDate(); else sync();
}

/** The live site's upsell rules, unchanged: what goes with the choice, and a package that holds the same for less. */
export function advice() {
  const ids = new Set(S.items.map((i) => i.id)); const out = new Set();
  for (const it of S.items) for (const r of exclusionRules) if (r.if === it.id) r.exclude.forEach((x) => out.add(x));
  const seen = new Set(); const recs = [];
  for (const it of S.items) for (const r of serviceRecommendations[it.id] || []) {
    if (ids.has(r.recommend) || out.has(r.recommend) || seen.has(r.recommend)) continue;
    const src = sourceOf(r.recommend); if (!src || src.pkg.phoneOnly) continue;
    seen.add(r.recommend); recs.push({ ...r, id: r.recommend });
  }
  recs.sort((a, b) => a.priority - b.priority);
  let best = null;
  if (S.items.length >= 2 && !S.items.some((i) => i.type === 'aio')) for (const rule of packageDetectionRules) {
    if (ids.has(rule.packageId)) continue;
    const hit = rule.requiredServiceIds.filter((id) => ids.has(id));
    if (hit.length < (rule.partialMatchThreshold || rule.requiredServiceIds.length)) continue;
    const cost = hit.reduce((s, id) => s + linePrice(S.items.find((i) => i.id === id), S.size), 0);
    const pkg = allInOnePackages.find((p) => p.id === rule.packageId);
    if (!pkg || pkg.phoneOnly) continue; const price = linePrice(itemById(pkg.id), S.size); if (price >= cost) continue;
    if (!best || cost - price > best.savings) best = { pkg, replaces: hit, savings: cost - price };
  }
  return { recs: recs.slice(0, 3), best };
}

/* ── the calendar, same rules as the live page ─────── */
let AVAIL = makeAvailability({}, { trusted: false });
export const CAL = { loaded: false, fallback: false, stale: false, failed: false, demo: false, sig: '' };
const OPENS = { nueziders: new Date(2026, 10, 2) };
const notYetOpen = (day) => S.mode === 'studio' && !!OPENS[S.place] && startOfDay(day) < OPENS[S.place];
function seasonEnd() {
  let end = null;
  for (const it of S.items) { const p = tierPackages.find((x) => x.id === it.id); if (p?.until && (!end || lastDayOf(p) < end)) end = lastDayOf(p); }
  return end;
}
const afterSeason = (day) => { const e = seasonEnd(); return !!e && startOfDay(day) > e; };
const avail = () => ({ ...AVAIL, busy: (day) => ((notYetOpen(day) || afterSeason(day)) && AVAIL.isKnown(day) ? [[0, 24 * 60]] : AVAIL.busy(day)) });
let calCtrl = null;
async function loadCalendar() {
  if (CAL.demo) return;
  if (TRY) {                                       // example calendar: every opening hour is free
    const t0 = startOfDay(new Date());
    AVAIL = makeAvailability(Object.fromEntries(Array.from({ length: HORIZON_DAYS }, (_, i) => [isoKey(addDays(t0, i)), []])), { trusted: true });
    Object.assign(CAL, { loaded: true, demo: true }); return paintDate();
  }
  
}
function dropTaken() {
  if (!S.dt.date) return; const d = duration();
  if (d.multiDay) { const st = multiDayStartState(S.dt.date, d.spanDays, avail(), now()); if (st !== DAY.FREE && st !== DAY.UNKNOWN) takeAway(); return; }
  if (!S.dt.time || !avail().isKnown(S.dt.date)) return;
  if (!sameDayPlan(S.dt.date, d.durationMin, avail().busy(S.dt.date), now()).free.some((f) => minToTime(f.start) === S.dt.time)) takeAway();
}
function takeAway() { S.dt = { date: null, time: null, multiDay: duration().multiDay, spanDays: null, endDate: null }; S.calNote = 'Ihr Termin ist inzwischen vergeben. Bitte wählen Sie einen anderen.'; }
const dateOf = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
export const shortDate = (d) => { const m = MONTHS[d.getMonth()]; return `${DAYS_SHORT[d.getDay()]}, ${d.getDate()}. ${m.length <= 4 ? m : `${m.slice(0, 3)}.`}`; };

/** One week as data, for any calendar look:
    { label, prev, next, multi, days:[{iso, dow, num, today, kind:'free'|'full'|'closed'|'past', on, inSpan, end}], open:{iso,label}|null,
      slots:[{t, end, on}], span:{start,startTime,end,endTime}|null } */
export function week() {
  const d = duration(); const n = now(); const A = avail();
  if (CAL.loaded && !CAL.failed && !CAL.fallback && !S.dt.date && !S.weekTouched) {
    const first = availableDays(n, d, A, n).items.find((x) => x.kind === 'day'); if (first) S.weekStart = weekStartMonday(first.date);
  }
  const days = weekDays(S.weekStart); const a = days[0]; const b = days[6]; const mon = (x) => MONTHS[x.getMonth()];
  const sp = d.multiDay && S.dt.date ? workingSpan(S.dt.date, d.spanDays) : [];
  const list = days.map((day) => {
    let kind = 'free'; let free = [];
    if (d.multiDay) { const st = multiDayStartState(day, d.spanDays, A, n); if (st !== DAY.FREE) kind = st === DAY.PAST ? 'past' : st === DAY.FULL ? 'full' : 'closed'; }
    else if (!isWorkingDay(day) || notYetOpen(day) || afterSeason(day)) kind = 'closed';
    else if (startOfDay(day) < startOfDay(n)) kind = 'past';
    else if (!A.isKnown(day)) kind = 'closed';
    else { const p = sameDayPlan(day, d.durationMin, A.busy(day), n); free = p.free; kind = p.closed || p.fullyPast ? 'past' : p.free.length ? 'free' : 'full'; }
    return { day, iso: isoKey(day), dow: DAYS_SHORT[day.getDay()], num: day.getDate(), month: mon(day), today: sameDay(day, n), kind, free,
      on: !!S.dt.date && sameDay(day, S.dt.date), inSpan: sp.some((s) => sameDay(s, day)), end: sp.length > 0 && sameDay(sp[sp.length - 1], day) };
  });
  let open = null; let slots = [];
  if (!d.multiDay) {
    open = list.find((x) => x.kind === 'free' && S.openDay === x.iso) || list.find((x) => x.kind === 'free' && x.on) || list.find((x) => x.kind === 'free') || null;
    if (open) slots = open.free.map((f) => ({ t: minToTime(f.start), end: minToTime(f.end), on: open.on && S.dt.time === minToTime(f.start) }));
  }
  const terms = multiDayTerms(S.mode);
  return {
    multi: d.multiDay, days: list, slots, open: open && { iso: open.iso, label: germanFull(open.day) }, terms, length: d.multiDay ? daysLabel(d.spanDays) : `ca. ${durLabel(d.durationMin || 0)}`,
    label: a.getMonth() === b.getMonth() ? `${mon(a)} ${a.getFullYear()}` : a.getFullYear() === b.getFullYear() ? `${mon(a)} / ${mon(b)} ${b.getFullYear()}` : `${mon(a)} ${a.getFullYear()} / ${mon(b)} ${b.getFullYear()}`,
    prev: S.weekStart > weekStartMonday(n), next: S.weekStart < weekStartMonday(addDays(startOfDay(n), HORIZON_DAYS - 1)),
    span: sp.length ? { start: germanFull(sp[0]), startTime: terms.startTime, end: germanFull(sp[sp.length - 1]), endTime: terms.endTime } : null,
  };
}
/** „Fr, 8. Jan. · 08:00", or the days of a longer job */
export function whenText() {
  if (!S.dt.date) return '';
  return S.dt.time ? `${shortDate(S.dt.date)} · ${S.dt.time}` : S.dt.endDate && !sameDay(S.dt.endDate, S.dt.date) ? `${shortDate(S.dt.date)} – ${shortDate(S.dt.endDate)}` : shortDate(S.dt.date);
}
export const placeText = () => (S.mode === 'mobil' ? 'Bei Ihnen' : S.place ? PLACES.find((p) => p.v === S.place).word : '');
export const itemsText = () => (S.items.length === 0 ? '' : S.items.length === 1 ? wordFull(S.items[0].id) : `${S.items.length} Leistungen`);
/** „Basic" alone says nothing outside its tab, so the summary adds the tab: „Handwäsche Basic" */
export function wordFull(id) {
  const s = svc(id); if (!s) return ''; const t = { handwaesche: 'Handwäsche', innenreinigung: 'Innen', politur: 'Politur', keramik: 'Keramik' }[s.cat];
  return !t || s.word === t || s.word === 'Scheinwerfer' ? s.word : `${t} ${s.word}`;
}
/** In the receipt and the summary a package goes by the name the firm uses, also where the card says Poliert. */
export const nameFull = (id) => svc(id)?.pack || wordFull(id);

/** (0664) 254.60 is fine too: brackets and dots go away before the number is checked and sent. */
const tel = () => S.contact.phone.replace(/[().]/g, '').trim();

/* ── may we go on? ─────────────────────────────────────────────────────────── */
export function form() {
  const c = S.contact;
  return { name: c.name.trim().length >= 2, phone: PHONE_RE.test(tel()), email: EMAIL_RE.test(c.email.trim()), address: S.mode !== 'mobil' || c.address.trim().length >= 5, photos: S.photos.length >= 1, consent: c.consent === true };
}
export function canLeave(step = S.step) {
  const d = duration();
  if (step === 0) return S.items.length > 0;
  if (step === 1) return !!S.mode && (S.mode !== 'studio' || !!S.place);
  if (step === 2) return !!S.size;
  if (step === 3) return d.multiDay ? !!S.dt.date && !!S.dt.endDate : !!S.dt.date && !!S.dt.time;
  if (step === 4) return Object.values(form()).every(Boolean);
  return true;
}
export const MISSING = ['Bitte wählen Sie zuerst eine Leistung.', 'Bitte wählen Sie einen Ort.', 'Bitte wählen Sie Ihr Auto.', 'Bitte wählen Sie einen Termin.', 'Bitte füllen Sie die markierten Felder aus.'];
/** What exactly is missing in the form, said in one sentence for the first field that is not right. */
const WHY = { name: 'Bitte geben Sie Ihren Namen ein.', phone: 'Bitte prüfen Sie Ihre Telefonnummer.', email: 'Bitte prüfen Sie Ihre E-Mail.', address: 'Bitte geben Sie Ihre Adresse ein.', photos: 'Bitte laden Sie ein Foto vom Auto hoch.', consent: 'Bitte stimmen Sie unten noch zu.' };
const wrong = () => Object.entries(form()).find(([, ok]) => !ok)?.[0];

/* ── shared pieces of a page. A version may replace each of them. ──────────── */
export const pic = (name, size = 800) => (name === 'halle-nueziders' ? 'assets/img/halle-nueziders-1080.webp' : name === 'hero-van-long-poster' ? 'assets/img/hero-van-long-poster.webp' : `assets/img/${name}-${size}.webp`);
export const icon = {
  phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 4 5a2 2 0 0 1 2-2z"/></svg>',
  left: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>', right: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>', check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
};
/** the round mark on a card: a plus that turns into a tick when the card is chosen */
export const mark = '<span class="mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path class="m-plus" d="M12 6v12M6 12h12"/><path class="m-tick" d="M6 12.5l4 4 8-9"/></svg></span>';
export const title = (t = ASK[S.step]) => `<h1 class="ask" tabindex="-1">${t}</h1>`;
export const tabs = () => `<div class="tabs" role="group" aria-label="Leistungen"><i class="tabs-on" aria-hidden="true"></i>${TABS.map((t) => `<button class="tab" type="button" data-act="tab" data-v="${t.id}">${t.label}<b class="tab-n" data-count="${t.id}"></b></button>`).join('')}</div>`;
/** A card for a service: the whole card can be clicked; for keyboard and screen reader a real button lies over it and „Details" is a second one. */
export const pick = (id) => `data-act="pick" data-id="${esc(id)}"`;
export const hit = (s) => `<button class="hit" type="button" data-act="pick" data-id="${esc(s.id)}" aria-label="${esc([s.word, s.line, s.price, s.phoneOnly ? 'nur telefonisch' : ''].filter(Boolean).join(', '))}"></button>`;
/** The mark of a service: a plus, or a phone when the firm wants to talk first. */
/** The firm's own full name under the big word, without saying the word twice. */
const sub = (s) => { const t = s.full.startsWith(`${s.word}, `) ? s.full.slice(s.word.length + 2) : s.full === s.word ? '' : s.full; return t ? `<p class="line">${esc(t)}</p>` : ''; };
export const markOf = (s) => (s.phoneOnly ? `<span class="mark mark--call" aria-hidden="true">${icon.phone}</span>` : mark);
export const more = (s) => `<button class="more" type="button" data-act="info" data-id="${s.id}" aria-label="Details zu ${esc(s.word)}">Details</button>`;

export const base = {
  service() {
    const list = servicesOf(S.tab); const small = list.length > 5;
    return `${title()}${tabs()}<div class="cards ${small ? 'cards--small' : ''}" data-n="${list.length}">${list.map((s) => (small ? this.small(s) : this.card(s))).join('')}</div>`;
  },
  card: (s) => `<article class="card" ${pick(s.id)}>${hit(s)}
      ${markOf(s)}<h2 class="word">${esc(s.word)}</h2><p class="line">${esc(s.line)}</p>
      <div class="foot"><span class="price">${esc(s.price)}</span>${more(s)}</div></article>`,
  small: (s) => `<article class="card card--small" ${pick(s.id)}>${hit(s)}${markOf(s)}<h2 class="word">${esc(s.word)}</h2><p class="line">${esc(s.line)}</p><div class="foot"><span class="price">${esc(s.price)}</span>${more(s)}</div></article>`,
  place() {
    return `${title()}<div class="cards cards--place" data-n="3">${PLACES.map((p) => this.placeCard(p)).join('')}</div>`;
  },
  placeCard: (p) => `<button class="card card--one card--place" type="button" data-act="place" data-v="${p.v}">${mark}<span class="word">${p.word}</span><span class="line">${p.line}</span><span class="foot"><span class="price">${p.v === 'mobil' ? `+ ${eur(MOBILE_SURCHARGE)}` : ''}</span></span></button>`,
  vehicle() {
    return `${title()}<div class="cards cards--car" data-n="5">${VEHICLE_SIZES.map((c) => this.carCard(c, CARS[c.id])).join('')}</div>`;
  },
  carCard: (c, w) => `<button class="card card--one card--car" type="button" data-act="size" data-v="${c.id}">${mark}<span class="car">${carArt(c.id)}</span><span class="word">${w.word}</span><span class="line">${w.line}</span><span class="foot"><span class="price" data-carprice="${c.id}">${carPrice(c)}</span></span></button>`,
  date: () => `${title()}<div class="cal" id="cal">${calendar()}</div>`,
  contact: () => `${title()}<div class="talk"><div class="sheet sheet--form">${contactForm()}</div>${receipt()}</div>`,
  done: () => `<div class="done"><h1 class="ask" tabindex="-1">Danke.</h1><p class="line">${esc(REPLY)}</p>${S.photoWarning ? `<p class="note is-warn">${esc(S.photoWarning)}</p>` : ''}
      ${receipt()}<div class="done-acts"><a class="btn btn--main" href="${ics()}" download="elite-termin.ics">In den Kalender</a><a class="btn" href="${HOME}">${TRY ? 'Alle sechs ansehen' : 'Zur Startseite'}</a></div></div>`,
};
export const carPrice = (c) => { const t = totals(c); return !t.anySized ? '' : c.factor == null ? 'Aufpreis auf\u00a0Anfrage' : ab(t.total); };
let carArt = () => '';
export const setCarArt = (fn) => { carArt = fn; };

/** The default calendar: seven days, then the times of the open day. */
export function calendar() {
  if (!CAL.loaded || CAL.failed || CAL.fallback) {
    return !CAL.loaded && !CAL.failed ? '<p class="note">Freie Termine werden geladen …</p>'
      : `<p class="note is-warn">Die freien Termine laden gerade nicht. Rufen Sie uns an: <a href="tel:${FACTS.tel}">+43 664 2546078</a></p><button class="btn" type="button" data-act="reloadcal">Erneut laden</button>`;
  }
  const w = week();
  const small = { free: 'frei', full: 'voll', closed: '', past: '' };
  const days = w.days.map((x) => { const on = w.multi ? x.on : w.open?.iso === x.iso;
    return `<button class="day is-${x.kind}${on ? ' is-on' : ''}${x.inSpan ? ' in-span' : ''}${x.today ? ' is-today' : ''}" type="button" ${x.kind === 'free' ? `data-act="${w.multi ? 'day' : 'openday'}" data-d="${x.iso}" aria-pressed="${on}"` : 'disabled'} aria-label="${esc(germanFull(x.day))}, ${small[x.kind] || 'geschlossen'}">
      <span class="day-d">${x.dow}</span><span class="day-n">${x.num}</span><span class="day-s">${w.multi && x.on ? w.terms.start : w.multi && x.end ? w.terms.end : small[x.kind]}</span></button>`; }).join('');
  const none = !w.days.some((x) => x.kind === 'free');
  const below = none ? '<div class="cal-none"><p class="note">Diese Woche ist nichts frei.</p><button class="btn" type="button" data-act="week" data-v="free">Nächster freier Termin</button></div>'
    : w.multi ? `<p class="cal-span">${w.span ? `<b>${w.terms.start}</b> ${esc(w.span.start)}, ${w.span.startTime} Uhr<br><b>${w.terms.end}</b> ${esc(w.span.end)}, ${w.span.endTime} Uhr` : `Wählen Sie den ${w.terms.chooseDay}. Dauer: ${w.length}.`}</p>`
      : `<div class="times" role="group" aria-label="${esc(w.open.label)}">${w.slots.map((s) => `<button class="time${s.on ? ' is-on' : ''}" type="button" aria-pressed="${s.on}" data-act="slot" data-d="${w.open.iso}" data-t="${s.t}"><b>${s.t}</b><span>bis ca. ${s.end}</span></button>`).join('')}</div>`;
  return `${S.calNote ? `<p class="note is-warn" role="alert">${esc(S.calNote)}</p>` : ''}${CAL.stale ? '<p class="note is-warn">Die freien Termine konnten gerade nicht aktualisiert werden.</p>' : ''}
    <div class="cal-bar"><button class="round" type="button" data-act="week" data-v="prev" ${w.prev ? '' : 'disabled'} aria-label="Woche zurück">${icon.left}</button><span class="cal-m">${esc(w.label)}</span><button class="round" type="button" data-act="week" data-v="next" ${w.next ? '' : 'disabled'} aria-label="Woche vor">${icon.right}</button></div>
    <div class="days">${days}</div>${below}`;
}
/** the part of the page that is open now (for a moment the old step is still there, on its way out) */
const cur = (sel) => $(`.step:not(.is-out) ${sel}`);
export function paintDate() {
  const el = cur('#cal'); if (!el) return; const f = el.contains(document.activeElement) ? document.activeElement : null; const sel = f?.dataset.act ? keyOf(f) : null;
  el.innerHTML = V.calendar ? V.calendar() : calendar(); sync();
  if (f && !S.modal) { const n = sel && $(sel, el); (n && !n.disabled ? n : $('.cal-bar button:not(:disabled)', el))?.focus({ preventScroll: true }); }
}

/** „Danke." and then this line. */
export const REPLY = TRY ? 'Nur zum Ausprobieren. Es wurde nichts gesendet.' : FACTS.reply;
/** The firm's own price note, always near the button that sends. */
const NOTE = () => `Richtpreis inkl. 20 % USt.${totals().onRequest ? ' Aufpreis für Transporter auf Anfrage.' : ''} Der endgültige Preis wird vor Ort festgelegt. Zeiten sind Richtwerte.`;
export function contactForm() {
  const c = S.contact; const f = (k, label, type, auto, wide) => `<label class="f${wide ? ' f--wide' : ''}" data-f="${k}"><input type="${type}" data-field="${k}" aria-required="true" value="${esc(c[k])}" placeholder=" " autocomplete="${auto}"><span>${label}</span></label>`;
  return `<input class="hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    ${f('name', 'Name', 'text', 'name')}${f('phone', 'Telefon', 'tel', 'tel')}${f('email', 'E-Mail', 'email', 'email', S.mode !== 'mobil')}${S.mode === 'mobil' ? f('address', 'Adresse', 'text', 'street-address') : ''}
    <label class="f f--wide" data-f="notes"><input type="text" data-field="notes" value="${esc(c.notes)}" placeholder=" " autocomplete="off"><span>Wunsch oder Automodell (freiwillig)</span></label>
    <div class="photos f--wide" data-f="photos" id="photos">${photos()}</div>
    <label class="ok f--wide" data-f="consent"><input type="checkbox" data-field="consent" ${c.consent ? 'checked' : ''}><i>${icon.check}</i><span>Ich akzeptiere die <a href="https://www.eliteaufbereitung.at/datenschutz" target="_blank" rel="noreferrer">Datenschutzerklärung</a>, <a href="https://www.eliteaufbereitung.at/agb" target="_blank" rel="noreferrer">AGB</a> und <a href="https://www.eliteaufbereitung.at/widerruf" target="_blank" rel="noreferrer">Widerrufsbelehrung</a>.</span></label>
    <p class="tiny f--wide f-note">${NOTE()}</p><p class="note is-warn f--wide" data-out="senderror" role="alert" hidden></p>`;
}
export function photos() {
  return `${S.photos.map((p, i) => `<span class="ph"><img src="${p.url}" alt="Foto ${i + 1}"><button type="button" data-act="rmphoto" data-i="${i}" aria-label="Foto entfernen">${icon.close}</button></span>`).join('')}
    ${S.photos.length < MAX_PHOTOS ? `<label class="ph-add" id="drop">${icon.plus}<span>${S.photos.length ? 'Noch ein Foto' : 'Mindestens 1 Foto vom Auto'}</span><input type="file" accept="image/*" multiple id="file"></label>` : ''}`;
}
/** What was chosen, short. Used next to the form, on „Danke" and wherever a version wants it. */
export const receipt = () => `<div class="sheet sheet--receipt">${shown = receiptIn()}</div>`;
let shown = '';
const row = (k, v) => (v ? `<div class="r"><span>${k}</span><b>${v}</b></div>` : '');
/** where and when, complete: street, day and hour to bring the car, day and hour to fetch it */
export function whenRows() {
  const p = S.mode === 'studio' && PLACES.find((x) => x.v === S.place); const w = S.dt.multiDay && S.dt.date ? multiDayTerms(S.mode) : null;
  return `${row('Ort', p ? `${p.word}, ${p.line}` : esc(S.contact.address.trim() || placeText()))}${w ? row(w.start, `${shortDate(S.dt.date)} ${w.startTime}`) + row(w.end, `${shortDate(S.dt.endDate)} ${w.endTime}`) : row('Termin', S.dt.date ? `${shortDate(S.dt.date)} um ${S.dt.time}` : '')}`;
}
function receiptIn() {
  return `${S.items.map((i) => row(esc(nameFull(i.id)), itemPrice(i))).join('')}${S.mode === 'mobil' ? row('Anfahrt', `+ ${eur(MOBILE_SURCHARGE)}`) : ''}${row('Auto', S.size ? CARS[S.size.id].word : '')}${whenRows()}
    <div class="r r--sum"><span>Gesamt</span><b>${totalText()}</b></div><p class="tiny">${NOTE()}</p>`;
}

/* ── windows (details, phone, summary) ─────────────────────────────────────── */
function modalHtml() {
  const { kind, id } = S.modal; const x = `<button class="round modal-x" type="button" data-act="close" aria-label="Schließen">${icon.close}</button>`;
  if (kind === 'sum') {
    const { recs, best } = advice();
    return `${x}<h2 class="modal-h" id="modal-h">Ihre Auswahl</h2><div class="list">${S.items.map((i) => `<div class="r"><span>${esc(nameFull(i.id))}</span><b>${itemPrice(i)}</b><button class="round round--s" type="button" data-act="drop" data-id="${i.id}" aria-label="${esc(i.name)} entfernen">${icon.close}</button></div>`).join('') || '<p class="line">Noch nichts gewählt.</p>'}
      ${S.mode === 'mobil' ? `<div class="r"><span>Anfahrt</span><b>+ ${eur(MOBILE_SURCHARGE)}</b></div>` : ''}${placeText() ? `<div class="r"><span>Ort</span><b>${placeText()}</b></div>` : ''}${S.size ? `<div class="r"><span>Auto</span><b>${CARS[S.size.id].word}</b></div>` : ''}${whenText() ? `<div class="r"><span>Termin</span><b>${esc(whenText())}</b></div>` : ''}
      ${S.items.length ? `<div class="r r--sum"><span>Gesamt</span><b>${totalText()}</b></div>` : ''}</div>
      ${best ? `<button class="hintrow" type="button" data-act="swap"><span>Paket ${esc(WORDS[best.pkg.id].word)} enthält das und kostet ${eur(best.savings)} weniger.</span><b>Tauschen</b></button>` : ''}
      ${recs.length ? `<h3 class="modal-s">Passt dazu</h3><div class="list">${recs.map((r) => `<button class="r r--add" type="button" data-act="add" data-id="${r.id}"><span>${esc(wordFull(r.id))}</span><b>${itemPrice(itemById(r.id))}</b><i>${icon.plus}</i></button>`).join('')}</div>` : ''}
      <p class="tiny">${NOTE()}</p>`;
  }
  const s = svc(id); const call = `<a class="btn btn--main" href="tel:${FACTS.tel}">+43 664 2546078</a>`;
  if (kind === 'phone') return `${x}<h2 class="modal-h" id="modal-h">${esc(s.word)}</h2>${sub(s)}<p class="modal-say" id="modal-p">Das besprechen wir kurz am Telefon. Dann wissen wir, was Ihr Auto braucht.</p><div class="modal-acts">${call}</div>`;
  return `${x}<h2 class="modal-h" id="modal-h">${esc(s.word)}</h2>${sub(s)}<ul class="feats">${s.feats.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
    <div class="modal-acts"><span class="price">${esc(s.price)}<small>${esc(s.dur)}</small></span>${s.phoneOnly ? call : `<button class="btn btn--main" type="button" data-act="pickclose" data-id="${s.id}">${has(id) ? 'Entfernen' : 'Wählen'}</button>`}</div>`;
}
let backTo = null;
function openModal(kind, id = null) {
  if (!S.modal) backTo = document.activeElement;
  S.modal = { kind, id }; const m = $('#modal'); m.innerHTML = `<div class="veil" data-act="close"></div><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-h"${kind === 'phone' ? ' aria-describedby="modal-p"' : ''}>${modalHtml()}</div>`;
  m.classList.add('is-open'); $('#page').inert = true; $('.modal-x', m)?.focus({ preventScroll: true });
}
function closeModal() {
  if (!S.modal) return; S.modal = null; const m = $('#modal'); m.classList.remove('is-open'); $('#page').inert = false;
  setTimeout(() => { if (!S.modal) m.innerHTML = ''; }, 320); if (backTo?.isConnected) backTo.focus({ preventScroll: true });
}

/* ── sync: after every click only classes and texts change ─────────────────── */
export function sync() {
  const root = $('#page'); const t = totals();
  const set = (el, on) => { el.classList.toggle('is-on', on); if (el.hasAttribute('role') || el.tagName === 'BUTTON') el.setAttribute('aria-pressed', String(on)); };
  $$('[data-act="pick"]', root).forEach((el) => set(el, has(el.dataset.id)));
  $$('.cards', root).forEach((el) => el.classList.toggle('has-on', !!$('.is-on', el)));
  $$('[data-act="tab"]', root).forEach((el) => set(el, el.dataset.v === S.tab));
  $$('[data-act="place"]', root).forEach((el) => set(el, (el.dataset.v === 'mobil' ? S.mode === 'mobil' : S.mode === 'studio' && S.place === el.dataset.v)));
  $$('[data-act="size"]', root).forEach((el) => set(el, S.size?.id === el.dataset.v));
  $$('.has-on').forEach((el) => el.classList.toggle('has-on', !!$('.is-on', el)));
  $$('.cards', root).forEach((el) => el.classList.toggle('has-on', !!$('.card.is-on', el)));
  $$('[data-count]', root).forEach((el) => { const n = S.items.filter((i) => tabOf(i.id) === el.dataset.count).length; el.textContent = n || ''; });
  $$('[data-carprice]', root).forEach((el) => { el.textContent = carPrice(VEHICLE_SIZES.find((c) => c.id === el.dataset.carprice)); });
  const out = {
    total: S.items.length ? totalText(t) : '', what: itemsText(), place: placeText(), car: S.size ? CARS[S.size.id].word : '', when: whenText(),
    next: S.step === 4 ? (S.sending ? 'Wird gesendet …' : 'Termin anfragen') : 'Weiter',
  };
  $$('[data-out]', document).forEach((el) => { const v = out[el.dataset.out]; if (v !== undefined && el.textContent !== v) { el.textContent = v; } });
  const err = $('[data-out="senderror"]', root); if (err) { err.hidden = !S.sendError; err.textContent = S.sendError || ''; }
  $$('[data-act="next"]', root).forEach((el) => { el.classList.toggle('is-ready', canLeave()); el.setAttribute('aria-disabled', String(!canLeave() || S.sending)); });
  $$('.bar [data-act="back"]', root).forEach((el) => { el.hidden = S.step === 0 || S.step === 5; });
  $$('[data-act="goto"]', root).forEach((el) => { const i = +el.dataset.v; let ok = i <= S.step; if (!ok) { ok = true; for (let s = 0; s < i; s++) if (!canLeave(s)) ok = false; } el.disabled = !ok || S.step === 5; el.classList.toggle('is-now', i === S.step); el.classList.toggle('is-done', i !== S.step && canLeave(i)); if (i === S.step) el.setAttribute('aria-current', 'step'); else el.removeAttribute('aria-current'); });
  if (S.step === 4) { const v = form(); $$('[data-f]', root).forEach((el) => { const bad = S.touched && v[el.dataset.f] === false; el.classList.toggle('is-bad', bad); const inp = $('input', el); if (inp) inp.setAttribute('aria-invalid', String(bad)); });
    const r = $('.step:not(.is-out) .sheet--receipt', root); const now = receiptIn(); if (r && now !== shown) { shown = now; r.innerHTML = now; } }
  const h = $('#hint'); if (h) { h.textContent = S.hint || ''; h.classList.toggle('is-on', !!S.hint); }
  document.body.classList.toggle('has-items', S.items.length > 0);
  moveTab(root); V.sync?.(root);
}
function moveTab(root) {
  $$('.tabs', root).forEach((row) => { const on = $('.tab.is-on', row); const i = $('.tabs-on', row); if (!on || !i) return; i.style.width = `${on.offsetWidth}px`; i.style.transform = `translateX(${on.offsetLeft}px)`; if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2, behavior: reduced ? 'auto' : 'smooth' }); });
}

/* ── steps ─────────────────────────────────────────────────────────────────── */
let V = base;
const NAMES = ['service', 'place', 'vehicle', 'date', 'contact', 'done'];
/** Paint the open step. dir: 'fwd' | 'back' | 'tab' | 'none'. The old step leaves while the new one arrives. */
export function paint(dir = 'none') {
  const stage = $('#stage'); const old = $('.step:not(.is-out)', stage); const el = document.createElement('section');
  el.className = `step is-new step--${NAMES[S.step]}`; setTimeout(() => { el.classList.remove('is-new'); el.classList.add('is-old'); }, 1100); el.dataset.dir = dir; el.innerHTML = V[NAMES[S.step]]();
  if (old) { if (dir === 'none' || reduced) old.remove(); else { old.classList.add('is-out'); old.dataset.dir = dir; old.inert = true; setTimeout(() => old.remove(), 700); } }
  stage.append(el); document.body.dataset.step = S.step; document.body.dataset.tab = S.tab; V.sky?.(S.step, dir);
  if (S.step === 4) wirePhotos(); V.after?.(el, S.step, dir); sync();
  if (dir === 'fwd' || dir === 'back') $('h1', el)?.focus({ preventScroll: true });
}
const trail = []; let at = 0;
export function go(step, fromHistory = false) {
  if (V.noAuto && step > 0 && step < 4) step = 0;                       // a version on one screen has no separate steps 1 to 3
  if (step === S.step) return; const dir = step > S.step ? 'fwd' : 'back';
  S.step = step; S.touched = false; S.hint = null; closeModal();
  if (!fromHistory) { trail.length = at + 1; trail.push(step); at = trail.length - 1; history.pushState({ bk: step, i: at }, ''); }
  if (step === 3 && CAL.loaded && !CAL.demo) loadCalendar();
  paint(dir);
}
function back() { if (S.step === 0) return; const to = V.noAuto ? 0 : S.step - 1; if (at > 0 && trail[at - 1] === to) history.back(); else go(to); }
/** After a change in the summary window an earlier answer can be missing (another duration needs another date): go there and say why. */
function settle() { const m = S.step > 0 && S.step < 5 ? gap(S.step) : -1; if (m < 0) return false; go(m); if (m !== 3 || !S.calNote) say(MISSING[m]); return true; }
function say(text, stay = false) { S.hint = text; sync(); clearTimeout(say.t); if (!stay) say.t = setTimeout(() => { S.hint = null; sync(); }, 3200); }
addEventListener('popstate', (e) => {
  const st = e.state; if (!st || typeof st.bk !== 'number') return; at = st.i ?? 0;
  if (S.step === 5) { history.go(-(at + 1)); return; }
  closeModal(); let to = st.bk; for (let s = 0; s < to; s++) if (!canLeave(s)) { to = s; break; }
  if (to !== S.step) go(to, true);
});
/** One tap is enough on „Wo?" and „Welches Auto?": the card shows its tick for a moment, then the next step comes by itself. */
let autoT = 0; const auto = () => { if (V.noAuto) return; clearTimeout(autoT); const from = S.step; autoT = setTimeout(() => { if (S.step === from && canLeave()) go(from + 1); }, reduced ? 150 : 620); };

/* ── sending ───────────────────────────────────────────────────────────────── */

async function submit() {
  S.sending = true; S.sendError = null; sync();
  if (TRY) { S.sending = false; return go(5); }                          // only for choosing: nothing is sent
  
}
function ics() {
  const p2 = (x) => String(x).padStart(2, '0'); const st = (d) => `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}T${p2(d.getHours())}${p2(d.getMinutes())}00`;
  const d = duration(); const a = new Date(S.dt.date || new Date()); if (S.dt.time) { const [h, m] = S.dt.time.split(':').map(Number); a.setHours(h, m, 0, 0); } else a.setHours(9, 0, 0, 0);
  const b = S.dt.multiDay ? new Date(S.dt.endDate || a) : new Date(a.getTime() + (d.durationMin || 60) * 6e4); if (S.dt.multiDay) b.setHours(16, 0, 0, 0);
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Elite Auto Aufbereitung//Termin//DE', 'BEGIN:VEVENT', `DTSTART:${st(a)}`, `DTEND:${st(b)}`, `SUMMARY:Elité, ${S.items.map((i) => i.name).join(' + ')}`, `LOCATION:${S.mode === 'mobil' ? S.contact.address : FACTS.studio[S.place] || ''}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'))}`;
}
const refocus = (box) => ($('#file', box) || $('[data-act="rmphoto"]', box))?.focus({ preventScroll: true });
function wirePhotos() {
  const box = cur('#photos'); if (!box) return; const drop = $('#drop', box); const input = $('#file', box); if (!drop || !input) return;
  const add = (files) => { const ok = [...files].filter((f) => f.type.startsWith('image/')).slice(0, MAX_PHOTOS - S.photos.length); if (!ok.length) { if (files.length) say('Diese Datei ist kein Bild.'); return; } S.photos.push(...ok.map((f) => ({ url: URL.createObjectURL(f), file: f }))); box.innerHTML = photos(); wirePhotos(); say(S.photos.length === 1 ? 'Foto hinzugefügt.' : `${S.photos.length} Fotos hinzugefügt.`); refocus(box); };
  input.addEventListener('change', () => add(input.files)); drop.addEventListener('dragover', (e) => e.preventDefault()); drop.addEventListener('drop', (e) => { e.preventDefault(); add(e.dataTransfer.files); });
}

/* ── clicks ────────────────────────────────────────────────────────────────── */
export function act(name, d = {}) {
  const v = d.v;
  if (V.act?.(name, d) === true) return;
  if (name === 'pick' || name === 'drop' || name === 'add') { toggle(d.id); if (S.modal?.kind === 'sum') openModal('sum'); return; }
  if (name === 'pickclose') { closeModal(); toggle(d.id); return; }
  if (name === 'info') return openModal('info', d.id);
  if (name === 'sum') { if (S.items.length) openModal('sum'); return; }
  if (name === 'close') { closeModal(); settle(); return; }
  if (name === 'swap') { const { best } = advice(); if (best) { S.items = [...S.items.filter((i) => !best.replaces.includes(i.id)), itemById(best.pkg.id)]; cartChanged(); if (S.step === 3) paintDate(); else sync(); openModal('sum'); } return; }
  if (name === 'tab') { if (S.tab !== v) { const a = TABS.findIndex((t) => t.id === S.tab); const b = TABS.findIndex((t) => t.id === v); S.tab = v; document.body.dataset.tab = v; if (V.tab?.(b > a ? 'fwd' : 'back') !== true) swapCards(b > a ? 'fwd' : 'back'); sync(); } return; }
  if (name === 'place') { S.hint = null; if (v === 'mobil') { S.mode = 'mobil'; S.place = null; } else { S.mode = 'studio'; S.place = v; } cartChanged(); dropTaken(); sync(); return auto(); }
  if (name === 'size') { S.hint = null; S.size = VEHICLE_SIZES.find((c) => c.id === v); sync(); return auto(); }
  if (name === 'week') { const n = now(); S.weekTouched = true; if (v === 'prev') S.weekStart = addDays(S.weekStart, -7); else if (v === 'next') S.weekStart = addDays(S.weekStart, 7); else { const f = availableDays(n, duration(), avail(), n).items.find((x) => x.kind === 'day'); if (f) S.weekStart = weekStartMonday(f.date); } return paintDate(); }
  if (name === 'openday') { S.openDay = d.d; if (S.dt.date && isoKey(S.dt.date) !== d.d) S.dt = { ...S.dt, date: null, time: null }; return paintDate(); }
  if (name === 'slot') { S.calNote = null; S.hint = null; S.openDay = d.d; S.dt = { date: dateOf(d.d), time: d.t, multiDay: false, spanDays: null, endDate: null }; return paintDate(); }
  if (name === 'day') { S.calNote = null; S.hint = null; const du = duration(); const a = dateOf(d.d); const sp = workingSpan(a, du.spanDays); S.dt = { date: a, time: null, multiDay: true, spanDays: du.spanDays, endDate: sp[sp.length - 1] || a }; return paintDate(); }
  if (name === 'rmphoto') { URL.revokeObjectURL(S.photos[+d.i].url); S.photos.splice(+d.i, 1); const box = cur('#photos'); box.innerHTML = photos(); wirePhotos(); sync(); return refocus(box); }
  if (name === 'goto') return go(+v);
  if (name === 'back') return back();
  if (name === 'reloadcal') { CAL.failed = false; paintDate(); return loadCalendar(); }
  if (name === 'next') {
    if (S.sending || settle()) return;
    if (canLeave()) return S.step === 4 ? submit() : go(S.step + 1);
    S.touched = true; if (S.step !== 4) return say(MISSING[S.step]);
    const w = wrong(); say(WHY[w] || MISSING[4], true); cur(`[data-f="${w}"] input`)?.focus({ preventScroll: true }); cur(`[data-f="${w}"]`)?.scrollIntoView({ block: 'nearest' });
  }
}
/** A new tab in step one: only the cards change, title and tabs stay where they are. */
function swapCards(dir) {
  const old = $('.step:not(.is-out) .cards'); if (!old) return paint('tab'); const tmp = document.createElement('div'); tmp.innerHTML = V.service(); const neu = $('.cards', tmp);
  if (!neu) return paint('tab'); neu.dataset.dir = dir; old.replaceWith(neu); V.after?.($('.step:not(.is-out)'), 0, 'tab');
}
function wire() {
  document.addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (!el || el.disabled) return; const sel = keyOf(el); act(el.dataset.act, el.dataset); if (!el.isConnected && sel && !S.modal) document.querySelector(sel)?.focus({ preventScroll: true }); });
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[role="button"][data-act]')) { e.preventDefault(); e.target.click(); }
    if (e.key === 'Escape' && S.modal) act('close');
    if (e.key === 'Tab' && S.modal) { const f = $$('.modal button, .modal a', document); if (f.length) { const a = f[0]; const b = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); b.focus(); } else if (!e.shiftKey && document.activeElement === b) { e.preventDefault(); a.focus(); } } }
  });
  document.addEventListener('input', (e) => { const k = e.target.dataset?.field; if (!k) return; S.contact[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; if (S.touched && S.hint) { const w = wrong(); S.hint = w ? WHY[w] : null; } sync(); });
  addEventListener('resize', () => moveTab(document));
}
const keyOf = (el) => `[data-act="${el.dataset.act}"]${['id', 'v', 'd', 't', 'i'].filter((k) => el.dataset[k] != null).map((k) => `[data-${k}="${CSS.escape(el.dataset[k])}"]`).join('')}`;

/** Start. `version` replaces any piece of `base`. Links work as on the live site: ?leistung=<id>, ?service=mobil. */
export function start(version = {}) {
  V = Object.assign(Object.create(base), version);
  const q = new URLSearchParams(location.search); if (q.get('service') === 'mobil') S.mode = 'mobil';
  let phone = null; for (const id of (q.get('leistung') || '').split(',').map((s) => s.trim()).filter(Boolean)) { const s = sourceOf(id); if (!s || !inSeason(s.pkg)) continue; S.tab = tabOf(id); if (s.pkg.phoneOnly) phone = id; else if (!has(id)) S.items.push(itemById(id)); }
  if (S.items.length) { const d = duration(); lastShape = d.multiDay ? `m${d.spanDays}` : `s${d.durationMin}`; }
  // for looking at one step directly: ?schritt=0…5 fills in an example
  const see = TRY && q.has('schritt') ? Math.min(5, +q.get('schritt') || 0) : 0;
  if (see > 0) { if (!S.items.length) S.items = [itemById('tier-silber')]; if (see > 1) { S.mode ??= 'studio'; if (S.mode === 'studio') S.place = 'feldkirch'; } if (see > 2) S.size = VEHICLE_SIZES[1]; cartChanged(); S.step = see; }
  wire(); history.replaceState({ bk: S.step, i: 0 }, ''); trail[0] = S.step;
  V.shell?.(); paint('none'); if (phone) openModal('phone', phone); loadCalendar().then(() => { if (see > 3) { const w = week(); const f = w.days.find((x) => x.kind === 'free'); if (f) { if (w.multi) act('day', { d: f.iso }); else act('slot', { d: f.iso, t: w.slots[0].t }); } paint('none'); } });
  setInterval(() => { if (cur('#cal') && document.visibilityState === 'visible') loadCalendar(); }, 30000);
  document.fonts?.ready.then(() => moveTab(document));
}
export { FACTS, VEHICLE_SIZES, MOBILE_SURCHARGE, linePrice };
