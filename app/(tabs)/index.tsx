import { Button, Card, Empty, HeroCard, IconButton, Pill, Screen, Section, Stat, Txt, WeekStrip, MonthGrid, onColor, todayIndex } from '@/components/ui/kit';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useCustomTheme } from '@/context/CustomThemeContext';
import { WEEK_DAYS, useWeeklyPlans } from '@/context/WeeklyPlanContext';
import { useWorkouts } from '@/context/WorkoutContext';
import { FREE_WORKOUT_ID, useHistory } from '@/context/HistoryContext';
import { startWorkout } from '@/lib/startWorkout';
import { dayKey, fmtVolume, isLbs, thisWeek, volume, weekStreak } from '@/lib/stats';
import { router } from 'expo-router';
import { View } from 'react-native';

const MONTHS = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

export default function HomeScreen() {
  const { plans, activePlanId } = useWeeklyPlans();
  const { workouts } = useWorkouts();
  const { sessions, draft, setDraft } = useHistory();
  const { primaryColor } = useCustomTheme();

  const now = new Date();
  const today = todayIndex();
  // the active plan wins; without one, the first plan with something today
  const plan = plans.find(p => p?.id === activePlanId) ?? plans.find(p => p?.days?.[today]?.workoutId) ?? plans[0];
  const draftWorkout = !draft ? undefined : draft.workoutId === FREE_WORKOUT_ID ? { id: FREE_WORKOUT_ID, title: 'Allenamento libero' } : workouts.find(w => w?.id === draft.workoutId);
  const week = thisWeek(sessions, now);
  const weekKg = Math.round(week.reduce((n, l) => n + volume(l), 0));
  const monthCount = sessions.filter(l => new Date(l.date).getMonth() === now.getMonth() && new Date(l.date).getFullYear() === now.getFullYear()).length;
  const monthName = MONTHS[now.getMonth()];
  const todayWorkout = workouts.find(w => w?.id === plan?.days?.[today]?.workoutId);
  const totalSets = todayWorkout?.exercises.reduce((n, e) => n + (e.sets || 0), 0) ?? 0;
  const fg = onColor(primaryColor);

  const openWorkout = (workoutId: string) => router.push({ pathname: '/weekly-plans/workout-details', params: { workoutId } });

  // no `draftWorkout!.id` here: React Compiler trusts `!` and reads .id during render to memoize, crashing when there's no draft
  const resume = () => draftWorkout && router.push({ pathname: '/workouts/session', params: { workoutId: draftWorkout.id } });

  return (
    <Screen
      tab
      subtitle={`${WEEK_DAYS[today]} ${now.getDate()} ${MONTHS[now.getMonth()]}`}
      title="Pronto ad allenarti?"
      right={<IconButton icon="settings-outline" label="Impostazioni" onPress={() => router.push('/settings')} />}
    >
      {draft && draftWorkout ? (
        <Card onPress={resume}>
          <Txt v="label">Allenamento in sospeso</Txt>
          <Txt v="h2">{draftWorkout.title}</Txt>
          <Txt v="muted">{`${Object.values(draft.counters).reduce((n, c) => n + c.currentSet, 0)} serie fatte · iniziato ${new Date(draft.startedAt).toLocaleString('it-IT', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}`}</Txt>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button title="Riprendi" icon="play" small style={{ flex: 1 }} onPress={resume} />
            <IconButton icon="trash-outline" tone="danger" label="Scarta allenamento in sospeso" onPress={() => setDraft(null)} />
          </View>
        </Card>
      ) : null}

      {todayWorkout ? (
        <HeroCard>
          <Txt v="label" color={fg} style={{ opacity: 0.8 }}>Allenamento di oggi</Txt>
          <Txt v="h1" color={fg}>{todayWorkout.title}</Txt>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pill tone="onAccent" icon="barbell-outline" text={`${todayWorkout.exercises.length} esercizi`} />
            <Pill tone="onAccent" icon="layers-outline" text={`${totalSets} serie`} />
          </View>
          <Button
            variant="onAccent"
            icon="play"
            title="Inizia allenamento"
            onPress={() => startWorkout(todayWorkout, workouts)}
          />
        </HeroCard>
      ) : plans.length > 0 ? (
        <Card>
          <Txt v="label">Oggi</Txt>
          <Txt v="h2">Giorno di riposo 😌</Txt>
          <Txt v="muted">{`Recupera bene: nella scheda "${plan?.name}" oggi non è previsto nessun allenamento.`}</Txt>
        </Card>
      ) : (
        <Empty
          icon="calendar-outline"
          title="Organizza la tua settimana"
          text="Crea una scheda settimanale e qui vedrai ogni giorno l'allenamento da fare."
          action="Crea scheda"
          onAction={() => router.push('/weekly-plans/add')}
        />
      )}

      {plan ? (
        <Section title={`Settimana · ${plan.name}`} action="Schede" onAction={() => router.push('/plans')}>
          <Card>
            <WeekStrip days={plan.days} onPressDay={i => openWorkout(plan.days[i].workoutId!)} />
          </Card>
        </Section>
      ) : null}

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Stat value={week.length} label="Questa settimana" />
        <Stat value={weekStreak(sessions, now)} label="Settimane di fila" />
        <Stat value={weekKg >= 1000 && !isLbs() ? `${(weekKg / 1000).toFixed(1).replace('.', ',')} t` : fmtVolume(weekKg)} label="Volume settimana" />
      </View>

      <Section title={`${monthName[0].toUpperCase()}${monthName.slice(1)} · ${monthCount} allenamenti`}>
        <Card>
          <MonthGrid now={now} trained={new Set(sessions.map(l => dayKey(new Date(l.date))))} color={primaryColor} />
        </Card>
      </Section>

      <View style={{ flexDirection: 'row', gap: 12 }}>
        {([
          ['add-circle-outline', 'Nuovo allenamento', 'A mano o con l\'AI', '/workouts/add'],
          ['calendar-outline', 'Nuova scheda', 'Pianifica la settimana', '/weekly-plans/add'],
        ] as const).map(([icon, title, sub, href]) => (
          <Card key={href} onPress={() => router.push(href)} style={{ flex: 1, gap: 8 }}>
            <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: primaryColor, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={icon} size={22} color={fg} />
            </View>
            <View>
              <Txt v="h3" numberOfLines={1} adjustsFontSizeToFit>{title}</Txt>
              <Txt v="muted" numberOfLines={1}>{sub}</Txt>
            </View>
          </Card>
        ))}
      </View>

    </Screen>
  );
}
