import { device, activeProfile, loadProfile, onChange } from './store.js';
import { loadContent, refreshRemote, applyQuelle, hasOnline } from './content.js';
import { initGesetz, closeGesetz } from './gesetz.js';
import { $, $$, toast } from './ui.js';
import { renderGate } from './views/profiles.js';
import * as heute from './views/heute.js';
import * as bloecke from './views/bloecke.js';
import * as karten from './views/karten.js';
import * as schemata from './views/schemata.js';
import * as pruefen from './views/pruefen.js';
import * as suche from './views/suche.js';
import * as marken from './views/marken.js';
import { loadFaelle } from './faelle.js';
import * as faelle from './views/faelle.js';
import { startZeit } from './plan.js';
import * as plan from './views/plan.js';
import * as gesetze from './views/gesetze.js';
import * as einstellungen from './views/einstellungen.js';

const routes = { heute, bloecke, karten, schemata, pruefen, suche, marken, gesetze, faelle, plan, einstellungen };
let current = null;

function route() {
  const view = $('#view'); closeGesetz(); document.body.classList.remove('fokus');
  if (!activeProfile()) { document.body.classList.add('gated'); $('.nav').hidden = true; renderGate(view, start); return; }
  $('.nav').hidden = false;
  const [name, ...params] = (location.hash.replace(/^#\/?/, '') || 'heute').split('/');
  const r = routes[name] || heute;
  current = r;
  $$('.nav a').forEach((a) => a.toggleAttribute('aria-current', a.dataset.tab === name || (name === 'faelle' && a.dataset.tab === 'pruefen' && innerWidth < 760) || (name === 'plan' && a.dataset.tab === 'heute') || (!routes[name] && a.dataset.tab === 'heute')));
  $$('.nav a[aria-current]').forEach((a) => a.setAttribute('aria-current', 'page'));
  view.innerHTML = '';
  r.render(view, params.map(decodeURIComponent));
  view.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

async function start(profileId) {
  loadProfile(profileId); applyQuelle();
  // Mit gespeicherten Inhalten sofort starten und im Hintergrund nach neuen sehen
  const neu = refreshRemote();
  if (!hasOnline()) await neu;
  if (!location.hash) location.hash = '#/heute'; else route();
  if (hasOnline() && (await neu) === 'neu') { toast('Inhalte aktualisiert'); if (current === heute) route(); }
}

window.addEventListener('hashchange', route);
startZeit(() => !!activeProfile());
onChange(() => current?.onStoreChange?.());

(async function boot() {
  await Promise.all([loadContent(), initGesetz(), loadFaelle()]);
  if (device.active && activeProfile()) await start(device.active); else route();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();

export { route };
