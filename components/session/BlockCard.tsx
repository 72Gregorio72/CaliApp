import { onColor, onInk } from '@/components/ui/kit';
import { UI, themed } from '@/constants/theme';
import { useCustomTheme } from '@/context/CustomThemeContext';
import type { Exercise } from '@/context/WorkoutContext';
import type { BlockType } from '@/lib/blocks';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';

export const BLOCK_ICON = { superset: 'git-merge-outline', emom: 'alarm-outline', amrap: 'flame-outline' } as const;

/** Target of one exercise: "8 rip · 30 s", "30 s", "max". */
const targetText = (ex: Exercise) =>
  [ex.reps > 0 ? `${ex.reps} rip` : ex.durationSeconds ? null : 'max', ex.durationSeconds ? `${ex.durationSeconds} s` : null].filter(Boolean).join(' · ');

/** Exercises of a superset / EMOM / AMRAP as a compact stack of chips: the one to do now is highlighted, tap another to switch.
 *  Without `type` it shows a single plain exercise the same way. */
export function BlockCard({ type, label, caption, counter, members, currentId, doneOf, onPick, footer }: {
  type?: BlockType;
  label: string;
  caption?: string; // e.g. "Minuto 3 di 10"
  counter?: { text: string; onMinus: () => void; onPlus: () => void }; // rounds (superset/AMRAP), in the header so the timer keeps its height
  members: Exercise[];
  currentId: string;
  doneOf: (ex: Exercise) => number;
  onPick: (id: string) => void;
  footer?: string; // small muted line under the chips, e.g. last session
}) {
  const { primaryColor } = useCustomTheme();
  const fg = onColor(primaryColor);
  // an AMRAP has no planned set count worth showing: the rounds count is in the caption
  // single exercise: its sets are already in the header counter
  const showSets = type !== 'amrap' && !!type;
  // more than 2 exercises: show 2, scroll down for the rest, an arrow hints there are more
  const many = members.length > 2;
  const scroll = useRef<ScrollViewInstance>(null);
  const rowY = useRef<Record<string, number>>({});
  const [maxH, setMaxH] = useState<number>();
  const [atEnd, setAtEnd] = useState(false);
  // keep the exercise to do now in view
  useEffect(() => {
    if (many && rowY.current[currentId] !== undefined) scroll.current?.scrollTo({ y: rowY.current[currentId] });
  }, [many, currentId]);

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Ionicons name={type ? BLOCK_ICON[type] : 'barbell-outline'} size={16} color={UI.text} />
        <Text style={styles.label} numberOfLines={1}>{label.toUpperCase()}</Text>
        {caption ? <Text style={styles.caption}>{caption}</Text> : null}
        {counter ? <Text style={styles.counterText}>{counter.text}</Text> : null}
      </View>
      <View style={styles.body}>
      {counter ? (
        <Pressable onPress={counter.onMinus} style={styles.counterBtn} accessibilityRole="button" accessibilityLabel={type ? 'Togli un giro' : 'Serie precedente'}>
          <Ionicons name="remove" size={28} color={UI.text} />
        </Pressable>
      ) : null}
      <View style={styles.chipsWrap}>
      <ScrollView
        ref={scroll}
        style={many && maxH ? { maxHeight: maxH } : undefined}
        contentContainerStyle={styles.chips}
        scrollEnabled={many}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={32}
        onScroll={e => {
          const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
          setAtEnd(contentOffset.y + layoutMeasurement.height >= contentSize.height - 4);
        }}
      >
      {members.map((ex, i) => {
        const now = ex.id === currentId;
        const done = doneOf(ex);
        const c = now ? fg : UI.text;
        return (
          <Pressable
            key={ex.id}
            onPress={() => onPick(ex.id)}
            style={[styles.row, now && { backgroundColor: primaryColor }]}
            accessibilityRole="button"
            accessibilityState={{ selected: now }}
            accessibilityLabel={`${ex.name}${now ? ', adesso' : ''}`}
            onLayout={e => {
              const { y, height } = e.nativeEvent.layout;
              rowY.current[ex.id] = y;
              if (i === 1) setMaxH(y + height); // bottom of the 2nd row
            }}
          >
            <View style={styles.chipTop}>
              {type ? (
                <View style={[styles.letter, { borderColor: c }]}>
                  <Text style={[styles.letterText, { color: c }]}>{String.fromCharCode(65 + i)}</Text>
                </View>
              ) : null}
              {!type && ex.durationSeconds ? <Ionicons name="stopwatch-outline" size={14} color={c} /> : null}
              <Text style={[styles.target, { color: c }]}>{targetText(ex)}</Text>
              {showSets ? <Text style={[styles.sets, { color: now ? fg : UI.muted }]}>{`${Math.min(done, ex.sets)}/${ex.sets}`}</Text> : null}
            </View>
            <Text style={[styles.name, { color: c }]} numberOfLines={2}>{ex.name}</Text>
          </Pressable>
        );
      })}
      </ScrollView>
      {many && !atEnd ? (
        <View pointerEvents="none" style={styles.more}>
          <Ionicons name="chevron-down" size={16} color={UI.text} />
        </View>
      ) : null}
      </View>
      {counter ? (
        <Pressable onPress={counter.onPlus} style={[styles.counterBtn, { backgroundColor: UI.ink }]} accessibilityRole="button" accessibilityLabel={type ? 'Giro completato' : 'Serie successiva'}>
          <Ionicons name="add" size={28} color={onInk(primaryColor)} />
        </Pressable>
      ) : null}
      </View>
      {footer ? <Text style={styles.footer} numberOfLines={1}>{footer}</Text> : null}
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  card: { backgroundColor: UI.card, borderRadius: 18, padding: 10, gap: 6, borderWidth: StyleSheet.hairlineWidth, borderColor: UI.border },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4 },
  // stacked so names stay readable; past 2 rows the stack scrolls down
  chipsWrap: { flex: 1, minWidth: 0 },
  chips: { gap: 6 },
  more: { position: 'absolute', bottom: -6, alignSelf: 'center', width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: UI.card, borderWidth: StyleSheet.hairlineWidth, borderColor: UI.border },
  chipTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { flex: 1, fontSize: 12, fontWeight: '800', letterSpacing: 0.8, color: UI.text },
  body: { flexDirection: 'row', alignItems: 'stretch', gap: 6 },
  counterBtn: { width: 56, minHeight: 56, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: UI.surface },
  counterText: { fontSize: 15, fontWeight: '800', color: UI.text, fontVariant: ['tabular-nums'] },
  caption: { fontSize: 13, fontWeight: '700', color: UI.muted, fontVariant: ['tabular-nums'] },
  row: { gap: 2, paddingVertical: 6, paddingHorizontal: 8, borderRadius: 12, backgroundColor: UI.surface },
  letter: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  letterText: { fontSize: 12, fontWeight: '800' },
  name: { fontSize: 14, fontWeight: '700' },
  target: { fontSize: 13, fontWeight: '700', fontVariant: ['tabular-nums'] },
  footer: { fontSize: 12, color: UI.muted, paddingHorizontal: 4 },
  sets: { flex: 1, fontSize: 12, fontWeight: '600', textAlign: 'right', fontVariant: ['tabular-nums'] },
}));
