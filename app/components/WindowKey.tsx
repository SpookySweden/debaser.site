import type { ButtonHTMLAttributes, FocusEvent, PointerEvent, MouseEvent, ReactNode } from 'react';
import { KEY_GRID, KEY_MARKS, keyMarkFile, type KeyMarkId } from '../lib/ui/art/pixel-marks';
import ArtMark from './ArtMark';
import PixelMark from './PixelMark';

/** A key mark's box in CSS pixels: 7 blocks and its shadow at 2 pixels a block (the slot's `shown`, `slots.ts`). */
export const KEY_MARK_PX = 16;

/**
 * THE WINDOW KEYS (SPEC-dock.md step 2; Luke, 2026-12-02: "make the buttons on the top right of the window much more neat and
 * graphical and suiting with each theme and consistitution, have them pop out somewhat sometimes of the window to be looking
 * modular"; "Only when pointed at").
 *
 * `WindowKeys` holds a window's top-right keys. It is a box that never moves, sitting flat in the title line; inside it the
 * keys ride on a tab. Pointed at, or tabbed into, the tab gets its own plate and rises out above the window's top edge in a
 * short springy step, and the key under the pointer lifts further (globals.css, THE WINDOW KEYS). The pointer is read on the
 * box that never moves, so nothing flickers; none of the motion happens under reduced motion; nothing around it moves.
 *
 * "Somewhat sometimes": a window pushed up against the top bar has no room above it (the bar stands over everything, and
 * windows may sit flush under it, `window-layout.ts`). There the keys don't rise: they take their plate where they stand and the
 * pointed key still lifts, all of it inside the title line. The room is measured each time the pointer or the keyboard arrives,
 * before the rise is drawn, so it follows wherever the window has been moved.
 */
export function WindowKeys({ children }: { children: ReactNode }) {
  return (
    // `relative z-10`: risen over the window's top edge, the keys stand above its resize grips (DockWindow's GRIPS).
    <span className="window-keys relative z-10" data-window-keys="" onPointerEnter={roomToRise} onFocus={roomToRise}>
      <span className="window-keys-tab">{children}</span>
    </span>
  );
}

/** How far above the keys' box a risen key reaches (the rise, the lift, the tab's edge; globals.css), and a pixel to spare. */
export const KEYS_RISE_ROOM = 24;

function roomToRise(event: FocusEvent<HTMLSpanElement> | PointerEvent<HTMLSpanElement>) {
  const box = event.currentTarget;
  const bar = document.querySelector('[data-top-bar]');
  const ceiling = bar === null ? 0 : bar.getBoundingClientRect().bottom;
  box.toggleAttribute('data-keys-stay', box.getBoundingClientRect().top - ceiling < KEYS_RISE_ROOM);
}

const stop = (event: PointerEvent | MouseEvent) => event.stopPropagation();

type WindowKeyProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'type'> & {
  mark: KeyMarkId;
  /** Its full word, for a screen reader and the pointer's tip: `Close FORUM`. */
  'aria-label': string;
  /** Drawn in place of the one mark, for a key whose mark the stylesheet picks (FullWindowKey.tsx). */
  drawing?: ReactNode;
};

/** One key mark on its own: the art slot, and the pixel blocks that stand in for it. */
export function KeyMark({ mark }: { mark: KeyMarkId }) {
  return <ArtMark src={keyMarkFile(mark)} size={KEY_MARK_PX} fallback={<PixelMark grid={KEY_MARKS[mark]} blocks={KEY_GRID} />} />;
}

/**
 * One window key: a chunky tile carrying its pixel-block mark in the key's ink (`KEY_MARKS`), the art slot's stand-in until
 * Luke's drawing lands (`mark-key-*`). A real button whose name is its full word. Pressing it never starts a drag of the title
 * line it sits in.
 */
// The rest is the caller's button props with its EXPLAIN words (`{...explain(...)}`, check-explain reads the spread's name).
export function WindowKey({ mark, drawing, className = '', ...keyAndExplainProps }: WindowKeyProps) {
  return (
    <button
      type="button"
      onPointerDown={stop}
      onDoubleClick={stop}
      {...keyAndExplainProps}
      data-window-key={mark}
      // Its display and size are utilities, so a caller's `max-sm:hidden` still wins over them (the tile's look is globals.css).
      className={`window-key key hit inline-grid cursor-pointer place-items-center leading-none max-sm:min-h-tap max-sm:min-w-tap${className === '' ? '' : ` ${className}`}`}
    >
      {drawing ?? <KeyMark mark={mark} />}
    </button>
  );
}
