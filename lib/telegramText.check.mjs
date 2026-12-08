// Self-check for lib/telegramText.ts. Run: node lib/telegramText.check.mjs (Node >= 22.18 strips TS types).
import assert from 'node:assert/strict';
import { hashtag, summaryText, topicColor, topicName } from './telegramText.ts';

assert.equal(hashtag('Trazioni zavorrate'), '#trazionizavorrate');
assert.equal(hashtag('  Àlzate-laterali! '), '#alzatelaterali');
assert.equal(hashtag('pull_up'), '#pull_up');
assert.equal(hashtag('1'), '#_1');
assert.equal(hashtag('!!'), '');

assert.equal(topicName('2026-12-07'), '07/12/26');
assert.equal(topicName('2026-12-07', 'Push'), '07/12/26 · Push');
assert.equal(topicName('2026-12-07', 'x'.repeat(200)).length, 128);

assert.equal(topicColor('abc'), topicColor('abc'));
assert.ok([0x6fb9f0, 0xffd67e, 0xcb86db, 0x8eee98, 0xff93b2, 0xfb6f5f].includes(topicColor('w_123')));

const log = {
  id: '1', workoutId: 'w', title: 'Push', date: '2026-12-07T10:00:00Z', durationSec: 3125, note: 'buona',
  exercises: [
    { exerciseId: 'a', name: 'Panca', setsDone: 3, reps: 8, weightKg: 80 },
    { exerciseId: 'b', name: 'Dip', setsDone: 2, reps: 0, weightKg: 12, unit: 'reps', sets: [12, 10] },
  ],
};
const s = summaryText(log, { a: 'panca piana' });
assert.match(s, /^📋 Push\n⏱ 52:05 · 5 serie · /);
assert.match(s, /• Panca: 3×8 · 80 kg #pancapiana/);
assert.match(s, /• Dip: 2×max · 12 rep \/ 10 rep #dip/);
assert.match(s, /📝 buona$/);
console.log('telegramText ok');
