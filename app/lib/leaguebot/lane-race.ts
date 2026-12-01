/**
 * REVIEW's LANE RACE (SPEC-leaguebot-20.md, push 3: feature 9): you against your lane opponent at any minute, and the
 * minutes the lead changed hands with what had just happened (a death, a kill, a trip back to base, a tower). Worked out
 * from the once-a-minute numbers REVIEW already holds for the two of you, your buys, and the game's kills. A lead counts
 * only past a small floor, so two players a few gold apart do not "change hands" every minute. Pure: no React, no fetch.
 */

import type { MatchReview } from './review-types';
import { sameRiotId } from './riot-id';
import { clock, levelFromXp, START_BUYS_SEC } from './timescale';

export type RaceMeasure = 'gold' | 'cs' | 'xp';

export const RACE_MEASURES: readonly { id: RaceMeasure; word: string }[] = [
  { id: 'gold', word: 'GOLD' },
  { id: 'cs', word: 'CS' },
  { id: 'xp', word: 'XP' },
];

/** Under this much apart, nobody is said to lead. */
export const RACE_FLOOR: Record<RaceMeasure, number> = { gold: 100, cs: 3, xp: 100 };

const thousands = (value: number) => Math.round(value).toLocaleString('en-GB');

export type RaceRow = { id: RaceMeasure | 'level'; word: string; me: string; them: string; diff: number; lead: string };

/** How far ahead or behind, in a sign and a word, never colour: `▲ 340 AHEAD`, `▼ 1,200 BEHIND`, `= LEVEL`. */
export const leadWords = (diff: number) => (diff === 0 ? '= LEVEL' : diff > 0 ? `▲ ${thousands(diff)} AHEAD` : `▼ ${thousands(-diff)} BEHIND`);

/** The first minute the two of you have numbers for (0 when there are none). */
export const firstRaceMinute = (review: MatchReview): number => (review.frames.length === 0 ? 0 : review.frames.reduce((first, frame) => Math.min(first, frame.minute), Infinity));

/** The last minute the two of you have numbers for (0 when there are none). */
export const lastRaceMinute = (review: MatchReview): number => review.frames.reduce((last, frame) => Math.max(last, frame.minute), 0);

/**
 * You and your lane opponent at a minute: gold, CS, XP and level, each with who is ahead. Null outside the minutes the
 * game has numbers for. A minute missing from the middle (a reading the source dropped) shows the reading before it, so
 * the table keeps its four rows wherever the scale stands.
 */
export function raceAt(review: MatchReview, minute: number): RaceRow[] | null {
  if (review.frames.length === 0 || minute < firstRaceMinute(review) || minute > lastRaceMinute(review)) return null;
  const frame = review.frames.reduce<MatchReview['frames'][number] | null>((best, f) => (f.minute <= minute && (best === null || f.minute > best.minute) ? f : best), null);
  if (!frame) return null;
  const rows: RaceRow[] = RACE_MEASURES.map(({ id, word }) => {
    const [me, them] = frame[id];
    return { id, word, me: thousands(me), them: thousands(them), diff: me - them, lead: leadWords(me - them) };
  });
  const [myLevel, theirLevel] = [levelFromXp(frame.xp[0]), levelFromXp(frame.xp[1])];
  rows.push({ id: 'level', word: 'LEVEL', me: String(myLevel), them: String(theirLevel), diff: myLevel - theirLevel, lead: leadWords(myLevel - theirLevel) });
  return rows;
}

export type LeadChange = {
  minute: number;
  to: 'you' | 'them';
  /** You minus them at that minute. */
  diff: number;
  /** True for the first lead of the game: taken, not taken over. */
  first: boolean;
  /** What happened in the minute before, in time order; empty when nothing did. */
  why: string[];
};

/** What happened to the two of you between two moments, in words, in time order. */
function happened(review: MatchReview, fromSec: number, toSec: number, opponentName: string): string[] {
  const inside = (sec: number) => sec > fromSec && sec <= toSec;
  const said: { atSec: number; text: string }[] = [];
  for (const event of review.events) {
    if (!inside(event.atSec)) continue;
    if (event.kind === 'death') said.push({ atSec: event.atSec, text: `you died at ${clock(event.atSec)}` });
    if (event.kind === 'kill') said.push({ atSec: event.atSec, text: `you got a kill at ${clock(event.atSec)}` });
    if (event.kind === 'tower' && event.team !== null) {
      const whose = event.team === review.me.team ? 'your team' : 'their team';
      said.push({ atSec: event.atSec, text: `${whose} took a tower at ${clock(event.atSec)}${event.detail ? ` (${event.detail})` : ''}` });
    }
  }
  // The opponent's own kills and deaths away from you, when the whole game was read.
  const me = review.players.findIndex((p) => sameRiotId(p, review.me));
  const them = review.opponent ? review.players.findIndex((p) => sameRiotId(p, review.opponent!)) : -1;
  if (them >= 0) {
    for (const kill of review.whole?.kills ?? []) {
      if (!inside(kill.atSec)) continue;
      if (kill.victim === them && kill.killer !== me) said.push({ atSec: kill.atSec, text: `${opponentName} died at ${clock(kill.atSec)}` });
      if (kill.killer === them && kill.victim !== me) said.push({ atSec: kill.atSec, text: `${opponentName} got a kill at ${clock(kill.atSec)}` });
    }
  }
  // A buy after the start means a trip back to base: one line for the trip, however many things were bought.
  const back = review.buys.find((buy) => buy.atSec > START_BUYS_SEC && inside(buy.atSec));
  if (back) said.push({ atSec: back.atSec, text: `you were back at base at ${clock(back.atSec)}` });
  return said.sort((a, b) => a.atSec - b.atSec).map((entry) => entry.text);
}

/**
 * Every minute the lead went to one of you: the first lead of the game, then each time the other took it. A lead is
 * taken when one side is ahead by the measure's floor or more; in between, whoever had it keeps it.
 */
export function leadChanges(review: MatchReview, measure: RaceMeasure, opponentName: string): LeadChange[] {
  const frames = [...review.frames].sort((a, b) => a.minute - b.minute);
  const out: LeadChange[] = [];
  let holder: 'you' | 'them' | null = null;
  let previous = 0;
  for (const frame of frames) {
    const diff = frame[measure][0] - frame[measure][1];
    const now = diff >= RACE_FLOOR[measure] ? 'you' : diff <= -RACE_FLOOR[measure] ? 'them' : null;
    if (now !== null && now !== holder) {
      out.push({ minute: frame.minute, to: now, diff, first: holder === null, why: happened(review, previous * 60, frame.minute * 60, opponentName) });
      holder = now;
    }
    previous = frame.minute;
  }
  return out;
}

/** How many of the game's minute marks you held the lead at (the holder keeps it until the other takes it). */
export function minutesLed(review: MatchReview, measure: RaceMeasure): { you: number; them: number; marks: number } {
  const frames = [...review.frames].sort((a, b) => a.minute - b.minute);
  let holder: 'you' | 'them' | null = null;
  let you = 0;
  let them = 0;
  for (const frame of frames) {
    const diff = frame[measure][0] - frame[measure][1];
    holder = diff >= RACE_FLOOR[measure] ? 'you' : diff <= -RACE_FLOOR[measure] ? 'them' : holder;
    if (holder === 'you') you += 1;
    if (holder === 'them') them += 1;
  }
  return { you, them, marks: frames.length };
}

/** LANE RACE's one sentence for a measure. */
export function raceHeadline(review: MatchReview, measure: RaceMeasure, opponentName: string): string {
  const word = RACE_MEASURES.find((m) => m.id === measure)!.word.replace('GOLD', 'gold');
  if (!review.opponent || review.frames.length === 0) return 'No lane opponent is known for this game, so there is no race to show.';
  const changes = leadChanges(review, measure, opponentName);
  const frames = [...review.frames].sort((a, b) => a.minute - b.minute);
  const last = frames[frames.length - 1];
  const end = last[measure][0] - last[measure][1];
  // Inside the floor nobody leads, whichever side of nought it falls.
  const endWords = end === 0 ? 'level at the end' : Math.abs(end) < RACE_FLOOR[measure] ? `about level at the end (${thousands(Math.abs(end))} apart)` : end > 0 ? `${thousands(end)} ahead at the end` : `${thousands(-end)} behind at the end`;
  if (changes.length === 0) return `You and ${opponentName} were never ${thousands(RACE_FLOOR[measure])} ${word} apart: nobody led.`;
  if (changes.length === 1) {
    const only = changes[0];
    return only.to === 'you'
      ? `You took the ${word} lead at ${only.minute}:00 and ${opponentName} never took it back: you were ${endWords}.`
      : `${opponentName} took the ${word} lead at ${only.minute}:00 and you never took it back: you were ${endWords}.`;
  }
  const times = changes.length - 1;
  const led = minutesLed(review, measure);
  const holder = changes[changes.length - 1].to === 'you' ? 'you had it' : `${opponentName} had it`;
  return `The ${word} lead changed hands ${times} ${times === 1 ? 'time' : 'times'}: you held it at ${led.you} of the game's ${led.marks} minute marks, and ${holder} from ${changes[changes.length - 1].minute}:00 (you were ${endWords}).`;
}

/** One lead change as a line: `9:00 · KARMA TOOK THE LEAD (▼ 240 BEHIND)`. */
export function changeWords(change: LeadChange, opponentName: string): string {
  const who = change.to === 'you' ? 'YOU' : opponentName.toUpperCase();
  return `${change.minute}:00 · ${who} ${change.first ? 'TOOK THE LEAD' : 'TOOK THE LEAD OVER'} (${leadWords(change.diff)})`;
}
