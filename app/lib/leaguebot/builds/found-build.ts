/**
 * What a found build (FIND A BUILD, SPEC-leaguebot-builds.md push 1) opens into: BUILD's planner and an item set, through
 * the rules those already keep (six places, one pair of boots, nothing twice, only what the Summoner's Rift shop sells).
 * And the answer the route gives. Pure.
 */

import type { Build } from '../build';
import { addToBlock, applySet, emptyBlocks, sixFrom, type SetDraft } from '../items/item-sets';
import type { StaticData } from '../static-data';
import type { FoundBuild } from './ugg-overview';

export type { BuildsAnswer, PatchBuild } from './ugg-overview';

/** The build's items in the order a game buys them: core, then each later slot's most played choice. */
export function buildItems(found: FoundBuild): number[] {
  const out: number[] = [];
  for (const id of [...found.core.items, ...found.later.map((options) => options[0]?.item ?? 0)]) if (id > 0 && !out.includes(id)) out.push(id);
  return out;
}

/** The planner's build with this one laid on it: its champion becomes the found build's, its level stays. */
export function plannerOf(found: FoundBuild, championId: number, base: Build, data: StaticData): { build: Build; placed: number } {
  const done = applySet(sixFrom(buildItems(found)), { ...base, championId }, data);
  return { build: done.build, placed: done.placed };
}

/** An item set in BUILD's three blocks: STARTING, CORE, SITUATIONAL (every later choice, most played first). */
export function itemSetOf(found: FoundBuild, name: string, data: StaticData): SetDraft {
  let draft: SetDraft = { ...emptyBlocks(), name };
  const put = (block: number, ids: number[]) => {
    for (const id of ids) draft = addToBlock(draft, block, id, data).draft;
  };
  put(0, found.start.items);
  put(1, found.core.items);
  put(2, found.later.flat().map((choice) => choice.item));
  return draft;
}
