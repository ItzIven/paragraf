// Erkennt Normzitate in Texten ("§ 9 Abs. 1 Satz 3 Nr. 4 EStG") und ordnet sie einem mitgelieferten Gesetz zu.
// Lieber kein Verweis als ein falscher: unbekannte Gesetze und alte Fassungen (a. F.) bleiben reiner Text.
const known = new Map(); // Kürzel -> Set der vorhandenen Paragrafen
export const setLaws = (list) => list.forEach((g) => known.set(g.k, new Set(g.n)));
export const isKnown = (k, n) => known.get(k)?.has(n) || false;
export const lawKey = (s) => [...known.keys()].find((k) => k.toLowerCase() === String(s).toLowerCase());

const NAMEN = { Abgabenordnung: 'AO', Einkommensteuergesetz: 'EStG', Umsatzsteuergesetz: 'UStG', Körperschaftsteuergesetz: 'KStG', Gewerbesteuergesetz: 'GewStG', Handelsgesetzbuch: 'HGB', 'Bürgerlichen Gesetzbuch': 'BGB', Aktiengesetz: 'AktG', Bewertungsgesetz: 'BewG', Umwandlungssteuergesetz: 'UmwStG', Finanzgerichtsordnung: 'FGO', Grunderwerbsteuergesetz: 'GrEStG', 'Solidaritätszuschlaggesetz 1995': 'SolZG', 'Einkommensteuer-Durchführungsverordnung': 'EStDV', 'Umsatzsteuer-Durchführungsverordnung': 'UStDV', 'Lohnsteuer-Durchführungsverordnung': 'LStDV', 'Gewerbesteuer-Durchführungsverordnung': 'GewStDV' };
const KEIN_GESETZ = /^(OHG|KG|AG|WG|AV|UV|BV|SBV|TEV|AdV|EDV|EV|SV|IV|EG|OG|VO|PG|KapG|PersG|MU|LV)$/;
const LAWISH = /(?<![A-Za-zÄÖÜäöü])[A-ZÄÖÜ][A-Za-zÄÖÜäöü]*(?:G|GB|O|V|StR|StH|AE)(?![A-Za-zÄÖÜäöü])|SGB [IVX]+/g;
const TEIL = String.raw`(?:\s(?:Abs\.|Absatz|Satz|S\.|Nr\.|Nummer|Buchst\.|Buchstabe|Hs\.|Halbsatz)\s?\d*[a-z]{0,2}(?![A-Za-zäöü])(?:[–-]\d+)?)*`;
const CITE = new RegExp(String.raw`(§§?\s?)(\d+[a-z]?)(?![A-Za-z\d.])(${TEIL})((?:(?:,\s|\sund\s|\sbis\s|–|-)\d+[a-z]?(?![A-Za-z\d.])${TEIL})*)`, 'g');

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
  const stop = strict ? rest.search(/;/) : rest.search(/;|\.\s[A-ZÄÖÜ]|\n/);
  const seg = stop < 0 ? rest : rest.slice(0, stop);
  for (const m of seg.matchAll(LAWISH)) {
    if (KEIN_GESETZ.test(m[0])) continue;
    if (!strict && m.index > 70) break;
    if (/^\s*a\.\s?F\./.test(seg.slice(m.index + m[0].length))) return null;
    return known.has(m[0]) ? m[0] : null;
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
    if (k === undefined) k = opt.strict ? prev : opt.law; else if (k) prev = k;
    if (!k) continue;
    const add = (start, t, n, teil) => { if (isKnown(k, n)) out.push({ start, end: start + t.length, text: t, k, ...detail(n, teil) }); };
    const first = m[1] + m[2] + m[3];
    add(m.index, first, m[2], m[3]);
    if (m[1].includes('§§')) {
      let p = m.index + first.length;
      for (const x of m[4].matchAll(new RegExp(String.raw`(,\s|\sund\s|\sbis\s|–|-)(\d+[a-z]?)(${TEIL})`, 'g'))) add(p + x.index + x[1].length, x[2] + x[3], x[2], x[3]);
    }
  }
  return out;
}

export const refStr = (r) => [r.k, r.n, r.abs, r.satz, r.nr, r.bst, r.nsatz].map((x) => x || '').join('|');
export const parseRef = (s) => { const [k, n, abs, satz, nr, bst, nsatz] = s.split('|'); return { k, n, abs, satz, nr, bst, nsatz }; };
export const label = (r) => `§ ${(r.text || r.n).replace(/^§§?\s?/, '')} ${r.k}`;

// Fertiges HTML (aus rich/esc) mit antippbaren Normen versehen
export function linkify(html, opt = {}) {
  let out = '', p = 0;
  for (const c of cites(html, opt)) { if (c.start < p) continue; out += `${html.slice(p, c.start)}<button type="button" class="nl" data-ref="${refStr(c)}">${c.text}</button>`; p = c.end; }
  return out + html.slice(p);
}
// Nennt die Normangabe genau ein Gesetz, gilt es auch für Kurzverweise im Text
export function onlyLaw(norm = '') { const s = new Set(cites(norm, { strict: true }).map((c) => c.k)); return s.size === 1 ? [...s][0] : undefined; }
export function refs(texts) {
  const seen = new Map();
  for (const t of texts) for (const c of cites(t || '', { strict: true })) if (!seen.has(label(c))) seen.set(label(c), c);
  return [...seen.values()];
}
