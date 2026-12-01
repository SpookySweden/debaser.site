'use client';

/**
 * LEAGUEBOT 20, HABITS (SPEC-leaguebot-20.md, push 5, feature 17): what the visitor usually does, from the games they
 * have opened in REVIEW. One sentence first (the one habit that stands out, or that nothing does), then a row a habit:
 * the usual, what it rests on, and the newest game against that usual with a sign AND a word (▲ MORE / LATER, ▼ FEWER /
 * EARLIER, = SAME), or FEW GAMES under five opened games. Then deaths by five-minute band as plain numbers.
 *
 * Plain props, nothing read or kept here: `games` are the opened games (`openedGames` in `improve/opened.ts` reads them
 * from this browser's review store), `book` the item prices the window already has (`itemBook(data)`; null until Riot's
 * data is in, and then the unspent-gold row says so). Where it sits on STATS (a chunk) is wiring. No score, no rating.
 */

import { useMemo } from 'react';
import { habits, type HabitGame } from '../lib/leaguebot/improve/habits';
import type { ItemBook } from '../lib/leaguebot/timescale';
import LeagueStat from './LeagueStat';

export default function LeagueHabits({ games, book }: { games: readonly HabitGame[]; book: ItemBook | null }) {
  const result = useMemo(() => habits(games, book), [games, book]);
  return (
    <div className="space-y-2 p-2" data-habits>
      <p className="text-heading text-ink" data-habits-headline>
        {result.headline}
      </p>
      {result.games > 0 ? (
        <table className="w-full text-label text-ink" data-habits-table>
          <caption className="text-left">
            YOUR HABITS, FROM {result.games} OPENED {result.games === 1 ? 'GAME' : 'GAMES'} ({result.wholeGames} WITH THE WHOLE GAME)
          </caption>
          <thead>
            <tr className="text-left">
              <th scope="col">HABIT</th>
              <th scope="col">YOUR USUAL</th>
              <th scope="col">FROM</th>
              <th scope="col">LAST GAME</th>
              <th scope="col">LAST GAME AGAINST YOUR USUAL</th>
            </tr>
          </thead>
          <tbody>
            {result.rows.map((row) => (
              <tr key={row.key} data-habit={row.key}>
                <th scope="row" className={`text-left ${row.stands ? 'font-strong' : 'font-normal'}`}>
                  <LeagueStat label={row.label}>{row.title}</LeagueStat>
                  {row.stands ? <span data-habit-stands> · STANDS OUT</span> : null}
                </th>
                <td className="tabular-nums">{row.usual}</td>
                <td className="tabular-nums">{row.basis}</td>
                <td className="tabular-nums">{row.last}</td>
                <td className={`tabular-nums ${/^[▲▼]/.test(row.word) ? 'font-strong' : ''}`} data-habit-word>
                  {row.word}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      {result.bands.length > 0 ? (
        <p className="text-label text-ink tabular-nums" data-habit-bands>
          DEATHS BY FIVE MINUTES: {result.bands.map((b) => `${b.words} · ${b.deaths}`).join(' | ')}
        </p>
      ) : null}
      <p className="text-label text-ink">
        READ FROM THE GAMES YOU HAVE OPENED IN REVIEW, WHICH THIS BROWSER KEEPS. GOLD UNSPENT AND PLACES COME FROM ONCE-A-MINUTE SAMPLES: THEY ARE ABOUT RIGHT, NOT EXACT.
      </p>
    </div>
  );
}
