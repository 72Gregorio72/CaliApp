import { TurboModuleRegistry } from 'react-native';
import { exportBackup, importBackup } from './backup';

const FILE_NAME = 'gymapp-backup.json';
const API = 'https://www.googleapis.com/drive/v3/files';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';

let configured = false;
/** False in Expo Go or a build made before the dep was added: the native module isn't there. */
export const googleAvailable = () => TurboModuleRegistry.get('RNGoogleSignin') != null;
// loaded on use, and only after checking the native module: requiring it without one throws (red box in dev, even when caught)
function lib() {
  if (!googleAvailable()) throw new Error('Il collegamento a Google non funziona in Expo Go: serve la development build dell’app.');
  const m: typeof import('@react-native-google-signin/google-signin') = require('@react-native-google-signin/google-signin');
  if (!configured) {
    const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
    if (!webClientId) throw new Error('Manca EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: configura il client OAuth (vedi README, "Backup su Google Drive").');
    m.GoogleSignin.configure({ webClientId, iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID, scopes: ['https://www.googleapis.com/auth/drive.appdata'] });
    configured = true;
  }
  return m;
}

/** Signed-in email, restoring a previous session silently; null if not connected. */
export async function currentUser() {
  const { GoogleSignin } = lib();
  if (GoogleSignin.getCurrentUser()) return GoogleSignin.getCurrentUser()!.user.email;
  if (!GoogleSignin.hasPreviousSignIn()) return null;
  const r = await GoogleSignin.signInSilently();
  return r.type === 'success' ? r.data.user.email : null;
}

/** Opens the Google account picker. null = cancelled by the user. */
export async function signIn() {
  const { GoogleSignin } = lib();
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const r = await GoogleSignin.signIn();
  return r.type === 'success' ? r.data.user.email : null;
}

export async function signOut() {
  await lib().GoogleSignin.signOut();
}

async function drive(url: string, init: RequestInit = {}, retry = true): Promise<Response> {
  const { GoogleSignin } = lib();
  const { accessToken } = await GoogleSignin.getTokens();
  const res = await fetch(url, { ...init, headers: { ...init.headers, Authorization: `Bearer ${accessToken}` } });
  // Android caches the token past its expiry: drop it and try once more
  if (res.status === 401 && retry) {
    await GoogleSignin.clearCachedAccessToken(accessToken);
    return drive(url, init, false);
  }
  if (!res.ok) throw new Error(`Google Drive ha risposto ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res;
}

async function findFile(): Promise<{ id: string; modifiedTime: string } | null> {
  const q = encodeURIComponent(`name='${FILE_NAME}'`);
  const r = await drive(`${API}?spaces=appDataFolder&q=${q}&fields=files(id,modifiedTime)&orderBy=modifiedTime desc`);
  return (await r.json()).files?.[0] ?? null;
}

/** ISO date of the backup on Drive, null if there is none. */
export async function getBackupInfo() {
  return (await findFile())?.modifiedTime ?? null;
}

let lastUploaded: string | null = null; // content of the last upload this run, so unchanged data isn't re-sent

/** Creates the backup file in the hidden app folder, or overwrites it. Returns its new modifiedTime. */
export async function uploadBackup(): Promise<string> {
  const [existing, body] = await Promise.all([findFile(), exportBackup()]);
  lastUploaded = body;
  const boundary = 'gymapp' + Date.now();
  const meta = existing ? {} : { name: FILE_NAME, parents: ['appDataFolder'] };
  const multipart = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${boundary}--`;
  const r = await drive(`${UPLOAD}${existing ? '/' + existing.id : ''}?uploadType=multipart&fields=modifiedTime`, {
    method: existing ? 'PATCH' : 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body: multipart,
  });
  return (await r.json()).modifiedTime;
}

/** Silent backup (app going to background): only when connected and the data changed since the last upload. */
export async function autoBackup() {
  if (!googleAvailable() || !process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID) return;
  if (!(await currentUser())) return;
  if ((await exportBackup()) !== lastUploaded) await uploadBackup();
}

/** Downloads the backup and restores it (validated by importBackup). false = no backup on Drive. */
export async function downloadAndRestore() {
  const file = await findFile();
  if (!file) return false;
  await importBackup(await (await drive(`${API}/${file.id}?alt=media`)).text());
  return true;
}
