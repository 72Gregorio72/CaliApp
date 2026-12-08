import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { UI, themed } from '@/constants/theme';
import { Button, Field, onColor, onInk } from '@/components/ui/kit';
import { BLOCK_ICON } from '@/components/session/BlockCard';
import { clock } from '@/components/session/TimerCard';
import { useCustomTheme } from '@/context/CustomThemeContext';
import { blockLabel, groupAt } from '@/lib/blocks';
import type { SessionState } from '@/hooks/use-session-state';
import { bandsText } from '@/lib/stats';

// set chips are narrow: number only, unit is shown on the weight button
const shortVal = (v: number) => String(v).replace('.', ',');

/** "Esercizi" tab of the session: progress, every exercise with its sets, note. */
export function ExerciseList({ s, onOpen, onEdit, onSwap, onAdd, onSkip }: {
  s: SessionState;
  onOpen: (id: string) => void;
  onEdit: (id: string) => void;
  onSwap: (workoutExerciseId: string) => void;
  onAdd: () => void;
  onSkip?: () => void; // warm-up with a workout after it: "Salta riscaldamento"
}) {
  const { primaryColor } = useCustomTheme();
  const { workout, exercises, groups, currentExercise, swaps, setVals, doneOf, doneSets, totalSets } = s;
  const doneExercises = exercises.filter(ex => doneOf(ex) >= ex.sets).length;
  const cardBg = UI.card;
  const onCard = UI.text;
  const onCardMuted = UI.muted;
  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      {onSkip ? <Button title="Salta riscaldamento" icon="play-skip-forward" variant="secondary" onPress={onSkip} /> : null}
      <View style={styles.rowBetween}>
        <Text style={styles.progressTitle}>{doneExercises} di {exercises.length} esercizi completati</Text>
        <Text style={styles.small}>{doneSets} / {totalSets} serie</Text>
      </View>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${totalSets ? (doneSets / totalSets) * 100 : 0}%` }]} />
      </View>

      {exercises.map((item, i) => {
        const g = groupAt(groups, i);
        const c = doneOf(item);
        const done = c >= item.sets;
        const active = item.id === currentExercise.id && !done;
        const meta = [
          `${item.sets} × ${item.reps > 0 ? item.reps : 'max'}`,
          s.valueText(item.id),
          swaps[workout.exercises[i].id] ? `al posto di ${workout.exercises[i].name}` : null,
          item.durationSeconds ? `tenuta ${item.durationSeconds}s` : null,
          bandsText(item.bands) ? `elastici ${bandsText(item.bands)}` : null,
          active ? `rec. ${clock(item.restSeconds)}` : null,
        ].filter(Boolean).join(' · ');
        return (
          <React.Fragment key={item.id}>
          {g?.type && g.start === i ? (
            <View style={styles.blockHead}>
              <Ionicons name={BLOCK_ICON[g.type]} size={15} color={UI.text} />
              <Text style={styles.blockHeadText}>{blockLabel(g).toUpperCase()}</Text>
            </View>
          ) : null}
          <Pressable
            onPress={() => onOpen(item.id)}
            style={[styles.exCard, { backgroundColor: cardBg }, active && styles.exCardActive, g?.type && { borderLeftWidth: 4, borderLeftColor: primaryColor }]}
          >
            <View style={styles.exRow}>
              <View
                style={[
                  styles.exCircle,
                  { borderColor: onCardMuted },
                  done ? { backgroundColor: UI.ink, borderColor: UI.ink } : active ? { backgroundColor: primaryColor, borderColor: primaryColor } : null,
                ]}
              >
                {done ? (
                  <Ionicons name="checkmark" size={18} color={onInk(primaryColor)} />
                ) : (
                  <Text style={[styles.exCircleText, { color: active ? onColor(primaryColor) : onCard }]}>{i + 1}</Text>
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.exName, { color: done ? onCardMuted : onCard }]} numberOfLines={1}>{item.name}</Text>
                <Text style={[styles.small, { color: onCardMuted }]} numberOfLines={1}>{meta}</Text>
              </View>
              <Pressable onPress={() => onEdit(item.id)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Modifica ${item.name}`}>
                <Ionicons name="create-outline" size={20} color={onCardMuted} />
              </Pressable>
              <Pressable onPress={() => onSwap(workout.exercises[i].id)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Sostituisci ${item.name}`}>
                <Ionicons name="swap-horizontal" size={20} color={onCardMuted} />
              </Pressable>
              {done ? <Text style={[styles.doneText, { color: onCardMuted }]}>Fatto</Text> : null}
              {active ? (
                <View style={styles.liveBadge}>
                  <Text style={[styles.liveBadgeText, { color: onInk(primaryColor) }]}>IN CORSO</Text>
                </View>
              ) : null}
            </View>
            {active && s.lastText(item.id) ? <Text style={[styles.small, { color: onCardMuted }]}>{s.lastText(item.id)}</Text> : null}
            {active && item.description ? <Text style={[styles.small, { color: onCardMuted }]}>{item.description}</Text> : null}
            {active ? (
              <View style={styles.setChips}>
                {Array.from({ length: item.sets }, (_, k) => (
                  <Pressable
                    key={k}
                    // tap a done set to undo it, any other set to complete up to it
                    onPress={() => s.setSet(item.id, item.sets, k < c ? k : k + 1)}
                    style={[styles.setChip, k < c ? styles.setChipDone : k === c ? styles.setChipNow : null]}
                    accessibilityLabel={`Serie ${k + 1}`}
                  >
                    <Text style={[styles.setChipText, k < c ? { color: '#fff' } : k === c ? { color: onCard } : null]} numberOfLines={1}>
                      {k < c ? `${k + 1} · ${setVals[item.id]?.[k] ? shortVal(setVals[item.id][k]) : `${item.reps} rip`}${bandsText(s.setBands[item.id]?.[k]) ? ` · ${bandsText(s.setBands[item.id][k])}` : ''}` : k === c ? `${k + 1} · in corso` : k + 1}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </Pressable>
          </React.Fragment>
        );
      })}
      {s.isFree ? (
        <Button title="Aggiungi esercizio" icon="add" variant="secondary" onPress={onAdd} />
      ) : null}
      <Field label="Note sull'allenamento" placeholder="Come è andata? Dolori, sensazioni…" value={s.note} onChangeText={s.setNote} multiline />
    </ScrollView>
  );
}

const styles = themed(() => StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  progressTitle: { fontSize: 15, fontWeight: '700', color: UI.text },
  small: { fontSize: 13, color: UI.muted },
  progressTrack: { height: 4, borderRadius: 2, backgroundColor: UI.border, overflow: 'hidden', marginBottom: 4 },
  progressFill: { height: 4, borderRadius: 2, backgroundColor: UI.text },
  exCard: { backgroundColor: UI.card, borderRadius: 16, padding: 14, gap: 12, borderWidth: StyleSheet.hairlineWidth, borderColor: UI.border },
  exCardActive: { borderWidth: 2, borderColor: UI.text },
  exRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  exCircle: { width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, borderColor: UI.borderStrong, alignItems: 'center', justifyContent: 'center' },
  exCircleText: { fontSize: 15, fontWeight: '700', color: UI.text },
  exName: { fontSize: 16, fontWeight: '700', color: UI.text },
  doneText: { fontSize: 13, fontWeight: '600', color: UI.muted },
  liveBadge: { backgroundColor: UI.ink, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  liveBadgeText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  setChips: { flexDirection: 'row', gap: 8 },
  setChip: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 9, borderRadius: 10, backgroundColor: UI.surface, borderWidth: 1.5, borderColor: UI.surface },
  setChipDone: { backgroundColor: UI.ink, borderColor: UI.ink },
  setChipNow: { backgroundColor: 'transparent', borderColor: UI.text },
  setChipText: { fontSize: 13, fontWeight: '600', color: UI.text },
  blockHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6, marginBottom: -4, paddingHorizontal: 4 },
  blockHeadText: { fontSize: 12, fontWeight: '800', letterSpacing: 0.8, color: UI.text },
}));
