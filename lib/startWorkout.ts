import type { Workout } from '@/context/WorkoutContext';
import { router } from 'expo-router';

/** Opens the session; a workout with a warm-up runs the warm-up first, the session then moves on to `next`. */
export const startWorkout = (w: Workout, workouts: Workout[]) => {
  const warmup = w.warmupId ? workouts.find(x => x.id === w.warmupId) : undefined;
  router.push({ pathname: '/workouts/session', params: warmup ? { workoutId: warmup.id, next: w.id } : { workoutId: w.id } });
};
