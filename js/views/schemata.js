import { db, fachName, blockById } from '../content.js';
import { CONFIG } from '../config.js';
import { esc, rich } from '../ui.js';
import { onlyLaw } from '../normen.js';
import { gesetzButton, bindGesetz, nl, nlFrage } from '../gesetz.js';
import { herkunft } from '../marken.js';

let fach = null;

// #/schemata · #/schemata/<id>
export function render(view, [id]) {
  if (id) return detail(view, db.schemas.find((s) => s.id === id));
  const groups = CONFIG.faecher.map((f) => ({ ...f, items: db.schemas.filter((s) => s.fach === f.id) }));
  fach ||= groups.find((g) => g.items.length)?.id || 'AO';
  const g = groups.find((x) => x.id === fach), bl = {};
  g.items.forEach((s) => (bl[s.block || g.id] ||= []).push(s));
  view.innerHTML = `
    <div class="head"><div><h1>Prüfungsschemata</h1><div class="sub">Lesen oder Schritt für Schritt aus dem Kopf aufbauen</div></div></div>
    <div class="chips" role="group" aria-label="Fach">${groups.map((x) => `<button class="chip" data-f="${x.id}" aria-pressed="${x.id === fach}">${x.id} (${x.items.length})</button>`).join('')}</div>
    ${Object.keys(bl).sort().map((b) => `<section><h2>${esc(blockById(b)?.titel || g.name)} <small class="muted">${esc(b)}</small></h2>
      <div class="schema-list">${bl[b].map((s) => `<a class="reg-item reg-item--plain" href="#/schemata/${s.id}" data-status="0"><span><span class="title">${esc(s.titel)}</span><br><span class="meta">${s.schritte.length} Schritte</span></span></a>`).join('')}</div></section>`).join('') || '<div class="empty small">Noch keine Schemata für dieses Fach.</div>'}`;
  view.querySelectorAll('[data-f]').forEach((b) => b.onclick = () => { fach = b.dataset.f; render(view, []); });
}

function detail(view, s) {
  if (!s) { view.innerHTML = '<div class="empty">Schema nicht gefunden. <a href="#/schemata">Zur Übersicht</a></div>'; return; }
  let mode = 'lesen', revealed = 0;
  const draw = () => {
    const recall = mode === 'abrufen';
    const alle = s.schritte.map((x) => x.norm || '').join('; '), sn = (st) => (onlyLaw(st.norm) ? st.norm : alle); // Schritt ohne Gesetz: aus dem ganzen Schema
    view.innerHTML = `
      <div class="session-top"><a class="btn btn--ghost" href="#/schemata" aria-label="Zur Übersicht">←</a><span class="small muted">${fachName(s.fach)}${s.block ? ` · ${esc(s.block)} ${esc(blockById(s.block)?.titel || '')}` : ''}</span><span class="spacer"></span>${gesetzButton()}</div>
      <h1>${esc(s.titel)}</h1>
      ${s.einleitung ? `<p class="lead">${nlFrage(esc(s.einleitung))}</p>` : ''}
      <div class="chips" role="group" aria-label="Modus">
        <button class="chip" data-m="lesen" aria-pressed="${!recall}">Lesen</button>
        <button class="chip" data-m="abrufen" aria-pressed="${recall}">Aus dem Kopf</button>
      </div>
      ${recall ? '<p class="small muted">Überlege dir zuerst den nächsten Prüfungsschritt mit Norm, dann deck ihn auf.</p>' : ''}
      <ol class="steps" style="list-style:none;padding:0;margin:18px 0 0 12px">
        ${s.schritte.map((st, i) => {
          if (recall && i > revealed) return '';
          const hidden = recall && i === revealed;
          return `<li class="step ${recall && i < revealed ? 'done' : ''} ${hidden ? 'current' : ''}">
            ${hidden ? `<button class="btn" id="reveal">Schritt ${i + 1} aufdecken</button>` : `
            <h3>${nl(esc(st.titel || st.norm || `Schritt ${i + 1}`), sn(st))}</h3>
            ${st.norm && st.titel ? `<div class="norm">${nl(esc(st.norm), sn(st))}</div>` : ''}
            ${st.detail ? `<div class="detail">${nl(rich(st.detail), sn(st))}</div>` : ''}
            ${st.falle ? `<div class="trap"><b>Klausurfalle:</b> ${nl(esc(st.falle), sn(st))}</div>` : ''}`}
          </li>`; }).join('')}
      </ol>
      ${recall && revealed >= s.schritte.length ? '<div class="panel"><b>Schema vollständig.</b> <span class="muted">Wie viele Schritte hattest du richtig im Kopf?</span></div>' : ''}
      ${s.hinweise?.length ? `<div class="panel stack small"><b>Hinweise</b><ul class="why-list">${s.hinweise.map((h) => `<li>${nl(esc(h), alle)}</li>`).join('')}</ul></div>` : ''}
      ${s.quelle ? `<p class="small muted">Grundlage: ${esc(s.quelle)}</p>` : ''}${herkunft(s)}`;
    view.querySelectorAll('[data-m]').forEach((b) => b.onclick = () => { mode = b.dataset.m; revealed = 0; draw(); });
    bindGesetz(view);
    view.querySelector('#reveal')?.addEventListener('click', () => { revealed++; draw(); });
  };
  draw();
}
