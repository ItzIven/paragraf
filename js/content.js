// Inhalte: Lernblöcke (Prüfungslehrplan) + Karten, Fragen, Schemata je Fach.
// Quelle 1: gebündelte Demo-Dateien. Quelle 2 (vorrangig): Tabelle "content"
// in Supabase, nur mit Konto oder Zugangscode lesbar; liegt für offline in IndexedDB.
import { CONFIG, hasSync } from './config.js';
import { activeProfile, progress } from './store.js';
import * as idb from './idb.js';
import * as sb from './supabase.js';

export const db = { blocks: [], cards: [], questions: [], schemas: [], packs: {} };
// Alle geladenen Inhalte. db enthält davon nur die im Profil gewählte Quelle (Einstellungen → Inhalte).
export const raw = { cards: [], questions: [], schemas: [], faelle: [] };
const KINDS = Object.keys(raw);
const CACHE = 'paragraf.content';       // Online-Inhalte (für offline)
const LOCAL = 'paragraf.content.local'; // per Datei importierte Inhalte (ohne Supabase)
const CODE = 'paragraf.zugang';         // Zugangscode dieses Geräts (Inhalte ohne eigenes Konto)
let online = [], local = [];            // Spiegel der beiden IndexedDB-Einträge

export const QUELLEN = { alle: 'Alle', eigen: 'Nur Paragraf', FT: 'Nur Finanzwirt-Trainer' };
export function applyQuelle() {
  const q = progress.settings.quelle || 'alle';
  for (const k of KINDS) db[k] = q === 'alle' ? raw[k] : raw[k].filter((x) => (q === 'FT') === (x.von === 'FT'));
}

function ingest(pack, origin) {
  const f = pack.fach;
  db.packs[f] = { version: pack.version, origin, demo: !!pack.demo, hinweis: pack.hinweis || '' };
  for (const k of KINDS) raw[k] = raw[k].filter((x) => x.fach !== f).concat((pack[k] || []).map((x) => ({ ...x, fach: f })));
}

// Früher lagen die Inhalte in localStorage: einmalig übernehmen und dort Platz schaffen
async function stored(key) {
  const old = localStorage.getItem(key);
  if (old) {
    try { await idb.set(key, JSON.parse(old)); localStorage.removeItem(key); } catch { try { return JSON.parse(old); } catch { /* unlesbar */ } }
  }
  return (await idb.get(key)) || [];
}

export async function loadContent() {
  db.blocks = (await fetch('content/blocks.json').then((r) => r.json())).blocks;
  for (const url of CONFIG.bundledContent) {
    try { ingest(await fetch(url).then((r) => r.json()), 'demo'); } catch { /* offline ohne Cache */ }
  }
  online = await stored(CACHE); online.forEach((p) => ingest(p, 'online'));
  local = await stored(LOCAL); local.forEach((p) => ingest(p, 'datei'));
  applyQuelle();
}

// Inhaltsdatei (z. B. ao.json) direkt auf dem Gerät übernehmen
export async function importContent(text) {
  const pack = JSON.parse(text);
  if (!pack.fach || !Array.isArray(pack.cards || []) || !pack.version) throw new Error('Keine gültige Inhaltsdatei');
  local = [...local.filter((x) => x.fach !== pack.fach), pack];
  await idb.set(LOCAL, local);
  ingest(pack, 'datei'); applyQuelle();
  return pack;
}

export const localPacks = () => local;
export const hasOnline = () => online.length > 0;

// Per Datei geladene Inhalte nach Supabase übertragen (nur Admin-Konten, siehe schema.sql).
// Danach gilt überall der Online-Stand; die lokale Kopie würde spätere Updates verdecken.
export async function uploadLocal() {
  const p = activeProfile();
  if (!hasSync() || !p?.session) throw new Error('Nicht mit Sync verbunden');
  p.session = await sb.refresh(p.session);
  const done = [];
  for (const pack of local) { await sb.uploadContent(p.session, pack); done.push(pack.fach); }
  if (await refreshRemote({ force: true })) { local = []; await idb.del(LOCAL); online.forEach((x) => ingest(x, 'online')); applyQuelle(); }
  return done;
}

export const hasCode = () => !!localStorage.getItem(CODE);

async function storeRows(rows) {
  const packs = rows.map((r) => ({ ...r.data, fach: r.fach, version: r.version, sig: `${r.version}|${r.updated_at || ''}` }));
  const neu = new Set(packs.map((p) => p.fach));
  online = [...online.filter((p) => !neu.has(p.fach)), ...packs];
  try { await idb.set(CACHE, online); } catch { /* ohne Speicher gelten die Inhalte bis zum Schließen */ }
  const eigene = new Set(local.map((p) => p.fach));
  packs.filter((p) => !eigene.has(p.fach)).forEach((p) => ingest(p, 'online'));
  applyQuelle();
}

// Inhalte mit Zugangscode freischalten (gilt für alle Profile auf diesem Gerät)
export async function unlockWithCode(code) {
  await storeRows(await sb.contentByCode(code.trim()));
  localStorage.setItem(CODE, code.trim());
}

// Zugangscode entfernen; mitgeladene Online-Inhalte verschwinden, solange niemand angemeldet ist
export async function forgetCode() {
  localStorage.removeItem(CODE);
  if (!activeProfile()?.session) await dropOnline();
}

async function dropOnline() {
  online = []; await idb.del(CACHE);
  for (const k of KINDS) raw[k] = [];
  db.packs = {};
  await loadContent();
}

// Fragt zuerst nur die Versionen ab und lädt dann die geänderten Fächer.
// Ergebnis: 'neu' (etwas geladen), 'aktuell' oder false (offline, kein Zugang, Fehler).
export async function refreshRemote({ force = false } = {}) {
  const p = activeProfile();
  if (!hasSync() || !navigator.onLine) return false;
  const code = localStorage.getItem(CODE);
  if (!p?.session && !code) return false;
  try {
    if (p?.session) p.session = await sb.refresh(p.session);
    let faecher = null;
    if (!force && online.length) {
      const v = await (p?.session ? sb.versions(p.session) : sb.versionsByCode(code)).catch((e) => { if (/Zugangscode/.test(e.message)) throw e; return null; });
      if (v) {
        faecher = v.filter((r) => online.find((o) => o.fach === r.fach)?.sig !== `${r.version}|${r.updated_at || ''}`).map((r) => r.fach);
        if (!faecher.length) return 'aktuell';
      }
    }
    const alt = new Set(online.map((o) => `${o.fach}|${o.sig}`));
    await storeRows(p?.session ? await sb.fetchContent(p.session, faecher) : await sb.contentByCode(code, faecher));
    return online.some((o) => !alt.has(`${o.fach}|${o.sig}`)) ? 'neu' : 'aktuell';
  } catch (e) {
    if (/Zugangscode/.test(e.message)) { localStorage.removeItem(CODE); await dropOnline(); }
    return false;
  }
}

// Hinweis, wenn Fächer nur als Demo oder gar nicht vorliegen (geschützte Inhalte gibt es nur nach Anmeldung)
export function loginHint() {
  const p = activeProfile();
  const fehlt = CONFIG.faecher.filter((f) => !db.packs[f.id] || db.packs[f.id].demo || db.packs[f.id].origin === 'demo');
  if (!fehlt.length) return '';
  const names = fehlt.map((f) => f.id).join(', ');
  const text = p?.session || hasCode()
    ? `Für ${names} sind noch keine vollständigen Inhalte geladen. Tippe in den Einstellungen auf „Inhalte neu laden“.`
    : `Du siehst nur Demo-Inhalte. Mit dem Zugangscode schaltest du einmalig alle Fächer frei (${names}).`;
  return `<div class="notice"><p>${text}</p><a class="btn" href="#/einstellungen/zugang">${p?.session || hasCode() ? 'Zu den Einstellungen' : 'Code eingeben'}</a></div>`;
}

export const fachName = (id) => CONFIG.faecher.find((f) => f.id === id)?.name || id;
export const blockById = (id) => db.blocks.find((b) => b.id === id);
export const cardsFor = ({ fach, block } = {}) => db.cards.filter((c) => (!fach || c.fach === fach) && (!block || c.block === block));
export const questionsFor = ({ faecher, block } = {}) => db.questions.filter((q) => (!faecher || faecher.includes(q.fach)) && (!block || q.block === block));
