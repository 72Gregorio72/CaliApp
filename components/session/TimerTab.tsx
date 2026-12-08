import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { UI, themed } from '@/constants/theme';
import { onColor, onInk } from '@/components/ui/kit';
import { BandPicker } from '@/components/BandPicker';
import { BLOCK_ICON, BlockCard } from '@/components/session/BlockCard';
import { TimerCard } from '@/components/session/TimerCard';
import { useCustomTheme } from '@/context/CustomThemeContext';
import { blockLabel } from '@/lib/blocks';
import type { SessionState } from '@/hooks/use-session-state';
import type { SessionTimers } from '@/hooks/use-session-timers';

/** "Timer" tab of the session: weight / Telegram / next buttons, the timer, then the current exercise or block with its set counter. */
export function TimerTab({ s, t, onWeight, onVideo, next }: {
  s: SessionState;
  t: SessionTimers;
  onWeight: () => void;
  onVideo: () => void;
  next: { title: string; label: string; icon: 'arrow-forward' | 'checkmark'; onPress: () => void }; // next exercise, or finish on the last one
}) {
  const { primaryColor } = useCustomTheme();
  const { exercises, currentExercise, setCurrentExerciseId, curGroup, timed, timedMembers, setSet, setsOf, doneOf } = s;
  const { mode, restTimer, stopwatch, blockClock, blockSec, restBase } = t;
  const cardBg = UI.card;
  const onCard = UI.text;
  const onCardMuted = UI.muted;
  const currentIndex = exercises.findIndex(ex => ex.id === currentExercise.id);
  // AMRAP: a round is one set of every exercise of the block, with no upper limit
  const rounds = timed?.type === 'amrap' ? Math.min(...timedMembers.map(ex => setsOf(ex.id))) : 0;
  const changeRound = (by: 1 | -1) => timedMembers.forEach(ex => setSet(ex.id, ex.sets, Math.max(0, rounds + by)));
  const groupMembers = curGroup?.type ? exercises.slice(curGroup.start, curGroup.end) : [];
  // superset/circuit: a round is one set of each exercise, the counter goes by rounds
  const ssMembers = curGroup?.type === 'superset' ? groupMembers : [];
  const ssRounds = ssMembers.length ? Math.max(...ssMembers.map(doneOf)) : 0;
  const ssTotal = ssMembers.length ? Math.max(...ssMembers.map(ex => ex.sets)) : 0;
  const changeSsRound = (by: 1 | -1) => {
    const r = Math.max(0, Math.min(ssRounds + by, ssTotal));
    ssMembers.forEach(ex => setSet(ex.id, ex.sets, Math.min(r, ex.sets)));
    if (by > 0 && r < ssTotal) setCurrentExerciseId(ssMembers[0].id); // next round starts from A
  };
  const groupCaption = !curGroup?.type
    ? undefined
    : curGroup.type === 'emom'
        ? `Minuto ${Math.min(Math.floor(blockSec / 60) + 1, curGroup.minutes)} di ${curGroup.minutes}`
        : undefined; // superset/AMRAP: the rounds counter takes its place

  const countdown = mode === 'countdown'; // timer and stopwatch share the same ink card
  const hold = currentExercise.durationSeconds ?? 0; // target hold of an isometric exercise, seconds
  const running = countdown ? restTimer.running : stopwatch.running;
  const shownSeconds = countdown ? restTimer.seconds : stopwatch.seconds;
  const progress = countdown
    ? Math.min(1, (restTimer.seconds * 1000 + restTimer.millis) / Math.max(1, restBase * 1000))
    : hold
      ? Math.min(1, (stopwatch.seconds * 1000 + stopwatch.millis) / (hold * 1000))
      : ((stopwatch.seconds % 60) * 1000 + stopwatch.millis) / 60000;
  const unit = s.unitFor(currentExercise.id);

  return (
    <View style={styles.timerPage}>
      {currentExercise.id ? (<>
      <View style={styles.actionButtonsRow}>
        <Pressable style={[styles.actionBtn, { backgroundColor: cardBg }]} onPress={onWeight} accessibilityRole="button">
          <Ionicons name="barbell-outline" size={20} color={onCard} />
          <View style={{ flexShrink: 1 }}>
            <Text style={[styles.actionLabel, { color: onCardMuted }]}>{unit === 'kg' ? 'Peso' : unit === 'reps' ? 'Ripetizioni' : 'Tenuta'}</Text>
            <Text style={[styles.actionValue, { color: onCard }]} numberOfLines={1}>{s.valueText(currentExercise.id) ?? '—'}</Text>
          </View>
        </Pressable>
        <Pressable style={[styles.actionBtn, { backgroundColor: cardBg }]} onPress={onVideo} accessibilityRole="button" accessibilityLabel="Registra video su Telegram">
          <Ionicons name="paper-plane-outline" size={20} color={onCard} />
          <Text style={[styles.actionValue, { color: onCard }]}>Telegram</Text>
        </Pressable>
        <Pressable style={[styles.actionBtn, { backgroundColor: UI.ink }]} onPress={next.onPress} accessibilityRole="button" accessibilityLabel={next.label}>
          <Text style={[styles.actionValue, { color: onInk(primaryColor) }]} numberOfLines={1}>{next.title}</Text>
          <Ionicons name={next.icon} size={20} color={onInk(primaryColor)} />
        </Pressable>
      </View>
      {/* band assistance of the next sets: bodyweight exercises only */}
      {unit !== 'kg' || currentExercise.bands ? <BandPicker value={s.bandsFor(currentExercise.id)} onChange={b => s.pickBands(currentExercise.id, b)} /> : null}
      </>) : null}
      {timed ? (
        <TimerCard
          mode="countdown"
          onMode={() => {}}
          header={
            <View style={[styles.blockBadge, { backgroundColor: primaryColor }]}>
              <Ionicons name={BLOCK_ICON[timed.type!]} size={16} color={onColor(primaryColor)} />
              <Text style={[styles.blockBadgeText, { color: onColor(primaryColor) }]}>{blockLabel(timed)}</Text>
            </View>
          }
          // EMOM: time left in this minute; AMRAP: time left in the block
          seconds={timed.type === 'emom' ? (blockSec >= timed.minutes * 60 ? 0 : 60 - (blockSec % 60)) : Math.max(0, timed.minutes * 60 - blockSec)}
          progress={timed.type === 'emom' ? (blockSec >= timed.minutes * 60 ? 1 : (blockSec % 60) / 60) : Math.min(1, blockSec / (timed.minutes * 60))}
          caption={blockSec >= timed.minutes * 60 ? 'Finito! 💪' : timed.type === 'emom' ? `Ora: ${currentExercise.reps > 0 ? `${currentExercise.reps} × ` : ''}${currentExercise.name}` : `${rounds} ${rounds === 1 ? 'giro' : 'giri'}`}
          running={blockClock.running}
          onReset={blockClock.reset}
          onToggle={() => {
            if (blockClock.running) return blockClock.pause();
            if (blockSec >= timed.minutes * 60) return; // finished: reset first
            if (timed.type === 'emom') setCurrentExerciseId(timedMembers[Math.floor(blockSec / 60) % timedMembers.length].id);
            blockClock.start();
          }}
          onPlus15={() => {}}
          onMinus15={() => {}}
        />
      ) : (
      <TimerCard
        mode={mode}
        onMode={t.setMode}
        seconds={shownSeconds}
        progress={progress}
        running={running}
        onReset={() => (countdown ? restTimer.reset(restBase) : stopwatch.reset())}
        onToggle={() => (countdown ? (restTimer.running ? restTimer.pause() : restTimer.start()) : stopwatch.running ? stopwatch.pause() : stopwatch.start())}
        onPlus15={t.plus15}
        onMinus15={t.minus15}
      />
      )}

      {curGroup?.type ? (
        <BlockCard
          type={curGroup.type}
          label={blockLabel(curGroup)}
          caption={groupCaption}
          counter={
            ssMembers.length
              ? { text: `${ssRounds}/${ssTotal} giri`, onMinus: () => changeSsRound(-1), onPlus: () => changeSsRound(1) }
              : timed?.type === 'amrap'
                ? { text: `${rounds} ${rounds === 1 ? 'giro' : 'giri'}`, onMinus: () => changeRound(-1), onPlus: () => changeRound(1) }
                : undefined
          }
          members={groupMembers}
          currentId={currentExercise.id}
          doneOf={doneOf}
          onPick={setCurrentExerciseId}
        />
      ) : currentExercise.id ? (
        <BlockCard
          label={`Esercizio ${currentIndex + 1} di ${exercises.length}`}
          counter={{
            text: `${s.counters[currentExercise.id]?.currentSet ?? 0}/${currentExercise.sets} serie`,
            onMinus: () => s.decSet(currentExercise.id, currentExercise.sets),
            onPlus: s.plusSet,
          }}
          members={[currentExercise]}
          currentId={currentExercise.id}
          doneOf={doneOf}
          onPick={() => {}}
          footer={[
            s.lastText(currentExercise.id),
            hold && !countdown ? (stopwatch.seconds >= hold ? 'tenuta fatta ✓' : `mancano ${hold - stopwatch.seconds} s`) : null,
          ].filter(Boolean).join(' · ') || undefined}
        />
      ) : null}
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  timerPage: { flex: 1, paddingHorizontal: 16, paddingTop: 0, paddingBottom: 8, gap: 10 },
  actionButtonsRow: { flexDirection: 'row', gap: 10 },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 52, paddingHorizontal: 10, backgroundColor: UI.card, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, borderColor: UI.border },
  actionLabel: { fontSize: 11, color: UI.muted },
  actionValue: { fontSize: 15, fontWeight: '700', color: UI.text },
  blockBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  blockBadgeText: { fontSize: 14, fontWeight: '800' },
}));
