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
import { FIELD_TIGHT, PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import LeagueStat from './LeagueStat';

export default function LeagueGoals({ who, games, source, store }: { /** The window's own `region:Name#TAG`: the goals kept are this player's only. */ who: string; games: readonly MatchSummary[]; source: 'mock' | 'supabase'; /** Handed in by the checks; otherwise this browser's. */ store?: GoalStore | null }) {
  const kept = useMemo(() => {
    if (store !== undefined) return store;
    const storage = browserKeep();
    return storage ? createGoalStore(storage, goalsKey(source, who)) : null;
  }, [store, source, who]);
  const [turn, setTurn] = useState(0);
  const [kindId, setKindId] = useState<GoalKindId>('deathsMax');
  const [target, setTarget] = useState<string>(String(goalKind('deathsMax').start));
  const [sure, setSure] = useState<string | null>(null);
  const [said, setSaid] = useState('');
  // `turn` moves when a goal is set or removed, so the list is read again.
  const goals = useMemo(() => (turn >= 0 ? (kept?.list() ?? []) : []), [kept, turn]);
  const progress = useMemo(() => goals.map((goal) => goalProgress(goal, games)), [goals, games]);
  const kind = goalKind(kindId);
  const full = goals.length >= GOALS_MAX && !goals.some((goal) => goal.kind === kindId);

  const pickKind = (id: GoalKindId) => {
    setKindId(id);
    setTarget(String(goalKind(id).start));
    setSaid('');
  };
  const set = () => {
    const asked = Number(target);
    if (!kept) {
      // No storage in this browser (blocked, or a private window): say that, not "type a number".
      setSaid("THIS BROWSER WOULDN'T SAVE IT.");
      return;
    }
    if (!Number.isFinite(asked) || target.trim() === '') {
      setSaid(`TYPE A NUMBER FROM ${kind.min} TO ${kind.max}.`);
      return;
    }
    const outcome = kept.set(kindId, asked);
    if (outcome === 'full') setSaid(`THREE GOALS ARE SET ALREADY. REMOVE ONE TO SET ANOTHER: THREE IS PLENTY TO HOLD IN MIND IN A GAME.`);
    else if (outcome === 'refused') setSaid("THIS BROWSER WOULDN'T SAVE IT.");
    else {
      setSaid(`GOAL SET: ${kind.say(clampTarget(kind, asked)).toUpperCase()}. YOUR NEXT GAME IS THE FIRST TO COUNT.`);
      setTurn((n) => n + 1);
    }
  };
  const remove = (id: string, text: string) => {
    if (sure !== id) {
      setSure(id);
      return;
    }
    kept?.remove(id);
    // The key just pressed goes away with its goal: the keyboard moves to the goal picker rather than being dropped.
    document.getElementById('lb-goal-kind')?.focus();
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
      <div className="flex flex-wrap items-end gap-2" data-goals-set>
        <label htmlFor="lb-goal-kind" className="flex min-w-0 flex-col text-label text-ink">
          A GOAL FOR YOUR NEXT GAMES
          <select id="lb-goal-kind" value={kindId} onChange={(event) => pickKind(event.target.value as GoalKindId)} className={`${FIELD_TIGHT} mt-1`} data-goal-kind>
            {GOAL_KINDS.map((k) => (
              <option key={k.id} value={k.id}>
                {k.pick}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor="lb-goal-target" className="flex flex-col text-label text-ink">
          HOW MANY ({kind.min} TO {kind.max})
          <input id="lb-goal-target" type="number" inputMode="decimal" min={kind.min} max={kind.max} step={kind.step} value={target} onChange={(event) => setTarget(event.target.value)} className={`${FIELD_TIGHT} mt-1`} data-goal-target />
        </label>
        <button type="button" className={PLATE} onClick={set} aria-disabled={full} data-goal-set {...explain(full ? 'Three goals are set already. Remove one first.' : 'Sets this goal. Only games you play from now on count for it.', 'Kept in this browser only.')}>
          {full ? '[ SET THIS GOAL ] · THREE ARE SET' : '[ SET THIS GOAL ]'}
        </button>
      </div>
      <p className="text-label text-ink" role="status" aria-live="polite" data-goals-said>
        {said || ' '}
      </p>
      <p className="text-label text-ink">{"A GOAL IS CHECKED AGAINST EACH RANKED GAME READ HERE. A CONTROL WARD BEFORE 10 MINUTES CAN'T BE A GOAL YET: THESE GAMES DON'T HOLD IT."}</p>
    </div>
  );
}
