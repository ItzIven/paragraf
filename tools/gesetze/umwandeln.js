// Gesetzestexte aktualisieren. Im Browser auf https://www.gesetze-im-internet.de in der Konsole ausführen
// (die XML-Dateien lassen sich nur von dort laden). Ergebnis R als JSON-Liste sichern, dann:
//   python3 tools/gesetze/ablegen.py <datei.json>
const GESETZE = { ao_1977: 'AO', estg: 'EStG', ustg_1980: 'UStG', kstg_1977: 'KStG', gewstg: 'GewStG', hgb: 'HGB', bgb: 'BGB', gmbhg: 'GmbHG', aktg: 'AktG', bewg: 'BewG', estdv_1955: 'EStDV', ustdv_1980: 'UStDV', fgo: 'FGO', partgg: 'PartGG', umwstg_2006: 'UmwStG', gewstdv_1955: 'GewStDV', grestg_1983: 'GrEStG', solzg_1995: 'SolZG', lstdv: 'LStDV' };
async function xml(slug) { // erste XML-Datei aus xml.zip
  const b = await fetch(`/${slug}/xml.zip`).then((r) => r.arrayBuffer()), v = new DataView(b);
  let e = b.byteLength - 22; while (v.getUint32(e, true) !== 0x06054b50) e--;
  let p = v.getUint32(e + 16, true);
  for (let i = 0; i < v.getUint16(e + 10, true); i++) {
    const cs = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), off = v.getUint32(p + 42, true);
    if (new TextDecoder().decode(new Uint8Array(b, p + 46, nl)).endsWith('.xml')) {
      const raw = new Uint8Array(b, off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true), cs);
      return v.getUint16(p + 10, true) === 0 ? new TextDecoder().decode(raw) : new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    }
    p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
}
// Format: { k, titel, stand, build, slug, p: [{ g, l } Gliederung | { n, t, a: [Zeilen] }] }; Tabs = Einrückung, "|a|b|" = Tabellenzeile
function wandle(text, k, slug) {
  const d = new DOMParser().parseFromString(text.replace(/<!DOCTYPE[^>]*>/, ''), 'text/xml');
  const ns = [...d.documentElement.children].filter((e) => e.tagName === 'norm');
  const eng = (s) => s.replace(/\s+/g, ' ').trim(), q = (e, s) => eng(e.querySelector(s)?.textContent || '');
  const out = { k, titel: q(ns[0], 'langue'), stand: [...ns[0].querySelectorAll('standangabe')].filter((s) => q(s, 'standtyp') === 'Stand').map((s) => q(s, 'standkommentar')).join('; '), build: d.documentElement.getAttribute('builddate').slice(0, 8), slug, p: [] };
  const walk = (c, L, depth) => {
    let buf = ''; const tab = '\t'.repeat(depth);
    const flush = () => { const t = buf.replace(/[ \n\r\t]+/g, ' ').trim(); if (t) L.push(tab + t); buf = ''; };
    const inl = (e) => { for (const n of e.childNodes) {
      if (n.nodeType === 3 || n.nodeType === 4) { buf += n.data; continue; } if (n.nodeType !== 1) continue;
      const t = n.tagName;
      if (t === 'DL') { flush(); let lab = ''; for (const y of n.children) { if (y.tagName === 'DT') lab = eng(y.textContent); else if (y.tagName === 'DD') { const S = []; walk(y, S, depth + 1); if (S.length && !/^\t*\|/.test(S[0]) && S[0].startsWith(`${tab}\t`) && S[0][depth + 1] !== '\t') S[0] = `${tab}\t${lab ? `${lab}\u00a0` : ''}${S[0].slice(depth + 1)}`; else S.unshift(`${tab}\t${lab}`); L.push(...S); lab = ''; } } }
      else if (t === 'BR') buf += ' ';
      else if (t === 'P' || t === 'Title' || t === 'Subtitle') { flush(); inl(n); flush(); }
      else if (t === 'table') { flush(); for (const r of n.querySelectorAll('row')) L.push(`|${[...r.querySelectorAll(':scope > entry')].map((z) => eng(z.textContent).replace(/\|/g, '/')).join('|')}|`); }
      else if (t === 'SUP') { const s = n.textContent.trim(); buf += /^\d+$/.test(s) ? [...s].map((z) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[z]).join('') : s; }
      else if (t === 'IMG') buf += ' [Abbildung/Formel: siehe amtliche Fassung] ';
      else if (!/^(FnR|fussnoten|Footnotes|FnArea)$/.test(t)) inl(n);
    } };
    inl(c); flush();
  };
  for (const n of ns.slice(1)) {
    const g = n.querySelector('gliederungseinheit'), e = q(n, 'enbez');
    if (g && !e) { out.p.push({ g: `${q(g, 'gliederungsbez')} ${q(g, 'gliederungstitel')}`.trim(), l: Math.max(1, Math.round(q(g, 'gliederungskennzahl').length / 3)) }); continue; }
    if (!e || /Inhalts/.test(e)) continue;
    const c = n.querySelector('textdaten > text > Content'), L = []; if (c) walk(c, L, 0);
    out.p.push({ n: e.replace(/^\(X+\)\s*/, '').replace(/^§§? ?/, ''), t: q(n, 'titel'), a: L });
  }
  return out;
}
const R = []; for (const [s, k] of Object.entries(GESETZE)) R.push(wandle(await xml(s), k, s));
JSON.stringify(R);
