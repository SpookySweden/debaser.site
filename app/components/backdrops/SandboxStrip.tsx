'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent } from 'react';
import { ACT_SPANS, measuresAt, NO_MEASURE } from '../../lib/backdrops/cyclical/cosmology';
import { CYCLE_EPOCH, cycleAt, universeMs } from '../../lib/backdrops/cyclical/cycle';
import {
  askedPace,
  backToNow,
  behindWords,
  CALM,
  cycleMs,
  gliding,
  livePace,
  momentAt,
  openSlow,
  ownPace,
  PACES,
  paceWords,
  REWIND_ACTION,
  REWIND_S,
  rungsAt,
  sandboxAction,
  sandboxNow,
  scrubTo,
  setPace,
  setSandbox,
  setSpeed,
  simNow,
  speedNow,
  speedWord,
  SPEEDS,
  stopWatch,
  subscribeToSandbox,
  togglePause,
  TOOLS,
  watchCycle,
  watching,
  type Sandbox,
} from '../../lib/backdrops/cyclical/sandbox';
import { CRASHES_ACTION } from '../../lib/backdrops/cyclical/crash-log';
import { DEVICE, deviceAsked } from '../../lib/backdrops/cyclical/device-switch';
import { marksNow, subscribeToMarks } from '../../lib/backdrops/marks';
import { YEARS_PER_CYCLE } from '../../lib/backdrops/cyclical/fate';
import { backdropMeters, fireBackdropAction, onBackdropAction, serverMeters, subscribeToMeters } from '../../lib/backdrops/runtime';
import { YEAR_S } from '../../lib/backdrops/shared/time-scale';
import { PLATE_ON_BLACK, PLATE_ON_BLACK_PRESSED } from '../../lib/ui/controls';
import { explainFrom } from '../../lib/ui/explain';
import { setSiteHidden, siteHidden, subscribeToSiteHidden } from '../../lib/ui/site-hidden';
import DeviceShelf from './DeviceShelf';
import SceneShelf from './SceneShelf';
import MapKey from './MapKey';

/**
 * CYCLICAL OMEGA's SANDBOX (SPEC-starfield-3.md, push 1; Luke, 2026-12-06: "scale it up to be like universe sandbox 2"). The
 * settings window's [ SANDBOX ] key tucks every window away (HIDE WINDOW's mark, and `html[data-sandbox]` for the rest) and
 * puts this strip along the bottom, over the dock's row: the time is yours (`[ || ]`, the speed ladder, the acts to drag
 * along, `[ NOW ]`, WATCH THE CYCLE), so is what a press does (the tools), and `[ SCENES ]` opens what you saved
 * (`SceneShelf.tsx`). ESC shuts the scenes, then puts the tool back to LOOK, then leaves; the
 * dock's OS button (which brings the windows back) leaves too. Leaving glides the universe back to the shared moment
 * (`backToNow`). Type and bracket keys only: nothing drawn.
 *
 * The page holds SANDBOX (`sandboxNow`); the sky's thread is sent it as an action whenever it changes, and again each second
 * while it matters (a sky started again, at a new size, starts calm).
 */
/** The action that opens SANDBOX and never closes it (`openSandbox`); the settings window's `sandbox` key opens and closes. */
const OPEN = 'sandbox-open';

/**
 * Card 1's one way in (the coordinator, 2026-12-12): opens SANDBOX on your own clock at 1 HOUR/S, anchored at the live moment
 * (`openSlow`), the windows put away. Already open, it leaves it open. Card 1b's HOME ARRIVAL `START` opens through this.
 */
export function openSandbox(): void {
  fireBackdropAction('cyclical', OPEN);
}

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
    setSandbox({ on: false, clock: backToNow(now.clock, universeMs(Date.now()), minutesRef.current), tool: 'look' });
    document.documentElement.removeAttribute('data-sandbox');
    if (windowsBack && !hiddenBefore.current) setSiteHidden(false);
  }, [showShelf]);

  const enter = useCallback((toggle: boolean) => {
    const now = sandboxNow();
    if (now.on) {
      if (toggle) leave(true);
      return;
    }
    // Not under 640 wide (the strip is not shown there: the phone's layout comes in its own pass), nor with motion off (the sky
    // is one still frame, so the time would change nothing on the screen).
    if (window.matchMedia('(max-width: 639px), (prefers-reduced-motion: reduce)').matches) return;
    // The block has the foot of the screen, and the windows put away (`OmegaBlock.tsx`): not both at once.
    if (document.documentElement.hasAttribute('data-block')) return;
    hiddenBefore.current = siteHidden();
    document.documentElement.setAttribute('data-sandbox', 'on');
    setSiteHidden(true);
    // Card 1: from the moment shown now (the shared one, or partway through a glide back to it), on your own clock at 1 HOUR/S.
    setSandbox({ on: true, clock: openSlow(now.clock, universeMs(Date.now()), minutesRef.current), tool: 'look' });
  }, [leave]);

  // THE DEVICE, by `?device=1`: SANDBOX opens by itself, with its row. (Once asked for it stays, whatever a window does to the address.)
  useEffect(() => {
    if (sandboxNow().on || !deviceAsked(window.location.search)) return;
    DEVICE.on = true;
    const soon = window.setTimeout(() => enter(false), 0);
    return () => window.clearTimeout(soon);
  }, [enter]);

  // The settings window's key. The sky's own copies of SANDBOX (`sandbox {...}`) come by the same road and are not this.
  useEffect(
    () =>
      onBackdropAction('cyclical', (action) => {
        if (action === 'sandbox' || action === OPEN) enter(action === 'sandbox');
      }),
    [enter],
  );

  // To the sky: at once on every change, and each second while it is on or gliding back.
  useEffect(() => {
    const send = () => fireBackdropAction('cyclical', sandboxAction(sandboxNow()));
    const stop = subscribeToSandbox(send);
    const again = window.setInterval(() => {
      const now = sandboxNow();
      if (now.on || gliding(now.clock, universeMs(Date.now()))) send();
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
    const tick = () => setReal(universeMs(Date.now()));
    tick();
    const timer = window.setInterval(tick, 200);
    // ESC: the scenes shut, the tool back to LOOK, then leave (one ESC does one thing). Heard first, and kept from the sky's ESC and the
    // windows' (they are put away).
    const key = (event: KeyboardEvent) => {
      const now = sandboxNow();
      if (watching(now.clock, universeMs(Date.now()))) setSandbox({ ...now, clock: stopWatch(now.clock, universeMs(Date.now())) });
      if (event.key !== 'Escape' || document.documentElement.hasAttribute('data-omega-show')) return; // (SHOW VIEW is up: all this is out of sight, and ESC is SHOW's.)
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
      if (watching(now.clock, universeMs(Date.now()))) setSandbox({ ...now, clock: stopWatch(now.clock, universeMs(Date.now())) });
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

/** The slider's `pace` taken, where LIVE goes at `live`: a pace of its own, or LIVE's nearest multiple. */
function take(pace: number, live: number, minutes: number): void {
  const now = sandboxNow();
  if (ownPace(pace, live)) change({ clock: setPace(now.clock, universeMs(Date.now()), pace, minutes) });
  else {
    const off = (times: number) => Math.abs(Math.log10(times) - Math.log10(pace / live));
    change({ clock: setSpeed(now.clock, universeMs(Date.now()), SPEEDS.reduce<number>((best, each) => (off(each) < off(best) ? each : best), SPEEDS[0])) });
  }
}

function Strip({ sandbox, real, minutes, shelf, onShelf, onLeave }: { sandbox: Sandbox; real: number; minutes: number; shelf: boolean; onShelf: (open: boolean) => void; onLeave: () => void }) {
  const [key, setKey] = useState(false);
  /** THE DEVICE's row: there by its address alone, and open from the first. */
  const [device, setDevice] = useState(DEVICE.on);
  const clock = sandbox.clock;
  const sim = simNow(clock, real);
  const length = cycleMs(minutes);
  const f = (((sim - CYCLE_EPOCH) % length) + length) % length / length;
  const shared = (((real - CYCLE_EPOCH) % length) + length) % length / length;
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
    change({ clock: scrubTo(now.clock, universeMs(Date.now()), momentAt(now.clock, universeMs(Date.now()), minutes, at)) });
  };
  return (
    <div ref={strip} className="sandbox-strip z-sky-label frame bg-hardware text-label max-sm:hidden" data-sandbox-keep="" data-sandbox-strip="" role="toolbar" aria-label="SANDBOX">
      <div className="sandbox-row">
        <span className="text-ink-bar">TIME</span>
        <button type="button" className={PLATE_ON_BLACK} onClick={() => change({ clock: togglePause(sandboxNow().clock, universeMs(Date.now())) })} data-sandbox-key="pause" aria-pressed={paused} data-explain={paused ? 'RUNS THE UNIVERSE ON AGAIN ON YOUR OWN CLOCK, FROM THE MOMENT IT STOPPED AT' : 'STOPS THE UNIVERSE WHERE IT IS SO YOU CAN LOOK, ZOOM AND DROP THINGS INTO A STILL MOMENT'}>
          {paused ? '[ > ]' : '[ || ]'}
        </button>
        <button type="button" className={PLATE_ON_BLACK} onClick={() => fireBackdropAction('cyclical', REWIND_ACTION)} data-sandbox-key="rewind" data-explain={`INSIDE A GALAXY, TAKES WHAT YOU ADDED BACK ${REWIND_S} SECONDS, UP TO TWO MINUTES: CRASHES AND MERGES UNDONE`}>
          [ &lt; ]
        </button>
        <button type="button" className={crashes === 'off' ? PLATE_ON_BLACK : PLATE_ON_BLACK_PRESSED} onClick={() => fireBackdropAction('cyclical', CRASHES_ACTION)} data-sandbox-key="crashes" data-explain="INSIDE A GALAXY, MARKS WHERE BODIES WILL CRASH (RED) AND DID (PURPLE): SMART SHOWS MORE WHERE IT IS EMPTY AND LESS IN THE CROWDED CORE, ALL SHOWS EVERY ONE, OFF NONE">
          [ X ] {crashes.toUpperCase()}
        </button>
        <SpeedBar sandbox={sandbox} real={real} minutes={minutes} round={round} />
        <button type="button" className={PLATE_ON_BLACK} onClick={() => change({ clock: backToNow(sandboxNow().clock, universeMs(Date.now()), minutes) })} data-sandbox-key="now" data-explain="GLIDES BACK OVER TWO SECONDS TO THE MOMENT EVERYONE ELSE ON THE SITE IS SEEING, THEN FOLLOWS IT AGAIN">
          [ NOW ]
        </button>
        <button
          type="button"
          className={round ? PLATE_ON_BLACK_PRESSED : PLATE_ON_BLACK}
          onClick={() => change({ clock: watchCycle(sandboxNow().clock, universeMs(Date.now()), minutes) })}
          data-sandbox-key="watch"
          data-explain="PLAYS THE WHOLE CYCLE IN ABOUT A MINUTE FROM THE VAULTS OPENING TO THE TURN; ANY PRESS, WHEEL OR KEY STOPS IT WHERE IT IS"
        >
          [ WATCH THE CYCLE ]
        </button>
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
        <button type="button" className={key ? PLATE_ON_BLACK_PRESSED : PLATE_ON_BLACK} onClick={() => setKey(!key)} aria-expanded={key} data-sandbox-key="key" data-explain="A KEY TO THE MAP'S MARKS: THE THREE KINDS, THE COLOURS FROM FRESH TO SPENT, AND THE MARKS ROUND A GALAXY">
          [ KEY ]
        </button>
        {DEVICE.on && (
          <button type="button" className={device ? PLATE_ON_BLACK_PRESSED : PLATE_ON_BLACK} onClick={() => setDevice(!device)} aria-expanded={device} data-sandbox-key="device" data-explain="PROTECTS ONE SUN AND ITS WORLDS FROM EVERYTHING OUTSIDE, THE END OF THE UNIVERSE TOO, AND GIVES IT A CLOCK OF ITS OWN">
            [ DEVICE ]
          </button>
        )}
        <button type="button" className={PLATE_ON_BLACK} onClick={() => fireBackdropAction('cyclical', 'survey')} data-sandbox-key="survey" data-explain="SHOWS THE WHOLE UNIVERSE AT ONCE; AGAIN, AND YOU ARE BACK EXACTLY WHERE YOU WERE. THE W KEY DOES IT TOO">
          [ WHOLE ]
        </button>
        <button type="button" className={PLATE_ON_BLACK} onClick={onLeave} data-sandbox-key="leave" data-explain="CLOSES SANDBOX: THE UNIVERSE GLIDES BACK TO THE SHARED MOMENT AND YOUR WINDOWS COME BACK">
          [ LEAVE ]
        </button>
      </div>
      {shelf && <SceneShelf />}
      {key && <MapKey />}
      {DEVICE.on && <DeviceShelf shown={device} clock={clock} real={real} minutes={minutes} />}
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
        {/* COSMOLOGY.md C2: cut by his acts, each the same width whatever its length, as the phases were. */}
        {ACT_SPANS.map((act) => {
          const here = f >= act.from && f < act.to;
          return (
            <span key={act.id} className={here ? 'sandbox-phase sandbox-phase-here' : 'sandbox-phase'} data-sandbox-phase={act.id}>
              {act.name}
              {/* THE DEVICE, looking about in another universe: where everybody's is now. */}
              {DEVICE.on && device && shared >= act.from && shared < act.to && <span className="sandbox-shared" style={{ left: `${((shared - act.from) / (act.to - act.from)) * 100}%` }} data-sandbox-shared="" title="WHERE THE SHARED UNIVERSE IS NOW" />}
              {here && <span className="sandbox-mark" style={{ width: `${((f - act.from) / (act.to - act.from)) * 100}%` }} />}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** Card 1: the slider runs in powers of ten of world time a real second; a drag this close to a rung lands on it. */
const SNAP = 0.15;
/** RUNNING short of ASKED by more than this share: amber. */
const SHORT = 0.95;
/** How long a picture may take and still be in time for its beat of the screen (sim.ts's `AUTO.beat`), in ms. */
const BUDGET_MS = 16;

/**
 * Card 1, THE SPEED SELECTOR (LIFE-LAYER.md §14.1, Luke's Q12: "the time you want to go at vs the simulation time the computer
 * is being able to do"), one slim run of the strip: ASKED, a slider in powers of ten of world time a real second from REAL TIME
 * through the rungs to LIVE (its tick, where the shared pace is now, moving as the acts change) and on to x1M of it; RUNNING,
 * the world time actually advanced a second (measured in the sky, amber when short of ASKED); FRAME, a frame's ms against the
 * budget; and how far from LIVE you are, before [ NOW ]. Words and plain lines only.
 */
function SpeedBar({ sandbox, real, minutes, round }: { sandbox: Sandbox; real: number; minutes: number; round: boolean }) {
  const meters = useSyncExternalStore(subscribeToMeters, backdropMeters, serverMeters);
  const clock = sandbox.clock;
  const sim = simNow(clock, real);
  // LIVE's pace here; where there are no years (POINT B's stillness), the long aeon's (so the multiples above it still mean something).
  const live = livePace(sim, minutes) || (YEARS_PER_CYCLE * YEAR_S) / (cycleMs(minutes) / 1000);
  const rungs = rungsAt(live);
  const lo = Math.log10(PACES[0].pace);
  const hi = Math.log10(live * SPEEDS[SPEEDS.length - 1]);
  const paused = clock.own && clock.paused;
  const set = clock.own ? (clock.pace > 0 ? clock.pace : live * clock.speed) : live;
  const at = Math.max(lo, Math.min(hi, Math.log10(set)));
  const share = (v: number) => `${(((v - lo) / (hi - lo)) * 100).toFixed(2)}%`;
  const asked = askedPace(clock, real, minutes);
  const speed = speedNow(clock, real);
  const word = !clock.own ? 'THE SHARED MOMENT' : round ? `WATCHING ${speedWord(speed)}` : clock.pace > 0 ? paceWords(clock.pace) : clock.speed === 1 ? 'LIVE' : speedWord(clock.speed);
  const of = (id: string) => meters.find((meter) => meter.id === id)?.value;
  const measured = of('pace-running');
  const running = paused ? 0 : clock.own && clock.pace > 0 && measured !== undefined ? measured : asked;
  const short = !paused && running < asked * SHORT;
  const frame = of('frame-ms');

  /** The slider moved to `v` (a power of ten): the nearest rung if close, then that pace, or above LIVE its nearest multiple. */
  const choose = (v: number) => {
    const near = rungs.reduce((best, each) => (Math.abs(Math.log10(each) - v) < Math.abs(Math.log10(best) - v) ? each : best), rungs[0]);
    take(Math.abs(Math.log10(near) - v) < SNAP ? near : 10 ** v, live, minutes);
  };
  /** The arrow keys go rung to rung. */
  const step = (by: number) => {
    const here = rungs.findIndex((each) => Math.log10(each) >= at - 1e-6);
    const next = rungs[Math.max(0, Math.min(rungs.length - 1, (here < 0 ? rungs.length - 1 : here) + by))];
    choose(Math.log10(next));
  };

  return (
    <>
      <span className="text-ink-bar">ASKED</span>
      <span className="sandbox-speed" data-sandbox-speedbar="">
        <input
          type="range"
          className="sandbox-pace"
          min={lo}
          max={hi}
          step="any"
          value={at}
          onChange={(event) => choose(Number(event.currentTarget.value))}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
            event.preventDefault();
            step(event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 1);
          }}
          aria-label="ASKED: WORLD TIME A SECOND"
          aria-valuetext={word}
          data-sandbox-pace=""
          data-live-at={Math.log10(live)}
          data-explain="HOW FAST YOUR OWN COPY OF TIME RUNS: FROM REAL TIME, THROUGH MINUTES, HOURS, DAYS AND YEARS, TO LIVE (THE TICK, WHERE EVERYONE ELSE IS) AND UP TO A MILLION TIMES LIVE. THE ARROW KEYS GO RUNG TO RUNG"
        />
        <span className="sandbox-live-tick" style={{ left: share(Math.max(lo, Math.log10(live))) }} data-sandbox-live-tick="" />
      </span>
      <span className="sandbox-word sandbox-asked text-ink-bar" data-sandbox-speed="">
        {word}
      </span>
      <span className={`sandbox-word sandbox-running ${short ? 'sandbox-short' : 'text-ink-bar'}`} data-sandbox-running="" data-short={short ? 'true' : 'false'} data-explain="THE WORLD TIME THE MACHINE ACTUALLY MANAGES EACH SECOND. AMBER WHEN IT FALLS SHORT OF WHAT YOU ASKED">
        RUNNING {paused ? 'PAUSED' : measuresAt(cycleAt(sim, minutes).f).rate ? paceWords(running) : NO_MEASURE}
      </span>
      <span className="text-ink-bar" data-sandbox-frame="" data-explain={`WHAT EACH PICTURE TAKES TO MAKE, AGAINST THE ${BUDGET_MS} MS THE SKY AIMS TO STAY UNDER`}>
        FRAME {frame === undefined ? '-' : frame.toFixed(1)} / {BUDGET_MS} MS
        <span className="sandbox-frame-bar" data-over={frame !== undefined && frame > BUDGET_MS ? 'true' : 'false'}>
          <span style={{ width: `${Math.min(100, ((frame ?? 0) / (2 * BUDGET_MS)) * 100).toFixed(0)}%` }} />
        </span>
      </span>
      <span className="sandbox-word sandbox-behind text-ink-bar" data-sandbox-behind="">
        {/* Says what it is behind: LIVE, the slider's tick. */}
        {behindWords(clock, real, minutes).replace(/ BEHIND$/, ' BEHIND LIVE').replace(/ AHEAD$/, ' AHEAD OF LIVE')}
      </span>
    </>
  );
}
