// Abdeckung der Paragrafen-Links: node tools/test/normlinks.mjs ../paragraf-inhalte/*.json
// Ziel: mindestens 99 % der Fundstellen aus mitgelieferten Gesetzen sind verlinkt, Beispiele zeigen auf die richtige Stelle.
import { readFileSync } from 'node:fs';
import * as N from '../../js/normen.js';
const lies = (p) => JSON.parse(readFileSync(p, 'utf8'));
N.setLaws(lies(new URL('../../content/gesetze/index.json', import.meta.url)).gesetze);
let fehler = 0;
const soll = (text, opt, erw) => { const ist = N.cites(text, opt).map(N.refStr).join(' '); if (ist !== erw) { fehler++; console.log('FALSCH', text, '\n  ist ', ist, '\n  soll', erw); } };
soll('§ 238 Abs. 1 S. 2, Abs. 1a, Abs. 2 AO', { strict: true }, 'AO|238|1|2||| AO|238|1a|||| AO|238|2||||');
soll('§ 9 Abs. 1 Satz 3 Nr. 4, Nr. 5 EStG', { strict: true }, 'EStG|9|1|3|4|| EStG|9|1|3|5||');
soll('nach § 4 Nr. 1 Buchst. b i. V. m. § 6a UStG', {}, 'UStG|4|||1|b| UStG|6a|||||');
soll('§ 361 Abs. 2', { wahl: N.wahl('§ 149 AO; § 25 EStG') }, 'AO|361|2||||');
soll('§ 10', { wahl: N.wahl('§ 149 AO; § 25 EStG') }, '');           // beide Gesetze haben § 10: kein Link
soll('AEAO zu § 122 AO', {}, '');
soll('§ 15 StGB und § 370 AO', {}, 'AO|370|||||');
soll('§ 4 BpO', { wahl: N.wahl('§ 193 AO') }, '');
soll('§ 173 AO a. F.', {}, '');
soll('§ 149 Abs. 1 Satz 1 i. V. m. § 25 Abs. 3 EStG', { wahl: N.wahl('§ 149 Abs. 1 AO; § 25 Abs. 3 EStG') }, 'AO|149|1|1||| EStG|25|3||||');
soll('§ 7 Abs. 2 i. V. m. § 124 HGB', { wahl: N.wahl('§ 7 PartGG; § 107 HGB') }, 'PartGG|7|2|||| HGB|124|||||');
if (N.normCites('§ 240 Abs. 3; § 224 Abs. 2 AO').length !== 2) { fehler++; console.log('FALSCH: Gesetz am Ende'); }
if (N.linkify('§ 173 Abs. 1 AO').match(/<button/g)?.length !== 1 || !/zpo\/__866/.test(N.linkify('§ 866 ZPO', { ext: true }))) { fehler++; console.log('FALSCH: linkify'); }
const FREMD = /AEAO\s(zu\s)?$/, rest = []; let n = 0, ok = 0;
const pruef = (id, t, opt) => {
  if (!t) return; const c = N.cites(t, { ...opt, ext: true });
  for (const m of t.matchAll(/§§?\s?\d+[a-z]?/g)) {
    if (FREMD.test(t.slice(Math.max(0, m.index - 12), m.index)) || /^[^;§]{0,40}\s(BpO|BMG|SGB|SvEV|EGAO|DrittelbG|StBerG|OWiG|VwZG|PartGmbB|EUStBV|GwG)/.test(t.slice(m.index))) continue;
    n++; if (c.some((x) => x.start <= m.index && x.end > m.index)) ok++; else rest.push(`${id} ${t.slice(Math.max(0, m.index - 20), m.index + 40).replace(/\n/g, ' ')}`);
  }
};
for (const f of process.argv.slice(2)) {
  const d = lies(f); if (!d.cards) continue;
  const norm = (x) => pruef(x.id, x.norm, { strict: true, law: N.onlyLaw(x.norm) });
  for (const x of d.cards) { const o = { wahl: N.wahl(x.norm) }; norm(x); pruef(x.id, x.front, o); pruef(x.id, x.back, o); }
  for (const x of d.questions) { const o = { wahl: N.wahl(x.norm) }; norm(x); for (const t of [x.sachverhalt, x.frage, x.erklaerung, ...(x.optionen || []).flatMap((y) => [y.text, y.warum])]) pruef(x.id, t, o); }
  for (const s of d.schemas) { const alle = s.schritte.map((x) => x.norm || '').join('; '); for (const x of s.schritte) { const o = { wahl: N.wahl(N.onlyLaw(x.norm) ? x.norm : alle) }; for (const t of [x.norm, x.detail, x.falle]) pruef(s.id, t, o); } for (const h of s.hinweise || []) pruef(s.id, h, { wahl: N.wahl(alle) }); }
}
const q = n ? ok / n : 1; if (process.env.REST) console.log(rest.join('\n'));
console.log(`Beispiele falsch: ${fehler}; verlinkt ${ok} von ${n} (${(q * 100).toFixed(2)} %)`);
process.exit(fehler || q < 0.99 ? 1 : 0);
