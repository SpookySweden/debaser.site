'use client';
/**
 * BUILD's ITEM SETS (R1201-37; SPEC-leaguebot-20.md, "Item sets"): item sets saved by name in this browser only, in
 * both of Luke's shapes: the game's named blocks (applied from the ticked ones) and plain six-item sets. APPLY TO puts
 * a set in the planner above for its champion; LIVE has the same key (`LeagueLiveSets.tsx`). The rules, the shelf and
 * every refusal in words are `items/item-sets.ts`. Riot's own item pictures load from Data Dragon beside each name.
 */
import { useEffect, useRef, useState } from 'react';
import { findItems, type Build } from '../lib/leaguebot/build';
import {
  addBlock,
  addToBlock,
  applySet,
  appliedWords,
  BLOCK_ITEMS_MAX,
  BLOCK_NAME_MAX,
  BLOCKS_MAX,
  copySet,
  draftOfSet,
  emptyBlocks,
  itemSetsKey,
  removeBlock,
  removeSet,
  renameBlock,
  savedSets,
  saveSet,
  setProblems,
  SET_NAME_MAX,
  SETS_KEPT,
  sixFrom,
  takeFromBlock,
  tickSaved,
  type ItemSet,
  type SetDraft,
  type SetStep,
} from '../lib/leaguebot/items/item-sets';
import { browserStorage } from '../lib/leaguebot/review-store';
import { LEAGUEBOT_DATA_SOURCE } from '../lib/leaguebot/riot-id-store';
import type { StaticData } from '../lib/leaguebot/static-data';
import { FIELD_TIGHT, PLATE, PLATE_PRESSED } from '../lib/ui/controls';
import { explain, NOTE } from '../lib/ui/explain';
import LeagueIcon from './LeagueIcon';

const SHELF = itemSetsKey(LEAGUEBOT_DATA_SOURCE);
/** How many found items are listed. */
const SHOWN = 8;

export function setSummary(set: ItemSet): string {
  if (set.kind === 'six') return `${set.items.length} ${set.items.length === 1 ? 'ITEM' : 'ITEMS'}`;
  const ticked = set.blocks.filter((b) => b.ticked).length;
  return `${set.blocks.length} ${set.blocks.length === 1 ? 'BLOCK' : 'BLOCKS'}, ${ticked} TICKED`;
}

export default function LeagueItemSets({ data, build, champion, onApply }: { data: StaticData; build: Build; champion: string; onApply: (next: Build, words: string) => void }) {
  const [sets, setSets] = useState(() => savedSets(browserStorage(), SHELF));
  const [draft, setDraft] = useState<SetDraft | null>(null);
  const [target, setTarget] = useState(0);
  const [typed, setTyped] = useState('');
  const [said, setSaid] = useState('');
  const [removing, setRemoving] = useState<string | null>(null);
  const focusNext = useRef<string[] | null>(null);
  useEffect(() => {
    const wanted = focusNext.current;
    if (wanted === null) return;
    focusNext.current = null;
    for (const selector of wanted) {
      const key = document.querySelector<HTMLElement>(selector);
      if (key && !key.matches(':disabled')) return key.focus();
    }
  });

  const itemName = (id: number) => data.items.get(id)?.name ?? `Item ${id}`;
  const say = (words: string) => {
    setRemoving(null);
    setSaid(words);
  };
  const step = ({ draft: next, why }: SetStep, done: string) => {
    setDraft(next);
    say(why ?? done);
  };

  const apply = (set: ItemSet) => {
    const applied = applySet(set, build, data);
    const words = appliedWords(set, champion, applied);
    if (applied.placed > 0) onApply(applied.build, words);
    say(applied.placed > 0 ? `${words} It is in BUILD PLANNER above.` : words);
  };
  const tick = (set: ItemSet, at: number, ticked: boolean) => {
    const next = tickSaved(browserStorage(), set.id, at, ticked, SHELF);
    if (!next) return say('This browser would not keep the tick.');
    setSets(next);
    say(`${set.blocks[at]?.name ?? 'The block'} ${ticked ? 'ticked: it is applied' : 'unticked: it is left out'} when ${set.name} is applied.`);
  };
  const edit = (set: ItemSet) => {
    setDraft(draftOfSet(set));
    setTarget(0);
    say(`${set.name} is open below. Change anything and press SAVE to keep it.`);
    focusNext.current = ['[data-sets-name]'];
  };
  const copy = (set: ItemSet) => {
    const result = copySet(browserStorage(), set.id, SHELF);
    if (!result.ok) return say(result.why[0]);
    setSets(result.sets);
    say(`Copied as ${result.set.name}.`);
  };
  const remove = (set: ItemSet) => {
    if (removing !== set.id) {
      setRemoving(set.id);
      return setSaid(`Press REMOVE again to remove ${set.name}. Anything else keeps it.`);
    }
    const left = removeSet(browserStorage(), set.id, SHELF);
    if (!left) return say('This browser would not let the set be removed.');
    setSets(left);
    if (draft?.id === set.id) setDraft({ ...draft, id: null });
    focusNext.current = ['[data-sets-new-blocks]'];
    say(`${set.name} removed.`);
  };
  const freshBlocks = () => {
    setDraft(emptyBlocks());
    setTarget(0);
    say('A new set of blocks: name it, then put items in its blocks.');
    focusNext.current = ['[data-sets-name]'];
  };
  const freshSix = () => {
    setDraft(sixFrom(build.items));
    say(build.items.length === 0 ? 'A new six-item set: the planner has no items yet, so put some in it first.' : `A new six-item set with the planner's ${build.items.length} ${build.items.length === 1 ? 'item' : 'items'}: name it and press SAVE.`);
    focusNext.current = ['[data-sets-name]'];
  };
  const save = () => {
    if (!draft) return;
    const result = saveSet(browserStorage(), draft, SHELF);
    if (!result.ok) return say(`NOT SAVED: ${result.why[0]}${result.why.length > 1 ? ` (and ${result.why.length - 1} more below)` : ''}`);
    const over = draft.id !== null;
    setSets(result.sets);
    setDraft(draftOfSet(result.set));
    say(over ? `Saved over ${result.set.name}.` : `Saved as ${result.set.name}: ${result.sets.length} of ${SETS_KEPT} sets kept in this browser.`);
  };

  const problems = draft ? setProblems(draft) : [];
  const found = draft?.kind === 'blocks' && typed.trim() ? findItems(data, typed).slice(0, SHOWN) : [];
  const targetBlock = draft?.kind === 'blocks' ? (draft.blocks[target] ?? draft.blocks[0]) : null;
  const targetAt = draft && targetBlock ? draft.blocks.indexOf(targetBlock) : 0;
  const targetName = targetBlock ? targetBlock.name.trim() || `BLOCK ${targetAt + 1}` : '';

  return (
    <div className="space-y-3 px-2 py-2" data-item-sets>
      {/* What the last press did. Its box is always two lines tall, so a sentence arriving moves nothing below it. */}
      <div className="grid text-label text-ink">
        <p className="col-start-1 row-start-1" role="status" aria-live="polite" data-sets-said>
          {said}
        </p>
        <p className="invisible col-start-1 row-start-1" aria-hidden="true">
          &nbsp;
          <br />
          &nbsp;
        </p>
      </div>

      <section aria-labelledby="lb-sets-saved" className="space-y-1" data-sets-saved>
        <h4 id="lb-sets-saved" className="text-label tabular-nums text-ink">
          SAVED SETS: {sets.length} OF {SETS_KEPT}, IN THIS BROWSER ONLY
        </h4>
        {sets.length === 0 ? <p className="text-label text-ink">NONE YET. A SET IS SAVED ONCE IT HAS A NAME AND AN ITEM.</p> : null}
        <ul className="space-y-2">
          {sets.map((set) => (
            <li key={set.id} className="rule-pixel space-y-1 py-1 text-label text-ink" data-sets-set={set.id}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-ink">{set.name.toUpperCase()}</span>
                <span>· {setSummary(set)}</span>
                <button type="button" className={PLATE} onClick={() => apply(set)} data-sets-apply={set.id} {...explain(`Puts ${set.name}'s items in BUILD PLANNER for ${champion}.`, set.kind === 'blocks' ? 'From the ticked blocks, in order, as many as six places and one pair of boots take.' : 'As many as six places and one pair of boots take.')}>
                  [ APPLY TO {champion.toUpperCase()} ]
                </button>
                <button type="button" className={PLATE} onClick={() => edit(set)} data-sets-edit={set.id} {...explain(`Opens ${set.name} below to change it.`, 'Nothing changes until SAVE.')}>
                  [ EDIT ]
                </button>
                <button type="button" className={PLATE} onClick={() => copy(set)} data-sets-copy={set.id} {...explain(`Saves a second set with ${set.name}'s items, named with a number.`, `Up to ${SETS_KEPT} sets are kept.`)}>
                  [ COPY ]
                </button>
                <button type="button" className={removing === set.id ? PLATE_PRESSED : PLATE} onClick={() => remove(set)} data-sets-remove={set.id} {...explain(`Removes ${set.name} from this browser.`, `The first press asks; a second removes it. ${NOTE.undo}`)}>
                  {removing === set.id ? '[ PRESS AGAIN TO REMOVE ]' : '[ REMOVE ]'}
                </button>
              </div>
              {set.kind === 'blocks' ? (
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  {set.blocks.map((block, at) => (
                    <label key={`${set.id}-${at}`} className="flex items-center gap-1">
                      <input type="checkbox" checked={block.ticked} onChange={(event) => tick(set, at, event.target.checked)} data-sets-tick={`${set.id}:${at}`} {...explain(`Whether ${block.name} is applied with ${set.name}.`, 'Kept, so LIVE applies the same blocks.')} />
                      {block.name} ({block.items.length})
                    </label>
                  ))}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap gap-2">
        <button type="button" className={PLATE} onClick={freshBlocks} data-sets-new-blocks {...explain('Starts a set of blocks like the game\'s own: STARTING, CORE, SITUATIONAL.', 'Free of any champion; blocks can be renamed, added and removed.')}>
          [ NEW SET OF BLOCKS ]
        </button>
        <button type="button" className={PLATE} onClick={freshSix} data-sets-new-six {...explain("Starts a six-item set from the planner's items as they are now.", 'For any champion.')}>
          [ NEW SIX-ITEM SET FROM THE PLANNER ]
        </button>
      </div>

      {draft ? (
        <section aria-labelledby="lb-sets-editor" className="space-y-2" data-sets-editor={draft.kind}>
          <h4 id="lb-sets-editor" className="text-label text-ink">
            {draft.id === null ? 'NEW' : 'CHANGING'} {draft.kind === 'six' ? 'SIX-ITEM SET' : 'SET OF BLOCKS'}
          </h4>
          <label className="flex flex-wrap items-center gap-1 text-label text-ink">
            NAME:
            <input type="text" value={draft.name} maxLength={SET_NAME_MAX} onChange={(event) => setDraft({ ...draft, name: event.target.value })} className={FIELD_TIGHT} data-sets-name {...explain('The name this set is saved under.', `Up to ${SET_NAME_MAX} letters; no two sets share a name.`)} />
          </label>

          {draft.kind === 'six' ? (
            <div className="space-y-1 text-label text-ink">
              <ol className="flex flex-wrap gap-x-4 gap-y-1" data-sets-six-items>
                {draft.items.map((id) => (
                  <li key={id} className="flex items-center gap-1">
                    <LeagueIcon src={data.items.get(id)?.icon} name={itemName(id)} size="sm" decorative />
                    {itemName(id).toUpperCase()}
                  </li>
                ))}
              </ol>
              {draft.items.length === 0 ? <p>NO ITEMS: PUT SOME IN BUILD PLANNER ABOVE, THEN TAKE THEM.</p> : null}
              <button type="button" className={PLATE} onClick={() => step({ draft: { ...draft, items: build.items.slice(0, 6) }, why: null }, `Took the planner's ${build.items.length} ${build.items.length === 1 ? 'item' : 'items'}.`)} data-sets-retake {...explain("Replaces this set's items with the planner's items as they are now.", 'Change the planner first, then press this.')}>
                [ TAKE THE PLANNER&apos;S ITEMS AGAIN ]
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {draft.blocks.map((block, at) => (
                <fieldset key={at} className="rule-pixel space-y-1 py-1 text-label text-ink" data-sets-block={at}>
                  <legend className="sr-only">Block {at + 1}</legend>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="flex items-center gap-1">
                      BLOCK {at + 1}:
                      <input type="text" value={block.name} maxLength={BLOCK_NAME_MAX} onChange={(event) => setDraft(renameBlock(draft, at, event.target.value))} className={FIELD_TIGHT} data-sets-block-name={at} {...explain(`The name of block ${at + 1}.`, 'Like STARTING, CORE or SITUATIONAL.')} />
                    </label>
                    <button type="button" className={at === targetAt ? PLATE_PRESSED : PLATE} aria-pressed={at === targetAt} onClick={() => { setTarget(at); say(`Items found below now go into ${block.name.trim() || `block ${at + 1}`}.`); }} data-sets-target={at} {...explain(`Makes block ${at + 1} the one found items go into.`, 'One block at a time.')}>
                      [ ADD ITEMS HERE ]
                    </button>
                    <button type="button" className={PLATE} disabled={draft.blocks.length <= 1} onClick={() => { focusNext.current = [`[data-sets-target="${Math.max(0, at - 1)}"]`]; setTarget(0); step(removeBlock(draft, at), `${block.name.trim() || `Block ${at + 1}`} removed from the set.`); }} data-sets-remove-block={at} {...explain(`Takes block ${at + 1} out of this set.`, 'A set keeps at least one block. Nothing is saved until SAVE.')}>
                      [ REMOVE BLOCK ]
                    </button>
                  </div>
                  <ul className="flex flex-wrap gap-2">
                    {block.items.map((id, place) => (
                      <li key={id}>
                        <button
                          type="button"
                          className={`${PLATE} flex items-center gap-1`}
                          onClick={() => { focusNext.current = [`[data-sets-take-out="${at}:${place}"]`, `[data-sets-take-out="${at}:${place - 1}"]`, `[data-sets-target="${at}"]`]; setDraft(takeFromBlock(draft, at, place)); say(`${itemName(id)} taken out of ${block.name.trim() || `block ${at + 1}`}.`); }}
                          data-sets-take-out={`${at}:${place}`}
                          {...explain(`Takes ${itemName(id)} out of this block.`, 'Nothing is saved until SAVE.')}
                        >
                          <LeagueIcon src={data.items.get(id)?.icon} name={itemName(id)} size="sm" decorative />
                          TAKE OUT {itemName(id).toUpperCase()}
                        </button>
                      </li>
                    ))}
                    {block.items.length === 0 ? <li>EMPTY</li> : null}
                  </ul>
                  <p className="tabular-nums">
                    {block.items.length} OF {BLOCK_ITEMS_MAX}
                  </p>
                </fieldset>
              ))}
              <button type="button" className={PLATE} disabled={draft.blocks.length >= BLOCKS_MAX} onClick={() => { const next = addBlock(draft); if (!next.why) { setTarget(next.draft.blocks.length - 1); focusNext.current = [`[data-sets-block-name="${next.draft.blocks.length - 1}"]`]; } step(next, 'A block added: name it, then put items in it.'); }} data-sets-add-block {...explain('Adds an empty block to this set.', `Up to ${BLOCKS_MAX} blocks.`)}>
                [ ADD BLOCK ]
              </button>

              <div className="space-y-1" data-sets-finder>
                <p className="text-label text-ink">PUT ITEMS IN {targetName.toUpperCase()}:</p>
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" className={PLATE} disabled={build.items.length === 0} onClick={() => { let next = draft; for (const id of build.items) next = addToBlock(next, targetAt, id, data).draft; step({ draft: next, why: null }, `The planner's items put in ${targetName}.`); }} data-sets-add-planner {...explain(`Puts the planner's items in ${targetName}.`, 'Any already there are not put in twice.')}>
                    [ ADD THE PLANNER&apos;S {build.items.length} ]
                  </button>
                  <label className="flex items-center gap-1 text-label text-ink">
                    FIND AN ITEM:
                    <input type="search" value={typed} onChange={(event) => setTyped(event.target.value)} className={FIELD_TIGHT} data-sets-find {...explain('Type part of an item name; keys to add the items that match appear beside it.', `They go into ${targetName}.`)} />
                  </label>
                </div>
                <div className="flex flex-wrap gap-2">
                  {found.map(({ id, item }) => (
                    <button key={id} type="button" className={`${PLATE} flex items-center gap-1`} onClick={() => step(addToBlock(draft, targetAt, id, data), `${item.name} put in ${targetName}.`)} data-sets-found-item={id} {...explain(`Puts ${item.name} in ${targetName}.`, `A block holds ${BLOCK_ITEMS_MAX} items.`)}>
                      <LeagueIcon src={item.icon} name={item.name} size="sm" decorative />
                      {item.name.toUpperCase()}
                    </button>
                  ))}
                  {typed.trim() && found.length === 0 ? <span className="text-label text-ink">NO ITEM BY THAT NAME.</span> : null}
                </div>
              </div>
            </div>
          )}

          <div className="space-y-1" data-sets-check>
            <p className="text-label text-ink" data-sets-left={problems.length}>
              {problems.length === 0 ? 'READY TO SAVE.' : `${problems.length} ${problems.length === 1 ? 'THING' : 'THINGS'} LEFT BEFORE IT CAN BE SAVED:`}
            </p>
            {problems.length > 0 ? (
              <ul className="text-label text-ink" data-sets-problems>
                {problems.map((why) => (
                  <li key={why}>· {why}</li>
                ))}
              </ul>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <button type="button" className={PLATE} onClick={save} data-sets-save {...explain('Saves this set under its name, in this browser only.', 'When something is missing it says what, and nothing is saved.')}>
                [ SAVE ]
              </button>
              <button type="button" className={PLATE} onClick={() => { setDraft(null); focusNext.current = ['[data-sets-new-blocks]']; say('Closed. Anything not saved is gone.'); }} data-sets-close {...explain('Closes this set without saving.', 'What was saved before stays as it was.')}>
                [ CLOSE ]
              </button>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
