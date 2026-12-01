'use client';

/**
 * LEAGUEBOT 20, YOU HAVE MET BEFORE: the players (SPEC-leaguebot-20.md, push 4, feature 14). A quiet line for each
 * player of one game who was in one of the looked-up player's recent games: with him or against him, how many times,
 * how those games went for him, and the last time. One sentence first; when nobody was, that sentence is all there is.
 *
 * A player is matched by the stable player id when the data carries one on both sides; today's data does not, so the
 * match is the whole Riot ID (name and tag together), and the note under the list says so. Never the name alone.
 *
 * Plain props, nothing read here: `history` is the games STATS holds, `me` the player looked up, `players` the ten of
 * the live game or the game being reviewed, `exceptGameId` the reviewed game's own id (so it is not counted as
 * "before"), `now` the clock for "3 DAYS AGO" (left out, no day is written). Where it sits on LIVE and REVIEW is wiring.
 */

import { useMemo } from 'react';
import { metPlayers, type MetGame, type MetPlayer, type MetSelf } from '../lib/leaguebot/met/met-before';
import LeagueIcon from './LeagueIcon';

export default function LeagueMetPlayers({
  history,
  me,
  players,
  nameOf,
  iconOf,
  exceptGameId,
  now,
}: {
  history: readonly MetGame[];
  me: MetSelf;
  players: readonly MetPlayer[];
  nameOf: (championId: number) => string;
  iconOf?: (championId: number) => string | null;
  exceptGameId?: string | null;
  now?: number | null;
}) {
  const result = useMemo(() => metPlayers(history, me, players, nameOf, { exceptGameId, now }), [history, me, players, nameOf, exceptGameId, now]);
  const byName = result.lines.some((line) => line.by === 'riot-id');
  return (
    <div className="space-y-1 p-2" data-met-players>
      <p className="text-label text-ink" data-met-headline>
        {result.headline}
      </p>
      {result.lines.length > 0 ? (
        <ul className="space-y-1 text-label text-ink" data-met-list>
          {result.lines.map((line) => (
            <li key={`${line.player.team}:${line.player.championId}:${line.player.name}#${line.player.tag}`} className="flex items-start gap-1" data-met-player={line.by}>
              {iconOf ? <LeagueIcon src={iconOf(line.player.championId)} name={nameOf(line.player.championId)} size="sm" decorative /> : null}
              <span className="min-w-0 break-words">{line.text}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {byName ? <p className="text-label text-ink" data-met-by>MATCHED BY THE WHOLE RIOT ID (NAME AND TAG TOGETHER): A PLAYER WHO CHANGED THEIRS SINCE IS NOT FOUND.</p> : null}
    </div>
  );
}
