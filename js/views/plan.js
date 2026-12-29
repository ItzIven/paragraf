import { progress, commit, today } from '../store.js';
import { db } from '../content.js';
import { isNew, newToday, istBasis, neuLimit } from '../srs.js';
import * as P from '../plan.js';
import { CONFIG } from '../config.js';
import { esc, toast, pct } from '../ui.js';

const kurz = (iso) => P.datum(iso).toLocaleDateString('de-DE', { day: 'numeric', month: 'short', year: 'numeric' });
export const stunden = (sek) => (sek / 3600).toLocaleString('de-DE', { maximumFractionDigits: 1 });

// Zusammenhängende Theoriezeiten von heute bis zur Prüfung
function theorie(p, h) {
  const out = []; let a = null;
  for (let d = h; d <= P.plus(p.pruefung, 1); d = P.plus(d, 1)) { const t = d <= p.pruefung && P.artAm(d, p) === 'theorie'; if (t && !a) a = d; if (!t && a) { out.push({ von: a, bis: P.plus(d, -1) }); a = null; } }
  return out;
}
// Zeitstrahl vom heutigen Tag bis zur Prüfung
export function strahl(p = P.plan()) {
  const h = today(), n = P.tage(h, p.pruefung); if (n <= 0) return '';
  const x = (iso) => Math.max(0, Math.min(100, (P.tage(h, iso) / n) * 100));
  const mon = []; for (let d = new Date(P.datum(h).getFullYear(), P.datum(h).getMonth() + 1, 1, 12); today(d) < p.pruefung; d.setMonth(d.getMonth() + 1)) mon.push(today(d));
  const jede = Math.ceil(mon.length / 8);
  return `<div class="strahl" role="img" aria-label="Von heute bis zur Prüfung: Karten bis ${kurz(p.kartenBis)}, danach Klausuren bis ${kurz(p.pruefung)}">
    <div class="st-bahn"><i class="st-karten" style="width:${x(p.kartenBis)}%"></i>${theorie(p, h).map((f) => `<i class="st-theorie" style="left:${x(f.von)}%;width:${Math.max(1, x(f.bis) - x(f.von))}%"></i>`).join('')}</div>
    <i class="kn an" style="left:0"></i>${p.hauptstudium > h ? `<i class="kn kn--start an" style="left:${x(p.hauptstudium)}%"></i>` : ''}${p.kartenBis > h ? `<i class="kn kn--abgegrenzt an" style="left:${x(p.kartenBis)}%"></i>` : ''}<i class="kn kn--ergebnis an" style="left:100%"></i>
    <div class="st-mon small muted">${mon.filter((_, i) => i % jede === 0).map((m) => `<span style="left:${x(m)}%">${P.datum(m).toLocaleDateString('de-DE', { month: 'short' })}</span>`).join('')}</div></div>
    <div class="pfad-leg small muted"><span><i class="kn an"></i>heute</span>${p.hauptstudium > h ? '<span><i class="kn kn--start an"></i>Hauptstudium</span>' : ''}<span><i class="kn kn--abgegrenzt an"></i>Karten einmal gesehen</span><span><i class="kn kn--ergebnis an"></i>Prüfung</span>${theorie(p, h).length ? '<span><i class="st-muster"></i>Theorie</span>' : ''}</div>`;
}

export function render(view) {
  const p = P.plan(), h = today();
  const karten = db.cards.filter((c) => progress.settings.faecher.includes(c.fach)), offen = karten.filter((c) => isNew(c.id)).length;
  const fit = h < p.hauptstudium, basis = karten.filter(istBasis), basisOffen = basis.filter((c) => isNew(c.id)).length, rest = fit && p.auto ? P.uebrig(basisOffen, P.plus(p.hauptstudium, -1), h, p) : 0;
  const bsp = (art) => P.neueAm(offen, newToday(), h, { ...p, phasen: p.phasen.filter((f) => !(f.von <= h && h <= f.bis)).concat({ von: h, bis: h, art }) });
  const erste = Object.keys(progress.zeit).sort()[0] || h, w = P.wochen(Math.max(1, Math.min(8, P.tage(P.montag(erste), P.montag(h)) / 7 + 1))), hoch = Math.max(...w.map((x) => Math.max(x.zeit, x.ziel)), 1);
  view.innerHTML = `
    <div class="head"><div><h1>Lernplan</h1><div class="sub">${h > p.pruefung ? 'Der Prüfungstermin ist vorbei' : `${fit ? `Noch ${P.tage(h, p.hauptstudium)} Tage bis zum Hauptstudium, ` : 'Noch '}${P.tage(h, p.pruefung)} Tage bis zur Prüfung`}</div></div></div>
    ${p.vorlaeufig ? '<div class="notice"><p>Der Prüfungstermin ist nur eine Annahme. Trage den echten Termin ein, sobald du ihn kennst.</p></div>' : ''}
    <section class="panel stack">${strahl(p)}
      <p>${h > p.pruefung ? 'Trage einen neuen Termin ein, wenn du weiter nach Plan lernen willst.' : !karten.length ? 'Noch keine Karten geladen.' : !offen ? 'Alle Karten hast du mindestens einmal gesehen.' : h <= p.kartenBis ? (p.auto ? `<b>${offen} neue Karten</b> bis ${kurz(p.kartenBis)}. ${fit ? `Bis zum Hauptstudium sind es rund ${neuLimit()} am Tag, danach weniger.` : `Das sind zurzeit rund ${bsp('praxis')} an einem Praxistag und ${bsp('theorie')} an einem Theorietag.`}` : `<b>${offen} neue Karten</b> offen. Mit ${progress.settings.newPerDay} am Tag ${progress.settings.newPerDay * (P.tage(h, p.kartenBis) + 1) >= offen ? 'schaffst du das' : 'schaffst du das nicht'} bis ${kurz(p.kartenBis)}.`) : `<b>${offen} Karten</b> hast du noch nie gesehen. Sie werden jetzt zügig nachgeholt.`}</p></section>
    ${fit && basis.length ? `<h2>Fit fürs Hauptstudium</h2><section class="panel stack"><p>${basisOffen ? `Bis zum ${kurz(P.plus(p.hauptstudium, -1))} steht das Grundgerüst: noch <b>${basisOffen} von ${basis.length} Karten</b>.${rest ? ` Mit deiner Lernzeit bleiben rund ${rest} davon übrig. Plane mehr Stunden ein oder lass ein Fach später folgen.` : ''}` : '<b>Das ganze Grundgerüst hast du einmal gesehen.</b> Jetzt geht es mit den Rechenblöcken weiter.'}</p>
      <div class="fach-list">${CONFIG.faecher.map((f) => { const k = basis.filter((c) => c.fach === f.id), n = k.filter((c) => !isNew(c.id)).length; return k.length ? `<div class="fach-row"><b>${f.id}</b><div class="bar"><i style="width:${pct(n, k.length)}%"></i></div><span>${n}/${k.length}</span></div>` : ''; }).join('')}</div>
      <p class="small muted">Grundgerüst sind die Lernblöcke der Stufe 1. BdG gehört nicht dazu, das Fach baut darauf auf.</p></section>` : ''}
    <h2>Lernzeit</h2>
    <section class="panel stack"><div class="wochen" role="img" aria-label="${w.map((x) => `${stunden(x.zeit)} von ${stunden(x.ziel)} Stunden`).join(', ')}">${w.map((x, i) => `<div class="${x.zeit >= x.ziel && x.ziel ? 'voll' : ''}"><span class="saeule"><i style="height:${pct(x.zeit, hoch)}%"></i><em style="bottom:${pct(x.ziel, hoch)}%"></em></span><small>${i === w.length - 1 ? 'jetzt' : P.datum(x.m).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' })}</small></div>`).join('')}</div>
      <p class="small muted">Säule = gelernt, Linie = Wochenziel. Gezählt wird, solange du auf Lernseiten aktiv bist.</p>
      <div class="field"><label for="hand">Heute außerhalb der App gelernt (Minuten)</label><input class="input" id="hand" type="number" inputmode="numeric" min="0" max="900" step="5" value="${Math.round(P.vonHand() / 60)}"></div></section>
    <h2>Termine und Umfang</h2>
    <form class="panel stack" id="f" novalidate>
      <div class="field"><label for="hs">Beginn des Hauptstudiums</label><input class="input" type="date" id="hs" value="${p.hauptstudium}" required></div>
      <div class="zwei"><div class="field"><label for="pr">Prüfungstermin (erster Tag)</label><input class="input" type="date" id="pr" value="${p.pruefung}" required></div>
      <div class="field"><label for="kb">Alle Karten einmal gesehen bis</label><input class="input" type="date" id="kb" value="${p.kartenBis}" required></div>
      <div class="field"><label for="hp">Stunden je Woche in der Praxis</label><input class="input" type="number" id="hp" min="1" max="60" step="0.5" value="${p.praxis}"></div>
      <div class="field"><label for="ht">Stunden je Woche in der Theorie</label><input class="input" type="number" id="ht" min="1" max="60" step="0.5" value="${p.theorie}"></div>
      <div class="field"><label for="fl">Fälle je Woche, solange Karten dran sind</label><input class="input" type="number" id="fl" min="0" max="20" value="${p.faelleLern}"></div>
      <div class="field"><label for="fk">Fälle je Woche in der Klausurphase</label><input class="input" type="number" id="fk" min="0" max="20" value="${p.faelleKlausur}"></div></div>
      <label class="schalter"><input type="checkbox" id="au" ${p.auto ? 'checked' : ''}><span>Neue Karten automatisch verteilen</span></label>
      <div class="field" id="npf" ${p.auto ? 'hidden' : ''}><label for="np">Neue Karten pro Tag</label><input class="input" type="number" id="np" min="0" max="100" value="${progress.settings.newPerDay}"></div>
      <button class="btn btn--primary btn--block">Speichern</button></form>
    <h2>Theorie- und Praxiszeiträume</h2>
    <section class="panel stack"><p class="small muted">Ohne Eintrag zählt alles vor dem Hauptstudium als Praxis und alles danach als Theorie. Trage nur Abweichungen ein, zum Beispiel Praxiswochen im Hauptstudium.</p>
      ${p.phasen.map((f, i) => ({ f, i })).sort((a, b) => (a.f.von < b.f.von ? -1 : 1)).map(({ f, i }) => `<div class="row phase"><b>${f.art === 'theorie' ? 'Theorie' : 'Praxis'}</b><span>${kurz(f.von)} bis ${kurz(f.bis)}</span><span class="spacer"></span><button class="btn btn--ghost" data-weg="${i}" aria-label="Zeitraum ab ${kurz(f.von)} entfernen">Entfernen</button></div>`).join('')}
      <form id="ph" class="stack" novalidate><div class="chips" style="margin:0">${[['praxis', 'Praxis'], ['theorie', 'Theorie']].map(([k, l], i) => `<button type="button" class="chip" data-art="${k}" aria-pressed="${!i}">${l}</button>`).join('')}</div>
        <div class="zwei"><div class="field"><label for="von">Von</label><input class="input" type="date" id="von"></div><div class="field"><label for="bis">Bis</label><input class="input" type="date" id="bis"></div></div>
        <button class="btn btn--block">Zeitraum hinzufügen</button></form></section>`;
  const $ = (q) => view.querySelector(q), zahl = (q, min, max, alt) => { const n = Number($(q).value); return Number.isFinite(n) && $(q).value !== '' ? Math.min(max, Math.max(min, n)) : alt; };
  let art = 'praxis';
  $('#au').onchange = () => { $('#npf').hidden = $('#au').checked; };
  $('#hand').onchange = () => { P.setVonHand(Math.round(zahl('#hand', 0, 900, 0)) * 60); toast('Lernzeit gespeichert'); render(view); };
  $('#f').onsubmit = (e) => {
    e.preventDefault();
    const neu = { hauptstudium: $('#hs').value, pruefung: $('#pr').value, kartenBis: $('#kb').value, praxis: zahl('#hp', 1, 60, 5), theorie: zahl('#ht', 1, 60, 10), faelleLern: Math.round(zahl('#fl', 0, 20, 1)), faelleKlausur: Math.round(zahl('#fk', 0, 20, 3)), auto: $('#au').checked };
    const f = P.pruefePlan({ ...p, ...neu }); if (f) return toast(f);
    if (neu.pruefung !== p.pruefung) neu.vorlaeufig = false;
    if (!neu.auto) progress.settings.newPerDay = Math.round(zahl('#np', 0, 100, 15));
    P.setPlan(neu); toast('Lernplan gespeichert'); render(view); window.scrollTo(0, 0);
  };
  view.querySelectorAll('[data-art]').forEach((b) => b.onclick = () => { art = b.dataset.art; view.querySelectorAll('[data-art]').forEach((x) => x.setAttribute('aria-pressed', x === b)); });
  $('#ph').onsubmit = (e) => { e.preventDefault(); const phasen = [...p.phasen, { von: $('#von').value, bis: $('#bis').value, art }], f = P.pruefePlan({ ...p, phasen }); if (f) return toast(f); const y = window.scrollY; P.setPlan({ phasen }); toast('Zeitraum gespeichert'); render(view); window.scrollTo(0, y); };
  view.querySelectorAll('[data-weg]').forEach((b) => b.onclick = () => { const y = window.scrollY; P.setPlan({ phasen: p.phasen.filter((_, i) => i !== Number(b.dataset.weg)) }); render(view); window.scrollTo(0, y); });
}
