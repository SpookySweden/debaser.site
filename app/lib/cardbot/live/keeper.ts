/**
 * Keeping a finished match (SPEC-cardbot.md, push 4: "A finished match appears in HISTORY by itself"). The reader names
 * each match it sees finish (`reader.ts`, `live.ts`); the page hands each one here once, with who is signed in, the card
 * facts and the deck picked in DECKS, and gets back the line LIVE shows under the match. Pure apart from the repository,
 * so the checks run it in Node with the mock repository and a fake Supabase.
 */
import type { CardbotRepository } from '../deck-shape';
import type { CardIndex } from '../hearthstone/card-facts';
import { decodeDeck, deckClass } from '../hearthstone/deck';
import { deckFits, matchRecord } from '../hearthstone/match-record';
import type { Playing } from '../playing';
import type { FinishedMatch } from './reader';

export type KeepState = 'saved' | 'already' | 'refused';
export type KeepWord = { key: string; state: KeepState; line: string };

export type KeepWith = {
  repo: CardbotRepository;
  /** Null when no one is signed in with an account (signed out, or a guest). */
  userId: string | null;
  index: CardIndex | null;
  playing: Playing | null;
};

/** The key a finished match is kept under, the same as `matchRecord`'s (null before the log's clock is read). */
export function finishedKey(f: FinishedMatch): string | null {
  return f.view.clock.start === null ? null : `${f.folder}/${f.view.clock.start}`;
}

/**
 * How many finished matches the page holds for keeping (the newest). A reader opened after a long session names every
 * match in the log at once, before the sign-in and the card facts are ready: above any one launch's count, so none is cut
 * before it is kept (a held match is its view, a few KB).
 */
export const FINISHED_HELD = 200;

/** The held list with the new ones added: one entry per key (a match named again replaces its earlier one), the newest FINISHED_HELD. */
export function heldFinished(held: readonly FinishedMatch[], added: readonly FinishedMatch[]): FinishedMatch[] {
  if (added.length === 0) return held as FinishedMatch[];
  const key = (f: FinishedMatch) => finishedKey(f) ?? `${f.folder}/?`;
  const fresh = new Set(added.map(key));
  return [...held.filter((f) => !fresh.has(key(f))), ...added].slice(-FINISHED_HELD);
}

/** The picked deck's id, if this match was played with it (`deckFits`); else null. */
export function deckFor(record: ReturnType<typeof matchRecord>, playing: Playing | null, index: CardIndex | null): string | null {
  if (!record || !playing?.id || !index) return null;
  const deck = decodeDeck(playing.code);
  if (!deck) return null;
  const ids = new Set(deck.cards.flatMap((c) => index.byDbf.get(c.dbfId)?.id ?? []));
  const fits = deckFits(
    record,
    deckClass(deck, index),
    (card) => ids.has(card),
    (card) => index.byId.get(card)?.collectible === true,
  );
  return fits ? playing.id : null;
}

/** Keeps one finished match; null for a match that isn't kept at all (a mode with no deck, a log with no clock). */
export async function keepFinished(f: FinishedMatch, w: KeepWith): Promise<KeepWord | null> {
  const record = matchRecord(f.view, f.folder, (hero) => w.index?.byId.get(hero)?.cardClass ?? null);
  if (!record) return null;
  const key = record.matchKey;
  if (w.userId === null) return { key, state: 'refused', line: 'SIGN IN TO KEEP YOUR MATCHES IN HISTORY. THIS ONE ISN\'T KEPT.' };
  if (!w.repo.matchesOn) return { key, state: 'refused', line: 'MATCH HISTORY IS SWITCHED ON SOON. THIS ONE ISN\'T KEPT.' };
  // Without the card facts the row would be kept for good with no classes and no deck (the key stops a better one later):
  // wait, and the next read of this log keeps it whole.
  if (w.index === null) return { key, state: 'refused', line: "THE CARD FACTS DIDN'T LOAD, SO THIS MATCH ISN'T KEPT YET. IT'S KEPT THE NEXT TIME CARDBOT READS THIS LOG." };
  let deckId = deckFor(record, w.playing, w.index);
  let got = await w.repo.saveMatch(w.userId, { ...record, deckId });
  // The deck may have gone from this account (picked under another account in this browser): keep the match without it.
  if (!got.ok && deckId !== null) {
    deckId = null;
    got = await w.repo.saveMatch(w.userId, { ...record, deckId });
  }
  if (!got.ok) return { key, state: 'refused', line: got.why };
  const deck = deckId !== null && w.playing ? ` WITH ${w.playing.name.toUpperCase()}` : '';
  return got.value === 'saved'
    ? { key, state: 'saved', line: `KEPT IN HISTORY${deck}.` }
    : { key, state: 'already', line: 'ALREADY IN HISTORY.' };
}
