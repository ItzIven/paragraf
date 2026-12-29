// Erkennt Fundstellen in Verwaltungsanweisungen: „R 7.4 Abs. 2 EStR“, „H 7.3 „Kaufpreisaufteilung“ EStH“,
// „AEAO zu § 122 Nr. 2.12“, „Abschn. 3.12 Abs. 1 UStAE“. Wie bei den Gesetzen gilt: lieber kein Verweis als ein falscher.
// Richtlinien und Hinweise liegen im selben Handbuch, deshalb steht k für das Werk und n für „R 7.4“ oder „H 7.4“.
const known = new Map(); // Kürzel -> Set der Abschnitte
export const setRili = (list) => list.forEach((g) => known.set(g.k, new Set(g.n)));
export const istRili = (k) => /^(EStR|LStR|KStR|GewStR|UStAE|AEAO)$/.test(k);
export const titel = (n, k) => (k === 'AEAO' ? `AEAO zu § ${n}` : k === 'UStAE' ? `Abschn. ${n} UStAE` : `${n} ${n[0] === 'H' ? k.replace(/R$/, 'H') : k}`);

const WERK = { EStR: 'EStR', EStH: 'EStR', LStR: 'LStR', LStH: 'LStR', KStR: 'KStR', KStH: 'KStR', GewStR: 'GewStR', GewStH: 'GewStR' };
const ABS = String.raw`(?:\s(?:Abs\.|Absatz)\s?(\d+[a-z]?)|\s?\((\d+[a-z]?)\))?`;
const REST = String.raw`(?:,?\s(?:Satz|S\.|Nr\.|Nummer|Buchst\.)\s?(?:\d+[a-z]?|[a-z]{1,2})(?![A-Za-zäöü]))*`;
const STICH = String.raw`(?:\s?(?:„([^“”"]{3,70})[“”"]|&quot;(.{3,70}?)&quot;))?`;
const RH = new RegExp(String.raw`(?<![A-Za-zÄÖÜäöü\d.])([RH])\s?(\d+[a-z]{0,2}(?:\.\d+[a-z]?)?)(?![\d€%])${ABS}(${REST})${STICH}`, 'g');
const AE = /AEAO\s(?:zu\s)?§\s?(\d+[a-z]?)(?:,?\s(?:Nr\.|Tz\.|Nummer)\s?(\d+(?:\.\d+)*))?/g;
const AE2 = /(?:Nr\.|Tz\.|Nummer)\s?(\d+(?:\.\d+)*)\s(?:des\s)?AEAO\szu\s§\s?(\d+[a-z]?)/g;
const AB = new RegExp(String.raw`(?:Abschn\.|Abschnitt)\s?(\d+[a-z]?\.\d+[a-z]?(?:\.\d+)?)${ABS}(${REST})`, 'g');
const teil = (s, re) => re.exec(s || '')?.[1];

// Welches Werk ist gemeint? Das nächste genannte Kürzel bis zum Ende der Aufzählung
function werk(text, end) {
  const rest = text.slice(end, end + 110).replace(/<[^>]*>/g, ''), stop = rest.search(/;|\n|\.\s[A-ZÄÖÜ][a-zäöü]{3}/), seg = stop < 0 ? rest : rest.slice(0, stop);
  const m = /\b(EStR|EStH|LStR|LStH|KStR|KStH|GewStR|GewStH|UStR|ErbStR|BewR|EStG|UStG|KStG|GewStG|AO|HGB|BGB)\b/.exec(seg);
  return m && WERK[m[1]] && !/[()]/.test(seg.slice(0, m.index).replace(/\([^()]*\)/g, '')) ? WERK[m[1]] : m && /^(UStR|ErbStR|BewR)$/.test(m[1]) ? null : undefined;
}
// Kurzverweis ohne Werk: nur wenn die Normangabe genau ein Werk nennt oder nur eines den Abschnitt hat
export function rwahl(norm = '') {
  const ks = [...new Set([...norm.matchAll(/\b(EStR|EStH|LStR|LStH|KStR|KStH|GewStR|GewStH)\b/g)].map((m) => WERK[m[1]]))];
  // Sonst entscheidet das Gesetz der Normangabe: § 6 EStG → EStR, § 8 KStG → KStR
  if (!ks.length) for (const [g, k] of [['EStG', 'EStR'], ['KStG', 'KStR'], ['GewStG', 'GewStR']]) if (new RegExp(`\\b${g}\\b`).test(norm)) ks.push(k);
  return (n) => { const b = ks.length === 1 ? ks : ks.filter((k) => hat(k, n)); return b.length === 1 ? b[0] : undefined; };
}
// Abschnitt zu einer Fundstelle: „R 4.2 Abs. 3“ → „R 4.2 (3)“, auch Sammelabschnitte wie „H 4.3 (2–4)“ und „H 33.1–33.4“
export function abschnitt(k, n, abs) {
  const S = known.get(k); if (!S) return undefined;
  if (abs) {
    if (S.has(`${n} (${abs})`)) return `${n} (${abs})`;
    for (const x of S) { const m = x.startsWith(`${n} (`) && /\((\d+)[a-z]?–(\d+)[a-z]?\)$/.exec(x); if (m && parseInt(abs, 10) >= +m[1] && parseInt(abs, 10) <= +m[2]) return x; }
  }
  if (S.has(n)) return n;
  for (const x of S) if (x.startsWith(`${n} (`) || x.startsWith(`${n}.`)) return x;
  const q = /^([RH]) (\d+)\.(\d+)$/.exec(n);
  if (q) for (const x of S) { const m = /^([RH]) (\d+)\.(\d+)–(\d+)\.(\d+)$/.exec(x); if (m && m[1] === q[1] && m[2] === q[2] && +q[3] >= +m[3] && +q[3] <= +m[5]) return x; }
  return undefined;
}
const hat = (k, n) => !!abschnitt(k, n);

// Alle Fundstellen: [{ start, end, text, k, n, abs, satz, nr, wort }]; opt.alle: auch Abschnitte, die (noch) nicht mitgeliefert sind
export function rcites(text, opt = {}) {
  const out = [], add = (m, k, n, r) => {
    const s = abschnitt(k, n, r.abs); if (!s && !opt.alle) return;
    out.push({ start: m.index, end: m.index + m[0].length, text: m[0], k, n: s || n, ...r });
  };
  for (const m of text.matchAll(RH)) {
    const n = `${m[1]} ${m[2]}`, e = m.index + m[0].length;
    if (/^\s?(a\.\s?F\.|\d)/.test(text.slice(e))) continue;
    if (/(BFH|Az\.|[IVX]+)[\s,]*$/.test(text.slice(Math.max(0, m.index - 6), m.index))) continue; // Aktenzeichen „VI R 14/15“
    if (/^\/\d/.test(text.slice(e))) continue;
    let k = werk(text, e); if (k === undefined) k = (opt.wahl || rwahl())(n);
    if (k) add(m, k, n, { abs: m[3] || m[4], satz: teil(m[5], /(?:Satz|S\.)\s?(\d+)/), nr: teil(m[5], /(?:Nr\.|Nummer)\s?(\d+[a-z]?)/), wort: m[6] || m[7] });
  }
  for (const m of text.matchAll(AE)) add(m, 'AEAO', m[1], { nr: m[2] });
  for (const m of text.matchAll(AE2)) add(m, 'AEAO', m[2], { nr: m[1] });
  for (const m of text.matchAll(AB)) add(m, 'UStAE', m[1], { abs: m[2] || m[3], satz: teil(m[4], /(?:Satz|S\.)\s?(\d+)/), nr: teil(m[4], /(?:Nr\.|Nummer)\s?(\d+[a-z]?)/) });
  return out.sort((a, b) => a.start - b.start);
}
