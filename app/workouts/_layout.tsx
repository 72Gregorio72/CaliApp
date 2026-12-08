import { UI } from '@/constants/theme';
import { Stack } from 'expo-router';

export default function WorkoutsLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: UI.bg },
        headerTintColor: UI.text,
        headerTitleAlign: 'center',
        headerTitleStyle: { color: UI.text },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: UI.bg },
      }}
    >
      {/* one screen per workout: warm-up -> workout replace must mount a fresh session, not reuse the warm-up's state */}
      <Stack.Screen name="session" options={{ title: 'Allenamento' }} getId={({ params }) => (params as { workoutId?: string } | undefined)?.workoutId} />
    </Stack>
  );
}
