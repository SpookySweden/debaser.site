/**
 * LEAGUEBOT's TIME tab (SPEC-leaguebot-timescale.md, step 1): a player's games on one champion, averaged at any minute.
 * Averages are taken over the games still going at that minute. Level comes from XP by Riot's table, items owned from the
 * buys minus the parts that went into a finished item (Data Dragon's recipes), and the spikes and finish times are
 * medians, not means. Pure: no fetching, no React.
 */

import type { MatchReview } from './review-types';

/** What TIME needs of one game (a REVIEW answer has all of it). */
export type TimeGame = Pick<MatchReview, 'id' | 'win' | 'durationSec' | 'frames' | 'buys' | 'skills' | 'events'>;

/** What TIME needs of one item (Data Dragon's item.json, kept in StaticData). */
export type ItemFacts = { from: number[]; completed: boolean; boots: boolean; consumable: boolean; gold: number };
export type ItemBook = Map<number, ItemFacts>;

/** Riot's XP table: the XP in total to reach level 2, 3 ... 18 (level 2 at 280, then 100 more each level). */
export const XP_TO_LEVEL: number[] = (() => {
  const table = [0, 0];
  for (let level = 2; level <= 18; level += 1) table[level] = table[level - 1] + 180 + 100 * (level - 1);
  return table;
})();

export function levelFromXp(xp: number): number {
  let level = 1;
  while (level < 18 && xp >= XP_TO_LEVEL[level + 1]) level += 1;
  return level;
}

/** The six item slots: when the bag is fuller, the cheapest item is taken as sold (selling isn't in the data). */
export const BAG = 6;

/**
 * The items held at `sec`: every buy up to then, each finished item taking its parts out of the bag (a missing part's own
 * parts are taken instead, as the shop does), consumables left out, and the cheapest sold when more than six are held.
 */
export function ownedAt(buys: TimeGame['buys'], sec: number, book: ItemBook): number[] {
  const bag: number[] = [];
  const takeOut = (id: number, depth: number) => {
    const at = bag.indexOf(id);
    if (at >= 0) {
      bag.splice(at, 1);
      return;
    }
    if (depth > 4) return;
    for (const part of book.get(id)?.from ?? []) takeOut(part, depth + 1);
  };
  for (const buy of buys) {
    if (buy.atSec > sec) break;
    const facts = book.get(buy.itemId);
    if (facts?.consumable) continue;
    for (const part of facts?.from ?? []) takeOut(part, 0);
    bag.push(buy.itemId);
    while (bag.length > BAG) {
      let cheapest = 0;
      for (let i = 1; i < bag.length; i += 1) if ((book.get(bag[i])?.gold ?? 0) < (book.get(bag[cheapest])?.gold ?? 0)) cheapest = i;
      bag.splice(cheapest, 1);
    }
  }
  return bag;
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

const mean = (values: number[]) => (values.length === 0 ? 0 : values.reduce((a, b) => a + b, 0) / values.length);

/** A game is still going at minute `minute` when it has a frame for it. */
export function gamesAt<G extends TimeGame>(games: G[], minute: number): G[] {
  return games.filter((game) => game.frames.some((frame) => frame.minute === minute));
}

/** The longest game's last minute, capped at 40 (the scale's far end). */
export function lastMinute(games: TimeGame[]): number {
  let last = 1;
  for (const game of games) for (const frame of game.frames) last = Math.max(last, frame.minute);
  return Math.min(40, last);
}

export type Pair = { me: number; them: number | null };

export type Moment = {
  minute: number;
  /** Games still going at this minute, out of all of them. */
  going: number;
  total: number;
  level: Pair;
  gold: Pair;
  cs: Pair;
  kills: number;
  deaths: number;
  /** Items held in at least half the games still going, most held first, with in how many. */
  items: { id: number; games: number }[];
  /** The finished item most often bought next, and in how many games. */
  next: { id: number; games: number } | null;
  /** The most common skill order, as far as the average level reaches. */
  skills: string[];
};

/** The averages at `minute`; null when no game lasted that long. */
export function momentAt(games: TimeGame[], minute: number, book: ItemBook): Moment | null {
  const going = gamesAt(games, minute);
  if (going.length === 0) return null;
  const sec = minute * 60;
  const frames = going.map((game) => game.frames.find((frame) => frame.minute === minute)!);
  const pair = (pick: (f: (typeof frames)[number]) => [number, number]): Pair => {
    // A game without a lane opponent has their side at 0 gold (everyone starts with 500): left out of theirs.
    const theirs = frames.filter((f) => f.gold[1] > 0).map(pick);
    return { me: mean(frames.map((f) => pick(f)[0])), them: theirs.length === 0 ? null : mean(theirs.map(([, them]) => them)) };
  };
  const level = pair((f) => [levelFromXp(f.xp[0]), levelFromXp(f.xp[1])]);
  const counts = new Map<number, number>();
  for (const game of going) for (const id of new Set(ownedAt(game.buys, sec, book))) counts.set(id, (counts.get(id) ?? 0) + 1);
  const half = Math.ceil(going.length / 2);
  const items = [...counts]
    .filter(([, n]) => n >= half)
    .sort((a, b) => b[1] - a[1] || a[0] - b[0])
    .map(([id, n]) => ({ id, games: n }));
  const nextCounts = new Map<number, number>();
  for (const game of going) {
    const next = game.buys.find((buy) => buy.atSec > sec && book.get(buy.itemId)?.completed);
    if (next) nextCounts.set(next.itemId, (nextCounts.get(next.itemId) ?? 0) + 1);
  }
  const nextBest = [...nextCounts].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
  return {
    minute,
    going: going.length,
    total: games.length,
    level,
    gold: pair((f) => f.gold),
    cs: pair((f) => f.cs),
    kills: mean(going.map((game) => game.events.filter((e) => e.kind === 'kill' && e.atSec <= sec).length)),
    deaths: mean(going.map((game) => game.events.filter((e) => e.kind === 'death' && e.atSec <= sec).length)),
    items,
    next: nextBest ? { id: nextBest[0], games: nextBest[1] } : null,
    skills: commonSkills(going, Math.max(1, Math.round(level.me))),
  };
}

/**
 * The skill order most games took for their first `upTo` points, as a whole (never stitched level by level, so it is
 * always an order a game really took). A tie goes to the order closest to the other games' (most points in the same
 * place), then alphabetically.
 */
export function commonSkills(games: TimeGame[], upTo = 18): string[] {
  const orders = games.map((game) => game.skills.slice(0, upTo)).filter((order) => order.length > 0);
  if (orders.length === 0) return [];
  const counts = new Map<string, number>();
  for (const order of orders) counts.set(order.join(''), (counts.get(order.join('')) ?? 0) + 1);
  const top = Math.max(...counts.values());
  const near = (key: string) => orders.reduce((sum, order) => sum + order.filter((skill, i) => key[i] === skill).length, 0);
  const best = [...counts]
    .filter(([, count]) => count === top)
    .map(([key]) => ({ key, near: near(key) }))
    .sort((a, b) => b.near - a.near || a.key.localeCompare(b.key))[0];
  return [...best.key];
}

/** When each finished item is usually done: bought in at least half the games, median second, in buying order. */
export function finishTimes(games: TimeGame[], book: ItemBook): { id: number; games: number; medianSec: number }[] {
  const seen = new Map<number, number[]>();
  for (const game of games) {
    const firsts = new Map<number, number>();
    for (const buy of game.buys) if (book.get(buy.itemId)?.completed && !firsts.has(buy.itemId)) firsts.set(buy.itemId, buy.atSec);
    for (const [id, at] of firsts) seen.set(id, [...(seen.get(id) ?? []), at]);
  }
  const half = Math.ceil(games.length / 2);
  return [...seen]
    .filter(([, times]) => times.length >= half)
    .map(([id, times]) => ({ id, games: times.length, medianSec: median(times)! }))
    .sort((a, b) => a.medianSec - b.medianSec);
}

/** The minute a game's XP first reaches a level, or null. */
function minuteOfLevel(game: TimeGame, level: number): number | null {
  return game.frames.find((frame) => frame.xp[0] >= XP_TO_LEVEL[level])?.minute ?? null;
}

/** The `nth` finished non-boots item's second in a game, or null. */
function secOfItem(game: TimeGame, nth: number, book: ItemBook): number | null {
  const done = game.buys.filter((buy) => {
    const facts = book.get(buy.itemId);
    return facts?.completed && !facts.boots;
  });
  return done[nth - 1]?.atSec ?? null;
}

export type Spikes = { level6: number | null; firstItem: number | null; secondItem: number | null };

/** The scale's named stops: the median minute of level 6 and of the 1st and 2nd finished item (rounded up to the minute). */
export function spikes(games: TimeGame[], book: ItemBook): Spikes {
  const minuteOf = (values: (number | null)[]) => {
    const m = median(values.filter((v): v is number => v !== null));
    return m === null ? null : Math.ceil(m);
  };
  return {
    level6: minuteOf(games.map((game) => minuteOfLevel(game, 6))),
    firstItem: minuteOf(games.map((game) => secOfItem(game, 1, book)).map((s) => (s === null ? null : s / 60))),
    secondItem: minuteOf(games.map((game) => secOfItem(game, 2, book)).map((s) => (s === null ? null : s / 60))),
  };
}

/** Buys within this many seconds of the start are the starting items, not a trip back to base. */
export const START_BUYS_SEC = 90;

/** The first trip back: the median second of each game's first buy after the start (null when no game went back). */
export function firstBack(games: TimeGame[]): number | null {
  return median(
    games.map((game) => game.buys.filter((b) => b.atSec > START_BUYS_SEC).reduce<number | null>((low, b) => (low === null || b.atSec < low ? b.atSec : low), null)).filter((s): s is number => s !== null),
  );
}

/** Items held now that weren't at the pinned (or last) minute: the `+ NEW` marks. */
export function newItems(now: Moment, before: Moment | null): Set<number> {
  if (!before) return new Set();
  const had = new Set(before.items.map((item) => item.id));
  return new Set(now.items.filter((item) => !had.has(item.id)).map((item) => item.id));
}

/** `+2,900` / `-1.5` / `0`: a change, signed, for the numbers beside the pin. */
export function signed(value: number, places = 0): string {
  // Halves away from zero, as people round (-1.25 is -1.3; Math.round alone would make it -1.2).
  const rounded = (Math.sign(value) * Math.round(Math.abs(value) * 10 ** places)) / 10 ** places;
  const text = Math.abs(rounded).toLocaleString('en-GB', { minimumFractionDigits: places, maximumFractionDigits: places });
  return rounded > 0 ? `+${text}` : rounded < 0 ? `-${text}` : '0';
}

/** `12:40` from seconds. */
export function clock(sec: number): string {
  const s = Math.round(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * The one plain sentence for the minute: `Minute 15: level 11, 6,200 gold, Luden's Echo done, Lich Bane next.`
 * `nameOf` gives an item's name.
 */
export function headline(moment: Moment, finished: Set<number>, nameOf: (id: number) => string): string {
  const gold = (Math.round(moment.gold.me / 100) * 100).toLocaleString('en-GB');
  const parts = [`level ${Math.round(moment.level.me)}`, `${gold} gold`];
  const done = moment.items.filter((item) => finished.has(item.id));
  if (done.length > 0) parts.push(`${done.map((item) => nameOf(item.id)).join(', ')} done`);
  if (moment.next) parts.push(`${nameOf(moment.next.id)} next`);
  return `Minute ${moment.minute}: ${parts.join(', ')}.`;
}

/** Rule 14's one plain suggestion (step 3): each side needs at least this many games with the item as its first. */
export const SUGGEST_MIN_GAMES = 3;
/** ...and the two medians must be at least this far apart. */
export const SUGGEST_GAP_SEC = 90;

export type Suggestion = { id: number; winSec: number; lossSec: number; wins: number; losses: number };

/**
 * When the usual first item lands in wins against losses (SPEC-leaguebot-timescale.md, rule 14): the first finished
 * non-boots item of each game, the one most games started with (a tie: the lower id), and the median second it was
 * finished in the wins and in the losses. Null unless both sides have SUGGEST_MIN_GAMES such games and the medians are
 * SUGGEST_GAP_SEC or more apart; then the window shows one line, and otherwise none.
 */
export function suggestion(games: TimeGame[], book: ItemBook): Suggestion | null {
  const firsts: { id: number; at: number; win: boolean }[] = [];
  for (const game of games) {
    const buy = game.buys.find((b) => {
      const facts = book.get(b.itemId);
      return facts?.completed && !facts.boots;
    });
    if (buy) firsts.push({ id: buy.itemId, at: buy.atSec, win: game.win });
  }
  const counts = new Map<number, number>();
  for (const f of firsts) counts.set(f.id, (counts.get(f.id) ?? 0) + 1);
  const best = [...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
  if (!best) return null;
  const picked = firsts.filter((f) => f.id === best[0]);
  const wins = picked.filter((f) => f.win).map((f) => f.at);
  const losses = picked.filter((f) => !f.win).map((f) => f.at);
  if (wins.length < SUGGEST_MIN_GAMES || losses.length < SUGGEST_MIN_GAMES) return null;
  const winSec = median(wins)!;
  const lossSec = median(losses)!;
  if (Math.abs(lossSec - winSec) < SUGGEST_GAP_SEC) return null;
  return { id: best[0], winSec, lossSec, wins: wins.length, losses: losses.length };
}

/** The suggestion in the advice log's words: `Luden's Echo is done 2:10 later in your losses than in your wins (...)`. */
export function suggestionText(s: Suggestion, nameOf: (id: number) => string): string {
  const lossesLater = s.lossSec > s.winSec;
  const gap = clock(Math.abs(s.lossSec - s.winSec));
  return lossesLater
    ? `${nameOf(s.id)} is done ${gap} later in your losses than in your wins (median ${clock(s.lossSec)} against ${clock(s.winSec)}; ${s.losses} losses, ${s.wins} wins).`
    : `${nameOf(s.id)} is done ${gap} later in your wins than in your losses (median ${clock(s.winSec)} against ${clock(s.lossSec)}; ${s.wins} wins, ${s.losses} losses).`;
}
