// Falltrainer: Fälle laden, Lücken prüfen, vergessene Punkte wiederholen. Ohne DOM, damit es sich testen lässt.
import { CONFIG } from './config.js';
import { progress, commit, today, activeProfile } from './store.js';
import { raw } from './content.js';

let eigene = [];
export async function loadFaelle() {
  for (const url of CONFIG.faelle) {
    try { eigene.push(...(await fetch(url).then((r) => r.json())).faelle); } catch { /* offline ohne Cache */ }
  }
}
// Öffentliche eigene Fälle und (später) geschützte Fälle aus den Inhaltspaketen
export const alleFaelle = () => [...eigene, ...(raw.faelle || [])];
export const fallById = (id) => alleFaelle().find((f) => f.id === id);

export const ARTEN = { geprueft: 'Geprüft', abgegrenzt: 'Negativ abgegrenzt', ergebnis: 'Ergebnis' };

/* ---- Lückentext: {{Lösung|auch richtig}} ---- */
export const LUECKE = /\{\{(.+?)\}\}/g;
export const ohneLuecken = (t) => t.replace(LUECKE, (_, a) => a.split('|')[0]);
export const loesungen = (t) => [...t.matchAll(LUECKE)].map((m) => m[1].split('|'));
const norm = (s) => String(s).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
  .replace(/[–—]/g, '-').replace(/€|euro/g, '').replace(/\b0(\d)\./g, '$1.').replace(/\s*\.\s*(?=\d)/g, '.').replace(/\s+/g, ' ').replace(/^[\s„“"']+|[\s.,;:„“"']+$/g, '');
function abstand(a, b) { // Levenshtein, für kleine Tippfehler
  let v = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const w = [i]; for (let j = 1; j <= b.length; j++) w[j] = Math.min(v[j] + 1, w[j - 1] + 1, v[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); v = w; }
  return v[b.length];
}
export function passt(eingabe, erlaubt) {
  const e = norm(eingabe); if (!e) return false;
  return erlaubt.some((x) => {
    const s = norm(x); if (e === s) return true;
    if (/\d/.test(s)) return false;               // Zahlen und Daten müssen genau stimmen
    return s.length >= 7 && abstand(e, s) <= 1;    // ein Tippfehler bei längeren Wörtern
  });
}

/* ---- Paragrafen in eigenen Notizen und Texten finden ---- */
export function paragrafen(text) {
  const out = new Set(), t = String(text);
  for (const m of t.matchAll(/§§?\s*(\d{1,4}\s?[a-z]?)(?![a-z\d.])((?:\s*(?:,|und|bis|-|–|\/)\s*§?\s*\d{1,4}[a-z]?(?![a-z\d.]))*)/g)) {
    out.add(m[1].replace(/\s/g, '')); for (const x of m[2].matchAll(/\d{1,4}[a-z]?/g)) out.add(x[0]);
  }
  for (const m of t.matchAll(/(?:^|[\n,;])\s*(?:[-•*]\s*)?(\d{1,4}[a-z]?)(?=\s*(?:$|[\n,;]|(?:I{1,3}|IV|V|Abs|Nr|AO|BGB|EStG)\b))/g)) out.add(m[1]);
  return out;
}
export const parasDesPunkts = (p) => [...paragrafen(p.norm)];
export const normenDesFalls = (f) => [...new Set(f.punkte.flatMap(parasDesPunkts))];

/* ---- Lernstand ---- */
const STUFEN = [1, 3, 7, 14, 30, 60]; // Tage bis zur nächsten Wiederholung
const plus = (tage) => { const d = new Date(); d.setDate(d.getDate() + tage); return today(d); };
export const stand = (id) => progress.faelle[id] || {};
const setze = (id, neu) => { progress.faelle[id] = { ...stand(id), ...neu, t: Date.now() }; };
const zaehle = (n = 1) => { progress.days[today()] = (progress.days[today()] || 0) + n; };

export function punktVergessen(fid, pid) {
  const k = `${fid}:${pid}`, a = progress.punkte[k];
  progress.punkte[k] = { reps: 0, miss: (a?.miss || 0) + 1, due: today(), t: Date.now() };
}
export function punktGewusst(fid, pid) {
  const k = `${fid}:${pid}`, a = progress.punkte[k]; if (!a) return; // nur schon einmal vergessene Punkte werden geplant
  const reps = a.reps + 1;
  progress.punkte[k] = { ...a, reps, due: plus(STUFEN[Math.min(reps, STUFEN.length) - 1]), t: Date.now() };
}
export function antwortWiederholung(fid, pid, ok) { (ok ? punktGewusst : punktVergessen)(fid, pid); zaehle(); commit(); }

export function offenePunkte({ alle = false } = {}) {
  const heute = today(), out = [];
  for (const [k, v] of Object.entries(progress.punkte)) {
    const i = k.lastIndexOf(':'), f = fallById(k.slice(0, i)), p = f?.punkte.find((x) => x.id === k.slice(i + 1));
    if (p && (alle || v.due <= heute)) out.push({ f, p, v });
  }
  return out.sort((a, b) => (a.v.due < b.v.due ? -1 : a.v.due > b.v.due ? 1 : b.v.miss - a.v.miss));
}

export function gelesen(f) { if (!stand(f.id).gelesen) { setze(f.id, { gelesen: Date.now() }); commit(); } }
export function lueckenFertig(f, falsch, richtig, n) {
  f.punkte.forEach((p) => { if (falsch.has(p.id)) punktVergessen(f.id, p.id); });
  setze(f.id, { luecken: { r: richtig, n, t: Date.now() } }); zaehle(); commit();
}
export function versuchFertig(f, ok, { sek = null } = {}) {
  f.punkte.forEach((p) => (ok.has(p.id) ? punktGewusst : punktVergessen)(f.id, p.id));
  const v = { t: Date.now(), ok: f.punkte.filter((p) => ok.has(p.id)).map((p) => p.id), n: f.punkte.length, sek };
  setze(f.id, { versuche: [...(stand(f.id).versuche || []), v].slice(-20) }); zaehle(); commit();
  return v;
}
// Quote je Art über den jeweils letzten Versuch aller Fälle
export function quoten() {
  const q = Object.fromEntries(Object.keys(ARTEN).map((a) => [a, { ok: 0, n: 0 }]));
  for (const f of alleFaelle()) {
    const v = stand(f.id).versuche?.at(-1); if (!v) continue;
    for (const p of f.punkte) { q[p.art].n++; if (v.ok.includes(p.id)) q[p.art].ok++; }
  }
  return q;
}

/* ---- Entwurf: nur auf diesem Gerät, damit der Sync klein bleibt ---- */
const eKey = (id) => `paragraf.entwurf.${activeProfile()?.id}.${id}`;
export const entwurf = (id) => { try { return JSON.parse(localStorage.getItem(eKey(id))) || null; } catch { return null; } };
export function speichereEntwurf(id, e) { try { localStorage.setItem(eKey(id), JSON.stringify(e)); return true; } catch { return false; } }
export const loescheEntwurf = (id) => localStorage.removeItem(eKey(id));
