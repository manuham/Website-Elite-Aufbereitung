/* MADE BY _build/booking-page.mjs from _booking/ — do not edit here. */

// _booking/core.js
import { serviceCategories, tierPackages, allInOnePackages } from "./assets/data/services.js";
import {
  MOBILE_SURCHARGE,
  VEHICLE_SIZES,
  computeTotals,
  linePrice,
  formatEuro,
  formatFrom,
  sizeFactorForRecord
} from "./assets/data/pricing.js";
import {
  DAYS_SHORT,
  MONTHS,
  HORIZON_DAYS,
  DAY,
  startOfDay,
  addDays,
  sameDay,
  isoKey,
  minToTime,
  isWorkingDay,
  weekStartMonday,
  weekDays,
  durLabel,
  daysLabel,
  germanFull,
  computeBookingDuration,
  sameDayPlan,
  makeAvailability,
  multiDayStartState,
  workingSpan,
  availableDays,
  multiDayTerms
} from "./assets/data/scheduling.js";
import { serviceRecommendations, exclusionRules, packageDetectionRules } from "./assets/data/recommendations.js";
import { FACTS } from "./assets/data/facts.js";
var $ = (sel, root = document) => root.querySelector(sel);
var $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
var esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
var LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
var PREVIEW = LOCAL || /\.vercel\.app$/.test(location.hostname);
var HOME = "/";
var WORDS = {
  "tier-bronze": { word: "Essential", plain: "Sauber", line: "Innen und außen gereinigt", parts: ["Handwäsche", "Innenreinigung"], img: "sauber" },
  "tier-silber": { word: "Restore", plain: "Poliert", line: "Dazu feine Kratzer weg", parts: ["Handwäsche", "Innenreinigung", "Politur"], img: "poliert" },
  "tier-gold": { word: "Perfect", plain: "Hochglanz", line: "Dazu Kratzer weg", parts: ["Handwäsche", "Innenreinigung", "Politur in 2 Stufen", "Fenster beschichtet"], img: "hochglanz" },
  "tier-elite": { word: "Endstufe", plain: "Keramik", line: "Alles, mit Keramik", parts: ["Handwäsche", "Innenreinigung", "Politur in 3 Gängen", "Keramik"], img: "keramik" },
  "handwaesche-0": { word: "Basic", line: "Waschen, Felgen, trocknen", img: "wasch-basic" },
  "handwaesche-1": { word: "Premium", line: "Dazu Teer und Flugrost weg", img: "wasch-premium" },
  "innenreinigung-0": { word: "Basic", line: "Saugen, abstauben, Fenster", img: "innen-basic" },
  "innenreinigung-1": { word: "Premium", line: "Dazu Sitze, Leder, Teppiche", img: "innen-premium" },
  "innenreinigung-2": { word: "Leder", line: "Sitze beschichten", img: "innen-leder" },
  "politur-0": { word: "Leicht", line: "Sehr feine Kratzer", img: "politur-leicht" },
  "politur-1": { word: "Schwer", line: "Mittlere bis tiefe Kratzer", img: "politur-schwer" },
  "politur-2": { word: "Spot", line: "Kleine Stelle, nur als Zusatz", img: "politur-spot" },
  "politur-3": { word: "Scheinwerfer", line: "Wieder klar, mit UV-Schutz", img: "politur-licht" },
  "keramik-0": { word: "Neuwagen", line: "Bis 4.000 km", img: "keramik-neu" },
  "keramik-1": { word: "Keramik", line: "Hält 2 bis 3 Jahre", img: "keramik-3j" },
  "keramik-2": { word: "Matt", line: "Für matte Lacke", img: "keramik-matt" },
  "verkauf-0": { word: "Verkaufsfertig", line: "Oder Leasingrückgabe" },
  "lenkrad-0": { word: "Lenkrad", line: "Neu gefärbt" },
  "zusatz-0": { word: "Seitenscheiben", line: "Beschichten" },
  "zusatz-1": { word: "Frontscheibe", line: "Beschichten" },
  "zusatz-2": { word: "Alle Fenster", line: "Beschichten" },
  "zusatz-3": { word: "Felgen", line: "Keramik, 1 Schicht" },
  "zusatz-4": { word: "Felgen Plus", line: "Keramik, 2 Schichten" },
  "zusatz-5": { word: "Stoffsitz", line: "Imprägnieren" },
  "zusatz-6": { word: "Armaturen", line: "Und Türverkleidung" },
  "zusatz-7": { word: "Dachhimmel", line: "Intensiv reinigen" },
  "zusatz-8": { word: "Leder", line: "Keramik" },
  "zusatz-9": { word: "Hundehaare", line: "Entfernen" },
  "zusatz-10": { word: "Motorraum", line: "Waschen, konservieren" },
  "zusatz-11": { word: "Cabrio", line: "Verdeck imprägnieren" },
  "zusatz-12": { word: "Auspuff", line: "Blende polieren" },
  "zusatz-13": { word: "Kunststoff", line: "Außen beschichten" },
  "zusatz-16": { word: "Ozon", line: "Gegen Gerüche" }
};
var TABS = [
  { id: "aio", label: "Pakete" },
  { id: "handwaesche", label: "Handwäsche" },
  { id: "innenreinigung", label: "Innen" },
  { id: "politur", label: "Politur" },
  { id: "keramik", label: "Keramik" },
  { id: "extras", label: "Extras" }
];
var EXTRA_CATS = ["verkauf", "lenkrad", "zusatz"];
var STEPS = ["Service", "Standort", "Fahrzeug", "Termin", "Kontakt"];
var ASK = ["Was braucht Ihr Auto?", "Wo?", "Welches Auto?", "Wann?", "Fast fertig.", "Danke."];
var PLACES = [
  { v: "feldkirch", word: "Feldkirch", line: "Ketschelen­straße 1", img: "ort-feldkirch" },
  { v: "nueziders", word: "Nüziders", line: "Bundes­straße 2a", img: "ort-nueziders" },
  { v: "mobil", word: "Bei Ihnen", line: "Wir kommen vorbei", img: "ort-mobil" }
];
var CARS = {
  kleinwagen: { word: "Kleinwagen", line: "VW Polo, Opel Corsa" },
  kompakt: { word: "Kompakt", line: "VW Golf, Audi A3" },
  mittelklasse: { word: "Limousine", line: "VW Passat, BMW 5er" },
  suv: { word: "SUV / Van", line: "VW Tiguan, BMW X5" },
  gross: { word: "Transporter", line: "VW Bus, Wohnmobil" }
};
var N = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 0 });
var eur = (n) => `${N.format(n)} €`;
var ab = (n) => `ab ${eur(n)}`;
var itemPrice = (i, size = S.size) => {
  const p = sourceOf(i.id).pkg;
  return (p.fixedPrice ? eur : ab)(linePrice(i, size)) + (p.priceSuffix ? ` ${p.priceSuffix}` : "");
};
var totalText = (t = totals()) => (S.items.every((i) => {
  const p = sourceOf(i.id).pkg;
  return p.fixedPrice && !p.priceSuffix;
}) ? eur : ab)(t.total) + (t.onRequest ? " +" : "");
var priceOf = (pkg) => (pkg.fixedPrice ? eur : ab)(pkg.price) + (pkg.priceSuffix ? ` ${pkg.priceSuffix}` : "");
var S = {
  step: 0,
  tab: "aio",
  items: [],
  mode: null,
  place: null,
  size: null,
  dt: { date: null, time: null, multiDay: false, spanDays: null, endDate: null },
  openDay: null,
  contact: { name: "", phone: "", email: "", address: "", notes: "", consent: false },
  photos: [],
  weekStart: weekStartMonday(/* @__PURE__ */ new Date()),
  weekTouched: false,
  touched: false,
  hint: null,
  calNote: null,
  sending: false,
  sendError: null,
  photoWarning: null,
  modal: null
};
var MAX_PHOTOS = 4;
var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
var PHONE_RE = /^[+\d][\d\s\-/]{6,}$/;
var now = () => /* @__PURE__ */ new Date();
var duration = () => computeBookingDuration(S.items, S.mode);
var totals = (size = S.size) => computeTotals(S.items, S.mode, size);
var has = (id) => S.items.some((i) => i.id === id);
var inSeason = (p) => !p.until || startOfDay(/* @__PURE__ */ new Date()) <= lastDayOf(p);
var lastDayOf = (p) => {
  const [y, m, d] = p.until.split("-").map(Number);
  return new Date(y, m - 1, d);
};
var plain = false;
var sayPlain = () => {
  plain = true;
};
function svc(id) {
  const src = sourceOf(id);
  if (!src) return null;
  const p = src.pkg;
  let w = WORDS[id] || { word: p.name, line: "" };
  if (plain && w.plain) w = { ...w, word: w.plain, line: `Paket ${w.word}`, pack: `Paket ${w.word}` };
  const feats = (p.features || []).map((f) => (typeof f === "string" ? f : f.text).replace(/ — /g, ": "));
  return {
    id,
    ...w,
    parts: w.parts || [],
    full: src.cat ? p.name : `${p.tier}, ${p.name}`,
    price: priceOf(p),
    num: p.price,
    phoneOnly: !!p.phoneOnly,
    dur: feats.some((f) => f.startsWith("Dauer:")) ? "" : p.durationMin ? `ca. ${durLabel(p.durationMin)}` : p.durationDays ? daysLabel(p.durationDays) : "",
    feats,
    cat: src.cat?.id || "aio"
  };
}
var PHOTO = (name) => `assets/img/buchen/${name}-2703.webp`;
var pic = (s) => s.img ? `<span class="pic" aria-hidden="true"><img src="${PHOTO(s.img)}" alt="" decoding="async"></span>` : "";
document.addEventListener("load", (e) => {
  const b = e.target.closest?.(".pic");
  if (b) b.classList.add("is-in");
}, true);
function servicesOf(tab) {
  if (tab === "aio") return tierPackages.filter(inSeason).map((p) => svc(p.id));
  const cats = tab === "extras" ? EXTRA_CATS : [tab];
  return cats.flatMap((c) => {
    const cat = serviceCategories.find((x) => x.id === c);
    return cat.packages.map((p, i) => p.retired ? null : svc(`${c}-${i}`)).filter(Boolean);
  });
}
var tabOf = (id) => {
  const s = sourceOf(id);
  return !s ? "aio" : !s.cat ? "aio" : EXTRA_CATS.includes(s.cat.id) ? "extras" : s.cat.id;
};
var pkgItem = (p) => ({
  id: p.id,
  name: `${p.tier} – ${p.name}`,
  priceNum: p.price,
  type: "aio",
  durationMin: p.durationMin ?? null,
  durationDays: p.durationDays ?? null,
  mobilExtraMin: p.mobilExtraMin ?? 0,
  mobilSurcharge: p.mobilSurcharge ?? 0
});
var svcItem = (cat, p, i) => ({
  id: `${cat.id}-${i}`,
  name: p.name,
  priceNum: p.price,
  type: "service",
  priceSuffix: p.priceSuffix ?? null,
  durationMin: p.durationMin ?? null,
  durationDays: p.durationDays ?? null,
  mobilExtraMin: p.mobilExtraMin ?? 0,
  mobilSurcharge: p.mobilSurcharge ?? 0
});
function sourceOf(id) {
  const p = tierPackages.find((x) => x.id === id);
  if (p) return { pkg: p };
  const m = String(id).match(/^(.+)-(\d+)$/);
  if (!m) return null;
  const cat = serviceCategories.find((c) => c.id === m[1]);
  const pkg = cat && cat.packages[+m[2]];
  return pkg && !pkg.retired ? { cat, pkg, i: +m[2] } : null;
}
var itemById = (id) => {
  const s = sourceOf(id);
  return !s ? null : s.cat ? svcItem(s.cat, s.pkg, s.i) : pkgItem(s.pkg);
};
var lastShape = "s0";
var gap = (n) => {
  for (let i = 0; i < n; i++) if (!canLeave(i)) return i;
  return -1;
};
function cartChanged() {
  const d = duration();
  const shape2 = d.multiDay ? `m${d.spanDays}` : `s${d.durationMin}`;
  const late = !!S.dt.date && (afterSeason(S.dt.date) || !!S.dt.endDate && afterSeason(S.dt.endDate));
  if (shape2 !== lastShape || late) {
    lastShape = shape2;
    S.openDay = null;
    if (S.dt.date) S.calNote = "Ihr Termin passt nicht mehr zur neuen Auswahl. Bitte wählen Sie neu.";
    S.dt = { date: null, time: null, multiDay: d.multiDay, spanDays: null, endDate: null };
  }
}
function toggle(id) {
  S.hint = null;
  if (has(id)) S.items = S.items.filter((i) => i.id !== id);
  else {
    const src = sourceOf(id);
    if (!src) return;
    if (src.pkg.phoneOnly) {
      openModal("phone", id);
      return;
    }
    if (!src.cat) S.items = S.items.filter((i) => i.type !== "aio");
    S.items = [...S.items, itemById(id)];
  }
  cartChanged();
  if (S.step === 3) paintDate();
  else sync();
}
function advice() {
  const ids = new Set(S.items.map((i) => i.id));
  const out = /* @__PURE__ */ new Set();
  for (const it of S.items) for (const r of exclusionRules) if (r.if === it.id) r.exclude.forEach((x) => out.add(x));
  const seen = /* @__PURE__ */ new Set();
  const recs = [];
  for (const it of S.items) for (const r of serviceRecommendations[it.id] || []) {
    if (ids.has(r.recommend) || out.has(r.recommend) || seen.has(r.recommend)) continue;
    const src = sourceOf(r.recommend);
    if (!src || src.pkg.phoneOnly) continue;
    seen.add(r.recommend);
    recs.push({ ...r, id: r.recommend });
  }
  recs.sort((a, b) => a.priority - b.priority);
  let best = null;
  if (S.items.length >= 2 && !S.items.some((i) => i.type === "aio")) for (const rule of packageDetectionRules) {
    if (ids.has(rule.packageId)) continue;
    const hit2 = rule.requiredServiceIds.filter((id) => ids.has(id));
    if (hit2.length < (rule.partialMatchThreshold || rule.requiredServiceIds.length)) continue;
    const cost = hit2.reduce((s, id) => s + linePrice(S.items.find((i) => i.id === id), S.size), 0);
    const pkg = allInOnePackages.find((p) => p.id === rule.packageId);
    if (!pkg || pkg.phoneOnly) continue;
    const price = linePrice(itemById(pkg.id), S.size);
    if (price >= cost) continue;
    if (!best || cost - price > best.savings) best = { pkg, replaces: hit2, savings: cost - price };
  }
  return { recs: recs.slice(0, 3), best };
}
var AVAIL = makeAvailability({}, { trusted: false });
var CAL = { loaded: false, fallback: false, stale: false, failed: false, demo: false, sig: "" };
var OPENS = { nueziders: new Date(2026, 10, 2) };
var notYetOpen = (day) => S.mode === "studio" && !!OPENS[S.place] && startOfDay(day) < OPENS[S.place];
function seasonEnd() {
  let end = null;
  for (const it of S.items) {
    const p = tierPackages.find((x) => x.id === it.id);
    if (p?.until && (!end || lastDayOf(p) < end)) end = lastDayOf(p);
  }
  return end;
}
var afterSeason = (day) => {
  const e = seasonEnd();
  return !!e && startOfDay(day) > e;
};
var avail = () => ({ ...AVAIL, busy: (day) => (notYetOpen(day) || afterSeason(day)) && AVAIL.isKnown(day) ? [[0, 24 * 60]] : AVAIL.busy(day) });
var calCtrl = null;
async function loadCalendar() {
  if (CAL.demo) return;
  calCtrl?.abort();
  const ctrl = new AbortController();
  calCtrl = ctrl;
  try {
    const res = await fetch(`/api/availability?start=${isoKey(startOfDay(/* @__PURE__ */ new Date()))}&days=${HORIZON_DAYS}`, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`availability ${res.status}`);
    const data = await res.json();
    if (calCtrl !== ctrl) return;
    const map = {};
    for (const d of data.daysBusy || []) map[d.date] = d.closed ? [] : d.busy || [];
    const sig = JSON.stringify([map, !!data.fallback]);
    const changed = sig !== CAL.sig || CAL.stale || CAL.failed || !CAL.loaded;
    AVAIL = makeAvailability(map, { trusted: !data.fallback });
    Object.assign(CAL, { loaded: true, fallback: !!data.fallback, stale: false, failed: false, sig });
    if (gone()) takeAway(PASSED);
    else if (changed) dropTaken();
    paintDate();
    if (S.step === 4 && !canLeave(3)) settle();
  } catch (e) {
    if (e.name === "AbortError" || calCtrl !== ctrl) return;
    if (LOCAL && !CAL.loaded) return example();
    if (CAL.loaded) CAL.stale = true;
    else CAL.failed = true;
    paintDate();
  }
}
function example() {
  const t0 = startOfDay(/* @__PURE__ */ new Date());
  AVAIL = makeAvailability(Object.fromEntries(Array.from({ length: HORIZON_DAYS }, (_, i) => [isoKey(addDays(t0, i)), []])), { trusted: true });
  Object.assign(CAL, { loaded: true, demo: true });
  dropTaken();
  paintDate();
}
function dropTaken() {
  if (!S.dt.date) return;
  const d = duration();
  if (d.multiDay) {
    const st = multiDayStartState(S.dt.date, d.spanDays, avail(), now());
    if (st !== DAY.FREE && st !== DAY.UNKNOWN) takeAway();
    return;
  }
  if (!S.dt.time || !avail().isKnown(S.dt.date)) return;
  if (!sameDayPlan(S.dt.date, d.durationMin, avail().busy(S.dt.date), now()).free.some((f) => minToTime(f.start) === S.dt.time)) takeAway();
}
function takeAway(why = "Ihr Termin ist inzwischen vergeben. Bitte wählen Sie einen anderen.") {
  S.dt = { date: null, time: null, multiDay: duration().multiDay, spanDays: null, endDate: null };
  S.calNote = why;
}
var PASSED = "Dieser Termin ist schon vorbei. Bitte wählen Sie einen anderen.";
function gone() {
  if (!S.dt.date) return false;
  const n = now();
  if (duration().multiDay) return startOfDay(S.dt.date) <= startOfDay(n);
  const [h, m] = (S.dt.time || "23:59").split(":").map(Number);
  const a = new Date(S.dt.date);
  a.setHours(h, m, 0, 0);
  return a <= n;
}
var dateOf = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};
var shortDate = (d) => {
  const m = MONTHS[d.getMonth()];
  return `${DAYS_SHORT[d.getDay()]}, ${d.getDate()}. ${m.length <= 4 ? m : `${m.slice(0, 3)}.`}`;
};
function week() {
  const d = duration();
  const n = now();
  const A = avail();
  if (CAL.loaded && !CAL.failed && !CAL.fallback && !S.dt.date && !S.weekTouched) {
    const first = availableDays(n, d, A, n).items.find((x) => x.kind === "day");
    if (first) S.weekStart = weekStartMonday(first.date);
  }
  const days = weekDays(S.weekStart);
  const a = days[0];
  const b = days[6];
  const mon = (x) => MONTHS[x.getMonth()];
  const sp = d.multiDay && S.dt.date ? workingSpan(S.dt.date, d.spanDays) : [];
  const list = days.map((day) => {
    let kind = "free";
    let free = [];
    if (d.multiDay) {
      const st = multiDayStartState(day, d.spanDays, A, n);
      if (st !== DAY.FREE) kind = st === DAY.PAST ? "past" : st === DAY.FULL ? "full" : "closed";
    } else if (!isWorkingDay(day) || notYetOpen(day) || afterSeason(day)) kind = "closed";
    else if (startOfDay(day) < startOfDay(n)) kind = "past";
    else if (!A.isKnown(day)) kind = "closed";
    else {
      const p = sameDayPlan(day, d.durationMin, A.busy(day), n);
      free = p.free;
      kind = p.closed || p.fullyPast ? "past" : p.free.length ? "free" : "full";
    }
    return {
      day,
      iso: isoKey(day),
      dow: DAYS_SHORT[day.getDay()],
      num: day.getDate(),
      month: mon(day),
      today: sameDay(day, n),
      kind,
      free,
      on: !!S.dt.date && sameDay(day, S.dt.date),
      inSpan: sp.some((s) => sameDay(s, day)),
      end: sp.length > 0 && sameDay(sp[sp.length - 1], day)
    };
  });
  let open2 = null;
  let slots = [];
  if (!d.multiDay) {
    open2 = list.find((x) => x.kind === "free" && S.openDay === x.iso) || list.find((x) => x.kind === "free" && x.on) || list.find((x) => x.kind === "free") || null;
    if (open2) slots = open2.free.map((f) => ({ t: minToTime(f.start), end: minToTime(f.end), on: open2.on && S.dt.time === minToTime(f.start) }));
  }
  const terms = multiDayTerms(S.mode);
  return {
    multi: d.multiDay,
    days: list,
    slots,
    open: open2 && { iso: open2.iso, label: germanFull(open2.day) },
    terms,
    length: d.multiDay ? daysLabel(d.spanDays) : `ca. ${durLabel(d.durationMin || 0)}`,
    label: a.getMonth() === b.getMonth() ? `${mon(a)} ${a.getFullYear()}` : a.getFullYear() === b.getFullYear() ? `${mon(a)} / ${mon(b)} ${b.getFullYear()}` : `${mon(a)} ${a.getFullYear()} / ${mon(b)} ${b.getFullYear()}`,
    prev: S.weekStart > weekStartMonday(n),
    next: S.weekStart < weekStartMonday(addDays(startOfDay(n), HORIZON_DAYS - 1)),
    span: sp.length ? { start: germanFull(sp[0]), startTime: terms.startTime, end: germanFull(sp[sp.length - 1]), endTime: terms.endTime } : null
  };
}
function whenText() {
  if (!S.dt.date) return "";
  return S.dt.time ? `${shortDate(S.dt.date)} · ${S.dt.time}` : S.dt.endDate && !sameDay(S.dt.endDate, S.dt.date) ? `${shortDate(S.dt.date)} – ${shortDate(S.dt.endDate)}` : shortDate(S.dt.date);
}
var placeText = () => S.mode === "mobil" ? "Bei Ihnen" : S.place ? PLACES.find((p) => p.v === S.place).word : "";
var itemsText = () => S.items.length === 0 ? "" : S.items.length === 1 ? wordFull(S.items[0].id) : `${S.items.length} Leistungen`;
function wordFull(id) {
  const s = svc(id);
  if (!s) return "";
  const t = { handwaesche: "Handwäsche", innenreinigung: "Innen", politur: "Politur", keramik: "Keramik" }[s.cat];
  return !t || s.word === t || s.word === "Scheinwerfer" ? s.word : `${t} ${s.word}`;
}
var nameFull = (id) => svc(id)?.pack || wordFull(id);
var tel = () => S.contact.phone.replace(/[().]/g, "").trim();
var fullAddress = (a) => /\d{4}/.test(a) || /\d\s?[a-z]?[\s,/]+\S*[a-zäöüß]{3,}/i.test(a) || /[a-zäöüß]{3,}[^,]*,.*[a-zäöüß]{3,}/i.test(a);
function form() {
  const c = S.contact;
  return { name: c.name.trim().length >= 2, phone: PHONE_RE.test(tel()), email: EMAIL_RE.test(c.email.trim()), address: S.mode !== "mobil" || fullAddress(c.address.trim()), photos: S.photos.length >= 1, consent: c.consent === true };
}
function canLeave(step = S.step) {
  const d = duration();
  if (step === 0) return S.items.length > 0;
  if (step === 1) return !!S.mode && (S.mode !== "studio" || !!S.place);
  if (step === 2) return !!S.size;
  if (step === 3) return !gone() && (d.multiDay ? !!S.dt.date && !!S.dt.endDate : !!S.dt.date && !!S.dt.time);
  if (step === 4) return Object.values(form()).every(Boolean);
  return true;
}
var MISSING = ["Bitte wählen Sie zuerst eine Leistung.", "Bitte wählen Sie einen Ort.", "Bitte wählen Sie Ihr Auto.", "Bitte wählen Sie einen Termin.", "Bitte füllen Sie die markierten Felder aus."];
var WHY = { name: "Bitte geben Sie Ihren Namen ein.", phone: "Bitte prüfen Sie Ihre Telefonnummer.", email: "Bitte prüfen Sie Ihre E-Mail.", address: "Bitte geben Sie Straße, PLZ und Ort ein.", photos: "Bitte laden Sie ein Foto vom Auto hoch.", consent: "Bitte stimmen Sie unten noch zu." };
var wrong = () => Object.entries(form()).find(([, ok]) => !ok)?.[0];
var icon = {
  phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 4 5a2 2 0 0 1 2-2z"/></svg>',
  left: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  right: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'
};
var mark = '<span class="mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path class="m-plus" d="M12 6v12M6 12h12"/><path class="m-tick" d="M6 12.5l4 4 8-9"/></svg></span>';
var title = (t = ASK[S.step]) => `<h1 class="ask" tabindex="-1">${t}</h1>`;
var tabs = () => `<div class="tabs" role="group" aria-label="Leistungen"><i class="tabs-on" aria-hidden="true"></i>${TABS.map((t) => `<button class="tab" type="button" data-act="tab" data-v="${t.id}">${t.label}<b class="tab-n" data-count="${t.id}"></b></button>`).join("")}</div>`;
var pick = (id) => `data-act="pick" data-id="${esc(id)}"`;
var hit = (s) => `<button class="hit" type="button" data-act="pick" data-id="${esc(s.id)}" aria-label="${esc([s.word, s.line, s.price, s.phoneOnly ? "nur telefonisch" : ""].filter(Boolean).join(", "))}"></button>`;
var sub = (s) => {
  const t = s.full.startsWith(`${s.word}, `) ? s.full.slice(s.word.length + 2) : s.full === s.word ? "" : s.full;
  return t ? `<p class="line">${esc(t)}</p>` : "";
};
var markOf = (s) => s.phoneOnly ? `<span class="mark mark--call" aria-hidden="true">${icon.phone}</span>` : mark;
var more = (s) => `<button class="more" type="button" data-act="info" data-id="${s.id}" aria-label="Details zu ${esc(s.word)}">Details</button>`;
var base = {
  service() {
    const list = servicesOf(S.tab);
    const small = list.length > 5;
    return `${title()}${tabs()}<div class="cards ${small ? "cards--small" : ""}" data-n="${list.length}">${list.map((s) => small ? this.small(s) : this.card(s)).join("")}</div>`;
  },
  card: (s) => `<article class="card" ${pick(s.id)}>${hit(s)}
      ${markOf(s)}<h2 class="word">${esc(s.word)}</h2><p class="line">${esc(s.line)}</p>
      <div class="foot"><span class="price">${esc(s.price)}</span>${more(s)}</div></article>`,
  small: (s) => `<article class="card card--small" ${pick(s.id)}>${hit(s)}${markOf(s)}<h2 class="word">${esc(s.word)}</h2><p class="line">${esc(s.line)}</p><div class="foot"><span class="price">${esc(s.price)}</span>${more(s)}</div></article>`,
  place() {
    return `${title()}<div class="cards cards--place" data-n="3">${PLACES.map((p) => this.placeCard(p)).join("")}</div>`;
  },
  placeCard: (p) => `<button class="card card--one card--place" type="button" data-act="place" data-v="${p.v}">${mark}<span class="word">${p.word}</span><span class="line">${p.line}</span><span class="foot"><span class="price">${p.v === "mobil" ? `+ ${eur(MOBILE_SURCHARGE)}` : ""}</span></span></button>`,
  vehicle() {
    return `${title()}<div class="cards cards--car" data-n="5">${VEHICLE_SIZES.map((c) => this.carCard(c, CARS[c.id])).join("")}</div>`;
  },
  carCard: (c, w) => `<button class="card card--one card--car" type="button" data-act="size" data-v="${c.id}">${mark}<span class="car">${carArt(c.id)}</span><span class="word">${w.word}</span><span class="line">${w.line}</span><span class="foot"><span class="price" data-carprice="${c.id}">${carPrice(c)}</span></span></button>`,
  date: () => `${title()}<div class="cal" id="cal">${calendar()}</div>`,
  contact: () => `${title()}<div class="talk"><div class="sheet sheet--form">${contactForm()}</div>${receipt()}</div>`,
  done: () => `<div class="done"><h1 class="ask" tabindex="-1">Danke.</h1><p class="line">${esc(REPLY)}</p>${S.photoWarning ? `<p class="note is-warn">${esc(S.photoWarning)}</p>` : ""}
      ${receipt()}<div class="done-acts"><a class="btn btn--main" href="${ics()}" download="elite-termin.ics">In den Kalender</a><a class="btn" href="${HOME}">Zur Startseite</a></div></div>`
};
var carPrice = (c) => {
  const t = totals(c);
  return !t.anySized ? "" : c.factor == null ? "Aufpreis auf Anfrage" : ab(t.total);
};
var carArt = () => "";
var setCarArt = (fn) => {
  carArt = fn;
};
function calendar() {
  if (!CAL.loaded || CAL.failed || CAL.fallback) {
    return !CAL.loaded && !CAL.failed ? '<p class="note">Freie Termine werden geladen …</p>' : `<p class="note is-warn">Die freien Termine laden gerade nicht. Rufen Sie uns an: <a href="tel:${FACTS.tel}">+43 664 2546078</a></p><button class="btn" type="button" data-act="reloadcal">Erneut laden</button>`;
  }
  const w = week();
  const small = { free: "frei", full: "voll", closed: "", past: "" };
  const days = w.days.map((x) => {
    const on = w.multi ? x.on : w.open?.iso === x.iso;
    return `<button class="day is-${x.kind}${on ? " is-on" : ""}${x.inSpan ? " in-span" : ""}${x.today ? " is-today" : ""}" type="button" ${x.kind === "free" ? `data-act="${w.multi ? "day" : "openday"}" data-d="${x.iso}" aria-pressed="${on}"` : "disabled"} aria-label="${esc(germanFull(x.day))}, ${small[x.kind] || "geschlossen"}">
      <span class="day-d">${x.dow}</span><span class="day-n">${x.num}</span><span class="day-s">${w.multi && x.on ? w.terms.start : w.multi && x.end ? w.terms.end : small[x.kind]}</span></button>`;
  }).join("");
  const none = !w.days.some((x) => x.kind === "free");
  const below = none ? '<div class="cal-none"><p class="note">Diese Woche ist nichts frei.</p><button class="btn" type="button" data-act="week" data-v="free">Nächster freier Termin</button></div>' : w.multi ? `<p class="cal-span">${w.span ? `<b>${w.terms.start}</b> ${esc(w.span.start)}, ${w.span.startTime} Uhr<br><b>${w.terms.end}</b> ${esc(w.span.end)}, ${w.span.endTime} Uhr` : `Wählen Sie den ${w.terms.chooseDay}. Dauer: ${w.length}.`}</p>` : `<div class="times" role="group" aria-label="${esc(w.open.label)}">${w.slots.map((s) => `<button class="time${s.on ? " is-on" : ""}" type="button" aria-pressed="${s.on}" data-act="slot" data-d="${w.open.iso}" data-t="${s.t}"><b>${s.t}</b><span>bis ca. ${s.end}</span></button>`).join("")}</div>`;
  return `${S.calNote ? `<p class="note is-warn" role="alert">${esc(S.calNote)}</p>` : ""}${CAL.stale ? '<p class="note is-warn">Die freien Termine konnten gerade nicht aktualisiert werden.</p>' : ""}
    <div class="cal-bar"><button class="round" type="button" data-act="week" data-v="prev" ${w.prev ? "" : "disabled"} aria-label="Woche zurück">${icon.left}</button><span class="cal-m">${esc(w.label)}</span><button class="round" type="button" data-act="week" data-v="next" ${w.next ? "" : "disabled"} aria-label="Woche vor">${icon.right}</button></div>
    <div class="days">${days}</div>${below}`;
}
var cur = (sel) => $(`.step:not(.is-out) ${sel}`);
function paintDate() {
  const el = cur("#cal");
  if (!el) return;
  const f = el.contains(document.activeElement) ? document.activeElement : null;
  const sel = f?.dataset.act ? keyOf(f) : null;
  const html = V.calendar ? V.calendar() : calendar();
  if (el.drawn === html) return sync();
  el.drawn = html;
  el.innerHTML = html;
  sync();
  if (f && !S.modal) {
    const n = sel && $(sel, el);
    (n && !n.disabled ? n : $(".cal-bar button:not(:disabled)", el))?.focus({ preventScroll: true });
  }
}
var REPLY = PREVIEW ? "Das ist die Vorschau. Es wurde nichts gesendet." : FACTS.reply;
var NOTE = () => `Richtpreis inkl. 20 % USt.${totals().onRequest ? " Aufpreis für Transporter auf Anfrage." : ""} Der endgültige Preis wird vor Ort festgelegt. Zeiten sind Richtwerte.`;
function contactForm() {
  const c = S.contact;
  const f = (k, label, type, auto2, wide) => `<label class="f${wide ? " f--wide" : ""}" data-f="${k}"><input type="${type}" data-field="${k}" aria-required="true" value="${esc(c[k])}" placeholder=" " autocomplete="${auto2}"><span>${label}</span></label>`;
  return `<input class="hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    ${f("name", "Name", "text", "name")}${f("phone", "Telefon", "tel", "tel")}${f("email", "E-Mail", "email", "email", S.mode !== "mobil")}${S.mode === "mobil" ? f("address", "Adresse mit PLZ", "text", "street-address") : ""}
    <label class="f f--wide" data-f="notes"><input type="text" data-field="notes" value="${esc(c.notes)}" placeholder=" " autocomplete="off"><span>Wunsch oder Automodell (freiwillig)</span></label>
    <div class="photos f--wide" data-f="photos" id="photos">${photos()}</div>
    <label class="ok f--wide" data-f="consent"><input type="checkbox" data-field="consent" ${c.consent ? "checked" : ""}><i>${icon.check}</i><span>Ich akzeptiere die <a href="/datenschutz" target="_blank" rel="noopener">Datenschutzerklärung</a>, <a href="/agb" target="_blank" rel="noopener">AGB</a> und <a href="/widerruf" target="_blank" rel="noopener">Widerrufsbelehrung</a>.</span></label>
    <p class="tiny f--wide f-note">${NOTE()}</p><p class="note is-warn f--wide" data-out="senderror" role="alert" hidden></p>`;
}
function photos() {
  return `${S.photos.map((p, i) => `<span class="ph"><img src="${p.url}" alt="Foto ${i + 1}"><button type="button" data-act="rmphoto" data-i="${i}" aria-label="Foto entfernen">${icon.close}</button></span>`).join("")}
    ${S.photos.length < MAX_PHOTOS ? `<label class="ph-add" id="drop">${icon.plus}<span>${S.photos.length ? "Noch ein Foto" : "Mindestens 1 Foto vom Auto"}</span><input type="file" accept="image/*" multiple id="file"></label>` : ""}`;
}
var receipt = () => `<div class="sheet sheet--receipt">${shown = receiptIn()}</div>`;
var shown = "";
var row = (k, v) => v ? `<div class="r"><span>${k}</span><b>${v}</b></div>` : "";
function whenRows() {
  const p = S.mode === "studio" && PLACES.find((x) => x.v === S.place);
  const w = S.dt.multiDay && S.dt.date ? multiDayTerms(S.mode) : null;
  return `${row("Ort", p ? `${p.word}, ${p.line}` : esc(S.contact.address.trim() || placeText()))}${w ? row(w.start, `${shortDate(S.dt.date)} ${w.startTime}`) + row(w.end, `${shortDate(S.dt.endDate)} ${w.endTime}`) : row("Termin", S.dt.date ? `${shortDate(S.dt.date)} um ${S.dt.time}` : "")}`;
}
function receiptIn() {
  return `${S.items.map((i) => row(esc(nameFull(i.id)), itemPrice(i))).join("")}${S.mode === "mobil" ? row("Anfahrt", `+ ${eur(MOBILE_SURCHARGE)}`) : ""}${row("Auto", S.size ? CARS[S.size.id].word : "")}${whenRows()}
    <div class="r r--sum"><span>Gesamt</span><b>${totalText()}</b></div><p class="tiny">${NOTE()}</p>`;
}
function modalHtml() {
  const { kind, id } = S.modal;
  const x = `<button class="round modal-x" type="button" data-act="close" aria-label="Schließen">${icon.close}</button>`;
  if (kind === "sum") {
    const { recs, best } = advice();
    return `${x}<h2 class="modal-h" id="modal-h">Ihre Auswahl</h2><div class="list">${S.items.map((i) => `<div class="r"><span>${esc(nameFull(i.id))}</span><b>${itemPrice(i)}</b><button class="round round--s" type="button" data-act="drop" data-id="${i.id}" aria-label="${esc(i.name)} entfernen">${icon.close}</button></div>`).join("") || '<p class="line">Noch nichts gewählt.</p>'}
      ${S.mode === "mobil" ? `<div class="r"><span>Anfahrt</span><b>+ ${eur(MOBILE_SURCHARGE)}</b></div>` : ""}${placeText() ? `<div class="r"><span>Ort</span><b>${placeText()}</b></div>` : ""}${S.size ? `<div class="r"><span>Auto</span><b>${CARS[S.size.id].word}</b></div>` : ""}${whenText() ? `<div class="r"><span>Termin</span><b>${esc(whenText())}</b></div>` : ""}
      ${S.items.length ? `<div class="r r--sum"><span>Gesamt</span><b>${totalText()}</b></div>` : ""}</div>
      ${best ? `<button class="hintrow" type="button" data-act="swap"><span>Paket ${esc(WORDS[best.pkg.id].word)} enthält das und kostet ${eur(best.savings)} weniger.</span><b>Tauschen</b></button>` : ""}
      ${recs.length ? `<h3 class="modal-s">Passt dazu</h3><div class="list">${recs.map((r) => `<button class="r r--add" type="button" data-act="add" data-id="${r.id}"><span>${esc(wordFull(r.id))}</span><b>${itemPrice(itemById(r.id))}</b><i>${icon.plus}</i></button>`).join("")}</div>` : ""}
      <p class="tiny">${NOTE()}</p>`;
  }
  const s = svc(id);
  const call = `<a class="btn btn--main" href="tel:${FACTS.tel}">+43 664 2546078</a>`;
  if (kind === "phone") return `${x}<h2 class="modal-h" id="modal-h">${esc(s.word)}</h2>${sub(s)}<p class="modal-say" id="modal-p">Das besprechen wir kurz am Telefon. Dann wissen wir, was Ihr Auto braucht.</p><div class="modal-acts">${call}</div>`;
  return `${x}${s.img ? `<div class="modal-p">${pic(s)}</div>` : ""}<h2 class="modal-h" id="modal-h">${esc(s.word)}</h2>${sub(s)}<ul class="feats">${s.feats.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
    <div class="modal-acts"><span class="price">${esc(s.price)}<small>${esc(s.dur)}</small></span>${s.phoneOnly ? call : `<button class="btn btn--main" type="button" data-act="pickclose" data-id="${s.id}">${has(id) ? "Entfernen" : "Wählen"}</button>`}</div>`;
}
var backTo = null;
function openModal(kind, id = null) {
  if (!S.modal) backTo = document.activeElement;
  S.modal = { kind, id };
  const m = $("#modal");
  m.innerHTML = `<div class="veil" data-act="close"></div><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-h"${kind === "phone" ? ' aria-describedby="modal-p"' : ""}>${modalHtml()}</div>`;
  m.classList.add("is-open");
  $("#page").inert = true;
  $(".modal-x", m)?.focus({ preventScroll: true });
}
function closeModal() {
  if (!S.modal) return;
  S.modal = null;
  const m = $("#modal");
  m.classList.remove("is-open");
  $("#page").inert = false;
  setTimeout(() => {
    if (!S.modal) m.innerHTML = "";
  }, 320);
  if (backTo?.isConnected) backTo.focus({ preventScroll: true });
}
function sync() {
  const root = $("#page");
  const t = totals();
  const set = (el, on) => {
    el.classList.toggle("is-on", on);
    if (el.hasAttribute("role") || el.tagName === "BUTTON") el.setAttribute("aria-pressed", String(on));
  };
  $$('[data-act="pick"]', root).forEach((el) => set(el, has(el.dataset.id)));
  $$(".cards", root).forEach((el) => el.classList.toggle("has-on", !!$(".is-on", el)));
  $$('[data-act="tab"]', root).forEach((el) => set(el, el.dataset.v === S.tab));
  $$('[data-act="place"]', root).forEach((el) => set(el, el.dataset.v === "mobil" ? S.mode === "mobil" : S.mode === "studio" && S.place === el.dataset.v));
  $$('[data-act="size"]', root).forEach((el) => set(el, S.size?.id === el.dataset.v));
  $$(".has-on").forEach((el) => el.classList.toggle("has-on", !!$(".is-on", el)));
  $$(".cards", root).forEach((el) => el.classList.toggle("has-on", !!$(".card.is-on", el)));
  $$("[data-count]", root).forEach((el) => {
    const n = S.items.filter((i) => tabOf(i.id) === el.dataset.count).length;
    el.textContent = n || "";
  });
  $$("[data-carprice]", root).forEach((el) => {
    el.textContent = carPrice(VEHICLE_SIZES.find((c) => c.id === el.dataset.carprice));
  });
  const out = {
    total: S.items.length ? totalText(t) : "",
    what: itemsText(),
    place: placeText(),
    car: S.size ? CARS[S.size.id].word : "",
    when: whenText(),
    next: S.step === 4 ? S.sending ? "Wird gesendet …" : "Termin anfragen" : "Weiter"
  };
  $$("[data-out]", document).forEach((el) => {
    const v = out[el.dataset.out];
    if (v !== void 0 && el.textContent !== v) {
      el.textContent = v;
    }
  });
  const err = $('[data-out="senderror"]', root);
  if (err) {
    err.hidden = !S.sendError;
    err.textContent = S.sendError || "";
  }
  $$('[data-act="next"]', root).forEach((el) => {
    el.classList.toggle("is-ready", canLeave());
    el.setAttribute("aria-disabled", String(!canLeave() || S.sending));
  });
  $$('.bar [data-act="back"]', root).forEach((el) => {
    el.hidden = S.step === 0 || S.step === 5;
  });
  $$('[data-act="goto"]', root).forEach((el) => {
    const i = +el.dataset.v;
    let ok = i <= S.step;
    if (!ok) {
      ok = true;
      for (let s = 0; s < i; s++) if (!canLeave(s)) ok = false;
    }
    el.disabled = !ok || S.step === 5;
    el.classList.toggle("is-now", i === S.step);
    el.classList.toggle("is-done", i !== S.step && canLeave(i));
    if (i === S.step) el.setAttribute("aria-current", "step");
    else el.removeAttribute("aria-current");
  });
  if (S.step === 4) {
    const v = form();
    $$("[data-f]", root).forEach((el) => {
      const bad = S.touched && v[el.dataset.f] === false;
      el.classList.toggle("is-bad", bad);
      const inp = $("input", el);
      if (inp) inp.setAttribute("aria-invalid", String(bad));
    });
    const r = $(".step:not(.is-out) .sheet--receipt", root);
    const now2 = receiptIn();
    if (r && now2 !== shown) {
      shown = now2;
      r.innerHTML = now2;
    }
  }
  const h = $("#hint");
  if (h) {
    h.textContent = S.hint || "";
    h.classList.toggle("is-on", !!S.hint);
  }
  document.body.classList.toggle("has-items", S.items.length > 0);
  moveTab(root);
  V.sync?.(root);
  if (started) keep();
}
function moveTab(root) {
  $$(".tabs", root).forEach((row2) => {
    const on = $(".tab.is-on", row2);
    const i = $(".tabs-on", row2);
    if (!on || !i) return;
    i.style.width = `${on.offsetWidth}px`;
    i.style.transform = `translateX(${on.offsetLeft}px)`;
    if (row2.scrollWidth > row2.clientWidth) row2.scrollTo({ left: on.offsetLeft - (row2.clientWidth - on.offsetWidth) / 2, behavior: reduced ? "auto" : "smooth" });
  });
}
var V = base;
var NAMES = ["service", "place", "vehicle", "date", "contact", "done"];
function paint(dir = "none") {
  const stage = $("#stage");
  const old = $(".step:not(.is-out)", stage);
  const el = document.createElement("section");
  el.className = `step is-new step--${NAMES[S.step]}`;
  setTimeout(() => {
    el.classList.remove("is-new");
    el.classList.add("is-old");
  }, 1100);
  el.dataset.dir = dir;
  el.innerHTML = V[NAMES[S.step]]();
  if (old) {
    if (dir === "none" || reduced) old.remove();
    else {
      old.classList.add("is-out");
      old.dataset.dir = dir;
      old.inert = true;
      setTimeout(() => old.remove(), 700);
    }
  }
  stage.append(el);
  document.body.dataset.step = S.step;
  document.body.dataset.tab = S.tab;
  V.sky?.(S.step, dir);
  if (S.step === 4) wirePhotos();
  V.after?.(el, S.step, dir);
  sync();
  if (dir === "fwd" || dir === "back") $("h1", el)?.focus({ preventScroll: true });
}
var trail = [];
var at = 0;
function go(step, fromHistory = false) {
  if (V.noAuto && step > 0 && step < 4) step = 0;
  if (step === S.step) return;
  const dir = step > S.step ? "fwd" : "back";
  S.step = step;
  S.touched = false;
  S.hint = null;
  closeModal();
  if (!fromHistory) {
    trail.length = at + 1;
    trail.push(step);
    at = trail.length - 1;
    history.pushState({ bk: step, i: at }, "");
  }
  if ((step === 3 || step === 0) && CAL.loaded && !CAL.demo) loadCalendar();
  paint(dir);
}
var keepT = 0;
var keepNow = () => {
  clearTimeout(keepT);
  keepT = 0;
  if (S.step === 5) return;
  try {
    history.replaceState({ bk: S.step, i: at, keep: { tab: S.tab, items: S.items.map((i) => i.id), mode: S.mode, place: S.place, size: S.size?.id || null, date: S.dt.date ? isoKey(S.dt.date) : null, time: S.dt.time } }, "");
  } catch {
  }
};
var keep = () => {
  if (!keepT) keepT = setTimeout(keepNow, 400);
};
addEventListener("pagehide", () => {
  if (keepT) keepNow();
});
function restore(k) {
  if (!k || !Array.isArray(k.items)) return false;
  S.items = k.items.filter((id) => {
    const s = sourceOf(id);
    return s && inSeason(s.pkg) && !s.pkg.phoneOnly;
  }).map(itemById);
  if (TABS.some((t) => t.id === k.tab)) S.tab = k.tab;
  if (k.mode === "mobil") S.mode = "mobil";
  else if (k.mode === "studio" && PLACES.some((p) => p.v === k.place)) {
    S.mode = "studio";
    S.place = k.place;
  }
  S.size = VEHICLE_SIZES.find((c) => c.id === k.size) || null;
  const d = duration();
  const day = /^\d{4}-\d{2}-\d{2}$/.test(k.date || "") ? dateOf(k.date) : null;
  if (day && S.items.length && day >= startOfDay(/* @__PURE__ */ new Date()) && (d.multiDay || /^\d{2}:\d{2}$/.test(k.time || ""))) {
    const sp = d.multiDay ? workingSpan(day, d.spanDays) : [];
    S.dt = { date: day, time: d.multiDay ? null : k.time, multiDay: d.multiDay, spanDays: d.multiDay ? d.spanDays : null, endDate: d.multiDay ? sp[sp.length - 1] || day : null };
    S.weekStart = weekStartMonday(day);
  }
  return true;
}
function back() {
  if (S.step === 0) return;
  const to = V.noAuto ? 0 : S.step - 1;
  if (at > 0 && trail[at - 1] === to) history.back();
  else go(to);
}
function settle() {
  if (gone()) takeAway(PASSED);
  const m = S.step > 0 && S.step < 5 ? gap(S.step) : -1;
  if (m < 0) return false;
  go(m);
  if (m !== 3 || !S.calNote) say(MISSING[m]);
  return true;
}
function say(text, stay = false) {
  S.hint = text;
  sync();
  clearTimeout(say.t);
  if (!stay) say.t = setTimeout(() => {
    S.hint = null;
    sync();
  }, 3200);
}
addEventListener("popstate", (e) => {
  const st = e.state;
  if (!st || typeof st.bk !== "number") return;
  if (S.sending) {
    if ((st.i ?? 0) !== at) history.go(at - (st.i ?? 0));
    return;
  }
  at = st.i ?? 0;
  if (S.step === 5) {
    history.go(-(at + 1));
    return;
  }
  closeModal();
  let to = st.bk;
  for (let s = 0; s < to; s++) if (!canLeave(s)) {
    to = s;
    break;
  }
  if (to !== S.step) go(to, true);
});
var autoT = 0;
var auto = () => {
  if (V.noAuto) return;
  clearTimeout(autoT);
  const from = S.step;
  autoT = setTimeout(() => {
    if (S.step === from && canLeave()) go(from + 1);
  }, reduced ? 150 : 620);
};
var inTime = async (ms, run) => {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try {
    return await run(c.signal);
  } finally {
    clearTimeout(t);
  }
};
var smaller = (p) => new Promise((done) => {
  const im = new Image();
  im.onerror = () => done(p.file);
  im.onload = () => {
    try {
      const k = Math.min(1, 2e3 / Math.max(im.naturalWidth, im.naturalHeight));
      if (k === 1 && p.file.size < 2e6) return done(p.file);
      const c = document.createElement("canvas");
      c.width = Math.round(im.naturalWidth * k);
      c.height = Math.round(im.naturalHeight * k);
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      c.toBlob((b) => done(b && b.size < p.file.size ? new File([b], "auto.jpg", { type: "image/jpeg" }) : p.file), "image/jpeg", 0.86);
    } catch {
      done(p.file);
    }
  };
  im.src = p.url;
});
async function uploadPhoto(p) {
  const fd = new FormData();
  fd.append("file", await smaller(p));
  fd.append("upload_preset", "vdrpbzfw");
  return inTime(4e4, async (signal) => {
    const res = await fetch("https://api.cloudinary.com/v1_1/ddtmjszd6/image/upload", { method: "POST", body: fd, signal });
    const data = await res.json().catch(() => ({}));
    if (!data.secure_url) throw new Error("Upload fehlgeschlagen");
    return data.secure_url;
  });
}
var unsure = "";
async function submit() {
  if (PREVIEW) return go(5);
  const t = totals();
  const d = duration();
  const c = S.contact;
  const files = [...S.photos];
  const services2 = S.items.map((i) => {
    const n = linePrice(i, S.size);
    return { ...i, priceNum: n, price: i.priceSuffix ? `${formatFrom(n)} ${i.priceSuffix}` : formatFrom(n) };
  });
  const payload = {
    date: isoKey(S.dt.date),
    time: d.multiDay ? null : S.dt.time,
    services: services2,
    contact: { name: c.name.trim(), phone: tel(), email: c.email.trim(), address: c.address.trim(), notes: c.notes },
    website: $(".hp")?.value || "",
    serviceMode: S.mode,
    location: S.mode === "mobil" ? c.address.trim() : FACTS.studio[S.place] || FACTS.studio.feldkirch,
    vehicleCategory: S.size?.name,
    vehicleSizeFactor: sizeFactorForRecord(S.size, t.anySized),
    mobileSurcharge: t.anfahrt,
    mobilePackageSurcharge: t.mobilPkg,
    totalStr: t.onRequest ? `${formatFrom(t.total)} + Aufpreis auf Anfrage` : formatFrom(t.total),
    photoUrls: [],
    durationMin: d.durationMin,
    multiDay: d.multiDay,
    spanDays: d.spanDays
  };
  const when = `${payload.date} ${payload.time}`;
  let res = null;
  let data = {};
  let failed = 0;
  const lock = (on) => $$(".sheet--form").forEach((el) => {
    el.inert = on;
  });
  S.sending = true;
  S.sendError = null;
  lock(true);
  sync();
  try {
    const rs = await Promise.allSettled(files.map(uploadPhoto));
    payload.photoUrls = rs.filter((r) => r.status === "fulfilled").map((r) => r.value);
    failed = rs.length - payload.photoUrls.length;
    res = await inTime(4e4, (signal) => fetch("/api/book", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), signal }));
    data = await res.json().catch(() => ({}));
  } catch {
  } finally {
    S.sending = false;
    lock(false);
  }
  if (res?.ok) {
    S.photoWarning = !failed ? null : failed === files.length ? "Ihre Fotos sind nicht angekommen, Ihre Anfrage aber schon." : "Nicht alle Fotos sind angekommen, Ihre Anfrage aber schon.";
    return go(5);
  }
  const taken = res?.status === 409 && data.error === "slot_taken";
  if (taken && unsure !== when) {
    takeAway("Dieser Termin wurde soeben vergeben. Bitte wählen Sie einen anderen.");
    return go(3);
  }
  S.sendError = taken ? "Ihre Anfrage ist wahrscheinlich schon angekommen. Bitte rufen Sie kurz an: +43 664 2546078" : "Das hat nicht geklappt. Bitte noch einmal versuchen oder anrufen: +43 664 2546078";
  if (!res || res.status >= 500) unsure = when;
  sync();
  cur('[data-out="senderror"]')?.scrollIntoView({ block: "nearest" });
}
function ics() {
  const p2 = (x) => String(x).padStart(2, "0");
  const st = (d2) => `${d2.getFullYear()}${p2(d2.getMonth() + 1)}${p2(d2.getDate())}T${p2(d2.getHours())}${p2(d2.getMinutes())}00`;
  const d = duration();
  const a = new Date(S.dt.date || /* @__PURE__ */ new Date());
  if (S.dt.time) {
    const [h, m] = S.dt.time.split(":").map(Number);
    a.setHours(h, m, 0, 0);
  } else a.setHours(9, 0, 0, 0);
  const b = S.dt.multiDay ? new Date(S.dt.endDate || a) : new Date(a.getTime() + (d.durationMin || 60) * 6e4);
  if (S.dt.multiDay) b.setHours(16, 0, 0, 0);
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Elite Auto Aufbereitung//Termin//DE", "BEGIN:VEVENT", `DTSTART:${st(a)}`, `DTEND:${st(b)}`, `SUMMARY:Elité, ${S.items.map((i) => i.name).join(" + ")}`, `LOCATION:${S.mode === "mobil" ? S.contact.address : FACTS.studio[S.place] || ""}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n"))}`;
}
var refocus = (box) => ($("#file", box) || $('[data-act="rmphoto"]', box))?.focus({ preventScroll: true });
function wirePhotos() {
  const box = cur("#photos");
  if (!box) return;
  const drop = $("#drop", box);
  const input = $("#file", box);
  if (!drop || !input) return;
  const add = (files) => {
    const ok = [...files].filter((f) => f.type.startsWith("image/")).slice(0, MAX_PHOTOS - S.photos.length);
    if (!ok.length) {
      if (files.length) say("Diese Datei ist kein Bild.");
      return;
    }
    S.photos.push(...ok.map((f) => ({ url: URL.createObjectURL(f), file: f })));
    box.innerHTML = photos();
    wirePhotos();
    say(S.photos.length === 1 ? "Foto hinzugefügt." : `${S.photos.length} Fotos hinzugefügt.`);
    refocus(box);
  };
  input.addEventListener("change", () => add(input.files));
  drop.addEventListener("dragover", (e) => e.preventDefault());
  drop.addEventListener("drop", (e) => {
    e.preventDefault();
    add(e.dataTransfer.files);
  });
}
function act(name, d = {}) {
  const v = d.v;
  if (S.sending) return;
  if (V.act?.(name, d) === true) return;
  if (name === "pick" || name === "drop" || name === "add") {
    toggle(d.id);
    if (S.modal?.kind === "sum") openModal("sum");
    return;
  }
  if (name === "pickclose") {
    closeModal();
    toggle(d.id);
    return;
  }
  if (name === "info") return openModal("info", d.id);
  if (name === "sum") {
    if (S.items.length) openModal("sum");
    return;
  }
  if (name === "close") {
    closeModal();
    settle();
    return;
  }
  if (name === "swap") {
    const { best } = advice();
    if (best) {
      S.items = [...S.items.filter((i) => !best.replaces.includes(i.id)), itemById(best.pkg.id)];
      cartChanged();
      if (S.step === 3) paintDate();
      else sync();
      openModal("sum");
    }
    return;
  }
  if (name === "tab") {
    if (S.tab !== v) {
      const a = TABS.findIndex((t) => t.id === S.tab);
      const b = TABS.findIndex((t) => t.id === v);
      S.tab = v;
      document.body.dataset.tab = v;
      if (V.tab?.(b > a ? "fwd" : "back") !== true) swapCards(b > a ? "fwd" : "back");
      sync();
    }
    return;
  }
  if (name === "place") {
    S.hint = null;
    if (v === "mobil") {
      S.mode = "mobil";
      S.place = null;
    } else {
      S.mode = "studio";
      S.place = v;
    }
    cartChanged();
    dropTaken();
    sync();
    return auto();
  }
  if (name === "size") {
    S.hint = null;
    S.size = VEHICLE_SIZES.find((c) => c.id === v);
    sync();
    return auto();
  }
  if (name === "week") {
    const n = now();
    S.weekTouched = true;
    if (v === "prev") S.weekStart = addDays(S.weekStart, -7);
    else if (v === "next") S.weekStart = addDays(S.weekStart, 7);
    else {
      const f = availableDays(n, duration(), avail(), n).items.find((x) => x.kind === "day");
      if (f) S.weekStart = weekStartMonday(f.date);
    }
    return paintDate();
  }
  if (name === "openday") {
    S.openDay = d.d;
    if (S.dt.date && isoKey(S.dt.date) !== d.d) S.dt = { ...S.dt, date: null, time: null };
    return paintDate();
  }
  if (name === "slot") {
    S.calNote = null;
    S.hint = null;
    S.openDay = d.d;
    S.dt = { date: dateOf(d.d), time: d.t, multiDay: false, spanDays: null, endDate: null };
    return paintDate();
  }
  if (name === "day") {
    S.calNote = null;
    S.hint = null;
    const du = duration();
    const a = dateOf(d.d);
    const sp = workingSpan(a, du.spanDays);
    S.dt = { date: a, time: null, multiDay: true, spanDays: du.spanDays, endDate: sp[sp.length - 1] || a };
    return paintDate();
  }
  if (name === "rmphoto") {
    URL.revokeObjectURL(S.photos[+d.i].url);
    S.photos.splice(+d.i, 1);
    const box = cur("#photos");
    box.innerHTML = photos();
    wirePhotos();
    sync();
    return refocus(box);
  }
  if (name === "goto") return go(+v);
  if (name === "back") return back();
  if (name === "reloadcal") {
    CAL.failed = false;
    paintDate();
    return loadCalendar();
  }
  if (name === "next") {
    if (settle()) return;
    if (canLeave()) return S.step === 4 ? submit() : go(S.step + 1);
    S.touched = true;
    if (S.step !== 4) return say(MISSING[S.step]);
    const w = wrong();
    say(WHY[w] || MISSING[4], true);
    cur(`[data-f="${w}"] input`)?.focus({ preventScroll: true });
    cur(`[data-f="${w}"]`)?.scrollIntoView({ block: "nearest" });
  }
}
function swapCards(dir) {
  const old = $(".step:not(.is-out) .cards");
  if (!old) return paint("tab");
  const tmp = document.createElement("div");
  tmp.innerHTML = V.service();
  const neu = $(".cards", tmp);
  if (!neu) return paint("tab");
  neu.dataset.dir = dir;
  old.replaceWith(neu);
  V.after?.($(".step:not(.is-out)"), 0, "tab");
}
function wire() {
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (!el || el.disabled) return;
    const sel = keyOf(el);
    act(el.dataset.act, el.dataset);
    if (!el.isConnected && sel && !S.modal) document.querySelector(sel)?.focus({ preventScroll: true });
  });
  document.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches?.('[role="button"][data-act]')) {
      e.preventDefault();
      e.target.click();
    }
    if (e.key === "Escape" && S.modal) act("close");
    if (e.key === "Tab" && S.modal) {
      const f = $$(".modal button, .modal a", document);
      if (f.length) {
        const a = f[0];
        const b = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault();
          b.focus();
        } else if (!e.shiftKey && document.activeElement === b) {
          e.preventDefault();
          a.focus();
        }
      }
    }
  });
  document.addEventListener("input", (e) => {
    const k = e.target.dataset?.field;
    if (!k) return;
    S.contact[k] = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    if (S.touched && S.hint) {
      const w = wrong();
      S.hint = w ? WHY[w] : null;
    }
    sync();
  });
  addEventListener("resize", () => moveTab(document));
}
var keyOf = (el) => `[data-act="${el.dataset.act}"]${["id", "v", "d", "t", "i"].filter((k) => el.dataset[k] != null).map((k) => `[data-${k}="${CSS.escape(el.dataset[k])}"]`).join("")}`;
var toggleIn = (id) => {
  if (!sourceOf(id).cat) S.items = S.items.filter((i) => i.type !== "aio");
  S.items.push(itemById(id));
};
var started = false;
function start(version = {}) {
  V = Object.assign(Object.create(base), version);
  const old = history.state;
  at = typeof old?.i === "number" ? old.i : 0;
  let phone2 = null;
  if (!restore(old?.keep)) {
    const q = new URLSearchParams(location.search);
    if (q.get("service") === "mobil") S.mode = "mobil";
    for (const id of (q.get("leistung") || "").split(",").map((x) => x.trim()).filter(Boolean)) {
      const s = sourceOf(id);
      if (!s || !inSeason(s.pkg)) continue;
      S.tab = tabOf(id);
      if (s.pkg.phoneOnly) phone2 = id;
      else if (!has(id)) toggleIn(id);
    }
  }
  if (S.items.length) {
    const d = duration();
    lastShape = d.multiDay ? `m${d.spanDays}` : `s${d.durationMin}`;
  }
  if (old?.keep && old.bk === 4 && gap(4) < 0) S.step = 4;
  wire();
  history.replaceState({ ...old?.keep && { keep: old.keep }, bk: S.step, i: at }, "");
  trail[at] = S.step;
  started = true;
  V.shell?.();
  paint("none");
  if (phone2) openModal("phone", phone2);
  loadCalendar();
  setInterval(() => {
    if (S.items.length && cur("#cal") && document.visibilityState === "visible") loadCalendar();
  }, 3e4);
  document.fonts?.ready.then(() => moveTab(document));
}

// _booking/shell.js
function shell({ sum: sum2 = "what" } = {}) {
  const page = document.createElement("div");
  page.id = "page";
  page.innerHTML = `<header class="top"><a class="logo" href="${HOME}" aria-label="Elité, zur Startseite"></a>
      <nav aria-label="Schritte"><ol class="steps">${STEPS.map((s, i) => `<li><button type="button" data-act="goto" data-v="${i}">${s}</button></li>`).join("")}</ol></nav>
      <a class="call" href="tel:${FACTS.tel}" aria-label="Anrufen: +43 664 2546078">${icon.phone}</a></header>
    <main class="stage" id="stage"></main>
    <footer class="dock"><div class="legal"><a href="/impressum" target="_blank" rel="noopener">Impressum</a><a href="/datenschutz" target="_blank" rel="noopener">Datenschutz</a></div>
      <div class="bar"><div id="hint" role="status"></div><button class="round back" type="button" data-act="back" aria-label="Zurück" hidden>${icon.left}</button><button class="sum" type="button" data-act="sum"><span data-out="${sum2}"></span><b data-out="total"></b></button><button class="btn btn--main go" type="button" data-act="next"><span data-out="next">Weiter</span></button></div></footer>`;
  const m = document.createElement("div");
  m.id = "modal";
  document.body.append(page, m);
}

// _booking/count.js
var sum = { now: 0, to: null, raf: 0 };
function countTo(el, text) {
  const n = +(text.match(/\d[\d.]*/) || ["0"])[0].replace(/\./g, "");
  const at2 = (v) => {
    el.textContent = text.replace(/\d[\d.]*/, () => eur(v).replace(/[^\d.]/g, ""));
  };
  if (sum.to === text) {
    if (sum.raf) at2(Math.round(sum.now));
    else if (el.textContent !== text) el.textContent = text;
    return;
  }
  cancelAnimationFrame(sum.raf);
  sum.raf = 0;
  const first = sum.to === null;
  sum.to = text;
  const from = sum.now;
  if (first || reduced || from === n || document.hidden) {
    sum.now = n;
    el.textContent = text;
    return;
  }
  const t0 = performance.now();
  const step = (t) => {
    const k = Math.min(1, Math.max(0, (t - t0) / 620));
    if (k === 1 || !el.isConnected) {
      sum.raf = 0;
      sum.now = n;
      el.textContent = text;
      return;
    }
    sum.now = from + (n - from) * (1 - (1 - k) ** 4);
    at2(Math.round(sum.now));
    sum.raf = requestAnimationFrame(step);
  };
  at2(Math.round(from));
  sum.raf = requestAnimationFrame(step);
}

// _booking/sky.js
var FADE = ["a", "b", "c", "d", "e", "f"];
function makeSky({ mode = "fade", set = FADE, dust = 0, mist = false, parallax = 14, el = document.querySelector(".sky") } = {}) {
  const url = (n) => `url(assets/sky/${n}.webp)`;
  const layers = [];
  if (mode === "pano") {
    const l = add("sky-pano");
    l.style.backgroundImage = url("pano");
    layers.push(l);
  } else set.forEach((n, i) => {
    const l = add("sky-l");
    l.dataset.n = n;
    if (i === 0) l.style.backgroundImage = url(n);
    layers.push(l);
  });
  add("sky-tint");
  add("sky-vig");
  if (mist) {
    const m = document.createElement("div");
    m.className = "mist";
    m.setAttribute("aria-hidden", "true");
    m.style.backgroundImage = url("mist");
    el.after(m);
  }
  function add(c, tag = "div") {
    const d = document.createElement(tag);
    d.className = c;
    el.append(d);
    return d;
  }
  addEventListener("load", () => setTimeout(() => {
    if (mode === "fade") layers.forEach((l) => {
      var _a;
      (_a = l.style).backgroundImage || (_a.backgroundImage = url(l.dataset.n));
    });
  }, 400), { once: true });
  const fine = matchMedia("(hover:hover) and (pointer:fine)").matches;
  const dustOn = dust && !reduced ? makeDust(add("sky-dust", "canvas"), dust) : null;
  add("sky-grain");
  let px = 0;
  let py = 0;
  let x = 0;
  let y = 0;
  let last = 0;
  let t = 0;
  let pace = 1;
  let touched = performance.now();
  let run = false;
  const tick = (now2) => {
    if (document.hidden) {
      run = false;
      return;
    }
    if (now2 - last < 32) {
      requestAnimationFrame(tick);
      return;
    }
    const dt = Math.min(80, now2 - last) / 1e3;
    last = now2;
    const rest = now2 - touched > 2e4;
    pace += ((rest ? 0 : 1) - pace) * 0.04;
    if (rest && pace < 4e-3) {
      run = false;
      return;
    }
    t += dt * pace;
    x += (px - x) * 0.07;
    y += (py - y) * 0.07;
    if (!reduced) el.style.transform = `translate3d(${(x + Math.sin(t * 0.11) * 20).toFixed(2)}px,${(y + Math.sin(t * 0.083 + 1) * 11).toFixed(2)}px,0) scale(${(1.035 + Math.sin(t * 0.061) * 0.016).toFixed(4)})`;
    dustOn?.(dt * pace);
    requestAnimationFrame(tick);
  };
  const wake = () => {
    touched = performance.now();
    if (!run && !reduced && !document.hidden) {
      run = true;
      last = performance.now();
      requestAnimationFrame((n) => {
        last = n - 33;
        tick(n);
      });
    }
  };
  ["pointermove", "pointerdown", "keydown", "visibilitychange"].forEach((e) => document.addEventListener(e, wake, { passive: true }));
  wake();
  if (parallax && fine) addEventListener("pointermove", (e) => {
    px = (e.clientX / innerWidth - 0.5) * -parallax * 2;
    py = (e.clientY / innerHeight - 0.5) * -parallax * 1.4;
  }, { passive: true });
  return (step, dir = "none") => {
    wake();
    if (mode === "pano") {
      layers[0].style.setProperty("--at", Math.min(step, 5) / 5);
      return;
    }
    const i = Math.min(step, layers.length - 1);
    layers.forEach((l, k) => {
      var _a;
      if (k === i) (_a = l.style).backgroundImage || (_a.backgroundImage = url(l.dataset.n));
      const was = l.classList.contains("is-on");
      l.classList.toggle("is-on", k === i);
      l.classList.toggle("is-left", k !== i && (was ? dir !== "back" : k < i));
      l.classList.toggle("is-right", k !== i && !(was ? dir !== "back" : k < i));
    });
  };
}
function makeDust(cv, n) {
  const c = cv.getContext("2d");
  let W2;
  let H;
  const P = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), z: 0.25 + Math.random() * 0.75, a: Math.random() * 6.3, s: 0.4 + Math.random() }));
  const size = () => {
    const r = Math.min(devicePixelRatio || 1, 1.5);
    W2 = cv.width = innerWidth * r;
    H = cv.height = innerHeight * r;
  };
  size();
  addEventListener("resize", size);
  return (dt) => {
    c.clearRect(0, 0, W2, H);
    for (const p of P) {
      p.a += dt * 0.5 * p.s;
      p.x += (Math.sin(p.a) * 25e-4 + 35e-4 * p.z) * dt;
      p.y += (Math.cos(p.a * 0.8) * 3e-3 - 45e-4 * p.z) * dt;
      if (p.x > 1.02) p.x = -0.02;
      if (p.y < -0.02) p.y = 1.02;
      const r = (0.5 + p.z * p.z * 1.7) * (W2 / 1500);
      const lit = 0.25 + 0.75 * Math.exp(-(((p.x - 0.5) / 0.42) ** 2 + ((p.y - 0.42) / 0.36) ** 2));
      c.globalAlpha = lit * (0.18 + 0.5 * p.z) * (0.7 + 0.3 * Math.sin(p.a * 2));
      c.beginPath();
      c.arc(p.x * W2, p.y * H, r, 0, 6.3);
      c.fillStyle = "#fff";
      c.fill();
    }
  };
}

// _booking/cars.js
var M = 66;
var C = {
  kleinwagen: { l: 4.07, w: 0.32, a: 0.83, b: 3.38, top: [[0.02, 0.42], [0.04, 0.62], [0.18, 0.76], [0.62, 0.9], [0.98, 0.97], [1.32, 1.18], [1.72, 1.4], [2.25, 1.455], [2.9, 1.42], [3.45, 1.32], [3.72, 1.2], [3.93, 0.98], [4.03, 0.78], [4.05, 0.48]], glass: [[1.22, 0.98], [1.5, 1.17], [1.8, 1.335], [2.28, 1.375], [2.9, 1.345], [3.36, 1.24], [3.6, 1.04], [2.6, 1]] },
  kompakt: { l: 4.28, w: 0.33, a: 0.86, b: 3.48, top: [[0.02, 0.42], [0.04, 0.62], [0.2, 0.76], [0.7, 0.9], [1.12, 0.97], [1.5, 1.18], [1.95, 1.4], [2.5, 1.46], [3.15, 1.43], [3.75, 1.33], [4, 1.18], [4.16, 0.96], [4.24, 0.78], [4.26, 0.46]], glass: [[1.38, 0.98], [1.7, 1.18], [2.02, 1.335], [2.52, 1.38], [3.15, 1.35], [3.62, 1.25], [3.88, 1.05], [2.8, 1]] },
  mittelklasse: { l: 4.94, w: 0.345, a: 0.92, b: 3.84, top: [[0.02, 0.42], [0.05, 0.62], [0.24, 0.75], [0.85, 0.88], [1.42, 0.95], [1.86, 1.16], [2.34, 1.39], [2.86, 1.445], [3.36, 1.4], [3.86, 1.24], [4.24, 1.07], [4.66, 1.03], [4.84, 0.97], [4.9, 0.74], [4.91, 0.46]], glass: [[1.7, 0.97], [2.04, 1.16], [2.42, 1.325], [2.88, 1.37], [3.34, 1.325], [3.78, 1.18], [4.02, 1.05], [3.1, 0.99]] },
  suv: { l: 4.75, w: 0.37, a: 0.92, b: 3.76, top: [[0.02, 0.5], [0.04, 0.8], [0.2, 0.97], [0.72, 1.08], [1.22, 1.14], [1.58, 1.38], [1.96, 1.62], [2.6, 1.7], [3.4, 1.68], [4.1, 1.58], [4.38, 1.36], [4.58, 1.12], [4.7, 0.92], [4.72, 0.54]], glass: [[1.48, 1.15], [1.76, 1.38], [2.04, 1.555], [2.62, 1.615], [3.4, 1.595], [3.98, 1.5], [4.24, 1.24], [3, 1.17]] },
  gross: { l: 5.1, w: 0.36, a: 0.96, b: 4.06, top: [[0.02, 0.44], [0.05, 0.78], [0.18, 1.02], [0.56, 1.14], [0.86, 1.4], [1.2, 1.78], [1.58, 1.95], [2.4, 1.985], [3.6, 1.985], [4.6, 1.95], [4.94, 1.84], [5.03, 1.4], [5.07, 0.9], [5.07, 0.48]], glass: [[0.98, 1.2], [1.18, 1.5], [1.42, 1.76], [1.74, 1.82], [3.2, 1.83], [4.66, 1.79], [4.8, 1.62], [4.78, 1.26], [2.6, 1.22]] }
};
var W = 5.1 * M + 20;
function carArt2(id) {
  const c = C[id];
  const H = (Math.max(...c.top.map((p) => p[1])) + 0.07) * M + 12;
  const ox = (W - c.l * M) / 2;
  const X = (x) => (ox + x * M).toFixed(1);
  const Y = (y) => (H - 8 - y * M).toFixed(1);
  const g = `g-${id}`;
  const spline = (p, closed) => {
    const P = p.map(([x, y]) => [+X(x), +Y(y)]);
    const at2 = (i) => closed ? P[(i + P.length) % P.length] : P[Math.max(0, Math.min(P.length - 1, i))];
    let d = `M${P[0].join(" ")}`;
    const n = closed ? P.length : P.length - 1;
    for (let i = 0; i < n; i++) {
      const [a, b, e, f] = [at2(i - 1), at2(i), at2(i + 1), at2(i + 2)];
      const k = 0.16;
      d += `C${(b[0] + (e[0] - a[0]) * k).toFixed(1)} ${(b[1] + (e[1] - a[1]) * k).toFixed(1)} ${(e[0] - (f[0] - b[0]) * k).toFixed(1)} ${(e[1] - (f[1] - b[1]) * k).toFixed(1)} ${e[0]} ${e[1]}`;
    }
    return d + (closed ? "Z" : "");
  };
  const arch = c.w + 0.05;
  const sill = 0.23;
  const roof = spline(c.top);
  const under = `L${X(c.l - 0.06)} ${Y(0.3)}L${X(c.b + arch)} ${Y(sill + 0.03)}A${arch * M} ${arch * M} 0 0 0 ${X(c.b - arch)} ${Y(sill)}L${X(c.a + arch)} ${Y(sill)}A${arch * M} ${arch * M} 0 0 0 ${X(c.a - arch)} ${Y(sill + 0.03)}L${X(0.05)} ${Y(0.3)}Z`;
  const wheel = (x) => `<g><circle cx="${X(x)}" cy="${Y(c.w)}" r="${(c.w * M).toFixed(1)}" fill="#050506" stroke="#fff" stroke-opacity=".16" stroke-width=".7"/><circle cx="${X(x)}" cy="${Y(c.w)}" r="${(c.w * M * 0.66).toFixed(1)}" fill="#0f1012" stroke="#fff" stroke-opacity=".42" stroke-width=".7"/>${[0, 72, 144, 216, 288].map((r) => `<path d="M${X(x)} ${(+Y(c.w) - c.w * M * 0.12).toFixed(1)}V${(+Y(c.w) - c.w * M * 0.6).toFixed(1)}" stroke="#fff" stroke-opacity=".34" stroke-width="1.9" stroke-linecap="round" transform="rotate(${r} ${X(x)} ${Y(c.w)})"/>`).join("")}</g>`;
  const [n0, n1] = [c.top[1], c.top[2]];
  const t0 = c.top[c.top.length - 3];
  const t1 = c.top[c.top.length - 2];
  const sh = c.top[3][1];
  const pillar = (c.glass[1][0] + c.glass[5][0]) / 2 + 0.1;
  const gb = c.glass[7][1];
  return `<svg class="car-svg" viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" aria-hidden="true"><defs>
    <linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f5f6"/><stop offset=".36" stop-color="#b9bcc0"/><stop offset=".47" stop-color="#8b8f94"/><stop offset=".5" stop-color="#d9dbde"/><stop offset=".6" stop-color="#7d8186"/><stop offset=".8" stop-color="#2e3134"/><stop offset="1" stop-color="#0b0c0d"/></linearGradient>
    <linearGradient id="s-${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".28" stop-color="#fff"/><stop offset=".66" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity=".3"/></linearGradient>
    <linearGradient id="h-${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".4" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="q-${id}" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="#b9c0c8" stop-opacity=".55"/><stop offset=".42" stop-color="#3b4046"/><stop offset=".43" stop-color="#1b1d20"/><stop offset="1" stop-color="#0c0d0f"/></linearGradient>
    <radialGradient id="b-${id}"><stop offset="0" stop-color="#000" stop-opacity=".8"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="${W / 2}" cy="${H - 8}" rx="${(c.l * M * 0.54).toFixed(0)}" ry="7" fill="url(#b-${id})"/>
    <path d="${roof}${under}" fill="url(#${g})"/><path d="${spline(c.glass, true)}" fill="url(#q-${id})"/>
    <path d="M${X(pillar)} ${Y(c.glass[3][1])}L${X(pillar + 0.05)} ${Y(gb)}" stroke="#101113" stroke-width="3.4"/>
    <path d="${roof}" fill="none" stroke="url(#s-${id})" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M${X(c.l * 0.06)} ${Y(sh * 0.84)}C${X(c.l * 0.3)} ${Y(sh * 0.93)} ${X(c.l * 0.7)} ${Y(sh * 0.95)} ${X(c.l * 0.97)} ${Y(sh * 0.9)}" fill="none" stroke="url(#h-${id})" stroke-width="1.6"/>
    <path d="M${X(c.a + arch + 0.1)} ${Y(0.42)}L${X(c.b - arch - 0.1)} ${Y(0.45)}" stroke="url(#h-${id})" stroke-width="1" opacity=".7"/>
    <path d="M${X(n0[0] + 0.05)} ${Y(n1[1] - 0.05)}L${X(n1[0] + 0.2)} ${Y(n1[1] - 0.01)}" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M${X(t1[0] - 0.03)} ${Y(t0[1] - 0.06)}L${X(t1[0] - 0.26)} ${Y(t0[1] - 0.04)}" stroke="#ff4a3d" stroke-width="2.4" stroke-linecap="round" opacity=".9"/>
    ${wheel(c.a)}${wheel(c.b)}</svg>`;
}

// _booking/page.js
setCarArt(carArt2);
sayPlain();
var sky = makeSky({ mode: "fade", set: ["b", "b", "b", "b", "e", "f"], dust: 40, parallax: 14 });
var phone = matchMedia("(max-width:900px)");
var open = 0;
var shape = "";
var NAMES2 = ["Service", "Ort", "Auto", "Termin"];
var tile = (i, inner, extra = "") => `<section class="card tile tile--${i}" data-tile="${i}"><header class="tile-h"><h2><button type="button" data-act="fold" data-v="${i}"><span>${NAMES2[i]}</span><span data-ans="${i}"></span></button></h2>${extra}</header><div class="tile-b">${inner}</div></section>`;
var cell = (s) => `<div class="cell${s.img ? " has-pic" : ""}" ${pick(s.id)}>${pic(s)}${hit(s)}${markOf(s)}<span class="word">${esc(s.word)}</span><span class="line">${esc(s.line)}</span><span class="cell-f"><span class="price">${esc(s.price)}</span>${more(s)}</span></div>`;
var services = () => {
  const l = servicesOf(S.tab);
  return `<div class="cells ${l.length > 5 ? "cells--many" : ""}" data-n="${l.length}">${l.map(cell).join("")}</div>`;
};
var idle = () => {
  const d0 = /* @__PURE__ */ new Date();
  return `<div class="days is-idle" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => {
    const d = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i);
    return `<span class="day"><span class="day-d">${["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"][d.getDay()]}</span><span class="day-n">${d.getDate()}</span></span>`;
  }).join("")}</div><p class="note">Wählen Sie zuerst einen Service.</p>`;
};
var fresh = (dir = 1) => {
  const c = $(".tile--3 .cal");
  if (!c) return;
  c.style.setProperty("--from", `${dir * 46}px`);
  c.classList.remove("is-fresh");
  void c.offsetWidth;
  c.classList.add("is-fresh");
  clearTimeout(fresh.h);
  fresh.h = setTimeout(() => c.classList.remove("is-fresh"), 1e3);
};
var ready = () => [0, 2, 1, 3].find((i) => !canLeave(i)) ?? -1;
var answers = () => [itemsText(), placeText(), S.size ? CARS[S.size.id].word : "", whenText()];
function fold(i) {
  open = i;
  $$(".tile").forEach((t) => {
    const on = +t.dataset.tile === open;
    t.classList.toggle("is-open", on);
    const b = $(".tile-h h2 button", t);
    if (!b) return;
    b.disabled = !phone.matches;
    if (phone.matches) b.setAttribute("aria-expanded", String(on));
    else b.removeAttribute("aria-expanded");
  });
}
phone.addEventListener("change", () => {
  if (S.step === 0) {
    fold(open);
    sync();
  }
});
start({
  noAuto: true,
  shell() {
    shell();
    $(".bar").remove();
    $(".steps").parentElement.innerHTML = '<p class="page-t">Termin buchen</p>';
  },
  sky,
  service: () => `<h1 class="sr" tabindex="-1">Termin buchen</h1><div class="bento">
      ${tile(0, services(), tabs())}
      ${tile(2, `<div class="cells cells--car" data-n="5">${VEHICLE_SIZES.map((c) => `<button class="cell" type="button" data-act="size" data-v="${c.id}"><span class="car">${carArt2(c.id)}</span><span class="word">${CARS[c.id].word}</span><span class="line">${CARS[c.id].line}</span>${mark}</button>`).join("")}</div>`)}
      ${tile(1, `<div class="cells cells--place" data-n="3">${PLACES.map((p) => `<button class="cell has-pic" type="button" data-act="place" data-v="${p.v}">${pic(p)}${mark}<span class="word">${p.word}</span><span class="line">${p.v === "mobil" ? `Anfahrt + ${eur(MOBILE_SURCHARGE)}` : p.line}</span></button>`).join("")}</div>`)}
      ${tile(3, '<div class="cal" id="cal"></div>')}
      <section class="card tile tile--sum"><div class="sumline"><button type="button" data-act="sum" class="big"><span>Gesamt</span><b data-out="total"></b></button></div><button class="btn btn--main go" type="button" data-act="next">Weiter</button><div id="hint" role="status"></div></section></div>`,
  calendar: () => S.items.length ? calendar() : idle(),
  contact: () => `<h1 class="ask" tabindex="-1">Fast fertig.</h1><div class="talk"><div class="sheet sheet--form">${contactForm()}</div><div class="side">${receipt()}<button class="side-sum" type="button" data-act="sum"><span data-out="what"></span><b data-out="total"></b></button><div class="side-b"><button class="btn" type="button" data-act="back">Zurück</button><button class="btn btn--main go" type="button" data-act="next"><span data-out="next"></span></button><div id="hint" role="status"></div></div></div></div>`,
  tab() {
    const old = $(".tile--0 .cells");
    const d = document.createElement("div");
    d.innerHTML = services();
    old.replaceWith(d.firstElementChild);
    $(".tile--0 .cells").classList.add("is-in");
    return true;
  },
  after(el, step) {
    if (step === 0) {
      shape = "";
      sum.to = null;
      fold(Math.max(0, ready()));
    }
  },
  act(name, d) {
    if (name === "fold") {
      fold(+d.v);
      sync();
      return true;
    }
    if (name === "next" && S.step === 0) {
      const i = ready();
      if (i < 0) go(4);
      else {
        S.hint = MISSING[i];
        fold(i);
        const t = $(`.tile--${i}`);
        t.classList.remove("is-call");
        void t.offsetWidth;
        t.classList.add("is-call");
        sync();
        clearTimeout(act.h);
        act.h = setTimeout(() => {
          S.hint = null;
          sync();
        }, 2800);
      }
      return true;
    }
    if (name === "week" && S.step === 0) setTimeout(() => fresh(d.v === "prev" ? -1 : 1));
    if (phone.matches && S.step === 0 && !S.modal && ["place", "size", "slot", "day"].includes(name)) setTimeout(() => {
      const i = ready();
      if (i < 0) return;
      fold(i);
      sync();
      $(`.tile--${i} h2 button`)?.focus({ preventScroll: true });
    }, 520);
    return false;
  },
  sync(root) {
    if (S.step !== 0) return;
    const d = duration();
    const sig = `${S.items.length > 0}|${d.multiDay}|${d.spanDays}|${d.durationMin}|${S.mode}|${S.place}`;
    if (sig !== shape) {
      const opens = S.items.length > 0 && shape.startsWith("false");
      shape = sig;
      paintDate();
      if (opens) fresh();
      return;
    }
    answers().forEach((a, i) => {
      const el = $(`[data-ans="${i}"]`, root);
      if (el && el.textContent !== a) el.textContent = a;
      $(`.tile--${i}`, root)?.classList.toggle("is-done", canLeave(i));
    });
    $$(".cells", root).forEach((el) => el.classList.toggle("has-on", !!$(".is-on", el)));
    const go0 = $(".tile--sum .go", root);
    if (go0) {
      const ok = ready() < 0;
      go0.classList.toggle("is-ready", ok);
      go0.setAttribute("aria-disabled", String(!ok));
    }
    const o = $(".big b", root);
    if (o) {
      countTo(o, S.items.length ? totalText() : "0 €");
      const t = totals();
      $(".big span", root).textContent = t.onRequest ? "Gesamt, plus Aufpreis" : S.size && t.anySized ? `Gesamt für ${CARS[S.size.id].word}` : "Gesamt";
    }
  }
});
var early = () => Object.values(WORDS).forEach((w) => {
  if (w.img) new Image().src = PHOTO(w.img);
});
addEventListener("load", () => setTimeout(early, 900));
if (document.readyState === "complete") setTimeout(early, 900);
