// Lernplan: rechnet aus Terminen, Phasen und Wochenstunden aus, was heute dran ist. Ohne DOM.
import { progress, commit, today, device, saveDevice, saveLocal } from './store.js';

export const STANDARD = { hauptstudium: '2027-02-01', pruefung: '2027-08-01', kartenBis: '2027-05-31', praxis: 5, theorie: 10, phasen: [], faelleLern: 1, faelleKlausur: 3, auto: true, vorlaeufig: true };
export const plan = () => ({ ...STANDARD, ...(progress.plan || {}) });
export function setPlan(neu) { progress.plan = { ...plan(), ...neu, t: Date.now() }; commit(); }

/* ---- Datum: Rechnen mit 'JJJJ-MM-TT', mittags, damit die Zeitumstellung nichts verschiebt ---- */
export const datum = (iso) => new Date(`${iso}T12:00:00`);
export const plus = (iso, n) => { const d = datum(iso); d.setDate(d.getDate() + n); return today(d); };
export const tage = (a, b) => Math.round((datum(b) - datum(a)) / 864e5);
export const montag = (iso) => plus(iso, -((datum(iso).getDay() + 6) % 7));

/* ---- Phasen ---- */
export const artAm = (iso, p = plan()) => p.phasen.find((x) => x.von <= iso && iso <= x.bis)?.art || (iso >= p.hauptstudium ? 'theorie' : 'praxis'); // ohne Eintrag: bis zum Hauptstudium Praxis, danach Theorie
const std = (iso, p) => (artAm(iso, p) === 'theorie' ? p.theorie : p.praxis) / 7;
export const abschnitt = (iso = today(), p = plan()) => (iso > p.pruefung ? 'vorbei' : iso < p.hauptstudium ? 'fit' : iso <= p.kartenBis ? 'karten' : 'klausur');

export function pruefePlan(p) {
  if (!p.pruefung || !p.kartenBis || !p.hauptstudium) return 'Bitte alle drei Termine eintragen';
  if (p.hauptstudium > p.kartenBis) return 'Das Hauptstudium muss vor dem Kartenziel beginnen';
  if (p.kartenBis >= p.pruefung) return 'Die Karten müssen vor der Prüfung fertig sein';
  const s = [...p.phasen].sort((a, b) => (a.von < b.von ? -1 : 1));
  for (let i = 0; i < s.length; i++) {
    if (!s[i].von || !s[i].bis) return 'Bitte Beginn und Ende des Zeitraums eintragen';
    if (s[i].bis < s[i].von) return 'Das Ende liegt vor dem Beginn';
    if (i && s[i].von <= s[i - 1].bis) return 'Zeiträume überschneiden sich';
  }
  return null;
}

const puffer = (n) => Math.min(14, Math.max(Math.floor(n * 0.1), Math.min(3, Math.floor(n / 2))));
// Neue Karten für einen Tag: Rest nach Lernstunden auf die verbleibenden Tage verteilt.
// offen = noch nie gesehen (ohne heute), schon = heute bereits neu gelernt
export function neueAm(offen, schon = 0, iso = today(), p = plan()) {
  const n = offen + schon; if (!n) return 0;
  if (iso > p.pruefung) return 0;
  const max = Math.min(n, hoechstens(iso, p));
  if (iso > p.kartenBis) return Math.min(max, Math.ceil(n / 14)); // Nachzügler zügig nachholen
  // Mit Puffer planen (10 %, 3 bis 14 Tage), damit freie Tage das Ziel nicht gefährden
  const ende = plus(p.kartenBis, -puffer(tage(iso, p.kartenBis)));
  let summe = 0; for (let d = iso; d <= ende; d = plus(d, 1)) summe += std(d, p);
  return summe ? Math.min(max, Math.ceil((n * std(iso, p)) / summe - 1e-9)) : max;
}
// Mehr neue Karten als das passt neben Wiederholungen und Fällen nicht in die Lernzeit (2,5 Minuten je neue Karte)
export const hoechstens = (iso, p = plan()) => Math.max(1, Math.round(std(iso, p) * 60 / 2.5));
// Tagesmenge insgesamt: bis zum Hauptstudium muss zusätzlich das Grundgerüst (Stufe 1) fertig werden
export function tagesmenge({ offen, schon = 0, basis = 0, basisSchon = 0 }, iso = today(), p = plan()) {
  const alle = neueAm(offen, schon, iso, p);
  if (iso >= p.hauptstudium) return alle;
  return Math.max(alle, neueAm(basis, basisSchon, iso, { ...p, kartenBis: plus(p.hauptstudium, -1) }) + (schon - basisSchon));
}
// Wie viele bleiben übrig, wenn jeden Tag die volle Menge gelernt wird?
export function uebrig(n, bis, iso = today(), p = plan()) { let o = n; for (let d = iso; d <= bis && o > 0; d = plus(d, 1)) o -= neueAm(o, 0, d, { ...p, kartenBis: bis }); return Math.max(0, o); }

/* ---- Wochenziel in Sekunden Lernzeit ---- */
export function wochenziel(iso = today(), p = plan()) { const m = montag(iso); let s = 0; for (let i = 0; i < 7; i++) s += std(plus(m, i), p); return Math.round(s * 2) / 2 * 3600; }
export const zeitAm = (iso) => Object.values(progress.zeit[iso] || {}).reduce((a, b) => a + b, 0);
export function wochenzeit(iso = today()) { const m = montag(iso); let s = 0; for (let i = 0; i < 7; i++) s += zeitAm(plus(m, i)); return s; }
export const wochen = (n = 8) => [...Array(n)].map((_, i) => { const m = montag(plus(today(), -7 * (n - 1 - i))); return { m, zeit: wochenzeit(m), ziel: wochenziel(m) }; });
export function wochenFolge() { // laufende Woche zählt mit, sobald sie geschafft ist
  let k = 0; const ok = (m) => wochenziel(m) > 0 && wochenzeit(m) >= wochenziel(m); let m = montag(today());
  if (ok(m)) k++; for (m = plus(m, -7); ok(m) && k < 200; m = plus(m, -7)) k++;
  return k;
}
// Geschriebene Fälle und Klausurrunden dieser Woche
export function faelleWoche() {
  const ab = datum(montag(today())).setHours(0, 0, 0, 0), p = plan();
  const n = Object.values(progress.faelle).reduce((s, f) => s + (f.versuche || []).filter((v) => v.t >= ab).length, 0) + progress.exams.filter((e) => e.mode === 'klausur' && e.t >= ab).length;
  return { n, ziel: abschnitt() === 'klausur' ? p.faelleKlausur : abschnitt() === 'vorbei' ? 0 : p.faelleLern };
}

/* ---- Lernzeit messen: nur sichtbar, auf Lernseiten und bei Eingaben in den letzten zwei Minuten ---- */
const dev = () => { if (!device.id) { device.id = Math.random().toString(36).slice(2, 8); saveDevice(); } return device.id; };
export function addZeit(sek, art = '') { const d = (progress.zeit[today()] ||= {}), k = dev() + art; d[k] = Math.max(0, (d[k] || 0) + sek); }
export const vonHand = () => progress.zeit[today()]?.[`${dev()}+`] || 0;
export function setVonHand(sek) { (progress.zeit[today()] ||= {})[`${dev()}+`] = sek; commit(); }
const PAUSE = 120000, KEINE = /^#\/(heute|einstellungen|plan|marken)?(\/|$)/;
export function startZeit(aktiv) {
  let last = 0, tick = Date.now(), offen = 0;
  const da = () => { last = Date.now(); };
  ['pointerdown', 'keydown', 'input', 'scroll'].forEach((e) => window.addEventListener(e, da, { passive: true, capture: true }));
  const messen = () => {
    const now = Date.now(), dt = Math.min(20, (now - tick) / 1000); tick = now;
    if (!aktiv() || document.visibilityState !== 'visible' || now - last > PAUSE || !location.hash || KEINE.test(location.hash)) return;
    addZeit(Math.round(dt)); offen += dt; if (offen >= 60) { offen = 0; saveLocal(); }
  };
  setInterval(messen, 10000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && aktiv()) { offen = 0; saveLocal(); } });
}
