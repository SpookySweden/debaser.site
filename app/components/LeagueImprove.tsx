'use client';

/**
 * LEAGUEBOT's IMPROVE tab (SPEC-leaguebot-20.md, push 5, features 17 to 20; made friendlier by R1201-35). One sentence
 * first (what the tab rests on), then ONE THING FOR THE NEXT GAME when the numbers give one, then always the card naming
 * the next step to take with a key to it; then three numbered steps that fold: STEP 1 GOALS (open to begin with), STEP 2 HABITS,
 * STEP 3 TODAY AND PERSONAL BESTS. Nothing on the tab is typed: every choice is a key. The four panels are the gaming PC session's (`LeagueOneThing`, `LeagueGoals`,
 * `LeagueBests`, `LeagueHabits`); this file only places them and hands them what the window already holds.
 *
 * Nobody is asked anything here: the games are the ones STATS read, the habits come from the games already opened in
 * REVIEW (kept in this browser), the goals and the one thing are kept in this browser only. Nothing moves by itself: the
 * moment "today" is worked out from is read once, and ONE THING is picked when the tab is drawn (a goal set just now is
 * taken up the next time the tab is opened). No score, no rating of a player.
 */

import { useMemo, useState } from 'react';
import { browserKeep, createGoalStore, goalsKey } from '../lib/leaguebot/improve/goals';
import { openedGames } from '../lib/leaguebot/improve/opened';
import { browserStorage } from '../lib/leaguebot/review-store';
import type { RiotId } from '../lib/leaguebot/riot-id';
import { LEAGUEBOT_DATA_SOURCE } from '../lib/leaguebot/riot-id-store';
import { championName, itemBook, type StaticData } from '../lib/leaguebot/static-data';
import type { MatchSummary, Profile } from '../lib/leaguebot/types';
import { PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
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

/** The next of the three steps to take (R1201-35): a goal first, then a game opened in REVIEW, then today and records. */
export function nextStep(goals: number, opened: number): { step: 1 | 2 | 3; chunk: 'goals' | 'habits' | 'today'; sentence: string } {
  if (goals === 0) return { step: 1, chunk: 'goals', sentence: 'Start with step 1: pick one goal for your next games.' };
  if (opened === 0) return { step: 2, chunk: 'habits', sentence: 'Next is step 2: after your next game, open it in REVIEW and your habits are read from it.' };
  return { step: 3, chunk: 'today', sentence: 'Step 3: see how today went, against your own records.' };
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
  // R1201-35 (Luke: "Three numbered steps"): the tab's sections in the order they are used: pick a goal, play and open
  // the game in REVIEW (habits), see how it went (today and records). The ids stay, so what was open stays open.
  const plan: ChunkPlan[] = [
    { id: 'goals', mark: newest },
    { id: 'habits', mark: String(opened.length) },
    { id: 'today', mark: newest },
  ];
  const chunks = useChunks('improve', who, plan, ['goals']);
  // How many goals are set, read again when GOALS says one was set or removed (the next-step card follows it).
  const [goalTurn, setGoalTurn] = useState(0);
  const goalCount = useMemo(() => {
    if (goalTurn < 0) return 0;
    const storage = browserKeep();
    return storage ? createGoalStore(storage, goalsKey(LEAGUEBOT_DATA_SOURCE, who)).list().length : 0;
  }, [who, goalTurn]);
  const next = nextStep(goalCount, opened.length);

  // R1201-35 (Luke: "One card first" and "Three numbered steps"; the coordinator's ruling, 2026-12-01: the step card is
  // always seen). ONE THING keeps the top place when it has a sentence; this card, naming the next step with a key to
  // it, sits directly under it (or first, when ONE THING has nothing), and the three steps follow.
  const stepCard = (
    <div className="frame flex flex-wrap items-center justify-between gap-2 px-2 py-1" data-improve-next={next.step}>
      <p className="min-w-0 flex-1 text-heading text-ink" data-improve-next-sentence>
        {next.sentence}
      </p>
      <button type="button" className={PLATE} onClick={() => chunks.go(next.chunk)} data-improve-next-go {...explain(`Opens step ${next.step} below and puts the keyboard on it.`, 'The other steps stay as they are.')}>
        [ GO TO STEP {next.step} ]
      </button>
    </div>
  );

  return (
    <div className="space-y-2 py-1" data-leaguebot-improve>
      <div className="flex flex-wrap items-start justify-between gap-2 px-2">
        <p className="min-w-0 flex-1 text-heading text-ink" data-headline="improve">
          {improveHeadline(matches.length, opened.length)}
        </p>
        {matches.length > 0 ? <AllKey tab="improve" chunks={chunks} /> : null}
      </div>
      {matches.length > 0 ? (
        <>
          <LeagueOneThing who={who} source={LEAGUEBOT_DATA_SOURCE} matches={matches} opened={opened} book={book} focusAfter="lb-improve-goals-key" />
          {stepCard}
          <Chunk tab="improve" id="goals" title="STEP 1 · GOALS" note="pick up to three for your next games, kept in this browser only" chunks={chunks}>
            <LeagueGoals who={who} games={matches} source={LEAGUEBOT_DATA_SOURCE} onChange={() => setGoalTurn((n) => n + 1)} />
          </Chunk>
          <Chunk tab="improve" id="habits" title="STEP 2 · HABITS" count={opened.length} note="play, then open the game in REVIEW: your habits are read from it" chunks={chunks}>
            <LeagueHabits games={opened} book={book} />
          </Chunk>
          <Chunk tab="improve" id="today" title="STEP 3 · TODAY AND PERSONAL BESTS" note="how it went, against your own records only: not a ladder" chunks={chunks}>
            <LeagueBests games={matches} nameOf={name} lp={profile?.lpHistory} now={today} />
          </Chunk>
        </>
      ) : null}
    </div>
  );
}
