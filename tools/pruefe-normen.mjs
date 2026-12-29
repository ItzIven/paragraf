// Prüft, ob die Normangaben in Inhaltsdateien im Gesetz vorhanden sind (Paragraf, Absatz, Nummer) und nicht weggefallen.
// Aufruf: node tools/pruefe-normen.mjs ../paragraf-inhalte/*.json
import { readFileSync } from 'node:fs';
import { setLaws, refs, label } from '../js/normen.js';
const lies = (p) => JSON.parse(readFileSync(p, 'utf8')), Z = new URL('../content/gesetze/', import.meta.url);
const I = lies(new URL('index.json', Z)).gesetze; setLaws(I);
const src = readFileSync(new URL('../js/gesetz.js', import.meta.url), 'utf8');
const { ziel } = await import(`data:text/javascript,${encodeURIComponent(src.slice(src.indexOf('const HOCH')))}`);
const L = Object.fromEntries(I.map((g) => [g.k, new Map(lies(new URL(`${g.k.toLowerCase()}.json`, Z)).p.filter((x) => x.n).map((x) => [x.n, x]))]));
let n = 0, bad = 0;
for (const f of process.argv.slice(2)) {
  let d = lies(f);
  if (d.faelle) d = { cards: d.faelle.flatMap((x) => [...x.punkte.map((p) => ({ id: `${x.id}:${p.id}`, norm: p.norm })), ...x.loesung.filter((l) => l.t).map((l) => ({ id: `${x.id}:${l.p}`, norm: l.t }))]), questions: [], schemas: [] };
  if (!d.cards) continue;
  for (const x of [...d.cards, ...d.questions, ...d.schemas.flatMap((s) => s.schritte.map((y) => ({ ...y, id: s.id })))]) for (const c of refs([x.norm])) {
    n++; const p = L[c.k].get(c.n), z = ziel(p.a, c), zeile = p.a[z.hit] || '';
    if (/weggefallen/.test(p.t) || (c.abs && z.hit == null) || (c.nr && !c.bst && !c.nsatz && !new RegExp(`^\\t${c.nr}\\.`).test(zeile)) || /^\(?\d+[a-z]?[).]\s\(weggefallen\)/.test(zeile.trim())) { bad++; console.log(x.id, label(c)); }
  }
}
console.log(`${n} Normangaben geprüft, ${bad} auffällig`); process.exit(bad ? 1 : 0);
