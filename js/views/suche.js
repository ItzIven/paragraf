import { db } from '../content.js';
import { esc, rich, zahl } from '../ui.js';
import { gesetzButton, bindGesetz, normChips, nl, nlNorm, nlFrage } from '../gesetz.js';
import { flag, flagButtons, bindFlags, herkunft } from '../marken.js';

// #/suche · #/suche/<Begriff>: durchsucht Karten, Fragen und Schemata
const norm = (s) => String(s).toLowerCase().replace(/§+\s*/g, '§').replace(/\bsatz\b/g, 's.').replace(/\s+/g, ' ');
let index = null, indexOf = null, art = 'alle', last = '';
function build() {
  if (index && indexOf === db.cards) return index;
  indexOf = db.cards;
  const e = (typ, x, titel, text) => ({ typ, x, titel, t: norm(titel), n: norm(x.norm || ''), all: norm([titel, text, x.norm, x.block].join(' ')) });
  return (index = [
    ...db.schemas.map((x) => e('Schema', x, x.titel, x.schritte.map((s) => `${s.titel || ''} ${s.norm || ''} ${s.detail || ''}`).join(' '))),
    ...db.cards.map((x) => e('Karte', x, x.front, x.back)),
    ...db.questions.map((x) => e('Frage', x, x.frage, `${x.sachverhalt || ''} ${x.fallSachverhalt || ''} ${x.erklaerung || ''} ${(x.optionen || []).map((o) => o.text).join(' ')}`)),
  ]);
}
export function find(q, kind = 'alle') {
  // „§ 173 AO“ bleibt als Paragraf zusammen und trifft nicht § 1730
  const words = norm(q).trim().split(' ').filter(Boolean);
  if (!words.length) return [];
  const tests = words.map((w) => { const m = /^§(\d+[a-z]?)$/.exec(w); const re = m ? new RegExp(`§${m[1]}(?![\\da-z])`) : null; return (t) => (re ? re.test(t) : t.includes(w)); });
  return build().filter((e) => (kind === 'alle' || e.typ === kind) && tests.every((f) => f(e.all)))
    .map((e) => ({ ...e, s: tests.reduce((s, f) => s + (f(e.t) ? 3 : 0) + (f(e.n) ? 2 : 0), 0) })).sort((a, b) => b.s - a.s);
}

export function render(view, [q]) {
  if (q != null) last = q;
  view.innerHTML = `<div class="head"><h1>Suche</h1></div>
    <input class="input" id="q" type="search" placeholder="z. B. § 173 AO oder Teilwert" value="${esc(last)}" aria-label="Suchbegriff" autocomplete="off" enterkeyhint="search">
    <div class="chips">${[['alle', 'Alles'], ['Karte', 'Karten'], ['Frage', 'Fragen'], ['Schema', 'Schemata']].map(([k, l]) => `<button class="chip" data-a="${k}" aria-pressed="${art === k}">${l}</button>`).join('')}</div>
    <div id="res"></div>`;
  const inp = view.querySelector('#q'), res = view.querySelector('#res');
  const list = () => {
    const hits = find(last, art);
    res.innerHTML = !last.trim() ? '<p class="muted">Suche nach Paragraf, Stichwort oder beidem zusammen. Alle Wörter müssen vorkommen.</p>'
      : !hits.length ? '<div class="empty">Nichts gefunden. Versuche weniger oder andere Wörter.</div>'
      : `<p class="small muted">${hits.length} Treffer${hits.length > 60 ? ', die ersten 60 werden gezeigt' : ''}</p><div class="stack">${hits.slice(0, 60).map(({ typ, x, titel }, i) => typ === 'Schema'
        ? `<a class="panel hit" href="#/schemata/${x.id}"><span class="small muted">${typ} · ${esc(x.block || x.fach)}</span><b>${esc(titel)}</b></a>`
        : `<details class="panel hit" data-i="${i}"><summary><span class="small muted">${typ} · ${esc(x.block || x.fach)}${flag(x.id) ? ' · markiert' : ''}</span><b>${esc(titel)}</b></summary><div class="body small"></div></details>`).join('')}</div>`;
    res.querySelectorAll('details').forEach((d) => d.ontoggle = () => {
      const { typ, x } = hits[d.dataset.i], b = d.querySelector('.body');
      const draw = () => {
        const sv = x.sachverhalt || x.fallSachverhalt;
        const lsg = typ === 'Karte' ? nl(rich(x.back), x.norm) : `${sv ? nl(rich(sv), x.norm) : ''}<p><b>Lösung:</b> ${x.typ === 'rechnen' ? zahl(x.loesung, x.einheit) : x.optionen.filter((o) => o.richtig).map((o) => nl(esc(o.text), x.norm)).join('; ')}</p>${nl(rich(x.erklaerung || ''), x.norm)}`;
        b.innerHTML = `${lsg}<p class="muted">${nlNorm(x.norm)} ${herkunft(x)}</p>${normChips([x.norm])}${flagButtons(x.id)}`; bindGesetz(b); bindFlags(b, x.id, draw);
      };
      if (d.open) draw();
    });
  };
  let t;
  inp.oninput = () => { last = inp.value; clearTimeout(t); t = setTimeout(list, 160); };
  view.querySelectorAll('[data-a]').forEach((b) => b.onclick = () => { art = b.dataset.a; render(view, []); });
  list(); if (!last) inp.focus();
}
