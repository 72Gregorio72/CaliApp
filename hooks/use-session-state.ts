import React from 'react';
import type { Exercise, Workout } from '@/context/WorkoutContext';
import { FREE_WORKOUT_ID, useHistory, type SessionDraft } from '@/context/HistoryContext';
import { groupAt, groupsOf, normalizeBlocks } from '@/lib/blocks';
import { fmtSets, fmtVal, lastFor, parseKg, unitOf, type Bands, type SessionLog, type Unit } from '@/lib/stats';

type Counters = SessionDraft['counters'];

export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });

// resume the saved draft for this workout, otherwise start fresh with last session's weights prefilled
function initialState(workoutId: string, exercises: Exercise[], sessions: SessionLog[], draft: SessionDraft | null) {
  if (draft?.workoutId === workoutId) {
    return {
      counters: draft.counters,
      weights: draft.weights,
      setVals: draft.setVals ?? {},
      bands: draft.bands ?? {},
      setBands: draft.setBands ?? {},
      units: draft.units ?? {},
      logged: draft.logged ?? {},
      swaps: draft.swaps ?? {},
      note: draft.note ?? '',
      freeExercises: draft.freeExercises ?? [],
      edits: draft.edits ?? {},
      currentId: draft.currentId ?? null,
      timers: draft.timers,
      startedAt: draft.startedAt,
      nextId: draft.nextWorkoutId,
    };
  }
  const counters: Counters = {};
  const weights: Record<string, number> = {};
  const units: Record<string, Unit> = {};
  exercises.forEach(ex => {
    counters[ex.id] = { currentSet: 0, done: false };
    const last = lastFor(sessions, ex.id);
    const v = last?.weightKg ?? parseKg(ex.maxWeight);
    if (v) weights[ex.id] = v;
    if (last) units[ex.id] = unitOf(last); // keep the unit chosen last time (kg / rep / tenuta)
  });
  return { counters, weights, setVals: {}, bands: {}, setBands: {}, units, logged: {}, swaps: {}, note: '', freeExercises: [], edits: {}, currentId: null, timers: undefined, startedAt: Date.now(), nextId: undefined };
}

export type SessionState = ReturnType<typeof useSessionState>;

/**
 * Data of a running session, saved to the draft as soon as it changes.
 * `baseWorkout` is undefined for the free workout. Mount only once history has loaded and key it by workout:
 * the draft is read on mount only, later draft/history writes come from this screen.
 */
export function useSessionState(workoutId: string, baseWorkout: Workout | undefined, nextParam: string | undefined) {
  const { sessions, draft, setDraft } = useHistory();
  const isFree = workoutId === FREE_WORKOUT_ID;
  const [init] = React.useState(() => initialState(workoutId, baseWorkout?.exercises ?? [], sessions, draft));
  // warm-up: `next` (or the draft's, on "Riprendi") is the workout that follows it
  const nextId = nextParam ?? init.nextId;
  const startedAt = init.startedAt;
  // free workout: starts empty, exercises are added during the session
  const [freeExercises, setFreeExercises] = React.useState<Exercise[]>(init.freeExercises);
  const freeWorkout = React.useMemo(() => ({ id: FREE_WORKOUT_ID, title: 'Allenamento libero', exercises: freeExercises, createdAt: '' }), [freeExercises]);
  const workout: Workout = baseWorkout ?? freeWorkout;

  const [counters, setCounters] = React.useState<Counters>(init.counters);
  const [currentExerciseId, setCurrentExerciseId] = React.useState<string | null>(init.currentId);
  const [weights, setWeights] = React.useState<Record<string, number>>(init.weights);
  const [setVals, setSetVals] = React.useState<Record<string, number[]>>(init.setVals);
  // band assistance picked for the next sets (missing = the exercise's suggested one) and the one of each done set
  const [bands, setBands] = React.useState<Record<string, Bands>>(init.bands);
  const [setBandsOf, setSetBandsOf] = React.useState<Record<string, Bands[]>>(init.setBands);
  const [units, setUnits] = React.useState<Record<string, Unit>>(init.units);
  const [logged, setLogged] = React.useState<Record<string, true>>(init.logged);
  // replacements for this session only: the saved workout is never touched
  const [swaps, setSwaps] = React.useState<Record<string, Exercise>>(init.swaps);
  const [note, setNote] = React.useState(init.note);
  // changes to exercises made during the session; the end of the workout asks whether to keep them in the saved workout
  const [edits, setEdits] = React.useState<Record<string, Partial<Exercise>>>(init.edits);
  const sessionExercises = React.useMemo(
    () => normalizeBlocks(workout.exercises.map(e => swaps[e.id] ?? e).map(e => (edits[e.id] ? { ...e, ...edits[e.id] } : e))),
    [workout, swaps, edits],
  );

  // persist progress as soon as a set is done, so leaving or killing the app doesn't lose it
  const draftRef = React.useRef<SessionDraft | null>(null); // last saved draft: leaving the screen adds the timers to it
  const finishedRef = React.useRef(false); // saved or discarded: leaving must not write the draft back
  const saveDraft = React.useEffectEvent((d: SessionDraft) => {
    draftRef.current = d;
    setDraft(d);
  });
  React.useEffect(() => {
    if (!Object.values(counters).some(c => c.currentSet > 0) && !Object.keys(logged).length && !Object.keys(swaps).length && !note.trim() && !freeExercises.length && !Object.keys(edits).length) return;
    saveDraft({ workoutId: workout.id, startedAt, counters, weights, setVals, bands, setBands: setBandsOf, units, logged, swaps, note, edits, ...(isFree ? { freeExercises } : {}), ...(nextId ? { nextWorkoutId: nextId } : {}) });
  }, [counters, weights, setVals, bands, setBandsOf, units, logged, swaps, note, freeExercises, edits, workout.id, startedAt, isFree, nextId]);

  // last session's value and unit, for an exercise that enters the session midway
  const prefill = (ex: Exercise) => {
    if (weights[ex.id]) return;
    const last = lastFor(sessions, ex.id);
    const v = last?.weightKg ?? parseKg(ex.maxWeight);
    if (v) setWeights(prev => ({ ...prev, [ex.id]: v }));
    if (last) setUnits(prev => ({ ...prev, [ex.id]: unitOf(last) }));
  };

  const addFreeExercise = (ex: Exercise) => {
    // already in this session: a copy with its own id, since sets and values are tracked by id
    if (sessionExercises.some(e => e.id === ex.id)) ex = { ...ex, id: `${ex.id}_${Date.now()}` };
    setFreeExercises(prev => [...prev, { ...ex, supersetWithNext: false, block: undefined }]);
    prefill(ex);
    setCurrentExerciseId(ex.id);
  };

  // picking the original back undoes the swap; the replacement keeps the slot's superset link and block
  const swapExercise = (origId: string, ex: Exercise) => {
    const orig = workout.exercises.find(e => e.id === origId);
    if (!orig) return;
    const shownId = (swaps[origId] ?? orig).id;
    if (ex.id === shownId) return;
    // already in this session: a copy with its own id, since sets and values are tracked by id
    if (ex.id !== origId && sessionExercises.some(e => e.id === ex.id)) ex = { ...ex, id: `${ex.id}_${Date.now()}` };
    setSwaps(prev => {
      const next = { ...prev };
      if (ex.id === origId) delete next[origId];
      else next[origId] = { ...ex, supersetWithNext: orig.supersetWithNext, block: orig.block };
      return next;
    });
    prefill(ex);
    if (currentExerciseId === shownId) setCurrentExerciseId(ex.id);
  };

  // a set records the value shown when it is ticked; unticking drops it
  const setSet = (exId: string, maxSets: number, n: number) => {
    setCounters(prev => ({ ...prev, [exId]: { currentSet: n, done: n >= maxSets } }));
    setSetVals(prev => {
      const v = (prev[exId] ?? []).slice(0, n);
      while (v.length < n) v.push(weights[exId] ?? 0);
      return { ...prev, [exId]: v };
    });
    setSetBandsOf(prev => {
      const b = (prev[exId] ?? []).slice(0, n);
      while (b.length < n) b.push(bandsFor(exId));
      return { ...prev, [exId]: b };
    });
  };
  const bandsFor = (exId: string): Bands => bands[exId] ?? sessionExercises.find(e => e.id === exId)?.bands ?? [0, 0, 0];
  const pickBands = (exId: string, b: Bands) => setBands(prev => ({ ...prev, [exId]: b }));
  const setsOf = (exId: string) => counters[exId]?.currentSet ?? 0;
  const decSet = (exId: string, maxSets: number) => setSet(exId, maxSets, Math.max(setsOf(exId) - 1, 0));

  const saveExerciseWeight = (exerciseId: string, v: number, unit: Unit) => {
    // sets ticked with no value yet, or in another unit, take the new value
    const unitChanged = unit !== (units[exerciseId] ?? 'kg');
    setSetVals(prev => ({ ...prev, [exerciseId]: (prev[exerciseId] ?? []).map(x => (unitChanged || !x ? v : x)) }));
    setWeights(prev => ({ ...prev, [exerciseId]: v }));
    setUnits(prev => ({ ...prev, [exerciseId]: unit }));
    setLogged(prev => ({ ...prev, [exerciseId]: true }));
  };

  const currentExercise = React.useMemo((): Exercise => {
    if (sessionExercises.length === 0) {
      return { id: '', name: '', sets: 0, reps: 0, restSeconds: 0, description: '', durationSeconds: 0, maxWeight: '' };
    }
    const selected = currentExerciseId ? sessionExercises.find(ex => ex.id === currentExerciseId) : undefined;
    if (selected) return selected;
    const firstIncomplete = sessionExercises.find(ex => (counters[ex.id]?.currentSet ?? 0) < ex.sets);
    return firstIncomplete ?? sessionExercises[sessionExercises.length - 1];
  }, [sessionExercises, counters, currentExerciseId]);

  const plusSet = () => {
    if (!currentExercise.id) return;
    // free workout: no planned set count, past the last set it adds one
    if (isFree && setsOf(currentExercise.id) >= currentExercise.sets) {
      const sets = currentExercise.sets + 1;
      setFreeExercises(prev => prev.map(e => (e.id === currentExercise.id ? { ...e, sets } : e)));
      setSet(currentExercise.id, sets, sets);
      return;
    }
    setSet(currentExercise.id, currentExercise.sets, Math.min(setsOf(currentExercise.id) + 1, currentExercise.sets));
  };

  // edits change only this session; for a free workout they go straight into its exercises
  const changeExercise = (id: string, patch: Partial<Exercise>) =>
    isFree ? setFreeExercises(prev => prev.map(e => (e.id === id ? { ...e, ...patch } : e))) : setEdits(prev => ({ ...prev, [id]: { ...prev[id], ...patch } }));

  // blocks (superset / EMOM / AMRAP) and the one holding the current exercise
  const groups = React.useMemo(() => groupsOf(sessionExercises), [sessionExercises]);
  const curGroup = groupAt(groups, sessionExercises.findIndex(ex => ex.id === currentExercise.id));
  const timed = curGroup && (curGroup.type === 'emom' || curGroup.type === 'amrap') ? curGroup : undefined;
  const timedMembers = timed ? sessionExercises.slice(timed.start, timed.end) : [];

  const doneOf = (ex: Exercise) => Math.min(counters[ex.id]?.currentSet ?? 0, ex.sets);
  const totalSets = sessionExercises.reduce((n, ex) => n + ex.sets, 0);
  const doneSets = sessionExercises.reduce((n, ex) => n + doneOf(ex), 0);
  const lastText = (exId: string) => {
    const l = lastFor(sessions, exId);
    return l ? `Ultima volta (${fmtDate(l.date)}): ${l.setsDone}×${l.reps}${l.weightKg ? ` · ${fmtSets(l)}` : ''}` : null;
  };
  const unitFor = (exId: string) => units[exId] ?? 'kg';
  const valueText = (exId: string) => (weights[exId] ? fmtVal(weights[exId], unitFor(exId)) : null);

  return {
    workout, isFree, nextId, startedAt, initialTimers: init.timers,
    exercises: sessionExercises, currentExercise, setCurrentExerciseId, groups, curGroup, timed, timedMembers,
    counters, weights, setVals, setBands: setBandsOf, bandsFor, pickBands, logged, swaps, edits, note, setNote,
    addFreeExercise, swapExercise, setSet, setsOf, decSet, plusSet, saveExerciseWeight, changeExercise,
    doneOf, totalSets, doneSets, lastText, unitFor, valueText,
    draftRef, finishedRef,
  };
}
