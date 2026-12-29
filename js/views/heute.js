import { progress, activeProfile, today, syncState } from '../store.js';
import { db, fachName, loginHint, questionsFor } from '../content.js';
import { isNew, isDue, neuLimit, newToday, istBasis } from '../srs.js';
import * as P from '../plan.js';
import { stunden } from './plan.js';
import { esc, pct } from '../ui.js';
import { alleFaelle, offenePunkte, stand as fallStand } from '../faelle.js';
import { pfad } from './faelle.js';
import { CONFIG } from '../config.js';

export function render(view) {
  const p = activeProfile();
  const faecher = progress.settings.faecher;
  const cards = db.cards.filter((c) => faecher.includes(c.fach));
  const perFach = CONFIG.faecher.filter((f) => faecher.includes(f.id)).map((f) => {
    const bl = db.blocks.filter((b) => b.fach === f.id);
    const score = bl.reduce((s, b) => s + (progress.blocks[b.id]?.status || 0), 0);
    return { ...f, pct: pct(score, bl.length * 3) };
  });
  const next = db.blocks.filter((b) => faecher.includes(b.fach) && (progress.blocks[b.id]?.status || 0) < 3).sort((a, b) => a.stufe - b.stufe)[0];
  // Gesamtstand über alle Karten und Fragen der gewählten Fächer
  const stand = () => {
    const qs = questionsFor({ faecher }); if (!cards.length && !qs.length) return '';
    const n = { sicher: 0, gelernt: 0, fehler: 0, neu: 0 };
    cards.forEach((c) => { const s = progress.cards[c.id]; n[isNew(c.id) ? 'neu' : s.reps === 0 ? 'fehler' : s.ivl >= 21 ? 'sicher' : 'gelernt']++; });
    qs.forEach((q) => { const a = progress.answers[q.id]?.ok; n[!a?.length ? 'neu' : !a.at(-1) ? 'fehler' : a.slice(-2).length === 2 && a.slice(-2).every(Boolean) ? 'sicher' : 'gelernt']++; });
    const sum = cards.length + qs.length, L = { sicher: 'Sicher', gelernt: 'Gelernt', fehler: 'Zuletzt falsch', neu: 'Neu' };
    return `<h2>Gesamtstand</h2><div class="panel stack"><div class="stand" aria-hidden="true">${Object.keys(L).map((k) => (n[k] ? `<i class="stand--${k}" style="flex-grow:${n[k]}"></i>` : '')).join('')}</div>
      <div class="stand-leg small">${Object.entries(L).map(([k, l]) => `<span><i class="stand--${k}"></i>${l} <b>${n[k]}</b></span>`).join('')}</div>
      <p class="small muted">${sum} Karten und Fragen. Sicher heißt: Karte mit mindestens 21 Tagen Abstand oder Frage zweimal hintereinander richtig.</p></div>`;
  };
  const lastExam = progress.exams.at(-1);
  const hour = new Date().getHours();
  const hello = hour < 11 ? 'Guten Morgen' : hour < 18 ? 'Hallo' : 'Guten Abend';

  // Falltrainer: der Fall, der als Nächstes dran ist
  const offen = offenePunkte().length, faelle = alleFaelle();
  const fall = faelle.find((f) => !fallStand(f.id).versuche?.length) || [...faelle].sort((a, b) => fallStand(a.id).versuche.at(-1).t - fallStand(b.id).versuche.at(-1).t)[0];
  const letzter = fall && fallStand(fall.id).versuche?.at(-1);
  // Heute dran: feste Reihenfolge, das erste Offene ist der Hauptknopf
  const pl = P.plan(), h = today(), ab = P.abschnitt(h, pl), fw = P.faelleWoche();
  const due = cards.filter((c) => isDue(c.id)).length, neu = Math.max(0, Math.min(neuLimit() - newToday(), cards.filter((c) => isNew(c.id)).length));
  // Bis zum Hauptstudium zählt das Grundgerüst (Lernblöcke der Stufe 1)
  const basis = cards.filter(istBasis), basisDa = basis.filter((c) => !isNew(c.id)).length, ids = new Set(db.blocks.filter((b) => b.stufe === 1).map((b) => b.id));
  const fragen = ab === 'fit' ? questionsFor({ faecher }).filter((q) => ids.has(q.block)) : [], beginn = new Date().setHours(0, 0, 0, 0);
  const geprueft = fragen.filter((q) => (progress.answers[q.id]?.t || 0) >= beginn).length, zielF = Math.min(10, fragen.length);
  const liste = [
    { n: due, titel: 'Karten wiederholen', info: `${due} fällig`, min: due * 0.5, href: '#/karten/wdh', da: cards.length },
    { n: neu, titel: 'Neue Karten', info: `${neu} für heute, ${ab === 'fit' && basisDa < basis.length ? 'Grundgerüst zuerst' : 'Prio A zuerst'}`, min: neu, href: '#/karten/neu', da: cards.length && ab !== 'vorbei' && (neu || newToday()) },
    { n: Math.max(0, zielF - geprueft), titel: 'Grundlagen prüfen', info: `${Math.min(geprueft, zielF)} von ${zielF} Fragen beantwortet`, min: zielF - geprueft, href: '#/pruefen/grundlagen', da: zielF },
    { n: offen, titel: 'Vergessene Punkte', info: `${offen} aus deinen Fällen`, min: offen * 2, href: '#/faelle/wiederholen', da: Object.keys(progress.punkte).length },
    { n: Math.max(0, fw.ziel - fw.n), titel: ab === 'klausur' ? 'Fall oder Klausur schreiben' : 'Fall schreiben', info: `${fw.n} von ${fw.ziel} in dieser Woche`, min: fall?.minuten || 45, href: fall ? `#/faelle/${fall.id}` : '#/pruefen', da: fw.ziel, woche: true },
  ].filter((x) => x.da);
  if (ab === 'klausur') liste.unshift(liste.splice(liste.findIndex((x) => x.woche), 1)[0]);
  const reihe = liste.filter(Boolean), dran = reihe.find((x) => x.n > 0), zeile = (x) => `<a class="todo ${x.n ? '' : 'fertig'} ${x === dran ? 'dran' : ''}" href="${x.href}"><i class="haken" aria-hidden="true">${x.n ? '' : '✓'}</i><span><b>${x.titel}</b><br><span class="small muted">${x.n || x.woche ? x.info : 'erledigt'}</span></span><span class="small muted">${x.n ? `${Math.max(1, Math.round(x.min))} Min.` : ''}</span></a>`;
  const zeit = P.wochenzeit(), zielW = P.wochenziel(), folge = P.wochenFolge(), art = P.artAm(h, pl);

  view.innerHTML = `
    <div class="head"><div><h1>${hello}, ${esc(p.name)}</h1><div class="sub">${new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}${p.session ? ` · Sync ${syncState.status}` : ''}</div></div><div class="head-btns"><a class="btn btn--ghost" href="#/gesetze">Gesetze</a><a class="btn btn--ghost" href="#/suche">Suche</a></div></div>
    ${loginHint()}
    <section class="panel hero">
      <div class="row"><h2>${ab === 'fit' ? 'Fit fürs Hauptstudium' : ab === 'karten' ? 'Heute dran' : ab === 'klausur' ? 'Klausurphase' : 'Nach der Prüfung'}</h2><span class="spacer"></span><a class="pill pill--alt" href="#/plan">${ab === 'vorbei' ? 'Lernplan anpassen' : ab === 'fit' ? `noch ${P.tage(h, pl.hauptstudium)} Tage` : `noch ${P.tage(h, pl.pruefung)} Tage${pl.vorlaeufig ? ' (Termin prüfen)' : ''}`}</a></div>
      ${ab === 'fit' && basis.length ? `<div><div class="row small"><span>Grundgerüst einmal gesehen</span><span class="spacer"></span><b>${basisDa}/${basis.length}</b></div><div class="bar"><i style="width:${pct(basisDa, basis.length)}%"></i></div></div>` : ''}
      <div class="todos">${reihe.map(zeile).join('') || '<p class="muted">Lade zuerst Inhalte, dann entsteht hier dein Tagesplan.</p>'}</div>
      ${dran ? `<a class="btn btn--primary btn--block" href="${dran.href}">${dran.titel}</a>` : reihe.length ? '<p><b>Alles geschafft.</b> Wenn du noch Lust hast, nimm dir weitere Karten vor.</p><a class="btn btn--block" href="#/karten/mehr">10 weitere Karten</a>' : ''}
    </section>
    <div class="today">
      <section class="panel due-card">
        <h2 style="margin:0">Diese Woche</h2>
        <div class="ringzeile"><div class="ring" style="--p:${Math.min(100, pct(zeit, zielW))}" role="img" aria-label="${stunden(zeit)} von ${stunden(zielW)} Stunden"><b>${stunden(zeit)}</b><span>von ${stunden(zielW)} Std.</span></div>
        <div class="small muted">${art === 'theorie' ? 'Theoriephase' : 'Praxisphase'}<br>${folge ? `${folge} ${folge === 1 ? 'Woche' : 'Wochen'} in Folge geschafft` : zeit >= zielW ? 'Wochenziel geschafft' : `noch ${stunden(zielW - zeit)} Std. bis zum Wochenziel`}</div></div>
        <a class="btn" href="#/plan">Lernplan öffnen</a>
      </section>
      <section class="panel stack">
        <h2 style="margin:0">Prüfungsreife</h2>
        <div class="fach-list">${perFach.map((f) => `<div class="fach-row"><b>${f.id}</b><div class="bar"><i style="width:${f.pct}%"></i></div><span>${f.pct} %</span></div>`).join('')}</div>
        <p class="small muted">Berechnet aus deiner Einschätzung der Lernblöcke.</p>
        <a class="btn" href="#/bloecke">Lernblöcke öffnen</a>
      </section>
    </div>
    ${fall ? `<h2>Klausurtechnik</h2><a class="panel fall-karte" href="#/faelle/${fall.id}"><h3>${esc(fall.titel)}</h3>${pfad(fall, letzter && new Set(letzter.ok))}</a>` : ''}
    ${stand()}
    ${next ? `<h2>Als Nächstes</h2>
    <a class="reg-item" href="#/bloecke/${next.id}" data-status="${progress.blocks[next.id]?.status || 0}" style="text-decoration:none;color:inherit">
      <span class="code">${next.id}</span><span><span class="title">${esc(next.titel)}</span><br><span class="meta">${fachName(next.fach)} · Stufe ${next.stufe}</span></span><span class="prio">${next.prio}</span></a>` : ''}
    ${lastExam ? `<h2>Letzte Prüfung</h2><div class="panel row"><div><b>${pct(lastExam.right, lastExam.n)} %</b> richtig · ${lastExam.n} Fragen · ${lastExam.mode === 'klausur' ? 'Klausurmodus' : 'Training'}</div><span class="spacer"></span><a class="btn" href="#/pruefen">Neue Runde</a></div>` : ''}
  `;
}
export const onStoreChange = () => { const v = document.getElementById('view'); if (location.hash.startsWith('#/heute') || !location.hash) render(v); };
