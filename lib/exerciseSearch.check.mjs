// Self-check for lib/exerciseSearch.ts. Run: node lib/exerciseSearch.check.mjs (Node >= 22.18 strips TS types).
import assert from 'node:assert/strict';
import { norm, rank, search } from './exerciseSearch.ts';

assert.equal(norm('  Àlzate Laterali '), 'alzate laterali');
assert.equal(rank('Panca piana', [], ''), 0);
assert.equal(rank('Panca piana', [], 'PAN'), 0);
assert.equal(rank('Panca piana', [], 'pia'), 1);
assert.equal(rank('Panca piana', [], 'piana panca'), 1);
assert.equal(rank('Superman', [], 'man'), 2);
assert.equal(rank('Panca piana', ['Petto'], 'petto'), 3);
assert.equal(rank('Panca piana', ['Petto'], 'petto pan'), 3);
assert.equal(rank('Panca piana', ['Petto'], 'squat'), undefined);
assert.equal(rank('Pull-up', [], 'up'), 1);
assert.equal(rank('Croci ai cavi', ['Pettorali'], 'pètto'), 3);

const e = (name, from = []) => ({ ex: { name }, from });
const list = [e('Trazioni', ['Panca day']), e('Superpanca'), e('Panca inclinata'), e('Panca piana'), e('Rematore')];
assert.deepEqual(search(list, 'panca').map(x => x.ex.name), ['Panca inclinata', 'Panca piana', 'Superpanca', 'Trazioni']);
assert.equal(search(list, '').length, 5);
console.log('exerciseSearch ok');
