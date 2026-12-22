import { reader } from '../gesetz.js';

// #/gesetze · #/gesetze/AO · #/gesetze/AO/173
export function render(view, [k, n]) {
  view.innerHTML = '<div class="gesetz-seite"></div>';
  reader(view.firstElementChild, { seite: true }).go(k ? { k, n } : null);
}
