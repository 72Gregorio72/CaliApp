// Text and naming for the Telegram day folders (no React Native imports: lib/telegramText.check.mjs runs them in plain node).
import { norm } from './exerciseSearch.ts';
import { fmtVal, fmtVolume, unitOf, volume, type SessionLog } from './stats.ts';

/** Exercise tag (or name when untagged) -> "#trazionizavorrate". Telegram hashtags: letters, digits, underscore. */
export const hashtag = (tagOrName: string) => {
  const h = norm(tagOrName).replace(/[^\p{L}\p{N}_]/gu, '');
  return h ? `#${/^\d+$/.test(h) ? `_${h}` : h}` : ''; // an all-digit hashtag is not clickable
};

const dmy = (day: string) => { const [y, m, d] = day.split('-'); return `${d}/${m}/${y.slice(2)}`; };
/** 'YYYY-MM-DD' + workout title -> "07/12/26 · Push" (Telegram caps topic names at 128 chars). */
export const topicName = (day: string, title?: string) => (title ? `${dmy(day)} · ${title}` : dmy(day)).slice(0, 128);

// the only icon colors Telegram accepts for topics
const COLORS = [0x6fb9f0, 0xffd67e, 0xcb86db, 0x8eee98, 0xff93b2, 0xfb6f5f];
/** Same workout -> same topic color, every time. */
export const topicColor = (workoutId: string) => COLORS[[...workoutId].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 0) % COLORS.length];

const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
/** End-of-session recap posted (and pinned) in the day's folder. */
export function summaryText(log: SessionLog, tags: Record<string, string | undefined>) {
  const kg = Math.round(volume(log));
  return [
    `📋 ${log.title}`,
    `⏱ ${clock(log.durationSec)} · ${log.exercises.reduce((n, e) => n + e.setsDone, 0)} serie${kg ? ` · ${fmtVolume(kg)}` : ''}`,
    '',
    ...log.exercises.map(e => {
      const val = e.sets?.length ? e.sets.map(v => fmtVal(v, unitOf(e))).join(' / ') : e.weightKg ? fmtVal(e.weightKg, unitOf(e)) : '';
      return `• ${e.name}: ${e.setsDone}×${e.reps || 'max'}${val ? ` · ${val}` : ''} ${hashtag(tags[e.exerciseId] || e.name)}`.trim();
    }),
    ...(log.note ? ['', `📝 ${log.note}`] : []),
  ].join('\n');
}
