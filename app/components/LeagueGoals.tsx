'use client';

/**
 * LEAGUEBOT 20, GOALS (SPEC-leaguebot-20.md, push 5, feature 18): up to three goals the visitor sets for themselves.
 * One sentence first; then each goal with how the last game did, the run of ticks in words, and a text bar of the last
 * ten games (letters in a box: `#` ticked, `-` not this game; its words are read out instead of the letters). Kind words
 * throughout, no confetti, and nothing moves by itself: a goal is ticked when the games are read, not on a timer.
 * Goals are kept in this browser only. It takes the games STATS already loaded as a prop; where it sits is wiring.
 */

import { useMemo, useState } from 'react';
import { BAR_GAMES, browserKeep, clampTarget, createGoalStore, GOAL_KINDS, goalKind, goalProgress, GOALS_MAX, goalsHeadline, goalsKey, type GoalKindId, type GoalStore } from '../lib/leaguebot/improve/goals';
import type { MatchSummary } from '../lib/leaguebot/types';
import { PLATE, PLATE_PRESSED } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import LeagueStat from './LeagueStat';

export default function LeagueGoals({ who, games, source, store, onChange }: { /** The window's own `region:Name#TAG`: the goals kept are this player's only. */ who: string; games: readonly MatchSummary[]; source: 'mock' | 'supabase'; /** Handed in by the checks; otherwise this browser's. */ store?: GoalStore | null; /** Told when a goal is set or removed (IMPROVE's next-step card follows it). */ onChange?: () => void }) {
  const kept = useMemo(() => {
    if (store !== undefined) return store;
    const storage = browserKeep();
    return storage ? createGoalStore(storage, goalsKey(source, who)) : null;
  }, [store, source, who]);
  const [turn, setTurn] = useState(0);
  const [kindId, setKindId] = useState<GoalKindId>('deathsMax');
  const [target, setTarget] = useState<number>(goalKind('deathsMax').start);
  const [sure, setSure] = useState<string | null>(null);
  const [said, setSaid] = useState('');
  // `turn` moves when a goal is set or removed, so the list is read again.
  const goals = useMemo(() => (turn >= 0 ? (kept?.list() ?? []) : []), [kept, turn]);
  const progress = useMemo(() => goals.map((goal) => goalProgress(goal, games)), [goals, games]);
  const kind = goalKind(kindId);
  const full = goals.length >= GOALS_MAX && !goals.some((goal) => goal.kind === kindId);

  const pickKind = (id: GoalKindId) => {
    setKindId(id);
    setTarget(goalKind(id).start);
    setSaid('');
  };
  /** [ - ] and [ + ]: one step, never past the ends (at an end the key stays and says so, so the keyboard isn't dropped). */
  const nudge = (by: -1 | 1) => {
    const next = clampTarget(kind, target + by * kind.step);
    if (next === target) return setSaid(by < 0 ? `${kind.min} IS THE LEAST.` : `${kind.max} IS THE MOST.`);
    setTarget(next);
    setSaid('');
  };
  const set = () => {
    const asked = target;
    if (!kept) {
      // No storage in this browser (blocked, or a private window): say that.
      setSaid("THIS BROWSER WOULDN'T SAVE IT.");
      return;
    }
    const outcome = kept.set(kindId, asked);
    if (outcome === 'full') setSaid(`THREE GOALS ARE SET ALREADY. REMOVE ONE TO SET ANOTHER: THREE IS PLENTY TO HOLD IN MIND IN A GAME.`);
    else if (outcome === 'refused') setSaid("THIS BROWSER WOULDN'T SAVE IT.");
    else {
      setSaid(`GOAL SET: ${kind.say(clampTarget(kind, asked)).toUpperCase()}. YOUR NEXT GAME IS THE FIRST TO COUNT.`);
      setTurn((n) => n + 1);
      onChange?.();
    }
  };
  const remove = (id: string, text: string) => {
    if (sure !== id) {
      setSure(id);
      return;
    }
    kept?.remove(id);
    // The key just pressed goes away with its goal: the keyboard moves to the goal picker rather than being dropped.
    document.querySelector<HTMLElement>('[data-goal-kind][aria-pressed="true"]')?.focus();
    onChange?.();
    setSure(null);
    setSaid(`GOAL REMOVED: ${text.toUpperCase()}.`);
    setTurn((n) => n + 1);
  };

  return (
    <div className="space-y-2 p-2" data-goals>
      <p className="text-heading text-ink" data-goals-headline>
        {goalsHeadline(progress)}
      </p>
      {progress.length > 0 ? (
        <ul className="space-y-2" data-goals-list>
          {progress.map((p) => (
            <li key={p.goal.id} className="frame min-w-0 space-y-1 p-2" data-goal={p.goal.kind}>
              <p className="text-label text-ink">
                <LeagueStat label={goalKind(p.goal.kind).label}>{goalKind(p.goal.kind).label.toUpperCase()}</LeagueStat> · <span className="font-strong">{p.text.toUpperCase()}</span>
              </p>
              <p className="text-label text-ink" data-goal-words>
                {p.words}
              </p>
              <p className="text-label text-ink">
                <span className="tabular-nums" role="img" aria-label={`The last ${BAR_GAMES} games, oldest first: ${p.barWords}.`} data-goal-bar>
                  {p.bar}
                </span>{' '}
                THE LAST {BAR_GAMES} GAMES, OLDEST ON THE LEFT · # TICKED · - NOT THIS GAME · ? NO NUMBER
              </p>
              <button type="button" className={PLATE} onClick={() => remove(p.goal.id, p.text)} data-goal-remove {...explain(sure === p.goal.id ? `Press again to remove this goal. Its run is forgotten.` : `Removes this goal, after a second press.`)}>
                {sure === p.goal.id ? '[ PRESS AGAIN TO REMOVE ]' : '[ REMOVE ]'}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {/* R1201-35, Luke's "Keys, not typing": a key for each kind of goal and [ - ] [ + ] for how many, never a field. */}
      <div className="space-y-2" role="group" aria-labelledby="lb-goal-kind-words" data-goals-set>
        <p id="lb-goal-kind-words" className="text-label text-ink">
          A GOAL FOR YOUR NEXT GAMES
        </p>
        <div className="flex flex-wrap gap-2">
          {GOAL_KINDS.map((k) => (
            <button key={k.id} type="button" className={k.id === kindId ? PLATE_PRESSED : PLATE} aria-pressed={k.id === kindId} onClick={() => pickKind(k.id)} data-goal-kind={k.id} {...explain(`Makes the goal: ${k.pick.toLowerCase()}.`, `How many starts at ${k.start}; change it with [ - ] and [ + ].`)}>
              {k.pick}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-label text-ink">
          <span>HOW MANY ({kind.min} TO {kind.max}):</span>
          <button type="button" className={PLATE} aria-disabled={target <= kind.min} onClick={() => nudge(-1)} data-goal-less {...explain(`Lowers it by ${kind.step}.`, `${kind.min} is the least.`)}>
            [ - ]
          </button>
          <span className="font-strong tabular-nums" data-goal-target>
            {kind.say(target).toUpperCase()}
          </span>
          <button type="button" className={PLATE} aria-disabled={target >= kind.max} onClick={() => nudge(1)} data-goal-more {...explain(`Raises it by ${kind.step}.`, `${kind.max} is the most.`)}>
            [ + ]
          </button>
          <button type="button" className={PLATE} onClick={set} aria-disabled={full} data-goal-set {...explain(full ? 'Three goals are set already. Remove one first.' : 'Sets this goal. Only games you play from now on count for it.', 'Kept in this browser only.')}>
            {full ? '[ SET THIS GOAL ] · THREE ARE SET' : '[ SET THIS GOAL ]'}
          </button>
        </div>
      </div>
      <p className="text-label text-ink" role="status" aria-live="polite" data-goals-said>
        {said || ' '}
      </p>
      <p className="text-label text-ink">{"A GOAL IS CHECKED AGAINST EACH RANKED GAME READ HERE. A CONTROL WARD BEFORE 10 MINUTES CAN'T BE A GOAL YET: THESE GAMES DON'T HOLD IT."}</p>
    </div>
  );
}
