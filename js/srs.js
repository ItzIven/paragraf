// Wiederholungsplanung nach dem SM-2-Prinzip, vereinfacht auf vier Bewertungen.
// 1 = Nochmal, 2 = Schwer, 3 = Gut, 4 = Leicht
import { progress, commit, today } from './store.js';
import { db } from './content.js';
import { plan, tagesmenge } from './plan.js';

const DAY = 86400000;

export function schedule(cardId, grade) {
  const now = Date.now();
  const c = progress.cards[cardId] || { ivl: 0, ease: 2.5, reps: 0, lapses: 0, first: now };
  if (grade === 1) {
    c.reps = 0; c.lapses += 1; c.ivl = 0; c.ease = Math.max(1.3, c.ease - 0.2);
    c.due = now + 10 * 60 * 1000;           // in 10 Minuten erneut
  } else {
    c.ivl = nextIvl(c, grade);
    c.ease = Math.max(1.3, c.ease + (grade === 2 ? -0.15 : grade === 4 ? 0.15 : 0));
    c.reps += 1;
    c.due = startOfDay(now) + c.ivl * DAY;
  }
  c.t = now;
  progress.cards[cardId] = c;
  const d = today();
  progress.days[d] = (progress.days[d] || 0) + 1;
  commit();
  return c;
}

// Abstand in Tagen für Bewertung 2–4
function nextIvl(c, grade) {
  if (c.reps === 0) return { 2: 1, 3: 2, 4: 4 }[grade];
  if (c.reps === 1) return { 2: 3, 3: 5, 4: 8 }[grade];
  return Math.max(c.ivl + 1, Math.round(c.ivl * (grade === 2 ? 1.2 : grade === 3 ? c.ease : c.ease * 1.3)));
}

const startOfDay = (ms) => { const d = new Date(ms); d.setHours(4, 0, 0, 0); return d.getTime(); };

export const isNew = (id) => !progress.cards[id];
export const isDue = (id) => { const c = progress.cards[id]; return c && c.due <= Date.now(); };

// Liefert die heutige Lernreihe: fällige Karten zuerst, dann neue bis zum Tageslimit
export function buildQueue(cards, { newLimit = neuLimit(), onlyDue = false } = {}) {
  const due = cards.filter((c) => isDue(c.id)).sort((a, b) => rang(a) - rang(b) || progress.cards[a.id].due - progress.cards[b.id].due);
  const fresh = onlyDue ? [] : mix(cards.filter((c) => isNew(c.id))).slice(0, Math.max(0, newLimit - newToday()));
  return [...due, ...fresh];
}

// Tagesmenge neuer Karten über alle gewählten Fächer: aus dem Lernplan oder fest eingestellt
export function neuLimit() {
  const p = plan(); if (!p.auto) return progress.settings.newPerDay;
  const k = db.cards.filter((c) => progress.settings.faecher.includes(c.fach)), g = k.filter(istBasis), neu = (l) => l.filter((c) => isNew(c.id)).length;
  return tagesmenge({ offen: neu(k), schon: newToday(), basis: neu(g), basisSchon: newToday(g) }, today(), p);
}
const block = (c) => db.blocks.find((b) => b.id === c.block);
export const istBasis = (c) => block(c)?.stufe === 1; // Grundgerüst: muss zu Beginn des Hauptstudiums sitzen
// Reihenfolge: Grundgerüst, dann Prio A (Stufe 2 vor 3), dann gemischte Prioritäten mit A, dann der Rest
const rang = (c) => { const b = block(c); if (!b) return 6; if (b.stufe === 1) return 0; return (b.prio === 'A' ? 1 : b.prio[0] === 'A' ? 3 : 5) + (b.stufe === 3 ? 1 : 0); };

// Neue Karten je Prioritätsstufe reihum aus allen Fächern, je Fach nach Lernblock; sonst käme wochenlang nur ein Fach dran
function mix(cards) {
  const st = [...Array(7)].map(() => []); cards.forEach((c) => st[rang(c)].push(c));
  return st.flatMap(reihum);
}
function reihum(cards) {
  const by = {};
  for (const c of cards) (by[c.fach] ||= []).push(c);
  const rows = Object.values(by).map((l) => l.sort((a, b) => (a.von ? 1 : 0) - (b.von ? 1 : 0) || String(a.block).localeCompare(String(b.block))));
  const out = [];
  for (let i = 0; rows.some((l) => i < l.length); i++) for (const l of rows) if (i < l.length) out.push(l[i]);
  return out;
}

export function newToday(karten) {
  let s = startOfDay(Date.now()); if (s > Date.now()) s -= DAY; // vor 4 Uhr zählt noch der Vortag
  return (karten ? karten.map((c) => progress.cards[c.id]) : Object.values(progress.cards)).filter((c) => (c?.first || 0) >= s).length;
}

export const label = (grade, cardId) => {
  const c = progress.cards[cardId] || { ivl: 0, ease: 2.5, reps: 0 };
  if (grade === 1) return '10 Min';
  const ivl = nextIvl(c, grade);
  return ivl < 31 ? `${ivl} T` : `${Math.round(ivl / 30)} Mon`;
};
