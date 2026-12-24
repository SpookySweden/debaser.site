/**
 * The shape of a saved deck and the one door every repository shares (SPEC-cardbot.md, "Data stored"). Kept apart from
 * cardbot-repository.ts so the mock and Supabase doors don't import the file that imports them.
 */
import type { CardLogEntry, MatchRecord } from './hearthstone/match-record';

export type { CardLogEntry, MatchRecord, MatchResult } from './hearthstone/match-record';

export type CardGame = 'hearthstone';

export type SavedDeck = {
  id: string;
  game: CardGame;
  name: string;
  code: string;
  /** HearthstoneJSON's class string (MAGE, DEMONHUNTER...), from the deck's hero; null when unknown at save time. */
  heroClass: string | null;
  format: string;
  addedAt: string;
  changedAt: string;
};

export type NewDeck = { name: string; code: string; heroClass: string | null; format: string };

export type Saved<T> = { ok: true; value: T } | { ok: false; why: string };

/** A finished match to keep (push 4): the reader's row plus the saved deck it was played with, if any. */
export type NewMatch = MatchRecord & { deckId: string | null };

/** A kept match as HISTORY lists it: everything but the card list, with its deck's name (a put-away deck keeps its name). */
export type SavedMatch = Omit<MatchRecord, 'cardLog'> & { id: string; deckId: string | null; deckName: string | null };

/** One match opened: the list row plus its cards. */
export type OpenedMatch = SavedMatch & { cardLog: CardLogEntry[] };

/** One match's card list on its own, for STATS. */
export type MatchCards = { id: string; cardLog: CardLogEntry[] };

export type CardbotRepository = {
  /** Can decks be saved here at all (false until the tables exist on the live database). */
  savingOn: boolean;
  listDecks(userId: string): Promise<Saved<SavedDeck[]>>;
  saveDeck(userId: string, deck: NewDeck): Promise<Saved<SavedDeck>>;
  renameDeck(userId: string, id: string, name: string): Promise<Saved<SavedDeck>>;
  /** Put away: the deck leaves the list (kept, not deleted, so a later match can still name it). */
  putAwayDeck(userId: string, id: string): Promise<Saved<true>>;
  /** Are finished matches kept here (push 4; off on the live site until Luke's OK). */
  matchesOn: boolean;
  /** Keeps a finished match once: the same key again answers 'already'. */
  saveMatch(userId: string, match: NewMatch): Promise<Saved<'saved' | 'already'>>;
  /** Your kept matches, newest first, at most `limit` (MATCHES_LISTED for HISTORY, MATCHES_COUNTED for STATS). */
  listMatches(userId: string, limit?: number): Promise<Saved<SavedMatch[]>>;
  openMatch(userId: string, id: string): Promise<Saved<OpenedMatch>>;
  /** The card lists of the matches played with one deck, newest first, at most MATCH_CARDS_READ (STATS' best and worst cards). */
  listMatchCards(userId: string, deckId: string): Promise<Saved<MatchCards[]>>;
};

export const DECK_NAME_MAX = 60;
export const DECKS_MAX = 200;
/** HISTORY lists the newest this many; the mock keeps the newest MATCHES_KEPT. */
export const MATCHES_LISTED = 200;
export const MATCHES_KEPT = 500;
/** STATS counts the newest this many (the database hands over 1000 rows at most), and reads the cards of this many of a deck's. */
export const MATCHES_COUNTED = 1000;
export const MATCH_CARDS_READ = 300;

export function cleanDeckName(name: string): string {
  return name.replace(/\s+/g, ' ').trim().slice(0, DECK_NAME_MAX);
}
