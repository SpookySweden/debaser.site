'use client';

/**
 * LEAGUEBOT 20, TODAY, AND PERSONAL BESTS (SPEC-leaguebot-20.md, push 5, feature 20). TODAY: one sentence, then today's
 * games one line each, and the day's LP change with a sign and a word when the rank history holds it. PERSONAL BESTS: one
 * sentence, then the visitor's own records on a champion they pick (it starts on the champion of their newest game), with
 * the words NEW BEST where that newest game set one. Their own records only: not a ladder. CS AT 10 and GOLD AT 15 show
 * when the caller hands in the games TIME has opened for that champion. Takes the games already loaded as props.
 */

import { useMemo, useState } from 'react';
import { allBests, bestsHeadline, dayBounds, minuteBests, today } from '../lib/leaguebot/improve/bests';
import type { TimeGame } from '../lib/leaguebot/timescale';
import type { LpPoint, MatchSummary } from '../lib/leaguebot/types';
import { PLATE, PLATE_PRESSED } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import LeagueStat from './LeagueStat';

const dateWord = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).toUpperCase();

export default function LeagueBests({
  games,
  nameOf,
  lp,
  now,
  opened,
}: {
  games: readonly MatchSummary[];
  nameOf: (championId: number) => string;
  /** The rank history STATS already has, for the day's LP change. */
  lp?: readonly LpPoint[];
  /** The moment "today" is worked out from: read once by the caller, so the panel never changes by itself. */
  now: Date;
  /** The games TIME has opened minute by minute, and whose champion they are on. */
  opened?: { championId: number; games: readonly TimeGame[] } | null;
}) {
  const day = useMemo(() => today(games, dayBounds(now), nameOf, lp ?? []), [games, now, nameOf, lp]);
  const all = useMemo(() => allBests(games), [games]);
  const [picked, setPicked] = useState<number | null>(null);
  const shown = all.find((c) => c.championId === picked) ?? all.find((c) => c.championId === [...games].sort((a, b) => b.at - a.at)[0]?.championId) ?? all[0] ?? null;
  const minute = useMemo(() => (opened && shown && opened.championId === shown.championId ? minuteBests(opened.games) : []), [opened, shown]);

  return (
    <div className="space-y-3 p-2" data-bests>
      <section aria-label="Today" className="space-y-1" data-today>
        <p className="text-heading text-ink" data-today-headline>
          {day.headline}
        </p>
        {day.lp ? (
          <p className="text-label text-ink" data-today-lp>
            <span className="font-strong tabular-nums">{day.lp}</span>
          </p>
        ) : null}
        {day.lines.length > 0 ? (
          <ol className="space-y-1 text-label text-ink" data-today-lines>
            {day.lines.map((line) => (
              <li key={line.gameId} className="tabular-nums">
                {line.text}
              </li>
            ))}
          </ol>
        ) : null}
      </section>
      <section aria-label="Personal bests" className="space-y-2" data-records>
        <p className="text-heading text-ink" data-bests-headline>
          {bestsHeadline(all, nameOf, games)}
        </p>
        {shown ? (
          <>
            {/* R1201-35, "Keys, not typing": a key for each champion played, never a drop-down list. */}
            <div className="space-y-1" role="group" aria-labelledby="lb-bests-champion">
              <p id="lb-bests-champion" className="text-label text-ink">
                YOUR RECORDS ON
              </p>
              <div className="flex flex-wrap gap-2">
                {all.map((c) => (
                  <button key={c.championId} type="button" className={c.championId === shown.championId ? PLATE_PRESSED : PLATE} aria-pressed={c.championId === shown.championId} onClick={() => setPicked(c.championId)} data-bests-pick={c.championId} {...explain(`Shows your own records on ${nameOf(c.championId)}.`, `From your ${c.games} ${c.games === 1 ? 'game' : 'games'} on that champion read here.`)}>
                    {nameOf(c.championId).toUpperCase()} ({c.games}){c.newBests > 0 ? ' · NEW BEST' : ''}
                  </button>
                ))}
              </div>
            </div>
            <table className="w-full text-label text-ink" data-bests-rows>
              <caption className="text-left">
                YOUR OWN RECORDS ON {nameOf(shown.championId).toUpperCase()}, FROM {shown.games} {shown.games === 1 ? 'GAME' : 'GAMES'} READ HERE
              </caption>
              <thead>
                <tr className="text-left">
                  <th scope="col">STAT</th>
                  <th scope="col">RECORD</th>
                  <th scope="col">YOUR BEST</th>
                  <th scope="col">SET ON</th>
                  <th scope="col">FROM</th>
                </tr>
              </thead>
              <tbody>
                {shown.bests.map((best) => (
                  <tr key={best.key} className="rule-pixel" data-best={best.key}>
                    <th scope="row" className="text-left font-normal">
                      <LeagueStat label={best.label}>{best.label.toUpperCase()}</LeagueStat>
                    </th>
                    <td>{best.title}</td>
                    <td className="tabular-nums">
                      <span className="font-strong">{best.text}</span>
                      {best.isNew ? <span data-best-new> · NEW BEST</span> : null}
                    </td>
                    <td className="tabular-nums">{dateWord(best.at)}</td>
                    <td>{best.sample}</td>
                  </tr>
                ))}
                {minute.map((best) => (
                  <tr key={best.key} className="rule-pixel" data-best={best.key}>
                    <th scope="row" className="text-left font-normal">
                      <LeagueStat label={best.label}>{best.label.toUpperCase()}</LeagueStat>
                    </th>
                    <td>{best.title}</td>
                    <td className="font-strong tabular-nums">{best.value.toLocaleString('en-GB')}</td>
                    <td>-</td>
                    <td>{best.sample}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="text-label text-ink">
              YOUR OWN RECORDS ONLY, FROM THE GAMES READ HERE: NOT A LADDER. FEWEST DEATHS COUNTS GAMES OF 20 MINUTES OR MORE.
              {minute.length === 0 ? ' CS AT 10 AND GOLD AT 15 SHOW ONCE TIME HAS OPENED GAMES ON THIS CHAMPION.' : ''}
            </p>
          </>
        ) : null}
      </section>
    </div>
  );
}
