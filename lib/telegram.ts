import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, Linking } from 'react-native';
import type { SessionLog } from './stats';
import { summaryText, topicColor, topicName } from './telegramText';

// Each user links their own bot + their own group with Topics on: one topic per day = one "folder" per day.
// The token stays on that user's phone, so sharing the app shares no secret.
const CONFIG_KEY = '@gym_app_tg'; // { token, chat, title }
const TOPICS_KEY = '@gym_app_tg_topics'; // { 'YYYY-MM-DD': message_thread_id }
type Config = { token: string; chat: string; title: string };
type WorkoutRef = { id: string; title: string };

const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const readTopics = async (): Promise<Record<string, number>> => JSON.parse((await AsyncStorage.getItem(TOPICS_KEY)) ?? '{}');
const topicLink = (chat: string, id: number) => `https://t.me/c/${chat.replace(/^-100/, '')}/${id}`;

export const getTelegram = async (): Promise<Config | null> => JSON.parse((await AsyncStorage.getItem(CONFIG_KEY)) ?? 'null');
export const disconnectTelegram = () => AsyncStorage.multiRemove([CONFIG_KEY, TOPICS_KEY]);

async function api(token: string, method: string, body: object = {}): Promise<any> {
  const form = body instanceof FormData;
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: form ? undefined : { 'Content-Type': 'application/json' },
    body: form ? body : JSON.stringify(body),
  });
  const json = await res.json();
  // bulk sync hits the flood limit (~20 msg/min per group): wait as long as Telegram asks, then retry
  const wait = json.parameters?.retry_after;
  if (!json.ok && wait) return new Promise(r => setTimeout(r, wait * 1000)).then(() => api(token, method, body));
  if (!json.ok) throw new Error(json.description ?? `Telegram ${method} failed`);
  return json.result;
}

const getMe = (token: string) => api(token, 'getMe').catch(() => { throw new Error('Token non valido. Copialo di nuovo da @BotFather.'); });

/** Opens Telegram's "add bot to group" picker with the admin rights the app needs already ticked. */
export async function addBotToGroup(token: string) {
  const { username } = await getMe(token.trim());
  await Linking.openURL(`https://t.me/${username}?startgroup=gym&admin=manage_topics+pin_messages`);
}

/** Validates the token and finds the Topics group the bot was added to, from the bot's recent updates. */
export async function connectTelegram(token: string): Promise<Config> {
  token = token.trim();
  const me = await getMe(token);
  const updates: any[] = await api(token, 'getUpdates');
  // enabling Topics turns a group into a supergroup with a new id, hence migrate_to_chat_id
  const ids = [...new Set(updates.flatMap(u => [u.my_chat_member?.chat?.id, u.message?.chat?.id, u.message?.migrate_to_chat_id]).filter(Boolean))].reverse();
  for (const id of ids) {
    const chat = await api(token, 'getChat', { chat_id: id }).catch(() => null);
    if (chat?.is_forum) {
      const member = await api(token, 'getChatMember', { chat_id: chat.id, user_id: me.id });
      if (!member.can_manage_topics) throw new Error(`Il bot è nel gruppo "${chat.title}" ma non è amministratore con il permesso "Gestisci topic". Usa "Aggiungi il bot al gruppo" e riprova.`);
      const cfg = { token, chat: String(chat.id), title: chat.title };
      await AsyncStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
      await AsyncStorage.removeItem(TOPICS_KEY); // topics of a previous group are not valid here
      return cfg;
    }
  }
  throw new Error('Non trovo il gruppo. Controlla che abbia i Topic attivi, poi togli e riaggiungi il bot come admin e riprova.');
}

// debug only: pretend today is another day to test the day folders; resets when the app restarts
let dayOffset = 0;
export const shiftDebugDay = (n: number) => { dayOffset += n; };
export const telegramToday = () => { const d = new Date(); d.setDate(d.getDate() + dayOffset); return d; };

const creating: Record<string, Promise<number>> = {}; // two taps in a row must not open two topics for the same day
async function topicFor({ token, chat }: Config, day: string, workout: WorkoutRef) {
  const id = (await readTopics())[day];
  if (id) return id;
  creating[day] ??= (async () => {
    // named and colored after the day's first workout
    const { message_thread_id } = await api(token, 'createForumTopic', { chat_id: chat, name: topicName(day, workout.title), icon_color: topicColor(workout.id) });
    await AsyncStorage.setItem(TOPICS_KEY, JSON.stringify({ ...(await readTopics()), [day]: message_thread_id }));
    return message_thread_id as number;
  })().finally(() => { delete creating[day]; });
  return creating[day];
}

/** Posts the exercise setup in today's topic, then opens that topic so the next thing sent there is the video. */
export async function recordOnTelegram(setup: string, workout: WorkoutRef) {
  const cfg = await getTelegram();
  if (!cfg) return Alert.alert('Telegram non collegato', 'Collega il tuo bot da Impostazioni → Video su Telegram.');
  try {
    const id = await topicFor(cfg, dayKey(telegramToday()), workout);
    await api(cfg.token, 'sendMessage', { chat_id: cfg.chat, message_thread_id: id, text: setup });
    await Linking.openURL(topicLink(cfg.chat, id));
  } catch (e: any) {
    Alert.alert('Telegram', `Impossibile aprire la chat del giorno: ${e.message}`);
  }
}

async function postRecap(cfg: Config, topic: number, log: SessionLog, tags: Record<string, string | undefined>) {
  const msg = await api(cfg.token, 'sendMessage', { chat_id: cfg.chat, message_thread_id: topic, text: summaryText(log, tags) });
  // pinning needs the "pin messages" right: without it the recap is still posted
  await api(cfg.token, 'pinChatMessage', { chat_id: cfg.chat, message_id: msg.message_id, disable_notification: true }).catch(() => {});
}

/**
 * Creates the day folders for history sessions whose day has none yet (oldest first): pinned recap, then the
 * session's videos (gallery files uploaded, Google Photos links posted). Re-running skips days already done.
 */
export async function syncHistory(logs: SessionLog[], tags: Record<string, string | undefined>, onProgress?: (done: number, total: number) => void) {
  const cfg = await getTelegram();
  if (!cfg) throw new Error('Telegram non collegato.');
  const known = await readTopics();
  const todo = [...logs].reverse().filter(l => !known[dayKey(new Date(l.date))]); // logs are stored newest first
  let failed = 0;
  for (const [i, log] of todo.entries()) {
    const day = dayKey(new Date(log.date));
    const topic = await topicFor(cfg, day, { id: log.workoutId, title: log.title });
    await postRecap(cfg, topic, log, tags);
    for (const v of log.videos ?? []) {
      try {
        if (v.assetId) {
          const form = new FormData();
          form.append('chat_id', cfg.chat);
          form.append('message_thread_id', String(topic));
          // shortcut: bots can upload up to 50 MB, bigger videos count as failed -> send a link or compress if it matters
          form.append('video', { uri: v.uri, name: 'video.mp4', type: 'video/mp4' } as any);
          await api(cfg.token, 'sendVideo', form);
        } else await api(cfg.token, 'sendMessage', { chat_id: cfg.chat, message_thread_id: topic, text: `🎥 ${v.uri}` });
      } catch {
        failed++;
      }
    }
    onProgress?.(i + 1, todo.length);
  }
  return { sessions: todo.length, failed };
}

/** Posts the session recap in today's folder and pins it, so the folder opens on it. No-op when Telegram is not linked. */
export async function postSummary(log: SessionLog, tags: Record<string, string | undefined>) {
  const cfg = await getTelegram();
  if (!cfg) return;
  try {
    await postRecap(cfg, await topicFor(cfg, dayKey(telegramToday()), { id: log.workoutId, title: log.title }), log, tags);
  } catch (e: any) {
    Alert.alert('Telegram', `Riepilogo non inviato: ${e.message}. L'allenamento è comunque salvato.`);
  }
}

/** t.me link to the day's topic, or null if nothing was filmed that day. */
export async function dayLink(date: Date) {
  const [cfg, topics] = await Promise.all([getTelegram(), readTopics()]);
  const id = topics[dayKey(date)];
  return cfg && id ? topicLink(cfg.chat, id) : null;
}
