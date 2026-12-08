import { Alert } from 'react-native';
import { router } from 'expo-router';
import { clock } from '@/components/session/TimerCard';
import { useHistory } from '@/context/HistoryContext';
import { useWeeklyPlans } from '@/context/WeeklyPlanContext';
import { useWorkouts, type Exercise } from '@/context/WorkoutContext';
import { normalizeBlocks } from '@/lib/blocks';
import { postSummary } from '@/lib/telegram';
import { assistOf, bestKg, entryAssist, fmtVal, fmtVolume, parseKg, unitOf, volume, type SessionLog } from '@/lib/stats';
import { fmtDate, type SessionState } from '@/hooks/use-session-state';

/** End of a session: saves it to history with its records, or for a warm-up moves on to the next workout. */
export function useFinishSession(s: SessionState, isWarmup: boolean) {
  const { addWorkout, updateWorkout } = useWorkouts();
  const { sessions, addSession, setDraft } = useHistory();
  const { plans, activePlanId } = useWeeklyPlans();
  const { workout, exercises, isFree, nextId, counters, logged, setVals, setBands, weights, edits, note, startedAt, doneOf, doneSets, totalSets, unitFor, finishedRef } = s;
  // only exercises of the saved workout: a swapped-in one is session-only by design
  const editedIds = isFree ? [] : Object.keys(edits).filter(id => workout.exercises.some(e => e.id === id));

  const finish = () => {
    finishedRef.current = true;
    if (isWarmup) {
      // not logged: it would double the weekly count and stats of the workout it precedes
      setDraft(null);
      if (nextId) router.replace({ pathname: '/workouts/session', params: { workoutId: nextId } });
      else router.back();
      return;
    }
    const done = exercises.filter(ex => doneOf(ex) > 0 || logged[ex.id]);
    const rawOf = (ex: Exercise) => counters[ex.id]?.currentSet ?? 0; // = doneOf except AMRAP rounds past the target
    if (done.length === 0) {
      setDraft(null);
      router.back();
      return;
    }
    // nothing done: nothing is saved, edits included
    const hasWorkout = (p?: (typeof plans)[number]) => p?.days?.some(d => d.workoutId === workout.id);
    // the active plan wins; otherwise any plan that schedules this workout
    const plan = [plans.find(p => p.id === activePlanId), ...plans].find(hasWorkout);
    const log: SessionLog = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      workoutId: workout.id,
      ...(plan ? { planId: plan.id } : {}),
      title: workout.title,
      date: new Date(startedAt).toISOString(),
      ...(note.trim() ? { note: note.trim() } : {}),
      durationSec: Math.round((Date.now() - startedAt) / 1000),
      exercises: done.map(ex => {
        const raw = (setVals[ex.id] ?? []).slice(0, rawOf(ex));
        const bands = (setBands[ex.id] ?? []).filter((_, i) => raw[i] > 0); // filtered with vals so they stay aligned
        const vals = raw.filter(v => v > 0);
        const varied = new Set(vals).size > 1;
        const top = vals.length ? Math.max(...vals) : weights[ex.id]; // top set; no ticked set = the value entered
        return {
          exerciseId: ex.id,
          name: ex.name,
          setsDone: Math.max(rawOf(ex), 1),
          reps: ex.reps,
          ...(top ? { weightKg: top, ...(unitFor(ex.id) !== 'kg' ? { unit: unitFor(ex.id) } : {}) } : {}),
          ...(varied ? { sets: vals } : {}),
          ...(bands.some(b => assistOf(b)) ? { bands } : {}),
        };
      }),
    };
    // a record needs something to beat: the best logged value in the same unit, or the old free-text weight
    const records = log.exercises.filter(e => {
      const prev = bestKg(sessions, e.exerciseId, unitOf(e), entryAssist(e)) ?? (unitOf(e) === 'kg' ? parseKg(exercises.find(x => x.id === e.exerciseId)?.maxWeight) : undefined);
      return e.weightKg && prev !== undefined && e.weightKg > prev;
    });
    addSession(log);
    setDraft(null);
    postSummary(log, Object.fromEntries(done.map(ex => [ex.id, ex.tag])));
    const kg = Math.round(volume(log));
    // exercises keep their ids, so the new workout shares their history
    const saveAsWorkout = () =>
      addWorkout({ title: `Allenamento libero ${fmtDate(log.date)}`, exercises: done.map(ex => ({ ...ex, sets: Math.max(doneOf(ex), 1) })) });
    const saveEdits = () =>
      updateWorkout(workout.id, { title: workout.title, exercises: normalizeBlocks(workout.exercises.map(e => (edits[e.id] ? { ...e, ...edits[e.id] } : e))) });
    Alert.alert(
      records.length ? 'Nuovo record! 🎉' : 'Allenamento salvato 💪',
      [
        `Durata ${clock(log.durationSec)} · ${doneSets}/${totalSets} serie${kg ? ` · ${fmtVolume(kg)} sollevati` : ''}`,
        ...records.map(r => `🏆 ${r.name}: ${fmtVal(r.weightKg!, unitOf(r))}${r.bands ? ' con elastici' : ''}`),
        ...(isFree ? ['', 'Vuoi salvarlo anche tra i tuoi allenamenti per rifarlo?'] : []),
        ...(editedIds.length ? ['', `Hai modificato ${editedIds.length === 1 ? '1 esercizio' : `${editedIds.length} esercizi`}: vuoi salvare le modifiche in "${workout.title}" o tenerlo com'era?`] : []),
      ].join('\n'),
      isFree
        ? [{ text: 'No', style: 'cancel' }, { text: 'Salva allenamento', onPress: saveAsWorkout }]
        : editedIds.length
          ? [{ text: "Tieni com'era", style: 'cancel' }, { text: 'Salva modifiche', onPress: saveEdits }]
          : undefined,
    );
    router.back();
  };

  const saveAndClose = () => {
    if (isWarmup) return finish();
    if (doneSets === 0 && !Object.keys(logged).length) {
      Alert.alert('Niente da salvare', 'Completa almeno una serie o registra un valore.');
      return;
    }
    Alert.alert('Salvare e terminare?', `Hai completato ${doneSets} di ${totalSets} serie. L'allenamento finisce nello storico.`, [
      { text: 'Annulla', style: 'cancel' },
      { text: 'Salva e termina', onPress: finish },
    ]);
  };

  return { finish, saveAndClose };
}
