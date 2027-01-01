// Aufruf: node tools/test/mischen.mjs ../paragraf-inhalte/{ao,ust,est,bilr,bdg}.json
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { GRUPPEN, mischen, zweigVon } from '../../js/mischen.js';
const fragen = process.argv.slice(2).flatMap((f) => JSON.parse(readFileSync(f)).questions);
for (const g of GRUPPEN) {
  const je = g.zweige.map((x) => fragen.filter((q) => !q.fall && zweigVon(g, q) === x).length);
  const r = mischen(g, fragen, 12);
  console.log(g.id, je.join('/'), '->', r.length);
  assert(r.length > 0, g.id);
  assert.equal(new Set(r.map((q) => q.id)).size, r.length);
  assert(new Set(r.map((q) => zweigVon(g, q))).size >= 2);
  assert(!r.some((q) => q.fall));
}
assert.deepEqual(mischen(GRUPPEN[0], [{ id: 'a', norm: '§ 129 AO' }]), []);
assert.equal(zweigVon(GRUPPEN[0], { norm: '§ 1 AO; § 129 AO' }), undefined);
console.log('ok');
