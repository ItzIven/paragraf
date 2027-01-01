// Gemischte Runden (Logik ohne DOM): verwechselbare Normen gegeneinander.
// Je Zweig: Kurzname, Muster für die ERSTE Normangabe der Frage, Abgrenzungsmerkmal (erscheint erst nach der Antwort).
const z = (name, muster, merk) => ({ name, muster, merk });
export const GRUPPEN = [
  { id: 'korrektur', fach: 'AO', titel: 'Bescheide korrigieren', zweige: [
    z('§ 129 AO', /§§? ?129\b.*AO/, 'Schreib-, Rechen- oder ähnliche offenbare Unrichtigkeit beim Erlass des Verwaltungsakts.'),
    z('§ 164 AO', /§§? ?164\b.*AO/, 'Vorbehalt der Nachprüfung: Änderung jederzeit, solange der Vorbehalt wirksam ist.'),
    z('§ 165 AO', /§§? ?165\b.*AO/, 'Vorläufigkeit: Änderung nur, soweit die Festsetzung vorläufig ist.'),
    z('§ 172 AO', /§§? ?172\b.*AO/, 'Schlichte Änderung, vor allem mit Zustimmung oder auf Antrag; zugunsten nur bei Antrag vor Ablauf der Einspruchsfrist.'),
    z('§ 173 AO', /§§? ?173\b.*AO/, 'Nachträglich bekannt gewordene Tatsachen oder Beweismittel; zugunsten nur ohne grobes Verschulden.'),
    z('§ 175 AO', /§§? ?175\b.*AO/, 'Grundlagenbescheid (Abs. 1 Satz 1 Nr. 1) oder rückwirkendes Ereignis (Nr. 2).') ] },
  { id: 'fristen', fach: 'AO', titel: 'Fristen', zweige: [
    z('§ 108 AO', /§§? ?108\b.*AO/, 'Berechnung der Frist.'),
    z('§ 109 AO', /§§? ?109\b.*AO/, 'Verlängerung von Erklärungsfristen und behördlichen Fristen.'),
    z('§ 110 AO', /§§? ?110\b.*AO/, 'Wiedereinsetzung: gesetzliche Frist ohne Verschulden versäumt.') ] },
  { id: 'nebenleistungen', fach: 'AO', titel: 'Zuschläge und Zinsen', zweige: [
    z('§ 152 AO', /§§? ?152\b.*AO/, 'Verspätungszuschlag: Steuererklärung nicht oder zu spät abgegeben.'),
    z('§ 240 AO', /§§? ?240\b.*AO/, 'Säumniszuschlag: Steuer nicht bis zum Fälligkeitstag gezahlt.'),
    z('§ 233a AO', /§§? ?233a\b.*AO/, 'Verzinsung von Nachforderungen und Erstattungen nach Ablauf der Karenzzeit.'),
    z('§§ 234–237 AO', /§§? ?23[4-7]\b.*AO/, 'Zinsen bei Stundung, Hinterziehung oder Aussetzung der Vollziehung.') ] },
  { id: 'ort', fach: 'USt', titel: 'Ort der Leistung', zweige: [
    z('§ 3 Abs. 6–8 UStG', /§ ?3 Abs\. ?[678]\b.*UStG/, 'Lieferung: bewegt (Beginn der Beförderung) oder ruhend; Abs. 8 bei Einfuhr.'),
    z('§ 3a UStG', /§§? ?3a\b.*UStG/, 'Sonstige Leistung: erst Sonderregeln, dann Empfängerort (Unternehmer) oder Sitzort des Leistenden.'),
    z('§ 3b UStG', /§§? ?3b\b.*UStG/, 'Beförderung (Personen; Güter an Nichtunternehmer) und verbundene Leistungen.'),
    z('§ 3c UStG', /§§? ?3c\b.*UStG/, 'Fernverkauf: Ort, an dem die Beförderung oder Versendung endet.') ] },
  { id: 'wertabgabe', fach: 'USt', titel: 'Entnahmen und Verwendungen', zweige: [
    z('§ 3 Abs. 1b UStG', /§ ?3 Abs\. ?1b\b.*UStG/, 'Wertabgabe von Gegenständen: der Lieferung gleichgestellt.'),
    z('§ 3 Abs. 9a UStG', /§ ?3 Abs\. ?9a\b.*UStG/, 'Verwendung oder sonstige Leistung für unternehmensfremde Zwecke: der sonstigen Leistung gleichgestellt.') ] },
  { id: 'berichtigung', fach: 'USt', titel: 'Steuer oder Vorsteuer berichtigen', zweige: [
    z('§ 15a UStG', /§§? ?15a\b.*UStG/, 'Die für den Vorsteuerabzug maßgebenden Verwendungsverhältnisse ändern sich.'),
    z('§ 17 UStG', /§§? ?17\b.*UStG/, 'Die Bemessungsgrundlage ändert sich (oder wird uneinbringlich).') ] },
  { id: 'abzug', fach: 'ESt', titel: 'Wo wird abgezogen?', zweige: [
    z('§ 9 EStG', /§§? ?9\b.*EStG/, 'Werbungskosten: durch eine Überschusseinkunftsart veranlasst.'),
    z('§ 10 EStG', /§§? ?10\b.*EStG/, 'Sonderausgaben: nur die gesetzlich genannten Aufwendungen.'),
    z('§§ 33–33b EStG', /§§? ?33[ab]?\b.*EStG/, 'Außergewöhnliche Belastungen: zwangsläufig und außergewöhnlich oder ein Sonderfall.'),
    z('§ 12 EStG', /§§? ?12\b.*EStG/, 'Lebensführung: nicht abziehbar, soweit nichts anderes bestimmt ist.') ] },
  { id: 'bewertung', fach: 'BilR', titel: 'Bewerten', zweige: [
    z('§ 6 Abs. 1 Nr. 1 EStG', /§ ?6 Abs\. ?1 Nr\. ?1\b(?!a).*EStG/, 'Abnutzbares Anlagevermögen.'),
    z('§ 6 Abs. 1 Nr. 2 EStG', /§ ?6 Abs\. ?1 Nr\. ?2\b.*EStG/, 'Andere Wirtschaftsgüter: Grund und Boden, Beteiligungen, Umlaufvermögen.'),
    z('§ 6 Abs. 1 Nr. 3 EStG', /§ ?6 Abs\. ?1 Nr\. ?3\b(?!a).*EStG/, 'Verbindlichkeiten.'),
    z('§ 6 Abs. 1 Nr. 3a EStG', /§ ?6 Abs\. ?1 Nr\. ?3a\b.*EStG/, 'Rückstellungen.'),
    z('§ 6 Abs. 1 Nr. 4–5 EStG', /§ ?6 Abs\. ?1 Nr\. ?[45]\b.*EStG/, 'Entnahmen und Einlagen.') ] },
];

export const zweigVon = (g, q) => g.zweige.find((x) => x.muster.test(String(q.norm || '').split(';')[0]));

// Reihum aus den Zweigen ziehen; Fälle bleiben außen vor (sie laufen immer vollständig)
export function mischen(g, fragen, n = 12, rang = () => Math.random()) {
  const toepfe = g.zweige.map((x) => fragen.filter((q) => !q.fall && zweigVon(g, q) === x)
    .map((q) => [rang(q), q]).sort((a, b) => a[0] - b[0]).map((p) => p[1])).filter((t) => t.length);
  if (toepfe.length < 2) return [];
  const out = [];
  while (out.length < n && toepfe.some((t) => t.length)) {
    const runde = toepfe.filter((t) => t.length).map((t) => t.shift()).sort(() => Math.random() - 0.5);
    out.push(...runde.slice(0, n - out.length));
  }
  return out;
}
