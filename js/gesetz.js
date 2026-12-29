// Gesetzesleser: als Fenster neben Karte/Frage und als eigene Seite (#/gesetze).
// Texte: amtliche Fassungen von gesetze-im-internet.de, umgewandelt mit tools/gesetze (gemeinfrei, § 5 UrhG).
import { esc, toast } from './ui.js';
import { setLaws, linkify, refs, refStr, parseRef, label, onlyLaw, wahl, lawKey } from './normen.js';
import { setRili, rwahl, istRili, abschnitt, titel as rtitel } from './richtlinien.js';

const CACHE = 'paragraf-gesetze';
let index = [], rindex = [], stand = '', ready = false, box = null, last = null;
const mem = new Map();
const verlauf = []; // zuletzt geöffnete Paragrafen

const alle = () => [...index, ...rindex];
const name = (k, n) => (istRili(k) ? rtitel(n, k) : `${/^\d/.test(n) ? '§ ' : ''}${n} ${k}`);
const url = (g) => `content/${istRili(g.k) ? 'richtlinien' : 'gesetze'}/${g.k.toLowerCase()}.json?v=${g.build}`;
const store = async () => { try { return await caches.open(CACHE); } catch { return null; } };

export async function initGesetz() {
  try { const v = await fetch('content/gesetze/index.json').then((r) => r.json()); index = v.gesetze; stand = v.stand.split('-').reverse().join('.'); setLaws(index); ready = true; } catch { return; }
  try { rindex = (await fetch('content/richtlinien/index.json').then((r) => r.json())).werke; setRili(rindex); } catch { /* ohne Richtlinien weiter */ }
  setTimeout(vorladen, 4000);
}

async function fetchLaw(g) {
  const c = await store(), hit = await c?.match(url(g));
  if (hit) return hit;
  const r = await fetch(url(g)); if (!r.ok) throw new Error('nicht geladen');
  try { await c?.put(url(g), r.clone()); } catch { /* kein Platz */ }
  return r;
}
async function law(k) {
  if (!mem.has(k)) {
    const p = fetchLaw(alle().find((g) => g.k === k)).then((r) => r.json());
    mem.set(k, p); p.catch(() => mem.delete(k));
  }
  return mem.get(k);
}
// Alle Gesetze im Hintergrund für offline ablegen (rund 2 MB Übertragung) und alte Fassungen entfernen
async function vorladen() {
  if (!navigator.onLine || navigator.connection?.saveData) return;
  const c = await store(); if (!c) return;
  try {
    for (const g of alle()) if (!(await c.match(url(g)))) { const r = await fetch(url(g)); if (r.ok) await c.put(url(g), r); }
    const ok = new Set(alle().map((g) => new URL(url(g), location.href).href));
    for (const q of await c.keys()) if (!ok.has(q.url)) await c.delete(q);
  } catch { /* beim nächsten Start erneut */ }
}

/* ---- Verweise in Karten, Fragen und Schemata ---- */
// Ohne Normangabe neutral („§ Gesetz“); mit Normangabe (erst nach der Antwort übergeben) direkt zum ersten Paragrafen
export const gesetzButton = (norm) => {
  if (!ready) return '';
  const r = norm && refs([norm])[0];
  return r ? `<button type="button" class="btn btn--ghost ges-btn" data-ref="${refStr(r)}">${esc(name(r.k, r.n))}</button>` : '<button type="button" class="btn btn--ghost ges-btn" data-gesetz>§ Gesetz</button>';
};
export const nl = (html, norm = '', strict = false) => (ready ? linkify(html, strict ? { strict: true, law: onlyLaw(html), ext: true, rwahl: rwahl(html) } : { wahl: wahl(norm), ext: true, rwahl: rwahl(norm) }) : html);
// Normangabe selbst. Und Text vor der Antwort: nur Paragrafen, die dort mit Gesetz ausgeschrieben stehen (verrät nichts)
export const nlNorm = (norm) => nl(esc(norm || ''), '', true);
export const nlFrage = (html) => (ready ? linkify(html, { ext: true, rwahl: () => undefined }) : html);
export function normChips(texts) {
  const r = ready ? refs(texts).slice(0, 10) : [];
  return r.length ? `<div class="norm-chips"><span class="small muted">Im Gesetz nachlesen</span>${r.map((x) => `<button type="button" class="chip" data-ref="${refStr(x)}">${esc(label(x))}</button>`).join('')}</div>` : '';
}
export function bindGesetz(root, opt = {}) {
  root.querySelectorAll('[data-gesetz]').forEach((b) => b.onclick = () => openGesetz(null, opt));
  root.querySelectorAll('[data-ref]').forEach((b) => b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); openGesetz(parseRef(b.dataset.ref), opt); });
}

export function openGesetz(ref, opt = {}) {
  box ||= document.getElementById('gesetz');
  const vorher = document.activeElement;
  box.hidden = false; document.body.classList.add('gesetz-offen');
  const r = reader(box, { ...opt, close: () => { closeGesetz(); vorher?.focus?.(); } });
  r.go(ref || last);
  document.addEventListener('keydown', onEsc);
}
export function closeGesetz() {
  const b = document.getElementById('gesetz'); if (!b || b.hidden) return;
  b.hidden = true; b.innerHTML = ''; document.body.classList.remove('gesetz-offen'); document.removeEventListener('keydown', onEsc);
}
const onEsc = (e) => { if (e.key === 'Escape') closeGesetz(); };

/* ---- Leser ---- */
const werkKey = (s) => alle().map((g) => g.k).find((k) => k.toLowerCase() === String(s || '').toLowerCase().replace(/^(estr|lstr|kstr|gewstr|est|lst|kst|gewst)h$/, '$1r'));
// „R 7.3“, „H 7.3 EStH“, „Abschn. 3.12“, „AEAO 122“
function rsprung(q) {
  let m = /^([RH])\s?(\d+[a-z]{0,2}(?:\.\d+[a-z]?)?)(?:\s?\((\d+[a-z]?)\)|\s?Abs\.?\s?(\d+[a-z]?))?\s*([A-Za-z]+)?$/i.exec(q.trim());
  if (m) {
    const n = `${m[1].toUpperCase()} ${m[2].toLowerCase()}`, ks = m[5] ? [werkKey(m[5])] : ['EStR', 'LStR', 'KStR', 'GewStR'];
    for (const k of ks) { const a = m[3] || m[4], t = abschnitt(k, n, a); if (t) return { k, n: t, abs: a }; }
    return null;
  }
  m = /^AEAO\s*(?:zu)?\s*§?\s*(\d+[a-z]?)$/i.exec(q.trim()); if (m) return { k: 'AEAO', n: m[1].toLowerCase() };
  m = /^(?:Abschn\.?|Abschnitt)?\s*(\d+[a-z]?\.\d+[a-z]?(?:\.\d+)?)\s*(?:UStAE)?$/i.exec(q.trim()); if (m) return { k: 'UStAE', n: abschnitt('UStAE', m[1].toLowerCase()) || m[1] };
  return null;
}
// Eingabe wie "173 AO", "§ 15a UStG" oder "EStG 9"
function sprung(q) {
  const m = /^§*\s*(\d+[a-z]?)\s*([A-Za-z]+)?$/i.exec(q.trim()) || (/^([A-Za-z]+)\s*§*\s*(\d+[a-z]?)$/.exec(q.trim()) || []).map((x, i, a) => [a[0], a[2], a[1]][i]);
  return m?.[1] ? { n: m[1].toLowerCase(), k: m[2] && lawKey(m[2]) } : null;
}

export function reader(el, { seite, klausur, close } = {}) {
  let back = [];                 // Rücksprung nach Querverweisen
  const head = (titel, sub, zurueck) => `<div class="ges-head">${zurueck ? '<button type="button" class="btn btn--ghost" data-back aria-label="Zurück">←</button>' : ''}<div class="ges-titel"><b>${titel}</b>${sub ? `<span class="small muted">${sub}</span>` : ''}</div>${close ? '<button type="button" class="btn" data-close aria-label="Gesetz schließen">Schließen</button>' : ''}</div>`;
  const common = (zurueck) => { el.querySelector('[data-close]')?.addEventListener('click', close); el.querySelector('[data-back]')?.addEventListener('click', zurueck); };
  const fehler = () => { el.innerHTML = `${head('Gesetz nicht verfügbar', '', true)}<div class="ges-body"><p>Dieses Gesetz ist noch nicht auf dem Gerät gespeichert. Mit Internetverbindung wird es automatisch geladen.</p></div>`; common(start); };

  function start() {
    last = null; back = [];
    el.innerHTML = `${head(seite ? '<span class="ges-h1">Gesetze</span>' : 'Gesetze', '', false)}<div class="ges-body">
      <form><input class="input" type="search" placeholder="z. B. 173 AO, R 7.4 oder AEAO 122" aria-label="Paragraf öffnen" autocomplete="off" enterkeyhint="go"></form>
      ${verlauf.length ? `<div class="chips">${verlauf.map((v) => `<button type="button" class="chip" data-open="${v.k}|${v.n}">${esc(name(v.k, v.n))}</button>`).join('')}</div>` : ''}
      <div class="ges-liste">${index.map((g) => `<button type="button" data-law="${g.k}"><b>${g.k}</b><span>${esc(g.titel)}</span></button>`).join('')}</div>
      ${rindex.length ? `<h2>Richtlinien und Hinweise</h2><p class="small muted">Verwaltungsauffassung, kein Gesetz. Enthalten sind die Abschnitte, die in deinen Karten, Fragen und Schemata vorkommen.</p><div class="ges-liste">${rindex.map((g) => `<button type="button" data-law="${g.k}"><b>${g.kurz}</b><span>${esc(g.titel)}</span></button>`).join('')}</div>` : ''}
      <p class="small muted">Quelle: gesetze-im-internet.de, abgerufen am ${stand}. Maßgeblich bleibt der Rechtsstand deiner amtlichen Handbücher.</p></div>`;
    common(); const inp = el.querySelector('input');
    el.querySelector('form').onsubmit = (e) => { e.preventDefault(); const rs = rsprung(inp.value); if (rs) return para(rs); const s = sprung(inp.value); if (s?.k) para({ k: s.k, n: s.n }); else if (lawKey(inp.value.trim()) || werkKey(inp.value.trim())) liste(lawKey(inp.value.trim()) || werkKey(inp.value.trim())); else toast('Bitte Paragraf und Gesetz angeben, z. B. 173 AO'); };
    el.querySelectorAll('[data-law]').forEach((b) => b.onclick = () => liste(b.dataset.law));
    el.querySelectorAll('[data-open]').forEach((b) => b.onclick = () => { const [k, n] = b.dataset.open.split('|'); para({ k, n }); });
  }

  async function liste(k, q = '') {
    let g; try { g = await law(k); } catch { return fehler(); }
    last = { k };
    el.innerHTML = `${head(g.kurz || k, esc(g.titel), true)}<div class="ges-body"><input class="input" type="search" value="${esc(q)}" placeholder="${klausur ? 'Nummer oder Überschrift' : 'Nummer, Überschrift oder Wort im Text'}" aria-label="Im ${k} suchen" autocomplete="off">
      <div class="ges-inhalt"></div><p class="small muted">${esc(g.stand)}</p></div>`;
    common(start);
    const inp = el.querySelector('input'), out = el.querySelector('.ges-inhalt');
    const zeile = (x, extra = '') => `<button type="button" data-n="${esc(x.n)}"><b>${/^\d/.test(x.n) && k !== 'UStAE' ? '§ ' : ''}${esc(x.n)}</b><span>${esc(x.t || '')}${extra}</span></button>`;
    const draw = () => {
      const s = inp.value.trim().toLowerCase().replace(/^(§+|abschn\.?)\s*/, '');
      let html = '';
      if (!s) html = g.p.map((x) => (x.g ? `<h4 class="l${Math.min(x.l, 4)}">${esc(x.g)}</h4>` : zeile(x))).join('');
      else {
        const p = g.p.filter((x) => x.n), nr = /^(\d|[rh]\s?\d)/.test(s), ns = s.replace(/^([rh])\s?(?=\d)/, '$1 ');
        const kopf = p.filter((x) => (nr ? x.n.toLowerCase().startsWith(ns) || (istRili(k) && x.n.replace(/^[RH] /, '').startsWith(ns)) : (x.t || '').toLowerCase().includes(s)));
        const text = klausur || s.length < 3 ? [] : p.filter((x) => !kopf.includes(x) && x.a.some((l) => l.toLowerCase().includes(s))).slice(0, 60);
        html = kopf.map((x) => zeile(x)).join('') + (text.length ? `<h4 class="l1">Im Text</h4>${text.map((x) => { const l = x.a.find((y) => y.toLowerCase().includes(s)).trim(), i = l.toLowerCase().indexOf(s); return zeile(x, `<small>…${esc(l.slice(Math.max(0, i - 40), i))}<mark>${esc(l.slice(i, i + s.length))}</mark>${esc(l.slice(i + s.length, i + s.length + 60))}…</small>`); }).join('')}` : '')
          || '<p class="muted">Nichts gefunden.</p>';
      }
      out.innerHTML = html;
      out.querySelectorAll('[data-n]').forEach((b) => b.onclick = () => para({ k, n: b.dataset.n }));
    };
    let t; inp.oninput = () => { clearTimeout(t); t = setTimeout(draw, 150); };
    inp.onkeydown = (e) => { if (e.key === 'Enter') { clearTimeout(t); draw(); out.querySelector('[data-n]')?.click(); } };
    draw(); el.querySelector('.ges-body').scrollTop = 0;
  }

  async function para(ref, keep) {
    let g; try { g = await law(ref.k); } catch { return fehler(); }
    const P = g.p.filter((x) => x.n), i = P.findIndex((x) => x.n === ref.n), x = P[i];
    if (!x) { toast(istRili(ref.k) ? `${name(ref.k, ref.n)} ist nicht enthalten` : `§ ${ref.n} ${ref.k} gibt es nicht`); return liste(ref.k); }
    if (!keep) back = [];
    const basis = ref.n.replace(/ \(.*$/, ''), gruppe = istRili(ref.k) ? P.filter((y) => y.n.startsWith(`${basis} (`)) : [];
    if (ref.wort && gruppe.length && rziel(x.a, ref).hit == null) { const y = gruppe.find((z) => rziel(z.a, ref).hit != null); if (y && y !== x) return para({ ...ref, n: y.n }, true); } // Stichwort steht in einem anderen Absatz
    last = ref;
    const v = verlauf.findIndex((y) => y.k === ref.k && y.n === ref.n); if (v >= 0) verlauf.splice(v, 1);
    if (/^\d/.test(ref.n) || istRili(ref.k)) verlauf.unshift({ k: ref.k, n: ref.n }); verlauf.splice(6);
    const rili = istRili(ref.k), { hit, von, bis, satz } = rili ? rziel(x.a, ref) : ziel(x.a, ref);
    const zahl = /^\d/.test(x.n);
    let html = '', tab = false;
    x.a.forEach((l, j) => {
      const d = /^\t*/.exec(l)[0].length, t = l.slice(d);
      if (t.startsWith('|')) { html += `${tab ? '' : '<div class="tbl"><table class="table">'}<tr>${t.slice(1, -1).split('|').map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`; tab = true; return; }
      if (tab) { html += '</table></div>'; tab = false; }
      if (rili && t.startsWith('#')) { html += `<h4${j === hit ? ' class="treffer"' : ''}>${linkify(esc(t.slice(1)), { ext: true })}</h4>`; return; }
      let h = rili ? linkify(esc(t.replace(/^([\d.]+ )#/, '$1')), { ext: true, rwahl: () => (ref.k === 'UStAE' || ref.k === 'AEAO' ? undefined : ref.k) }) : linkify(esc(t), { own: ref.k, rili: false });
      if (rili && /^[\d.]+ #/.test(t)) h = `<b>${h}</b>`;
      if (rili && /^\[S [^\]]*\]$/.test(t)) h = `<span class="small muted">${h}</span>`;
      if (j === satz?.zeile) h = markSatz(h, satz.nr);
      html += `<p class="d${Math.min(d, 5)}${j === hit ? ' treffer' : ''}${von != null && j >= von && j < bis ? ' absatz' : ''}">${h.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, '<i class="sn">$&</i>')}</p>`;
    });
    if (tab) html += '</table></div>';
    if (!x.a.length && gruppe.length) html = `<div class="ges-liste">${gruppe.map((y) => `<button type="button" data-sec="${esc(y.n)}"><b>${esc(y.n)}</b><span>${esc(y.t || '')}</span></button>`).join('')}</div>`;
    el.innerHTML = `${head(esc(name(ref.k, x.n)), esc(x.t || (rili ? (x.n[0] === 'H' ? 'Hinweise' : '') : '')), true)}<div class="ges-body ges-text">${html}
      <p class="small muted">${rili ? `Quelle: Bundesministerium der Finanzen, ${esc(g.stand)}. Text unverändert übernommen. <a href="https://${g.host}.bundesfinanzministerium.de/${esc(x.u)}" target="_blank" rel="noopener">Beim BMF öffnen</a>` : `${esc(g.stand)}. <a href="https://www.gesetze-im-internet.de/${g.slug}/${zahl ? `__${esc(x.n)}` : 'index'}.html" target="_blank" rel="noopener">Amtliche Fassung</a>`}</p></div>
      <div class="ges-fuss"><button type="button" class="btn" data-p="${i - 1}" ${i ? '' : 'disabled'}>← ${i ? esc(P[i - 1].n) : ''}</button><button type="button" class="btn" data-inhalt>Inhalt ${g.kurz || ref.k}</button><button type="button" class="btn" data-p="${i + 1}" ${P[i + 1] ? '' : 'disabled'}>${P[i + 1] ? esc(P[i + 1].n) : ''} →</button></div>`;
    common(() => { const b = back.pop(); if (b) para(b, true); else liste(ref.k); });
    el.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => para({ k: ref.k, n: P[b.dataset.p].n }));
    el.querySelectorAll('[data-sec]').forEach((b) => b.onclick = () => { back.push(ref); para({ k: ref.k, n: b.dataset.sec }, true); });
    el.querySelector('[data-inhalt]').onclick = () => liste(ref.k);
    el.querySelectorAll('[data-ref]').forEach((b) => b.onclick = () => { back.push(ref); para(parseRef(b.dataset.ref), true); });
    const body = el.querySelector('.ges-body'), z = el.querySelector('.treffer') || el.querySelector('.absatz');
    if (seite) window.scrollTo(0, 0); else body.scrollTop = 0;
    z?.scrollIntoView({ block: hit === von ? 'start' : 'center' });
  }

  return { go: (r) => (!ready ? fehler() : !r ? start() : r.n ? para({ ...r, k: lawKey(r.k) || werkKey(r.k) || r.k }) : lawKey(r.k) || werkKey(r.k) ? liste(lawKey(r.k) || werkKey(r.k)) : start()) };
}

const HOCH = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const hoch = (n) => [...String(n)].map((c) => HOCH[c]).join('');
const hatSatz = (l, n) => new RegExp(`(?<![${HOCH}])${hoch(n)}(?![${HOCH}])`).test(l);

// Zeile der Fundstelle suchen: Absatz → Satz → Nummer → Buchstabe
export function ziel(a, r) {
  let von = 0, bis = a.length, hit = null, satz = null;
  if (r.abs) {
    von = a.findIndex((l) => l.startsWith(`(${r.abs})`)); if (von < 0) return {};
    const e = a.findIndex((l, j) => j > von && /^\(\d+[a-z]?\)/.test(l)); bis = e < 0 ? a.length : e; hit = von;
  } else if (!r.nr && !r.satz) return {};
  let ab = von;
  if (r.satz && r.satz !== '1') { const j = a.findIndex((l, i) => i >= von && i < bis && !l.startsWith('\t') && hatSatz(l, r.satz)); if (j >= 0) { ab = hit = j; satz = { zeile: j, nr: r.satz }; } }
  if (r.nr) {
    const j = a.findIndex((l, i) => i >= ab && i < bis && new RegExp(`^\\t${r.nr}\\.`).test(l));
    if (j >= 0) {
      hit = j; satz = null;
      let e = a.findIndex((l, i) => i > j && (!l.startsWith('\t') || /^\t\d+[a-z]?\./.test(l))); if (e < 0) e = bis;
      if (r.bst) { const b = a.findIndex((l, i) => i > j && i < e && new RegExp(`^\\t\\t${r.bst}\\)`).test(l)); if (b >= 0) hit = b; }
      if (r.nsatz && r.nsatz !== '1') { const s = a.findIndex((l, i) => i >= hit && i < e && hatSatz(l, r.nsatz)); if (s >= 0) { hit = s; satz = { zeile: s, nr: r.nsatz }; } }
    }
  } else if (r.bst) { const b = a.findIndex((l, i) => i >= ab && i < bis && new RegExp(`^\\t${r.bst}\\)`).test(l)); if (b >= 0) hit = b; }
  return { hit, von: r.abs ? von : null, bis, satz };
}
// Satz mit amtlicher Satznummer hervorheben (bis zur nächsten Satznummer)
const markSatz = (h, n) => h.replace(new RegExp(`(?<![${HOCH}])${hoch(n)}(?![${HOCH}])[^${HOCH}]*`), '<mark>$&</mark>');

// Fundstelle in Richtlinien: Stichwort eines Hinweises, AEAO-Nummer („2.12“), sonst wie im Gesetz Absatz → Satz → Nummer
const glatt = (s) => s.toLowerCase().replace(/[^a-zäöüß0-9]/g, '');
export function rziel(a, r) {
  if (r.wort) { // erst genau, dann Anfang gleich („Nachschlagewerke“/„Nachschlagewerk“), dann als Stichwort in einer Aufzählung
    const w = glatt(r.wort).replace(/^kraftfahrzeug/, 'kfz'), K = a.map((l) => (l.startsWith('#') ? glatt(l).replace(/^kraftfahrzeug/, 'kfz') : '')), f = [(k) => k === w, (k) => k.startsWith(w), (k) => k.length > 6 && w.startsWith(k)];
    let j = -1; for (const t of f) if (j < 0) j = K.findIndex((k) => k && t(k));
    if (j < 0) j = a.findIndex((l) => /^\t+• /.test(l) && glatt(l).startsWith(w));
    if (j >= 0) return { hit: j, von: null, bis: 0 };
  }
  if (r.k === 'AEAO') { if (!r.nr) return {}; const j = a.findIndex((l) => new RegExp(`^\\t+${r.nr.replace(/\./g, '\\.')}\\.? `).test(l)); return j < 0 ? {} : { hit: j, von: null, bis: 0 }; }
  const z = ziel(a, r), m = / \((\d+)[a-z]?(?:–(\d+)[a-z]?)?\)$/.exec(r.n);
  // „H 15.7 (4)“ ist selbst schon die Fundstelle
  return z.hit == null && r.abs && m && !r.nr && !r.wort ? { hit: null, von: null, bis: 0, ganz: true } : z;
}
