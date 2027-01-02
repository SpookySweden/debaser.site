'use client';

import { useCallback, useEffect, useRef, useSyncExternalStore, type ReactNode } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { WINDOW_TITLE_BAR } from '../lib/ui/controls';
import { explain, explainFrom, type Explanation } from '../lib/ui/explain';
import { useTitleRows } from '../lib/ui/use-title-rows';
import { useWindowDrag } from '../lib/ui/use-window-drag';
import { holdPlace } from '../lib/ui/hold-place';
import { foldWindow, isFolded, mayFold, subscribeToFolded, type FoldKey } from '../lib/ui/folded-windows';
import { Resting } from '../lib/ui/resting';
import { gameRunning } from '../lib/games/background-game';
import { siteOpened } from '../lib/games/game-keys';
import { WindowKey, WindowKeys } from './WindowKey';
import {
  beginMove,
  beginResize,
  bringToFront,
  detachWindow,
  endMove,
  endResize,
  layoutTop,
  liveWindow,
  moveTo,
  registerWindow,
  resizeTo,
  setWindowAway,
  subscribeToWindowLayout,
  toggleMaximise,
  windowClosed,
  windowOpened,
  type ResizeEdges,
  type WindowSize,
} from '../lib/ui/window-layout';

type DockWindowProps = {
  /** Which window this is, for the layout store and the saved layout. Stable, and unique per window. */
  id: string;
  /**
   * The layout store's name for it, when that differs from `id` (which stays its `data-dock-window`): a window whose
   * starting size changed takes a new one, so a box saved at the old size does not stick (the room, list 4).
   */
  layoutId?: string;
  /**
   * Draws a `[ □ ]` key between `[ _ ]` and `[ × ]` (a desktop only): it fills the page and, pressed again, goes back to
   * its size and place, as a double press on the title line does (Luke, 2026-11-16, the room window).
   */
  maximisable?: boolean;
  title: string;
  /** Right-hand title bar text: a count or a state the title does not already say. */
  badge?: string;
  onClose: () => void;
  /**
   * What this window is and how to handle it: the hover tip of its title line. It used to be a status
   * line across the foot, always on screen (SPEC-efficiency.md moved every how-to sentence into a tip).
   */
  status?: string;
  /** Which of the two corners it sits in before anybody drags it. */
  dock?: 'top' | 'bottom';
  /** Its size on a desktop before anybody resizes it. */
  defaultSize: WindowSize;
  /** The least it can be resized to before its contents break. */
  minSize: WindowSize;
  /** Opens filling the screen on a desktop (`WindowSpec.fill`). */
  fill?: boolean;
  /** Opens as tall as `defaultSize` asks, up to the room between the top bar and the player bar (`WindowSpec.tall`). */
  tall?: boolean;
  /**
   * The window has a dock button, and a `[ _ ]` key that folds it away keeping its place (`../lib/ui/folded-windows.ts`;
   * Luke, 2026-12-25): out of sight and resting, until its button (or whatever opens it on something new) brings it back.
   */
  foldKey?: FoldKey;
  /**
   * Draws a `[ _ ]` key beside the close key that folds the window away. Only for a window whose contents
   * must keep running out of sight (the stream room keeps playing); the caller draws the way back.
   */
  onMinimize?: () => void;
  /** The `[ _ ]` key's hover tip, when folding means something more than "out of sight" (a room: its picture floats). */
  minimizeTip?: string;
  /**
   * What the `×` and `[ _ ]` keys explain while EXPLAIN is on (`../lib/ui/explain.ts`), when closing or folding this window does more
   * than put it away (a room: closing it leaves the room). Without them, the plain words below.
   */
  closeWords?: Explanation;
  minimizeWords?: Explanation;
  /**
   * Folded away: still drawn, so what is inside keeps running (a video keeps playing), but invisible and out
   * of reach - the board behind it is usable and nothing in it can be tabbed to.
   */
  minimized?: boolean;
  /**
   * Folded away with one thing inside still on screen (a stream room's floating picture): the window stays invisible,
   * which already keeps the rest out of reach, but it can't be inert, or nothing inside could be pressed.
   */
  pictureOut?: boolean;
  /**
   * Drawn no lower than the top of the music player in whichever shape it is in (`--music-top`: the bar, the phone
   * card, the folded tile), whatever its box says: the stream room, whose keys are on that bar while it shows the
   * stream. Its saved box is left as it is until it is picked up or resized: then it becomes the box it is drawn in,
   * so the window moves as one piece and stays where it is put, never under the bar (`WindowSpec.aboveBar`).
   */
  aboveBottomBar?: boolean;
  /**
   * Room to leave above the window, in CSS pixels (0 for none just now): the stream room, whose top edge companions
   * stand on while it covers their strip (`../lib/companion/ledge.ts`). A window given this is marked `data-headroom`.
   */
  headroom?: number;
  /**
   * Keys of the window's own for its title line, drawn before the close key (the AQUARIUM window's `[ 50% ]`). Each stops its own
   * pointer-down, as the keys here do, or pressing it would start a drag.
   */
  titleKeys?: ReactNode;
  /**
   * Keys that sit right after the window's name rather than at the right end (the room window's VIS, CANVAS, REMOTE, DEVICES and
   * CHAT, R1206-04), or on a row of their own under it in a window too narrow for one row (`use-title-rows.ts`). Each stops its
   * own pointer-down, as `titleKeys` do.
   */
  titleAfter?: ReactNode;
  /** The title line without its two ruled lines either side of the name: the name sits at the left (the room window, R1206-04). */
  titleUnruled?: boolean;
  /** It is the running game's own window: it stays in sight while the rest of the site is lifted away (`../lib/games/background-game.ts`). */
  ofGame?: boolean;
  /** Half see-through, frame and all: for a window whose whole job is to change what is behind it (the AQUARIUM window). */
  seeThrough?: boolean;
  children: ReactNode;
};

/** The `sm` breakpoint, read synchronously so a window never draws one frame in the wrong mode. */
const DESKTOP = '(min-width: 640px)';

function subscribeToDesktop(listener: () => void) {
  const query = window.matchMedia(DESKTOP);
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
}

const isDesktop = () => window.matchMedia(DESKTOP).matches;
const onServer = () => false;

/** The eight grips: four edges, four corners. Each says which edges it moves and what the pointer becomes. */
export const GRIPS: { edges: ResizeEdges; className: string }[] = [
  { edges: { top: true }, className: '-top-1 left-2 right-2 h-2 cursor-ns-resize' },
  { edges: { bottom: true }, className: '-bottom-1 left-2 right-2 h-2 cursor-ns-resize' },
  { edges: { left: true }, className: '-left-1 top-2 bottom-2 w-2 cursor-ew-resize' },
  { edges: { right: true }, className: '-right-1 top-2 bottom-2 w-2 cursor-ew-resize' },
  { edges: { top: true, left: true }, className: '-top-1 -left-1 h-3 w-3 cursor-nwse-resize' },
  { edges: { bottom: true, right: true }, className: '-bottom-1 -right-1 h-3 w-3 cursor-nwse-resize' },
  { edges: { top: true, right: true }, className: '-top-1 -right-1 h-3 w-3 cursor-nesw-resize' },
  { edges: { bottom: true, left: true }, className: '-bottom-1 -left-1 h-3 w-3 cursor-nesw-resize' },
];

/** Pointer capture for a press that should keep tracking off the element it started on. */
function capture(event: ReactPointerEvent<HTMLElement>) {
  event.currentTarget.setPointerCapture(event.pointerId);
}

function release(event: ReactPointerEvent<HTMLElement>) {
  if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
}

/**
 * How far down the screen the foot of a window kept above the bar may reach just now: the top of the music player
 * (`--music-top`, in whichever shape it is in), less the quarter-rem gap such a window is drawn with (`aboveBottomBar`).
 */
function barFloor(): number {
  const root = document.documentElement;
  const reach = Number.parseFloat(root.style.getPropertyValue('--music-top'));
  const rem = Number.parseFloat(window.getComputedStyle(root).fontSize);
  return window.innerHeight - (Number.isFinite(reach) ? reach : 0) - (Number.isFinite(rem) ? rem : 16) * 0.25;
}

/** The docked windows on screen, by layout id: ESC is for the front one of these and no other (R1130-46). */
const onScreen = new Map<string, { room: boolean; close: () => void }>();

/** Whether what has the keyboard has a use of its own for ESC: a list, a menu, an open picker, or a field with words in it. */
function keepsEscape(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  // An open list or picker. A key that merely says its window or fold is open (MODULOS, a folded row) does not count.
  const picker = '[role="listbox"], [role="menu"], [role="dialog"], [role="combobox"][aria-expanded="true"], [aria-haspopup="menu"][aria-expanded="true"], [aria-haspopup="listbox"][aria-expanded="true"], [aria-haspopup="true"][aria-expanded="true"]';
  if (target.closest(picker) !== null) return true;
  // A box whose own ESC does something even when empty says so itself (the new-playlist name, the board's search).
  if (target.closest('[data-keeps-escape]') !== null) return true;
  if (target instanceof HTMLInputElement) return /^(text|search|email|url|tel|password|number)$/.test(target.type) && target.value !== '';
  return target.isContentEditable || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement;
}

/** Closes the front window, as its own [ × ] would, and only that one. */
function escapeFrontWindow(event: KeyboardEvent) {
  if (event.key !== 'Escape' || event.repeat || event.isComposing || event.defaultPrevented) return;
  // While a game is the background ESC is the game's settings, and shuts no window (`../lib/games/game-keys.ts`).
  if (gameRunning()) return;
  // A dialogue or the tour is over everything and takes the key itself (heard on the way down, so it is still there to see),
  // and so does an open panel or card that folds on ESC wherever the keyboard is. Only one that is showing (`edge-swipe.ts`'s
  // own test): the loading screen (`./LoadingGate.tsx`) is a dialogue in every page, hidden by its stylesheet once entered.
  const first = '[role="dialog"][aria-modal="true"], [data-tour-card], [data-escape-first], [data-seeing-lens-list], [data-seeing-keyrow][data-open]';
  if (keepsEscape(event.target) || [...document.querySelectorAll(first)].some((each) => each.getClientRects().length > 0 && getComputedStyle(each).visibility !== 'hidden')) return;
  let front: { z: number; room: boolean; close: () => void } | null = null;
  for (const [id, entry] of onScreen) {
    const z = liveWindow(id)?.z ?? -1;
    if (front === null || z > front.z) front = { z, ...entry };
  }
  // A room is left by its own keys only: with one in front, ESC does nothing.
  if (front === null || front.room) return;
  event.preventDefault();
  front.close();
}

/**
 * A utility window: docked beside the page, draggable, and no scrim.
 *
 * The pop-ups (`./PopoutWindow.tsx`) are dialogues - they take the screen, they close on ESC, and
 * they are right to. This is the other kind of window, the one a desktop kept open *next to* the work:
 * the music archive and the arcade are things a reader consults while standing in a thread, so this
 * frame draws no overlay at all. The feed stays visible and stays usable behind it, which is the
 * whole reason the archive is a window instead of a page.
 *
 * **On a desktop** it is a real window, run by `lib/ui/window-layout.ts`: dragged by its title bar, it
 * snaps flush to other docked windows and they become a group that moves together; any edge or corner
 * resizes it (pushing its group's neighbours along); a double-click on the title bar maximises it; and
 * where it was is saved per account and per screen shape. A shake while dragging, or the `⇲` key, takes
 * it out of its group. **On a phone** it is the bottom sheet it always was, and none of that applies.
 *
 * ESC closes the front one only, on a desktop (R1130-46): two can be open at once, and one key closing both would be
 * worse than none. Never a room, never from a field with words in it, never under a dialogue (`escapeFrontWindow`).
 */
export default function DockWindow({
  id: domId,
  layoutId,
  maximisable = false,
  title,
  badge,
  onClose,
  status,
  dock = 'top',
  defaultSize,
  minSize,
  fill,
  tall,
  foldKey,
  onMinimize,
  minimizeTip = 'Fold away (keeps playing)',
  closeWords,
  minimizeWords,
  minimized = false,
  pictureOut = false,
  aboveBottomBar = false,
  headroom,
  titleKeys,
  titleAfter,
  titleUnruled = false,
  seeThrough = false,
  ofGame = false,
  children,
}: DockWindowProps) {
  // Everything below speaks to the layout store by this name; the page knows the window by `domId`.
  const id = layoutId ?? domId;
  const desktop = useSyncExternalStore(subscribeToDesktop, isDesktop, onServer);
  const getLive = useCallback(() => liveWindow(id), [id]);
  const live = useSyncExternalStore(subscribeToWindowLayout, getLive, () => undefined);

  // Mounting is opening and unmounting is closing: every docked window draws nothing while it is shut.
  useEffect(() => {
    if (!desktop) return;
    registerWindow(id, { min: minSize, size: defaultSize, dock, fill, tall, aboveBar: aboveBottomBar });
    windowOpened(id);
    // (Asked for from the bar with the site lifted away over a game: the site comes back with it.)
    if (!ofGame) siteOpened();
    return () => windowClosed(id);
    // The sizes are per-window constants; re-registering on every render would only churn. (So is `ofGame`, for as long as it is open.)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [desktop, id]);

  const managed = desktop && live !== undefined && live.open;
  // Folded from its own key or its dock button: a desktop only, and only for a window that has a button.
  const folded = useSyncExternalStore(subscribeToFolded, () => foldKey !== undefined && isFolded(foldKey), onServer);
  // Out of sight either way (a room's own fold, or this one).
  const away = minimized || folded;
  useEffect(() => {
    if (!desktop || foldKey === undefined) return;
    return mayFold(foldKey);
  }, [desktop, foldKey]);
  useEffect(() => {
    if (foldKey !== undefined) setWindowAway(id, folded);
  }, [id, foldKey, folded]);
  const titleLine = useRef<HTMLDivElement>(null);
  useTitleRows(titleLine, titleAfter !== undefined, managed ? live.rect.w : null);
  const grouped = managed && live.grouped;

  const closing = useRef(onClose);
  useEffect(() => {
    closing.current = onClose;
  });
  useEffect(() => {
    if (!managed || away) return;
    onScreen.set(id, { room: domId === 'stream', close: () => closing.current() });
    document.addEventListener('keydown', escapeFrontWindow, true);
    return () => {
      onScreen.delete(id);
      if (onScreen.size === 0) document.removeEventListener('keydown', escapeFrontWindow, true);
    };
  }, [managed, away, id, domId]);

  // Unfolded, it comes back on top: a window opened while it was folded away would otherwise cover it.
  const wasAway = useRef(away);
  useEffect(() => {
    if (wasAway.current && !away && managed) {
      bringToFront(id);
      siteOpened();
    }
    wasAway.current = away;
  }, [away, managed, id]);

  // A phone keeps the sheet's own drag, exactly as it was before windows had layouts.
  const { offset, dragHandlers: sheetDrag } = useWindowDrag();

  // Filling and coming back change how many columns there are: what was at the head of each list is put back there.
  const frame = useRef<HTMLElement>(null);
  const pulled = useRef<(() => void) | null>(null);
  const toggleFill = () => {
    const putBack = frame.current === null ? null : holdPlace(frame.current);
    toggleMaximise(id);
    putBack?.();
  };

  const layoutHandlers = {
    onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!managed || event.button !== 0) return;
      capture(event);
      pulled.current = filled && frame.current !== null ? holdPlace(frame.current) : null;
      // The floor is for whichever windows in the drag are kept above the bar; the store asks each.
      beginMove(id, event.clientX, event.clientY, barFloor());
    },
    onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!managed || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
      moveTo(event.clientX, event.clientY);
      // Pulled free of the fill just now.
      if (pulled.current !== null && liveWindow(id)?.restore === null) {
        pulled.current();
        pulled.current = null;
      }
    },
    onPointerUp: (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
      release(event);
      endMove();
    },
    onPointerCancel: (event: ReactPointerEvent<HTMLDivElement>) => {
      release(event);
      endMove();
    },
    onDoubleClick: () => {
      if (managed) toggleFill();
    },
  };

  const titleHandlers = managed ? layoutHandlers : sheetDrag;

  // Asked to leave room above itself, it is drawn that much lower when it would sit nearer the top of the screen than
  // that, and shorter by the same, so its foot stays where it was. Its saved box is left as it is.
  // Maximised (`[ □ ]`, a double press on the title line), it fills the whole page down to the bar and leaves no room above
  // itself: the companions step off its top edge until it is its own size again (Luke, 2026-11-20: "the fill the page button
  // needs to fill the whole page now, in the room, except the bottom bar").
  const filled = managed && live.restore !== null;
  const drop = managed && headroom !== undefined && !filled ? Math.max(0, headroom - live.rect.y) : 0;
  // Kept above the bar: a foot under it is lifted to it whole, the window moving up rather than getting shorter, and only
  // one taller than all the room above the bar is shortened (Luke, 2026-11-16: "must not shrink"; `rectAboveBar`'s sum).
  const highest = Math.max(layoutTop(), filled ? 0 : (headroom ?? 0));
  const foot = 'calc(100vh - var(--music-top, 0px) - 0.25rem';
  const style = managed
    ? {
        left: live.rect.x,
        top: aboveBottomBar ? `max(${highest}px, min(${live.rect.y + drop}px, ${foot} - ${live.rect.h - drop}px)))` : live.rect.y + drop,
        width: live.rect.w,
        height: aboveBottomBar ? `min(${live.rect.h - drop}px, ${foot} - ${highest}px))` : live.rect.h - drop,
        zIndex: 90 + Math.min(live.z, 8),
        // Filled, its scroll columns keep an empty strip at their foot as tall as the dock stands above the bar, so their last
        // lines scroll up clear of it (`.dock-gap-foot`, globals.css; Luke, 2026-12-05: "Dock-high gap at foot"). 0 at its
        // own size, with the dock tucked away (no `--stream-box`) or with the bar folded (the dock then sets `--music-top`).
        '--dock-gap': filled ? 'max(0px, calc(var(--stream-box, 0px) - var(--music-top, 0px)))' : '0px',
      }
    : {
        // Not while folded: a transform would make the window, not the screen, what a floating picture is placed in.
        transform: away ? undefined : `translate(${offset.x}px, ${offset.y}px)`,
        // The sheet's foot sits on the player's top rather than at its usual 5rem.
        ...(aboveBottomBar ? { bottom: 'calc(var(--music-top, 4.75rem) + 0.25rem)' } : {}),
      };
  const corner = dock === 'bottom' ? 'sm:top-auto sm:bottom-28' : 'sm:top-16 sm:bottom-auto';
  const placement = managed
    ? 'fixed'
    : `fixed inset-x-1 bottom-20 z-dock max-h-[62vh] sm:inset-x-auto sm:right-2 sm:max-h-[78vh] ${corner} sm:w-[min(28rem,calc(100vw-1.5rem))]`;

  return (
    <aside
      ref={frame}
      aria-label={title}
      style={style}
      // `invisible` rather than unmounted: taken out of the page, the video would stop and the room would be
      // left. Invisible keeps its box, its sound and its timers, and lets the pointer through to the board.
      className={`${placement}${away ? ' invisible' : ''}${seeThrough ? ' opacity-50' : ''}`}
      inert={away && !pictureOut}
      onPointerDownCapture={managed ? () => bringToFront(id) : undefined}
      data-dock-window={domId}
      data-game-keep={ofGame ? '' : undefined}
      data-grouped={grouped ? 'true' : undefined}
      data-minimized={away ? 'true' : undefined}
      // (A game's settings only stand under the browser's own line: no companion stands on them.)
      data-headroom={ofGame ? undefined : headroom}
    >
      {/* `data-surface`: a CONSTITUTION's whole-window material reaches it (`app/theme/constitution.css`). */}
      <div data-surface="window" className={`frame bg-sun-pale flex ${managed ? 'h-full' : 'max-h-full'} flex-col`}>
        <div
          ref={titleLine}
          {...titleHandlers}
          className={`${WINDOW_TITLE_BAR} cursor-move touch-none select-none${titleUnruled ? ' title-unruled' : ''}`}
          title={grouped ? 'SHAKE WHILE DRAGGING TO DETACH' : status}
        >
          <span className="truncate">{title}</span>
          {titleAfter === undefined ? null : (
            <span className="title-after flex items-center gap-1" data-title-after>
              {titleAfter}
            </span>
          )}
          <span className="flex items-center gap-2">
            {badge === undefined ? null : <span>{badge}</span>}
            <WindowKeys>
              {/* The key way out of a group, for a hand that cannot shake a mouse. Drawn only while the
                  window is grouped: a key that is always there and always disabled is a key nobody can use. */}
              {grouped ? (
                <WindowKey
                  mark="detach"
                  onClick={() => detachWindow(id)}
                  aria-label={`Detach ${title} from its group`}
                  title="Detach from group"
                  {...explain(`Takes the ${title} window out of its group, so it stands and moves on its own again.`, 'Windows dropped onto each other join into a group that moves together. Shaking a window while you drag it does the same as this key.')}
                  className="max-sm:hidden"
                />
              ) : null}
              {titleKeys}
              {foldKey !== undefined && managed ? (
                <WindowKey
                  mark="fold"
                  onClick={(event) => {
                    foldWindow(foldKey);
                    // Pressed from the keyboard, the keyboard goes where the window went: its dock button.
                    if (event.detail === 0) window.requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-dock-key="${foldKey}"]`)?.focus({ preventScroll: true }));
                  }}
                  aria-label={`Fold ${title} away`}
                  title="Fold away (keeps your place)"
                  data-window-fold=""
                  {...explain(`Puts the ${title} window away and keeps your place: what you searched, what was open and how far down you were.`, 'Press its button on the dock to have it back. The × closes it instead, and then it opens fresh.')}
                />
              ) : null}
              {onMinimize === undefined ? null : (
                <WindowKey
                  mark="fold"
                  onClick={onMinimize}
                  aria-label={`Fold ${title} away`}
                  title={minimizeTip}
                  {...explainFrom(minimizeWords ?? { what: `Folds the ${title} window out of sight without closing it.`, why: 'Whatever is playing or loading in it keeps going. Open it again from the key that opened it.' })}
                />
              )}
              {maximisable && managed ? (
                <WindowKey
                  mark={live.restore === null ? 'fill' : 'restore'}
                  onClick={toggleFill}
                  aria-label={live.restore === null ? `Fill the page with ${title}` : `${title} back to its size`}
                  aria-pressed={live.restore !== null}
                  title={live.restore === null ? 'Fill the page' : 'Back to its size'}
                  {...explain(live.restore === null ? `Makes the ${title} window fill the page.` : `Puts the ${title} window back to the size and place it had.`, 'For more room inside the window. Press it again, or drag the title line, to have it back as it was.')}
                  data-window-maximise={live.restore === null ? 'off' : 'on'}
                />
              ) : null}
              <WindowKey
                mark="close"
                onClick={onClose}
                aria-label={`Close ${title}`}
                {...explainFrom(closeWords ?? { what: `Closes the ${title} window.`, why: 'Puts it away so the page behind shows. Open it again from the key that opened it.' })}
              />
            </WindowKeys>
          </span>
        </div>

        {/* No foot: its how-to line is the title line's tip, and its close key is the `×` above. */}
        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          <Resting.Provider value={folded}>{children}</Resting.Provider>
        </div>
      </div>

      {/* The detach cue: a pink frame that blinks and is gone. Keyed by the detach count, so it plays once
          per detach and never on an ordinary render; nothing at all under reduced motion. */}
      {managed && live.flash > 0 ? (
        <div
          key={`detach-${live.flash}`}
          aria-hidden="true"
          className="pointer-events-none absolute -inset-1 hidden border-thick border-bubble motion-safe:block motion-safe:animate-detach"
        />
      ) : null}

      {/* Resize grips: present on a desktop, outside the content, so revealing nothing and moving
          nothing. A mouse affordance - the cursor says which way - and hidden from assistive tech. None on a filled
          window: they would lie along the screen's edges, where a slip threw its old size away (Luke, 2026-12-25). */}
      {managed && !filled
        ? GRIPS.map((grip) => (
            <div
              key={grip.className}
              aria-hidden="true"
              className={`absolute touch-none ${grip.className}`}
              onPointerDown={(event) => {
                if (event.button !== 0) return;
                event.stopPropagation();
                capture(event);
                beginResize(id, grip.edges, event.clientX, event.clientY, barFloor());
              }}
              onPointerMove={(event) => {
                if (event.currentTarget.hasPointerCapture(event.pointerId)) resizeTo(event.clientX, event.clientY);
              }}
              onPointerUp={(event) => {
                release(event);
                endResize();
              }}
              onPointerCancel={(event) => {
                release(event);
                endResize();
              }}
            />
          ))
        : null}
    </aside>
  );
}
