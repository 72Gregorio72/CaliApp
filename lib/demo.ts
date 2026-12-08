// Debug only: a month of fake history on a Mon/Wed/Fri plan. Everything uses the "demo_" id prefix,
// so re-seeding replaces the old demo data and never touches real data.
import type { WeeklyPlan } from '@/context/WeeklyPlanContext';
import type { Workout } from '@/context/WorkoutContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Bands, SessionLog, Unit } from './stats';

const ex = (id: string, name: string, sets: number, reps: number, restSeconds = 90) => ({ id: `demo_${id}`, name, sets, reps, restSeconds });
const now = new Date().toISOString();
const WORKOUTS: (Workout & { base: number[] })[] = [
  { id: 'demo_push', title: 'Demo Push', createdAt: now, exercises: [ex('panca', 'Panca piana', 4, 8), ex('lento', 'Lento avanti', 3, 10), ex('dip', 'Dip', 3, 12)], base: [60, 30, 10] },
  { id: 'demo_pull', title: 'Demo Pull', createdAt: now, exercises: [ex('trazioni', 'Trazioni', 4, 8), ex('rematore', 'Rematore', 4, 10), ex('curl', 'Curl bilanciere', 3, 12)], base: [0, 50, 25] },
  { id: 'demo_legs', title: 'Demo Gambe', createdAt: now, exercises: [ex('squat', 'Squat', 5, 5, 120), ex('stacco', 'Stacco rumeno', 3, 10), ex('pressa', 'Pressa', 3, 12), ex('plank', 'Plank', 3, 0)], base: [80, 70, 120, 0] },
];
// calisthenics demo: logged as max reps / hold seconds instead of kg
const CALI: Record<string, Unit> = { demo_trazioni: 'reps', demo_dip: 'reps', demo_plank: 'sec' };
// band assistance demo (Tue/Thu/Sat, outside the plan): every exercise tests one mix of reps and assistance trend.
// assistance going down session after session, every step size once (−20%, −10%, −5% of bodyweight, unchanged)
const LESS_HELP: Bands[] = [[0, 0, 3], [0, 0, 2], [0, 1, 1], [0, 1, 1], [0, 0, 1], [1, 1, 0], [1, 1, 0], [0, 1, 0], [1, 0, 0], [1, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
const MORE_HELP = [...LESS_HELP].reverse();
const same = () => 8;
const up = (n: number) => 5 + Math.round(n * 0.6);
const down = (n: number) => 12 - Math.round(n * 0.5);
const BAND_EX: [string, string, (n: number) => number, Bands[], Unit][] = [
  ['b1', 'Trazioni (rep uguali, meno elastici)', same, LESS_HELP, 'reps'],
  ['b2', 'Dip (più rep, meno elastici)', up, LESS_HELP, 'reps'],
  ['b3', 'Muscle up (meno rep, meno elastici)', down, LESS_HELP, 'reps'],
  ['b4', 'Pistol squat (più rep, più elastici)', up, MORE_HELP, 'reps'],
  ['b5', 'Front lever (tenuta più lunga, meno elastici)', n => 10 + 2 * n, LESS_HELP, 'sec'],
  ['b6', 'Chin up (rep uguali, più elastici)', same, MORE_HELP, 'reps'],
  ['b7', 'Piegamenti archer (meno rep, più elastici)', down, MORE_HELP, 'reps'],
  ['b8', 'Nordic curl (più rep, più elastici)', up, MORE_HELP, 'reps'],
  ['b9', 'Handstand push up (meno rep, meno elastici)', down, LESS_HELP, 'reps'],
  ['b10', 'Planche (tenuta più corta, più elastici)', n => 30 - 2 * n, MORE_HELP, 'sec'],
];
const BAND_WORKOUT: Workout = { id: 'demo_bands', title: 'Demo Elastici', createdAt: now, exercises: BAND_EX.map(([id, name, , help]) => ({ ...ex(id, name, 3, 0), bands: help.at(-1) })) };
const PLAN_ID = 'demo_plan';
// Mon, Wed, Fri
const SLOT: Record<number, number> = { 1: 0, 3: 1, 5: 2 };

const isDemo = (x: { id?: string } | null) => !!x?.id?.startsWith('demo_');
async function merge<T extends { id?: string }>(key: string, add: T[], prepend = false) {
  const old = (JSON.parse((await AsyncStorage.getItem(key)) ?? '[]') as T[]).filter(x => !isDemo(x));
  await AsyncStorage.setItem(key, JSON.stringify(prepend ? [...add, ...old] : [...old, ...add]));
}

export async function seedDemo() {
  const logs: SessionLog[] = [];
  const day = new Date();
  for (let back = 30; back >= 1; back--) {
    const d = new Date(day.getFullYear(), day.getMonth(), day.getDate() - back, 18, 30);
    if ([2, 4, 6].includes(d.getDay())) {
      const n = logs.filter(l => l.workoutId === BAND_WORKOUT.id).length;
      logs.unshift({
        id: `demo_b${back}`, workoutId: BAND_WORKOUT.id, title: BAND_WORKOUT.title, date: d.toISOString(), durationSec: 2400,
        exercises: BAND_EX.map(([id, name, value, help, unit]) => {
          const b = help[Math.min(n, help.length - 1)];
          return { exerciseId: `demo_${id}`, name, setsDone: 3, reps: 0, weightKg: value(n), unit, ...(b.some(c => c) ? { bands: [b, b, b] } : {}) };
        }),
      });
    }
    const slot = SLOT[d.getDay()];
    if (slot === undefined) continue;
    const w = WORKOUTS[slot];
    const n = logs.filter(l => l.workoutId === w.id).length; // nth time this workout: weights grow, with some noise
    logs.unshift({
      id: `demo_s${back}`,
      workoutId: w.id,
      planId: PLAN_ID,
      title: w.title,
      date: d.toISOString(),
      durationSec: 3000 + ((back * 137) % 900),
      exercises: w.exercises.map((e, i) => {
        const unit = CALI[e.id];
        if (unit) return { exerciseId: e.id, name: e.name, setsDone: e.sets, reps: e.reps, weightKg: (unit === 'sec' ? 20 : 6) + n * (unit === 'sec' ? 5 : 1), unit };
        const kg = w.base[i] ? w.base[i] + n * 2.5 - (n % 3 === 2 ? 2.5 : 0) : 0;
        return { exerciseId: e.id, name: e.name, setsDone: e.sets, reps: e.reps, ...(kg ? { weightKg: kg } : {}) };
      }),
    });
  }
  const plan: WeeklyPlan = {
    id: PLAN_ID,
    name: 'Demo PPL 3x',
    createdAt: now,
    days: (['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'] as const).map((d, i) => ({ day: d, workoutId: SLOT[(i + 1) % 7] !== undefined ? WORKOUTS[SLOT[(i + 1) % 7]].id : null })),
  };
  await merge('@gym_app_workouts', [...WORKOUTS.map(({ base, ...w }) => w), BAND_WORKOUT]);
  await merge('@gym_app_weekly_plans', [plan]);
  await merge('@gym_app_history', logs, true); // history is newest first
  await AsyncStorage.setItem('@gym_app_active_plan', PLAN_ID);

  // one weigh-in per morning for 90 days, slowly dropping with some noise; extra demo_ id marks them for re-seeding
  const weights = Array.from({ length: 90 }, (_, i) => {
    const back = 90 - i;
    return { id: `demo_bw${back}`, date: new Date(day.getFullYear(), day.getMonth(), day.getDate() - back, 8).toISOString(), kg: Math.round((80 - i * 0.05 + ((back * 7) % 5) * 0.2 - 0.4) * 10) / 10 };
  });
  const oldBw = (JSON.parse((await AsyncStorage.getItem('@gym_app_body_weight')) ?? '[]') as { id?: string; date: string }[]).filter(x => !isDemo(x));
  // body weights are newest first, real ones may be newer or older than the demo month
  await AsyncStorage.setItem('@gym_app_body_weight', JSON.stringify([...oldBw, ...weights].sort((a, b) => b.date.localeCompare(a.date))));
}
