import { WorkoutForm } from '@/components/WorkoutForm';
import { useWorkouts } from '@/context/WorkoutContext';
import { router, useLocalSearchParams } from 'expo-router';

export default function AddWorkoutScreen() {
  const { addWorkout } = useWorkouts();
  const { kind } = useLocalSearchParams<{ kind?: 'warmup' }>();
  return (
    <WorkoutForm
      screenTitle={kind === 'warmup' ? 'Nuovo riscaldamento' : 'Nuovo allenamento'}
      kind={kind === 'warmup' ? 'warmup' : undefined}
      allowImport
      onSubmit={w => {
        addWorkout(w);
        router.back();
      }}
    />
  );
}
