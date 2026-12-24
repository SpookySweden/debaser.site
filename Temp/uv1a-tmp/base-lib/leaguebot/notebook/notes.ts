/**
 * LEAGUEBOT 20 (SPEC-leaguebot-20.md, push 4, feature 13): the MATCHUP NOTEBOOK. The visitor's own short note against
 * an enemy champion ("respect level 6"), one note a champion. Kept in this browser only (no database: the coordinator's
 * condition 1), as a list under one key on the `riot-id-store.ts` pattern: everything read back goes through one door
 * (`parseNotes`), so a corrupt, hand-edited or older-shaped value is dropped, never drawn. The mock site keeps its own
 * notebook. `notesAsText` is the whole notebook as plain text for the copy key.
 */

/** A note is short on purpose: one thing to remember in champion select. */
export const NOTE_LENGTH = 280;
/** More than there are champions, so nothing is ever dropped in practice; a guard against a runaway value. */
export const NOTES_KEPT = 300;

export type MatchupNote = { championId: number; text: string; savedAt: number };

const REAL_KEY = 'debaser.leaguebot.notes.v1';
const MOCK_KEY = 'debaser.leaguebot.notes.mock.v1';

export const notesKey = (source: 'mock' | 'supabase') => (source === 'mock' ? MOCK_KEY : REAL_KEY);

/** A note as it is kept: line breaks and runs of spaces become one space, trimmed, at most NOTE_LENGTH characters. */
export function cleanNote(text: unknown): string {
  return typeof text === 'string' ? text.replace(/\s+/g, ' ').trim().slice(0, NOTE_LENGTH) : '';
}

const wholeNumber = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value > 0;

export function parseNote(value: unknown): MatchupNote | null {
  if (typeof value !== 'object' || value === null) return null;
  const { championId, text, savedAt } = value as Record<string, unknown>;
  const clean = cleanNote(text);
  if (!wholeNumber(championId) || clean === '') return null;
  return { championId, text: clean, savedAt: typeof savedAt === 'number' && Number.isFinite(savedAt) ? savedAt : 0 };
}

/** The stored list: anything that isn't a list is nothing; a bad entry is dropped; one note a champion (the newest). */
export function parseNotes(value: unknown): MatchupNote[] {
  if (!Array.isArray(value)) return [];
  const byChampion = new Map<number, MatchupNote>();
  for (const entry of value) {
    const note = parseNote(entry);
    if (!note) continue;
    const kept = byChampion.get(note.championId);
    if (!kept || note.savedAt >= kept.savedAt) byChampion.set(note.championId, note);
  }
  return [...byChampion.values()].sort((a, b) => b.savedAt - a.savedAt || a.championId - b.championId).slice(0, NOTES_KEPT);
}

/** The part of the browser's storage the notebook needs (so a check can hand it a plain object). */
export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export type Notebook = {
  /** Newest first. */
  list(): MatchupNote[];
  /** The note against one champion, or null. */
  get(championId: number): MatchupNote | null;
  /** Writes the note against that champion, replacing the one there. False for an empty note or when storage refuses. */
  save(championId: number, text: string, now?: number): boolean;
  remove(championId: number): boolean;
};

export function createNotebook(storage: StorageLike, key: string): Notebook {
  const read = (): MatchupNote[] => {
    try {
      const raw = storage.getItem(key);
      return raw === null ? [] : parseNotes(JSON.parse(raw));
    } catch {
      return [];
    }
  };
  const write = (notes: MatchupNote[]): boolean => {
    try {
      storage.setItem(key, JSON.stringify(notes.slice(0, NOTES_KEPT)));
      return true;
    } catch {
      return false;
    }
  };
  return {
    list: read,
    get: (championId) => read().find((note) => note.championId === championId) ?? null,
    save(championId, text, now = Date.now()) {
      const clean = parseNote({ championId, text, savedAt: now });
      if (clean === null) return false;
      return write([clean, ...read().filter((note) => note.championId !== championId)]);
    },
    remove(championId) {
      const all = read();
      const rest = all.filter((note) => note.championId !== championId);
      return rest.length === all.length ? false : write(rest);
    },
  };
}

/** The whole notebook as plain text, champions by name: for the copy key. */
export function notesAsText(notes: readonly MatchupNote[], nameOf: (championId: number) => string): string {
  if (notes.length === 0) return 'MATCHUP NOTEBOOK: no notes yet.';
  const lines = [...notes].map((note) => ({ name: nameOf(note.championId), text: note.text })).sort((a, b) => a.name.localeCompare(b.name));
  return [`MATCHUP NOTEBOOK (${notes.length} ${notes.length === 1 ? 'note' : 'notes'})`, ...lines.map((line) => `AGAINST ${line.name.toUpperCase()}: ${line.text}`)].join('\n');
}

/** How many characters are left, in words, for the box under the note. */
export function roomLeft(text: string): string {
  const left = NOTE_LENGTH - text.replace(/\s+/g, ' ').trim().length;
  return left >= 0 ? `${left} OF ${NOTE_LENGTH} LETTERS LEFT` : `${-left} LETTERS OVER: THE END WILL BE CUT OFF`;
}
