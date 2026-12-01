'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent as KeyEvent, type ReactNode } from 'react';
import { PLATE, PLATE_PRESSED } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';

/** BROWSER's ways in to its tools (SPEC-browser-hooked-in.md, stage 5), always in this order after MEDIA. */
export const SEEING_WAYS = [
  { id: 'page', name: 'PAGE', what: 'Opens the ways to look at this page differently: SEAM, LOUPE, ERASE, SCRIPTS OFF and TIME, each with what it does.', why: 'For a page that is hard to read, cluttered, or one you want to see as it was.' },
  { id: 'mark', name: 'MARK', what: 'Opens the ways to keep this page and write on it: KEEP PAGE, NOTES, GRAFFITI and GOOD, each with what it does.', why: 'What you keep or mark is found again under KEPT, and in every new tab.' },
  { id: 'go', name: 'GO', what: 'Opens the ways to take this page somewhere: its words to a search, its feed, the reader, BEATBOX, your room, its own site, and SCAN.', why: 'Each one says where it goes beside it.' },
] as const;

export type SeeingWay = (typeof SEEING_WAYS)[number]['id'];
/** What the panel shows: one way's tools, or the tools that are on, from any way (the chip's `[ ✕ 3 ON ▾ ]`). */
type Showing = SeeingWay | 'on';

type Tally = Record<SeeingWay, { count: number; on: string[] }>;
type Words = { way: Showing; row: number; text: string };

const EMPTY: Tally = { page: { count: 0, on: [] }, mark: { count: 0, on: [] }, go: { count: 0, on: [] } };
const FOCUSABLE = 'button:not(:disabled), a[href], select, input';

/** A tool's name as its key says it, without the brackets. */
const nameOf = (key: Element): string => (key.textContent ?? '').replace(/[[\]]/g, '').trim();

/** Switched on, and worth saying so on the row (GOOD is a mark on the page, not something left on). */
const isOn = (key: HTMLElement): boolean => key.getAttribute('aria-pressed') === 'true' && key.dataset.seeingWayQuiet === undefined;

/**
 * The tools on BROWSER's address row (SPEC-browser-hooked-in.md, stage 5, over decision 80's one long strip and its MORE): three named
 * ways in, each with how many tools are in it (`[ PAGE (5) ▾ ]`). A press lays that way's tools out under the row, over the top of the
 * page, each with its one line of what it does beside it, so nothing moves; one way at a time, two levels at most, and never with the
 * MEDIA tray. A tool switched on or off answers on itself and leaves the way open; one that opens or goes somewhere puts it away, as do
 * Escape (which hands the focus back to the key that opened it), a press outside and the way's key again. What is left on is said by ONE
 * key after the ways (the coordinator's default, 2026-12-01, so the row fits at 1366): one tool on, `[ ✕ GRAFFITI ]` turns it off in one
 * press; two or more, `[ ✕ 3 ON ▾ ]` lays out just those, from every way, each one press to turn off. Every tool is in the page all the
 * time (`data-seeing-way` says whose it is); only the open way's are shown. A way with nothing in it stays where it is, quiet, and can't
 * be opened.
 */
export default function SeeingToolStrip({ children, trayOpen, onOpen }: { children: ReactNode; trayOpen: boolean; onOpen: () => void }) {
  const place = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const wayKeys = useRef<Partial<Record<Showing, HTMLButtonElement | null>>>({});
  const panelId = useId();
  const [open, setOpen] = useState<Showing | null>(null);
  const [tally, setTally] = useState<Tally>(EMPTY);
  const [words, setWords] = useState<Words[]>([]);
  /** The first tool gets the focus once its way is drawn open (a way opened from the keyboard). */
  const focusFirst = useRef(false);
  /** The tools that were on when the chip opened them: they stay laid out while it is open, so each answers where it is when turned off. */
  const picked = useRef<Set<string>>(new Set());

  /** The open way's tools that take the focus, in the order they are laid out. */
  const shown = (): HTMLElement[] =>
    [...(panel.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])].filter((each) => each.getClientRects().length > 0).sort((a, b) => Number(a.style.gridRow) - Number(b.style.gridRow));

  // The MEDIA tray opening puts the way away (and opening a way shuts the tray, below): never both open.
  const [trayWas, setTrayWas] = useState(trayOpen);
  if (trayOpen !== trayWas) {
    setTrayWas(trayOpen);
    if (trayOpen) setOpen(null);
  }

  // How many tools each way holds, which are on, and the order and words they are laid out with: read from the tools themselves after
  // every drawing (they come and go with the page), before it is painted, so a way never shows a wrong count for a frame.
  useLayoutEffect(() => {
    const box = panel.current;
    if (box === null) return;
    const next = { ...EMPTY };
    const lines: Words[] = [];
    const chosen: HTMLElement[] = [];
    for (const { id } of SEEING_WAYS) {
      // The words drawn beside the keys carry their way too (so they hide with it), but are laid out by the key they belong to, not counted.
      const parts = [...box.querySelectorAll<HTMLElement>(`[data-seeing-way="${id}"]:not([data-seeing-way-words])`)];
      const keys = parts.filter((part) => part.matches('button, a'));
      const on = keys.filter(isOn);
      next[id] = { count: keys.length, on: on.map(nameOf) };
      // Laid out one to a line: with two or more on, those first. A key's own box (a lens list, the year dial) goes on the line under it.
      const first = on.length > 1 ? new Set<HTMLElement>(on) : new Set<HTMLElement>();
      const ordered = [...parts.filter((part) => first.has(part)), ...parts.filter((part) => !first.has(part))];
      let row = 0;
      for (const part of ordered) {
        row += 1;
        const key = part.matches('button, a');
        part.style.gridRow = String(row);
        part.style.gridColumn = key ? '1' : '2';
        const mine = open === 'on' && key && picked.current.has(nameOf(part));
        part.toggleAttribute('data-seeing-picked', mine);
        if (mine) chosen.push(part);
        if (open !== 'on' && key && part.dataset.explain !== undefined) lines.push({ way: id, row, text: part.dataset.explain });
      }
    }
    // The chip's panel: the tools it opened, way by way, one to a line with their words.
    chosen.forEach((part, at) => {
      part.style.gridRow = String(at + 1);
      if (part.dataset.explain !== undefined) lines.push({ way: 'on', row: at + 1, text: part.dataset.explain });
    });
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (JSON.stringify(next) !== JSON.stringify(tally)) setTally(next);
    if (JSON.stringify(lines) !== JSON.stringify(words)) setWords(lines);
    const allOn = SEEING_WAYS.reduce((sum, { id }) => sum + next[id].on.length, 0);
    if ((open !== null && open !== 'on' && next[open].count === 0) || (open === 'on' && (allOn === 0 || chosen.length === 0))) {
      // Nothing left to show: put it away, and a focus that was in it goes to the first way that can be opened.
      if (place.current?.contains(document.activeElement) === true) SEEING_WAYS.map(({ id }) => wayKeys.current[id]).find((each) => each?.disabled === false)?.focus();
      setOpen(null);
    }
    if (focusFirst.current && open !== null) {
      focusFirst.current = false;
      shown()[0]?.focus();
    }
  }, [children, open, tally, words]);

  const openWay = (id: Showing | null, keyboard = false) => {
    if (id !== null) onOpen();
    if (id === 'on') picked.current = new Set(SEEING_WAYS.flatMap(({ id: way }) => tally[way].on));
    focusFirst.current = keyboard && id !== null;
    setOpen(id);
  };

  useEffect(() => {
    if (open === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const back = place.current?.contains(document.activeElement) === true ? wayKeys.current[open] : null;
      setOpen(null);
      back?.focus();
    };
    const onPress = (event: PointerEvent) => {
      if (!(event.target instanceof Node) || place.current?.contains(event.target) !== true) setOpen(null);
    };
    // A press inside the page (its own frame) takes the focus out of this window.
    const onBlur = () => setOpen(null);
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPress);
    window.addEventListener('blur', onBlur);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPress);
      window.removeEventListener('blur', onBlur);
    };
  }, [open]);

  // Up and down (or left and right) move between the open way's tools; a list or the dial keeps its own arrows.
  const onArrows = (event: KeyEvent) => {
    if (!(event.target instanceof HTMLElement) || !event.target.matches('button, a')) return;
    const step = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 0;
    if (step === 0) return;
    const all = shown();
    const at = all.indexOf(event.target);
    if (at < 0) return;
    event.preventDefault();
    all[(at + step + all.length) % all.length]?.focus();
  };

  // ArrowDown on a key that opens the panel opens it at its first tool, or goes into it when it is open.
  const downInto = (id: Showing, event: KeyEvent) => {
    if (event.key !== 'ArrowDown') return;
    event.preventDefault();
    if (open !== id) openWay(id, true);
    else shown()[0]?.focus();
  };

  const onNames = SEEING_WAYS.flatMap(({ id, name }) => tally[id].on.map((tool) => ({ tool, way: id, wayName: name })));
  const only = onNames.length === 1 ? onNames[0] : null;

  return (
    <div ref={place} className="relative flex shrink-0 items-center gap-1" data-seeing-tools-strip>
      {SEEING_WAYS.map(({ id, name, what, why }) => {
        const { count } = tally[id];
        const shut = open !== id;
        return (
          <button
            key={id}
            ref={(key) => {
              wayKeys.current[id] = key;
            }}
            type="button"
            aria-expanded={!shut}
            aria-controls={panelId}
            disabled={count === 0}
            onClick={(event) => openWay(shut ? id : null, event.detail === 0)}
            onKeyDown={(event) => downInto(id, event)}
            className={`${shut ? PLATE : `${PLATE_PRESSED} cursor-pointer`} shrink-0${count === 0 ? ' text-ink-quiet' : ''}`}
            data-seeing-way-key={id}
            {...explain(shut ? what : `Puts the ${name} tools away again.`, `${why} Escape or a press outside puts them away too.`)}
          >
            {`[ ${name} (${count}) ${shut ? '▾' : '▴'} ]`}
          </button>
        );
      })}
      {/* What is left on, after the ways (so the ways never move), as one key: the tool itself to turn off, or how many to see. */}
      {only !== null ? (
        <button
          type="button"
          onClick={() => {
            panel.current?.querySelector<HTMLElement>(`:is(button, a)[data-seeing-way="${only.way}"][aria-pressed="true"]:not([data-seeing-way-quiet])`)?.click();
            // This key goes with what it turned off: the focus waits on the way the tool is in.
            wayKeys.current[only.way]?.focus();
          }}
          className={`${PLATE_PRESSED} shrink-0 cursor-pointer`}
          data-seeing-way-on="one"
          {...explain(/ OFF$/.test(only.tool) ? `Undoes ${only.tool}, so the page is as it was before you pressed it.` : `Turns ${only.tool} off again, from here on the row.`, `The same as pressing it under ${only.wayName}.`)}
        >
          {`[ ✕ ${only.tool} ]`}
        </button>
      ) : onNames.length > 1 ? (
        <button
          ref={(key) => {
            wayKeys.current.on = key;
          }}
          type="button"
          aria-expanded={open === 'on'}
          aria-controls={panelId}
          onClick={(event) => openWay(open === 'on' ? null : 'on', event.detail === 0)}
          onKeyDown={(event) => downInto('on', event)}
          className={`${PLATE_PRESSED} shrink-0 cursor-pointer`}
          data-seeing-way-on="many"
          {...explain(`Shows the ${onNames.length} tools that are on: ${onNames.map(({ tool }) => tool).join(', ')}. One press on each turns it off.`, 'Escape or a press outside puts them away again.')}
        >
          {`[ ✕ ${onNames.length} ON ${open === 'on' ? '▴' : '▾'} ]`}
        </button>
      ) : null}
      <div
        ref={panel}
        id={panelId}
        data-open={open === null ? undefined : ''}
        data-open-way={open ?? undefined}
        className="frame absolute top-full right-0 z-20 mt-1 w-max max-w-2xl gap-x-2 gap-y-1 bg-paper p-1"
        onKeyDown={onArrows}
        onClickCapture={(event) => {
          // A tool that opens or goes somewhere puts the way away; one switched on or off stays, so its key answers where it is.
          const key = event.target instanceof Element ? event.target.closest('button, a') : null;
          if (key !== null && !key.hasAttribute('aria-pressed')) queueMicrotask(() => setOpen(null));
        }}
        data-seeing-keyrow
      >
        {children}
        {words.map(({ way, row, text }) => (
          <span key={`${way}:${row}`} style={{ gridRow: row, gridColumn: 2 }} className="self-center text-label text-ink" data-seeing-way={way} data-seeing-way-words>
            {text}
          </span>
        ))}
      </div>
    </div>
  );
}
