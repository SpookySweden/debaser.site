/**
 * The REVIEW tab's shape (SPEC-leaguebot.md, phase 3): one finished game, minute by minute against the lane opponent, with
 * the build, the deaths and every player's scoreboard. Pure types.
 */

import type { Lane } from './types';

export type ReviewFrame = { minute: number; gold: [number, number]; cs: [number, number]; xp: [number, number] };

export type ReviewPlayer = {
  name: string;
  tag: string;
  championId: number;
  team: 100 | 200;
  lane: Lane | null;
  kills: number;
  deaths: number;
  assists: number;
  cs: number;
  gold: number;
  damage: number;
  damageTaken: number;
  vision: number;
  wards: number;
  level: number;
  items: number[];
  spells: number[];
  keystone: number | null;
};

export type ReviewTeam = { team: 100 | 200; kills: number; gold: number; towers: number; dragons: number; barons: number; heralds: number; bans: number[]; inhibitors?: number };

/** `detail` (SPEC-leaguebot-20.md, push 1): a dragon's kind (`hextech`), a tower's tier and lane (`outer, bottom lane`). */
export type ReviewEvent = { atSec: number; kind: 'death' | 'kill' | 'dragon' | 'grubs' | 'herald' | 'baron' | 'tower' | 'inhibitor'; team: 100 | 200 | null; championId: number | null; detail?: string };

/**
 * One player at one minute mark (SPEC-leaguebot-20.md, push 1). U.GG samples each player once a minute: everything is
 * the total so far, and `x`, `y` are where they stood at that moment (Summoner's Rift, 0 to about 14,800).
 */
export type PlayerMinute = { gold: number; xp: number; cs: number; level: number; damage: number; taken: number; x: number | null; y: number | null };

export type WardKind = 'trinket' | 'sight' | 'control' | 'other';

/** A kill, by anyone. Players are positions in `MatchReview.players`; `killer` is null for an execution. */
export type ReviewKill = { atSec: number; killer: number | null; victim: number; helpers: number[]; x: number | null; y: number | null };

/** A ward placed, or (`cleared`) one of the other team's destroyed. The source gives no place for either. */
export type ReviewWard = { atSec: number; player: number; kind: WardKind; cleared: boolean };

/** The whole game, all ten players (push 1). Absent when U.GG's answer carried no per-player minutes. */
export type WholeGame = {
  /** `minutes[m][i]` is `players[i]` at minute `m` (the last row is the end of the game). */
  minutes: PlayerMinute[][];
  kills: ReviewKill[];
  wards: ReviewWard[];
};

export type MatchReview = {
  id: string;
  win: boolean;
  durationSec: number;
  me: ReviewPlayer;
  opponent: ReviewPlayer | null;
  /** Each minute: [you, lane opponent]. */
  frames: ReviewFrame[];
  /** Bought items in order, with when (start items at 0). */
  buys: { itemId: number; atSec: number }[];
  /** Q W E R, level 1 onward. */
  skills: string[];
  runes: number[];
  /**
   * The looked-up player's three stat shards, top row first (R1201-38 part B: U.GG's `statShards`, real for this game).
   * Absent in an answer kept before it was asked for, or when U.GG's answer had none.
   */
  shards?: number[];
  primaryStyle: number | null;
  subStyle: number | null;
  players: ReviewPlayer[];
  teams: ReviewTeam[];
  /** Your deaths and kills, and the objectives, in time order. */
  events: ReviewEvent[];
  /** Wards you placed. */
  wardsPlaced: number;
  /** All ten players each minute, every kill and every ward (push 1); absent in an older or thinner answer. */
  whole?: WholeGame;
};
