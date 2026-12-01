'use client';

/**
 * LEAGUEBOT 20, YOU HAVE MET BEFORE (SPEC-leaguebot-20.md, push 4, feature 14), as LIVE and REVIEW show it: your own
 * record against each enemy champion of this game, then the players of this game who were in one of your recent
 * games. Both panels are the gaming PC session's (`LeagueMetChampions`, `LeagueMetPlayers`); this is the one place
 * that hands them the same games, names and icons.
 *
 * It asks nobody: `history` is the match history the window already holds for the looked-up player. `exceptGameId`
 * (REVIEW) leaves the game being read out of "before". The day it counts "3 DAYS AGO" from is read once, when the
 * panel is drawn, so nothing changes by itself.
 */

import { useCallback, useMemo, useState } from 'react';
import type { MetGame, MetPlayer, MetSelf } from '../lib/leaguebot/met/met-before';
import { championName, type StaticData } from '../lib/leaguebot/static-data';
import LeagueMetChampions from './LeagueMetChampions';
import LeagueMetPlayers from './LeagueMetPlayers';

export default function LeagueMet({
  history,
  me,
  players,
  myTeam,
  data,
  exceptGameId = null,
}: {
  history: readonly MetGame[];
  me: MetSelf;
  players: readonly MetPlayer[];
  myTeam: 100 | 200;
  data: StaticData | null;
  exceptGameId?: string | null;
}) {
  const nameOf = useCallback((championId: number) => championName(data, championId), [data]);
  const iconOf = useCallback((championId: number) => data?.champions.get(championId)?.icon ?? null, [data]);
  const before = useMemo(() => (exceptGameId === null ? history : history.filter((game) => game.id !== exceptGameId)), [history, exceptGameId]);
  const [now] = useState(() => Date.now());
  return (
    <div data-leaguebot-met>
      <LeagueMetChampions history={before} players={players} myTeam={myTeam} nameOf={nameOf} iconOf={iconOf} />
      <LeagueMetPlayers history={before} me={me} players={players} nameOf={nameOf} iconOf={iconOf} exceptGameId={exceptGameId} now={now} />
    </div>
  );
}
