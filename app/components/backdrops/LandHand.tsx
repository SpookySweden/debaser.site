'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { askHand, handLine, noHandLine, subscribeToHandLine } from '../../lib/backdrops/land-hand';
import { onBareBackground } from '../../lib/backdrops/runtime';
import { makeRoller } from '../../lib/backdrops/wheel';

type Held = 'raise' | 'lower' | 'back' | 'hurry';
/** The hand's letters. The page's own are left alone: the arrows walk, + - and ESC fly, W S V I are OMEGA's, T M B 1 2 its block's. */
const LETTERS: Readonly<Record<string, Held>> = { r: 'raise', l: 'lower', u: 'back', f: 'hurry' };

/** A key on the player's black field, in this line's own letters (`text-xl`). */
const KEY = 'key cursor-pointer px-1 [--key-ink:var(--color-sun)] [--key-hover-ink:var(--color-ink-plate)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus-ring';
const KEY_ON = 'key key-fill key-on cursor-pointer px-1 text-ink-plate [--key-fill:var(--color-sun)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus-ring';

/**
 * THE HAND ON THE LAND, its one line of words (FLY THE LAND, `?land=1`; `../../lib/backdrops/fly-the-land-hand.ts` says when it stands there: one is at rest, low over the land; it is gone while one flies). Each of its keys is a letter of the
 * keyboard's and can be pressed with the mouse. RAISE A ROCK, pressed with the mouse, takes the hand out: then the mouse held on the land raises one there, and the wheel sets how wide. Type only.
 */
export default function LandHand() {
  const { shown, high, out, doing, busy, stands, note } = useSyncExternalStore(subscribeToHandLine, handLine, noHandLine);
  const strip = useRef<HTMLDivElement>(null);
  /** ALL OF IT is asked once more before it goes. (Whoever flies on, or takes a rock in hand meanwhile, has not said yes.) */
  const [asks, setAsks] = useState(false);
  const asking = asks && shown && !out && doing === null && stands > 1;
  if (asks && !asking) setAsks(false);
  /** What is held, and by which letter (none: by the mouse). */
  const held = useRef<{ what: Held; by: string } | null>(null);
  const stop = useCallback(() => {
    if (held.current !== null) askHand({ up: held.current.what });
    held.current = null;
  }, []);
  const hold = useCallback(
    (what: Held, by: string) => {
      stop();
      held.current = { what, by };
      askHand({ down: what });
    },
    [stop],
  );

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      const what = LETTERS[event.key.toLowerCase()];
      if (what === undefined || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      // (R pressed before the words are there isn't lost: the rock comes as soon as it can.)
      if (!handLine().shown && !(handLine().waits && what === 'raise')) return;
      if (event.target !== document.body && !(event.target instanceof Element && strip.current?.contains(event.target) === true)) return;
      // (Whoever else on the page wanted this letter has it: the beat box plays on some. Asked once everybody has heard it.)
      let up = false;
      const early = (e: KeyboardEvent) => {
        up ||= e.key === event.key;
      };
      window.addEventListener('keyup', early);
      window.setTimeout(() => {
        window.removeEventListener('keyup', early);
        if (event.defaultPrevented) return;
        hold(what, event.key.toLowerCase());
        if (up) stop();
      }, 0);
    };
    const up = (event: KeyboardEvent) => {
      if (held.current !== null && held.current.by === event.key.toLowerCase()) stop();
    };
    const lose = () => {
      held.current = null;
      askHand({ drop: true });
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', lose);
    return () => {
      stop();
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', lose);
    };
  }, [hold, stop]);

  // The hand is out: a press on the land raises a rock and slides nothing, the wheel sets the width and flies nowhere, ESC puts the hand away and does nothing else. (Heard before the sky hears them.)
  useEffect(() => {
    if (!out || !shown) return;
    const press = (event: PointerEvent) => {
      if (event.button !== 0 || !onBareBackground(event.target)) return;
      event.stopPropagation();
      event.preventDefault();
      hold('raise', '');
    };
    const roller = makeRoller();
    const roll = (event: WheelEvent) => {
      if (!onBareBackground(event.target) || event.deltaY === 0) return;
      event.stopPropagation();
      const notches = roller(event.deltaY, event.deltaMode, event.timeStamp);
      if (notches !== 0) askHand({ roll: -notches });
    };
    const away = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      // (In a field, or on a key of somebody else's, ESC is theirs.)
      if (event.target !== document.body && !(event.target instanceof Element && strip.current?.contains(event.target) === true)) return;
      event.preventDefault();
      event.stopPropagation();
      stop();
      askHand({ out: false });
    };
    window.addEventListener('pointerdown', press, { capture: true });
    window.addEventListener('wheel', roll, { capture: true, passive: true });
    window.addEventListener('keydown', away, { capture: true });
    return () => {
      window.removeEventListener('pointerdown', press, { capture: true });
      window.removeEventListener('wheel', roll, { capture: true });
      window.removeEventListener('keydown', away, { capture: true });
    };
  }, [out, shown, hold, stop]);
  // (Let go anywhere: over a window too.)
  useEffect(() => {
    const letGo = () => {
      if (held.current?.by === '') stop();
    };
    window.addEventListener('pointerup', letGo);
    window.addEventListener('pointercancel', letGo);
    return () => {
      window.removeEventListener('pointerup', letGo);
      window.removeEventListener('pointercancel', letGo);
    };
  }, [stop]);

  const press = (what: Held) => (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button === 0) hold(what, '');
  };
  /** The same key from the keyboard, ENTER or the space bar on it. */
  const byKey = (what: Held) => (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if ((event.key !== 'Enter' && event.key !== ' ') || event.repeat) return;
    event.preventDefault();
    hold(what, event.key.toLowerCase());
  };
  useEffect(() => {
    if (!asking) return;
    const no = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (event.target !== document.body && !(event.target instanceof Element && strip.current?.contains(event.target) === true)) return;
      event.preventDefault();
      event.stopPropagation();
      setAsks(false);
    };
    window.addEventListener('keydown', no, { capture: true });
    return () => window.removeEventListener('keydown', no, { capture: true });
  }, [asking]);
  if (!shown) return null;
  return (
    <div className="land-hand z-sky-corner max-sm:hidden" data-land-hand="">
      {/* (A press here leaves the focus where it was, so the sky's own keys go on working.) */}
      <div ref={strip} className="land-hand-field frame bg-hardware text-xl" role="toolbar" aria-label="THE HAND ON THE LAND" onMouseDown={(event) => event.preventDefault()}>
        {doing !== null ? (
          <span data-land-busy="">{busy}</span>
        ) : asking ? (
          <>
            <span>TAKE BACK ALL {stands} THAT STAND HERE, FROM EARLIER DAYS TOO?</span>
            <button
              type="button"
              className={KEY}
              onClick={() => {
                setAsks(false);
                askHand({ all: true });
              }}
              data-land-key="all-yes"
              data-explain="EVERY ROCK AND EVERY PIT YOU MADE ON THIS LAND GOES, AND THE LAKES WITH THEM. THEY CAN'T BE BROUGHT BACK"
            >
              [ YES, ALL OF IT ]
            </button>
            <button type="button" className={KEY} onClick={() => setAsks(false)} data-land-key="all-no" data-explain="NOTHING GOES. THE ESC KEY DOES IT TOO">
              [ NO, KEEP IT ]
            </button>
          </>
        ) : high ? null : out ? (
          <>
            <span>HOLD THE MOUSE ON THE LAND. WHEEL: HOW WIDE</span>
            <button type="button" className={KEY_ON} aria-pressed="true" onClick={() => askHand({ out: false })} data-land-key="away" data-explain="PUTS THE HAND AWAY: THE MOUSE SLIDES THE LAND AND THE WHEEL FLIES AGAIN. YOUR ROCKS STAY. THE ESC KEY DOES IT TOO">
              [ ESC PUT THE HAND AWAY ]
            </button>
          </>
        ) : (
          <button type="button" className={KEY} aria-pressed="false" onClick={() => askHand({ out: true })} data-land-key="raise" data-explain="HOLD THE R KEY AND A ROCK RISES WHERE THE MOUSE POINTS, UNTIL YOU LET GO. OR PRESS HERE, THEN HOLD THE MOUSE ON THE LAND. ACROSS A RIVER IT MAKES A LAKE">
            [ HOLD R: RAISE A ROCK ]
          </button>
        )}
        {doing !== null || asking ? null : (
          <>
            <button type="button" className={KEY} onPointerDown={press('back')} onKeyDown={byKey('back')} data-land-key="back" data-explain="TAKES THE LAST ROCK BACK, AS IF IT HAD NEVER BEEN. HOLD IT AND THE ONES BEFORE GO TOO, FASTER AND FASTER. THE U KEY DOES IT TOO">
              [ U: TAKE IT BACK ]
            </button>
            <button type="button" className={KEY} onPointerDown={press('hurry')} onKeyDown={byKey('hurry')} data-land-key="hurry" data-explain="TIME RUNS FASTER FOR THE WATER WHILE YOU HOLD IT: AN HOUR A SECOND, THEN MORE AND MORE. THE F KEY DOES IT TOO">
              [ HOLD F: FASTER TIME ]
            </button>
            {stands > 1 && !out ? (
              <button type="button" className={KEY} onClick={() => setAsks(true)} data-land-key="all" data-explain="TAKES BACK EVERYTHING YOU EVER RAISED OR DUG ON THIS LAND, FROM EARLIER DAYS TOO. IT ASKS ONCE MORE FIRST">
                [ TAKE EVERYTHING BACK ]
              </button>
            ) : null}
          </>
        )}
        {note !== '' && doing === null ? (
          <span className="basis-full text-center" data-land-note="">
            {note}
          </span>
        ) : null}
      </div>
    </div>
  );
}
