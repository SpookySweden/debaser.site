'use client';

import { useCallback, useEffect, useRef, useSyncExternalStore, type PointerEvent as ReactPointerEvent } from 'react';
import { barAt, barDrag, barOnScreen, barPrompt, CANNOT, closeBarPrompt, openBarPrompt, setBarDrag, subscribeBarDrop, type BarDropSpec, type BarKind } from '../lib/ui/bar-drop';
import { KEY_FOCUS, PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';

/** How far the pointer must travel before a press becomes a drag, so a plain click still presses. */
const DRAG_FROM = 8;

/**
 * **Drag to the bar** (SPEC-player-bars.md step 1). `useBarDrag(spec)` gives a card two things: `grip`, spread on the card's
 * outer element (a mouse pressed on it and moved past a few pixels carries the card's title to a bar; let go over a bar and the
 * prompt asks QUEUE or PLAY NOW), and `send`, the TO BAR key's press (the same prompt, for touch and the keyboard). The prompt calls
 * the card's own play and queue (`spec.music`/`spec.stream`), never a playback path of its own.
 */
export function useBarDrag(spec: BarDropSpec): { grip: { onPointerDown: (event: ReactPointerEvent<HTMLElement>) => void; onDragStart: (event: React.DragEvent) => void }; send: (from?: HTMLElement | null) => void } {
  const latest = useRef(spec);
  useEffect(() => {
    latest.current = spec;
  });
  const cleanup = useRef<(() => void) | null>(null);
  useEffect(() => () => cleanup.current?.(), []);

  const onPointerDown = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [data-no-bar-drag]') !== null) return;
    cleanup.current?.();
    const startX = event.clientX;
    const startY = event.clientY;
    const origin = event.currentTarget;
    let dragging = false;
    const move = (at: PointerEvent) => {
      if (!dragging && Math.hypot(at.clientX - startX, at.clientY - startY) < DRAG_FROM) return;
      dragging = true;
      window.getSelection()?.removeAllRanges();
      setBarDrag({ title: latest.current.title, x: at.clientX, y: at.clientY, over: barAt(at.clientX, at.clientY) });
    };
    const stop = () => {
      document.removeEventListener('pointermove', move, true);
      document.removeEventListener('pointerup', up, true);
      document.removeEventListener('pointercancel', abort, true);
      cleanup.current = null;
    };
    const up = (at: PointerEvent) => {
      stop();
      if (!dragging) return;
      // The click that ends a drag is not a press on the card.
      const swallow = (click: Event) => click.stopPropagation();
      window.addEventListener('click', swallow, { capture: true, once: true });
      window.setTimeout(() => window.removeEventListener('click', swallow, true), 0);
      const bar = barAt(at.clientX, at.clientY);
      setBarDrag(null);
      if (bar !== null) openBarPrompt(latest.current, bar, origin.querySelector<HTMLElement>('[data-bar-send]') ?? null);
    };
    const abort = () => {
      stop();
      setBarDrag(null);
    };
    cleanup.current = () => {
      stop();
      if (dragging) setBarDrag(null);
    };
    document.addEventListener('pointermove', move, true);
    document.addEventListener('pointerup', up, true);
    document.addEventListener('pointercancel', abort, true);
  }, []);

  const send = useCallback((from?: HTMLElement | null) => {
    openBarPrompt(latest.current, barOnScreen(), from ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null));
  }, []);

  // A picture or link dragged natively would cancel the pointer drag; the card's own drag replaces it.
  const onDragStart = useCallback((event: React.DragEvent) => event.preventDefault(), []);
  return { grip: { onPointerDown, onDragStart }, send };
}

/** The TO BAR key: the keyboard and touch way to the same prompt as a drop (key `B` on a MEDIA card). */
export function SendToBarKey({ title, onSend, className }: { title: string; onSend: (from: HTMLElement) => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={(event) => onSend(event.currentTarget)}
      aria-label={`Send "${title}" to the bar: queue it or play it now`}
      className={className ?? PLATE}
      data-bar-send
      data-no-bar-drag
      {...explain('Sends this to the bar at the foot of the screen: you choose QUEUE or PLAY NOW. You can also drag the card onto the bar.', 'Key: B.')}
    >
      [ TO BAR ]
    </button>
  );
}

const BAR_WORDS: Record<BarKind, string> = { music: 'PERSONAL BAR', stream: 'ROOM BAR' };

/** Drawn once in the layout: the card that follows the pointer while dragging, and the prompt on the drop. */
export default function BarDrop() {
  const drag = useSyncExternalStore(subscribeBarDrop, barDrag, () => null);
  const prompt = useSyncExternalStore(subscribeBarDrop, barPrompt, () => null);
  const first = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prompt === null) return;
    (first.current ?? box.current?.querySelector<HTMLElement>('button'))?.focus();
  }, [prompt]);

  return (
    <>
      {drag !== null ? (
        <div className="frame pointer-events-none fixed z-overlay max-w-64 truncate bg-paper px-2 py-1 text-label font-bold text-ink" style={{ left: drag.x + 12, top: drag.y + 12 }} data-bar-drag-ghost data-over={drag.over ?? 'none'}>
          {drag.over === null ? drag.title : `DROP ON THE ${BAR_WORDS[drag.over]}: ${drag.title}`}
        </div>
      ) : null}
      {prompt !== null ? <Prompt key={prompt.spec.title + prompt.bar} prompt={prompt} boxRef={box} firstRef={first} /> : null}
    </>
  );
}

function Prompt({ prompt, boxRef, firstRef }: { prompt: NonNullable<ReturnType<typeof barPrompt>>; boxRef: React.RefObject<HTMLDivElement | null>; firstRef: React.RefObject<HTMLButtonElement | null> }) {
  const choice = prompt.bar === 'music' ? prompt.spec.music : prompt.spec.stream;
  const titleId = 'bar-drop-title';
  const onKey = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeBarPrompt();
      return;
    }
    if (event.key !== 'Tab') return;
    const keys = [...(boxRef.current?.querySelectorAll<HTMLElement>('button') ?? [])];
    if (keys.length === 0) return;
    const at = keys.indexOf(document.activeElement as HTMLElement);
    const next = event.shiftKey ? (at <= 0 ? keys.length - 1 : at - 1) : at === keys.length - 1 ? 0 : at + 1;
    event.preventDefault();
    keys[next]?.focus();
  };
  const run = (call: () => void) => {
    // Hand the focus back first, so what the call does to the page cannot lose it.
    closeBarPrompt();
    call();
  };
  return (
    <div
      ref={boxRef}
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      onKeyDown={onKey}
      className="frame fixed left-1/2 z-popout flex w-[min(28rem,calc(100vw-1rem))] -translate-x-1/2 flex-col gap-2 bg-paper p-2 font-mono text-ink"
      style={{ bottom: 'calc(var(--bottom-bar, 3.5rem) + 1rem)' }}
      data-bar-prompt
      data-bar-prompt-bar={prompt.bar}
    >
      <p id={titleId} className="text-label font-bold wrap-anywhere" data-bar-prompt-title>
        {BAR_WORDS[prompt.bar]}: {prompt.spec.title}
      </p>
      {choice === null ? (
        <p role="status" className="text-label font-strong" data-bar-prompt-cannot>
          {CANNOT[prompt.bar]}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        {choice !== null ? (
          <>
            {choice.queue !== null ? (
            <button ref={firstRef} type="button" onClick={() => run(choice.queue as () => void)} className={PLATE} data-bar-prompt-key="queue" {...explain('Puts this at the back of the queue.', 'It plays after everything already waiting.')}>
              + QUEUE
            </button>
            ) : null}
            <button ref={choice.queue === null ? firstRef : undefined} type="button" onClick={() => run(choice.playNow)} className={PLATE} data-bar-prompt-key="play-now" {...explain('Starts this now, in place of what is playing.', 'The same as its own play key.')}>
              ▶ PLAY NOW
            </button>
          </>
        ) : null}
        <button ref={choice === null ? firstRef : undefined} type="button" onClick={closeBarPrompt} className={`${PLATE} ${KEY_FOCUS}`} data-bar-prompt-key="cancel" {...explain('Shuts this without doing anything.', 'Esc does the same.')}>
          {choice === null ? 'OK' : 'CANCEL'}
        </button>
      </div>
    </div>
  );
}
