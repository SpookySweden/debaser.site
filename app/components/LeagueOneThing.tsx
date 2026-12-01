'use client';

/**
 * LEAGUEBOT 20, ONE THING FOR THE NEXT GAME (SPEC-leaguebot-20.md, push 5, feature 19): ONE sentence, with the numbers
 * it rests on, picked by a fixed rule from the visitor's own goals (feature 18) and habits (feature 17): never by a
 * model. A key keeps it for the next game (in this browser only); after that game the panel says whether it happened
 * (`# IT HAPPENED` / `- NOT THIS GAME`, the goals' own marks and kind words). Nothing moves by itself: the verdict is
 * read when the games are, not on a timer.
 *
 * WHEN THE NUMBERS ARE THIN IT SAYS NOTHING: with no kept thing and nothing to pick, this draws nothing at all (so mount
 * it where an empty place is fine, or ask `pickThing` first).
 *
 * Plain props, nothing fetched: `who` is the window's own `region:Name#TAG`, `matches` the games STATS holds, `opened`
 * the games opened in REVIEW (`openedGames`), `book` the item prices (`itemBook(data)` or null). The goals are read from
 * the same browser store GOALS writes. `goalStore`, `store` and `now` are handed in by the checks.
 */

import { useMemo, useState } from 'react';
import { createGoalStore, goalProgress, goalsKey, type GoalStore } from '../lib/leaguebot/improve/goals';
import { habits, type HabitGame } from '../lib/leaguebot/improve/habits';
import { createThingStore, pickThing, thingKey, thingVerdict, type ThingStore } from '../lib/leaguebot/improve/one-thing';
import type { ItemBook } from '../lib/leaguebot/timescale';
import type { MatchSummary } from '../lib/leaguebot/types';
import { PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';

export default function LeagueOneThing({
  who,
  source,
  matches,
  opened,
  book,
  goalStore,
  store,
  now,
}: {
  who: string;
  source: 'mock' | 'supabase';
  matches: readonly MatchSummary[];
  opened: readonly HabitGame[];
  book: ItemBook | null;
  goalStore?: GoalStore | null;
  store?: ThingStore | null;
  now?: () => number;
}) {
  const goals = useMemo(() => goalStore ?? (typeof window === 'undefined' ? null : createGoalStore(window.localStorage, goalsKey(source))), [goalStore, source]);
  const things = useMemo(() => store ?? (typeof window === 'undefined' ? null : createThingStore(window.localStorage, thingKey(source))), [store, source]);
  const [turn, setTurn] = useState(0);
  // `turn` moves when the thing is kept or let go, so the store is read again.
  const kept = useMemo(() => (turn >= 0 ? (things?.get(who) ?? null) : null), [things, who, turn]);
  const picked = useMemo(
    () =>
      pickThing(
        (goals?.list() ?? []).map((goal) => goalProgress(goal, matches)),
        habits(opened, book),
      ),
    [goals, matches, opened, book],
  );
  const verdict = useMemo(() => (kept ? thingVerdict(kept, matches, opened, book) : null), [kept, matches, opened, book]);

  if (!kept && !picked) return null;
  const keep = () => {
    if (picked && things?.keep(who, picked, now ? now() : Date.now())) setTurn((n) => n + 1);
  };
  const letGo = () => {
    things?.clear();
    setTurn((n) => n + 1);
  };
  const judged = verdict?.state === 'happened' || verdict?.state === 'not';

  return (
    <div className="space-y-2 p-2" data-one-thing={kept ? 'kept' : 'offered'}>
      <p className="text-heading text-ink" data-one-thing-sentence>
        {kept ? kept.thing.sentence : picked?.sentence}
      </p>
      {kept && verdict ? (
        <p className={`text-label text-ink ${judged ? 'font-strong' : ''}`} role="status" data-one-thing-verdict={verdict.state}>
          {verdict.text}
        </p>
      ) : null}
      {kept ? (
        <button type="button" className={PLATE} onClick={letGo} data-one-thing-next {...explain(judged ? 'Lets this one go and picks the one thing for your next game afresh.' : 'Lets this one go without waiting for a game.', 'Kept in this browser only.')}>
          {judged ? '[ PICK THE NEXT ONE ]' : '[ LET IT GO ]'}
        </button>
      ) : (
        <button type="button" className={PLATE} onClick={keep} data-one-thing-keep {...explain('Keeps this for your next game. After that game this place says whether it happened.', 'Kept in this browser only.')}>
          {"[ I'LL TRY THIS NEXT GAME ]"}
        </button>
      )}
      <p className="text-label text-ink">ONE THING ONLY, PICKED BY A FIXED RULE FROM YOUR OWN GOALS AND HABITS: THE SAME GAMES ALWAYS GIVE THE SAME SENTENCE.</p>
    </div>
  );
}
