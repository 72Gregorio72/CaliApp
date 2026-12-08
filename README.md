# GymApp

App per organizzare e registrare i tuoi allenamenti in palestra: crei gli allenamenti, li metti in una scheda settimanale, li esegui con timer e contatore serie, e segui i progressi nel tempo. Tutti i dati restano sul telefono.

L'app ha 4 tab: **Home**, **Allenamenti**, **Schede**, **Stats**.

---

## Home

- **Allenamento di oggi**: mostra l'allenamento previsto oggi dalla scheda attiva, con numero di esercizi e serie. Tocca **Inizia allenamento** per partire. Se oggi non c'è niente, vedi "Giorno di riposo".
- **Allenamento in sospeso**: se esci da una sessione senza terminarla, compare una card con le serie già fatte. **Riprendi** per continuare, il cestino per scartarla.
- **Settimana**: la striscia dei 7 giorni della scheda attiva. Tocca un giorno per vedere l'allenamento.
- **Statistiche rapide**: allenamenti della settimana, settimane di fila in cui ti sei allenato, volume della settimana (kg sollevati).
- **Calendario del mese**: i giorni in cui ti sei allenato sono colorati.
- **Scorciatoie**: *Nuovo allenamento* e *Nuova scheda*.
- **Icona ingranaggio → Impostazioni** (vedi [Impostazioni](#impostazioni)).

## Impostazioni

Home → icona ingranaggio.

- **Tema**: anteprima del tema attivo (come nella scelta dei temi, con i tuoi colori); **Cambia tema** apre la schermata Temi con 15 temi divisi in chiari (Chiaro, Sabbia, Beige, Confetto, Ghiaccio, Menta) e scuri (Scuro, Oceano, Foresta, Rubino, Orchidea, Nero puro, Tramonto, Neon, Grafite). Ogni tema imposta anche i suoi colori primario e secondario, modificabili dopo da *Colori*.
- **Colori**: colore primario e secondario (preset o selettore libero).
- **Unità di peso**: Kg o Lbs. I dati restano salvati in kg; cambia solo come vengono mostrati e inseriti (pesi, peso corporeo, volume, grafici).
- **Finestra mobile (PiP)** (solo Android): se la disattivi, uscendo dall'app durante un allenamento non compare la finestrella; resta la notifica fissa col timer e l'allarme di fine recupero.
- **Backup dati** (vedi [Backup](#backup-e-ripristino)), **Google Drive** (vedi [Backup su Google Drive](#backup-su-google-drive)), **Telegram** (vedi [Video su Telegram](#video-su-telegram)).

## Allenamenti

Elenco dei tuoi allenamenti. Su ogni card:

- **Inizia**: avvia la sessione.
- **Matita**: modifica.
- **Copia**: duplica (la copia condivide lo storico degli esercizi con l'originale).
- **Cestino**: elimina. Se l'allenamento è usato in una scheda, ti avvisa e quei giorni diventano di riposo.
- Tocca la card per i **dettagli**: esercizi, record per esercizio, superserie, note.

### Creare o modificare un allenamento

1. **+** in alto a destra (o *Nuovo allenamento* dalla Home).
2. Dai un nome all'allenamento.
3. **Aggiungi esercizio**: nome, serie, ripetizioni, recupero (`1:30` o `90` secondi). Ripetizioni `0` = "max".
4. **Aggiungi dai tuoi allenamenti**: riusa un esercizio esistente. Mantiene lo stesso storico e gli stessi record. In alto c'è la **ricerca** (ignora maiuscole e accenti, cerca anche nel nome dell'allenamento); se non trovi l'esercizio, **Crea "…"** lo salva come esercizio singolo, riusabile anche senza allenamento.
5. Su ogni esercizio:
   - **…** apre le opzioni: *Esercizio a tempo* (durata in secondi), *Note*, *Tag*, *Elastici*, *Superserie con il successivo*, frecce per spostarlo.
   - **Tag**: nome fisso per l'hashtag su Telegram (es. `trazioni` → `#trazioni`); se rinomini l'esercizio, i video restano raggruppati.
   - **Elastici** (assistenza): tocca *Micro*, *Media*, *Grande* per aggiungerne uno di quella misura (fino a 3 ciascuno, poi torna a 0), es. 1 media + 2 micro.
   - **⇄** sostituisce l'esercizio con uno esistente.
   - **Cestino** lo elimina.
6. **Riordina**: tieni premuto un esercizio e trascinalo.
7. **Salva**.

Esercizi con lo stesso nome in allenamenti diversi vengono unificati automaticamente: "Panca piana" ha un unico storico ovunque compaia.

### Importare un allenamento da foto con l'AI

1. Nel form di un nuovo allenamento tocca **Importa da foto con l'AI**.
2. **Copia prompt** e incollalo in un'AI (ChatGPT, Claude, Gemini…) insieme alla foto della scheda.
3. Copia il JSON che ti risponde, incollalo nel campo e tocca **Importa**.
4. Controlla gli esercizi e salva.

### Riscaldamento

- Nella tab Allenamenti, sezione **Riscaldamenti** → **Nuovo**: si crea come un allenamento. I riscaldamenti non compaiono tra gli allenamenti né nelle schede, e "Aggiungi dai tuoi allenamenti" mostra solo i loro esercizi (negli allenamenti normali sono esclusi).
- Nel form di un allenamento, campo **Riscaldamento**: scegline uno (o *Nessuno*). Lo vedi nei dettagli dell'allenamento.
- **Inizia** su un allenamento con riscaldamento: parte prima il riscaldamento, alla fine (o con **Salta riscaldamento**) si passa da soli all'allenamento. Se lo interrompi, *Riprendi* continua il riscaldamento e poi l'allenamento.
- Il riscaldamento non finisce nello storico né nelle statistiche.
- Eliminando un riscaldamento, gli allenamenti che lo usavano restano senza.

## Sessione di allenamento

Si apre con *Inizia*. In alto: durata dell'allenamento, **✓** per salvare e terminare, **✕** per tornare alla Home lasciando l'allenamento in sospeso.

### Tab Esercizi

- Barra di avanzamento con esercizi e serie completati.
- Tocca un esercizio per renderlo quello **in corso**: vedi "Ultima volta" (data, serie × ripetizioni, peso), le note e i chip delle serie.
- **Chip delle serie**: tocca una serie per completarla (insieme a quelle prima); tocca una serie già fatta per annullarla. Ogni serie registra il peso impostato in quel momento.
- **⇄ Sostituisci**: cambia l'esercizio solo per questa sessione (es. macchina occupata). L'allenamento salvato non cambia. Riscegli l'originale per annullare.
- **Note sull'allenamento**: come è andata, dolori, sensazioni. Finiscono nello storico.

### Tab Timer

- **Recupero (countdown)**: parte dal recupero dell'esercizio. Play/pausa, reset, **+15 s**. A fine recupero il telefono vibra e compare un allarme a tutto schermo (tocca per fermarlo). Suona anche a schermo bloccato tramite notifica. Su Android 12+ al primo allenamento l'app chiede il permesso *Sveglie e promemoria*: senza, Android può ritardare l'allarme ad app chiusa.
- **Cronometro**: per esercizi a tempo o tenute.
- **Serie − / +**: conta le serie. In una **superserie**, `+` passa automaticamente all'esercizio abbinato.
- **Peso / Ripetizioni / Tenuta**: registra il valore dell'esercizio. Scegli l'unità (kg, rep, secondi); vedi ultima volta e record. L'unità resta quella scelta l'ultima volta.
- **Elastici**: per esercizi a rep o tenuta (o con elastici impostati) scegli l'assistenza usata ora; ogni serie la registra. Un record fatto con più elastici non batte uno fatto con meno.
- **Telegram**: scrive nel gruppo Telegram la descrizione della serie (esercizio, serie, rep, peso, hashtag) nella cartella di oggi e apre Telegram lì: registri e mandi il video dalla fotocamera di Telegram (vedi [Video su Telegram](#video-su-telegram)).
- **Esercizio successivo** / **Termina allenamento** in basso.

### Fine allenamento

Termina con il pulsante in basso o con **✓**. Vedi durata, serie fatte e kg sollevati; se hai battuto un record appare **"Nuovo record! 🎉"** con gli esercizi migliorati.

I progressi si salvano a ogni serie: se chiudi o l'app viene uccisa, riprendi dalla Home.

### Picture-in-Picture (Android)

Se esci dall'app durante un allenamento, compare una finestrella con esercizio, timer e serie, più una notifica fissa con il timer.

## Schede

Una scheda assegna un allenamento (o riposo) a ogni giorno della settimana.

- **+** per crearne una: nome, poi tocca ogni giorno per scegliere un allenamento, *Riposo* o *Crea allenamento*.
- **Importa scheda con l'AI**: come per gli allenamenti, ma da una foto della scheda settimanale. Crea tutti gli allenamenti e li assegna ai giorni.
- Tocca una scheda per espanderla:
  - **Usa come scheda attiva**: è quella che la Home usa per "Allenamento di oggi" e quella a cui vengono associate le sessioni.
  - **Modifica**, **Duplica**, **Elimina**.
  - **🔔 Promemoria**: per ogni giorno di allenamento attiva una notifica settimanale all'orario scelto (es. `18:30`). Suonano solo per la scheda attiva.

## Stats

- **Storico per scheda**: per ogni scheda, i giorni di allenamento e come sta andando ogni esercizio. Tocca un esercizio per il **grafico di progressione** (inizio, ultimo, record, elenco sessioni).
- **Volume settimanale**: grafico dei kg sollevati (serie × ripetizioni × peso) nelle ultime 12 settimane. Esercizi a rep o tenuta non contano.
- **Peso corporeo**: **Registra** per aggiungere una pesata; grafico dell'andamento e ultime pesate (cestino per eliminarle).
- **Storico generale**: calendario mensile, scorri o usa le frecce per cambiare mese. Tocca un giorno colorato per la **giornata**:
  - esercizi fatti con la variazione rispetto alla volta prima;
  - **matita** per correggere un valore sbagliato;
  - **video** della sessione: collegali dalla galleria o con un link Google Foto; se Telegram è collegato, **Video su Telegram** apre la cartella di quel giorno;
  - **cestino** per eliminare la sessione (grafici e record si ricalcolano).

## Backup e ripristino

Home → Impostazioni → Backup dati. Salva allenamenti, schede, storico, peso corporeo e scheda attiva (non i colori né la sessione in corso).

- **Salva backup su file**: crea un `.json` e apre la condivisione (Drive, email, WhatsApp…).
- **Ripristina da file**: scegli il `.json`. **Sostituisce** tutti i dati attuali.
- **Copia backup / Ripristina dagli appunti**: stessa cosa ma come testo.

Il backup viene validato per intero prima di scrivere: un file sbagliato non lascia i dati a metà.

> Fai un backup prima di disinstallare l'app: i dati sono solo sul telefono.

### Backup su Google Drive

Impostazioni → **Backup su Google Drive**: **Collega account Google**, poi **Esegui backup ora** o **Ripristina da Google Drive** (sostituisce i dati attuali). Il backup è un unico file `gymapp-backup.json` nella cartella nascosta dell'app su Drive (non compare tra i tuoi file e l'app non vede il resto del Drive). Una volta collegato, il backup parte da solo ogni volta che l'app va in background (solo se i dati sono cambiati). Collegando l'account su un telefono nuovo, se su Drive c'è già un backup l'app propone di ripristinarlo. Non funziona in Expo Go.

Configurazione (una volta sola):

1. [Google Cloud Console](https://console.cloud.google.com/): crea un progetto e abilita la **Google Drive API**.
2. **Schermata consenso OAuth**: tipo *Esterno*, aggiungi lo scope `.../auth/drive.appdata` e il tuo account tra gli utenti di test.
3. **Credenziali → Crea ID client OAuth**:
   - *Android*: package `com.gpicchio.GymApp` + SHA-1 del keystore EAS, che trovi con `eas credentials -p android` (profilo della build → *Keystore*). Uno per ogni keystore che usi (development / preview).
   - *Applicazione web*: il suo ID è il `webClientId`.
   - *iOS* (solo se compili per iPhone): bundle id `com.gpicchio.GymApp`.
4. Crea `.env` nella root:
   ```
   EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=xxxx.apps.googleusercontent.com
   EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=yyyy.apps.googleusercontent.com   # solo iOS
   ```
   Per le build EAS (preview), aggiungi le stesse variabili con `eas env:create` o in `eas.json`.
5. Solo iOS: in `app.json`, plugin `@react-native-google-signin/google-signin`, sostituisci `iosUrlScheme` con l'ID client iOS al contrario (`com.googleusercontent.apps.yyyy`).
6. Serve una **nuova development build** (`eas build --profile development`): il modulo nativo di Google Sign-In non c'è in quelle vecchie.

### Video su Telegram

Ognuno collega il **suo** bot e il **suo** gruppo: il token resta sul telefono. Nel gruppo ogni giorno di allenamento diventa un *topic* (una "cartella") chiamato tipo `07/12/26 · Push`, con colore fisso per allenamento.

Configurazione (Impostazioni → **Telegram**):

1. Su Telegram apri **@BotFather**, scrivi `/newbot`, scegli un nome e copia il token.
2. Crea un gruppo solo per te e attiva i **Topic** dalle impostazioni del gruppo.
3. Incolla il token nell'app, tocca **Aggiungi il bot al gruppo** e scegli il gruppo: il bot entra come amministratore con i permessi per creare topic e fissare messaggi.
4. Tocca **Collega**.

Uso:

- In sessione, tab Timer → **Telegram**: vedi [Tab Timer](#tab-timer).
- A fine allenamento il **riepilogo** (durata, serie, volume, esercizi con hashtag e note) viene inviato e fissato in cima alla cartella del giorno.
- **Crea giornate dallo storico**: crea le cartelle per i giorni passati che non ce l'hanno, con riepilogo e video collegati (quelli della galleria vengono caricati, max 50 MB l'uno; i link Google Foto inviati come link). Rilanciandolo salta i giorni già fatti.
- **Scollega** dimentica bot e gruppo (su Telegram non cancella niente).

---

## Sviluppo

```bash
npm install
npx expo start       # Metro
npm run android      # build e avvio su Android
npm run lint
```

Promemoria, allarme di recupero a schermo bloccato e Picture-in-Picture **non funzionano in Expo Go**: serve una development build (`eas build --profile development`). APK installabile: `eas build --profile preview --platform android`.

Build locale senza EAS (WSL con JDK 17 e Android SDK, vedi `~/setup-android.sh`):

```bash
npx expo prebuild -p android --clean --no-install
cd android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
# APK: android/app/build/outputs/apk/release/app-release.apk (firmato con la chiave di debug del template)
```

In modalità sviluppo, Impostazioni → Backup dati ha **Carica dati demo**: un mese di allenamenti finti su una scheda Push/Pull/Gambe (tutto con prefisso `demo_`, non tocca i dati reali).

Struttura:

- `app/` – schermate (expo-router): `(tabs)/` i 4 tab, `workouts/` form e sessione, `weekly-plans/` schede, storico, grafici.
- `components/` – form, picker, grafici, componenti della sessione.
- `context/` – stato e salvataggio (AsyncStorage): allenamenti, schede, storico, tema.
- `lib/` – backup (file, Google Drive), Telegram, notifiche, statistiche, ricerca esercizi, dati demo.
- `modules/workout-pip/` – modulo nativo Android per il Picture-in-Picture.
