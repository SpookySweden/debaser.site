'use client';
/**
 * LIVE's ITEM SETS (R1201-37; Luke, 2026-12-01: "Also from LIVE"): the item sets saved on BUILD, each with a key that
 * applies it to the champion you are playing. Applying writes BUILD PLANNER's build (its champion becomes yours, its
 * level stays, its items become the set's), so BUILD opens on it. Asks nothing; kept in this browser only.
 */
import { useState } from 'react';
import { cleanBuild, type Build } from '../lib/leaguebot/build';
import { BUILD_DRAFT_KEY, BUILD_START_LEVEL } from '../lib/leaguebot/build-store';
import { applySet, appliedWords, itemSetsKey, savedSets, type ItemSet } from '../lib/leaguebot/items/item-sets';
import { browserStorage } from '../lib/leaguebot/review-store';
import { LEAGUEBOT_DATA_SOURCE } from '../lib/leaguebot/riot-id-store';
import type { StaticData } from '../lib/leaguebot/static-data';
import { PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { setSummary } from './LeagueItemSets';

const SHELF = itemSetsKey(LEAGUEBOT_DATA_SOURCE);

function plannerBuild(championId: number): Build {
  try {
    const raw = browserStorage()?.getItem(BUILD_DRAFT_KEY) ?? null;
    const held = raw === null ? null : cleanBuild(JSON.parse(raw));
    return { ...(held ?? { name: '', level: BUILD_START_LEVEL, items: [] }), championId };
  } catch {
    return { name: '', championId, level: BUILD_START_LEVEL, items: [] };
  }
}

export default function LeagueLiveSets({ data, championId, champion, onGo }: { data: StaticData | null; championId: number; champion: string; onGo?: (tab: 'build', chunk: string) => void }) {
  const [sets] = useState(() => savedSets(browserStorage(), SHELF));
  const [said, setSaid] = useState('');
  const [applied, setApplied] = useState(false);

  const apply = (set: ItemSet) => {
    if (!data) return setSaid("Riot's item list has not loaded yet, so nothing can be applied.");
    const done = applySet(set, plannerBuild(championId), data);
    const words = appliedWords(set, champion, done);
    if (done.placed === 0) return setSaid(words);
    try {
      browserStorage()?.setItem(BUILD_DRAFT_KEY, JSON.stringify(done.build));
    } catch {
      return setSaid('This browser would not keep the build, so nothing was applied.');
    }
    setApplied(true);
    setSaid(`${words} It is in BUILD PLANNER on BUILD.`);
  };

  return (
    <div className="space-y-2 px-2 py-2 text-label text-ink" data-live-sets>
      <div className="grid">
        <p className="col-start-1 row-start-1" role="status" aria-live="polite" data-live-sets-said>
          {said}
        </p>
        <p className="invisible col-start-1 row-start-1" aria-hidden="true">
          &nbsp;
          <br />
          &nbsp;
        </p>
      </div>
      {sets.length === 0 ? (
        <p>NO ITEM SET IS SAVED YET. MAKE ONE ON BUILD, UNDER ITEM SETS.</p>
      ) : (
        <ul className="space-y-1">
          {sets.map((set) => (
            <li key={set.id} className="flex flex-wrap items-center gap-2" data-live-set={set.id}>
              <span>{set.name.toUpperCase()}</span>
              <span>· {setSummary(set)}</span>
              <button type="button" className={PLATE} onClick={() => apply(set)} data-live-sets-apply={set.id} {...explain(`Puts ${set.name}'s items in BUILD PLANNER for ${champion}.`, set.kind === 'blocks' ? 'From the blocks last ticked on BUILD, in order.' : 'As many as six places and one pair of boots take.')}>
                [ APPLY TO {champion.toUpperCase()} ]
              </button>
            </li>
          ))}
        </ul>
      )}
      {onGo ? (
        <button type="button" className={PLATE} onClick={() => onGo('build', applied || sets.length > 0 ? 'plan' : 'sets')} data-live-sets-go {...explain(applied ? 'Opens BUILD on the planner with the set applied.' : 'Opens BUILD.', 'The game keeps going here; LIVE is one key away.')}>
          {applied ? '[ OPEN THE PLANNER ON BUILD ]' : sets.length > 0 ? '[ OPEN BUILD PLANNER ]' : '[ MAKE ONE ON BUILD ]'}
        </button>
      ) : null}
    </div>
  );
}
