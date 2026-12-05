'use client';

/**
 * THE CHAMPION'S USUAL (SPEC-leaguebot-20.md, feature 12), the pieces TIME, REVIEW and BUILD share: the rank picked to
 * compare with (one choice for all three, kept in this browser), the picker itself, and the reading of what players of a
 * champion in a lane and rank usually have at each minute (`lookUpChampionMinutes`, champion-wide: nobody is named).
 */

import { useEffect, useState } from 'react';
import { DEFAULT_RANK, isRankId, RANKS, usualAt, usualWho, type ChampionMinutes, type RankId } from '../lib/leaguebot/champion-minutes';
import { lookUpChampionMinutes } from '../lib/leaguebot/client';
import type { Lane } from '../lib/leaguebot/types';
import { FIELD_TIGHT } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import StatLabel from './LeagueStat';

const MEMORY = 'debaser.leaguebot.usual-rank.v1';

function recallRank(): RankId {
  if (typeof window === 'undefined') return DEFAULT_RANK;
  try {
    const kept = window.localStorage.getItem(MEMORY);
    return isRankId(kept) ? kept : DEFAULT_RANK;
  } catch {
    return DEFAULT_RANK;
  }
}

/** The rank to compare with, the same on TIME, REVIEW and BUILD, and its setter (kept in this browser). */
export function useUsualRank(): [RankId, (rank: RankId) => void] {
  // TIME, REVIEW and BUILD are only drawn after a look-up in the browser, so reading the browser's storage while drawing
  // is safe (as TIME's own memory does).
  const [rank, setRank] = useState<RankId>(recallRank);
  const choose = (next: RankId) => {
    setRank(next);
    try {
      window.localStorage.setItem(MEMORY, next);
    } catch {
      // a browser that keeps nothing still compares, for this visit
    }
  };
  return [rank, choose];
}

/** The rank picker: one list, the same words U.GG's ranks have. */
export function RankPicker({ rank, onRank, id }: { rank: RankId; onRank: (rank: RankId) => void; id: string }) {
  return (
    <label className="flex flex-wrap items-center gap-1 text-label text-ink" htmlFor={id}>
      COMPARE WITH
      <select id={id} value={rank} onChange={(event) => (isRankId(event.target.value) ? onRank(event.target.value) : undefined)} className={FIELD_TIGHT} data-usual-rank {...explain("The rank whose usual numbers sit beside yours.", 'The same choice on TIME, REVIEW and BUILD; kept in this browser.')}>
        {RANKS.map((r) => (
          <option key={r.id} value={r.id}>
            {r.word}
          </option>
        ))}
      </select>
    </label>
  );
}

export type UsualState = { kind: 'reading' } | { kind: 'minutes'; minutes: ChampionMinutes } | { kind: 'none' } | { kind: 'failed'; why: string };

/** What players of the champion in the lane and rank usually have; re-read when any of the three changes. */
export function useChampionMinutes(championId: number | null, lane: Lane | null, rank: RankId, patch: string | null): UsualState {
  const key = championId === null || lane === null || !patch ? '' : `${patch}:${championId}:${lane}:${rank}`;
  const [state, setState] = useState<{ key: string; state: UsualState }>({ key: '', state: { kind: 'reading' } });
  useEffect(() => {
    if (championId === null || lane === null || !patch) return;
    let gone = false;
    lookUpChampionMinutes(championId, lane, rank, patch).then(
      (answer) => {
        if (!gone) setState({ key, state: answer });
      },
      (error: unknown) => {
        if (!gone) setState({ key, state: { kind: 'failed', why: error instanceof Error ? error.message : "U.GG's usual numbers didn't load." } });
      },
    );
    return () => {
      gone = true;
    };
  }, [championId, lane, rank, patch, key]);
  return state.key === key ? state.state : { kind: 'reading' };
}

const signedWhole = (value: number) => `${value >= 0 ? '+' : '-'}${Math.abs(Math.round(value)).toLocaleString('en-GB')}`;

/**
 * REVIEW's part: this game's gold, CS and XP at 10, 15 and 20 against what players of the champion in that lane and rank
 * usually have then, and the champion's usual damage split. `marks` are the game's own minutes, the player's numbers first.
 */
export function UsualAgainst({ championId, champText, lane, patch, marks }: { championId: number; champText: string; lane: Lane | null; patch: string | null; marks: { minute: number; gold: number; cs: number; xp: number }[] }) {
  const [rank, setRank] = useUsualRank();
  const state = useChampionMinutes(championId, lane, rank, patch);
  const rows = state.kind === 'minutes' ? marks.map((f) => ({ f, usual: usualAt(state.minutes, f.minute) })).filter((r) => r.usual !== null) : [];
  return (
    <div className="space-y-1 px-2 pt-2" data-review-usual>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 text-label text-ink" role="status" data-review-usual-who>
          {lane === null ? "THE CHAMPION'S USUAL: THIS GAME DOESN'T SAY WHICH LANE YOU PLAYED." : usualLine(state, (m) => usualWho(m, champText))}
        </p>
        {lane !== null ? <RankPicker rank={rank} onRank={setRank} id="lb-review-rank" /> : null}
      </div>
      {rows.length > 0 ? (
        <table className="w-full text-label text-ink" data-review-usual-table>
          <caption className="sr-only">Your gold, CS and XP against the champion&apos;s usual at each minute</caption>
          <thead>
            <tr className="text-left">
              <th scope="col" className="px-2 py-1 font-normal">
                VS USUAL AT
              </th>
              <th scope="col" className="px-2 py-1 text-right font-normal">
                <StatLabel label="GOLD" />
              </th>
              <th scope="col" className="px-2 py-1 text-right font-normal">
                <StatLabel label="CS" />
              </th>
              <th scope="col" className="px-2 py-1 text-right font-normal">
                XP
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ f, usual }) => (
              <tr key={f.minute} className="rule-pixel" data-review-usual-row={f.minute}>
                <th scope="row" className="px-2 py-1 text-left font-normal">
                  {f.minute}:00
                </th>
                <td className="px-2 py-1 text-right tabular-nums">{signedWhole(f.gold - (usual?.gold ?? 0))}</td>
                <td className="px-2 py-1 text-right tabular-nums">{signedWhole(f.cs - (usual?.cs ?? 0))}</td>
                <td className="px-2 py-1 text-right tabular-nums">{signedWhole(f.xp - (usual?.xp ?? 0))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      {state.kind === 'minutes' && state.minutes.damage ? (
        <p className="text-label tabular-nums text-ink" data-review-usual-damage>
          {champText.toUpperCase()}&apos;S USUAL DAMAGE TO CHAMPIONS: {state.minutes.damage.physical}% PHYSICAL, {state.minutes.damage.magic}% MAGIC, {state.minutes.damage.true}% TRUE
        </p>
      ) : null}
    </div>
  );
}

/** The one line that says whose usual it is, or why there is none (always one line, so nothing below moves). */
export function usualLine(state: UsualState, who: (m: ChampionMinutes) => string): string {
  if (state.kind === 'reading') return "THE CHAMPION'S USUAL: READING FROM U.GG...";
  if (state.kind === 'none') return "THE CHAMPION'S USUAL: U.GG HAS NO NUMBERS FOR THIS CHAMPION IN THIS LANE AND RANK.";
  if (state.kind === 'failed') return `THE CHAMPION'S USUAL: ${state.why.toUpperCase()}`;
  return `THE CHAMPION'S USUAL: ${who(state.minutes)} (U.GG, RANKED SOLO)`;
}
