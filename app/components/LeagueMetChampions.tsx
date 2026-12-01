'use client';

/**
 * LEAGUEBOT 20, YOU HAVE MET BEFORE: the champions (SPEC-leaguebot-20.md, push 4, feature 14). The player's own record
 * against each enemy champion of one game, from the games LEAGUEBOT already loaded for them. One sentence first, then a
 * row a champion: games, wins, losses, and a sign with words (▲ more wins than losses, ▼ fewer, = level). Under five
 * games the row says FEW GAMES and no percentage; a champion never met says NOT MET.
 *
 * Plain props, nothing read here: `history` is the games STATS holds, `players` the ten of the live game or of the game
 * being reviewed (`LivePlayer[]` or `MatchPlayer[]` as they are), `myTeam` which side he is on. Where it sits on LIVE
 * and REVIEW (a chunk) is wiring. `iconOf` is the window's own champion-icon address (Riot's servers); without it the
 * names stand alone.
 */

import { useMemo } from 'react';
import { recordAgainst, type MetGame, type MetPlayer } from '../lib/leaguebot/met/met-before';
import LeagueIcon from './LeagueIcon';

export default function LeagueMetChampions({
  history,
  players,
  myTeam,
  nameOf,
  iconOf,
}: {
  history: readonly MetGame[];
  players: readonly MetPlayer[];
  myTeam: 100 | 200;
  nameOf: (championId: number) => string;
  iconOf?: (championId: number) => string | null;
}) {
  const result = useMemo(() => recordAgainst(history, players.filter((p) => p.team !== myTeam).map((p) => p.championId), nameOf), [history, players, myTeam, nameOf]);
  return (
    <div className="space-y-2 p-2" data-met-champions>
      <p className="text-heading text-ink" data-met-headline>
        {result.headline}
      </p>
      {result.rows.length > 0 && result.games > 0 ? (
        <table className="w-full text-label text-ink" data-met-table>
          <caption className="text-left">YOUR RECORD AGAINST EACH ENEMY CHAMPION, FROM YOUR LAST {result.games} {result.games === 1 ? 'GAME' : 'GAMES'}</caption>
          <thead>
            <tr className="text-left">
              <th scope="col">CHAMPION</th>
              <th scope="col">GAMES</th>
              <th scope="col">YOUR RECORD</th>
            </tr>
          </thead>
          <tbody>
            {result.rows.map((row) => (
              <tr key={row.championId} data-met-champion={row.championId}>
                <th scope="row" className="text-left font-normal">
                  <span className="flex items-center gap-1">
                    {iconOf ? <LeagueIcon src={iconOf(row.championId)} name={nameOf(row.championId)} size="sm" decorative /> : null}
                    {nameOf(row.championId).toUpperCase()}
                  </span>
                </th>
                <td className="tabular-nums">{row.games}</td>
                <td className={`tabular-nums ${row.winPct !== null ? 'font-strong' : ''}`} data-met-word>
                  {row.word}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      <p className="text-label text-ink">EVERY GAME WITH THAT CHAMPION ON THE OTHER TEAM COUNTS, WHATEVER LANE IT WAS IN. UNDER 5 GAMES THERE IS NO PERCENTAGE.</p>
    </div>
  );
}
