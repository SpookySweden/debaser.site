'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { TITLE_BAR_BUTTON } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { movesTo, type Room, type Where } from '../lib/ui/side-panel-place';

/**
 * The side panel's title line (PANEL-1): the slim strip along its top that is its handle. Press and drag anywhere on the dotted part to
 * pick the panel up; the keys on it are MOVE (the same places, as choices, for the keyboard), the fold key, and, once the panel is
 * out of its spot, x. A press on a key never starts a drag.
 */

const PLACE_NAME: Record<Where, string> = {
  home: 'in its spot, inside the window',
  'attached-left': 'stuck to the window\u2019s left edge',
  'attached-right': 'stuck to the window\u2019s right edge',
  floating: 'floating as a window of its own',
};

const CHOICE_WORD: Record<Where, string> = { home: 'HOME', 'attached-left': 'LEFT EDGE', 'attached-right': 'RIGHT EDGE', floating: 'FLOAT' };

const CHOICE_WORDS: Record<Where, [string, string]> = {
  home: ['Puts the side panel back in its spot, inside the window, open.', 'Where it started. The window gives it its width again.'],
  'attached-left': ['Sticks the side panel to the window\u2019s left edge, outside it.', 'The page keeps its full width. Only offered when the screen has room for the panel beside the window.'],
  'attached-right': ['Sticks the side panel to the window\u2019s right edge, outside it.', 'The page keeps its full width. Only offered when the screen has room for the panel beside the window.'],
  floating: ['Lets the side panel float as a window of its own, where it stands now.', 'Drag its title line to put it anywhere. The x puts it back in its spot, folded.'],
};

/** The key that folds the panel: it points the way the panel goes. */
function foldGlyph(where: Where): string {
  if (where === 'attached-left') return '>';
  if (where === 'attached-right') return '<';
  if (where === 'floating') return '_';
  return '>';
}

export default function SidePanelGrip({
  where,
  folded,
  room,
  handlers,
  onMove,
  onFold,
  onClose,
}: {
  where: Where;
  /** A floating panel folded to its title line: the fold key becomes the one that opens it. */
  folded: boolean;
  room: Room | null;
  handlers: {
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) => void;
    onPointerMove: (event: ReactPointerEvent<HTMLElement>) => void;
    onPointerUp: (event: ReactPointerEvent<HTMLElement>) => void;
    onPointerCancel: () => void;
  };
  onMove: (where: Where) => void;
  onFold: () => void;
  onClose: () => void;
}) {
  const out = where !== 'home';
  const [menu, setMenu] = useState(false);
  const moveKey = useRef<HTMLButtonElement>(null);
  const menuBox = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const choices = movesTo(room);

  // The menu opens on the place the panel is in, and Esc, or a press elsewhere, closes it with focus back on its key.
  useEffect(() => {
    if (!menu) return;
    const items = menuBox.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
    const current = menuBox.current?.querySelector<HTMLButtonElement>('button[aria-checked="true"]');
    (current ?? items?.[0])?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setMenu(false);
        moveKey.current?.focus();
      }
    };
    const onPress = (event: PointerEvent) => {
      if (event.target instanceof Node && (menuBox.current?.contains(event.target) || moveKey.current?.contains(event.target))) return;
      setMenu(false);
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('pointerdown', onPress, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('pointerdown', onPress, true);
    };
  }, [menu]);

  const stepMenu = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const items = Array.from(menuBox.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []);
    if (items.length === 0) return;
    event.preventDefault();
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === 'ArrowDown' ? (at + 1) % items.length : (at - 1 + items.length) % items.length;
    items[next]?.focus();
  };

  const choose = (to: Where) => {
    setMenu(false);
    moveKey.current?.focus();
    if (to !== where) onMove(to);
  };

  return (
    <div
      role="group"
      aria-label="Side panel title line"
      data-side-grip
      onPointerDown={(event) => {
        if (event.target instanceof Element && event.target.closest('button, [role="menu"]') !== null) return;
        handlers.onPointerDown(event);
      }}
      onPointerMove={handlers.onPointerMove}
      onPointerUp={handlers.onPointerUp}
      onPointerCancel={handlers.onPointerCancel}
      className="side-grip relative flex shrink-0 cursor-grab touch-none items-center gap-1 px-2 pt-1 pb-0.5"
    >
      {out ? <span className="text-label font-bold text-ink">SIDE PANEL</span> : null}
      <button
        ref={moveKey}
        type="button"
        onClick={() => setMenu((was) => !was)}
        aria-haspopup="menu"
        aria-expanded={menu}
        aria-controls={menu ? menuId : undefined}
        aria-label={`Move the side panel (now ${PLACE_NAME[where]})`}
        className={TITLE_BAR_BUTTON}
        {...explain('Moves the side panel: back in its spot, stuck to either edge of the window, or floating.', 'The same places you can drag it to by this title line, for the keyboard. An edge only shows when the screen has room beside the window.')}
      >
        [ MOVE ]
      </button>
      <span aria-hidden="true" className="side-grip-dots h-2 min-w-2 flex-1" />
      <button
        type="button"
        onClick={onFold}
        aria-label={folded ? 'Open the side panel' : 'Fold the side panel'}
        title={folded ? 'Open the side panel' : 'Fold the side panel'}
        className={TITLE_BAR_BUTTON}
        {...(folded
          ? explain('Opens the floating side panel again.', 'It stays floating, where you left it.')
          : explain(out ? 'Folds the side panel to its title line or a slim tab, where it stands.' : 'Folds the side panel away to a thin strip at the edge.', out ? 'The key on the tab, or on the title line, opens it again. It stays where you put it.' : 'Gives the page the whole width. The < key on the strip brings the panel back, and it stays the way you leave it on every page.'))}
      >
        {folded ? '+' : foldGlyph(where)}
      </button>
      {out ? (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close the side panel (back in its spot, folded)"
          title="Close the side panel"
          className={TITLE_BAR_BUTTON}
          {...explain('Closes the side panel: it goes back to its spot in the window, folded.', 'The < key on the strip there brings it back inside the window. Dragging the title line back onto its spot does the same.')}
        >
          {'\u00d7'}
        </button>
      ) : null}
      <span className="sr-only" role="status" aria-live="polite" data-side-panel-place={where}>
        {`Side panel ${PLACE_NAME[where]}`}
      </span>
      {menu ? (
        <div
          ref={menuBox}
          id={menuId}
          role="menu"
          aria-label="Where the side panel goes"
          onKeyDown={stepMenu}
          className="frame absolute top-full left-2 z-20 flex min-w-40 flex-col gap-1 bg-paper p-1"
          data-side-move-menu
        >
          {choices.map((choice) => (
            <button
              key={choice.where}
              type="button"
              role="menuitemradio"
              aria-checked={choice.where === where}
              disabled={!choice.enabled}
              onClick={() => choose(choice.where)}
              className="key flex w-full cursor-pointer items-center px-2 py-1 text-left text-label disabled:cursor-not-allowed disabled:opacity-60"
              data-side-move-to={choice.where}
              {...explain(...CHOICE_WORDS[choice.where])}
            >
              [ {choice.where === where ? '\u25a0' : '\u00a0'} {CHOICE_WORD[choice.where]} ]
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
