'use client';

/**
 * LEAGUEBOT's IMPROVE tab (SPEC-leaguebot-20.md, push 5, features 17 to 20). One sentence first (what the tab rests on),
 * then ONE THING FOR THE NEXT GAME when the numbers give one, then three sections that fold: GOALS (open to begin with),
 * TODAY AND PERSONAL BESTS, and HABITS. The four panels are the gaming PC session's (`LeagueOneThing`, `LeagueGoals`,
 * `LeagueBests`, `LeagueHabits`); this file only places them and hands them what the window already holds.
 *
 * Nobody is asked anything here: the games are the ones STATS read, the habits come from the games already opened in
 * REVIEW (kept in this browser), the goals and the one thing are kept in this browser only. Nothing moves by itself: the
 * moment "today" is worked out from is read once, and ONE THING is picked when the tab is drawn (a goal set just now is
 * taken up the next time the tab is opened). No score, no rating of a player.
 */

import { useMemo, useState } from 'react';
import { openedGames } from '../lib/leaguebot/improve/opened';
import { browserStorage } from '../lib/leaguebot/review-store';
import type { RiotId } from '../lib/leaguebot/riot-id';
import { LEAGUEBOT_DATA_SOURCE } from '../lib/leaguebot/riot-id-store';
import { championName, itemBook, type StaticData } from '../lib/leaguebot/static-data';
import type { MatchSummary, Profile } from '../lib/leaguebot/types';
import LeagueBests from './LeagueBests';
import { AllKey, Chunk, useChunks, type ChunkPlan } from './LeagueChunks';
import LeagueGoals from './LeagueGoals';
import LeagueHabits from './LeagueHabits';
import LeagueOneThing from './LeagueOneThing';

/** The tab's first sentence: what everything on it is worked out from. */
export function improveHeadline(games: number, opened: number): string {
  if (games === 0) return 'No ranked solo games found for this player yet.';
  const from = `From your last ${games} ranked solo ${games === 1 ? 'game' : 'games'}`;
  if (opened === 0) return `${from}: your goals, today and your records. Open a game in REVIEW and your habits are read from it too.`;
  return `${from}, ${opened} of them opened in REVIEW: one thing for your next game, your goals, today, your records and your habits.`;
}

export default function LeagueImprove({
  who,
  id,
  region,
  profile,
  matches,
  data,
}: {
  /** The looked-up player (`EUW:name#tag`), so what was seen and kept is per player. */
  who: string;
  id: RiotId;
  region: string;
  profile: Profile | null;
  matches: MatchSummary[];
  data: StaticData | null;
}) {
  // Read once, so TODAY never changes by itself while the tab is open.
  const [today] = useState(() => new Date());
  const opened = useMemo(() => openedGames(browserStorage(), LEAGUEBOT_DATA_SOURCE, region, id, matches), [region, id, matches]);
  const book = useMemo(() => (data ? itemBook(data) : null), [data]);
  const name = (championId: number) => championName(data, championId);
  const newest = matches[0]?.id ?? '';
  const plan: ChunkPlan[] = [
    { id: 'goals', mark: newest },
    { id: 'today', mark: newest },
    { id: 'habits', mark: String(opened.length) },
  ];
  const chunks = useChunks('improve', who, plan, ['goals']);

  return (
    <div className="space-y-3 py-2" data-leaguebot-improve>
      <div className="flex flex-wrap items-start justify-between gap-2 px-2">
        <p className="text-heading text-ink" data-headline="improve">
          {improveHeadline(matches.length, opened.length)}
        </p>
        {matches.length > 0 ? <AllKey tab="improve" chunks={chunks} /> : null}
      </div>
      {matches.length > 0 ? (
        <>
          <LeagueOneThing who={who} source={LEAGUEBOT_DATA_SOURCE} matches={matches} opened={opened} book={book} focusAfter="lb-improve-goals-key" />
          <Chunk tab="improve" id="goals" title="GOALS" note="up to three, kept in this browser only" chunks={chunks}>
            <LeagueGoals who={who} games={matches} source={LEAGUEBOT_DATA_SOURCE} />
          </Chunk>
          <Chunk tab="improve" id="today" title="TODAY AND PERSONAL BESTS" note="your own records only: not a ladder" chunks={chunks}>
            <LeagueBests games={matches} nameOf={name} lp={profile?.lpHistory} now={today} />
          </Chunk>
          <Chunk tab="improve" id="habits" title="HABITS" count={opened.length} note="from the games you have opened in REVIEW" chunks={chunks}>
            <LeagueHabits games={opened} book={book} />
          </Chunk>
        </>
      ) : null}
    </div>
  );
}
