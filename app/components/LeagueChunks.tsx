'use client';

/**
 * LEAGUEBOT's chunks and headline numbers (SPEC-leaguebot-timescale.md, step 3), shared by STATS, REVIEW and LIVE:
 * - a chunk is a named section with a count that opens and closes on one press of its header (a real button: Enter and
 *   Space, aria-expanded, focus stays on it); which chunks are open is remembered per tab in this browser;
 * - a closed chunk whose content changed since it was last seen says `· NEW` on its header (an advice line, a count), so
 *   nothing important hides behind a press; the first sight of a chunk only sets what counts as seen;
 * - one `[ OPEN ALL ]` / `[ CLOSE ALL ]` key per tab;
 * - the headline numbers: each with its sample beside it, and a comparison as a sign and a word (never colour alone); a
 *   comparison resting on fewer than five games says so in words instead.
 * Another place that shows a chunk's number keeps a key straight to it: `go` on the same tab, `goToChunk` from another.
 */

import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { versusWords, type Versus } from '../lib/leaguebot/compare';
import { PLATE, TITLE_BAR } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import StatLabel from './LeagueStat';

export { FEW_GAMES, versusWords, type Versus } from '../lib/leaguebot/compare';

const MEMORY = 'debaser.leaguebot.chunks.v1';
/** How many "seen" marks are kept (per player, tab and chunk); the oldest go first. */
const SEEN_KEPT = 400;

type Store = { open: Record<string, string[]>; seen: Record<string, string> };

function readStore(): Store {
  try {
    const raw = window.localStorage.getItem(MEMORY);
    const kept = raw ? (JSON.parse(raw) as Partial<Store>) : {};
    return {
      open: kept.open && typeof kept.open === 'object' ? kept.open : {},
      seen: kept.seen && typeof kept.seen === 'object' ? kept.seen : {},
    };
  } catch {
    return { open: {}, seen: {} };
  }
}

function writeStore(store: Store) {
  try {
    const keys = Object.keys(store.seen);
    for (const key of keys.slice(0, Math.max(0, keys.length - SEEN_KEPT))) delete store.seen[key];
    window.localStorage.setItem(MEMORY, JSON.stringify(store));
  } catch {
    // a full or blocked storage: nothing is remembered, everything still works
  }
}

/** A chunk on a tab, and what it holds in a few characters (the advice lines' words, a count) for the `NEW` mark. */
export type ChunkPlan = { id: string; mark?: string };

/**
 * A key on another tab asked for this chunk: the tab opens it and puts the focus on its header as it appears. A request
 * the tab never took (it drew a fault instead of its chunks) goes stale after WAIT_MS, so it can't open a chunk later.
 */
let waiting: { tab: string; id: string; at: number } | null = null;
const WAIT_MS = 3000;
const waitingFor = (tab: string) => (waiting && waiting.tab === tab && Date.now() - waiting.at < WAIT_MS ? waiting : null);

export const chunkKeyId = (tab: string, id: string) => `lb-${tab}-${id}-key`;

const focusKey = (tab: string, id: string) => document.getElementById(chunkKeyId(tab, id))?.focus();

/** From another tab: open `id` on `tab` and focus its header once `showTab` has put that tab on screen. */
export function goToChunk(tab: string, id: string, showTab: () => void) {
  waiting = { tab, id, at: Date.now() };
  showTab();
}

export type Chunks = {
  isOpen: (id: string) => boolean;
  isNew: (id: string) => boolean;
  flip: (id: string) => void;
  allOpen: boolean;
  toggleAll: () => void;
  /** Opens a chunk on this tab and puts the focus on its header. */
  go: (id: string) => void;
};

/**
 * The open chunks of one tab (remembered in this browser; `startOpen` on a first visit) and what was last seen in each,
 * per player (`who`), for the `NEW` marks.
 */
export function useChunks(tab: string, who: string, plan: readonly ChunkPlan[], startOpen: readonly string[]): Chunks {
  const [open, setOpen] = useState<Set<string>>(() => {
    if (typeof window === 'undefined') return new Set(startOpen);
    const kept = readStore().open[tab];
    const start = new Set(Array.isArray(kept) ? kept.filter((k): k is string => typeof k === 'string') : startOpen);
    const asked = waitingFor(tab);
    if (asked) start.add(asked.id);
    return start;
  });
  const [seen, setSeen] = useState<Record<string, string>>(() => (typeof window === 'undefined' ? {} : readStore().seen));
  const focusNext = useRef<string | null>(null);

  const ids = plan.map((p) => p.id);
  const markOf = (id: string) => plan.find((p) => p.id === id)?.mark;
  const seenKey = (id: string) => `${who}|${tab}|${id}`;
  const marks = plan.map((p) => `${p.id}=${p.mark ?? ''}`).join('\n');

  // What counts as seen: the first sight of a chunk, and an open chunk as it is now. Written to this browser only, so the
  // marks on screen change only when a press changes them.
  useEffect(() => {
    const store = readStore();
    let changed = false;
    for (const p of plan) {
      if (p.mark === undefined) continue;
      const key = seenKey(p.id);
      if (store.seen[key] === undefined || (open.has(p.id) && store.seen[key] !== p.mark)) {
        delete store.seen[key];
        store.seen[key] = p.mark;
        changed = true;
      }
    }
    if (changed) writeStore(store);
    // The marks' text stands for the plan.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marks, open, who, tab]);

  // A key on another tab asked for a chunk here: focus its header once it is drawn; and a `go` on this tab, after the
  // chunk it opened is drawn.
  useEffect(() => {
    const asked = waitingFor(tab);
    if (asked) {
      waiting = null;
      focusKey(tab, asked.id);
    }
  }, [tab]);
  useEffect(() => {
    if (focusNext.current === null) return;
    focusKey(tab, focusNext.current);
    focusNext.current = null;
  });

  const remember = (next: Set<string>) => {
    const store = readStore();
    store.open[tab] = [...next];
    writeStore(store);
  };
  const look = (which: string[]) =>
    setSeen((before) => {
      const after = { ...before };
      for (const id of which) {
        const mark = markOf(id);
        if (mark !== undefined) after[seenKey(id)] = mark;
      }
      return after;
    });
  const change = (next: Set<string>, which: string[]) => {
    setOpen(next);
    remember(next);
    look(which);
  };

  const allOpen = ids.length > 0 && ids.every((id) => open.has(id));
  return {
    isOpen: (id) => open.has(id),
    isNew: (id) => {
      const mark = markOf(id);
      const was = seen[seenKey(id)];
      return !open.has(id) && mark !== undefined && was !== undefined && was !== mark;
    },
    flip: (id) => {
      const next = new Set(open);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      change(next, [id]);
    },
    allOpen,
    toggleAll: () => {
      const next = new Set(open);
      for (const id of ids) {
        if (allOpen) next.delete(id);
        else next.add(id);
      }
      change(next, ids);
    },
    go: (id) => {
      if (open.has(id)) {
        focusKey(tab, id);
        return;
      }
      focusNext.current = id;
      change(new Set([...open, id]), [id]);
    },
  };
}

/** The header key's look: the title line's own words, with the keyboard ring in the title's ink (readable in every look). */
const CHUNK_KEY = 'w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-current';

/** Set by an `Area`: its chunks' titles sit one heading level under the area's own. */
const InArea = createContext(false);

/**
 * R1204-01 (Luke, 2026-12-04: "respond to critisize of feeling overwhelmed and not being able to clearly siacern the
 * information sectors"; "Yes, build it"): a named area that gathers a tab's chunks that belong together, read top to bottom.
 * No box and no fill (docs/design.md, flat sections): what sets it apart is its larger heading in the field ink over a full
 * rule, and the space above it (`AREAS`). `pair` lays its chunks two to a row from `xl` up, each row's tops in line, so the
 * eye reads area by area instead of zigzagging between two columns of their own.
 */
export function Area({ tab, id, title, pair = false, children }: { tab: string; id: string; title: string; pair?: boolean; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`lb-${tab}-area-${id}`} className="min-w-0 space-y-3" data-area={`${tab}:${id}`}>
      <h3 id={`lb-${tab}-area-${id}`} className="border-b-line border-ink px-2 pb-1 text-heading font-strong text-ink">
        {title}
      </h3>
      <InArea.Provider value={true}>
        <div className={pair ? 'grid items-start gap-x-6 gap-y-4 xl:grid-cols-2' : 'space-y-4'}>{children}</div>
      </InArea.Provider>
    </section>
  );
}

/** The space between a tab's areas: plainly more than between the chunks inside one. */
export const AREAS = 'space-y-8';

/** Small print (where numbers come from, what a sample is, what is kept where): the quiet ink, so the numbers lead. */
export const SMALL_PRINT = 'text-label text-ink-quiet';

/** One named chunk: `[+] TITLE (count)` that opens and closes; `· NEW` on it while closed when its content changed. */
export function Chunk({ tab, id, title, count, note, chunks, children }: { tab: string; id: string; title: string; count?: number; note?: string; chunks: Chunks; children: React.ReactNode }) {
  const open = chunks.isOpen(id);
  const fresh = chunks.isNew(id);
  const head = count === undefined ? title : `${title} (${count})`;
  const Heading = useContext(InArea) ? 'h4' : 'h3';
  return (
    <section aria-labelledby={`lb-${tab}-${id}`} className="min-w-0" data-chunk={`${tab}:${id}`}>
      <Heading id={`lb-${tab}-${id}`} className={TITLE_BAR}>
        <button
          type="button"
          id={chunkKeyId(tab, id)}
          aria-expanded={open}
          aria-controls={`lb-${tab}-${id}-body`}
          onClick={() => chunks.flip(id)}
          className={CHUNK_KEY}
          {...explain(open ? `Folds the ${head} section away; press again to open it.` : `Opens the ${head} section; press again to fold it away.`, 'This browser remembers which sections you left open on this tab.')}
        >
          <span aria-hidden="true">{open ? '[-] ' : '[+] '}</span>
          {head}
          {fresh ? (
            <span className="font-strong" data-chunk-new>
              {' '}
              · NEW
            </span>
          ) : null}
        </button>
      </Heading>
      {/* `.fold-body`: the site's one line down an opened area's left side (globals.css, "THIS IS OPEN"), so it is plain
          what belongs to this title and where it ends. */}
      <div id={`lb-${tab}-${id}-body`} hidden={!open} className="fold-body">
        {note ? <p className={`px-2 pt-1 ${SMALL_PRINT}`}>{note.toUpperCase()}</p> : null}
        {children}
      </div>
    </section>
  );
}

/** The tab's one key that opens every chunk, or closes them all when all are open. */
export function AllKey({ tab, chunks }: { tab: string; chunks: Pick<Chunks, 'allOpen' | 'toggleAll'> }) {
  return (
    <button
      type="button"
      className={PLATE}
      onClick={chunks.toggleAll}
      data-chunk-all={tab}
      {...explain(chunks.allOpen ? 'Folds every section on this tab away, leaving the headline and the numbers.' : 'Opens every section on this tab at once.', 'Each section still opens and closes on its own; this browser remembers which.')}
    >
      {chunks.allOpen ? '[ CLOSE ALL ]' : '[ OPEN ALL ]'}
    </button>
  );
}

export type Figure = { label: string; value: string; sample: string; versus?: Versus | null; note?: string };

/** Up to four big numbers, each with its sample and its comparison. `id` lets an owner key elsewhere bring the focus here. */
export function Figures({ id, cells }: { id: string; cells: Figure[] }) {
  return (
    <dl id={id} tabIndex={-1} className="grid grid-cols-2 gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current sm:grid-cols-4" data-figures={id}>
      {cells.slice(0, 4).map((cell) => {
        const vs = cell.versus ? versusWords(cell.versus) : null;
        return (
          <div key={cell.label} className="frame min-w-0 p-2" data-figure>
            <dt className="text-label text-ink">
              <StatLabel label={cell.label} />
            </dt>
            {/* The restyle's rule 6: the change sits beside the value it changes, sign and word together. */}
            <dd className="flex flex-wrap items-baseline gap-x-2 text-ink" data-figure-value>
              <span className="text-display tabular-nums">{cell.value}</span>
              {vs?.change ? (
                <span className="text-label font-strong tabular-nums" data-figure-change>
                  {vs.change}
                </span>
              ) : null}
            </dd>
            <dd className={SMALL_PRINT} data-figure-sample>
              {cell.sample}
            </dd>
            {vs ? (
              <dd className={SMALL_PRINT} data-figure-versus>
                {vs.words}
              </dd>
            ) : null}
            {cell.note ? <dd className="text-label text-ink">{cell.note}</dd> : null}
          </div>
        );
      })}
    </dl>
  );
}
