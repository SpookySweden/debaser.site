'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react';
import { BAR_NAMES, barCall, barDropState, barTakes, closeBarPrompt, subscribeToBarDrop, type BarChoice, type BarId, type BarSend } from '../lib/ui/bar-drop';
import { PLATE } from '../lib/ui/controls';

const noState = () => barDropState();

/** How long "QUEUED" stays up before the prompt goes (long enough to read, short enough not to be in the way). */
const DONE_MS = 1200;

/**
 * **Drag to the bar** (SPEC-player-bars.md, step 1), the one layer in `app/layout.tsx`: the picture that follows the pointer
 * while an item is dragged, a frame round each bar it can be dropped on, and the one prompt that asks QUEUE or PLAY NOW. The
 * prompt is a dialog: it takes focus, Tab stays inside it, Esc and a press anywhere else put it away, and focus goes back to
 * where it came from. Nothing here plays anything: each choice runs the item's own call (`bar-drop.ts` `barCall`).
 */
export default function BarDropLayer() {
  const { drag, prompt } = useSyncExternalStore(subscribeToBarDrop, barDropState, noState);
  return (
    <>
      {drag !== null ? (
        <>
          {(Object.keys(drag.boxes) as BarId[]).map((bar) => {
            const box = drag.boxes[bar];
            if (box === undefined) return null;
            const over = drag.over === bar;
            return (
              <div
                key={bar}
                className={`pointer-events-none fixed z-float flex items-center justify-center border-thick text-label font-strong text-ink-plate ${over ? 'border-ink-plate bg-acid' : 'border-ink-plate bg-paper opacity-80'}`}
                style={{ left: box.left, top: box.top, width: box.right - box.left, height: box.bottom - box.top }}
                data-bar-zone={bar}
                data-over={over ? 'true' : 'false'}
              >
                {over ? `DROP HERE: ${BAR_NAMES[bar]}` : BAR_NAMES[bar]}
              </div>
            );
          })}
          <div className="pointer-events-none fixed z-cursor max-w-64 truncate frame bg-paper px-1 text-label text-ink" style={{ left: drag.x + 12, top: drag.y + 12 }} data-bar-drag-ghost>
            {drag.send.title}
          </div>
        </>
      ) : null}
      {prompt !== null ? <BarPrompt key={prompt.send.title + prompt.targets.join()} send={prompt.send} targets={prompt.targets} /> : null}
    </>
  );
}

function BarPrompt({ send, targets }: { send: BarSend; targets: BarId[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [said, setSaid] = useState<{ words: string; good: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const closing = useRef<number | null>(null);

  useEffect(() => {
    box.current?.querySelector<HTMLElement>('button:not(:disabled)')?.focus();
    return () => {
      if (closing.current !== null) window.clearTimeout(closing.current);
    };
  }, []);

  // A press anywhere else puts it away.
  useEffect(() => {
    const away = (event: PointerEvent) => {
      if (box.current !== null && event.target instanceof Node && box.current.contains(event.target)) return;
      closeBarPrompt();
    };
    document.addEventListener('pointerdown', away, true);
    return () => document.removeEventListener('pointerdown', away, true);
  }, []);

  const choose = useCallback(
    async (bar: BarId, choice: BarChoice) => {
      if (busy) return;
      const call = barCall(send, bar, choice);
      if (typeof call === 'string') {
        setSaid({ words: call, good: false });
        return;
      }
      setBusy(true);
      setSaid({ words: '… ONE MOMENT', good: true });
      const failure = await call();
      setBusy(false);
      if (failure !== null) {
        setSaid({ words: failure, good: false });
        return;
      }
      setSaid({ words: choice === 'queue' ? `✓ QUEUED ON THE ${BAR_NAMES[bar]}` : `✓ PLAYING ON THE ${BAR_NAMES[bar]}`, good: true });
      closing.current = window.setTimeout(closeBarPrompt, DONE_MS);
    },
    [busy, send],
  );

  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeBarPrompt();
      return;
    }
    if (event.key !== 'Tab') return;
    const keys = [...(box.current?.querySelectorAll<HTMLElement>('button:not(:disabled)') ?? [])];
    if (keys.length === 0) return;
    const first = keys[0];
    const last = keys[keys.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div
      ref={box}
      role="dialog"
      aria-label={`Send "${send.title}" to a bar`}
      onKeyDown={onKey}
      className="frame fixed bottom-[calc(var(--bottom-bar,0px)+0.5rem)] left-1/2 z-popout flex w-96 max-w-[90vw] -translate-x-1/2 flex-col gap-1 bg-paper p-2 text-ink"
      data-bar-prompt
    >
      <p className="truncate text-title font-strong" data-bar-prompt-title>
        {send.title}
      </p>
      {targets.map((bar) => {
        const side = send[bar];
        return (
          <div key={bar} className="flex flex-wrap items-center gap-1" data-bar-prompt-target={bar}>
            <span className="w-24 shrink-0 text-label font-strong">{BAR_NAMES[bar]}</span>
            {barTakes(send, bar) ? (
              <>
                {side.queue !== undefined ? (
                  <button type="button" className={PLATE} disabled={busy} onClick={() => void choose(bar, 'queue')} data-bar-choice="queue" aria-label={`Queue "${send.title}" on the ${BAR_NAMES[bar].toLowerCase()}`}>
                    [ + QUEUE ]
                  </button>
                ) : null}
                {side.play !== undefined ? (
                  <button type="button" className={PLATE} disabled={busy} onClick={() => void choose(bar, 'play')} data-bar-choice="play" aria-label={`Play "${send.title}" now on the ${BAR_NAMES[bar].toLowerCase()}`}>
                    [ ▶ PLAY NOW ]
                  </button>
                ) : null}
                {side.note !== undefined ? <span className="w-full text-label text-ink">{side.note}</span> : null}
              </>
            ) : (
              <span className="min-w-0 flex-1 text-label text-ink" data-bar-cannot>
                {side.note ?? `THE ${BAR_NAMES[bar]} CANNOT TAKE THIS.`}
              </span>
            )}
          </div>
        );
      })}
      <div className="flex items-center gap-1">
        <button type="button" className={PLATE} onClick={closeBarPrompt} data-bar-choice="cancel">
          [ CANCEL ]
        </button>
        <span role="status" className={`min-w-0 flex-1 text-label ${said?.good === false ? 'font-strong' : ''}`} data-bar-prompt-said>
          {said?.words ?? ''}
        </span>
      </div>
    </div>
  );
}
