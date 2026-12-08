import * as Haptics from 'expo-haptics';
import { useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Animated, View, useAnimatedValue } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

const GAP = 10; // same as Section

/** Vertical list: long-press an item, then drag it up or down to reorder. */
export function DragList<T>({ data, keyOf, render, onMove }: {
  data: T[];
  keyOf: (item: T) => string;
  render: (item: T, index: number) => ReactNode;
  onMove: (from: number, to: number) => void;
}) {
  const offset = useAnimatedValue(0);
  type Drag = { from: number; to: number; h: number };
  const [drag, setDragState] = useState<Drag | null>(null);
  const layouts = useRef<{ y: number; h: number }[]>([]);
  // gesture callbacks read the latest drag synchronously, before the re-render
  const dragRef = useRef<Drag | null>(null);
  const setDrag = (d: Drag | null) => {
    dragRef.current = d;
    setDragState(d);
  };

  // new index = how many other items have their middle above the dragged item's middle
  const targetFor = (from: number, dy: number) => {
    const L = layouts.current.slice(0, data.length); // forget removed items
    const mid = L[from].y + L[from].h / 2 + dy;
    return L.reduce((n, l, i) => (i !== from && l && l.y + l.h / 2 < mid ? n + 1 : n), 0);
  };

  const start = (index: number) => {
    const l = layouts.current[index];
    if (!l) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setDrag({ from: index, to: index, h: l.h });
  };
  const update = (dy: number) => {
    const d = dragRef.current;
    if (!d) return;
    offset.setValue(dy);
    const to = targetFor(d.from, dy);
    if (to !== d.to) setDrag({ ...d, to });
  };
  const end = () => {
    const d = dragRef.current;
    if (!d) return;
    offset.setValue(0);
    setDrag(null);
    if (d.to !== d.from) onMove(d.from, d.to);
  };

  // the others slide by one slot to show where the dragged item will land
  const shift = (i: number) => {
    if (!drag || i === drag.from) return 0;
    const slot = drag.h + GAP;
    if (drag.from < drag.to && i > drag.from && i <= drag.to) return -slot;
    if (drag.to < drag.from && i >= drag.to && i < drag.from) return slot;
    return 0;
  };

  return (
    <View style={{ gap: GAP }}>
      {data.map((item, i) => {
        const active = drag?.from === i;
        return (
          <LongPressPan key={keyOf(item)} onStart={() => start(i)} onUpdate={update} onEnd={end}>
            <Animated.View
              onLayout={e => { layouts.current[i] = { y: e.nativeEvent.layout.y, h: e.nativeEvent.layout.height }; }}
              style={[
                { transform: [{ translateY: active ? offset : shift(i) }] },
                active && { zIndex: 10, elevation: 8, opacity: 0.95, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
              ]}
            >
              {render(item, i)}
            </Animated.View>
          </LongPressPan>
        );
      })}
    </View>
  );
}

// Built from props in its own component: the React Compiler flags ref-reading callbacks handed to the builder during render.
function LongPressPan({ onStart, onUpdate, onEnd, children }: {
  onStart: () => void;
  onUpdate: (dy: number) => void;
  onEnd: () => void;
  children: ReactElement;
}) {
  const gesture = Gesture.Pan()
    .runOnJS(true)
    .activateAfterLongPress(300)
    .onStart(onStart)
    .onUpdate(e => onUpdate(e.translationY))
    .onFinalize(onEnd);
  return <GestureDetector gesture={gesture}>{children}</GestureDetector>;
}
