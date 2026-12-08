import { BandPicker } from '@/components/BandPicker';
import { DragList } from '@/components/DragList';
import { ExercisePicker } from '@/components/ExercisePicker';
import { Button, Card, Field, IconButton, Row, Screen, Section, Sheet, Txt, onInk } from '@/components/ui/kit';
import { UI, themed } from '@/constants/theme';
import { useCustomTheme } from '@/context/CustomThemeContext';
import { useWorkouts, type Exercise, type Workout } from '@/context/WorkoutContext';
import { blockLabel, groupAt, groupsOf, normalizeBlocks, type Block } from '@/lib/blocks';
import { assistOf, type Bands } from '@/lib/stats';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Stack } from 'expo-router';
import { Alert, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

type DraftExercise = {
  id: string;
  name: string;
  sets: string;
  reps: string;
  restSeconds: string;
  durationEnabled?: boolean;
  durationSeconds?: string;
  bands?: Bands;
  description?: string;
  tag?: string;
  superset?: boolean; // linked to the next exercise: same block
  block?: Block; // only read on the first exercise of a block
  maxWeight?: string; // legacy, carried through untouched
};

const BLOCK_HELP = {
  none: 'Gli esercizi collegati si fanno in superserie: uno dopo l\'altro, recupero alla fine del giro.',
  emom: 'Ogni minuto parte un esercizio del blocco, a rotazione: fai le ripetizioni e riposi fino al minuto dopo. Le serie si calcolano dai minuti.',
  amrap: 'Più giri possibili del blocco nel tempo dato. Le serie sono i giri che punti a fare.',
} as const;

type WorkoutInput = Omit<Workout, 'id' | 'createdAt'>;

/** Regole sui campi di un esercizio: condivise dal prompt dell'allenamento e da quello della scheda. */
export const AI_EXERCISE_RULES = `Ogni esercizio ha questi campi (ometti quelli che non servono):
- "name": SOLO il nome dell'esercizio, pulito. Mai assistenze, elastici, serie o note nel nome (es. "Trazioni con elastico rosso" -> name "Trazioni" + bands).
- "sets", "reps", "restSeconds": numeri interi. Il recupero è sempre in secondi (es. "1'30" -> 90).
- "durationSeconds": solo per esercizi a tempo (es. plank 30", hold 20"), in secondi; in quel caso "reps" vale 1.
- "bands": assistenza con elastici, array [micro, medie, grandi] = quanti elastici di ogni misura (da 0 a 3). Micro = leggero/sottile, media = intermedio, grande = spesso/forte. Es. "elastico medio" -> [0, 1, 0]; "1 grande + 1 micro" -> [1, 0, 1]. Se c'è un elastico ma non si capisce la misura usa [0, 1, 0]. Ometti se non c'è assistenza.
- "supersetWithNext": true se l'esercizio si fa in superserie/circuito con il SUCCESSIVO (collega in catena tutti gli esercizi del gruppo tranne l'ultimo). Il recupero del gruppo va sull'ultimo esercizio.
- "block": solo sul PRIMO esercizio di un EMOM o AMRAP: {"type": "emom" | "amrap", "minutes": durata totale}. Gli esercizi dell'EMOM/AMRAP vanno collegati con "supersetWithNext" come una superserie. Per un EMOM "sets" si calcola da solo dai minuti; per un AMRAP "sets" sono i giri da puntare.
- "description": note, tecnica, tempo di esecuzione (es. 3-1-1), RPE: tutto ciò che non sta negli altri campi.`;

const AI_EXERCISE_EXAMPLE = `[
    { "name": "Trazioni", "sets": 4, "reps": 6, "restSeconds": 120, "bands": [0, 1, 0], "description": "Fase negativa lenta" },
    { "name": "Dip", "sets": 3, "reps": 10, "restSeconds": 0, "supersetWithNext": true },
    { "name": "Push up", "sets": 3, "reps": 15, "restSeconds": 90 },
    { "name": "Burpees", "sets": 10, "reps": 8, "restSeconds": 0, "supersetWithNext": true, "block": { "type": "emom", "minutes": 10 } },
    { "name": "Plank", "sets": 5, "reps": 1, "restSeconds": 0, "durationSeconds": 30 }
  ]`;

const PROMPT_AI = `Analizza questa scheda di allenamento (foto, PDF o testo). Estrai il titolo dell'allenamento e l'elenco degli esercizi nell'ordine in cui vanno svolti.
${AI_EXERCISE_RULES}

Restituisci ESCLUSIVAMENTE un JSON valido con questa struttura (senza altri testi o spiegazioni):

{
  "title": "Nome Allenamento",
  "exercises": ${AI_EXERCISE_EXAMPLE}
}`;

/** Esempio di esercizi per il prompt della scheda, indentato un livello in più. */
export const AI_EXERCISE_EXAMPLE_NESTED = AI_EXERCISE_EXAMPLE.replace(/\n/g, '\n    ');

/** JSON incollato dall'AI: toglie eventuali ``` e fa il parse. */
export const parseAiJson = (raw: string) => {
  let text = raw.trim();
  if (text.startsWith('```')) text = text.replace(/^```[a-zA-Z]*\s*/, '').replace(/\s*```$/, '');
  return JSON.parse(text);
};

const aiBands = (b: unknown): Bands | undefined => {
  if (!Array.isArray(b) || b.length !== 3) return undefined;
  const v = b.map(n => Math.min(3, Math.max(0, Math.round(Number(n) || 0)))) as Bands;
  return assistOf(v) ? v : undefined;
};

const aiBlock = (b: any): Block | undefined =>
  (b?.type === 'emom' || b?.type === 'amrap') && Number(b.minutes) > 0 ? { type: b.type, minutes: Math.round(Number(b.minutes)) } : undefined;

/** Esercizi dal JSON dell'AI, con default per i campi mancanti. */
export const aiExercises = (list: any[]): Exercise[] =>
  normalizeBlocks(list.map((ex, idx) => {
    if (!ex?.name) throw new Error(`L'esercizio al posto ${idx + 1} deve avere un nome.`);
    const bands = aiBands(ex.bands);
    const block = aiBlock(ex.block);
    return {
      id: newId(idx),
      name: String(ex.name).trim(),
      sets: Number(ex.sets) || 3,
      reps: Number(ex.reps) || 10,
      restSeconds: Number(ex.restSeconds) >= 0 ? Number(ex.restSeconds) : 60, // 0 is valid: superset members rest at the end of the round
      ...(Number(ex.durationSeconds) > 0 ? { durationSeconds: Number(ex.durationSeconds) } : {}),
      ...(bands ? { bands } : {}),
      ...(ex.description ? { description: String(ex.description) } : {}),
      // the last exercise has nothing to link to: a stray flag would chain whatever gets added after it
      ...(ex.supersetWithNext === true && idx < list.length - 1 ? { supersetWithNext: true } : {}),
      ...(block ? { block } : {}),
    };
  }));

/** 90 -> "1:30" */
const fmtRest = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
/** "1:30" -> 90, "90" -> 90 */
const parseRest = (t: string) => {
  const [m, s] = t.split(':');
  return s === undefined ? Number(m) || 0 : (Number(m) || 0) * 60 + (Number(s) || 0);
};

const BOXES = [
  ['sets', 'Serie', '3'],
  ['reps', 'Ripetizioni', '10'],
  ['restSeconds', 'Recupero', '1:00'],
] as const;

const newId = (i = 0) => `draft_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 11)}`;

const toDraftEx = (ex: Exercise): DraftExercise => ({
    id: ex.id,
    name: ex.name,
    sets: String(ex.sets),
    reps: String(ex.reps),
    restSeconds: fmtRest(ex.restSeconds),
    durationEnabled: !!ex.durationSeconds,
    durationSeconds: ex.durationSeconds ? String(ex.durationSeconds) : '',
    bands: ex.bands,
    description: ex.description ?? '',
    tag: ex.tag ?? '',
    superset: !!ex.supersetWithNext,
    block: ex.block,
    maxWeight: ex.maxWeight,
  });
const toDraft = (w?: Workout): DraftExercise[] => (w?.exercises ?? []).map(toDraftEx);

export function WorkoutForm({
  screenTitle,
  initial,
  allowImport,
  kind,
  onSubmit,
}: {
  screenTitle: string;
  initial?: Workout;
  allowImport?: boolean;
  kind?: 'warmup'; // new workout only: an edited one keeps initial.kind
  onSubmit: (w: WorkoutInput) => void;
}) {
  const { primaryColor } = useCustomTheme();
  const { workouts } = useWorkouts();
  const isWarmup = (initial?.kind ?? kind) === 'warmup';
  const warmups = workouts.filter(w => w.kind === 'warmup');
  const [warmupId, setWarmupId] = useState(initial?.warmupId);
  const [warmupOpen, setWarmupOpen] = useState(false);
  const [title, setTitle] = useState(initial?.title ?? (isWarmup ? 'Riscaldamento' : 'Allenamento Personalizzato'));
  const [exercises, setExercises] = useState<DraftExercise[]>(() => toDraft(initial));
  const [expanded, setExpanded] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  // existing exercise picker: replace = id of the exercise to swap out, otherwise it adds at the end
  const [picker, setPicker] = useState<{ replace?: string } | null>(null);
  // block settings sheet: id of the block's first exercise
  const [blockFor, setBlockFor] = useState<string | null>(null);
  const [blockDraft, setBlockDraft] = useState<{ type: 'none' | Block['type']; minutes: string }>({ type: 'none', minutes: '10' });
  const groups = groupsOf(exercises.map(e => ({ supersetWithNext: e.superset, block: e.block })));

  const openBlock = (headId: string) => {
    const b = exercises.find(e => e.id === headId)?.block;
    setBlockDraft({ type: b?.type ?? 'none', minutes: String(b?.minutes ?? 10) });
    setBlockFor(headId);
  };
  const saveBlock = () => {
    if (!blockFor) return;
    const minutes = parseInt(blockDraft.minutes, 10);
    if (blockDraft.type !== 'none' && !(minutes > 0)) return Alert.alert('Minuti non validi', 'Indica quanti minuti dura il blocco.');
    setExercises(prev => prev.map(e => (e.id === blockFor ? { ...e, block: blockDraft.type === 'none' ? undefined : { type: blockDraft.type, minutes } } : e)));
    setBlockFor(null);
  };
  const blockHead = blockFor ? exercises.findIndex(e => e.id === blockFor) : -1;
  const blockSize = blockHead >= 0 ? (groupAt(groups, blockHead)?.end ?? blockHead + 1) - blockHead : 1;

  // the picked exercise keeps its id, so it shares history with the workouts it comes from;
  // one already in this workout is copied with a new id (an id must be unique within a workout)
  const pickExisting = (ex: Exercise) => {
    const replace = picker?.replace;
    if (ex.id === replace) return;
    const d = toDraftEx(exercises.some(e => e.id === ex.id) ? { ...ex, id: newId() } : ex);
    // links and block belong to the slot, not to the exercise: a replacement keeps the slot's, a new one starts unlinked
    setExercises(prev => (replace ? prev.map(e => (e.id === replace ? { ...d, superset: e.superset, block: e.block } : e)) : [...prev, { ...d, superset: false, block: undefined }]));
  };

  const reorder = (from: number, to: number) =>
    setExercises(prev => {
      const next = [...prev];
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    });

  const update = (id: string, field: keyof DraftExercise, value: string | boolean | Bands) =>
    setExercises(prev => prev.map(e => (e.id === id ? { ...e, [field]: value } : e)));

  const addExercise = () => {
    const id = newId();
    setExercises(prev => [...prev, { id, name: '', sets: '3', reps: '10', restSeconds: '1:00', durationEnabled: false, durationSeconds: '', description: '' }]);
    setExpanded(id);
  };

  const move = (id: string, by: -1 | 1) =>
    setExercises(prev => {
      const i = prev.findIndex(e => e.id === id);
      const j = i + by;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const removeExercise = (id: string) =>
    Alert.alert('Elimina esercizio', 'Vuoi eliminare questo esercizio?', [
      { text: 'Annulla', style: 'cancel' },
      { text: 'Elimina', style: 'destructive', onPress: () => setExercises(prev => prev.filter(e => e.id !== id)) },
    ]);

  const save = () => {
    if (!title.trim()) {
      Alert.alert('Titolo mancante', "Inserisci un titolo per l'allenamento");
      return;
    }
    const cleaned = exercises
      .filter(e => e.name.trim())
      .map(e => ({
        id: e.id,
        name: e.name.trim(),
        sets: Number(e.sets) || 0,
        reps: Number(e.reps) || 0,
        restSeconds: parseRest(e.restSeconds),
        ...(e.durationEnabled && Number(e.durationSeconds) > 0 ? { durationSeconds: Number(e.durationSeconds) } : {}),
        ...(assistOf(e.bands) ? { bands: e.bands } : {}),
        ...(e.description && e.description.trim().length > 0 ? { description: e.description.trim() } : {}),
        ...(e.tag?.trim() ? { tag: e.tag.trim() } : {}),
        ...(e.superset ? { supersetWithNext: true } : {}),
        ...(e.block ? { block: e.block } : {}),
        ...(e.maxWeight ? { maxWeight: e.maxWeight } : {}),
      }));
    // on the saved list (empty names dropped): a block survives only on its first exercise
    const final: Exercise[] = normalizeBlocks(cleaned);
    if (final.length === 0) {
      Alert.alert('Nessun esercizio', 'Aggiungi almeno un esercizio');
      return;
    }
    // warmupId always present on a workout: updateWorkout merges, so an absent key would not clear it
    onSubmit({ title: title.trim(), exercises: final, ...(isWarmup ? { kind: 'warmup' as const } : { warmupId }) });
  };

  const copyPrompt = async () => {
    try {
      await Clipboard.setStringAsync(PROMPT_AI);
      Alert.alert('Copiato!', 'Il prompt è stato copiato negli appunti.');
    } catch {
      Alert.alert('Errore', 'Impossibile copiare il testo.');
    }
  };

  const handleImport = () => {
    if (!importText.trim()) {
      Alert.alert('Errore', 'Incolla il testo prima di procedere.');
      return;
    }
    try {
      const parsed = parseAiJson(importText);
      if (!parsed.title || !Array.isArray(parsed.exercises)) {
        throw new Error('Il JSON deve contenere "title" (stringa) e "exercises" (array).');
      }
      const imported = toDraft({ exercises: aiExercises(parsed.exercises) } as Workout);
      setTitle(parsed.title);
      setExercises(imported);
      setImportOpen(false);
      setImportText('');
      Alert.alert('Importazione completata!', `Caricato l'allenamento "${parsed.title}" con ${imported.length} esercizi.`);
    } catch (e: any) {
      Alert.alert('Errore di formato', 'Il formato del testo non è valido. Assicurati che sia un JSON corretto.\n\nDettaglio: ' + e.message);
    }
  };

  return (
    <Screen title={screenTitle} footer={<Button title={isWarmup ? 'Salva riscaldamento' : 'Salva allenamento'} icon="checkmark" onPress={save} />}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable onPress={save} hitSlop={10} accessibilityRole="button">
              <Text style={styles.headerSave}>Salva</Text>
            </Pressable>
          ),
        }}
      />
      <Field label={isWarmup ? 'Nome riscaldamento' : 'Nome allenamento'} value={title} onChangeText={setTitle} placeholder={isWarmup ? 'Es. Mobilità spalle' : 'Es. Push Day'} style={styles.titleInput} />

      {isWarmup ? null : (
        <Row
          icon="flame-outline"
          title="Riscaldamento"
          subtitle={warmups.find(w => w.id === warmupId)?.title ?? 'Nessuno'}
          onPress={() => setWarmupOpen(true)}
          right={<Ionicons name="chevron-forward" size={20} color={UI.subtle} />}
        />
      )}

      {allowImport ? (
        <Card onPress={() => setImportOpen(true)} style={styles.importCard}>
          <View style={[styles.num, { backgroundColor: UI.ink }]}>
            <Ionicons name="sparkles" size={18} color={onInk(primaryColor)} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt v="h3">{"Importa da foto con l'AI"}</Txt>
            <Txt v="muted">Fotografa la scheda e incolla il risultato</Txt>
          </View>
          <Ionicons name="chevron-forward" size={20} color={UI.subtle} />
        </Card>
      ) : null}

      <Section title={`Esercizi · ${exercises.length}`}>
        {exercises.length > 1 ? <Txt v="muted">{"Tieni premuto un esercizio e trascinalo per cambiare l'ordine. Collega esercizi per farne una superserie, un EMOM o un AMRAP."}</Txt> : null}
        <DragList data={exercises} keyOf={ex => ex.id} onMove={reorder} render={(ex, i) => {
          const open = expanded === ex.id;
          const g = groupAt(groups, i)!;
          const head = exercises[g.start];
          const inBlock = g.type !== null;
          return (
            <Card style={[styles.exCard, inBlock && { borderLeftWidth: 4, borderLeftColor: primaryColor }]}>
              {inBlock && i === g.start ? (
                <Pressable onPress={() => openBlock(ex.id)} style={styles.blockHead} accessibilityRole="button" accessibilityLabel={`${blockLabel(g)}, modifica blocco`}>
                  <Ionicons name={g.type === 'superset' ? 'git-merge-outline' : g.type === 'emom' ? 'alarm-outline' : 'flame-outline'} size={16} color={UI.text} />
                  <Txt v="label" color={UI.text} style={{ flex: 1, letterSpacing: 0.5 }}>{blockLabel(g).toUpperCase()}</Txt>
                  {g.type === 'emom' ? <Txt v="label">serie dai minuti</Txt> : null}
                  <Ionicons name="options-outline" size={16} color={UI.muted} />
                </Pressable>
              ) : null}
              <View style={styles.exHead}>
                <TextInput
                  value={ex.name}
                  onChangeText={t => update(ex.id, 'name', t)}
                  placeholder="Nome esercizio"
                  placeholderTextColor={UI.subtle}
                  selectionColor={UI.text}
                  autoFocus={!ex.name}
                  style={styles.exName}
                />
                <Pressable onPress={() => setExpanded(open ? null : ex.id)} hitSlop={8} accessibilityLabel="Opzioni esercizio">
                  <Ionicons name={open ? 'chevron-up' : 'ellipsis-horizontal'} size={18} color={UI.muted} />
                </Pressable>
                <Pressable onPress={() => setPicker({ replace: ex.id })} hitSlop={8} accessibilityLabel="Sostituisci con un esercizio esistente">
                  <Ionicons name="swap-horizontal" size={18} color={UI.muted} />
                </Pressable>
                <Pressable onPress={() => removeExercise(ex.id)} hitSlop={8} accessibilityLabel="Elimina esercizio">
                  <Ionicons name="trash-outline" size={18} color={UI.muted} />
                </Pressable>
              </View>
              <View style={styles.row3}>
                {BOXES.map(([key, label, placeholder]) => (
                  <View key={key} style={styles.box}>
                    <Txt style={styles.boxLabel}>{label}</Txt>
                    <TextInput
                      value={ex[key]}
                      onChangeText={t => update(ex.id, key, t)}
                      placeholder={placeholder}
                      placeholderTextColor={UI.subtle}
                      selectionColor={UI.text}
                      keyboardType={key === 'restSeconds' ? 'numbers-and-punctuation' : 'number-pad'}
                      selectTextOnFocus
                      accessibilityLabel={label}
                      style={styles.boxValue}
                    />
                  </View>
                ))}
              </View>

              {open ? (
                <View style={{ gap: 12 }}>
                  <View style={styles.switchRow}>
                    <Txt v="body">Esercizio a tempo</Txt>
                    <Switch
                      value={!!ex.durationEnabled}
                      onValueChange={v => update(ex.id, 'durationEnabled', v)}
                      trackColor={{ true: UI.ink, false: UI.border }}
                      thumbColor={ex.durationEnabled ? primaryColor : '#fff'}
                    />
                  </View>
                  {ex.durationEnabled ? (
                    <Field label="Durata (secondi)" keyboardType="number-pad" value={ex.durationSeconds ?? ''} onChangeText={t => update(ex.id, 'durationSeconds', t)} />
                  ) : null}
                  <Txt v="body">Assistenza elastici (opzionale)</Txt>
                  <BandPicker value={ex.bands} onChange={b => update(ex.id, 'bands', b)} />
                  <Field label="Note (opzionale)" placeholder="Tecnica, carico, dettagli…" value={ex.description ?? ''} onChangeText={t => update(ex.id, 'description', t)} multiline />
                  <Field label="Tag (opzionale)" placeholder="es. trazioni: diventa #trazioni su Telegram" value={ex.tag ?? ''} onChangeText={t => update(ex.id, 'tag', t)} autoCapitalize="none" autoCorrect={false} />
                  <Pressable onPress={() => openBlock(head.id)} style={styles.switchRow} accessibilityRole="button">
                    <Txt v="body">Modalità blocco</Txt>
                    <Txt v="label">{inBlock ? blockLabel(g) : 'Normale'} ›</Txt>
                  </Pressable>
                  <View style={styles.switchRow}>
                    <Txt v="body">Posizione</Txt>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <IconButton icon="arrow-up" label="Sposta su" onPress={() => move(ex.id, -1)} />
                      <IconButton icon="arrow-down" label="Sposta giù" onPress={() => move(ex.id, 1)} />
                    </View>
                  </View>
                </View>
              ) : null}
              {i < exercises.length - 1 ? (
                <Pressable
                  onPress={() => update(ex.id, 'superset', !ex.superset)}
                  style={[styles.link, ex.superset && { backgroundColor: UI.ink }]}
                  accessibilityRole="button"
                  accessibilityLabel={ex.superset ? 'Scollega dal successivo' : 'Collega al successivo'}
                >
                  <Ionicons name={ex.superset ? 'link' : 'add'} size={14} color={ex.superset ? onInk(primaryColor) : UI.muted} />
                  <Txt v="label" color={ex.superset ? onInk(primaryColor) : UI.muted}>{ex.superset ? 'Collegato al successivo · tocca per scollegare' : 'Collega al successivo'}</Txt>
                </Pressable>
              ) : null}
            </Card>
          );
        }} />
        <Pressable onPress={addExercise} style={({ pressed }) => [styles.addCard, pressed && { opacity: 0.6 }]} accessibilityRole="button">
          <Ionicons name="add" size={20} color={UI.muted} />
          <Txt v="body" color={UI.muted} style={{ fontWeight: '600' }}>Aggiungi esercizio</Txt>
        </Pressable>
        <Pressable onPress={() => setPicker({})} style={({ pressed }) => [styles.addCard, pressed && { opacity: 0.6 }]} accessibilityRole="button">
          <Ionicons name="albums-outline" size={20} color={UI.muted} />
          <Txt v="body" color={UI.muted} style={{ fontWeight: '600' }}>Aggiungi dai tuoi allenamenti</Txt>
        </Pressable>
      </Section>

      <ExercisePicker
        visible={picker !== null}
        title={picker?.replace ? 'Sostituisci esercizio' : 'Aggiungi esercizio esistente'}
        inUse={exercises.map(e => e.id)}
        warmup={isWarmup}
        onPick={pickExisting}
        onClose={() => setPicker(null)}
      />

      <Sheet visible={warmupOpen} onClose={() => setWarmupOpen(false)} title="Riscaldamento">
        {[{ id: undefined, title: 'Nessuno', exercises: null }, ...warmups].map(w => (
          <Row
            key={w.id ?? 'none'}
            icon={w.id ? 'flame-outline' : 'close-circle-outline'}
            title={w.title}
            subtitle={w.exercises ? `${w.exercises.length} esercizi` : undefined}
            onPress={() => {
              setWarmupId(w.id);
              setWarmupOpen(false);
            }}
            right={warmupId === w.id ? <Ionicons name="checkmark-circle" size={24} color={primaryColor} /> : <View />}
          />
        ))}
        {warmups.length === 0 ? <Txt v="muted">Crea un riscaldamento dalla tab Allenamenti, sezione Riscaldamenti.</Txt> : null}
      </Sheet>

      <Sheet visible={blockFor !== null} onClose={() => setBlockFor(null)} title="Modalità blocco">
        <Txt v="muted">{blockSize > 1 ? `Vale per i ${blockSize} esercizi collegati.` : 'Vale per questo esercizio. Collegane altri per fare un blocco di più esercizi.'}</Txt>
        <View style={styles.choices}>
          {([['none', blockSize > 1 ? 'Superserie' : 'Normale', 'git-merge-outline'], ['emom', 'EMOM', 'alarm-outline'], ['amrap', 'AMRAP', 'flame-outline']] as const).map(([key, label, icon]) => {
            const on = blockDraft.type === key;
            return (
              <Pressable
                key={key}
                onPress={() => setBlockDraft(d => ({ ...d, type: key }))}
                style={[styles.choice, on && { backgroundColor: UI.ink, borderColor: UI.ink }]}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
              >
                <Ionicons name={icon} size={20} color={on ? onInk(primaryColor) : UI.text} />
                <Txt v="h3" color={on ? onInk(primaryColor) : UI.text}>{label}</Txt>
              </Pressable>
            );
          })}
        </View>
        <Txt v="muted">{BLOCK_HELP[blockDraft.type]}</Txt>
        {blockDraft.type !== 'none' ? (
          <Field label="Durata (minuti)" keyboardType="number-pad" value={blockDraft.minutes} onChangeText={t => setBlockDraft(d => ({ ...d, minutes: t }))} />
        ) : null}
        <Button title="Applica" icon="checkmark" onPress={saveBlock} />
      </Sheet>

      <Sheet visible={importOpen} onClose={() => setImportOpen(false)} title="Importa con l'AI">
        <Txt v="muted">
          {'1. Copia il prompt.\n2. Invialo a ChatGPT/Gemini insieme alla foto o al PDF della scheda.\n3. Incolla qui sotto il JSON che ti restituisce.'}
        </Txt>
        <Button title="Copia prompt" icon="copy-outline" variant="secondary" onPress={copyPrompt} />
        <Field
          label="JSON dell'AI"
          placeholder={'{ "title": "...", "exercises": [...] }'}
          value={importText}
          onChangeText={setImportText}
          multiline
          autoCapitalize="none"
          autoCorrect={false}
          style={{ minHeight: 160, fontFamily: 'monospace', fontSize: 13 }}
        />
        <Button title="Importa" icon="download-outline" onPress={handleImport} />
      </Sheet>
    </Screen>
  );
}

const styles = themed(() => StyleSheet.create({
  importCard: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  exCard: { gap: 12 },
  exHead: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  exName: { flex: 1, fontSize: 16, fontWeight: '700', color: UI.text, paddingVertical: 4 },
  num: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  row3: { flexDirection: 'row', gap: 8 },
  box: { flex: 1, backgroundColor: UI.surface, borderRadius: 12, paddingHorizontal: 10, paddingTop: 8, paddingBottom: 4 },
  boxLabel: { fontSize: 11, color: UI.muted },
  boxValue: { fontSize: 20, fontWeight: '600', color: UI.text, paddingVertical: 2 },
  addCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 18, borderRadius: 18, borderWidth: 1.5, borderStyle: 'dashed', borderColor: UI.borderStrong },
  titleInput: { fontSize: 22, fontWeight: '700', paddingVertical: 16 },
  headerSave: { fontSize: 16, fontWeight: '700', color: UI.text },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  blockHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: -4 },
  link: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 8, borderRadius: 10, backgroundColor: UI.surface },
  choices: { flexDirection: 'row', gap: 8 },
  choice: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 14, borderRadius: 14, borderWidth: 1.5, borderColor: UI.border },
}));
