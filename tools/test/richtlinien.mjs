// Richtlinien-Fundstellen: node tools/test/richtlinien.mjs ../paragraf-inhalte/{ao,ust,est,bilr,bdg}.json
// Ziel: mindestens 99 % der Fundstellen verlinkt; Absatz, Nummer oder Stichwort im Text vorhanden. Exit 1 bei Fehler.
import { readFileSync } from 'node:fs';
import * as R from '../../js/richtlinien.js';
const lies = (p) => JSON.parse(readFileSync(p, 'utf8')), Z = new URL('../../content/richtlinien/', import.meta.url);
const I = lies(new URL('index.json', Z)).werke; R.setRili(I);
const src = readFileSync(new URL('../../js/gesetz.js', import.meta.url), 'utf8');
const { rziel } = await import(`data:text/javascript,${encodeURIComponent(src.slice(src.indexOf('const HOCH')))}`);
const L = Object.fromEntries(I.map((g) => [g.k, new Map(lies(new URL(`${g.k.toLowerCase()}.json`, Z)).p.map((x) => [x.n, x]))]));
let falsch = 0;
const soll = (t, erw, norm = '') => { const ist = R.rcites(t, { wahl: R.rwahl(norm) }).map((c) => [c.k, c.n, c.abs || '', c.nr || '', c.wort || ''].join('|')).join(' '); if (ist !== erw) { falsch++; console.log('FALSCH', t, '\n  ist ', ist, '\n  soll', erw); } };
soll('R 7.4 Abs. 2 EStR', 'EStR|R 7.4|2||');
soll('H 7.3 „Kaufpreisaufteilung“ EStH', 'EStR|H 7.3|||Kaufpreisaufteilung');
soll('R 4.2 Abs. 3 EStR', 'EStR|R 4.2 (3)|3||');
soll('R 8.5 KStR, H 8.5 KStH', 'KStR|R 8.5||| KStR|H 8.5|||');
soll('H 4.3 Abs. 3 EStH', 'EStR|H 4.3 (2–4)|3||'); soll('H 33.2 EStH', 'EStR|H 33.1–33.4|||'); soll('Abschn. 4.12.1 Abs. 2 UStAE', 'UStAE|4.12.1|2||');
soll('AEAO zu § 122 Nr. 2.12', 'AEAO|122||2.12|');
soll('Abschn. 3.12 Abs. 1 UStAE', 'UStAE|3.12|1||');
soll('BFH vom 20.01.2016, VI R 14/15', ''); soll('IX R 7.4', ''); soll('Forderung von R 20.000 €', '', '§ 6 EStG');
soll('(R 5.7 Abs. 7)', 'EStR|R 5.7 (7)|7||', '§ 6 EStG; § 255 HGB'); soll('(R 8.5)', 'KStR|R 8.5|||', '§ 8 KStG'); soll('R 7.1', '');
let n = 0, ok = 0; const rest = [], ohne = [];
const pruef = (id, t, norm) => {
  if (!t) return; const o = { wahl: R.rwahl(norm) }, c = R.rcites(t, o), a = R.rcites(t, { ...o, alle: true });
  for (const m of t.matchAll(/(?<![A-Za-zÄÖÜ\d.])(?:[RH]\s?\d+[a-z]?\.\d+[a-z]?(?!\d)|[RH]\s\d+[a-z]?(?=[^.\d]*?(?:EStR|EStH|LStR|KStR))|AEAO\szu\s§\s?\d+|Abschn\.\s?\d+[a-z]?\.\d+)/g)) { if (/([IVX]|von)\s$/.test(t.slice(Math.max(0, m.index - 4), m.index))) continue; n++; if (c.some((x) => x.start <= m.index && x.end > m.index)) ok++; else rest.push(`${id} ${t.slice(Math.max(0, m.index - 15), m.index + 45).replace(/\n/g, ' ')} [${norm}]${a.some((x) => x.start <= m.index && x.end > m.index) ? ' (Abschnitt fehlt)' : ''}`); }
  for (const x of c) { const s = L[x.k].get(x.n); if (!s) { falsch++; console.log('ins Leere', id, x.k, x.n); continue; }
    if (x.abs || x.nr || x.wort) { const g = [...L[x.k].values()].filter((y) => y.n === x.n || y.n.startsWith(`${x.n.replace(/ \(.*$/, '')} (`)); if (rziel(s.a, x).hit == null && !rziel(s.a, x).ganz && !(x.wort && g.some((y) => rziel(y.a, x).hit != null))) ohne.push(`${id} ${x.text} → ${x.k} ${x.n}`); } }
};
for (const f of process.argv.slice(2)) {
  const d = lies(f); if (!d.cards) continue;
  for (const x of d.cards) for (const t of [x.front, x.back, x.norm]) pruef(x.id, t, x.norm);
  for (const x of d.questions) for (const t of [x.norm, x.sachverhalt, x.frage, x.erklaerung, ...(x.optionen || []).flatMap((o) => [o.text, o.warum])]) pruef(x.id, t, x.norm);
  for (const s of d.schemas) { const alle = s.schritte.map((y) => y.norm || '').join('; '); for (const y of s.schritte) for (const t of [y.norm, y.detail, y.falle]) pruef(s.id, t, /\b(EStG|KStG|GewStG|\w*St[RH])\b/.test(y.norm || '') ? y.norm : alle); for (const h of s.hinweise || []) pruef(s.id, h, alle); }
}
if (process.env.REST) console.log(rest.join('\n'), '\n--- Stelle nicht gefunden, öffnet den Abschnitt am Anfang\n' + ohne.join('\n'));
const q = n ? ok / n : 1; console.log(`Falsch: ${falsch}; verlinkt ${ok} von ${n} (${(q * 100).toFixed(1)} %); genaue Stelle nicht gefunden: ${ohne.length}`);
process.exit(falsch || q < 0.99 ? 1 : 0);
