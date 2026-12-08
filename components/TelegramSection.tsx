import { Button, Field, Section, Txt } from '@/components/ui/kit';
import { useHistory } from '@/context/HistoryContext';
import { useWorkouts } from '@/context/WorkoutContext';
import { addBotToGroup, connectTelegram, disconnectTelegram, getTelegram, shiftDebugDay, syncHistory, telegramToday } from '@/lib/telegram';
import { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';

/** Links the user's own bot and Topics group, where each training day gets its own topic. */
export function TelegramSection() {
  const [title, setTitle] = useState<string | null>(null);
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [, rerender] = useState(0);
  const [progress, setProgress] = useState<string | null>(null);
  const { sessions } = useHistory();
  const { workouts, exercises } = useWorkouts();
  const shift = (n: number) => { shiftDebugDay(n); rerender(x => x + 1); }; // offset lives in lib/telegram, so it survives leaving this screen

  useEffect(() => { getTelegram().then(c => setTitle(c?.title ?? null)).catch(() => {}); }, []);

  const connect = async () => {
    setBusy(true);
    try {
      setTitle((await connectTelegram(token)).title);
      setToken('');
    } catch (e: any) {
      Alert.alert('Telegram', e.message);
    } finally {
      setBusy(false);
    }
  };

  const sync = () =>
    Alert.alert('Crea giornate dallo storico', `Crea una cartella per ogni giorno dello storico che non ce l'ha ancora, con riepilogo e video. I giorni già su Telegram vengono saltati.`, [
      { text: 'Annulla', style: 'cancel' },
      {
        text: 'Crea',
        onPress: async () => {
          setProgress('…');
          try {
            const tags = Object.fromEntries([...exercises, ...workouts.flatMap(w => w.exercises)].map(e => [e.id, e.tag]));
            const { sessions: n, failed } = await syncHistory(sessions, tags, (d, t) => setProgress(`${d}/${t}`));
            Alert.alert('Telegram', n ? `${n} allenamenti inviati.${failed ? ` ${failed} video non inviati (oltre 50 MB o non più in galleria).` : ''}` : 'Tutti i giorni sono già su Telegram.');
          } catch (e: any) {
            Alert.alert('Telegram', e.message);
          } finally {
            setProgress(null);
          }
        },
      },
    ]);

  const disconnect = () =>
    Alert.alert('Scollega Telegram', 'I video restano su Telegram, ma lo storico non mostrerà più i link ai giorni.', [
      { text: 'Annulla', style: 'cancel' },
      { text: 'Scollega', style: 'destructive', onPress: () => disconnectTelegram().then(() => setTitle(null)) },
    ]);

  return (
    <Section title="Video su Telegram">
      {title ? (
        <>
          <Txt v="muted">{`Collegato al gruppo "${title}". "Telegram" nella sessione apre la cartella del giorno.`}</Txt>
          <Button title={progress ? `Invio ${progress}` : 'Crea giornate dallo storico'} icon="cloud-upload-outline" onPress={sync} disabled={!!progress} />
          <Button title="Scollega" icon="unlink-outline" variant="secondary" onPress={disconnect} disabled={!!progress} />
          {__DEV__ ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Button title="-1" small variant="secondary" onPress={() => shift(-1)} />
              <Txt style={{ flex: 1, textAlign: 'center' }}>{`Giorno (debug): ${telegramToday().toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: '2-digit' })}`}</Txt>
              <Button title="+1" small variant="secondary" onPress={() => shift(1)} />
            </View>
          ) : null}
        </>
      ) : (
        <>
          <Txt v="muted">
            {'1. Su Telegram apri @BotFather, scrivi /newbot e copia il token.\n' +
              '2. Crea un gruppo solo per te e attiva i Topic dalle impostazioni del gruppo.\n' +
              '3. Incolla qui il token, premi "Aggiungi il bot al gruppo" e scegli il gruppo: diventa amministratore con i permessi giusti.\n' +
              '4. Torna qui e premi Collega.'}
          </Txt>
          <Field value={token} onChangeText={setToken} placeholder="123456789:AA…" autoCapitalize="none" autoCorrect={false} secureTextEntry />
          <Button title="Aggiungi il bot al gruppo" icon="people-outline" variant="secondary" onPress={() => addBotToGroup(token).catch((e: any) => Alert.alert('Telegram', e.message))} disabled={!token.trim()} />
          <Button title={busy ? 'Collego…' : 'Collega'} icon="paper-plane-outline" onPress={connect} disabled={busy || !token.trim()} />
        </>
      )}
    </Section>
  );
}
