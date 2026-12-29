import { esc, sheet, toast, pct, shuffle } from '../ui.js';
import { gesetzButton, bindGesetz, normChips, nl, nlNorm } from '../gesetz.js';
import * as F from '../faelle.js';

// #/faelle · #/faelle/<id>[/lesen|luecken|schreiben] · #/faelle/wiederholen
export function render(view, [id, stufe]) {
  if (id === 'wiederholen') return wiederholen(view);
  const f = id && F.fallById(id);
  if (!f) return uebersicht(view);
  return ({ lesen, luecken, schreiben }[stufe] || detail)(view, f);
}
const go = (h) => { location.hash = h; };
const absatz = (t) => t.split('\n').filter((x) => x.trim()).map((x) => `<p>${esc(x)}</p>`).join('');
const KURZ = { geprueft: 'geprüft', abgegrenzt: 'abgegrenzt', ergebnis: 'Ergebnis' };
const marke = (art) => `<span class="art art--${art}"><i class="kn kn--${art}"></i>${KURZ[art]}</span>`;
const top = (f, titel, extra = '') => `<div class="session-top"><a class="btn btn--ghost" href="#/faelle/${f.id}" aria-label="Zurück zum Fall">←</a><b class="ft-titel">${titel}</b><span class="spacer"></span>${extra}</div>`;

// Prüfungspfad: jeder Knoten ist ein Punkt der Musterlösung. Form = Art, gefüllt = geschrieben.
export function pfad(f, ok, { legende = false } = {}) {
  const art = Object.keys(F.ARTEN).map((a) => { const p = f.punkte.filter((x) => x.art === a); return `${F.ARTEN[a]} ${ok ? `${p.filter((x) => ok.has(x.id)).length} von ` : ''}${p.length}`; }).join(', ');
  return `<div class="pfad" role="img" aria-label="${esc(art)}">${f.aufgaben.map((a) => `<div class="pfad-a"><span>${esc(a.id)}</span>${f.punkte.filter((p) => p.aufgabe === a.id).map((p) => `<i class="kn kn--${p.art} ${ok?.has(p.id) ? 'an' : ''}"></i>`).join('')}</div>`).join('')}</div>
    ${legende ? `<div class="pfad-leg small muted">${Object.entries(F.ARTEN).map(([k, l]) => `<span><i class="kn kn--${k} an"></i>${l}</span>`).join('')}</div>` : ''}`;
}

const quotenPanel = () => {
  const q = F.quoten(); if (!q.geprueft.n) return '';
  return `<h2>Deine Klausurtechnik</h2><div class="panel stack">${Object.entries(F.ARTEN).map(([k, l]) => `<div class="tq tq--${k}"><span><i class="kn kn--${k} an"></i>${l}</span><div class="bar"><i style="width:${pct(q[k].ok, q[k].n)}%"></i></div><b>${q[k].ok}/${q[k].n}</b></div>`).join('')}<p class="small muted">Aus deinem letzten Versuch je Fall.</p></div>`;
};

function uebersicht(view) {
  const faelle = F.alleFaelle(), due = F.offenePunkte();
  view.innerHTML = `
    <div class="head"><div><h1>Falltrainer</h1><div class="sub">Alles hinschreiben, sauber abgrenzen</div></div></div>
    ${due.length ? `<section class="panel vergessen"><div><b>${due.length} ${due.length === 1 ? 'vergessener Punkt' : 'vergessene Punkte'}</b><br><span class="small muted">Kommen so lange wieder, bis sie sitzen.</span></div><a class="btn btn--primary" href="#/faelle/wiederholen">Wiederholen</a></section>` : ''}
    ${quotenPanel()}
    <h2>Fälle</h2>
    <div class="fall-liste">${faelle.map((f) => { const s = F.stand(f.id), v = s.versuche?.at(-1), e = F.entwurf(f.id);
      return `<a class="panel fall-karte" href="#/faelle/${f.id}"><div class="row small muted"><span>${esc(f.fach)}</span><span>${f.punkte.length} Punkte</span><span>${f.minuten} Min.</span><span class="spacer"></span>${e ? '<span class="pill pill--mid">Entwurf</span>' : v ? `<span class="pill pill--${pct(v.ok.length, v.n) >= 80 ? 'ok' : pct(v.ok.length, v.n) >= 50 ? 'mid' : 'bad'}">${v.ok.length}/${v.n}</span>` : ''}</div>
        <h3>${esc(f.titel)}</h3><p class="small muted">${esc(f.kurz)}</p>${pfad(f, v && new Set(v.ok))}</a>`; }).join('') || '<div class="empty">Die Fälle konnten nicht geladen werden. Öffne die App einmal mit Internetverbindung.</div>'}</div>`;
}

const svPanel = (f, offen) => `<details class="panel sv" ${offen ? 'open' : ''}><summary><b>Sachverhalt und Aufgaben</b></summary><div class="sv-text">${absatz(f.sachverhalt)}<ol class="aufgaben">${f.aufgaben.map((a) => `<li>${esc(a.text)}</li>`).join('')}</ol></div></details>`;

function detail(view, f) {
  const s = F.stand(f.id), v = s.versuche?.at(-1), e = F.entwurf(f.id);
  const st = (href, nr, titel, text, info) => `<a class="stufe ${info ? 'fertig' : ''}" href="#/faelle/${f.id}/${href}"><span class="nr">${nr}</span><span><b>${titel}</b><br><span class="small muted">${text}</span></span><span class="small">${info || ''}</span></a>`;
  view.innerHTML = `<div class="session-top"><a class="btn btn--ghost" href="#/faelle" aria-label="Zurück zur Übersicht">←</a><span class="spacer"></span>${gesetzButton()}</div>
    <div class="head"><div><h1>${esc(f.titel)}</h1><div class="sub">${esc(f.kurz)}</div></div></div>
    <div class="stufen">
      ${st('lesen', 1, 'Musterlösung lesen', 'Sehen, wie eine vollständige Lösung aufgebaut ist', s.gelesen ? 'gelesen' : '')}
      ${st('luecken', 2, 'Lücken füllen', 'Die entscheidenden Merkmale selbst einsetzen', s.luecken ? `${s.luecken.r}/${s.luecken.n}` : '')}
      ${st('schreiben', 3, e ? 'Weiterschreiben' : 'Selbst schreiben', 'Notizen, Lösung, dann Punkt für Punkt abhaken', v ? `${v.ok.length}/${v.n}` : '')}
    </div>
    <div class="panel stack">${pfad(f, v && new Set(v.ok), { legende: true })}<p class="small muted">Jeder Knoten ist ein Punkt der Musterlösung.${v ? ' Gefüllt sind die aus deinem letzten Versuch.' : ''}</p></div>
    ${svPanel(f, true)}`;
  bindGesetz(view);
}

function lesen(view, f) {
  const p = new Map(f.punkte.map((x) => [x.id, x]));
  view.innerHTML = `${top(f, 'Musterlösung', gesetzButton())}${svPanel(f)}
    <article class="loesung">${f.loesung.map((l) => (l.h ? kopf(l.h) : `<div class="lz lz--${p.get(l.p).art}">${marke(p.get(l.p).art)}<p>${nl(esc(F.ohneLuecken(l.t)), '', true)}</p></div>`)).join('')}</article>
    ${f.hinweise?.length ? `<div class="panel stack small"><b>Merke</b><ul class="why-list">${f.hinweise.map((h) => `<li>${nl(esc(h))}</li>`).join('')}</ul></div>` : ''}
    <button class="btn btn--primary btn--block" id="weiter">Weiter zu den Lücken</button>`;
  bindGesetz(view);
  view.querySelector('#weiter').onclick = () => { F.gelesen(f); go(`#/faelle/${f.id}/luecken`); };
}
const kopf = (h) => (/^Aufgabe/.test(h) ? `<h2>${esc(h)}</h2>` : `<h3>${esc(h)}</h3>`);

function luecken(view, f) {
  const p = new Map(f.punkte.map((x) => [x.id, x])); let nr = 0; const soll = [];
  const text = (l) => { let out = '', pos = 0; for (const m of l.t.matchAll(F.LUECKE)) { const alt = m[1].split('|'); soll.push({ p: l.p, alt }); out += `${esc(l.t.slice(pos, m.index))}<input class="lk" data-i="${nr++}" size="${Math.max(6, Math.min(24, alt[0].length + 2))}" aria-label="Lücke ${nr}" autocomplete="off" autocapitalize="off" spellcheck="false">`; pos = m.index + m[0].length; } return out + esc(l.t.slice(pos)); };
  view.innerHTML = `${top(f, 'Lücken füllen', gesetzButton())}${svPanel(f)}
    <form><article class="loesung">${f.loesung.map((l) => (l.h ? kopf(l.h) : `<div class="lz lz--${p.get(l.p).art}">${marke(p.get(l.p).art)}<p>${text(l)}</p></div>`)).join('')}</article>
    <div id="erg" aria-live="polite"></div><button class="btn btn--primary btn--block" id="pruef">Prüfen</button></form>`;
  bindGesetz(view, { klausur: true });
  const inputs = [...view.querySelectorAll('.lk')];
  view.querySelector('form').onsubmit = (e) => {
    e.preventDefault();
    if (view.querySelector('#pruef').dataset.fertig) return go(`#/faelle/${f.id}/schreiben`);
    if (!inputs.some((i) => i.value.trim())) return toast('Fülle mindestens eine Lücke aus');
    const falsch = new Set(); let r = 0;
    inputs.forEach((inp, i) => {
      const ok = F.passt(inp.value, soll[i].alt); inp.readOnly = true; inp.classList.add(ok ? 'ok' : 'bad');
      if (ok) r++; else { falsch.add(soll[i].p); inp.insertAdjacentHTML('afterend', `<b class="lk-soll">${esc(soll[i].alt[0])}</b>`); }
    });
    F.lueckenFertig(f, falsch, r, soll.length);
    view.querySelector('#erg').innerHTML = `<div class="panel stack"><b>${r} von ${soll.length} Lücken richtig</b>${falsch.size ? `<p class="small muted">${falsch.size} ${falsch.size === 1 ? 'Punkt kommt' : 'Punkte kommen'} in die Wiederholung.</p>` : '<p class="small muted">Alles richtig. Jetzt selbst schreiben.</p>'}</div>`;
    const b = view.querySelector('#pruef'); b.textContent = 'Weiter zum Selbstschreiben'; b.dataset.fertig = 1; view.querySelector('#erg').scrollIntoView({ block: 'center' });
  };
}

/* ---- Stufe 3 ---- */
const zeit = (s) => `${s < 0 ? '+' : ''}${Math.floor(Math.abs(s) / 60)}:${String(Math.abs(s) % 60).padStart(2, '0')}`;
function schreiben(view, f) {
  const e = F.entwurf(f.id) || { phase: 'notizen', fragen: '', normen: '', text: '', timer: false, start: null, ok: [] };
  let warn = false;
  const save = () => { if (!F.speichereEntwurf(f.id, e) && !warn) { warn = true; toast('Entwurf kann nicht gespeichert werden, der Speicher ist voll'); } };
  ({ notizen, text, liste }[e.phase] || notizen)();

  function verwerfen() {
    sheet('<h2 style="margin-top:0">Entwurf löschen?</h2><p>Notizen und Text zu diesem Fall werden auf diesem Gerät gelöscht. Dein bisheriger Lernstand bleibt.</p><div class="btn-row"><button class="btn" id="n">Behalten</button><button class="btn" id="j">Löschen</button></div>', (el, close) => {
      el.querySelector('#n').onclick = close; el.querySelector('#j').onclick = () => { close(); F.loescheEntwurf(f.id); go(`#/faelle/${f.id}`); };
    });
  }

  function notizen() {
    view.innerHTML = `${top(f, 'Vor dem Schreiben', gesetzButton())}${svPanel(f, true)}
      <form class="stack notiz"><div class="field"><label for="fr">Was ist gefragt? Jede Frage und Teilfrage in eine eigene Zeile.</label><textarea class="input" id="fr">${esc(e.fragen)}</textarea></div>
      <div class="field"><label for="no">Welche Normen kommen in Betracht? Auch die, die du nur ausschließt.</label><textarea class="input" id="no" placeholder="z. B. § 173 Abs. 1 Nr. 1 AO">${esc(e.normen)}</textarea></div>
      <label class="schalter"><input type="checkbox" id="ti" ${e.timer ? 'checked' : ''}><span>Mit Timer schreiben (${f.minuten} Minuten)</span></label>
      <button class="btn btn--primary btn--block">Jetzt schreiben</button></form>`;
    bindGesetz(view, { klausur: true });
    const q = (s) => view.querySelector(s);
    q('#fr').oninput = () => { e.fragen = q('#fr').value; save(); }; q('#no').oninput = () => { e.normen = q('#no').value; save(); }; q('#ti').onchange = () => { e.timer = q('#ti').checked; save(); };
    q('form').onsubmit = (ev) => {
      ev.preventDefault();
      if (!e.fragen.trim() || !e.normen.trim()) return toast(!e.fragen.trim() ? 'Notiere zuerst, was gefragt ist' : 'Notiere zuerst die Normen');
      e.phase = 'text'; e.start = Date.now(); save(); text(); window.scrollTo(0, 0);
    };
  }

  function text() {
    document.body.classList.add('fokus');
    view.innerHTML = `${top(f, 'Deine Lösung', `${e.timer ? '<span class="timer" id="timer"></span>' : ''}${gesetzButton()}`)}${svPanel(f)}
      <details class="panel sv"><summary><b>Deine Notizen</b></summary><div class="notiz-zeig"><div><span class="small muted">Gefragt</span>${absatz(e.fragen)}</div><div><span class="small muted">Normen</span>${absatz(e.normen)}</div></div></details>
      <div class="werkzeug"><button class="chip" id="abg"><i class="kn kn--abgegrenzt an"></i>Abgrenzung einfügen</button><button class="chip" id="erg"><i class="kn kn--ergebnis an"></i>Ergebnis einfügen</button></div>
      <textarea class="input blatt" id="tx" aria-label="Deine Lösung" placeholder="Aufgabe 1&#10;I. …">${esc(e.text)}</textarea>
      <div class="btn-row"><button class="btn" id="weg">Entwurf löschen</button><button class="btn btn--primary" id="ab">Abgeben und vergleichen</button></div>`;
    bindGesetz(view, { klausur: true });
    const tx = view.querySelector('#tx');
    const setz = (s) => { const a = tx.selectionStart ?? tx.value.length, vor = tx.value.slice(0, a), nz = vor && !vor.endsWith('\n') ? '\n' : ''; tx.value = `${vor}${nz}${s}\n${tx.value.slice(tx.selectionEnd ?? a)}`; e.text = tx.value; save(); tx.focus(); const z = a + nz.length + s.length + 1; tx.setSelectionRange(z, z); };
    tx.oninput = () => { e.text = tx.value; save(); };
    view.querySelector('#erg').onclick = () => setz('Ergebnis: ');
    view.querySelector('#abg').onclick = () => sheet(`<h2 style="margin-top:0">Negativ abgrenzen</h2><form class="stack">
        <div class="field"><label for="a1">Welche Norm scheidet aus?</label><input class="input" id="a1" placeholder="§ … AO" autocomplete="off"></div>
        <div class="field"><label for="a2">Welches Merkmal fehlt?</label><input class="input" id="a2" autocomplete="off"></div>
        <div class="field"><label for="a3">Welche Tatsache aus dem Sachverhalt zeigt das?</label><input class="input" id="a3" autocomplete="off"></div>
        <button class="btn btn--primary btn--block">Einfügen</button></form>`, (el, close) => {
      el.querySelector('form').onsubmit = (ev) => { ev.preventDefault(); const w = ['#a1', '#a2', '#a3'].map((s) => el.querySelector(s).value.trim().replace(/\.$/, '')); if (w.some((x) => !x)) return toast('Alle drei Teile gehören zur Abgrenzung'); close(); setz(`${w[0]} scheidet aus. Es fehlt am Merkmal „${w[1]}“, denn: ${w[2]}.`); };
    });
    view.querySelector('#weg').onclick = verwerfen;
    view.querySelector('#ab').onclick = () => {
      if (e.text.trim().length < 80) return toast('Schreibe zuerst deine Lösung');
      e.sek = Math.round((Date.now() - e.start) / 1000); e.phase = 'liste'; e.ok = []; save(); liste(); window.scrollTo(0, 0);
    };
    const t = view.querySelector('#timer');
    if (t) { let um = false; const tick = () => { if (!t.isConnected) return clearInterval(iv); const r = f.minuten * 60 - Math.round((Date.now() - e.start) / 1000); t.textContent = zeit(r); t.classList.toggle('um', r < 0); if (r < 0 && !um) { um = true; if (r > -5) toast('Zeit ist um. Du kannst weiterschreiben.'); } }; const iv = setInterval(tick, 1000); tick(); }
  }

  function liste() {
    document.body.classList.remove('fokus');
    const ok = new Set(e.ok), imText = F.paragrafen(e.text), notiert = F.paragrafen(e.normen);
    const alle = F.normenDesFalls(f), vergessen = alle.filter((n) => !notiert.has(n));
    const satz = new Map(f.loesung.filter((l) => l.p).map((l) => [l.p, F.ohneLuecken(l.t)]));
    view.innerHTML = `${top(f, 'Punkteliste')}
      <p class="lead">Hake nur ab, was wirklich in deinem Text steht. Gedacht zählt nicht.</p>
      <div class="pfad-kleb"><div id="pf"></div><b id="sum"></b></div>
      <details class="panel sv" open><summary><b>Dein Text</b></summary><div class="eigener">${nl(esc(e.text), '', true)}</div></details>
      <div class="panel stack"><b>Deine Notizen im Vergleich</b>
        <div class="notiz-zeig"><div><span class="small muted">Du hast notiert</span>${absatz(e.fragen)}</div><div><span class="small muted">Gefragt war</span>${f.aufgaben.map((a) => `<p>${esc(a.id)}. ${esc(a.text)}</p>`).join('')}</div></div>
        <p class="small">${vergessen.length ? `<span class="muted">Nicht in deinen Notizen gefunden:</span> ${vergessen.map((n) => `§ ${esc(n)}`).join(', ')}` : 'Alle Paragrafen der Musterlösung standen in deinen Notizen.'}</p></div>
      ${f.aufgaben.map((a) => `<h2>Aufgabe ${esc(a.id)}</h2>${Object.entries(F.ARTEN).map(([k, l]) => { const ps = f.punkte.filter((p) => p.aufgabe === a.id && p.art === k); return ps.length ? `<h3 class="pl-kopf"><i class="kn kn--${k} an"></i>${l}</h3>${ps.map((p) => { const da = F.parasDesPunkts(p).some((n) => imText.has(n));
        return `<div class="punkt punkt--${k}"><label><input type="checkbox" data-p="${p.id}" ${ok.has(p.id) ? 'checked' : ''}><span>${esc(p.text)}</span></label><div class="small muted">${nlNorm(p.norm)}${da ? ' · Paragraf steht in deinem Text' : ''}</div><details class="small"><summary>So steht es in der Musterlösung</summary><p>${nl(esc(satz.get(p.id) || ''), p.norm)}</p>${normChips([p.norm])}</details></div>`; }).join('')}` : ''; }).join('')}`).join('')}
      <button class="btn btn--primary btn--block" id="fertig">Auswerten</button>`;
    bindGesetz(view);
    const neu = () => { view.querySelector('#pf').innerHTML = pfad(f, ok); view.querySelector('#sum').textContent = `${ok.size}/${f.punkte.length}`; };
    view.querySelectorAll('[data-p]').forEach((c) => c.onchange = () => { ok[c.checked ? 'add' : 'delete'](c.dataset.p); e.ok = [...ok]; save(); neu(); });
    neu();
    view.querySelector('#fertig').onclick = () => { F.versuchFertig(f, ok, { sek: e.timer ? e.sek : null }); F.loescheEntwurf(f.id); ergebnis(view, f, ok, e); window.scrollTo(0, 0); };
  }
}

function ergebnis(view, f, ok, e) {
  const q = Object.keys(F.ARTEN).map((k) => { const p = f.punkte.filter((x) => x.art === k); return { k, n: p.length, ok: p.filter((x) => ok.has(x.id)).length }; });
  const schwach = [...q].sort((a, b) => a.ok / a.n - b.ok / b.n)[0], fehlt = f.punkte.filter((p) => !ok.has(p.id));
  const TIPP = { geprueft: 'Schreibe jedes Merkmal einzeln hin, auch wenn es offensichtlich vorliegt.', abgegrenzt: 'Notiere vor dem Schreiben auch die Normen, die ausscheiden, und schließe jede mit Merkmal und Tatsache aus.', ergebnis: 'Beende jede Aufgabe mit einem eigenen Ergebnissatz.' };
  view.innerHTML = `${top(f, 'Auswertung')}
    <section class="panel stack ausw"><div class="result-big">${ok.size}<small>/${f.punkte.length} Punkte</small></div>${pfad(f, ok, { legende: true })}
      ${q.map((x) => `<div class="tq tq--${x.k}"><span>${F.ARTEN[x.k]}</span><div class="bar"><i style="width:${pct(x.ok, x.n)}%"></i></div><b>${x.ok}/${x.n}</b></div>`).join('')}
      ${e.timer ? `<p class="small muted">Schreibzeit ${zeit(e.sek)} von ${f.minuten}:00 Minuten</p>` : ''}
      <p>${fehlt.length ? `<b>Nächstes Mal:</b> ${TIPP[schwach.k]}` : '<b>Vollständig.</b> Alle Punkte standen in deinem Text.'}</p></section>
    ${fehlt.length ? `<h2>Diese Punkte kommen wieder</h2><div class="stack">${fehlt.map((p) => `<div class="punkt punkt--${p.art}">${marke(p.art)}<p>${esc(p.text)}</p></div>`).join('')}</div>` : ''}
    <div class="btn-row" style="margin-top:18px">${fehlt.length ? '<a class="btn btn--primary" href="#/faelle/wiederholen">Jetzt wiederholen</a>' : ''}<a class="btn" href="#/faelle">Zu den Fällen</a></div>`;
}

/* ---- Vergessene Punkte ---- */
function wiederholen(view) {
  let queue = F.offenePunkte(); const start = queue.length; let weg = 0;
  queue = [...shuffle(queue.filter((x) => x.p.art === 'abgegrenzt')), ...shuffle(queue.filter((x) => x.p.art !== 'abgegrenzt'))];
  const naechste = () => {
    const x = queue[0];
    if (!x) { view.innerHTML = `<div class="head"><h1>${start ? 'Geschafft' : 'Nichts offen'}</h1></div><div class="panel stack"><p>${start ? `${start} ${start === 1 ? 'Punkt' : 'Punkte'} wiederholt. Was du gewusst hast, kommt in größeren Abständen zurück.` : 'Heute ist kein vergessener Punkt fällig. Neue kommen dazu, sobald dir in einem Fall etwas fehlt.'}</p><a class="btn btn--primary" href="#/faelle">Zu den Fällen</a></div>`; return; }
    const { f, p } = x, m = p.muster;
    view.innerHTML = `<div class="session-top"><a class="btn btn--ghost" href="#/faelle" aria-label="Beenden">✕</a><div class="bar"><i style="width:${pct(weg, start)}%"></i></div><span class="small muted">${weg}/${start}</span>${gesetzButton()}</div>
      <article class="flash"><div class="row">${marke(p.art)}<span class="small muted">${esc(f.titel)}</span></div><div class="q">${esc(p.frage)}</div>
        <details class="sv small"><summary>Sachverhalt ansehen</summary><div class="sv-text">${absatz(f.sachverhalt)}</div></details>
        <form class="stack" id="antw"><textarea class="input" aria-label="Deine Antwort" placeholder="${m ? 'Norm, fehlendes Merkmal, Tatsache aus dem Sachverhalt' : 'Schreibe den Satz so, wie er in der Klausur stehen soll'}"></textarea><button class="btn btn--primary btn--block">Vergleichen</button></form><div id="lsg"></div></article>`;
    bindGesetz(view, { klausur: true });
    view.querySelector('#antw').onsubmit = (ev) => {
      ev.preventDefault(); const ta = view.querySelector('textarea'); ta.readOnly = true; ev.target.querySelector('button').remove();
      view.querySelector('#lsg').innerHTML = `<div class="a">${m ? `<dl class="muster"><dt>Norm</dt><dd>${nlNorm(m.norm)}</dd><dt>Fehlendes Merkmal</dt><dd>${nl(esc(m.merkmal), p.norm)}</dd><dt>Tatsache</dt><dd>${esc(m.tatsache)}</dd></dl>` : `<p>${nl(esc(p.text), p.norm)}</p>`}${normChips([p.norm])}</div>
        <div class="grade grade--2"><button data-ok="0"><b class="bad">Fehlte etwas</b><span>kommt gleich wieder</span></button><button data-ok="1"><b class="gut">Vollständig</b><span>größerer Abstand</span></button></div>`;
      bindGesetz(view);
      view.querySelectorAll('[data-ok]').forEach((b) => b.onclick = () => { const gut = b.dataset.ok === '1'; F.antwortWiederholung(f.id, p.id, gut); queue.shift(); if (gut) weg++; else queue.push(x); naechste(); window.scrollTo(0, 0); });
      view.querySelector('.grade').scrollIntoView({ block: 'nearest' });
    };
  };
  naechste();
}
