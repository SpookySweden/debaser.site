'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent } from 'react';
import { blockHere } from '../../lib/backdrops/cyclical/block';
import { BLOCK, blockAsked, blockLines, type BlockSays } from '../../lib/backdrops/cyclical/block-words';
import { marksNow, subscribeToMarks } from '../../lib/backdrops/marks';
import { fireBackdropAction } from '../../lib/backdrops/runtime';
import { backdropState, subscribeToBackdrop } from '../../lib/ui/backdrop-slot';
import { siteHidden } from '../../lib/ui/site-hidden';

/**
 * CYCLICAL OMEGA's block (`../../lib/backdrops/cyclical/block.ts`) on the page: its switch, its keys and its large words. Off, this
 * is nothing at all. On when the address ends in `?block=1`, until [ LEAVE ]: the windows step aside as they do in SANDBOX (in this
 * tab only, nothing is remembered), the whole universe comes up, and a strip along the foot says how far the cut is turned and how
 * much is let in, in large letters, with a key for each thing. The strip is the page's own foot meanwhile (`--bottom-bar`), so the
 * chart stands clear of it.
 */

const STILL = '(prefers-reduced-motion: reduce)';
/** How often the switch is said again until the sky answers (its thread may still be starting). */
const AGAIN_MS = 700;

const send = (action: string) => fireBackdropAction('cyclical', action);

/** The keys that are held down: what each starts and stops. With SHIFT, the other way. */
const HELD: Readonly<Record<string, readonly [string, string, string]>> = {
  t: [BLOCK.turn, BLOCK.turnBack, BLOCK.turnStop],
  m: [BLOCK.more, BLOCK.less, BLOCK.moreStop],
};
const PRESSED: Readonly<Record<string, string>> = { b: BLOCK.map, '1': BLOCK.still, '2': BLOCK.rings };

const noAsk = () => () => undefined;
const asked = () => blockAsked(window.location.search);

export default function OmegaBlock() {
  const wanted = useSyncExternalStore(noAsk, asked, () => false);
  const id = useSyncExternalStore(subscribeToBackdrop, backdropState, () => null)?.id ?? null;
  const [left, setLeft] = useState(false);
  if (!wanted || left || id === null) return null;
  if (id !== 'cyclical') {
    return (
      <div className="omega-block z-sky-label frame bg-hardware" data-omega-block="">
        <span className="text-4xl">CHOOSE CYCLICAL OMEGA AS YOUR BACKGROUND</span>
      </div>
    );
  }
  return <Strip onLeave={() => setLeft(true)} />;
}

function Strip({ onLeave }: { onLeave: () => void }) {
  const marks = useSyncExternalStore(subscribeToMarks, marksNow, () => null);
  const [here, setHere] = useState<BlockSays | null>(null);
  const strip = useRef<HTMLDivElement>(null);
  const says = marks?.block ?? here;
  const answered = useRef(false);
  useEffect(() => {
    answered.current = says !== null;
  }, [says]);

  // The switch, said until it is heard; with motion off, the picture asked for again until the block is made.
  useEffect(() => {
    const calm = window.matchMedia(STILL);
    const tick = () => {
      if (!answered.current) send(BLOCK.on);
      if (!calm.matches) return;
      if (blockHere()?.made !== 'yes') send(BLOCK.look);
      setHere(blockHere());
    };
    tick();
    const timer = window.setInterval(tick, AGAIN_MS);
    return () => {
      window.clearInterval(timer);
      send(BLOCK.off);
    };
  }, []);

  // The windows aside, and the strip as the page's foot.
  useEffect(() => {
    const root = document.documentElement;
    const foot = root.style.getPropertyValue('--bottom-bar');
    root.setAttribute('data-sandbox', 'on');
    root.setAttribute('data-site-hidden', 'on');
    const measure = () => {
      const box = strip.current?.getBoundingClientRect();
      if (box !== undefined) root.style.setProperty('--bottom-bar', `${Math.ceil(window.innerHeight - box.top)}px`);
    };
    measure();
    const watch = new ResizeObserver(measure);
    if (strip.current !== null) watch.observe(strip.current);
    window.addEventListener('resize', measure);
    return () => {
      watch.disconnect();
      window.removeEventListener('resize', measure);
      root.removeAttribute('data-sandbox');
      if (!siteHidden()) root.removeAttribute('data-site-hidden');
      if (foot === '') root.style.removeProperty('--bottom-bar');
      else root.style.setProperty('--bottom-bar', foot);
    };
  }, []);

  // (A press on the strip leaves the focus where it was, so the sky's own keys go on working: `onMouseDown`, below.)
  // The keys, heard before the page's own: with nothing focused, or one of the strip's.
  const holding = useRef<string | null>(null);
  const stop = useCallback(() => {
    if (holding.current !== null) send(HELD[holding.current][2]);
    holding.current = null;
  }, []);
  useEffect(() => {
    const ours = (event: KeyboardEvent) => event.target === document.body || (event.target instanceof Element && strip.current?.contains(event.target) === true);
    const down = (event: KeyboardEvent) => {
      if (!ours(event) || event.ctrlKey || event.metaKey || event.altKey) return;
      const key = event.key.toLowerCase();
      const held = HELD[key];
      if (held === undefined && PRESSED[key] === undefined) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const calm = window.matchMedia(STILL).matches;
      if (event.repeat && !calm) return;
      if (held === undefined) send(PRESSED[key]);
      else {
        stop();
        if (!calm) holding.current = key;
        send(held[event.shiftKey ? 1 : 0]);
      }
      if (calm) setHere(blockHere());
    };
    const up = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === holding.current) stop();
    };
    window.addEventListener('keydown', down, { capture: true });
    window.addEventListener('keyup', up, { capture: true });
    window.addEventListener('blur', stop);
    return () => {
      stop();
      window.removeEventListener('keydown', down, { capture: true });
      window.removeEventListener('keyup', up, { capture: true });
      window.removeEventListener('blur', stop);
    };
  }, [stop]);

  /** A key of the strip that works while it is held, as its letter does (`other`: its other way). */
  const press = useCallback((event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const { held = '', other } = event.currentTarget.dataset;
    stop();
    if (!window.matchMedia(STILL).matches) holding.current = held;
    send(HELD[held][other === undefined ? 0 : 1]);
    setHere(blockHere());
  }, [stop]);

  const [first, second] = blockLines(says);
  return (
    <div ref={strip} className="omega-block z-sky-label frame bg-hardware" data-omega-block="" data-sandbox-keep="" role="toolbar" aria-label="THE BLOCK" onMouseDown={(event) => event.preventDefault()}>
      <div className="omega-block-words font-strong text-4xl" data-block-words="" aria-live="off">
        <span className="omega-block-turned">{first}</span>
        <span>{second}</span>
      </div>
      <div className="omega-block-keys text-xl">
        <button type="button" className={KEY} data-held="t" onPointerDown={press} onPointerUp={stop} onPointerCancel={stop} data-block-key="turn" data-explain="TURNS THE CUT WHILE YOU HOLD IT, ABOUT THE LONG LINE ACROSS THE SCREEN. LET GO AND IT RESTS THERE. THE T KEY DOES IT TOO">
          [ T TURN ]
        </button>
        <button type="button" className={KEY} data-held="t" data-other="" onPointerDown={press} onPointerUp={stop} onPointerCancel={stop} data-block-key="turn-back" data-explain="TURNS THE CUT THE OTHER WAY WHILE YOU HOLD IT. SHIFT AND THE T KEY TOGETHER DO IT TOO">
          [ BACK ]
        </button>
        <button type="button" className={KEY} data-held="m" onPointerDown={press} onPointerUp={stop} onPointerCancel={stop} data-block-key="more" data-explain="LETS MORE OF THE UNIVERSE IN WHILE YOU HOLD IT, UNTIL IT IS AS DEEP AS THE WHOLE. THE M KEY DOES IT TOO">
          [ M LET MORE IN ]
        </button>
        <button type="button" className={KEY} data-held="m" data-other="" onPointerDown={press} onPointerUp={stop} onPointerCancel={stop} data-block-key="less" data-explain="LETS LESS IN AGAIN WHILE YOU HOLD IT, DOWN TO ONE THIN CUT. SHIFT AND THE M KEY TOGETHER DO IT TOO">
          [ LESS ]
        </button>
        <button type="button" className={KEY} onClick={() => send(BLOCK.map)} data-block-key="map" data-explain="TURNS IT BACK BY ITSELF TO THE MAP YOU KNOW. THE B KEY DOES IT TOO, AND ESC">
          [ B YOUR MAP ]
        </button>
        <button type="button" className={KEY} onClick={() => send(BLOCK.still)} data-block-key="still" data-explain="CHANGES WHAT STAYS STILL WHILE IT TURNS: THE MIDDLE OF YOUR SCREEN, OR THE MIDDLE OF THE UNIVERSE. DRAG THE MAP FIRST TO SEE THE DIFFERENCE">
          [ 1 STAYS STILL: {says?.still === 'universe' ? 'MIDDLE OF UNIVERSE' : 'MIDDLE OF SCREEN'} ]
        </button>
        <button type="button" className={KEY} onClick={() => send(BLOCK.rings)} data-block-key="rings" data-explain="SHOWS OR HIDES THE BLACK HOLES THAT ARE NEAR THE CUT BUT NOT ON IT, AS FAINT RINGS">
          [ 2 HOLES NEAR IT: {says?.rings === false ? 'HIDDEN' : 'RINGS'} ]
        </button>
        <button type="button" className={KEY} onClick={onLeave} data-block-key="leave" data-explain="PUTS THE UNIVERSE AND YOUR WINDOWS BACK AS THEY WERE. OPEN THE ADDRESS AGAIN TO COME BACK">
          [ LEAVE ]
        </button>
      </div>
    </div>
  );
}

/** A key on this strip: the bracket key's look on black, at the strip's own large letters. */
const KEY = 'key cursor-pointer px-1 [--key-ink:var(--color-sun)] [--key-hover-ink:var(--color-ink-plate)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus-ring';
