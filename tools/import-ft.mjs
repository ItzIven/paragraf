// Wandelt die Daten des Finanzwirt-Trainers in das Paragraf-Format um (gleiches Ergebnis wie import_ft.py im privaten Repository).
// Enthält nur Zuordnungen, keine Inhalte. wandle({ fragen, schemata }, korrekturen) -> { AO: { cards, questions, schemas }, … }
const FACH = { ao: 'AO', est: 'ESt', ust: 'USt', bil: 'BilR', bdgbil: 'BdG', bdgkst: 'BdG', bdgpr: 'BdG' };
const PRE = { ao: 'AO', est: 'E', ust: 'U', bil: 'B', bdgbil: 'G', bdgkst: 'G', bdgpr: 'G' };
// Karten, die eine eigene Karte doppeln
const DOPPELT = new Set("ust-k127 bil-k103 bdgbil-k103 ao-k102 ao-k115 ao-k3511 ust-k110 ust-k115 ust-k119 ao-k301 ao-k127 est-k1558 ust-k303 est-k307 bil-k1510 bdgkst-k105 ao-k1531 ao-k119 est-k1528 bdgkst-k109 ao-k306 bil-k2509 ao-k3516 ust-k111 ust-k212 ust-k208 ust-k101 est-k1557 est-k104 bil-k112 bil-k115 bdgkst-k106 bdgbil-k107 ao-k2502 ao-k3521 ust-k137 bdgbil-k0604 bdgbil-k0608 bdgbil-k0610 ao-k1538 est-k119 est-k129".split(' '));
const BLOCK = {"ao":{"Außenprüfung":"15","Bekanntgabe":"05","Besteuerungsgrundlagen":"02","Einspruchsverfahren":"09","Erhebungsverfahren":"11","Ermittlungsverfahren":"02","Fristen und Termine":"05","Gesonderte Feststellung":"06","Grundbegriffe":"01","Grundlagenbescheide":"06","Korrekturvorschriften":"08","Mitwirkungspflichten":"02","Steueranmeldung":"04","Steuergeheimnis":"03","Steuerstrafverfahren":"13","Verjährung":"07","Verwaltungsakt":"04","Vollstreckung":"14","Vollziehung":"10","Örtliche Zuständigkeit":"01"},"bil":{"Anpassung an Vor-Bp":"09","Bewertung Aktivseite":"03","Bewertung Verbindlichkeiten":"06","Bewertung von Forderungen":"08","Bewertung von Vorräten":"08","Bilanzberichtigung":"09","Bilanzänderung":"09","Entnahmen und Einlagen":"05","Geschäfts- oder Firmenwert":"11","Grundlagen":"01","Mehr-Weniger-Rechnung":"10","Rücklagen":"11","Rückstellungen":"12","Teilwertabschreibung":"04","Zeitliche Erfolgsabgrenzung":"06","Übernommene Verpflichtungen":"11"},"bdgbil":{"Allgemeine Grundlagen PG":"02","Arten von PG":"02","Begriff Mitunternehmer":"02","Beteiligungen":"03","Betriebsaufspaltung":"03","Bilanzierungskonkurrenz":"03","Gewinnermittlung einer PG":"04","Kapitalkonten PG":"04","Laufende Besteuerung":"04","Pensionszusage":"04","Sondervergütungen":"03","Umfang BV einer PG":"03"},"est":{"Altersentlastungsbetrag":"03","Außergewöhnliche Belastungen":"04","Einkommen und Ertrag":"01","Einkunftserzielungsabsicht / Liebhaberei":"01","Familienleistungsausgleich":"04","Gewerbebetrieb":"11","Gewerbesteuer":"13","Gewinnermittlung § 4 Abs. 3":"11","Gewinnerzielungsabsicht":"11","Kapitalvermögen":"16","Nicht abzugsfähige Aufwendungen":"11","Nichtselbständige Arbeit":"06","Nießbrauch":"07","Private Veräußerungsgeschäfte":"09","Sachbezüge § 19":"06","Selbständige Arbeit":"11","Sonderausgaben":"03","Sonstige Einkünfte":"10","Steuerermäßigung und Steuererhebung":"05","Steuerpflicht":"01","Umzugskosten":"06","Veranlagung und Tarif":"02","Verlustabzug":"05","Vermietung und Verpachtung":"07","Verträge zwischen nahen Angehörigen":"01","Wechsel der Gewinnermittlungsart":"11","Zurechnung von Einkünften":"07","§ 16 Veräußerungsgewinn":"12"},"ust":{"Ausfuhrlieferung":"06","Beförderungsleistung":"10","Bemessungsgrundlage":"03","Besorgungsleistung":"10","Besteuerungsverfahren":"03","Differenzbesteuerung":"14","Dreiecksgeschäft":"09","Einfuhr":"06","Fernverkauf":"08","Gemeinschaftsgebiet":"02","Grundstückslieferung":"11","Inland":"02","Innergemeinschaftliche Lieferung":"07","Innergemeinschaftlicher Erwerb":"07","Innergemeinschaftliches Verbringen":"08","Kleinunternehmer":"14","Leistungsaustausch":"01","Lieferung":"01","Mindestbemessungsgrundlage":"03","Nebenleistung":"01","Neue Fahrzeuge":"07","Ort der Lieferung":"02","Ort der sonstigen Leistung":"10","Rechnung":"04","Reihengeschäft":"09","Reverse Charge":"10","Sonstige Leistung":"01","Steuerbarkeit":"02","Steuerbefreiungen":"03","Steuerentstehung":"03","Steuersatz":"03","Steuerschuldner":"03","Tausch":"03","Unentgeltliche Wertabgaben":"05","Unrichtiger Steuerausweis":"04","Unternehmer":"01","Verkaufskommission":"01","Vermittlungsleistung":"10","Vorsteuerabzug":"04","Werklieferung/Werkleistung":"01","Zuwendungen an das Personal":"05","Änderung der Bemessungsgrundlage":"12"}};

function block(x) {
  const f = x.fach, th = x.thema, S = (v) => (v == null ? '' : String(v));
  let nr = f === 'bdgkst' ? (th === '§ 8b Beteiligungserträge' ? '11' : '09') : f === 'bdgpr' ? '01' : BLOCK[f][th];
  if (!nr) throw new Error(`Thema unbekannt: ${f} ${th}`);
  const norm = (x.fundstellen || []).join(' ') + (x.schritte || []).map((s) => s.norm || '').join(' ');
  const t = ['frage', 'titel', 'sachverhalt'].map((k) => S(x[k])).join(' ');
  if (f === 'est') {
    if (th === 'Einkommen und Ertrag' && norm.includes('§ 11')) nr = '11';
    if (th === 'Vermietung und Verpachtung' && /§ 7 Abs\. 4|§ 82b|§ 6 Abs\. 1 Nr\. 1a|§ 21 Abs\. 2|§ 7 Abs\. 5/.test(norm)) nr = '08';
    if (t.includes('etriebsaufspaltung')) nr = '15';
    if (th === 'Gewerbebetrieb' && norm.includes('§ 15a')) nr = '05';
    if (norm.includes('§ 17 EStG') && th !== '§ 16 Veräußerungsgewinn') nr = '16';
  }
  if (f === 'bil') {
    if (th === 'Grundlagen' && /§ 39|§ 246|§ 248|R 4\.2|Leasing/.test(norm + t)) nr = '02';
    if (th === 'Bewertung Aktivseite') {
      if (/Gebäude|Grundst|Mieterein|Erbbau|Bauten/.test(t) || norm.includes('§ 7 Abs. 4')) nr = '07';
      else if (/§ 7 Abs\. [123](?![\wäöüß])|§ 6 Abs\. 2|§ 7 EStG/.test(norm)) nr = '04';
    }
    if (norm.includes('§ 7g')) nr = '10';
  }
  if (f === 'bdgkst') {
    if (/§ 8 Abs\. 3/.test(norm) && /verdeckt|vGA|Einlage|Darlehen|Gehalt/.test(t + S(x.erklaerung))) nr = '10';
    if (norm.includes('§ 27')) nr = '12';
  }
  if (f === 'bdgbil') {
    if (norm.includes('§ 15a')) nr = '07';
    else if (norm.includes('§ 6 Abs. 5')) return 'B-15';
    else if (/GmbH ?& ?Co/.test(t)) nr = '05';
    else if (/Ergänzungsbilanz/.test(t)) nr = '06';
  }
  if (f === 'ust') {
    if (norm.includes('§ 15a')) nr = '13';
    if (t.includes('Geschäftsveräußerung')) nr = '15';
    if (th === 'Reverse Charge' && /Bauleistung|Grundst|Gebäudereinig/.test(t)) nr = '11';
  }
  return `${PRE[f]}-${nr}`;
}
const norm = (x) => (x.fundstellen || []).join('; ');
const quelle = (x) => `Finanzwirt-Trainer${x.quelle ? ` · ${x.quelle}` : ''}`;
const weg = (x) => [(x.loesungsweg || []).map((s) => `- ${s.replace(/^\s*\(?\d{1,2}[.)]\s+/, '')}`).join('\n'), x.erklaerung || ''].filter(Boolean).join('\n');

export function wandle(daten, fix = {}) {
  const out = Object.fromEntries([...new Set(Object.values(FACH))].map((f) => [f, { cards: [], questions: [], schemas: [] }]));
  const korr = (x) => {
    let s = JSON.stringify(x);
    for (const [a, b] of fix[x.id] || []) { const i = a.startsWith(', ') ? `,${a.slice(2)}` : a; if (!s.includes(i)) throw new Error(`Korrektur passt nicht: ${x.id}`); s = s.split(i).join(b); }
    return JSON.parse(s);
  };
  for (const r of daten.fragen) {
    if (DOPPELT.has(r.id)) continue;
    const x = korr(r), o = out[FACH[x.fach]], b = { id: `ft-${x.id}`, block: block(x), von: 'FT' };
    if (x.typ === 'karte') o.cards.push({ ...b, front: (x.sachverhalt ? `${x.sachverhalt}\n` : '') + x.frage, back: [x.antwort, weg(x)].filter(Boolean).join('\n'), norm: norm(x), source: quelle(x) });
    else if (x.typ === 'offen') o.cards.push({ ...b, front: `${x.sachverhalt || ''}\n**${x.frage}**`.trim(), back: weg(x), norm: norm(x), source: quelle(x) });
    else {
      const q = { ...b, niveau: 2, frage: x.frage, norm: norm(x), erklaerung: weg(x), quelle: quelle(x) };
      if (x.art === 'paragraf') { q.art = 'norm'; q.niveau = 3; }
      if (x.sachverhalt) q.sachverhalt = x.sachverhalt;
      if (x.typ === 'zahl') Object.assign(q, { typ: 'rechnen', loesung: x.loesung, einheit: (x.einheit || '').replace(/^[()]+|[()]+$/g, ''), toleranz: x.toleranz || 0 });
      else q.optionen = x.antworten.map((t, i) => ({ text: t, ...(x.richtig.includes(i) ? { richtig: true } : {}) }));
      o.questions.push(q);
    }
  }
  for (const r of daten.schemata) {
    const s = korr(r);
    const schritte = s.schritte.map((z) => { const m = /^([^:.;]{3,60}):\s+([\s\S]+)$/.exec(z.text); return { ...(m ? { titel: m[1] } : {}), norm: z.norm || '', detail: m ? m[2][0].toUpperCase() + m[2].slice(1) : z.text }; });
    out[FACH[s.fach]].schemas.push({ id: `ft-${s.id}`, block: block(s), von: 'FT', titel: s.titel, schritte, ...(s.hinweise?.length ? { hinweise: s.hinweise } : {}), quelle: quelle(s) });
  }
  return out;
}
// Prüfsumme unabhängig von der Reihenfolge der Schlüssel
const sort = (v) => (Array.isArray(v) ? v.map(sort) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sort(v[k])])) : v);
export async function summe(v) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(sort(v)))); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join(''); }
