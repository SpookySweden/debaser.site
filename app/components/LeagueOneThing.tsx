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

import { useMemo, useState, type ReactNode } from 'react';
import { browserKeep, createGoalStore, goalProgress, goalsKey, type GoalStore } from '../lib/leaguebot/improve/goals';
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
  focusAfter,
  fallback,
}: {
  who: string;
  source: 'mock' | 'supabase';
  matches: readonly MatchSummary[];
  opened: readonly HabitGame[];
  book: ItemBook | null;
  goalStore?: GoalStore | null;
  store?: ThingStore | null;
  now?: () => number;
  /** The id of a key that is always on the page: where the keyboard goes when this panel has nothing left to draw. */
  focusAfter?: string;
  /** Drawn in this panel's place when it has nothing to say (IMPROVE's next-step card, R1201-35). */
  fallback?: ReactNode;
}) {
  // The goals read are this player's own (the key GOALS writes); a browser that refuses storage gives no store, not a crash.
  const goals = useMemo(() => {
    if (goalStore !== undefined) return goalStore;
    const storage = browserKeep();
    return storage ? createGoalStore(storage, goalsKey(source, who)) : null;
  }, [goalStore, source, who]);
  const things = useMemo(() => {
    if (store !== undefined) return store;
    const storage = browserKeep();
    return storage ? createThingStore(storage, thingKey(source)) : null;
  }, [store, source]);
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

  if (!kept && !picked) return fallback ?? null;
  const keep = () => {
    if (picked && things?.keep(who, picked, now ? now() : Date.now())) setTurn((n) => n + 1);
  };
  const letGo = () => {
    things?.clear();
    // Nothing to offer in its place: this panel goes away with the key just pressed, so the keyboard moves to the key
    // named by `focusAfter` rather than being dropped at the top of the page.
    if (!picked && focusAfter) document.getElementById(focusAfter)?.focus();
    setTurn((n) => n + 1);
  };
  const judged = verdict?.state === 'happened' || verdict?.state === 'not';

  return (
    <div className="space-y-2 p-2" data-one-thing={kept ? 'kept' : 'offered'}>
      <p className="text-heading text-ink" data-one-thing-sentence>
        {kept ? kept.thing.sentence : picked?.sentence}
      </p>
      {/* Always drawn, blank until something is kept: pressing the key must not push the page down ("nothing moves"). */}
      <p className={`text-label text-ink ${judged ? 'font-strong' : ''}`} role="status" data-one-thing-verdict={kept && verdict ? verdict.state : 'none'}>
        {kept && verdict ? verdict.text : '\u00a0'}
      </p>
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
