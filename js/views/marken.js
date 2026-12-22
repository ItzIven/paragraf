import { raw } from '../content.js';
import { esc, toast } from '../ui.js';
import { flagged, setFlag } from '../marken.js';

// #/marken: gemerkte und als fehlerhaft gemeldete Karten und Fragen
export function render(view) {
  const byId = new Map([...raw.cards, ...raw.questions].map((x) => [x.id, x]));
  const list = (art) => flagged(art).map(([id, f]) => ({ id, f, x: byId.get(id) }));
  const merken = list('merken'), fehler = list('fehler');
  const row = ({ id, f, x }) => `<div class="panel row mark-row"><div><span class="small muted">${esc(x?.block || '')} ${esc(id)}</span><br>${esc(x?.front || x?.frage || 'Nicht in den geladenen Inhalten')}${f.note ? `<br><span class="small">Notiz: ${esc(f.note)}</span>` : ''}</div><span class="spacer"></span><button class="btn btn--ghost" data-id="${esc(id)}">Entfernen</button></div>`;
  view.innerHTML = `<div class="head"><h1>Markierte Inhalte</h1></div>
    <h2>Gemeldete Fehler (${fehler.length})</h2>
    ${fehler.length ? `<div class="stack">${fehler.map(row).join('')}<button class="btn" id="copy">Liste kopieren</button></div>` : '<p class="muted">Keine. Nach dem Aufdecken einer Karte oder Lösung kannst du einen Fehler melden.</p>'}
    <h2>Gemerkt (${merken.length})</h2>
    ${merken.length ? `<div class="stack">${merken.some((m) => m.x?.front) ? '<a class="btn btn--primary" href="#/karten/gemerkt">Gemerkte Karten lernen</a>' : ''}${merken.map(row).join('')}</div>` : '<p class="muted">Noch nichts gemerkt.</p>'}`;
  view.querySelectorAll('[data-id]').forEach((b) => b.onclick = () => { setFlag(b.dataset.id, null); render(view); });
  view.querySelector('#copy')?.addEventListener('click', async () => {
    const text = fehler.map(({ id, f, x }) => `${id}: ${x?.front || x?.frage || ''}\n  Notiz: ${f.note || 'keine'}`).join('\n');
    try { await navigator.clipboard.writeText(text); toast('Liste kopiert'); } catch { toast('Kopieren nicht möglich'); }
  });
}
