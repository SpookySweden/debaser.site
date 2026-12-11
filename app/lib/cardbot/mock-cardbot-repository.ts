/**
 * CARDBOT's mock door (SPEC-cardbot.md): saved decks for the mock accounts, in this browser's storage (one list per
 * account), so local dev and the checks never touch a database. A Node check passes its own storage.
 */
import {
  cleanDeckName,
  DECKS_MAX,
  MATCHES_KEPT,
  MATCH_CARDS_READ,
  MATCHES_LISTED,
  type CardbotRepository,
  type NewDeck,
  type NewMatch,
  type OpenedMatch,
  type Saved,
  type SavedDeck,
  type SavedMatch,
} from './deck-shape';

type Shelf = { decks: (SavedDeck & { putAwayAt?: string | null })[] };
type KeptMatch = NewMatch & { id: string };

const matchesKey = (userId: string) => `debaser.cardbot.mock-matches.${userId}`;

export type KeyValue = { getItem(key: string): string | null; setItem(key: string, value: string): void };

const keyFor = (userId: string) => `debaser.cardbot.mock-decks.${userId}`;

function browserStorage(): KeyValue | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

function readShelf(storage: KeyValue, userId: string): Shelf {
  try {
    const parsed = JSON.parse(storage.getItem(keyFor(userId)) ?? '{"decks":[]}') as Shelf;
    return Array.isArray(parsed.decks) ? parsed : { decks: [] };
  } catch {
    return { decks: [] };
  }
}

function writeShelf(storage: KeyValue, userId: string, shelf: Shelf): boolean {
  try {
    storage.setItem(keyFor(userId), JSON.stringify(shelf));
    return true;
  } catch {
    return false;
  }
}

const strip = (kept: SavedDeck & { putAwayAt?: string | null }): SavedDeck => ({
  id: kept.id,
  game: kept.game,
  name: kept.name,
  code: kept.code,
  heroClass: kept.heroClass,
  format: kept.format,
  addedAt: kept.addedAt,
  changedAt: kept.changedAt,
});

function readMatches(storage: KeyValue, userId: string): KeptMatch[] {
  try {
    const parsed = JSON.parse(storage.getItem(matchesKey(userId)) ?? '[]') as KeptMatch[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** The list row: the card list left out, the deck's name looked up on the shelf (a put-away deck keeps its name). */
function listRow(kept: KeptMatch, shelf: Shelf): SavedMatch {
  return {
    id: kept.id,
    matchKey: kept.matchKey,
    startedAt: kept.startedAt,
    lengthSeconds: kept.lengthSeconds,
    myClass: kept.myClass,
    opponentClass: kept.opponentClass,
    playOrder: kept.playOrder,
    result: kept.result,
    gameType: kept.gameType,
    formatType: kept.formatType,
    turns: kept.turns,
    deckId: kept.deckId,
    deckName: kept.deckId ? (shelf.decks.find((d) => d.id === kept.deckId)?.name ?? null) : null,
  };
}

export function createMockCardbotRepository(given?: KeyValue, now: () => Date = () => new Date()): CardbotRepository {
  const storage = () => given ?? browserStorage();
  const noStore: Saved<never> = { ok: false, why: "THIS BROWSER WON'T KEEP ANYTHING (STORAGE IS OFF OR FULL)." };
  return {
    savingOn: true,
    async listDecks(userId) {
      const s = storage();
      if (!s) return noStore;
      const decks = readShelf(s, userId).decks.filter((d) => !d.putAwayAt).map(strip);
      decks.sort((a, b) => b.changedAt.localeCompare(a.changedAt));
      return { ok: true, value: decks };
    },
    async saveDeck(userId, deck: NewDeck) {
      const s = storage();
      if (!s) return noStore;
      const name = cleanDeckName(deck.name);
      if (!name) return { ok: false, why: 'GIVE THE DECK A NAME FIRST.' };
      const shelf = readShelf(s, userId);
      if (shelf.decks.filter((d) => !d.putAwayAt).length >= DECKS_MAX) return { ok: false, why: `${DECKS_MAX} DECKS IS THE MOST: PUT ONE AWAY FIRST.` };
      const at = now().toISOString();
      const saved: SavedDeck = {
        id: `mock-${at}-${Math.random().toString(36).slice(2, 8)}`,
        game: 'hearthstone',
        name,
        code: deck.code,
        heroClass: deck.heroClass,
        format: deck.format,
        addedAt: at,
        changedAt: at,
      };
      shelf.decks.push(saved);
      return writeShelf(s, userId, shelf) ? { ok: true, value: saved } : noStore;
    },
    async renameDeck(userId, id, newName) {
      const s = storage();
      if (!s) return noStore;
      const name = cleanDeckName(newName);
      if (!name) return { ok: false, why: 'GIVE THE DECK A NAME FIRST.' };
      const shelf = readShelf(s, userId);
      const deck = shelf.decks.find((d) => d.id === id && !d.putAwayAt);
      if (!deck) return { ok: false, why: 'THAT DECK IS GONE.' };
      deck.name = name;
      deck.changedAt = now().toISOString();
      return writeShelf(s, userId, shelf) ? { ok: true, value: strip(deck) } : noStore;
    },
    async putAwayDeck(userId, id) {
      const s = storage();
      if (!s) return noStore;
      const shelf = readShelf(s, userId);
      const deck = shelf.decks.find((d) => d.id === id && !d.putAwayAt);
      if (!deck) return { ok: false, why: 'THAT DECK IS GONE.' };
      deck.putAwayAt = now().toISOString();
      return writeShelf(s, userId, shelf) ? { ok: true, value: true } : noStore;
    },
    matchesOn: true,
    async saveMatch(userId, match: NewMatch) {
      const s = storage();
      if (!s) return noStore;
      const kept = readMatches(s, userId);
      if (kept.some((m) => m.matchKey === match.matchKey)) return { ok: true, value: 'already' };
      // A deck that isn't one of this account's own is refused, as the table's rule does.
      if (match.deckId !== null && !readShelf(s, userId).decks.some((d) => d.id === match.deckId)) return { ok: false, why: "THAT DECK ISN'T ONE OF YOURS." };
      kept.push({ ...match, id: `mock-match-${match.matchKey}` });
      kept.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
      try {
        s.setItem(matchesKey(userId), JSON.stringify(kept.slice(0, MATCHES_KEPT)));
      } catch {
        return noStore;
      }
      return { ok: true, value: 'saved' };
    },
    async listMatches(userId, limit = MATCHES_LISTED) {
      const s = storage();
      if (!s) return noStore;
      const shelf = readShelf(s, userId);
      const kept = readMatches(s, userId);
      kept.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
      return { ok: true, value: kept.slice(0, limit).map((m) => listRow(m, shelf)) };
    },
    async listMatchCards(userId, deckId) {
      const s = storage();
      if (!s) return noStore;
      const kept = readMatches(s, userId).filter((m) => m.deckId === deckId);
      kept.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
      return { ok: true, value: kept.slice(0, MATCH_CARDS_READ).map((m) => ({ id: m.id, cardLog: m.cardLog })) };
    },
    async openMatch(userId, id) {
      const s = storage();
      if (!s) return noStore;
      const kept = readMatches(s, userId).find((m) => m.id === id);
      if (!kept) return { ok: false, why: 'THAT MATCH IS GONE.' };
      const opened: OpenedMatch = { ...listRow(kept, readShelf(s, userId)), cardLog: kept.cardLog };
      return { ok: true, value: opened };
    },
  };
}
