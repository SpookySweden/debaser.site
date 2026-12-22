'use client';

import { useEffect, useId, useRef, useState, type ReactNode, type Ref } from 'react';
import { PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { swapBars } from '../lib/ui/bar-layout';
import AboveAnchor from './AboveAnchor';
import { barGripKey, toggleBarFloat } from './BarsFoot';
import { requestCarry } from '../lib/ui/bar-carry-store';
import { WindowKey } from './WindowKey';

/**
 * THE HALF OF A BAR (SPEC-player-bars.md, step 2; Luke, 2026-12-17: "this is also very messy and disorderd").
 *
 * With two bars standing in the foot, each is drawn in this one frame, so every line of one half meets the same line of the other:
 *
 *   line 1  the mark and name (the grip a bar is carried by)            swap, hide, options: three small keys
 *   line 2  ONE black display: the title, then the time and its bar
 *   line 3  ONE row of keys, never wrapping: back, play, next, loop, the sound, then QUEUE and the dots at the right end
 *
 * Both halves are built from `BarHalf`, `BarDisplay` and `BarKeys`, and nothing else: the personal bar fills them from the player
 * (./MusicPlayer.tsx), the room's bar from the room (./WatchRoom.tsx, through the box the strip hands over). What is not on the
 * row is in the bar's dots menu (`BarMore`), each with its own name.
 */

/** Every key on the row: the small bracket key, the same in both halves. */
export const HALF_KEY = PLATE;

/** A small symbol key in the head: the window keys' tile, carrying a glyph. */
function SymbolKey({ glyph, says, more, className = '', ...rest }: Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'type'> & { glyph: string; says: string; more: string; 'aria-label': string }) {
  return (
    <button
      type="button"
      {...rest}
      {...explain(says, more)}
      className={`window-key key hit inline-grid cursor-pointer place-items-center leading-none max-sm:min-h-tap max-sm:min-w-tap ${className}`}
    >
      <span aria-hidden="true" className="grid h-4 w-4 place-items-center text-label leading-none">
        {glyph}
      </span>
    </button>
  );
}

export function BarHalf({
  mark,
  name,
  label,
  carry,
  swap,
  floating,
  sendTo,
  onHide,
  onSettings,
  headKeys,
  optionsAttr,
  children,
}: {
  /** The bar's picture at the left of its name (the TV for a room). */
  mark?: ReactNode;
  name: 'personal' | 'room';
  label: string;
  /** Whether the name is a grip (the foot carries a bar by it). */
  carry: boolean;
  /** The two bars stand side by side: the swap key shows. */
  swap: boolean;
  /** The bar is plucked off the foot and floats: its keys say DOCK, and its name takes the arrow keys. */
  floating: boolean;
  /** The other bar, when both are in use: the key that sends what is playing across to it (step 4). */
  sendTo: 'personal' | 'room' | null;
  onHide: () => void;
  onSettings: () => void;
  /** Where the bar's first key stands, for the folded stream's arrow (`--music-key-left`). */
  headKeys?: Ref<HTMLSpanElement>;
  optionsAttr: string;
  /** Lines 2 and 3. */
  children: ReactNode;
}) {
  return (
    <div className="bar-half mx-auto grid max-w-full" data-bar-half-frame={name}>
      <div className="bar-half-head flex min-w-0 items-center gap-1">
        <span ref={headKeys} className="flex min-w-0 items-center gap-1">
          {mark}
          <span
            className={`truncate px-1 text-label ${carry ? 'cursor-grab touch-none select-none' : ''}`}
            data-bar-grip={carry ? name : undefined}
            data-bar-name={name}
            tabIndex={carry ? 0 : undefined}
            onKeyDown={(event) => barGripKey(event, name, { floating, swap })}
            title={carry ? 'Pick this bar up by its name, or by any empty part of it, to move it' : undefined}
          >
            {label}
          </span>
        </span>
        <span className="ml-auto flex shrink-0 items-center gap-1">
          <SymbolKey
            glyph={floating ? '↙' : '↗'}
            onClick={() => toggleBarFloat(name)}
            aria-label={floating ? 'Dock the bar back on the foot' : 'Float the bar like a window'}
            title={floating ? 'Dock the bar' : 'Float the bar'}
            data-bar-float-key=""
            says={floating ? 'Puts the bar back on the foot of the screen.' : 'Lifts the bar off the foot so it floats like a window.'}
            more="You can also pick a bar up by its name and drag it. A floating bar keeps its place; its arrow keys move it."
          />
          {sendTo !== null ? (
            <SymbolKey
              glyph="⇥"
              onClick={() => requestCarry(name, sendTo)}
              aria-label={`Send what is playing here to the ${sendTo === 'room' ? 'room' : 'personal'} bar`}
              title={`Send it to the ${sendTo === 'room' ? 'room' : 'personal'} bar`}
              data-bar-send-media=""
              says={`Sends what is playing on this bar to the ${sendTo === 'room' ? 'room' : 'personal'} bar.`}
              more="You can also drag the bar's picture or title across to the other bar. A swap offers UNDO for 8 seconds."
            />
          ) : null}
          {swap ? (
            <SymbolKey
              glyph="⇄"
            onClick={swapBars}
              aria-label="Swap the two player bars"
              title="Swap the two bars"
              data-bar-swap-key=""
              says="Swaps the two bars: your own player and the room's."
            more="You can also pick a bar up by its name and carry it over the other one. The order is remembered."
            />
          ) : null}
          <WindowKey
            mark="fold"
            onClick={onHide}
            aria-label="Hide the player bar"
            title="Hide the bar"
            data-bar-hide=""
            {...explain('Folds the bar down to the PLAYER button on the dock.', 'For more room on screen. What is playing keeps playing; press PLAYER to have the bar back.')}
          />
          <SymbolKey
            glyph="⚙"
            onClick={onSettings}
            aria-label="Player options"
            title="Player options"
            {...{ [optionsAttr]: '' }}
            says="Opens the player's options: how the bar looks and behaves, KEYS IN THE PICTURE for a room, and more."
            more="Your choices are saved to your account."
          />
        </span>
      </div>
      {children}
    </div>
  );
}

/**
 * Line 2: the black display, one height in both halves. The picture (the song's, or the room's TV at the right end) and the two
 * rows are slots, so what stands where cannot differ between the halves.
 */
export function BarDisplay({
  graph,
  picture,
  first,
  second,
  end,
  tip,
  className = '',
  ...rest
}: {
  graph?: ReactNode;
  picture?: ReactNode;
  /** Row one: the title (with the room's status tag in front). */
  first: ReactNode;
  /** Row two: the time and the bar showing how far in it is. */
  second: ReactNode;
  /** The right end: the little TV, the HEAR key. */
  end?: ReactNode;
  tip?: string;
  className?: string;
} & React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span className={`bar-display relative flex min-w-0 items-center gap-2 frame bg-hardware px-2 text-label ${className}`} data-bar-led="" title={tip} {...rest}>
      {graph}
      {picture === undefined ? null : <span className="relative shrink-0">{picture}</span>}
      <span className="relative grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-2">
        <span className="flex min-w-0 items-center gap-2 font-bold text-ink-bar">{first}</span>
        <span className="flex min-w-0 items-center gap-2 text-ink-bar">{second}</span>
      </span>
      {end === undefined ? null : <span className="relative flex shrink-0 items-center gap-1">{end}</span>}
    </span>
  );
}

/**
 * Line 3: the keys, in one row that never wraps. `transport` and `sound` stand at the left, `queue` and the dots at the right end;
 * `more` is what did not fit on the row (null: no dots key).
 */
export function BarKeys({
  transport,
  sound,
  queue,
  more,
  className = '',
  ...rest
}: {
  transport: ReactNode;
  sound: ReactNode;
  queue: ReactNode;
  more: ReactNode;
  className?: string;
} & React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span className={`bar-keys relative flex min-w-0 items-center gap-1 text-label ${className}`} data-bar-keys="" {...rest}>
      {transport}
      {sound}
      <span className="ml-auto flex shrink-0 items-center gap-1">
        {queue}
        {more === null || more === undefined || more === false ? null : <BarMore>{more}</BarMore>}
      </span>
    </span>
  );
}

/**
 * The dots: a key that opens the bar's other keys in a small panel over it, each with its own name. Pointer or keyboard: the first
 * key takes the focus on opening, Esc or a press outside closes it and gives the focus back.
 */
function BarMore({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const key = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    // The panel is placed over the key after its first measure, so it is looked for a moment later.
    const focusFirst = window.setTimeout(() => panel.current?.querySelector<HTMLElement>('button, input, a')?.focus(), 60);
    const away = (event: PointerEvent) => {
      const target = event.target as Node;
      if (panel.current?.contains(target) === true || key.current?.contains(target) === true) return;
      setOpen(false);
    };
    const esc = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      setOpen(false);
      key.current?.focus();
    };
    window.addEventListener('pointerdown', away, true);
    window.addEventListener('keydown', esc, true);
    return () => {
      window.clearTimeout(focusFirst);
      window.removeEventListener('pointerdown', away, true);
      window.removeEventListener('keydown', esc, true);
    };
  }, [open]);

  return (
    <>
      <button
        ref={key}
        type="button"
        className={`${HALF_KEY} shrink-0`}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label="More keys for this bar"
        title="More keys"
        data-bar-more=""
        onClick={() => setOpen((now) => !now)}
        {...explain('Opens the rest of this bar\'s keys: picture, full screen, go live and so on.', 'Each key keeps its own name; Esc closes the list.')}
      >
        [ ⋯ ]
      </button>
      {open ? (
        <AboveAnchor anchor={key} side="right" className="frame bg-sun-pale p-1 text-label text-ink">
          <div ref={panel} id={id} className="flex max-w-80 flex-wrap items-center gap-1" data-bar-more-panel="">
            {children}
          </div>
        </AboveAnchor>
      ) : null}
    </>
  );
}
