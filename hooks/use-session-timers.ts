import React from 'react';
import { Vibration } from 'react-native';
import WorkoutPip from '@/modules/workout-pip';
import type { TimerMode } from '@/components/session/TimerCard';
import { useCustomTheme } from '@/context/CustomThemeContext';
import { useHistory, type SessionDraft } from '@/context/HistoryContext';
import { useCountdown, useStopwatch } from '@/hooks/use-timers';
import { cancelRestEnd, scheduleRestEnd, setupRestNotifications } from '@/lib/notifications';
import type { SessionState } from '@/hooks/use-session-state';

export type SessionTimers = ReturnType<typeof useSessionTimers>;

/** Rest timer with its alarm, stopwatch, EMOM/AMRAP clock, their resume from the draft, PiP widget and rest notification. */
export function useSessionTimers(s: SessionState) {
  const { setDraft } = useHistory();
  const { pip } = useCustomTheme();
  const { workout, currentExercise, timed, timedMembers, setSet, setsOf, setCurrentExerciseId, initialTimers, draftRef, finishedRef } = s;
  const [mode, setMode] = React.useState<TimerMode>(initialTimers?.mode ?? 'countdown');
  const [isAlarmActive, setIsAlarmActive] = React.useState(false);
  // rest of the current exercise (60 s while a free workout is still empty)
  const restBase = currentExercise.id ? currentExercise.restSeconds : 60;

  // Ref per il callback dell'allarme — evita stale closures
  const isAlarmActiveRef = React.useRef(false);

  const triggerAlarm = React.useCallback(() => {
    if (isAlarmActiveRef.current) return; // evita doppio trigger
    isAlarmActiveRef.current = true;
    setIsAlarmActive(true);
    Vibration.vibrate([0, 600, 400, 600, 400, 600, 400, 600, 400, 600], true);
  }, []);

  const restTimer = useCountdown(restBase, triggerAlarm);
  const stopwatch = useStopwatch();
  const { reset: resetRest, restore: restoreRest } = restTimer;
  const { restore: restoreStopwatch } = stopwatch;

  const stopAlarm = React.useCallback(() => {
    isAlarmActiveRef.current = false;
    Vibration.cancel();
    setIsAlarmActive(false);
    resetRest(restBase);
  }, [resetRest, restBase]);

  // Aggiorna automaticamente il timer base quando cambia esercizio corrente
  const curId = currentExercise.id;
  const curRest = currentExercise.restSeconds;
  React.useEffect(() => {
    if (!curId) return;
    resetRest(curRest);
  }, [curId, curRest, resetRest]);

  const blockClock = useStopwatch(); // elapsed time of the running EMOM/AMRAP
  const { reset: resetBlock, restore: restoreBlock } = blockClock;
  const blockSec = blockClock.seconds;
  const minuteRef = React.useRef(0); // EMOM minutes already handled
  const timedKey = timed ? s.exercises[timed.start].id : '';
  // another block: start its clock from zero
  React.useEffect(() => {
    resetBlock();
    minuteRef.current = 0;
  }, [timedKey, resetBlock]);
  // runs on each clock second, with the latest block and counters
  const onBlockSecond = React.useEffectEvent((blockSec: number) => {
    if (!timed || !timedMembers.length) return;
    const total = timed.minutes * 60;
    if (timed.type === 'amrap') {
      if (blockSec >= total && blockClock.running) {
        blockClock.pause();
        Vibration.vibrate([0, 600, 300, 600, 300, 600]);
      }
      return;
    }
    // EMOM: every finished minute ticks a set of the exercise it belonged to, then the next one is up.
    // a loop, not +1: with the screen locked the clock catches up several minutes at once
    const minute = Math.min(Math.floor(blockSec / 60), timed.minutes);
    if (minute < minuteRef.current) minuteRef.current = minute; // reset
    if (minute === minuteRef.current) return;
    const ticks: Record<string, number> = {};
    for (let k = minuteRef.current; k < minute; k++) {
      const ex = timedMembers[k % timedMembers.length];
      ticks[ex.id] = (ticks[ex.id] ?? 0) + 1;
    }
    minuteRef.current = minute;
    timedMembers.forEach(ex => ticks[ex.id] && setSet(ex.id, ex.sets, Math.min(setsOf(ex.id) + ticks[ex.id], ex.sets)));
    if (minute >= timed.minutes) {
      blockClock.pause();
      Vibration.vibrate([0, 600, 300, 600, 300, 600]);
    } else {
      Vibration.vibrate(400);
      setCurrentExerciseId(timedMembers[minute % timedMembers.length].id);
    }
  });
  React.useEffect(() => onBlockSecond(blockSec), [blockSec]);

  // resumed session: timers continue from where they were, running ones caught up with the time away.
  // declared after the effects that reset timers on exercise/block change, so on mount this one wins
  React.useEffect(() => {
    if (!initialTimers) return;
    const t = initialTimers;
    const away = Date.now() - t.at;
    restoreRest(t.rest[0] - (t.rest[1] ? away : 0), t.rest[1]);
    restoreStopwatch(t.sw[0] + (t.sw[1] ? away : 0), t.sw[1]);
    minuteRef.current = Math.floor(t.block[0] / 60000); // EMOM minutes before leaving were already ticked
    restoreBlock(t.block[0] + (t.block[1] ? away : 0), t.block[1]);
  }, [initialTimers, restoreRest, restoreStopwatch, restoreBlock]);

  // leaving the screen (back to Home): latest timers and exercise go into the draft, the workout stays resumable
  const onLeave = React.useEffectEvent(() => {
    if (!finishedRef.current && draftRef.current) {
      const timers: SessionDraft['timers'] = { at: Date.now(), mode, rest: [restTimer.remainingMs, restTimer.running], sw: [stopwatch.elapsedMs, stopwatch.running], block: [blockClock.elapsedMs, blockClock.running] };
      setDraft({ ...draftRef.current, currentId: currentExercise.id, timers });
    }
    WorkoutPip?.setPipEnabled(false);
    WorkoutPip?.hideTimer();
    // leaving mid-rest with the workout resumable: the alarm must still ring on Home
    if (finishedRef.current || !draftRef.current || !restTimer.running) cancelRestEnd();
  });
  // Android: home durante l'allenamento -> widget PiP; notifica fissa col timer che sopravvive alla chiusura dell'app
  React.useEffect(() => {
    setupRestNotifications(); // also asks the notification permission the PiP timer needs
    return () => onLeave();
  }, []);
  // PiP window only if enabled in Settings; the ongoing timer notification stays either way
  React.useEffect(() => {
    WorkoutPip?.setPipEnabled(pip);
  }, [pip]);

  // rest alarm as a scheduled notification, so it rings with the screen locked too
  const restLeft = () => restTimer.seconds + restTimer.millis / 1000;
  const scheduleRest = React.useEffectEvent(() => scheduleRestEnd(restLeft(), currentExercise.name));
  // only on start/stop; +15 s reschedules by hand.
  // ran out (not paused): keep it. In background JS may still tick (PiP closed) but its vibration is blocked,
  // so the notification is the alarm; in foreground the handler hides it and the screen rings instead
  React.useEffect(() => {
    if (restTimer.running) scheduleRest();
    else if (restTimer.remainingMs > 0) cancelRestEnd();
  }, [restTimer.running]);

  const activeRunning = mode === 'countdown' ? restTimer.running : stopwatch.running;
  const activeMs = React.useEffectEvent(() =>
    mode === 'countdown' ? restTimer.seconds * 1000 + restTimer.millis : stopwatch.seconds * 1000 + stopwatch.millis,
  );
  React.useEffect(() => {
    const countdown = mode === 'countdown';
    const now = Date.now();
    WorkoutPip?.showTimer(
      workout.title,
      `${countdown ? 'Recupero' : 'Cronometro'}${activeRunning ? '' : ' in pausa'} · ${currentExercise.name}`,
      countdown ? now + activeMs() : now - activeMs(),
      activeRunning,
      countdown,
    );
  }, [mode, activeRunning, currentExercise.name, workout.title]);

  const plus15 = () => {
    restTimer.setSeconds(restTimer.seconds + 15);
    if (restTimer.running) scheduleRestEnd(restLeft() + 15, currentExercise.name);
  };
  // never below 1 s: at 0 a running timer would ring right away
  const minus15 = () => {
    const left = Math.max(1, restTimer.seconds - 15);
    restTimer.setSeconds(left);
    if (restTimer.running) scheduleRestEnd(left, currentExercise.name);
  };

  return { mode, setMode, restTimer, stopwatch, blockClock, blockSec, restBase, isAlarmActive, stopAlarm, plus15, minus15 };
}
