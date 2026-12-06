/**
 * The shape of a saved deck and the one door every repository shares (SPEC-cardbot.md, "Data stored"). Kept apart from
 * cardbot-repository.ts so the mock and Supabase doors don't import the file that imports them.
 */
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

export type CardbotRepository = {
  /** Can decks be saved here at all (false until the tables exist on the live database). */
  savingOn: boolean;
  listDecks(userId: string): Promise<Saved<SavedDeck[]>>;
  saveDeck(userId: string, deck: NewDeck): Promise<Saved<SavedDeck>>;
  renameDeck(userId: string, id: string, name: string): Promise<Saved<SavedDeck>>;
  /** Put away: the deck leaves the list (kept, not deleted, so a later match can still name it). */
  putAwayDeck(userId: string, id: string): Promise<Saved<true>>;
};

export const DECK_NAME_MAX = 60;
export const DECKS_MAX = 200;

export function cleanDeckName(name: string): string {
  return name.replace(/\s+/g, ' ').trim().slice(0, DECK_NAME_MAX);
}
