'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { PLATE } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';

/**
 * BROWSER's tools in the address row (SPEC-seeing-machine decision 80): one line beside the address box, the ones that don't fit out of
 * sight along it (a press or Tab still reaches each), and [ MORE ▾ ] while some don't fit, which lays every tool out over the top of the
 * page and shuts on a press of one, Escape, a press outside or the key again. Its place in the row is kept while open, so nothing moves.
 */
export default function SeeingToolStrip({ children }: { children: ReactNode }) {
  const place = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState(false);
  const [open, setOpen] = useState(false);

  // Whether some tools are out of sight: asked after every drawing (the tools come and go with the page) and when the row changes width.
  useLayoutEffect(() => {
    const line = strip.current;
    if (line === null || open) return;
    const now = line.scrollWidth > line.clientWidth + 1;
    if (now !== over) setOver(now);
  }, [children, open, over]);
  useEffect(() => {
    const line = strip.current;
    if (line === null || typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(() => {
      if (!line.isConnected || line.dataset.open !== undefined) return;
      setOver(line.scrollWidth > line.clientWidth + 1);
    });
    watch.observe(line);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const onPress = (event: PointerEvent) => {
      if (!(event.target instanceof Node) || place.current?.parentElement?.contains(event.target) !== true) setOpen(false);
    };
    const onBlur = () => setOpen(false);
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPress);
    window.addEventListener('blur', onBlur);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPress);
      window.removeEventListener('blur', onBlur);
    };
  }, [open]);

  return (
    <>
      <div ref={place} className="relative flex min-w-0 grow basis-40 items-center" data-seeing-tools-strip>
        <div
          ref={strip}
          data-open={open ? '' : undefined}
          className={
            open
              ? // Laid out from the strip's right edge leftward, over MEDIA and the address if it needs to, so a narrow strip still lays each tool out whole.
                'frame absolute top-0 right-0 z-20 flex w-max max-w-2xl min-w-full flex-wrap items-center gap-1 bg-paper p-1 whitespace-nowrap'
              : 'seeing-strip flex min-w-0 flex-1 flex-nowrap items-center gap-x-1 overflow-x-auto whitespace-nowrap'
          }
          onClickCapture={(event) => {
            // A tool pressed from the laid-out list shuts it, as a lens picked shuts the lens list.
            if (open && event.target instanceof Element && event.target.closest('button, a') !== null) queueMicrotask(() => setOpen(false));
          }}
          data-seeing-keyrow
        >
          {children}
        </div>
      </div>
      {over || open ? (
        <button
          type="button"
          aria-expanded={open}
          title="Every tool, laid out over the top of the page"
          onClick={() => setOpen(!open)}
          className={`${PLATE} shrink-0`}
          data-seeing-more
          {...explain(open ? 'Puts the list of tools away again.' : 'Lays out every tool for this page over the top of it: the ones that do not fit on this row as well as the ones that do.', 'A press of a tool, Escape or a press outside puts the list away. The row also scrolls sideways to the ones out of sight.')}
        >
          {open ? '[ MORE ▴ ]' : '[ MORE ▾ ]'}
        </button>
      ) : null}
    </>
  );
}
