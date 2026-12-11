/**
 * A finished match -> the row HISTORY keeps (SPEC-cardbot.md, push 4, "Data stored": `card_matches`). Pure: the reader's
 * view of one match and the name of the log folder it came from in, the row out; or null for a match that isn't kept
 * (not over, no result, a mode with no deck (Battlegrounds, Mercenaries, Duos), or a log with no clock or no "you").
 *
 * The key is the log folder's name and the clock on the match's first line: the same match read again (CARDBOT opened
 * later, or a reconnect reading the whole log) gives the same key, so it is saved once (the table's unique key, and the
 * mock's own check). The start time is the folder's date with that clock, in this computer's time zone; a clock earlier
 * than the folder's own time means the log ran past midnight (one day added).
 */
import type { MatchView } from './events';

export type MatchResult = 'win' | 'loss' | 'draw' | 'conceded';

/** One entry of the saved card list: yours (drawn, played) and every card of the opponent's you saw (the SPEC's kinds). */
export type CardLogEntry = {
  side: 'you' | 'opponent';
  /** Null for an opponent's secret the log never named. */
  card: string | null;
  turn: number;
  how: string;
  /** Not from the starting deck. */
  created: boolean;
  /** The card that made it, where the log names it. */
  by: string | null;
  /** A secret or quest: the turn it went off. */
  triggered: number | null;
};

export type MatchRecord = {
  matchKey: string;
  startedAt: string;
  lengthSeconds: number;
  /** HearthstoneJSON's class names (MAGE, DEMONHUNTER...). */
  myClass: string | null;
  opponentClass: string | null;
  playOrder: 'first' | 'coin' | null;
  result: MatchResult;
  gameType: string | null;
  formatType: string | null;
  turns: number;
  cardLog: CardLogEntry[];
};

const FOLDER = /^Hearthstone_(\d{4})_(\d{2})_(\d{2})_(\d{2})_(\d{2})_(\d{2})$/;

function seconds(clock: string): number {
  const [h, m, s] = clock.split(':');
  return Number(h) * 3600 + Number(m) * 60 + Number(s);
}

/** The folder's date with the log's clock, as an ISO time (`day`: midnights the log had passed); null when either can't be read. */
export function matchStart(folder: string, clock: string, day = 0): string | null {
  const f = FOLDER.exec(folder);
  if (!f || !/^\d{1,2}:\d{2}:\d{2}(\.\d+)?$/.test(clock)) return null;
  const [, y, mo, d, h, mi, s] = f.map(Number);
  const at = seconds(clock);
  const date = new Date(y, mo - 1, d);
  date.setDate(date.getDate() + (day > 0 ? day : at < h * 3600 + mi * 60 + s ? 1 : 0));
  const whole = Math.floor(at);
  date.setHours(Math.floor(whole / 3600), Math.floor((whole % 3600) / 60), whole % 60, Math.round((at - whole) * 1000) % 1000);
  return date.toISOString();
}

/** First line to last, in whole seconds (past midnight counts on). */
export function matchLength(start: string, end: string): number {
  let span = seconds(end) - seconds(start);
  if (span < 0) span += 86400;
  return Math.max(0, Math.round(span));
}

/**
 * Was this match played with this deck? The deck picked in DECKS is only a guess for a match read later (CARDBOT opened
 * after the game, a reconnect reading the whole log), so it is named only if its class is the class you played and every
 * card of yours from your starting deck (not made during the game, and one a deck can hold) is one of the deck's cards.
 * `inDeck` says whether a card id is in the deck; `deckable` whether a card can be in any deck (the Coin can't).
 */
export function deckFits(record: MatchRecord, deckClass: string | null, inDeck: (card: string) => boolean, deckable: (card: string) => boolean): boolean {
  if (deckClass !== null && record.myClass !== null && deckClass !== record.myClass) return false;
  return record.cardLog.every((e) => e.side !== 'you' || e.created || e.card === null || !deckable(e.card) || inDeck(e.card));
}

/**
 * The row for a finished match, or null if it isn't kept. `classOf` gives a hero card's class where the log's own hero
 * entity didn't say (the page has the card facts; the reader doesn't).
 */
export function matchRecord(view: MatchView, folder: string, classOf: (heroCard: string) => string | null = () => null): MatchRecord | null {
  if (!view.over || view.result === null || !view.tracked || !view.you.found) return null;
  if (view.clock.start === null || view.clock.end === null) return null;
  const startedAt = matchStart(folder, view.clock.start, view.clock.day);
  if (startedAt === null) return null;
  const result: MatchResult = view.conceded ? 'conceded' : view.result === 'WON' ? 'win' : view.result === 'LOST' ? 'loss' : 'draw';
  const cls = (side: { hero: string | null; cls: string | null }) => side.cls ?? (side.hero ? classOf(side.hero) : null);

  const entries: (CardLogEntry & { seq: number })[] = [
    ...view.you.mine.map((m) => ({ side: 'you' as const, card: m.card, turn: m.turn, how: m.how, created: m.created, by: null, triggered: null, seq: m.seq })),
    ...[...view.opponent.seen, ...view.opponent.summoned].map((s) => ({
      side: 'opponent' as const,
      card: s.card,
      turn: s.turn,
      how: s.how,
      created: s.created,
      by: s.by,
      triggered: s.triggered,
      seq: s.seq,
    })),
  ];
  entries.sort((a, b) => a.seq - b.seq);

  return {
    matchKey: `${folder}/${view.clock.start}`,
    startedAt,
    lengthSeconds: matchLength(view.clock.start, view.clock.end),
    myClass: cls(view.you),
    opponentClass: cls(view.opponent),
    playOrder: view.you.first === true ? 'first' : view.you.first === false ? 'coin' : null,
    result,
    gameType: view.gameType,
    formatType: view.formatType,
    turns: view.turn,
    cardLog: entries.map((e) => ({ side: e.side, card: e.card, turn: e.turn, how: e.how, created: e.created, by: e.by, triggered: e.triggered })),
  };
}
