'use client';
/**
 * BUILD's RUNE PAGES (R1201-36; SPEC-leaguebot-20.md, "Rune pages"): rune pages made, named and saved like in the
 * game, kept in this browser only. The rules and every refusal in words are `runes/rune-page.ts`; the shelf is
 * `runes/rune-store.ts`. Riot's own rune pictures load straight from Data Dragon beside each rune's name (the art.md
 * exception); the stat shards have no picture that is read today, so they are words only.
 */
import { useEffect, useRef, useState } from 'react';
import { browserStorage } from '../lib/leaguebot/review-store';
import { LEAGUEBOT_DATA_SOURCE } from '../lib/leaguebot/riot-id-store';
import {
  draftOf,
  emptyDraft,
  pageProblems,
  PAGE_NAME_MAX,
  pickFirstPath,
  pickRune,
  pickSecondPath,
  pickShard,
  SHARD_ROWS,
  SHARDS_PATCH,
  type RuneDraft,
  type RunePage,
  type RunePath,
  type Step,
} from '../lib/leaguebot/runes/rune-page';
import { copyPage, removePage, RUNE_PAGES_KEPT, runePagesKey, savedPages, savePage } from '../lib/leaguebot/runes/rune-store';
import { FIELD_TIGHT, PLATE, PLATE_PRESSED } from '../lib/ui/controls';
import { explain, NOTE } from '../lib/ui/explain';
import LeagueIcon from './LeagueIcon';

const SHELF = runePagesKey(LEAGUEBOT_DATA_SOURCE);
const ROW_WORDS = ['KEYSTONE', 'ROW 1', 'ROW 2', 'ROW 3'];

/** `onPages` (R1201-38): told the kept pages each time they change, so the planner's RUNES IN THE STATS keys follow. */
export default function LeagueRunePages({ paths, onPages }: { paths: RunePath[]; onPages?: (pages: RunePage[]) => void }) {
  const [pages, setShelf] = useState(() => savedPages(browserStorage(), SHELF));
  const setPages = (next: RunePage[]) => {
    setShelf(next);
    onPages?.(next);
  };
  const [draft, setDraft] = useState<RuneDraft>(emptyDraft);
  const [said, setSaid] = useState('');
  const [removing, setRemoving] = useState<string | null>(null);
  // A press that takes a key away (a page removed) says here where the keyboard goes next.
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

  if (paths.length === 0) {
    return (
      <p className="px-2 py-2 text-prose text-ink" role="status" data-runes-waiting>
        Riot&apos;s rune list has not loaded yet, so there are no runes to choose. It is asked for again when you look a player up.
      </p>
    );
  }

  const step = ({ draft: next, why }: Step, done = '') => {
    setDraft(next);
    setRemoving(null);
    setSaid(why ?? done);
  };
  const first = paths.find((path) => path.id === draft.primary) ?? null;
  const second = paths.find((path) => path.id === draft.secondary) ?? null;
  const problems = pageProblems(draft, paths);
  const runeName = (id: number) => paths.flatMap((path) => path.rows.flat()).find((rune) => rune.id === id)?.name ?? `RUNE ${id}`;
  const keystoneOf = (pathId: number, keystone: number) => paths.find((path) => path.id === pathId)?.rows[0]?.find((rune) => rune.id === keystone) ?? null;

  const save = () => {
    const result = savePage(browserStorage(), draft, paths, SHELF);
    if (!result.ok) return setSaid(`NOT SAVED: ${result.why[0]}${result.why.length > 1 ? ` (and ${result.why.length - 1} more below)` : ''}`);
    const over = draft.id !== null;
    setPages(result.pages);
    setDraft(draftOf(result.page));
    setRemoving(null);
    setSaid(over ? `Saved over ${result.page.name}.` : `Saved as ${result.page.name}: ${result.pages.length} of ${RUNE_PAGES_KEPT} pages kept in this browser.`);
  };
  const open = (id: string) => {
    const page = pages.find((entry) => entry.id === id);
    if (!page) return;
    setDraft(draftOf(page));
    setRemoving(null);
    const left = pageProblems(draftOf(page), paths);
    setSaid(left.length === 0 ? `${page.name} is open below. Change anything and press SAVE to keep it.` : `${page.name} is open below, but this patch has changed it: ${left[0]}`);
  };
  const copy = (id: string) => {
    const result = copyPage(browserStorage(), id, SHELF);
    if (!result.ok) return setSaid(result.why[0]);
    setPages(result.pages);
    setRemoving(null);
    setSaid(`Copied as ${result.page.name}.`);
  };
  const remove = (id: string) => {
    const page = pages.find((entry) => entry.id === id);
    if (!page) return;
    if (removing !== id) {
      setRemoving(id);
      return setSaid(`Press REMOVE again to remove ${page.name}. Anything else keeps it.`);
    }
    const left = removePage(browserStorage(), id, SHELF);
    setRemoving(null);
    if (!left) return setSaid('This browser would not let the page be removed.');
    setPages(left);
    if (draft.id === id) setDraft({ ...draft, id: null });
    focusNext.current = ['[data-runes-new]'];
    setSaid(`${page.name} removed.`);
  };
  const fresh = () => {
    setDraft(emptyDraft());
    setRemoving(null);
    setSaid('A new page: give it a name, then choose a first path.');
    focusNext.current = ['[data-runes-name]'];
  };

  const runeKey = (pathId: number, rune: { id: number; name: string; icon: string }, chosen: boolean, where: string) => (
    <button
      key={rune.id}
      type="button"
      className={`${chosen ? PLATE_PRESSED : PLATE} flex items-center gap-1`}
      aria-pressed={chosen}
      onClick={() => step(pickRune(draft, rune.id, paths), `${rune.name} chosen for ${where}.`)}
      data-runes-rune={rune.id}
      data-runes-path={pathId}
      {...explain(`Puts ${rune.name} in ${where}.`, 'Another rune of the same row takes its place.')}
    >
      <LeagueIcon src={rune.icon} name={rune.name} size="sm" decorative />
      {rune.name.toUpperCase()}
    </button>
  );

  return (
    <div className="space-y-3 px-2 py-2" data-rune-pages>
      {/* What the last press did. Its box is always two lines tall, so a sentence arriving moves nothing below it. */}
      <div className="grid text-label text-ink">
        <p className="col-start-1 row-start-1" role="status" aria-live="polite" data-runes-said>
          {said}
        </p>
        <p className="invisible col-start-1 row-start-1" aria-hidden="true">
          &nbsp;
          <br />
          &nbsp;
        </p>
      </div>

      <section aria-labelledby="lb-runes-saved" className="space-y-1" data-runes-saved>
        <h4 id="lb-runes-saved" className="text-label tabular-nums text-ink">
          SAVED PAGES: {pages.length} OF {RUNE_PAGES_KEPT}, IN THIS BROWSER ONLY
        </h4>
        {pages.length === 0 ? <p className="text-label text-ink">NONE YET. A PAGE IS SAVED WHEN IT IS WHOLE AND HAS A NAME.</p> : null}
        <ul className="space-y-1">
          {pages.map((page) => {
            const keystone = keystoneOf(page.primary, page.keystone);
            return (
              <li key={page.id} className="flex flex-wrap items-center gap-1" data-runes-page={page.id}>
                <button type="button" className={`${draft.id === page.id ? PLATE_PRESSED : PLATE} flex items-center gap-1`} aria-pressed={draft.id === page.id} onClick={() => open(page.id)} data-runes-open={page.id} {...explain(`Opens ${page.name} below to look at or change.`)}>
                  <LeagueIcon src={keystone?.icon} name={keystone?.name ?? 'keystone'} size="sm" decorative />
                  {page.name.toUpperCase()}
                </button>
                <span className="text-label text-ink">{keystone ? keystone.name.toUpperCase() : 'A KEYSTONE THIS PATCH NO LONGER HAS'}</span>
                <button type="button" className={PLATE} onClick={() => copy(page.id)} data-runes-copy={page.id} {...explain(`Saves a second page with the same runes as ${page.name}.`, 'It is named after this one, with a number.')}>
                  [ COPY ]
                </button>
                <button type="button" className={removing === page.id ? PLATE_PRESSED : PLATE} aria-pressed={removing === page.id} onClick={() => remove(page.id)} data-runes-remove={page.id} {...explain(`Removes ${page.name}: the first press asks, the second removes.`, undefined, NOTE.undo)}>
                  {removing === page.id ? '[ PRESS AGAIN TO REMOVE ]' : '[ REMOVE ]'}
                </button>
              </li>
            );
          })}
        </ul>
        <button type="button" className={PLATE} onClick={fresh} data-runes-new {...explain('Starts a new, empty page below.', 'The pages saved above stay as they are.')}>
          [ NEW PAGE ]
        </button>
      </section>

      <section aria-labelledby="lb-runes-page" className="space-y-2" data-runes-editor>
        <h4 id="lb-runes-page" className="text-label text-ink">
          {draft.id === null ? 'A NEW PAGE' : `CHANGING ${draft.name.trim().toUpperCase() || 'A SAVED PAGE'}`}
        </h4>
        <label className="flex flex-wrap items-center gap-1 text-label text-ink">
          NAME:
          <input
            value={draft.name}
            onChange={(event) => step({ draft: { ...draft, name: event.target.value }, why: null })}
            maxLength={PAGE_NAME_MAX}
            autoComplete="off"
            spellCheck={false}
            className={FIELD_TIGHT}
            data-runes-name
            {...explain('The name the page is saved under.', `Up to ${PAGE_NAME_MAX} letters; no two pages share a name.`)}
          />
        </label>

        <div className="space-y-1" role="group" aria-label="First path" data-runes-first>
          <p className="text-label text-ink">FIRST PATH: {first ? first.name.toUpperCase() : 'NOT CHOSEN'}</p>
          <div className="flex flex-wrap gap-1">
            {paths.map((path) => (
              <button key={path.id} type="button" className={`${draft.primary === path.id ? PLATE_PRESSED : PLATE} flex items-center gap-1`} aria-pressed={draft.primary === path.id} onClick={() => step(pickFirstPath(draft, path.id, paths), `${path.name} is the first path: choose its keystone and one rune a row.`)} data-runes-first-path={path.id} {...explain(`Makes ${path.name} the first path: a keystone and one rune from each of its three rows.`)}>
                <LeagueIcon src={path.icon} name={path.name} size="sm" decorative />
                {path.name.toUpperCase()}
              </button>
            ))}
          </div>
          {first
            ? first.rows.map((row, at) => (
                <div key={at} className="flex flex-wrap items-center gap-1" data-runes-row={`first:${at}`}>
                  <span className="w-20 shrink-0 text-label text-ink">{ROW_WORDS[at]}</span>
                  {row.map((rune) => runeKey(first.id, rune, at === 0 ? draft.keystone === rune.id : draft.minors[at - 1] === rune.id, at === 0 ? 'the keystone' : `row ${at} of ${first.name}`))}
                </div>
              ))
            : null}
        </div>

        <div className="space-y-1" role="group" aria-label="Second path" data-runes-second>
          <p className="text-label text-ink">
            SECOND PATH: {second ? `${second.name.toUpperCase()}, ${draft.second.length} OF 2 RUNES (FROM TWO ROWS)` : 'NOT CHOSEN'}
          </p>
          <div className="flex flex-wrap gap-1">
            {paths.map((path) => (
              <button
                key={path.id}
                type="button"
                className={`${draft.secondary === path.id ? PLATE_PRESSED : PLATE} flex items-center gap-1`}
                aria-pressed={draft.secondary === path.id}
                disabled={draft.primary === path.id}
                onClick={() => step(pickSecondPath(draft, path.id, paths), `${path.name} is the second path: choose two runes from two of its rows.`)}
                data-runes-second-path={path.id}
                {...explain(draft.primary === path.id ? `${path.name} is the first path, so it cannot be the second.` : `Makes ${path.name} the second path: two runes from two different rows.`)}
              >
                <LeagueIcon src={path.icon} name={path.name} size="sm" decorative />
                {path.name.toUpperCase()}
              </button>
            ))}
          </div>
          {second
            ? second.rows.slice(1).map((row, at) => (
                <div key={at} className="flex flex-wrap items-center gap-1" data-runes-row={`second:${at + 1}`}>
                  <span className="w-20 shrink-0 text-label text-ink">{ROW_WORDS[at + 1]}</span>
                  {row.map((rune) => runeKey(second.id, rune, draft.second.includes(rune.id), `the second path (${second.name})`))}
                </div>
              ))
            : null}
        </div>

        <div className="space-y-1" role="group" aria-label="Stat shards" data-runes-shards>
          <p className="text-label text-ink">STAT SHARDS (AS SET OUT IN PATCH {SHARDS_PATCH}; WORDS ONLY)</p>
          {SHARD_ROWS.map((row, at) => (
            <div key={at} className="flex flex-wrap items-center gap-1" data-runes-row={`shard:${at}`}>
              <span className="w-20 shrink-0 text-label text-ink">SHARD {at + 1}</span>
              {row.map((shard) => (
                <button key={`${at}:${shard.id}`} type="button" className={draft.shards[at] === shard.id ? PLATE_PRESSED : PLATE} aria-pressed={draft.shards[at] === shard.id} onClick={() => step(pickShard(draft, at, shard.id), `${shard.name} chosen for shard row ${at + 1}.`)} data-runes-shard={`${at}:${shard.id}`} {...explain(`Puts ${shard.name} in shard row ${at + 1}.`)}>
                  {shard.name.toUpperCase()}
                </button>
              ))}
            </div>
          ))}
        </div>

        <div className="space-y-1" data-runes-check>
          <p className="text-label text-ink" data-runes-left={problems.length}>
            {problems.length === 0 ? `READY TO SAVE: ${runeName(draft.keystone as number).toUpperCase()} WITH ${second?.name.toUpperCase() ?? ''}.` : `${problems.length} ${problems.length === 1 ? 'THING' : 'THINGS'} LEFT BEFORE IT CAN BE SAVED:`}
          </p>
          {problems.length > 0 ? (
            <ul className="list-inside list-disc text-label text-ink" data-runes-problems>
              {problems.map((why) => (
                <li key={why}>{why}</li>
              ))}
            </ul>
          ) : null}
          <button type="button" className={PLATE} onClick={save} data-runes-save {...explain(draft.id === null ? 'Saves this page in this browser under its name.' : 'Saves the changes over this page.', 'A page the game would not take is not saved, and the reason is said.')}>
            [ SAVE ]
          </button>
        </div>
      </section>
    </div>
  );
}
