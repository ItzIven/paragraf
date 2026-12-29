// Lernplan: rechnet aus Terminen, Phasen und Wochenstunden aus, was heute dran ist. Ohne DOM.
import { progress, commit, today, device, saveDevice, saveLocal } from './store.js';

export const STANDARD = { pruefung: '2027-08-01', kartenBis: '2027-05-31', praxis: 5, theorie: 10, phasen: [], faelleLern: 1, faelleKlausur: 3, auto: true, vorlaeufig: true };
export const plan = () => ({ ...STANDARD, ...(progress.plan || {}) });
export function setPlan(neu) { progress.plan = { ...plan(), ...neu, t: Date.now() }; commit(); }

/* ---- Datum: Rechnen mit 'JJJJ-MM-TT', mittags, damit die Zeitumstellung nichts verschiebt ---- */
export const datum = (iso) => new Date(`${iso}T12:00:00`);
export const plus = (iso, n) => { const d = datum(iso); d.setDate(d.getDate() + n); return today(d); };
export const tage = (a, b) => Math.round((datum(b) - datum(a)) / 864e5);
export const montag = (iso) => plus(iso, -((datum(iso).getDay() + 6) % 7));

/* ---- Phasen ---- */
export const artAm = (iso, p = plan()) => p.phasen.find((x) => x.von <= iso && iso <= x.bis)?.art || 'praxis'; // ohne Eintrag gilt Praxis
const std = (iso, p) => (artAm(iso, p) === 'theorie' ? p.theorie : p.praxis) / 7;
export const abschnitt = (iso = today(), p = plan()) => (iso > p.pruefung ? 'vorbei' : iso <= p.kartenBis ? 'karten' : 'klausur');

export function pruefePlan(p) {
  if (!p.pruefung || !p.kartenBis) return 'Bitte beide Termine eintragen';
  if (p.kartenBis >= p.pruefung) return 'Die Karten müssen vor der Prüfung fertig sein';
  const s = [...p.phasen].sort((a, b) => (a.von < b.von ? -1 : 1));
  for (let i = 0; i < s.length; i++) {
    if (!s[i].von || !s[i].bis) return 'Bitte Beginn und Ende des Zeitraums eintragen';
    if (s[i].bis < s[i].von) return 'Das Ende liegt vor dem Beginn';
    if (i && s[i].von <= s[i - 1].bis) return 'Zeiträume überschneiden sich';
  }
  return null;
}

// Neue Karten für einen Tag: Rest nach Lernstunden auf die verbleibenden Tage verteilt.
// offen = noch nie gesehen (ohne heute), schon = heute bereits neu gelernt
export function neueAm(offen, schon = 0, iso = today(), p = plan()) {
  const n = offen + schon; if (!n) return 0;
  if (iso > p.pruefung) return 0;
  if (iso > p.kartenBis) return Math.ceil(n / 14); // Nachzügler zügig nachholen
  let summe = 0; for (let d = iso; d <= p.kartenBis; d = plus(d, 1)) summe += std(d, p);
  return summe ? Math.min(n, Math.ceil((n * std(iso, p)) / summe - 1e-9)) : n;
}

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
  return { n, ziel: abschnitt() === 'klausur' ? p.faelleKlausur : abschnitt() === 'karten' ? p.faelleLern : 0 };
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
