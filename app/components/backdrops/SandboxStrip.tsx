'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent } from 'react';
import { ACT_SPANS } from '../../lib/backdrops/cyclical/cosmology';
import { CYCLE_EPOCH } from '../../lib/backdrops/cyclical/cycle';
import {
  backToNow,
  CALM,
  cycleMs,
  gliding,
  momentAt,
  REWIND_ACTION,
  REWIND_S,
  sandboxAction,
  sandboxNow,
  scrubTo,
  setSandbox,
  setSpeed,
  simNow,
  speedNow,
  speedWord,
  SPEEDS,
  SPEED_WORDS,
  stopWatch,
  subscribeToSandbox,
  togglePause,
  TOOLS,
  watchCycle,
  watching,
  type Sandbox,
} from '../../lib/backdrops/cyclical/sandbox';
import { CRASHES_ACTION } from '../../lib/backdrops/cyclical/crash-log';
import { marksNow, subscribeToMarks } from '../../lib/backdrops/marks';
import { fireBackdropAction, onBackdropAction } from '../../lib/backdrops/runtime';
import { PLATE_ON_BLACK, PLATE_ON_BLACK_PRESSED } from '../../lib/ui/controls';
import { explainFrom } from '../../lib/ui/explain';
import { setSiteHidden, siteHidden, subscribeToSiteHidden } from '../../lib/ui/site-hidden';
import SceneShelf from './SceneShelf';
import MapKey from './MapKey';

/**
 * CYCLICAL OMEGA's SANDBOX (SPEC-starfield-3.md, push 1; Luke, 2026-12-06: "scale it up to be like universe sandbox 2"). The
 * settings window's [ SANDBOX ] key tucks every window away (HIDE WINDOW's mark, and `html[data-sandbox]` for the rest) and
 * puts this strip along the bottom, over the dock's row: the time is yours (`[ || ]`, the speed ladder, the ten acts to drag
 * along, `[ NOW ]`, WATCH THE CYCLE), so is what a press does (the tools), and `[ SCENES ]` opens what you saved
 * (`SceneShelf.tsx`). ESC shuts the scenes, then puts the tool back to LOOK, then leaves; the
 * dock's OS button (which brings the windows back) leaves too. Leaving glides the universe back to the shared moment
 * (`backToNow`). Type and bracket keys only: nothing drawn.
 *
 * The page holds SANDBOX (`sandboxNow`); the sky's thread is sent it as an action whenever it changes, and again each second
 * while it matters (a sky started again, at a new size, starts calm).
 */
export default function SandboxStrip({ minutes }: { minutes: number }) {
  const sandbox = useSyncExternalStore(subscribeToSandbox, sandboxNow, () => CALM);
  const [real, setReal] = useState(0);
  /** Whether the saved scenes' row is open (kept in a ref too, for the ESC key's listener). */
  const [shelf, setShelf] = useState(false);
  const shelfRef = useRef(false);
  const showShelf = useCallback((open: boolean) => {
    shelfRef.current = open;
    setShelf(open);
  }, []);
  /** Whether the windows were already put away (HIDE WINDOW) when SANDBOX opened: leaving leaves them as they were. */
  const hiddenBefore = useRef(false);
  const minutesRef = useRef(minutes);
  useEffect(() => {
    minutesRef.current = minutes;
  }, [minutes]);

  const leave = useCallback((windowsBack: boolean) => {
    const now = sandboxNow();
    if (!now.on) return;
    showShelf(false);
    setSandbox({ on: false, clock: backToNow(now.clock, Date.now(), minutesRef.current), tool: 'look' });
    document.documentElement.removeAttribute('data-sandbox');
    if (windowsBack && !hiddenBefore.current) setSiteHidden(false);
  }, [showShelf]);

  const enter = useCallback(() => {
    const now = sandboxNow();
    if (now.on) {
      leave(true);
      return;
    }
    // Not under 640 wide (the strip is not shown there: the phone's layout comes in its own pass), nor with motion off (the sky
    // is one still frame, so the time would change nothing on the screen).
    if (window.matchMedia('(max-width: 639px), (prefers-reduced-motion: reduce)').matches) return;
    hiddenBefore.current = siteHidden();
    document.documentElement.setAttribute('data-sandbox', 'on');
    setSiteHidden(true);
    // From the moment shown now (the shared one, or partway through a glide back to it), on your own clock at x1.
    setSandbox({ on: true, clock: setSpeed(now.clock, Date.now(), 1), tool: 'look' });
  }, [leave]);

  // The settings window's key. The sky's own copies of SANDBOX (`sandbox {...}`) come by the same road and are not this.
  useEffect(
    () =>
      onBackdropAction('cyclical', (action) => {
        if (action === 'sandbox') enter();
      }),
    [enter],
  );

  // To the sky: at once on every change, and each second while it is on or gliding back.
  useEffect(() => {
    const send = () => fireBackdropAction('cyclical', sandboxAction(sandboxNow()));
    const stop = subscribeToSandbox(send);
    const again = window.setInterval(() => {
      const now = sandboxNow();
      if (now.on || gliding(now.clock, Date.now())) send();
      // The glide back is over: the clock is the calm one again (the readout goes back to its once-a-second clock).
      else if (now.clock.glide !== null) setSandbox(CALM);
    }, 1000);
    return () => {
      stop();
      window.clearInterval(again);
    };
  }, []);

  // Gone with the background (another chosen): SANDBOX closes and the windows come back.
  useEffect(
    () => () => {
      if (sandboxNow().on) leave(true);
      setSandbox(CALM);
    },
    [leave],
  );

  const on = sandbox.on;
  useEffect(() => {
    if (!on) return;
    const tick = () => setReal(Date.now());
    tick();
    const timer = window.setInterval(tick, 200);
    // ESC: the scenes shut, the tool back to LOOK, then leave (one ESC does one thing). Heard first, and kept from the sky's ESC and the
    // windows' (they are put away).
    const key = (event: KeyboardEvent) => {
      const now = sandboxNow();
      if (watching(now.clock, Date.now())) setSandbox({ ...now, clock: stopWatch(now.clock, Date.now()) });
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const after = sandboxNow();
      if (shelfRef.current) showShelf(false);
      else if (after.tool !== 'look') setSandbox({ ...after, tool: 'look' });
      else leave(true);
    };
    // Any touch stops WATCH THE CYCLE where it is.
    const touch = () => {
      const now = sandboxNow();
      if (watching(now.clock, Date.now())) setSandbox({ ...now, clock: stopWatch(now.clock, Date.now()) });
    };
    // The dock's OS button brings the windows back: that leaves SANDBOX.
    const stopHidden = subscribeToSiteHidden(() => {
      if (!siteHidden()) leave(false);
    });
    window.addEventListener('keydown', key, { capture: true });
    window.addEventListener('pointerdown', touch, { capture: true, passive: true });
    window.addEventListener('wheel', touch, { capture: true, passive: true });
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('keydown', key, { capture: true });
      window.removeEventListener('pointerdown', touch, { capture: true });
      window.removeEventListener('wheel', touch, { capture: true });
      stopHidden();
    };
  }, [on, leave, showShelf]);

  if (!on || real === 0) return null;
  return <Strip sandbox={sandbox} real={real} minutes={minutes} shelf={shelf} onShelf={showShelf} onLeave={() => leave(true)} />;
}

/** Changed: the store and nothing else (the sky hears it from the store). */
const change = (next: Partial<Sandbox>) => setSandbox({ ...sandboxNow(), ...next });

function Strip({ sandbox, real, minutes, shelf, onShelf, onLeave }: { sandbox: Sandbox; real: number; minutes: number; shelf: boolean; onShelf: (open: boolean) => void; onLeave: () => void }) {
  const [key, setKey] = useState(false);
  const clock = sandbox.clock;
  const sim = simNow(clock, real);
  const length = cycleMs(minutes);
  const f = (((sim - CYCLE_EPOCH) % length) + length) % length / length;
  const speed = speedNow(clock, real);
  const round = watching(clock, real);
  const paused = clock.own && clock.paused;
  const crashes = useSyncExternalStore(subscribeToMarks, marksNow, () => null)?.mode ?? 'smart';
  const cells = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  // How much of the window's foot the strip takes, for the EDIT card to stop above (`.omega-inspect`, globals.css): it grows
  // with the saved scenes.
  useEffect(() => {
    const el = strip.current;
    if (el === null) return;
    const root = document.documentElement.style;
    const watch = new ResizeObserver(() => root.setProperty('--sandbox-room', `${Math.ceil(window.innerHeight - el.getBoundingClientRect().top)}px`));
    watch.observe(el);
    return () => {
      watch.disconnect();
      root.removeProperty('--sandbox-room');
    };
  }, []);
  /** The cycle strip dragged: the moment under the pointer. */
  const scrub = (event: ReactPointerEvent<HTMLDivElement>) => {
    const box = cells.current?.getBoundingClientRect();
    if (box === undefined || box.width <= 0) return;
    const across = Math.max(0, Math.min(ACT_SPANS.length - 1e-6, ((event.clientX - box.left) / box.width) * ACT_SPANS.length));
    const act = ACT_SPANS[Math.floor(across)];
    const at = act.from + (act.to - act.from) * (across - Math.floor(across));
    const now = sandboxNow();
    change({ clock: scrubTo(now.clock, Date.now(), momentAt(now.clock, Date.now(), minutes, at)) });
  };
  return (
    <div ref={strip} className="sandbox-strip z-sky-label frame bg-hardware text-label max-sm:hidden" data-sandbox-keep="" data-sandbox-strip="" role="toolbar" aria-label="SANDBOX">
      <div className="sandbox-row">
        <span className="text-ink-bar">TIME</span>
        <button type="button" className={PLATE_ON_BLACK} onClick={() => change({ clock: togglePause(sandboxNow().clock, Date.now()) })} data-sandbox-key="pause" aria-pressed={paused} data-explain={paused ? 'RUNS THE UNIVERSE ON AGAIN ON YOUR OWN CLOCK, FROM THE MOMENT IT STOPPED AT' : 'STOPS THE UNIVERSE WHERE IT IS SO YOU CAN LOOK, ZOOM AND DROP THINGS INTO A STILL MOMENT'}>
          {paused ? '[ > ]' : '[ || ]'}
        </button>
        <button type="button" className={PLATE_ON_BLACK} onClick={() => fireBackdropAction('cyclical', REWIND_ACTION)} data-sandbox-key="rewind" data-explain={`INSIDE A GALAXY, TAKES WHAT YOU ADDED BACK ${REWIND_S} SECONDS, UP TO TWO MINUTES: CRASHES AND MERGES UNDONE`}>
          [ &lt; ]
        </button>
        <button type="button" className={crashes === 'off' ? PLATE_ON_BLACK : PLATE_ON_BLACK_PRESSED} onClick={() => fireBackdropAction('cyclical', CRASHES_ACTION)} data-sandbox-key="crashes" data-explain="INSIDE A GALAXY, MARKS WHERE BODIES WILL CRASH (RED) AND DID (PURPLE): SMART SHOWS MORE WHERE IT IS EMPTY AND LESS IN THE CROWDED CORE, ALL SHOWS EVERY ONE, OFF NONE">
          [ X ] {crashes.toUpperCase()}
        </button>
        {SPEEDS.map((each, i) => (
          <button
            key={each}
            type="button"
            className={!paused && !round && speed === each ? PLATE_ON_BLACK_PRESSED : PLATE_ON_BLACK}
            onClick={() => change({ clock: setSpeed(sandboxNow().clock, Date.now(), each) })}
            data-sandbox-key={SPEED_WORDS[i]}
            data-explain={`RUNS THE UNIVERSE ${SPEED_WORDS[i].slice(1)} TIMES FASTER THAN THE SHARED CLOCK, ON YOUR OWN COPY OF TIME ONLY`}
          >
            {SPEED_WORDS[i]}
          </button>
        ))}
        <button type="button" className={PLATE_ON_BLACK} onClick={() => change({ clock: backToNow(sandboxNow().clock, Date.now(), minutes) })} data-sandbox-key="now" data-explain="GLIDES BACK OVER TWO SECONDS TO THE MOMENT EVERYONE ELSE ON THE SITE IS SEEING, THEN FOLLOWS IT AGAIN">
          [ NOW ]
        </button>
        <button
          type="button"
          className={round ? PLATE_ON_BLACK_PRESSED : PLATE_ON_BLACK}
          onClick={() => change({ clock: watchCycle(sandboxNow().clock, Date.now(), minutes) })}
          data-sandbox-key="watch"
          data-explain="PLAYS THE WHOLE CYCLE IN ABOUT A MINUTE FROM THE OPEN MOMENT TO THE TURN; ANY PRESS, WHEEL OR KEY STOPS IT WHERE IT IS"
        >
          [ WATCH THE CYCLE ]
        </button>
        <span className="text-ink-bar" data-sandbox-speed="">
          {!clock.own ? 'THE SHARED MOMENT' : round ? `WATCHING ${speedWord(speed)}` : speedWord(speed)}
        </span>
        <span className="sandbox-gap" />
        <span className="text-ink-bar">TOOLS</span>
        {TOOLS.map((tool) => (
          <button
            key={tool.id}
            type="button"
            title={tool.tip}
            className={sandbox.tool === tool.id ? PLATE_ON_BLACK_PRESSED : PLATE_ON_BLACK}
            onClick={() => change({ tool: tool.id })}
            data-sandbox-tool={tool.id}
            aria-pressed={sandbox.tool === tool.id}
            {...explainFrom({ what: tool.tip })}
          >
            {tool.word}
          </button>
        ))}
        <button type="button" className={shelf ? PLATE_ON_BLACK_PRESSED : PLATE_ON_BLACK} onClick={() => onShelf(!shelf)} aria-expanded={shelf} data-sandbox-key="scenes" data-explain="SAVES THE UNIVERSE AS IT IS NOW UNDER A NAME, AND BRINGS BACK THE ONES YOU SAVED BEFORE">
          [ SCENES ]
        </button>
        <button type="button" className={key ? PLATE_ON_BLACK_PRESSED : PLATE_ON_BLACK} onClick={() => setKey(!key)} aria-expanded={key} data-sandbox-key="key" data-explain="A KEY TO THE MAP'S MARKS: THE THREE KINDS, THE COLOURS FROM FRESH TO SPENT, AND THE RINGS">
          [ KEY ]
        </button>
        <button type="button" className={PLATE_ON_BLACK} onClick={onLeave} data-sandbox-key="leave" data-explain="CLOSES SANDBOX: THE UNIVERSE GLIDES BACK TO THE SHARED MOMENT AND YOUR WINDOWS COME BACK">
          [ LEAVE ]
        </button>
      </div>
      {shelf && <SceneShelf />}
      {key && <MapKey />}
      <div
        ref={cells}
        className="sandbox-cycle"
        data-sandbox-cycle=""
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          scrub(event);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) scrub(event);
        }}
      >
        {/* COSMOLOGY.md C2: cut by his acts (ten), each the same width whatever its length, as the phases were. */}
        {ACT_SPANS.map((act) => {
          const here = f >= act.from && f < act.to;
          return (
            <span key={act.id} className={here ? 'sandbox-phase sandbox-phase-here' : 'sandbox-phase'} data-sandbox-phase={act.id}>
              {act.name}
              {here && <span className="sandbox-mark" style={{ width: `${((f - act.from) / (act.to - act.from)) * 100}%` }} />}
            </span>
          );
        })}
      </div>
    </div>
  );
}
