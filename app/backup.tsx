import { Button, Screen, Section, Txt } from '@/components/ui/kit';
import { useHistory } from '@/context/HistoryContext';
import { ReloadDataContext, exportBackup, importBackup, importBackupFile, shareBackupFile } from '@/lib/backup';
import { seedDemo } from '@/lib/demo';
import * as Clipboard from 'expo-clipboard';
import { useContext } from 'react';
import { Alert } from 'react-native';

export default function BackupScreen() {
  const { sessions } = useHistory();
  const reloadData = useContext(ReloadDataContext);

  const copyBackup = async () => {
    try {
      await Clipboard.setStringAsync(await exportBackup());
      Alert.alert('Backup copiato', 'Incollalo in una nota o mandatelo per email per tenerlo al sicuro.');
    } catch (e: any) {
      Alert.alert('Errore', 'Impossibile creare il backup: ' + e.message);
    }
  };

  const saveBackupFile = () => shareBackupFile().catch((e: any) => Alert.alert('Errore', 'Impossibile creare il file di backup: ' + e.message));

  const restoreBackupFile = () =>
    Alert.alert('Ripristina da file', 'Sostituisce allenamenti, schede, storico e peso corporeo con quelli del file che sceglierai. Continuare?', [
      { text: 'Annulla', style: 'cancel' },
      {
        text: 'Scegli file',
        style: 'destructive',
        onPress: async () => {
          try {
            if (!(await importBackupFile())) return;
            reloadData();
            Alert.alert('Fatto', 'Dati ripristinati.');
          } catch (e: any) {
            Alert.alert('Backup non valido', e.message);
          }
        },
      },
    ]);

  const restoreBackup = () =>
    Alert.alert('Ripristina backup', 'Sostituisce allenamenti, schede, storico e peso corporeo con il backup copiato negli appunti. Continuare?', [
      { text: 'Annulla', style: 'cancel' },
      {
        text: 'Ripristina',
        style: 'destructive',
        onPress: async () => {
          try {
            await importBackup(await Clipboard.getStringAsync());
            reloadData();
            Alert.alert('Fatto', 'Dati ripristinati.');
          } catch (e: any) {
            Alert.alert('Backup non valido', e.message);
          }
        },
      },
    ]);

  return (
    <Screen>
      <Section title="Backup dati">
        <Txt v="muted">{`Allenamenti, schede, storico (${sessions.length} sessioni) e peso corporeo. Salva il file su Drive, email o dove vuoi: se disinstalli l'app potrai ripristinarlo da qui.`}</Txt>
        <Button title="Salva backup su file" icon="share-outline" onPress={saveBackupFile} />
        <Button title="Ripristina da file" icon="folder-open-outline" variant="secondary" onPress={restoreBackupFile} />
        <Txt v="muted">Oppure come testo negli appunti:</Txt>
        <Button title="Copia backup" icon="copy-outline" variant="secondary" onPress={copyBackup} />
        <Button title="Ripristina dagli appunti" icon="download-outline" variant="secondary" onPress={restoreBackup} />
        {__DEV__ ? (
          <Button
            title="Carica dati demo (debug)"
            icon="flask-outline"
            variant="secondary"
            onPress={() => seedDemo().then(reloadData, e => Alert.alert('Errore', e.message))}
          />
        ) : null}
      </Section>
    </Screen>
  );
}
