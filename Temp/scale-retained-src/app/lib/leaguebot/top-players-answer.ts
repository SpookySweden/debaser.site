/**
 * What `/api/leaguebot/top-players` answers, apart from the code that fetches it (`sources/top-players.ts`, server only), so
 * the browser's files can name the answer without reaching the fetch (check-web-types).
 */
import type { TimeGame } from './timescale';
import type { Lane } from './types';

export type TopSample = { games: TimeGame[]; players: number };
export type UsualBuild = { lane: Lane; starter: number[]; core: number[]; boots: number | null; skills: string[] };
/** The top players' games (A), or the fallback (B) with why. */
export type TopPlayersAnswer = { kind: 'top'; games: TimeGame[]; players: number } | { kind: 'build'; build: UsualBuild | null; why: string };
