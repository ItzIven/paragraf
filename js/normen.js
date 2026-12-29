// Erkennt Normzitate in Texten ("§ 9 Abs. 1 Satz 3 Nr. 4 EStG") und ordnet sie einem mitgelieferten Gesetz zu.
// Lieber kein Verweis als ein falscher: unbekannte Gesetze und alte Fassungen (a. F.) bleiben reiner Text.
import { rcites, rwahl, istRili, titel } from './richtlinien.js';
const known = new Map(); // Kürzel -> Set der vorhandenen Paragrafen
export const setLaws = (list) => list.forEach((g) => known.set(g.k, new Set(g.n)));
export const isKnown = (k, n) => known.get(k)?.has(n) || false;
export const lawKey = (s) => [...known.keys()].find((k) => k.toLowerCase() === String(s).toLowerCase());

const NAMEN = { Abgabenordnung: 'AO', Einkommensteuergesetz: 'EStG', Umsatzsteuergesetz: 'UStG', Körperschaftsteuergesetz: 'KStG', Gewerbesteuergesetz: 'GewStG', Handelsgesetzbuch: 'HGB', 'Bürgerlichen Gesetzbuch': 'BGB', Aktiengesetz: 'AktG', Bewertungsgesetz: 'BewG', Umwandlungssteuergesetz: 'UmwStG', Finanzgerichtsordnung: 'FGO', Grunderwerbsteuergesetz: 'GrEStG', 'Solidaritätszuschlaggesetz 1995': 'SolZG', 'Einkommensteuer-Durchführungsverordnung': 'EStDV', 'Umsatzsteuer-Durchführungsverordnung': 'UStDV', 'Lohnsteuer-Durchführungsverordnung': 'LStDV', 'Gewerbesteuer-Durchführungsverordnung': 'GewStDV' };
// Nicht mitgeliefert: Verweis öffnet die amtliche Fassung im Internet
export const EXTERN = { ZPO: 'zpo', StGB: 'stgb', StPO: 'stpo', InsO: 'inso' };
const DV = { EStDV: 'EStG', UStDV: 'UStG', GewStDV: 'GewStG', LStDV: 'EStG' };
const KEIN_GESETZ = /^(OHG|KG|AG|WG|AV|UV|BV|SBV|TEV|AdV|EDV|EV|SV|IV|EG|OG|VO|PG|KapG|PersG|MU|LV|BMG)$/;
const RICHTLINIE = /(StR|StH|AE|AEAO)$/;
const LAWISH = /(?<![A-Za-zÄÖÜäöü])[A-ZÄÖÜ][A-Za-zÄÖÜäöü]*(?:G|GB|O|V|StR|StH|AE)(?![A-Za-zÄÖÜäöü])|SGB [IVX]+/g;
const TEIL = String.raw`(?:\s(?:Abs\.|Absatz|Satz|S\.|Nr\.|Nummer|Buchst\.|Buchstabe|Hs\.|Halbsatz)\s?\d*[a-z]{0,2}(?![A-Za-zäöü])(?:[–-]\d+)?)*`;
// Weitere Stellen desselben Paragrafen: „§ 238 Abs. 1, Abs. 1a und Abs. 2“
const WEITER = new RegExp(String.raw`^(,\s|\sund\s|\sbzw\.\s|,?\ssowie\s)(?=Abs|Satz|S\.|Nr\.|Nummer|Buchst)([^\s]+\s?\d*[a-z]{0,2}(?![A-Za-zäöü\d])${TEIL})`);
const CITE = new RegExp(String.raw`(§§?\s?)(\d+[a-z]?)(?![A-Za-z\d]|\.\d)(${TEIL})((?:(?:,\s|\sund\s|\sbis\s|–|-)\d+[a-z]?(?![A-Za-z\d]|\.\d)${TEIL})*)`, 'g');

function detail(n, teil) {
  const g = (re) => re.exec(teil)?.[1];
  // „Abs. 1 Satz 3 Nr. 4 Satz 2“: satz = 3 (im Absatz), nsatz = 2 (in der Nummer)
  const i = teil.search(/Nr\.|Nummer/), vor = i < 0 ? teil : teil.slice(0, i), nach = i < 0 ? '' : teil.slice(i);
  const S = /(?:Satz|S\.)\s?(\d+)/;
  return { n, abs: g(/(?:Abs\.|Absatz)\s?(\d+[a-z]?)/), satz: S.exec(vor)?.[1], nsatz: S.exec(nach)?.[1], nr: g(/(?:Nr\.|Nummer)\s?(\d+[a-z]?)/), bst: g(/(?:Buchst\.|Buchstabe)\s?([a-z]{1,2})\b/) };
}

// Welches Gesetz gehört zu der Fundstelle, die in "text" bei "end" aufhört?
function lawAfter(text, end, { strict, own }) {
  const rest = text.slice(end, end + 140).replace(/<[^>]*>/g, '');
  if (/^\s*a\.\s?F\./.test(rest)) return null;
  if (own) { // Gesetzestext: ohne Zusatz ist das eigene Gesetz gemeint
    const m = /^[^§;]{0,90}?\sde[sr]\s([^§;,.()]{4,70})/.exec(rest);
    if (m && /(gesetz|ordnung|buch|verordnung|vertrag|richtlinie)/i.test(m[1])) { const k = Object.keys(NAMEN).find((x) => m[1].startsWith(x)); return k ? NAMEN[k] : null; }
    if (/^[^§;.]{0,40}(Verordnung|Richtlinie|Grundgesetz)/.test(rest)) return null;
    return own;
  }
  const stop = strict ? rest.search(/;/) : rest.replace(/i\.\s?V\.\s?m\.|i\.\s?S\.\s?[dv]\.|\bff?\.|[an]\.\s?F\./g, (x) => '_'.repeat(x.length)).search(/;|\.\s[A-ZÄÖÜ]|\n/);
  const seg = stop < 0 ? rest : rest.slice(0, stop);
  for (const m of seg.matchAll(LAWISH)) {
    if (KEIN_GESETZ.test(m[0])) continue;
    if (!strict && m.index > 70) break;
    if (/^\s*a\.\s?F\./.test(seg.slice(m.index + m[0].length))) return null;
    if (!strict && /\(/.test(seg.slice(0, m.index).replace(/\([^()]*\)/g, ''))) return undefined; // „§ 4 Nr. 9 Buchst. a (unter das GrEStG fallend)“
    if (known.has(m[0]) || EXTERN[m[0]]) return m[0];
    // Richtlinie oder etwas hinter einer Klammer gehört nicht zum Paragrafen: gilt als nicht genannt
    return RICHTLINIE.test(m[0]) || /[()]/.test(seg.slice(0, m.index)) ? undefined : null;
  }
  return undefined; // nichts genannt
}

// Alle Fundstellen eines Textes: [{ start, end, text, k, n, abs, satz, nr, bst }]
export function cites(text, opt = {}) {
  const out = []; let prev = opt.law;
  for (const m of text.matchAll(CITE)) {
    const end = m.index + m[0].length;
    if (/AEAO\s(zu\s)?$/.test(text.slice(Math.max(0, m.index - 12), m.index))) continue; // Anwendungserlass, nicht das Gesetz
    let k = lawAfter(text, end, opt);
    // „§ 149 Abs. 1 i. V. m. § 25 EStG“: steht ein anderer Paragraf dazwischen, geht die Normangabe vor
    const zw = text.slice(end, end + 70).split(k)[0];
    if (k && opt.wahl && zw.includes('§')) k = opt.wahl(m[2], true) || (/^[\s,;]*(i\.\s?V\.\s?m\.|und|oder|bzw\.|sowie|\/)?\s*§/.test(zw) && isKnown(k, m[2]) ? k : opt.wahl(m[2]) || null);
    if (k === undefined) k = opt.strict ? prev : opt.wahl ? opt.wahl(m[2]) : opt.law; else if (k) prev = k;
    if (!k) continue;
    const add = (start, t, n, teil) => {
      if (EXTERN[k] ? !opt.ext : !isKnown(k, n)) return;
      let d = detail(n, teil), e = start + t.length;
      out.push({ start, end: e, text: t, k, ...d });
      if (EXTERN[k]) return;
      for (let w; (w = WEITER.exec(text.slice(e, e + 60)));) { // fehlende höhere Ebenen gelten weiter
        const x = detail(n, ` ${w[2]}`), s = e + w[1].length;
        d = x.abs ? x : x.satz && !x.nr ? { ...x, abs: d.abs } : x.nr ? { ...x, abs: d.abs, satz: x.satz || d.satz } : { ...x, abs: d.abs, satz: d.satz, nr: d.nr };
        e = s + w[2].length;
        out.push({ start: s, end: e, text: w[2], teil: true, k, ...d });
      }
    };
    const first = m[1] + m[2] + m[3];
    add(m.index, first, m[2], m[3]);
    if (m[1].includes('§§')) {
      let p = m.index + first.length;
      for (const x of m[4].matchAll(new RegExp(String.raw`(,\s|\sund\s|\sbis\s|–|-)(\d+[a-z]?)(${TEIL})`, 'g'))) add(p + x.index + x[1].length, x[2] + x[3], x[2], x[3]);
    }
  }
  return out;
}

export const refStr = (r) => [r.k, r.n, r.abs, r.satz, r.nr, r.bst, r.nsatz, r.wort].map((x) => x || '').join('|').replace(/\|$/, '');
export const parseRef = (s) => { const [k, n, abs, satz, nr, bst, nsatz, wort] = s.split('|'); return { k, n, abs, satz, nr, bst, nsatz, wort }; };
export const label = (r) => istRili(r.k) ? `${titel(r.n, r.k)}${r.abs && !r.n.endsWith(`(${r.abs})`) ? `, Abs. ${r.abs}` : ''}${r.nr ? `, Nr. ${r.nr}` : ''}${r.wort ? ` „${r.wort}“` : ''}` : r.teil ? `§ ${r.n}${r.abs ? ` Abs. ${r.abs}` : ''}${r.satz ? ` S. ${r.satz}` : ''}${r.nr ? ` Nr. ${r.nr}` : ''}${r.nsatz ? ` S. ${r.nsatz}` : ''}${r.bst ? ` Buchst. ${r.bst}` : ''} ${r.k}` : `§ ${(r.text || r.n).replace(/^§§?\s?/, '')} ${r.k}`;

// Fertiges HTML (aus rich/esc) mit antippbaren Normen versehen
export function linkify(html, opt = {}) {
  let out = '', p = 0;
  const rili = opt.rili === false ? [] : rcites(html, { wahl: opt.rwahl });
  for (const c of [...cites(html, opt), ...rili].sort((a, b) => a.start - b.start)) { if (c.start < p) continue; out += html.slice(p, c.start) + (EXTERN[c.k] ? `<a class="nl" href="https://www.gesetze-im-internet.de/${EXTERN[c.k]}/__${c.n}.html" target="_blank" rel="noopener" title="§ ${c.n} ${c.k}, amtliche Fassung im Internet">${c.text}</a>` : `<button type="button" class="nl" data-ref="${refStr(c)}" title="${label(c)}">${c.text}</button>`); p = c.end; }
  return out + html.slice(p);
}
// Nennt die Normangabe genau ein Gesetz, gilt es auch für Kurzverweise im Text
export function onlyLaw(norm = '') { const s = new Set(cites(norm, { strict: true }).map((c) => c.k)); return s.size === 1 ? [...s][0] : undefined; }
// Kurzverweise ohne Gesetz („§ 361 Abs. 2“): nur zuordnen, wenn die Normangabe es eindeutig hergibt.
// Reihenfolge: dieselbe Nummer steht in der Normangabe → nur ein Gesetz genannt → nur eines der genannten hat diesen Paragrafen.
export function wahl(norm = '') {
  const c = normCites(norm), ks = [...new Set(c.map((x) => x.k).filter((k) => known.has(k)))];
  return (n, exakt) => {
    const a = new Set(c.filter((x) => x.n === n).map((x) => x.k)); if (a.size === 1) return [...a][0];
    if (exakt) return undefined;
    if (parseInt(n, 10) < 10 && ks.includes('HGB')) return undefined; // „§ 4 Abs. 1“ kann eine Klausel des Gesellschaftsvertrags sein
    let b = ks.length === 1 ? ks : ks.filter((k) => isKnown(k, n));
    if (b.length === 2 && b.some((k) => b.includes(DV[k]))) b = b.filter((k) => !DV[k]); // Gesetz vor eigener Durchführungsverordnung
    return b.length === 1 ? b[0] : undefined;
  };
}
// Normangabe: steht das Gesetz erst am Ende („§ 240 Abs. 3; § 224 AO“), gilt es auch für das davor
export function normCites(norm = '', opt = {}) { return cites(norm, { ...opt, strict: true, law: onlyLaw(norm) }); }
export function refs(texts) {
  const seen = new Map();
  for (const t of texts) for (const c of normCites(t || '')) if (!seen.has(label(c))) seen.set(label(c), c);
  for (const t of texts) for (const c of rcites(t || '', { wahl: rwahl(t || '') })) if (!seen.has(label(c))) seen.set(label(c), c);
  return [...seen.values()];
}
