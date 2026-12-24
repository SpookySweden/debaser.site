'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { backToNow, sandboxNow, setSandbox, subscribeToSandbox, CALM } from '../../lib/backdrops/cyclical/sandbox';
import { backdropMeters, fireBackdropAction, onBareBackground, serverMeters, subscribeToMeters } from '../../lib/backdrops/runtime';
import { HAND_ACTION } from '../../lib/backdrops/starfieldplus/terrain/hand/door';
import { PLATE_ON_BLACK, PLATE_ON_BLACK_PRESSED } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';

/** What the hand gives: the sky's word for it, and the reader's. Keys 1 to 8. */
const GIVES = [
  ['rain', 'RAIN', 'WATER: IT RUNS DOWNHILL, GATHERS AND CUTS'], ['sand', 'SAND', 'SAND: IT HEAPS, AND SLIDES WHERE IT STANDS TOO STEEP'], ['raise', 'RAISE ROCK', 'ROCK FROM BELOW: A HILL, OR A DAM ACROSS A RIVER'],
  ['lower', 'LOWER', 'DIGS THE GROUND AWAY'], ['lava', 'LAVA', 'LAVA: IT RUNS SLOWLY, BURNS WHAT IS GREEN AND STIFFENS TO ROCK'], ['frost', 'FROST', 'COLD: WATER FREEZES, AND THAWS AGAIN LATER'],
  ['seeds', 'SEEDS', 'GREEN, WHERE THE GROUND ALLOWS IT'], ['fire', 'FIRE', 'SETS THE GREEN ON FIRE AND MELTS ICE'],
] as const;
type Gives = (typeof GIVES)[number][0];
/** How wide the hand is, in places of the ground: the least, the most, as it is first, and one roll of the wheel. */
const [NARROW, WIDE, FIRST, ROLL] = [3, 40, 12, 2];

const say = (word: string) => fireBackdropAction('cyclical', HAND_ACTION + word);
/** Large words: he judges by looking, and his eyes are poor. */
const KEY = `${PLATE_ON_BLACK} text-title!`;
const KEY_ON = `${PLATE_ON_BLACK_PRESSED} text-title!`;

/**
 * A HAND ON A WORLD (docs/lanes/hand-on-a-world/BRIEF.md): `[ HAND ]` near the ground of one of OMEGA's worlds. With it on, the left button pours what is chosen
 * on the land, the right one takes it back, the wheel makes the hand wider or narrower, the middle button and the arrows move the view, ESC ends it. It hears
 * the pointer before the sky does (`CanvasBackdrop.tsx`), only on the bare background, and tells the sky in words (`hand/door.ts`). Only at the live moment.
 * Words on keys: nothing drawn.
 */
export default function HandStrip({ minutes }: { minutes: number }) {
  const meters = useSyncExternalStore(subscribeToMeters, backdropMeters, serverMeters);
  const sandbox = useSyncExternalStore(subscribeToSandbox, sandboxNow, () => CALM);
  const near = meters.some((meter) => meter.id === 'hand' && meter.value === 1);
  const reading = (id: string) => meters.find((meter) => meter.id === id)?.value ?? 0;
  const well = reading('hand-well');
  const mine = reading('hand-mine');
  const works = reading('hand-works') === 1;
  const live = !sandbox.clock.own && sandbox.clock.glide === null;
  const [asked, setAsked] = useState(false);
  const [gives, setGives] = useState<Gives>('rain');
  const [width, setWidth] = useState(FIRST);
  const wide = useRef(FIRST);
  const on = asked && near && live;
  const wider = (by: number) => {
    const next = Math.max(NARROW, Math.min(WIDE, wide.current + by));
    wide.current = next;
    setWidth(next);
    say(`width ${next}`);
  };
  const choose = (what: Gives) => {
    setGives(what);
    say(what);
  };

  // (Flown up, or another time watched: the hand is put away, and stays away till it is asked for again.)
  if (asked && !on) setAsked(false);

  useEffect(() => {
    if (!on) return;
    say('on');
    /** Which button is down here (0 pours, 1 moves the view, 2 takes back). */
    let down = -1;
    const press = (event: PointerEvent) => {
      if (!onBareBackground(event.target) || event.button > 2) return;
      event.stopImmediatePropagation();
      event.preventDefault();
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      if (down >= 0) say(down === 1 ? 'drop' : 'lift');
      down = event.button;
      say(down === 0 ? 'give' : down === 2 ? 'take' : 'view');
    };
    const lift = () => {
      if (down < 0) return;
      say(down === 1 ? 'drop' : 'lift');
      down = -1;
    };
    const still = (event: MouseEvent) => {
      // (No menu, no text marked, and no scrolling by the middle button.)
      if (onBareBackground(event.target)) event.preventDefault();
    };
    const roll = (event: WheelEvent) => {
      if (!onBareBackground(event.target) || event.deltaY === 0) return;
      event.stopImmediatePropagation();
      event.preventDefault();
      wider(event.deltaY < 0 ? ROLL : -ROLL);
    };
    const key = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
      const { target } = event;
      if (target !== document.body && !(target instanceof Element && target.closest('[data-hand-strip]') !== null)) return;
      const nth = '12345678'.indexOf(event.key);
      if (event.key !== 'Escape' && nth < 0) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.repeat) return;
      if (nth >= 0) choose(GIVES[nth][0]);
      else setAsked(false);
    };
    window.addEventListener('pointerdown', press, true);
    window.addEventListener('pointerup', lift, true);
    window.addEventListener('pointercancel', lift, true);
    window.addEventListener('blur', lift);
    window.addEventListener('mousedown', still, true);
    window.addEventListener('contextmenu', still, true);
    window.addEventListener('wheel', roll, { capture: true, passive: false });
    window.addEventListener('keydown', key, true);
    return () => {
      lift();
      say('off');
      window.removeEventListener('pointerdown', press, true);
      window.removeEventListener('pointerup', lift, true);
      window.removeEventListener('pointercancel', lift, true);
      window.removeEventListener('blur', lift);
      window.removeEventListener('mousedown', still, true);
      window.removeEventListener('contextmenu', still, true);
      window.removeEventListener('wheel', roll, true);
      window.removeEventListener('keydown', key, true);
    };
  }, [on]);

  if (!near) return null;
  return (
    <div className="frame fixed left-2 top-1/4 z-sky-label bg-hardware p-2 text-title text-ink-bar max-sm:hidden" data-hand-strip="" data-sandbox-keep="">
      {live ? (
        <button type="button" className={on ? KEY_ON : KEY} aria-pressed={on} onClick={() => setAsked(!on)} data-hand="" data-explain="POUR, DIG AND BURN ON THE GROUND UNDER YOU. ESC ENDS IT">
          [ HAND ]
        </button>
      ) : (
        <button type="button" className={KEY} onClick={() => { const now = sandboxNow(); setSandbox({ ...now, clock: backToNow(now.clock, Date.now(), minutes) }); }} data-hand-now="" data-explain="THE HAND WORKS AT THE LIVE MOMENT ONLY: GO THERE">
          [ NOW ]
        </button>
      )}
      {live ? null : <p>THE HAND WORKS NOW ONLY</p>}
      {on ? (
        <>
          <div className="mt-1 flex flex-col items-start" role="group" aria-label="What the hand gives">
            {GIVES.map(([id, word, tip], n) => (
              <button key={id} type="button" className={gives === id ? KEY_ON : KEY} aria-pressed={gives === id} onClick={() => choose(id)} data-hand-gives={id} {...explain(tip)}>
                {`[ ${n + 1} ${word} ]`}
              </button>
            ))}
          </div>
          <div className="mt-1 flex items-center gap-1" data-hand-width={width}>
            <button type="button" className={KEY} onClick={() => wider(-ROLL)} aria-label="Narrower hand" data-explain="A NARROWER HAND (OR ROLL THE WHEEL)">[ - ]</button>
            <span>{`WIDTH ${width}`}</span>
            <button type="button" className={KEY} onClick={() => wider(ROLL)} aria-label="Wider hand" data-explain="A WIDER HAND (OR ROLL THE WHEEL)">[ + ]</button>
          </div>
          <div className="mt-1 h-2 w-full border border-ink-bar" role="meter" aria-label="What is left to pour" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(well * 100)} data-hand-well={well} {...explain('WHAT IS LEFT TO POUR: IT FILLS AGAIN BY ITSELF IN FIFTEEN MINUTES', 'A HAND TWICE AS WIDE EMPTIES IT FOUR TIMES AS FAST')}>
            <div className="h-full bg-ink-bar" style={{ width: `${Math.round(well * 100)}%` }} />
          </div>
          {well < 0.02 ? <p>EMPTY: WAIT A LITTLE</p> : null}
          <div className="mt-1 flex flex-col items-start">
            <button type="button" className={KEY} disabled={mine === 0} onClick={() => say('back last')} data-hand-back="last" {...explain('THE LAND HEALS AS IF YOUR LAST STROKE HAD NEVER BEEN')}>[ TAKE BACK LAST ]</button>
            <button type="button" className={KEY} disabled={mine === 0} onClick={() => say('back all')} data-hand-back="all" {...explain('ALL YOU EVER DID ON THIS WORLD NEVER WAS: ITS LAND HEALS')}>[ TAKE BACK ALL MINE HERE ]</button>
          </div>
          <p aria-live="polite">{works ? 'WORKING OUT THE LAND' : '\u00a0'}</p>
          <p className="mt-1">LEFT POURS</p>
          <p>RIGHT TAKES BACK</p>
          <p>WHEEL: WIDTH</p>
          <p>MIDDLE, ARROWS: VIEW</p>
          <p>ESC ENDS IT</p>
        </>
      ) : null}
    </div>
  );
}
