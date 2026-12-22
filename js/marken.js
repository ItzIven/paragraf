// Karten und Fragen merken oder als fehlerhaft markieren (wird mit dem Lernstand abgeglichen)
import { progress, commit } from './store.js';
import { esc, sheet, toast } from './ui.js';

export const flag = (id) => progress.flags[id]?.art || null;
export const flagged = (art) => Object.entries(progress.flags).filter(([, v]) => v.art && (!art || v.art === art)).sort((a, b) => b[1].t - a[1].t);
export function setFlag(id, art, note = '') { progress.flags[id] = { art, note, t: Date.now() }; commit(); }

export const flagButtons = (id) => `<div class="flags">
  <button class="chip" data-flag="merken" aria-pressed="${flag(id) === 'merken'}">☆ Merken</button>
  <button class="chip" data-flag="fehler" aria-pressed="${flag(id) === 'fehler'}">⚑ Fehler melden</button></div>`;

export function bindFlags(root, id, redraw) {
  root.querySelectorAll('[data-flag]').forEach((b) => b.onclick = () => {
    const art = b.dataset.flag;
    if (flag(id) === art) { setFlag(id, null); toast('Markierung entfernt'); return redraw(); }
    if (art === 'merken') { setFlag(id, 'merken'); toast('Gemerkt'); return redraw(); }
    sheet(`<h2 style="margin-top:0">Was stimmt nicht?</h2><p class="small muted">Eintrag ${esc(id)}. Die Liste findest du unter Einstellungen → Markierte Inhalte.</p>
      <form><textarea class="input" id="note" placeholder="z. B. falsche Frist, veraltete Norm"></textarea><button class="btn btn--primary btn--block" style="margin-top:12px">Speichern</button></form>`, (el, close) => {
      el.querySelector('form').onsubmit = (e) => { e.preventDefault(); setFlag(id, 'fehler', el.querySelector('#note').value.trim()); close(); toast('Als fehlerhaft markiert'); redraw(); };
    });
  });
}
export const herkunft = (x) => (x.von === 'FT' ? '<span class="src-tag" title="Übernommen aus dem Finanzwirt-Trainer, nicht einzeln nachgeprüft">Finanzwirt-Trainer</span>' : '');
