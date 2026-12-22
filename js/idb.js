// Kleiner Schlüssel-Wert-Speicher in IndexedDB. Die Inhalte sind für localStorage zu groß (Safari: rund 5 MB).
const open = () => new Promise((ok, no) => {
  const r = indexedDB.open('paragraf', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
let conn;
async function tx(mode, fn) {
  const d = await (conn ||= open());
  return new Promise((ok, no) => {
    const t = d.transaction('kv', mode), q = fn(t.objectStore('kv'));
    t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error);
  });
}
export const get = (k) => tx('readonly', (s) => s.get(k)).catch(() => undefined);
export const set = (k, v) => tx('readwrite', (s) => s.put(v, k));
export const del = (k) => tx('readwrite', (s) => s.delete(k)).catch(() => {});
