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
/** `again`: refused for a reason that may pass, so worth another try. */
export type KeepWord = { key: string; state: KeepState; line: string; again?: true };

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
  // Without the card facts the row would be kept for good with no classes and no deck (the key stops a better one later): wait.
  if (w.index === null) return { key, state: 'refused', line: "THE CARD FACTS DIDN'T LOAD, SO THIS MATCH ISN'T KEPT YET. IT WILL BE TRIED AGAIN.", again: true };
  let deckId = deckFor(record, w.playing, w.index);
  let got = await w.repo.saveMatch(w.userId, { ...record, deckId });
  // The deck may have gone from this account (picked under another account in this browser): keep the match without it.
  if (!got.ok && deckId !== null) {
    deckId = null;
    got = await w.repo.saveMatch(w.userId, { ...record, deckId });
  }
  if (!got.ok) return { key, state: 'refused', line: got.why, again: true };
  const deck = deckId !== null && w.playing ? ` WITH ${w.playing.name.toUpperCase()}` : '';
  return got.value === 'saved'
    ? { key, state: 'saved', line: `KEPT IN HISTORY${deck}.` }
    : { key, state: 'already', line: 'ALREADY IN HISTORY.' };
}

/** Between tries at a match refused for a reason that may pass, and how many tries it gets while CARDBOT is open. */
export const AGAIN_MS = 60_000;
export const TRIES = 10;

/** One account's keeper for a visit: each finished match handed to `keepFinished` once, and again while it may yet work. */
export class MatchKeeper {
  private handled = new Set<string>();
  private timers = new Set<unknown>();
  private stopped = false;

  constructor(
    private readonly w: {
      repo: CardbotRepository;
      userId: string | null;
      cards: () => Promise<CardIndex | null>;
      playing: () => Playing | null;
      say: (word: KeepWord) => void;
      later: (run: () => void, ms: number) => unknown;
      cancel: (timer: unknown) => void;
    },
  ) {}

  keep(finished: readonly FinishedMatch[]): void {
    for (const f of finished) {
      const key = finishedKey(f);
      if (key === null || this.handled.has(key)) continue;
      this.handled.add(key);
      void this.one(f, 1);
    }
  }

  stop(): void {
    this.stopped = true;
    for (const timer of this.timers) this.w.cancel(timer);
  }

  private async one(f: FinishedMatch, tries: number): Promise<void> {
    // The card facts name a hero's class and check the picked deck; asked for only once a match has finished.
    const index = await this.w.cards();
    if (this.stopped) return;
    const { repo, userId } = this.w;
    const word = await keepFinished(f, { repo, userId, index, playing: this.w.playing() });
    if (this.stopped || !word) return;
    this.w.say(word);
    if (!word.again || tries >= TRIES) return;
    const timer = this.w.later(() => {
      this.timers.delete(timer);
      void this.one(f, tries + 1);
    }, AGAIN_MS);
    this.timers.add(timer);
  }
}
