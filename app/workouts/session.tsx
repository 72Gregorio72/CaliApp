import { UI, themed } from '@/constants/theme';
import { useWorkouts, type Exercise, type Workout } from '@/context/WorkoutContext';
import { ExercisePicker } from '@/components/ExercisePicker';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import React from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Button, onInk } from '@/components/ui/kit';
import { recordOnTelegram } from '@/lib/telegram';
import { hashtag } from '@/lib/telegramText';
import { WeightModal } from '@/components/session/WeightModal';
import { RestAlarm, clock } from '@/components/session/TimerCard';
import { ExerciseEditSheet } from '@/components/session/ExerciseEditSheet';
import { ExerciseList } from '@/components/session/ExerciseList';
import { TimerTab } from '@/components/session/TimerTab';
import { groupAt, type Block } from '@/lib/blocks';
import { useCustomTheme } from '@/context/CustomThemeContext';
import { FREE_WORKOUT_ID, useHistory } from '@/context/HistoryContext';
import { useSessionState } from '@/hooks/use-session-state';
import { useSessionTimers } from '@/hooks/use-session-timers';
import { useFinishSession } from '@/hooks/use-finish-session';
import { assistOf, bestKg, fmtVal } from '@/lib/stats';

export default function SessionScreen() {
  const params = useLocalSearchParams<{ workoutId: string; next?: string }>();
  const { workouts } = useWorkouts();
  const { isLoading: historyLoading } = useHistory();
  // undefined for the free workout: it starts empty, exercises are added during the session
  const base = workouts.find(w => w.id === params.workoutId);

  if (params.workoutId !== FREE_WORKOUT_ID && !base) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="default">Allenamento non trovato.</ThemedText>
      </ThemedView>
    );
  }

  if (base?.exercises.some(ex => !ex.id)) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="title">Errore</ThemedText>
        <ThemedText type="default" style={{ marginTop: 16 }}>
          Questo allenamento contiene dati non validi. Riavvia l&apos;app per migrare i dati.
        </ThemedText>
      </ThemedView>
    );
  }

  // the session reads its draft once on mount: wait for history, and start over for another workout
  if (historyLoading) return <View style={styles.container} />;
  return <Session key={params.workoutId} workoutId={params.workoutId} base={base} next={params.next} />;
}

const formatTime = (total: number) => {
  const m = Math.floor(total / 60)
    .toString()
    .padStart(2, '0');
  const s = Math.floor(total % 60)
    .toString()
    .padStart(2, '0');
  return `${m}:${s}`;
};

function Session({ workoutId, base, next }: { workoutId: string; base: Workout | undefined; next: string | undefined }) {
  const { sessions } = useHistory();
  const { primaryColor } = useCustomTheme();
  const cardBg = UI.card;
  const onCard = UI.text;
  const insets = useSafeAreaInsets();
  const s = useSessionState(workoutId, base, next);
  const t = useSessionTimers(s);
  // warm-up: never saved to history, it moves on to the workout that follows it
  const isWarmup = base?.kind === 'warmup';
  const { finish, saveAndClose } = useFinishSession(s, isWarmup);
  const { workout, exercises, currentExercise, setCurrentExerciseId, groups, timed } = s;
  const { height } = useWindowDimensions();
  // shortcut: PiP detected by window size (a portrait phone is never < 300dp tall); upgrade to a native PiP event if it misfires
  const isPip = height < 300;
  const [tab, setTab] = React.useState<'list' | 'timer'>('list');
  const [now, setNow] = React.useState(Date.now);
  React.useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const [isWeightModalVisible, setIsWeightModalVisible] = React.useState(false);
  const [swapping, setSwapping] = React.useState<string | null>(null); // workout exercise id being replaced
  const [adding, setAdding] = React.useState(false); // free workout: picker open to add an exercise
  const [editing, setEditing] = React.useState<string | null>(null); // id of the exercise in the edit sheet

  if (isPip) {
    return (
      <ThemedView style={styles.pip}>
        <Stack.Screen options={{ headerShown: false }} />
        <ThemedText type="defaultSemiBold" numberOfLines={1}>{currentExercise.name}</ThemedText>
        <ThemedText style={[styles.pipDigits, { color: t.isAlarmActive ? UI.danger : UI.text }]} type="defaultSemiBold">
          {t.mode === 'countdown' ? formatTime(t.restTimer.seconds) : formatTime(t.stopwatch.seconds)}
        </ThemedText>
        <ThemedText type="default">
          {(s.counters[currentExercise.id]?.currentSet ?? 0)}/{currentExercise.sets} serie
        </ThemedText>
      </ThemedView>
    );
  }

  const currentIndex = exercises.findIndex(ex => ex.id === currentExercise.id);
  // an EMOM/AMRAP is done as a whole: "next" is the first exercise after it
  const nextExercise = exercises[timed ? timed.end : currentIndex + 1];

  const editIndex = editing ? exercises.findIndex(e => e.id === editing) : -1;
  const editGroup = editIndex >= 0 ? groupAt(groups, editIndex) : undefined;
  const saveEdit = (patch: Partial<Exercise>, block: Block | undefined) => {
    if (!editing || !editGroup) return;
    s.changeExercise(editing, patch);
    s.changeExercise(exercises[editGroup.start].id, { block }); // the mode belongs to the block's first exercise
  };

  // back to Home; progress stays in the draft and Home offers "Riprendi" (or discard)
  const exit = () => router.dismissTo('/');

  const open = (id: string) => {
    setCurrentExerciseId(id);
    setTab('timer');
  };

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: workout.title,
          headerBackVisible: false,
          headerLeft: () => (
            <Pressable onPress={exit} hitSlop={10} accessibilityLabel="Torna alla home, l'allenamento resta in sospeso">
              <Ionicons name="close" size={24} color={UI.text} />
            </Pressable>
          ),
          headerRight: () => (
            <View style={styles.headerRight}>
              <View style={[styles.elapsedPill, { backgroundColor: cardBg }]} accessibilityLabel="Durata allenamento">
                <View style={styles.elapsedDot} />
                <Text style={[styles.elapsedText, { color: onCard }]}>{clock(Math.floor((now - s.startedAt) / 1000))}</Text>
              </View>
              <Pressable onPress={saveAndClose} hitSlop={10} style={[styles.saveBtn, { backgroundColor: UI.ink }]} accessibilityRole="button" accessibilityLabel="Salva e termina allenamento">
                <Ionicons name="checkmark" size={18} color={onInk(primaryColor)} />
              </Pressable>
            </View>
          ),
        }}
      />

      <View style={styles.tabs}>
        {([['list', 'Esercizi', 'list'], ['timer', 'Timer', 'timer-outline']] as const).map(([key, label, icon]) => (
          <Pressable
            key={key}
            onPress={() => setTab(key)}
            style={[styles.tab, tab === key && { backgroundColor: cardBg }]}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === key }}
          >
            <Ionicons name={icon} size={16} color={tab === key ? onCard : UI.muted} />
            <Text style={[styles.tabText, tab === key && { color: onCard }]}>{label}</Text>
          </Pressable>
        ))}
      </View>

      {tab === 'list' ? (
        <ExerciseList
          s={s}
          onOpen={open}
          onEdit={setEditing}
          onSwap={setSwapping}
          onAdd={() => setAdding(true)}
          onSkip={isWarmup && s.nextId ? finish : undefined}
        />
      ) : (
        <TimerTab s={s} t={t} onWeight={() => setIsWeightModalVisible(true)}
          next={nextExercise
            ? { title: 'Successivo', label: 'Esercizio successivo', icon: 'arrow-forward', onPress: () => setCurrentExerciseId(nextExercise.id) }
            : { title: 'Termina', label: 'Termina allenamento', icon: 'checkmark', onPress: finish }}
          onVideo={() => {
          const ex = currentExercise, w = s.weights[ex.id];
          recordOnTelegram([
            `🎥 ${ex.name}`,
            `Serie ${Math.min((s.counters[ex.id]?.currentSet ?? 0) + 1, ex.sets)}/${ex.sets}`,
            ex.durationSeconds ? `${ex.durationSeconds}s` : ex.reps > 0 ? `${ex.reps} rip` : null,
            w ? fmtVal(w, s.unitFor(ex.id)) : null,
          ].filter(Boolean).join(' · ') + ` ${hashtag(ex.tag || ex.name)}`, workout);
        }} />
      )}

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }, tab === 'timer' && exercises.length > 0 && { paddingTop: 0 }]}>
        {!exercises.length ? (
          <Button title="Aggiungi esercizio" icon="add" iconRight onPress={() => setAdding(true)} />
        ) : tab === 'list' ? (
          <Button title={`Continua · ${currentExercise.name}`} icon="arrow-forward" iconRight onPress={() => setTab('timer')} />
        ) : null /* timer tab: next / finish sit in its top row */}
      </View>

      <ExercisePicker
        visible={swapping !== null}
        title="Sostituisci esercizio"
        inUse={exercises.map(e => e.id)}
        onPick={ex => swapping && s.swapExercise(swapping, ex)}
        onClose={() => setSwapping(null)}
      />
      <ExercisePicker
        visible={adding}
        title="Aggiungi esercizio"
        inUse={exercises.map(e => e.id)}
        onPick={ex => {
          s.addFreeExercise(ex);
          setTab('timer');
        }}
        canCreate
        onClose={() => setAdding(false)}
      />

      <ExerciseEditSheet
        exercise={editIndex >= 0 ? exercises[editIndex] : null}
        canLink={editIndex >= 0 && editIndex < exercises.length - 1}
        block={editGroup ? exercises[editGroup.start].block : undefined}
        blockSize={editGroup ? editGroup.end - editGroup.start : 1}
        onSave={saveEdit}
        onClose={() => setEditing(null)}
      />

      <WeightModal
        visible={isWeightModalVisible}
        title={currentExercise.name}
        value={s.weights[currentExercise.id]}
        unit={s.unitFor(currentExercise.id)}
        info={u => {
          const best = bestKg(sessions, currentExercise.id, u, assistOf(s.bandsFor(currentExercise.id))); // with the bands picked now or fewer
          return [
            s.lastText(currentExercise.id) ?? 'Nessuna sessione registrata',
            best ? `Record: ${fmtVal(best, u)}` : u === 'kg' && currentExercise.maxWeight ? `Nota precedente: ${currentExercise.maxWeight}` : null,
          ].filter(Boolean).join('\n');
        }}
        onSave={(v, u) => s.saveExerciseWeight(currentExercise.id, v, u)}
        onClose={() => setIsWeightModalVisible(false)}
      />


      {t.isAlarmActive ? <RestAlarm onStop={t.stopAlarm} /> : null}
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  pip: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 8 },
  pipDigits: { fontSize: 40, lineHeight: 46, fontVariant: ['tabular-nums'] },
  container: { flex: 1, backgroundColor: UI.bg },
  footer: { paddingHorizontal: 16, paddingTop: 12, backgroundColor: UI.bg },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  saveBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  elapsedPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: UI.card, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, borderWidth: StyleSheet.hairlineWidth, borderColor: UI.border },
  elapsedDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: UI.success },
  elapsedText: { fontSize: 14, fontWeight: '700', color: UI.text, fontVariant: ['tabular-nums'] },
  tabs: { flexDirection: 'row', backgroundColor: UI.border, borderRadius: 999, padding: 4, marginHorizontal: 16, marginTop: 4, marginBottom: 10 },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 999 },
  tabText: { fontSize: 15, fontWeight: '600', color: UI.muted },
}));
