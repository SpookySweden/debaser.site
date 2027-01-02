'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { backdropCard, subscribeToBackdropCard } from '../../lib/backdrops/card';
import type { Card } from '../../lib/backdrops/cyclical/edit-model';
import { cardAtAction, EDIT_CLOSE, EDIT_COPY, EDIT_FOLLOW, EDIT_LET, EDIT_PASTE, EDIT_RESET, EDIT_UNDO, editAction, tryAction } from '../../lib/backdrops/cyclical/edit-words';
import { fireBackdropAction } from '../../lib/backdrops/runtime';
import InspectCard from './InspectCard';

/** What CYCLICAL OMEGA's `Engine.card` sends (`edit-live.ts`'s `EditCard`). */
type Sent = { card: Card; follow: boolean; ahead?: string; undo?: string; said?: string; copied?: string; fits?: boolean };

const isSent = (value: unknown): value is Sent => typeof value === 'object' && value !== null && 'card' in value && 'follow' in value;

/** Where the card was dragged to (its top left corner); null: docked at the right edge. Kept while the page is open. */
let left: { x: number; y: number } | null = null;

/** Puts the open card away, or null with none on the screen. */
let closeCard: (() => void) | null = null;

/**
 * ESC (BODY EDITOR B5): the number box first, then the card, then whatever ESC did before (SANDBOX, the sky). Heard from the
 * moment this file loads, so ahead of SANDBOX's own ESC, which would leave SANDBOX with the card still open. Only with the
 * keyboard in the card or on nothing: a field or a window elsewhere keeps its own ESC.
 */
function escape(event: KeyboardEvent): void {
  if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || closeCard === null) return;
  if (document.documentElement.hasAttribute('data-omega-show')) return; // (SHOW VIEW is up: all this is out of sight, and ESC is SHOW's.)
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  if (target !== document.body && target.closest('[data-omega-inspect]') === null) return;
  const holder = document.querySelector('[data-omega-inspect]');
  if (holder === null || holder.getClientRects().length === 0) return;
  // A dialogue over everything takes the key itself.
  if ([...document.querySelectorAll('[role="dialog"][aria-modal="true"], [data-tour-card]')].some((one) => one.getClientRects().length > 0)) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  // A key held down does one thing.
  if (event.repeat) return;
  if (target instanceof HTMLInputElement && target.dataset.inspectBox !== undefined) {
    target.dataset.cancel = '';
    target.blur();
    return;
  }
  closeCard();
}
/** CTRL + Z (BODY EDITOR B8): the last change taken back, while a card is open. Only with the keyboard in the card or on nothing, as ESC; a field being typed in keeps its own. */
function takeBack(event: KeyboardEvent): void {
  if (event.key.toLowerCase() !== 'z' || !(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey || event.defaultPrevented || event.isComposing || closeCard === null) return;
  const target = event.target;
  if (!(target instanceof HTMLElement) || target.isContentEditable || (target instanceof HTMLInputElement && target.type !== 'range')) return;
  if (target !== document.body && target.closest('[data-omega-inspect]') === null) return;
  const holder = document.querySelector('[data-omega-inspect]');
  if (holder === null || holder.getClientRects().length === 0) return;
  event.preventDefault();
  fireBackdropAction('cyclical', EDIT_UNDO);
}
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', escape, { capture: true });
  window.addEventListener('keydown', takeBack);
}

/** `at` held inside the window, above SANDBOX's strip: the whole card stays in sight. */
function inside(at: { x: number; y: number }, holder: HTMLElement): { x: number; y: number } {
  const floor = document.querySelector('[data-sandbox-strip]')?.getBoundingClientRect().top ?? window.innerHeight;
  const x = Math.max(0, Math.min(at.x, document.documentElement.clientWidth - holder.offsetWidth));
  const y = Math.max(0, Math.min(at.y, floor - Math.min(holder.scrollHeight, floor)));
  return { x: Math.round(x), y: Math.round(y) };
}

/**
 * CYCLICAL OMEGA's EDIT card on the screen (SPEC-starfield-3 push 5, Luke's D6): the body pressed inside a galaxy, every row
 * set live. It sits at the right edge, over the sky and under the menus (`z-sky-label`, as SANDBOX's strip), absolutely
 * placed so it moves nothing; its height stops short of SANDBOX's strip (globals.css), its rows scrolling in it. Its title
 * line drags it elsewhere, never past an edge (two presses dock it again). Every key goes back to the sky as a one-press
 * action word (`edit-words.ts`); the numbers it shows are the sky's own, sent after the steps that changed them. There is
 * no PAUSE here: SANDBOX's pause does not stop a galaxy's bodies (`dive.ts`'s `paceTime`), so it would be a key with
 * nothing behind it.
 */
export default function OmegaInspect() {
  const sent = useSyncExternalStore(subscribeToBackdropCard, backdropCard, () => null);
  const [at, setAt] = useState(left);
  const holder = useRef<HTMLDivElement>(null);
  const shown = isSent(sent);
  const place = (next: { x: number; y: number } | null) => {
    left = next;
    setAt(next);
  };

  useEffect(() => {
    if (!shown) return;
    closeCard = () => fireBackdropAction('cyclical', EDIT_CLOSE);
    return () => {
      closeCard = null;
    };
  }, [shown]);

  // A card that grew (another tab, another body), or a smaller window, pulls a dragged card back inside.
  useEffect(() => {
    const card = holder.current?.firstElementChild;
    if (!shown || !card) return;
    const pull = () => {
      if (left === null || holder.current === null) return;
      const next = inside(left, holder.current);
      if (next.x !== left.x || next.y !== left.y) place(next);
    };
    const grown = new ResizeObserver(pull);
    grown.observe(card);
    // SANDBOX's strip growing (the saved scenes) moves neither: its room is written on <html> (`--sandbox-room`).
    const room = new MutationObserver(pull);
    room.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
    window.addEventListener('resize', pull);
    return () => {
      room.disconnect();
      grown.disconnect();
      window.removeEventListener('resize', pull);
    };
  }, [shown]);

  // The sky is told where the card stands, so that what it points at is not drawn under it (`edit-ahead.ts`).
  useEffect(() => {
    const box = holder.current;
    if (!shown || box === null) return;
    let told = '';
    const tell = () => {
      const { left: x0, top: y0, right: x1, bottom: y1 } = box.getBoundingClientRect();
      const [w, h] = [window.innerWidth, window.innerHeight];
      const word = cardAtAction({ x0: x0 / w, y0: y0 / h, x1: x1 / w, y1: y1 / h });
      if (word !== told) fireBackdropAction('cyclical', (told = word));
    };
    const grown = new ResizeObserver(tell);
    grown.observe(box);
    window.addEventListener('resize', tell);
    return () => {
      grown.disconnect();
      window.removeEventListener('resize', tell);
      fireBackdropAction('cyclical', cardAtAction(null));
    };
  }, [shown, at]);

  if (!isSent(sent)) return null;
  const { card, follow, ahead, undo, said, copied, fits } = sent;

  const grab = (event: ReactPointerEvent<HTMLElement>) => {
    const box = holder.current;
    if (event.button !== 0 || box === null) return;
    event.preventDefault();
    const line = event.currentTarget;
    const from = box.getBoundingClientRect();
    const dx = event.clientX - from.left;
    const dy = event.clientY - from.top;
    const start = { x: event.clientX, y: event.clientY };
    line.setPointerCapture(event.pointerId);
    const move = (to: PointerEvent) => {
      // A press that hardly moves is not a drag (two of them dock the card).
      if (left === null && Math.hypot(to.clientX - start.x, to.clientY - start.y) < 4) return;
      place(inside({ x: to.clientX - dx, y: to.clientY - dy }, box));
    };
    const drop = () => {
      line.removeEventListener('pointermove', move);
      line.removeEventListener('pointerup', drop);
      line.removeEventListener('pointercancel', drop);
    };
    line.addEventListener('pointermove', move);
    line.addEventListener('pointerup', drop);
    line.addEventListener('pointercancel', drop);
  };

  return (
    <div
      ref={holder}
      className={`omega-inspect fixed z-sky-label overflow-y-auto max-sm:hidden ${at === null ? 'right-2 top-12' : ''}`}
      style={at === null ? undefined : ({ left: at.x, top: at.y, '--inspect-top': `${at.y}px` } as CSSProperties)}
      data-sandbox-keep=""
      data-omega-inspect=""
      data-inspect-placed={at === null ? 'docked' : 'dragged'}
    >
      <InspectCard
        card={card}
        onEdit={(key, value) => fireBackdropAction('cyclical', editAction(card.id, key, value))}
        onReset={() => fireBackdropAction('cyclical', EDIT_RESET)}
        ahead={ahead}
        onTry={(key, value) => fireBackdropAction('cyclical', tryAction(card.id, key, value))}
        onLet={() => fireBackdropAction('cyclical', EDIT_LET)}
        undo={undo}
        said={said}
        onUndo={() => fireBackdropAction('cyclical', EDIT_UNDO)}
        onCopy={() => fireBackdropAction('cyclical', EDIT_COPY)}
        copied={copied}
        onPaste={fits === true ? () => fireBackdropAction('cyclical', EDIT_PASTE) : undefined}
        onFollow={follow ? () => fireBackdropAction('cyclical', EDIT_FOLLOW) : undefined}
        onClose={() => fireBackdropAction('cyclical', EDIT_CLOSE)}
        onGrab={grab}
        onDock={() => place(null)}
      />
    </div>
  );
}
