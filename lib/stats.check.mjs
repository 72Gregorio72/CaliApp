// Self-check for lib/stats.ts. Run: node lib/stats.check.mjs (Node >= 22.18 strips TS types).
import assert from 'node:assert/strict';
import { bestKg, e1rm, fmtSets, fmtVal, fmtVolume, fromUnit, setLbs, toUnit, UNITS, lastFor, weeklyVolume, unifyIds, parseKg, thisWeek, volume, weekStreak, weightPoints, weightSeries } from './stats.ts';

assert.equal(parseKg('80'), 80);
assert.equal(parseKg('80,5 kg'), 80.5);
assert.equal(parseKg('2x20'), undefined);
assert.equal(parseKg(undefined), undefined);
assert.equal(parseKg(80), 80);

const log = (date, kg, sets = 3) => ({ id: date, workoutId: 'w', title: 'T', date, durationSec: 60, exercises: [{ exerciseId: 'a', name: 'Panca', setsDone: sets, reps: 10, weightKg: kg }] });
// newest first, like the app stores them
const logs = [log('2026-11-18T10:00:00', 70), log('2026-11-11T10:00:00', 80), log('2026-11-04T10:00:00', 60)];

assert.equal(lastFor(logs, 'a').weightKg, 70);
assert.equal(lastFor(logs, 'zzz'), undefined);
assert.equal(bestKg(logs, 'a'), 80);
assert.deepEqual(weightSeries(logs, 'a'), [60, 80, 70]);
assert.equal(weightPoints(logs, 'a')[0].date, '2026-11-04T10:00:00');
assert.equal(volume(logs[0]), 3 * 10 * 70);

// calisthenics units: kept apart from kg in records, volume and charts
const hold = { id: 'h', workoutId: 'w', title: 'T', date: '2026-11-19T10:00:00', durationSec: 60, exercises: [{ exerciseId: 'a', name: 'Panca', setsDone: 3, reps: 10, weightKg: 45, unit: 'sec' }] };
assert.equal(bestKg([hold, ...logs], 'a'), 80);
assert.equal(bestKg([hold, ...logs], 'a', 'sec'), 45);
assert.equal(volume(hold), 0);
assert.deepEqual(weightSeries([hold, ...logs], 'a'), [45]);
assert.equal(fmtVal(12.5, 'reps'), '12,5 rep');

const wed = new Date('2026-11-18T20:00:00'); // Wednesday
assert.equal(thisWeek(logs, wed).length, 1);
assert.equal(weekStreak(logs, wed), 3);
assert.equal(weekStreak(logs.slice(1), wed), 2); // nothing yet this week: still counts the past ones
assert.equal(weekStreak([logs[2]], wed), 0); // gap of a week breaks it

// per-set values: volume sums each set
assert.equal(volume({ exercises: [{ exerciseId: 'a', name: 'P', setsDone: 3, reps: 10, weightKg: 85, sets: [80, 80, 85] }] }), 2450);
assert.equal(fmtSets({ weightKg: 85, sets: [80, 82.5] }), '80, 82,5 kg');
assert.equal(fmtSets({ weightKg: 85 }), '85 kg');
assert.equal(e1rm(100, 1), 100);
assert.equal(e1rm(100, 5), 116.7);

const wv = weeklyVolume(logs, 4, wed);
assert.equal(wv.length, 4);
assert.deepEqual(wv.map(p => p.kg), [0, 1800, 2400, 2100]);

// same name in two workouts -> one id; never two exercises of one workout on the same id
const ws = [
  { exercises: [{ id: 'a1', name: 'Panca piana' }, { id: 'b1', name: 'Squat' }] },
  { exercises: [{ id: 'a2', name: ' panca  Piana ' }, { id: 'c2', name: 'Curl' }] },
  { exercises: [{ id: 'a1', name: 'Panca piana' }, { id: 'a3', name: 'Panca piana' }] },
  { exercises: [{ id: 'e', name: '' }, { id: 'f', name: '' }] },
];
assert.deepEqual(unifyIds(ws), { a2: 'a1' });
assert.deepEqual(unifyIds([ws[0]]), {});

// lbs: only display/input convert, kg stays the stored unit
setLbs(true);
assert.equal(fmtVal(100), '220,5 lbs');
assert.equal(fmtVal(30, 'sec'), '30 s');
assert.equal(fmtSets({ weightKg: 85, sets: [80, 82.5] }), '176,4, 181,9 lbs');
assert.equal(fmtVolume(1000), `${(2205).toLocaleString('it-IT')} lbs`);
assert.equal(UNITS[0].label, 'Lbs');
assert.ok(Math.abs(fromUnit(toUnit(80)) - 80) < 0.05);
assert.equal(fromUnit(12, 'reps'), 12);
setLbs(false);
assert.equal(fmtVal(82.5), '82,5 kg');
assert.equal(fromUnit(80), 80);

console.log('stats ok');

// band assistance: values stay as logged, the chart colors the change in assistance
{
  const { assistColor, bandsText, entryAssist } = await import('./stats.ts');
  assert.equal(bandsText([2, 1, 0]), '2 micro + 1 media');
  assert.equal(bandsText(undefined), '');
  const ex = (date, v, bands) => ({ id: date, workoutId: 'w', title: 'T', date, durationSec: 60, exercises: [{ exerciseId: 'p', name: 'Trazioni', setsDone: 1, reps: 0, weightKg: v, unit: 'reps', ...(bands ? { bands } : {}) }] });
  // newest first: 10 free, then 10 with a medium band, then 12 with a big band
  const hist = [ex('2026-11-20T10:00:00', 12, [[0, 0, 1]]), ex('2026-11-19T10:00:00', 10, [[0, 1, 0]]), ex('2026-11-18T10:00:00', 10)];
  const pts = weightPoints(hist, 'p');
  assert.deepEqual(pts.map(p => p.kg), [10, 10, 12]); // real values, not converted
  assert.deepEqual(pts.map(p => p.assist), [0, 0.1, 0.2]);
  assert.equal(bestKg(hist, 'p', 'reps'), 12);
  assert.equal(bestKg(hist, 'p', 'reps', 0), 10); // assisted sets never beat free ones
  assert.equal(bestKg(hist, 'p', 'reps', 0.1), 10);
  // top set with least help: 8 free and 8 with a band -> free
  assert.equal(entryAssist({ weightKg: 8, bands: [[0, 0, 1], [0, 0, 0]] }), 0);
  assert.equal(entryAssist({ weightKg: 8, sets: [8, 5], bands: [[0, 1, 0], [0, 0, 0]] }), 0.1);
  assert.equal(assistColor(0), undefined);
  assert.equal(assistColor(0.05), '#F5C518'); // +1 micro: yellow
  assert.equal(assistColor(0.1), '#F28C28');
  assert.equal(assistColor(0.2), '#E53935');
  assert.equal(assistColor(0.4), '#8B0000');
  assert.equal(assistColor(-0.05), '#4FC3F7'); // less help: light blue -> green
  assert.equal(assistColor(-0.3), '#43A047');
  assert.equal(fmtSets({ exerciseId: 'p', name: 'T', setsDone: 2, reps: 0, weightKg: 8, unit: 'reps', sets: [8, 3], bands: [[0, 0, 1], [0, 0, 0]] }), '8 (1 grande), 3 rep');
}
console.log('band checks ok');
