/** Case/accent-insensitive form used for every comparison. */
export const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/**
 * Lower is better, undefined = no match. Every query word must appear in the name or a workout title.
 * 0 name starts with the query, 1 every word starts a word of the name, 2 name contains every word, 3 only workout titles match.
 */
export function rank(name: string, from: string[], query: string): number | undefined {
  const words = norm(query).split(/\s+/).filter(Boolean);
  if (!words.length) return 0;
  const n = norm(name);
  const hay = [n, ...from.map(norm)];
  if (!words.every(w => hay.some(h => h.includes(w)))) return undefined;
  if (n.startsWith(words.join(' '))) return 0;
  const nameWords = n.split(/[^a-z0-9]+/);
  if (words.every(w => nameWords.some(t => t.startsWith(w)))) return 1;
  if (words.every(w => n.includes(w))) return 2;
  return 3;
}

/** Matching entries, best rank first, then alphabetical. */
export function search<T extends { ex: { name: string }; from: string[] }>(entries: T[], query: string): T[] {
  return entries
    .map(e => ({ e, r: rank(e.ex.name, e.from, query) }))
    .filter((x): x is { e: T; r: number } => x.r !== undefined)
    .sort((a, b) => a.r - b.r || a.e.ex.name.localeCompare(b.e.ex.name, 'it'))
    .map(x => x.e);
}
