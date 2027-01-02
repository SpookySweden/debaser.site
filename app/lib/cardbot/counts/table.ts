/**
 * What other players' games say, for CARDBOT (SPEC-cardbot.md, "The counted games"): one file a format, made on SERVER each
 * morning by `scripts/cardbot-counts.mjs` from Firestone's public counts, read here into known decks, and the two things
 * LIVE says from it. Pure, and with no runtime import, so the script, the checks and the page run this very file.
 *
 * - `nearestDeck`: which known deck a list of cards is. Firestone's own name was found again in 94 % of games.
 * - `adviseHand`: KEEP or THROW for each card of the opening hand. A card's figure is how much more or less often this deck
 *   won with it in the starting hand than with its usual starting card; against this class, and going first or with the coin,
 *   count as far as they have games (a class's own 2,000 weigh as much as all the rest). It says what happened, not why.
 * - `guessDecks`: which known deck an opponent is probably playing, by Bayes from the cards of their own deck seen so far and
 *   how often each deck is played; "none of the known ones" is always among the answers.
 * The script's `--prove` measures all three on players of a rank the figures weren't made from.
 */

/** Games, and how many of them were won. */
export type Pair = readonly [games: number, wins: number];

export type CountedCard = {
  id: string;
  name: string;
  /** Copies in the usual list, 0 to 2 and between. */
  copies: number;
  /** The part of this deck's lists that hold it at all, 0 to 1. */
  held: number;
  /** Times offered in the opening hand, and how often kept. */
  offered: number;
  kept: number;
  /** Games with it in the starting hand (after the swap), all, going first, with the coin, and against each class. */
  hand: Pair;
  first: Pair;
  coin: Pair;
  against: readonly Pair[];
};

export type CountedDeck = {
  name: string;
  cls: string;
  all: Pair;
  first: Pair;
  coin: Pair;
  against: readonly Pair[];
  cards: readonly CountedCard[];
};

export type CountedTable = {
  format: string;
  patch: string;
  /** The day the counts were fetched (YYYY-MM-DD). */
  asOf: string;
  classes: readonly string[];
  decks: readonly CountedDeck[];
};

/** The file: numbers in rows, so that a few hundred decks stay small. */
export type PackedTable = {
  version: 1;
  source: 'Firestone';
  format: string;
  patch: string;
  asOf: string;
  classes: string[];
  cards: [id: string, name: string][];
  /** `t`: all, first, coin, then each class, as games and wins. `k`: a row a card: its place in `cards`, copies and held in thousandths, offered, kept, then as `t`. */
  decks: { n: string; c: string; t: number[]; k: number[][] }[];
};

const pairsOf = (row: readonly number[], from: number): Pair[] => {
  const out: Pair[] = [];
  for (let at = from; at + 1 < row.length; at += 2) out.push([row[at], row[at + 1]]);
  return out;
};

/** The file read, or null when it isn't one of these. */
export function readTable(got: unknown): CountedTable | null {
  const p = got as Partial<PackedTable> | null;
  if (!p || p.version !== 1 || typeof p.format !== 'string' || typeof p.patch !== 'string' || typeof p.asOf !== 'string') return null;
  if (!Array.isArray(p.classes) || !Array.isArray(p.cards) || !Array.isArray(p.decks) || p.decks.length === 0) return null;
  const { classes, cards } = p;
  const long = 2 * (3 + classes.length);
  const numbers = (row: unknown, size: number): row is number[] => Array.isArray(row) && row.length === size && row.every((n) => typeof n === 'number' && Number.isFinite(n) && n >= 0);
  const decks: CountedDeck[] = [];
  for (const d of p.decks) {
    if (typeof d?.n !== 'string' || typeof d.c !== 'string' || !numbers(d.t, long) || !Array.isArray(d.k)) return null;
    const [all, first, coin, ...against] = pairsOf(d.t, 0);
    const held: CountedCard[] = [];
    for (const row of d.k) {
      if (!numbers(row, 5 + long) || !cards[row[0]]) return null;
      const [hand, handFirst, handCoin, ...handAgainst] = pairsOf(row, 5);
      held.push({ id: cards[row[0]][0], name: cards[row[0]][1], copies: row[1] / 1000, held: row[2] / 1000, offered: row[3], kept: row[4], hand, first: handFirst, coin: handCoin, against: handAgainst });
    }
    decks.push({ name: d.n, cls: d.c, all, first, coin, against, cards: held });
  }
  return { format: p.format, patch: p.patch, asOf: p.asOf, classes, decks };
}

export const rate = (pair: Pair): number | null => (pair[0] > 0 ? pair[1] / pair[0] : null);

/** Under this a list is nobody's known deck (a right answer is at 0.71 or more in 95 of 100 lists). */
export const LIKE_ENOUGH = 0.6;

export type Nearest = { deck: CountedDeck; likeness: number; shared: number; size: number };

/** The known deck of this class a list of cards (name to copies) is most like, or null when it is like none. */
export function nearestDeck(table: CountedTable, cls: string | null, list: ReadonlyMap<string, number>): Nearest | null {
  let best: Nearest | null = null;
  const own = Math.hypot(...list.values());
  if (own === 0) return null;
  for (const deck of table.decks) {
    if (cls !== null && deck.cls !== cls) continue;
    let dot = 0;
    let length = 0;
    let shared = 0;
    for (const card of deck.cards) {
      length += card.copies ** 2;
      const mine = list.get(card.name) ?? 0;
      dot += mine * card.copies;
      if (card.held >= 0.25) shared += mine;
    }
    const likeness = length > 0 ? dot / (own * Math.sqrt(length)) : 0;
    if (best === null || likeness > best.likeness) best = { deck, likeness, shared, size: [...list.values()].reduce((sum, n) => sum + n, 0) };
  }
  return best !== null && best.likeness >= LIKE_ENOUGH ? best : null;
}

export type HandWord = 'KEEP' | 'THROW' | 'EITHER' | 'UNKNOWN';
export type HandRow = {
  name: string;
  word: HandWord;
  /** Points won more (or less) often than with this deck's usual starting card; null for a card with too few games. */
  points: number | null;
  /** How often other players kept it when it was offered, 0 to 1. */
  kept: number | null;
  games: number;
};

/** A card with fewer starting hands than this says nothing. */
export const HAND_FLOOR = 300;
/** What is called a difference: a point at least, and twice what chance alone gives. */
const A_POINT = 0.01;
const PULL_ALL = 400;
const PULL_PART = 2000;

/** What this deck wins with any of its cards in the starting hand, by the same games. */
function usual(deck: CountedDeck, pick: (card: CountedCard) => Pair): number | null {
  let games = 0;
  let wins = 0;
  for (const card of deck.cards) {
    const [g, w] = pick(card);
    games += g;
    wins += w;
  }
  return games > 0 ? wins / games : null;
}

/** KEEP, THROW or either for each card offered, in the order given. */
export function adviseHand(table: CountedTable, deck: CountedDeck, hand: readonly string[], game: { against: string | null; first: boolean | null }): HandRow[] {
  const cls = game.against === null ? -1 : table.classes.indexOf(game.against);
  const all = usual(deck, (card) => card.hand);
  const parts: ((card: CountedCard) => Pair)[] = [];
  if (cls !== -1) parts.push((card) => card.against[cls]);
  if (game.first !== null) parts.push(game.first ? (card) => card.first : (card) => card.coin);
  return hand.map((name) => {
    const card = deck.cards.find((each) => each.name === name);
    const games = card?.hand[0] ?? 0;
    const kept = card && card.offered >= HAND_FLOOR ? card.kept / card.offered : null;
    if (!card || all === null || games < HAND_FLOOR) return { name, word: 'UNKNOWN', points: null, kept, games };
    const plain = (card.hand[1] - all * games) / (games + PULL_ALL);
    let points = plain;
    for (const part of parts) {
      const mean = usual(deck, part);
      if (mean === null) continue;
      const [g, w] = part(card);
      points += (w - mean * g + PULL_PART * plain) / (g + PULL_PART) - plain;
    }
    // 1.3: two copies in one hand are counted twice, so the games are a little fewer than they look.
    const chance = (2 * 1.3 * 0.5) / Math.sqrt(games);
    const sure = Math.abs(points) >= A_POINT && Math.abs(points) >= chance;
    return { name, word: !sure ? 'EITHER' : points > 0 ? 'KEEP' : 'THROW', points: points * 100, kept, games };
  });
}

/** How often a deck is none of the known ones, and how likely any card is in such a deck. */
const OTHER = 0.05;
const IN_OTHER = 0.05;
/** No card is quite certain, and none quite impossible. */
const between = (chance: number): number => Math.min(0.985, Math.max(0.004, chance));

export type DeckGuess = { deck: CountedDeck | null; chance: number };
export type ToCome = { id: string; name: string; chance: number };

/**
 * The decks an opponent of this class may be playing, likeliest first (null: none of the known ones), from the names of the
 * cards of their own deck seen so far, and the cards likeliest still to come. Nothing before the first card is seen.
 */
export function guessDecks(table: CountedTable, cls: string, seen: ReadonlySet<string>, most = 5): { decks: DeckGuess[]; toCome: ToCome[] } | null {
  const list = table.decks.filter((deck) => deck.cls === cls);
  if (list.length === 0 || seen.size === 0) return null;
  const games = list.reduce((sum, deck) => sum + deck.all[0], 0);
  const logs = list.map((deck) => {
    let log = Math.log((deck.all[0] / games) * (1 - OTHER));
    const has = new Map(deck.cards.map((card) => [card.name, card]));
    for (const name of seen) log += Math.log(between(has.get(name)?.held ?? 0));
    return log;
  });
  logs.push(Math.log(OTHER) + seen.size * Math.log(IN_OTHER));
  const top = Math.max(...logs);
  const weights = logs.map((log) => Math.exp(log - top));
  const sum = weights.reduce((total, weight) => total + weight, 0);
  const decks: DeckGuess[] = weights.map((weight, at) => ({ deck: list[at] ?? null, chance: weight / sum })).sort((a, b) => b.chance - a.chance);

  const coming = new Map<string, ToCome>();
  for (const { deck, chance } of decks) {
    if (deck === null || chance < 0.005) continue;
    for (const card of deck.cards) {
      if (seen.has(card.name)) continue;
      const was = coming.get(card.name) ?? { id: card.id, name: card.name, chance: 0 };
      was.chance += chance * card.held;
      coming.set(card.name, was);
    }
  }
  const toCome = [...coming.values()].sort((a, b) => b.chance - a.chance || a.name.localeCompare(b.name, 'en')).slice(0, most);
  return { decks, toCome };
}
