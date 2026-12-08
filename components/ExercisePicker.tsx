import { Button, Field, Pill, Row, Section, Sheet, Txt } from '@/components/ui/kit';
import { useWorkouts, type Exercise } from '@/context/WorkoutContext';
import { norm, search } from '@/lib/exerciseSearch';
import { useState } from 'react';
import { Alert, View } from 'react-native';

type Entry = { ex: Exercise; from: string[] };
const SINGLE = 'Esercizio singolo';
const EMPTY_FORM = { name: '', sets: '3', reps: '10', rest: '90', hold: '' };
const newId = () => `single_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

/** All exercises across your workouts plus the standalone ones (one entry per id), searchable by exercise or workout name. */
export function ExercisePicker({ visible, title, inUse = [], onPick, canCreate, warmup = false, onClose }: {
  visible: boolean;
  title: string;
  warmup?: boolean; // only warm-up workouts' exercises; otherwise those that appear only in warm-ups are hidden
  inUse?: string[]; // ids already in this workout/session: still pickable, just marked
  onPick: (ex: Exercise) => void;
  canCreate?: boolean; // offers a form for a new standalone exercise, saved so later pickers list it too
  onClose: () => void;
}) {
  const { workouts, exercises, addExercise } = useWorkouts();
  const [q, setQ] = useState('');
  const [form, setForm] = useState<typeof EMPTY_FORM | null>(null);
  const all = new Map<string, Entry>();
  for (const w of workouts) {
    if ((w.kind === 'warmup') !== warmup) continue;
    for (const e of w.exercises) {
      const x = all.get(e.id);
      if (x) x.from.push(w.title);
      else all.set(e.id, { ex: e, from: [w.title] });
    }
  }
  // a standalone exercise later saved into a workout shows once, under that workout
  if (!warmup) for (const e of exercises) if (!all.has(e.id)) all.set(e.id, { ex: e, from: [SINGLE] });
  const needle = q.trim();
  const list = search([...all.values()], needle);
  // not searching: one section per workout (in workout order) under its first workout, standalone last; list is already alphabetical
  const sections = needle ? [] : [...new Set([...workouts.map(w => w.title), SINGLE])]
    .map(t => [t, list.filter(e => e.from[0] === t)] as const)
    .filter(([, items]) => items.length);
  const row = ({ ex }: Entry, where: string) => (
    <Row
      key={ex.id}
      icon="barbell-outline"
      title={ex.name}
      subtitle={`${ex.sets} × ${ex.reps || 'max'}${ex.durationSeconds ? ` · tenuta ${ex.durationSeconds}s` : ''}${where ? ` · ${where}` : ''}`}
      right={inUse.includes(ex.id) ? <Pill text="già presente" /> : undefined}
      onPress={() => pick(ex)}
    />
  );
  const close = () => {
    setQ('');
    setForm(null);
    onClose();
  };
  const pick = (ex: Exercise) => {
    onPick(ex);
    close();
  };

  const create = () => {
    if (!form) return;
    const name = form.name.trim();
    const sets = parseInt(form.sets, 10);
    const reps = parseInt(form.reps || '0', 10);
    const rest = parseInt(form.rest || '0', 10);
    const hold = parseInt(form.hold || '0', 10);
    if (!name) return Alert.alert('Nome mancante', "Dai un nome all'esercizio.");
    // same name = same exercise: reuse it so its history stays in one place
    const existing = [...all.values()].find(({ ex }) => norm(ex.name) === norm(name));
    if (existing) return Alert.alert('Esiste già', `"${existing.ex.name}" è già tra i tuoi esercizi.`, [{ text: 'Annulla', style: 'cancel' }, { text: 'Usalo', onPress: () => pick(existing.ex) }]);
    if (!(sets > 0) || reps < 0 || rest < 0 || hold < 0 || [reps, rest, hold].some(Number.isNaN)) return Alert.alert('Valori non validi', 'Serie deve essere almeno 1; ripetizioni, recupero e tenuta numeri positivi.');
    const ex: Exercise = {
      id: newId(),
      name,
      sets,
      reps,
      restSeconds: rest,
      ...(hold > 0 ? { durationSeconds: hold } : {}),
    };
    // a warm-up exercise lives only in its warm-up: saving it standalone would leak it into the workout picker
    if (!warmup) addExercise(ex);
    pick(ex);
  };

  if (form) {
    const set = (k: keyof typeof EMPTY_FORM) => (t: string) => setForm({ ...form, [k]: t });
    return (
      <Sheet visible={visible} onClose={close} title="Nuovo esercizio">
        <Field label="Nome" value={form.name} onChangeText={set('name')} autoFocus />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Field label="Serie" keyboardType="number-pad" value={form.sets} onChangeText={set('sets')} /></View>
          <View style={{ flex: 1 }}><Field label="Ripetizioni" keyboardType="number-pad" placeholder="0 = max" value={form.reps} onChangeText={set('reps')} /></View>
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Field label="Recupero (s)" keyboardType="number-pad" value={form.rest} onChangeText={set('rest')} /></View>
          <View style={{ flex: 1 }}><Field label="Tenuta (s)" keyboardType="number-pad" placeholder="facoltativa" value={form.hold} onChangeText={set('hold')} /></View>
        </View>
        <Txt v="muted">{warmup ? 'Resta nel riscaldamento, non compare tra gli esercizi degli allenamenti.' : 'Resta tra i tuoi esercizi come esercizio singolo, anche senza un allenamento.'}</Txt>
        <Button title="Crea e aggiungi" icon="add" onPress={create} />
        <Button title="Indietro" variant="secondary" onPress={() => setForm(null)} />
      </Sheet>
    );
  }

  return (
    <Sheet visible={visible} onClose={close} title={title}>
      <Field placeholder="Cerca esercizio o allenamento" value={q} onChangeText={setQ} autoCorrect={false} />
      {canCreate ? <Row icon="add" title={needle ? `Crea "${q.trim()}"` : 'Crea nuovo esercizio'} subtitle={warmup ? 'Nuovo esercizio di riscaldamento' : 'Esercizio singolo, resta salvato'} onPress={() => setForm({ ...EMPTY_FORM, name: q.trim() })} /> : null}
      {needle
        ? list.map(e => row(e, e.from.join(', ')))
        : sections.map(([w, items]) => (
            <Section key={w} title={w === SINGLE ? 'Esercizi singoli' : w}>
              {items.map(e => row(e, e.from.length > 1 ? `anche in ${e.from.slice(1).join(', ')}` : ''))}
            </Section>
          ))}
      {list.length === 0 ? <Txt v="muted">{needle ? `Nessun esercizio trovato per "${needle}".` : warmup ? 'Nessun esercizio di riscaldamento salvato.' : 'Nessun altro esercizio salvato.'}</Txt> : null}
    </Sheet>
  );
}
