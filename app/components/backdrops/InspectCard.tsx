'use client';

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { AS_MADE, type Card, type Group, type Row, type RowKey } from '../../lib/backdrops/cyclical/edit-model';
import { nudged, SLIDER_PLACES, sliderAt, sliderValue } from '../../lib/backdrops/cyclical/edit-slider';
import { readRow, readTyped } from '../../lib/backdrops/cyclical/edit-type';
import { TRIED } from '../../lib/backdrops/cyclical/edit-words';
import { whyAsked } from '../../lib/backdrops/cyclical/why';
import { PLATE, PLATE_PRESSED, TITLE_BAR } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';

/**
 * CYCLICAL OMEGA's INSPECT and EDIT card (SPEC-starfield-3.md, push 5 and Luke's D6 "EDIT EVERYTHING"), rebuilt after
 * Universe Sandbox's panel (BODY EDITOR B5, OMEGA-STRUCTURE's BODY-EDITOR.md, "THE CARD"; Luke, 2026-12-12: "almost
 * identical to universe sandbox 2 in implementation with improvements wherever possible, much slicker ui"): the body you
 * clicked, its name, one line saying what it is, the keys that are always there, and tabs of one-line rows. A number is
 * typed (sums and units: `*2`, `300 earths`), its unit is switched without touching the body, one of MASS, SIZE and DENSITY
 * is held (BODY EDITOR B6: the held row is dim and can't be set, and a line under the rows says which two move together), and
 * a row that is not as the universe made it is marked, with `[ AS MADE ]`. Type and keys only, in the site's own look:
 * nothing drawn. The rows come in from `cardOf` (`edit-model.ts`), every change goes out through `onEdit` with the row's key
 * and its new value in the row's own unit (a choice by its word, a switch true or false, the moons by their count). Where
 * the card sits on the screen is its caller's. The open tab and the units picked stay until the page reloads.
 */
export type InspectCardProps = {
  card: Card | null;
  onEdit: (key: RowKey, value: number | string | boolean) => void;
  onReset: () => void;
  /** BODY EDITOR B7. `onTry`: a motion row's value while its slider is held, to be shown and not done (let go, it goes out through `onEdit`); `onLet`: let go of with nothing to keep. `ahead`: where the body goes, in words. */
  onTry?: (key: RowKey, value: number) => void;
  onLet?: () => void;
  ahead?: string;
  /** BODY EDITOR B8. `undo`: what `[ UNDO ]` takes back (none: its key is off). `copied`: what was copied last; `onPaste` given: it can be put on this body. */
  undo?: string;
  /** What the last of these keys did, in words (till the next change). */
  said?: string;
  onUndo?: () => void;
  onCopy?: () => void;
  copied?: string;
  onPaste?: () => void;
  /** Shown when given: follow the body with the camera. */
  onFollow?: () => void;
  /** Shown when given: put the card away. */
  onClose?: () => void;
  /** The title line taken hold of (to drag the card), and pressed twice (to put it back). */
  onGrab?: (event: ReactPointerEvent<HTMLElement>) => void;
  onDock?: () => void;
  /** The tab to open on (else the one last picked). */
  initialTab?: Group;
};

const TABS: readonly { group: Group; label: string; what: string }[] = [
  { group: 'body', label: 'BODY', what: 'WHAT IT IS, WHAT IT WEIGHS AND HOW BIG IT IS' },
  { group: 'motion', label: 'MOTION', what: 'ITS ORBIT, ITS SPEED AND HOW IT TURNS' },
  { group: 'surface', label: 'SURFACE', what: 'ITS AIR, RINGS, MOONS AND WARMTH' },
];

/** `?why=1` once seen in the address (as the page loads, or later), kept while the page is open, whatever a window does to the address. */
const askedNow = (): boolean => typeof window !== 'undefined' && whyAsked(window.location.search);
let whyIn = askedNow();
const saysWhy = (): boolean => (whyIn ||= askedNow());

/** The tab and the units picked, kept while the page is open. */
const memory: { tab: Group; units: Map<string, number> } = { tab: 'body', units: new Map() };

type Box = { card: string; key: RowKey; start: string; text: string };
type Say = (row: Row) => number;
/**
 * BODY EDITOR B6: the ends of a slider while it is dragged, as they were when it was taken hold of. A drag that lights a gas
 * world, or drops a star into a black hole, changes how far the row can go: with the ends moving, the same place under the
 * hand would mean another number, and the body would leap.
 */
type Drag = { card: string; key: RowKey; min: number; max: number; hole: boolean };

/** The line under the rows, which the keys of a held row point at: why it can't be set, for a reader that hears the card. */
const LINK_ID = 'inspect-link';

/** What holding a row does to the other two. */
const HOLDS: Partial<Record<RowKey, string>> = {
  mass: 'MAKE IT SMALLER AND IT IS PACKED TIGHTER',
  radius: 'A HEAVIER BODY STAYS THE SAME SIZE AND GETS DENSER',
  density: 'A HEAVIER BODY SWELLS AND STAYS AS DENSE',
};

/** The mark on a row, or a tab, that is not as the universe made it. */
function Mark({ on }: { on: boolean }) {
  return (
    <span className="inspect-mark text-accent-ink" data-inspect-mark={on ? '' : undefined}>
      <span aria-hidden="true">{on ? '•' : ''}</span>
      {on && <span className="sr-only">CHANGED </span>}
    </span>
  );
}

/** What each of those keys does, and what comes of it. */
const DOES: Record<string, readonly [string, string]> = {
  round: ['MAKES ITS ORBIT A CIRCLE FROM WHERE IT IS', 'ON ITS RAILS, THE RAIL BECOMES THAT CIRCLE; A LOOSE BODY IS SET GOING ROUND'],
  stop: ['STOPS IT WHERE IT IS', 'STANDING STILL IT IS ON NO ORBIT: IT FALLS'],
  loose: ['TAKES IT OFF ITS ORBIT', 'IT FLIES ON AS IT WAS MOVING, AND WHATEVER COMES NEAR CAN PULL IT AWAY'],
  nova: ['BLOWS IT UP', 'A SUN THROWS ITS WORLDS OUT AND LEAVES A WHITE DWARF; A WORLD IS GONE WITH ITS MOONS'],
  remove: ['TAKES IT AWAY WITHOUT A SPARK', 'ITS MOONS GO WITH IT; THE OTHERS STAY ON THEIR ORBITS'],
};

function RowControl({ row, reads, onEdit, drag, onDrag }: { row: Row; reads: string; onEdit: InspectCardProps['onEdit']; drag: Pick<Drag, 'min' | 'max'> | null; onDrag: () => void }) {
  if (row.kind === 'worked') return <span className="inspect-control text-ink-quiet">{row.follows === undefined ? '' : 'FOLLOWS MASS'}</span>;
  if (row.kind === 'key') {
    // BODY EDITOR B9: keys that each do one thing (`[ ROUND ORBIT ]`, `[ STOP ]`, `[ REMOVE ]`).
    return (
      <span className="inspect-control">
        {row.options?.map((option) => (
          <button key={option.value} type="button" className={PLATE} data-inspect-does={option.value} onClick={() => onEdit(row.key, option.value)} {...explain(DOES[option.value]?.[0] ?? row.tip, DOES[option.value]?.[1] ?? row.tip)}>
            [ {option.label} ]
          </button>
        ))}
      </span>
    );
  }
  if (row.kind === 'choice' || row.kind === 'switch') {
    return (
      <span className="inspect-control inspect-choices" role="group" aria-label={row.label}>
        {(row.options ?? []).map((option, index) => {
          const on = index === row.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={on}
              className={on ? PLATE_PRESSED : PLATE}
              onClick={() => onEdit(row.key, row.kind === 'switch' ? option.value === 'on' : option.value)}
              {...explain(`SETS ${row.label} TO ${option.label}`, row.tip)}
            >
              [ {option.label} ]
            </button>
          );
        })}
      </span>
    );
  }
  if (row.kind === 'count') {
    return (
      <span className="inspect-control">
        <button type="button" className={PLATE} disabled={row.value <= row.min} onClick={() => onEdit(row.key, row.value - 1)} aria-label="TAKE AWAY A MOON" {...explain('TAKES AWAY THE OUTERMOST MOON', row.tip)}>
          [ - MOON ]
        </button>
        <button type="button" className={PLATE} disabled={row.value >= row.max} onClick={() => onEdit(row.key, row.value + 1)} aria-label="ADD A MOON" {...explain('ADDS A MOON FURTHER OUT THAN THE REST', row.tip)}>
          [ + MOON ]
        </button>
      </span>
    );
  }
  // BODY EDITOR F2: MASS, SIZE and DISTANCE slide by their logarithm and move a tenth a press (`edit-model.ts`, `Row.log`).
  const log = row.log === true;
  const locked = row.locked !== undefined;
  const slides = drag === null ? row : { ...row, min: drag.min, max: drag.max };
  // A row held, or a sun's that follows its MASS: its keys are off, and what is pointed at says why.
  return (
    <span className="inspect-control">
      <button type="button" className={PLATE} disabled={locked || row.value <= row.min} onClick={() => onEdit(row.key, nudged(row, -1))} aria-label={`LOWER ${row.label}`} {...explain(row.locked ?? (log ? `LOWERS ${row.label} BY A TENTH` : `LOWERS ${row.label} BY ONE STEP`), row.tip)}>
        [ - ]
      </button>
      <input
        type="range"
        min={log ? 0 : row.min}
        max={log ? SLIDER_PLACES : row.max}
        step={log ? 1 : row.step}
        value={sliderAt(slides)}
        disabled={locked}
        aria-describedby={locked ? LINK_ID : undefined}
        aria-label={row.label}
        aria-valuetext={reads}
        {...explain(row.locked ?? `SETS ${row.label} BY SLIDING`, row.tip)}
        onPointerDown={onDrag}
        onChange={(event) => onEdit(row.key, sliderValue(slides, Number(event.target.value)))}
        className="h-5 w-full min-w-0 flex-1 cursor-pointer accent-bubble disabled:cursor-default"
      />
      <button type="button" className={PLATE} disabled={locked || row.value >= row.max} onClick={() => onEdit(row.key, nudged(row, 1))} aria-label={`RAISE ${row.label}`} {...explain(row.locked ?? (log ? `RAISES ${row.label} BY A TENTH` : `RAISES ${row.label} BY ONE STEP`), row.tip)}>
        [ + ]
      </button>
    </span>
  );
}

export default function InspectCard({ card, onEdit, onReset, onTry, onLet, ahead, undo, said, onUndo, onCopy, copied, onPaste, onFollow, onClose, onGrab, onDock, initialTab }: InspectCardProps) {
  const [tab, setTab] = useState<Group>(initialTab ?? memory.tab);
  // Bumped by a unit picked (the picks themselves are the page's memory).
  const [, setPicks] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const [word, setWord] = useState<{ card: string; text: string } | null>(null);
  // The row whose number gets the keyboard back once its box shuts, and whether the box's word is already dealt with.
  const back = useRef<RowKey | null>(null);
  const done = useRef(false);
  const root = useRef<HTMLElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  // BODY EDITOR B7: what the slider in hand has tried last, kept when it is let go of.
  const tried = useRef<{ key: RowKey; value: number } | null>(null);
  const [trying, setTrying] = useState(false);
  const keep = useRef({ onEdit, onLet });
  useEffect(() => {
    keep.current = { onEdit, onLet };
  });
  useEffect(() => {
    if (drag === null) return;
    const end = (kept: boolean) => () => {
      const last = tried.current;
      tried.current = null;
      if (last !== null) {
        if (kept) keep.current.onEdit(last.key, last.value);
        else keep.current.onLet?.();
      }
      setTrying(false);
      setDrag(null);
    };
    const [drop, lose] = [end(true), end(false)];
    window.addEventListener('pointerup', drop);
    window.addEventListener('pointercancel', lose);
    return () => {
      window.removeEventListener('pointerup', drop);
      window.removeEventListener('pointercancel', lose);
    };
  }, [drag]);
  useLayoutEffect(() => {
    if (box !== null || back.current === null) return;
    root.current?.querySelector<HTMLElement>(`[data-inspect-row="${back.current}"] [data-inspect-number]`)?.focus();
    back.current = null;
  });
  // The row the keyboard was in went with the body's kind (a DENSITY raised till it fell in): on to MASS, which every body has.
  const at = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (at.current === null || document.activeElement !== document.body || root.current === null) return;
    if (root.current.querySelector(`[data-inspect-row="${at.current}"]`) === null) root.current.querySelector<HTMLElement>('[data-inspect-row="mass"] input')?.focus();
    at.current = null;
  });
  if (card === null) return null;

  const groups = TABS.filter((one) => card.rows.some((row) => row.group === one.group));
  const open = groups.some((one) => one.group === tab) ? tab : (groups[0]?.group ?? 'body');
  const rows = card.rows.filter((row) => row.group === open);
  const hole = card.rows.some((row) => row.key === 'reach');
  const dragOf = (row: Row): Drag | null => (drag !== null && drag.card === card.id && drag.key === row.key ? drag : null);
  /** A row's own change. A SIZE still dragged when the body fell in is not the hole's size: let go of till the next press. */
  const edit = (row: Row): InspectCardProps['onEdit'] => (key, value) => {
    if (dragOf(row)?.hole === false && hole && key !== 'mass') return;
    if (onTry !== undefined && dragOf(row) !== null && typeof value === 'number' && TRIED.has(key)) {
      tried.current = { key, value };
      setTrying(true);
      onTry(key, value);
      return;
    }
    onEdit(key, value);
  };
  const unitKey = (row: Row): string => `${row.key}:${row.unit}`;
  const unitAt: Say = (row) => memory.units.get(unitKey(row)) ?? 0;

  const nextUnit = (row: Row) => {
    memory.units.set(unitKey(row), (unitAt(row) + 1) % (row.units?.length ?? 1));
    setBox(null);
    setPicks((n) => n + 1);
  };
  const type = (row: Row) => {
    const { text } = readRow(row, unitAt(row));
    const start = text.replace(/,/g, '');
    done.current = false;
    setWord(null);
    setBox({ card: card.id, key: row.key, start, text: start });
  };
  /** The box's words taken: the value sent (only when it is another number), and a word when it was held or refused. */
  const commit = (row: Row, text: string) => {
    const typed = readTyped(text, row, unitAt(row));
    if (typed.value !== undefined && Math.abs(typed.value - row.value) > 1e-9 * Math.abs(row.value)) onEdit(row.key, typed.value);
    setWord(typed.why === undefined ? null : { card: card.id, text: `${row.label}: ${typed.why}` });
  };
  /** Shuts the box: `keep` takes its words (left as they were: nothing to take), `refocus` gives the number the keyboard. */
  const shut = (row: Row, keep: boolean, refocus: boolean) => {
    if (done.current || box === null) return;
    done.current = true;
    if (keep && box.text !== box.start) commit(row, box.text);
    if (refocus) back.current = row.key;
    setBox(null);
  };

  return (
    <section
      ref={root}
      onFocus={(event) => {
        at.current = event.target.closest('[data-inspect-row]')?.getAttribute('data-inspect-row') ?? null;
      }}
      className="inspect-card frame max-w-full bg-paper p-1.5 text-label text-ink" aria-label={`${card.name}: its numbers`} data-inspect-card={card.id}>
      <div
        className={`${TITLE_BAR}${onGrab === undefined ? '' : ' inspect-grab'}`}
        data-inspect-title=""
        onPointerDown={onGrab}
        onDoubleClick={onDock}
        {...(onGrab === undefined ? {} : explain('DRAG TO MOVE THE CARD', 'TWO PRESSES PUT IT BACK AT THE RIGHT EDGE'))}
      >
        {card.name}
      </div>
      <div className="text-ink-quiet" role="status" data-inspect-line="">
        {card.line}
      </div>
      {card.why !== undefined && saysWhy() && (
        <div className="inspect-why rule-pixel py-0.5" data-inspect-why="">
          WHY: {card.why}
        </div>
      )}
      <div className="flex flex-wrap gap-1" data-inspect-keys="">
        {onFollow !== undefined && card.gone !== true && (
          <button type="button" className={PLATE} onClick={onFollow} {...explain('THE CAMERA FOLLOWS THIS BODY', 'IT KEEPS IT IN THE MIDDLE AS IT MOVES')}>
            [ FOLLOW ]
          </button>
        )}
        {onUndo !== undefined && (
          <button type="button" className={PLATE} disabled={undo === undefined} data-inspect-undo="" onClick={() => { setWord(null); onUndo(); }} {...explain('TAKES BACK YOUR LAST CHANGE (CTRL + Z)', undo === undefined ? 'NOTHING HAS BEEN CHANGED YET' : undo)}>
            [ UNDO ]
          </button>
        )}
        {card.lone !== true && (
          <button type="button" className={PLATE} onClick={() => { setWord(null); onReset(); }} {...explain('PUTS EVERY BODY BACK ON ITS RAILS', 'EVERY EDIT IN THIS SYSTEM IS UNDONE, ADDED BODIES GO')}>
            [ RESET ]
          </button>
        )}
        {onClose !== undefined && (
          <button type="button" className={PLATE} onClick={onClose} {...explain('PUTS THIS CARD AWAY', 'THE BODY STAYS AS YOU LEFT IT')}>
            [ CLOSE ]
          </button>
        )}
      </div>
      {onCopy !== undefined && card.gone !== true && (
        <div className="mt-1 flex flex-wrap gap-1" data-inspect-copy="">
          <button type="button" className={PLATE} onClick={onCopy} {...explain('COPIES WHAT THIS BODY IS', 'ITS KIND, MASS, SIZE, HEAT, AIR, RINGS AND TURNING, NOT ITS ORBIT')}>
            [ COPY ]
          </button>
          {copied !== undefined && (
            <button type="button" className={PLATE} disabled={onPaste === undefined} data-inspect-paste="" onClick={onPaste} {...explain(`MAKES THIS BODY LIKE ${copied}`, onPaste === undefined ? 'NOT THIS ONE: A SUN CAN NOT BE MADE OF ROCK, ICE OR METAL' : 'IT STAYS WHERE IT IS, ON ITS OWN ORBIT')}>
              [ PASTE {copied} ]
            </button>
          )}
        </div>
      )}
      {groups.length > 1 && (
        <div className="mt-1 flex flex-wrap gap-1" role="group" aria-label="CARD PAGES">
          {groups.map((one) => (
            <button
              key={one.group}
              type="button"
              aria-pressed={one.group === open}
              className={one.group === open ? PLATE_PRESSED : PLATE}
              data-inspect-tab={one.group}
              onClick={() => {
                memory.tab = one.group;
                setTab(one.group);
                setBox(null);
              }}
              {...explain(`SHOWS THE ${one.label} PAGE`, one.what)}
            >
              [ {one.label}
              <span aria-hidden="true" className={card.rows.some((row) => row.group === one.group && row.changed) ? '' : 'invisible'}>
                {' •'}
              </span>
              {card.rows.some((row) => row.group === one.group && row.changed) && <span className="sr-only"> CHANGED</span>} ]
            </button>
          ))}
        </div>
      )}
      <ul className="mt-1">
        {rows.map((row) => {
          const { text, unit } = readRow(row, unitAt(row));
          const numbered = row.kind === 'range' || row.kind === 'count' || row.kind === 'worked' || row.kind === 'key';
          const typing = box !== null && box.card === card.id && box.key === row.key;
          return (
            <li key={row.key} className={`inspect-row rule-pixel py-0.5${row.locked !== undefined ? ' text-ink-quiet' : ''}`} data-inspect-row={row.key} data-inspect-kind={row.kind}>
              <span className="inspect-name" title={row.tip}>
                <Mark on={row.changed === true} />
                <span>{row.label}</span>
              </span>
              <RowControl row={row} reads={`${text} ${unit?.word ?? row.unit}`.trim()} onEdit={edit(row)} drag={dragOf(row)} onDrag={() => setDrag({ card: card.id, key: row.key, min: row.min, max: row.max, hole })} />
              {numbered && (
                <span className="inspect-number">
                  {typing ? (
                    <input
                      type="text"
                      autoFocus
                      data-inspect-box=""
                      data-keeps-escape=""
                      value={box.text}
                      aria-label={`TYPE ${row.label}`}
                      {...explain(`TYPE ${row.label}: A NUMBER, A SUM (*2, /3, +1) OR A UNIT`, 'ENTER SETS IT, ESC LEAVES IT AS IT WAS')}
                      onFocus={(event) => event.currentTarget.select()}
                      onChange={(event) => setBox({ ...box, text: event.target.value })}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault();
                          shut(row, true, true);
                        } else if (event.key === 'Escape') {
                          event.preventDefault();
                          event.stopPropagation();
                          shut(row, false, true);
                        }
                      }}
                      onBlur={(event) => {
                        // ESC is taken by the card's mount, which marks the box before taking the keyboard from it.
                        const cancelled = event.currentTarget.dataset.cancel !== undefined;
                        shut(row, !cancelled, cancelled);
                      }}
                      className="inspect-box bg-paper text-accent-ink outline-2 outline-offset-1 outline-focus-ring outline-dotted"
                    />
                  ) : (row.kind === 'range' && row.locked === undefined) || row.kind === 'count' ? (
                    <button type="button" className="key hit inspect-value cursor-text" data-inspect-number="" aria-label={`${row.label} ${text} ${unit?.word ?? row.unit}, type a number`} onClick={() => type(row)} {...explain(`TYPES A NUMBER INTO ${row.label}`, 'A NUMBER, A SUM (*2, /3, +1) OR A UNIT (300 EARTHS)')}>
                      {text}
                    </button>
                  ) : (
                    <span className="text-ink-quiet" data-inspect-number="">
                      {text}
                    </span>
                  )}
                </span>
              )}
              {numbered && (
                <span className="inspect-unit">
                  {unit !== null && (row.units?.length ?? 0) > 1 ? (
                    <button type="button" className="key hit inspect-value cursor-pointer" data-inspect-unit="" aria-label={`${unit.word}, change the unit of ${row.label}`} onClick={() => nextUnit(row)} {...explain(`SHOWS ${row.label} IN ANOTHER UNIT`, unit.what, 'THE NUMBER CHANGES, THE BODY DOES NOT')}>
                      {unit.word}
                    </button>
                  ) : (
                    <span className="text-ink-quiet">{unit?.word ?? row.unit}</span>
                  )}
                </span>
              )}
              {row.held !== undefined && (
                <span className="inspect-hold">
                  <button
                    type="button"
                    aria-pressed={row.held}
                    className={row.held ? PLATE_PRESSED : PLATE}
                    data-inspect-hold=""
                    aria-label={`HOLD ${row.label}`}
                    aria-describedby={row.locked === undefined ? undefined : LINK_ID}
                    onClick={() => onEdit('hold', row.key)}
                    {...explain(row.held ? `${row.label} IS HELD: IT STAYS AS IT IS` : `HOLDS ${row.label} AS IT IS`, HOLDS[row.key] ?? row.tip)}
                  >
                    [ {row.held ? 'HELD' : 'HOLD'} ]
                  </button>
                </span>
              )}
              <span className="inspect-made">
                {row.follows === 'mass' && row.kind !== 'worked' && row.asMade !== true && <span className="text-ink-quiet" data-inspect-follows="">FOLLOWS MASS</span>}
                {row.asMade === true && (
                  <button
                    type="button"
                    className={PLATE}
                    data-inspect-as-made=""
                    aria-label={`${row.label} AS MADE`}
                    onClick={(event) => {
                      event.currentTarget.closest('[data-inspect-row]')?.querySelector<HTMLElement>('input[type="range"], [aria-pressed="true"], button[data-inspect-number]')?.focus();
                      setWord(null);
                      onEdit(row.key, AS_MADE);
                    }}
                    {...explain(`PUTS ${row.label} BACK AS THE UNIVERSE MADE IT`, row.key === 'speed' || row.key === 'heading' || row.key === 'climb' ? 'ITS WHOLE ORBIT GOES BACK AS MADE' : row.tip)}
                  >
                    [ AS MADE ]
                  </button>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      {open === 'body' && card.link !== undefined && (
        <div className="px-1" id={LINK_ID} data-inspect-link="">
          {card.link}
        </div>
      )}
      {ahead !== undefined && card.gone !== true && (
        <div className="px-1 text-accent-ink" role="status" data-inspect-ahead="">
          {trying ? `LET GO AND IT ${ahead}` : `IT ${ahead}`}
        </div>
      )}
      {card.gone !== true && (
        <div className="inspect-word" role="status" data-inspect-word="">
          {word !== null && word.card === card.id ? <span className="w-fit bg-bubble-pale px-1 text-ink-bar">{word.text}</span> : said !== undefined && !trying && <span className="w-fit bg-bubble-pale px-1 text-ink-bar" data-inspect-said="">{said}</span>}
        </div>
      )}
    </section>
  );
}
