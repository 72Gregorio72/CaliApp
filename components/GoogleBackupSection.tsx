import { Button, Card, Section, Txt } from '@/components/ui/kit';
import { ReloadDataContext } from '@/lib/backup';
import { currentUser, downloadAndRestore, getBackupInfo, googleAvailable, signIn, signOut, uploadBackup } from '@/lib/googleDrive';
import { useContext, useEffect, useState } from 'react';
import { Alert } from 'react-native';

const fmt = (iso: string) => new Date(iso).toLocaleString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export function GoogleBackupSection() {
  const reloadData = useContext(ReloadDataContext);
  const [email, setEmail] = useState<string | null>(null);
  const [last, setLast] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const run = async (what: string, fn: () => Promise<void>) => {
    setBusy(what);
    try {
      await fn();
    } catch (e: any) {
      Alert.alert('Google Drive', e.message);
    } finally {
      setBusy(null);
    }
  };

  const connected = async (mail: string | null) => {
    setEmail(mail);
    if (mail) setLast(await getBackupInfo());
  };

  // silent: a missing client ID surfaces when the user taps "Collega"
  useEffect(() => {
    if (googleAvailable()) currentUser().then(connected).catch(() => {});
  }, []);

  // first connection: a backup already on Drive (new phone) is offered for restore, otherwise the first backup starts now
  const connect = () =>
    run('in', async () => {
      const mail = await signIn();
      if (!mail) return;
      await connected(mail);
      if (await getBackupInfo()) restore();
      else setLast(await uploadBackup());
    });

  const restore = () =>
    Alert.alert('Ripristina da Google Drive', 'Sostituisce allenamenti, schede, storico e peso corporeo con il backup salvato su Google Drive. Continuare?', [
      { text: 'Annulla', style: 'cancel' },
      {
        text: 'Ripristina',
        style: 'destructive',
        onPress: () =>
          run('restore', async () => {
            if (!(await downloadAndRestore())) return Alert.alert('Nessun backup', 'Su Google Drive non c’è ancora un backup.');
            reloadData();
            Alert.alert('Fatto', 'Dati ripristinati.');
          }),
      },
    ]);

  if (!googleAvailable())
    return (
      <Section title="Backup su Google Drive">
        <Txt v="muted">Non disponibile in Expo Go: apri l’app installata (development build o APK).</Txt>
      </Section>
    );

  if (!email)
    return (
      <Section title="Backup su Google Drive">
        <Txt v="muted">Collega il tuo account e i dati si salvano da soli su Google Drive ogni volta che chiudi l’app.</Txt>
        <Button title={busy ? 'Collegamento…' : 'Collega account Google'} icon="logo-google" disabled={!!busy} onPress={connect} />
      </Section>
    );

  return (
    <Section title="Backup su Google Drive">
      <Card>
        <Txt v="h3">{email}</Txt>
        <Txt v="muted">{last ? `Ultimo backup: ${fmt(last)}` : 'Nessun backup su Drive'}</Txt>
        <Txt v="muted">Backup automatico ogni volta che chiudi l’app.</Txt>
      </Card>
      <Button title={busy === 'up' ? 'Backup in corso…' : 'Esegui backup ora'} icon="cloud-upload-outline" disabled={!!busy} onPress={() => run('up', async () => setLast(await uploadBackup()))} />
      <Button title={busy === 'restore' ? 'Ripristino…' : 'Ripristina da Google Drive'} icon="cloud-download-outline" variant="secondary" disabled={!!busy} onPress={restore} />
      <Button title="Scollega" icon="log-out-outline" variant="ghost" disabled={!!busy} onPress={() => run('out', async () => { await signOut(); setEmail(null); setLast(null); })} />
    </Section>
  );
}
