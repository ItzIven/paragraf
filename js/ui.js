// Kleine DOM-Helfer
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ESC[c]);

// Einfache Auszeichnung in Inhalten: **fett**, Zeilenumbrüche, "- " als Liste
export function rich(s = '') {
  const lines = esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split('\n');
  let html = '', inList = false;
  const row = (l, t) => `<tr>${l.replace(/^\||\|\s*$/g, '').split('|').map((c) => `<${t}>${c.trim()}</${t}>`).join('')}</tr>`;
  for (let n = 0; n < lines.length; n++) {
    const l = lines[n];
    if (/^\|/.test(l)) { // Tabelle: | a | b |, zweite Zeile |---|---|
      if (inList) { html += '</ul>'; inList = false; }
      const head = /^\|[\s:|-]+$/.test(lines[n + 1] || '');
      html += '<div class="tbl"><table class="table">';
      for (let k = 0; /^\|/.test(lines[n] || ''); n++, k++) if (!(head && k === 1)) html += row(lines[n], head && !k ? 'th' : 'td');
      html += '</table></div>'; n--; continue;
    }
    if (/^- /.test(l)) { if (!inList) { html += '<ul>'; inList = true; } html += `<li>${l.slice(2)}</li>`; }
    else { if (inList) { html += '</ul>'; inList = false; } if (l.trim()) html += `<p>${l}</p>`; }
  }
  return html + (inList ? '</ul>' : '');
}

let toastTimer;
export function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

export function sheet(html, onMount) {
  const o = $('#overlay');
  o.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  o.hidden = false;
  const close = () => { o.hidden = true; o.innerHTML = ''; document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  o.onclick = (e) => { if (e.target === o) close(); };
  onMount?.(o.firstElementChild, close);
  o.querySelector('textarea, input, button, [href]')?.focus();
  return close;
}

export const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
// Zahl mit Einheit; Jahreszahlen ohne Tausenderpunkt
export const zahl = (n, einheit = '') => (einheit === 'Jahr' ? String(n) : `${Number(n).toLocaleString('de-DE', { minimumFractionDigits: n % 1 ? 2 : 0 })}${einheit ? ` ${esc(einheit)}` : ''}`);
