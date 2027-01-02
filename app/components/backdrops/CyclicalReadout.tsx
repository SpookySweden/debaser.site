'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent } from 'react';
import { NO_MEASURE, actOf, lineAt, lineStands, measuresAt, type Moment } from '../../lib/backdrops/cyclical/cosmology';
import { CYCLE_EPOCH, CYCLE_MINUTES, cycleAt, realNow, universeMs } from '../../lib/backdrops/cyclical/cycle';
import { PACE, paceWords, speedAt, yearsRate } from '../../lib/backdrops/starfieldplus/shared-pace';
import { HOME } from '../../lib/backdrops/cyclical/home-switch';
import { oldestLine } from '../../lib/backdrops/cyclical/light-words';
import { skyLine } from '../../lib/backdrops/cyclical/sky-temperature';
import { showCornerLines } from '../../lib/backdrops/cyclical/show-words';
import { galaxyLines, paceLine, readoutAt, RULER_NAMES, RULER_TICKS, rulerMark, webWords, widthReadout } from '../../lib/backdrops/cyclical/readout';
import { blackTitle, inBlack } from '../../lib/backdrops/cyclical/through-switch';
import { CALM, cosmosRate, sandboxNow, simNow, subscribeToSandbox } from '../../lib/backdrops/cyclical/sandbox';
import { easedRate, NO_EASE } from '../../lib/backdrops/shared/time-scale';
import { backdropMeters, fireBackdropAction, pictureAt, serverMeters, subscribeToMeters, subscribeToPictureAt } from '../../lib/backdrops/runtime';
import { lifeAsked, LIFE_SAYS, lifeWords } from '../../lib/backdrops/cyclical/life-switch';
import { passingAsked, PASSING_ON } from '../../lib/backdrops/cyclical/passing-key';
import { backdropValues, subscribeToBackdropScenes } from '../../lib/backdrops/store';
import { nextLens, nextWay, seenIn, wayOf, wayTip } from '../../lib/backdrops/seeing/switch';
import { seeIn, seenInNow } from '../../lib/backdrops/seeing/seen-in';
import { HEARTH } from '../../lib/backdrops/starfieldplus/hearth';
import { setShowing, showingNow } from '../../lib/backdrops/show-view';
import { pickerWanted, putWorldsAway, subscribeToWorldsAway, worldsAway } from '../../lib/backdrops/system-away';
import { ON_LINE, WHOLE_ACROSS, WHOLE_ON, WHOLE_STEP, WHOLE_WAITS, wholeLine } from '../../lib/backdrops/cyclical/whole-words';
import { explain } from '../../lib/ui/explain';
import { backdropState, subscribeToBackdrop } from '../../lib/ui/backdrop-slot';
import Contained from '../Contained';
import CyclicalLabel from './CyclicalLabel';
import CyclicalMarks from './CyclicalMarks';
import OmegaInspect from './OmegaInspect';
import SandboxStrip from './SandboxStrip';
import HomeArrival from './HomeArrival';
import ShowView, { useShowing } from './ShowView';
import SystemList from './SystemList';
import WayName from './WayName';
import WhatIsReal from './WhatIsReal';

/**
 * CYCLICAL OMEGA's corner readout (SPEC-starfield-2.md, "The phase readout"; Luke's "CYCLICAL OMEGA + phase readout"): the
 * cycle and its phase, the time into it, and ENTROPY, POTENTIAL and FRICTION as text-cell bars: a small box in the bottom-left
 * corner on the player's own black screen field. It lies behind every window, the page's own included (`z-sky-corner`; Luke,
 * 2026-12-24: "needs to sit behind the other windows"; push 4b had put it above them), over the sky and the empty desk alone. Its
 * words let every press through; its keys take theirs wherever no window covers them. Set out for a room (SHOW) it is over
 * everything (`z-sky-label`), as the rest of SHOW is. At POINT B
 * the clock reads `TIME —` and the strips hold still with the sky. Shown only while CYCLICAL OMEGA is the background and its
 * READOUT knob is on. Not under 640 wide (the phone's layout comes in its own pass). Type only: nothing drawn. With
 * PARALLEL on (push 4) the label names the main timeline (the first pane) and panes 2 to 4 each have a line at their own
 * corner, which stays in the sky behind the windows, beside the dividers (`--pane`: how far across the screen it starts).
 *
 * SPEC-starfield-3's push 1: it reads SANDBOX's moment (`simNow`: the shared one on the calm background), five times a second
 * while SANDBOX runs its own time; in SANDBOX the main timeline is alone on the screen. It also brings SANDBOX's strip and
 * the hover label, whatever READOUT says. Under the two lines, small and dim, the time scale (Luke: "make this clear in a
 * scale on the screen that is subtle still"): what one real second is worth now, on the slow clock, times SANDBOX's speed
 * (`TIME STOPPED` paused, and through POINT B).
 * The cosmos never eases (`NO_EASE`): easing near a surface comes with the dive.
 *
 * COSMOLOGY.md C2, the naming line: the title names the act (`cosmology.ts`'s `ACTS`), the clock line carries the universe's
 * age, and as an act begins while the page watches, its line shows under the title for 12 seconds (`LINES`), once; a page
 * opened part way through an act, a scrub along SANDBOX's strip or READOUT off says nothing (`lineAt`).
 */
/** On to the next way of seeing (`../../lib/backdrops/seeing/`): the corner's words and the V key. The reader's own, on anybody's page. */
const seeNext = (): void => seeIn(nextWay({ layer: seenInNow() }).id);
/** HEARTH's five, what a galaxy IS: the next of them (the I key). */
const seeLens = (): void => seeIn(nextLens({ layer: seenInNow() }).id);
/** A press on the corner's words. One made with the pointer gives the page its keys back (the arrows, + and -, ESC fly the sky from the bare page). */
const pressNext = (event: MouseEvent<HTMLButtonElement>): void => {
  seeNext();
  if (event.detail > 0) event.currentTarget.blur();
};

/** A press on [ SHOW ], up or down. One made with the pointer gives the page its keys back, as `pressNext` does. */
const pressShow = (event: MouseEvent<HTMLButtonElement>): void => {
  const key = event.currentTarget;
  const up = !showingNow();
  // (Held first, so the keyboard comes back to the key when SHOW goes.)
  if (up) key.focus({ preventScroll: true });
  setShowing(up);
  if (event.detail > 0) window.setTimeout(() => key.blur(), 0);
};

/** A press on [ WORLDS ], put away or back. */
const pressWorlds = (event: MouseEvent<HTMLButtonElement>): void => {
  putWorldsAway(!worldsAway());
  if (event.detail > 0) event.currentTarget.blur();
};

/** SHOW VIEW's way out, said for the first six seconds: up only as long as SHOW is, so each showing says it again. */
/** The chart's words for a galaxy (`?chart=1`) on a row of their own: put after the rest they ran the corner off a 1366 pixel page. With no chart the line is as it was. */
function whereRows(where: string) {
  const cut = where.search(/ · [\d,]+ CHARTED SUNS? /);
  return cut < 0 ? (
    where
  ) : (
    <>
      {where.slice(0, cut)}
      <br />
      {where.slice(cut + 3)}
    </>
  );
}

/** `?life=1` (`life-switch.ts`), once asked for in the address it stays for the tab: LIFE's key and its words, and the sky told every second what is up (a sky begun anew forgets). Null without it. */
let lifeOnce = false;
const lifeWanted = (): boolean => typeof window !== 'undefined' && (lifeOnce ||= lifeAsked(window.location.search));
function useLifeMarks(ours: boolean): readonly [marks: boolean, press: (event: MouseEvent<HTMLButtonElement>) => void] {
  const [marks, setMarks] = useState(true);
  useEffect(() => {
    if (!ours || !lifeWanted()) return;
    const say = () => fireBackdropAction('cyclical', marks ? LIFE_SAYS.marked : LIFE_SAYS.plain);
    say();
    const timer = window.setInterval(say, 1000);
    return () => window.clearInterval(timer);
  }, [ours, marks]);
  return [marks, (event) => {
    setMarks((was) => !was);
    if (event.detail > 0) event.currentTarget.blur();
  }];
}

const LEAVE_MS = 6_000;
function LeaveLine() {
  const [said, setSaid] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setSaid(false), LEAVE_MS);
    return () => window.clearTimeout(timer);
  }, []);
  return said ? <div data-show-leave="">S OR ESC TO LEAVE</div> : null;
}

export default function CyclicalReadout() {
  // Read as a plain name: this file is typechecked before 'cyclical' joins the list of backgrounds (the hookup is its own commit).
  const id: string = useSyncExternalStore(subscribeToBackdrop, backdropState, backdropState).id;
  const values = useSyncExternalStore(subscribeToBackdropScenes, () => (id === 'cyclical' ? backdropValues('cyclical') : null), () => null);
  const meters = useSyncExternalStore(subscribeToMeters, backdropMeters, serverMeters);
  const sandbox = useSyncExternalStore(subscribeToSandbox, sandboxNow, () => CALM);
  const ours = id === 'cyclical' && values !== null;
  const showing = useShowing();
  // THE PICKER: WORLDS on in the settings (or asked for in the address), and whether its own key has put it away.
  const worldsOut = useSyncExternalStore(subscribeToWorldsAway, worldsAway, () => false);
  const picking = ours && (values.worlds === 'on' || pickerWanted());
  // WHAT IS REAL's card, up or not, and the key it gives the keyboard back to.
  const [card, setCard] = useState(false);
  const cardKey = useRef<HTMLButtonElement>(null);
  const shutCard = useCallback(() => setCard(false), []);
  const [lifeMarks, pressLife] = useLifeMarks(ours);
  // (SHOW VIEW says the corner's words whatever READOUT says.)
  const shown = ours && (values.readout !== 'off' || showing);
  // Five times a second while SANDBOX runs its own time or glides back (the strip puts the clock back to CALM once the glide is
  // over); the calm background's minute clock once a second.
  const fast = sandbox.on || sandbox.clock.glide !== null;
  const [now, setNow] = useState<number | null>(null);
  // The real moment of the same tick, for the time scale (render reads no clock of its own).
  const [real, setReal] = useState(0);
  const [slowed, setSlowed] = useState<{ words: string | null; speed: number; years: number } | undefined>(undefined);
  const minutes = ours && typeof values.minutes === 'number' ? values.minutes : CYCLE_MINUTES.default;
  // The naming line: the act's line being said, and when it began (real time); the moment the last tick saw (null: none yet).
  // Undefined, not null, when nothing is said: the readout's check tells its first paint by the clock's null.
  const [said, setSaid] = useState<{ line: string; at: number } | undefined>(undefined);
  const seen = useRef<Moment | null>(null);
  useEffect(() => {
    if (!shown) {
      seen.current = null;
      return;
    }
    const tick = () => {
      // (Motion off: the moment of the still picture on the screen, and again as the next one is drawn.)
      const clock = pictureAt() ?? realNow();
      // (THE SHARED PACE: the universe's moment may run slower than the clock; why, and how fast it goes.)
      const at = universeMs(clock);
      const since = (clock - CYCLE_EPOCH) / 1000;
      if (PACE.on) setSlowed(sandboxNow().clock.own ? undefined : { words: paceWords(since), speed: speedAt(since), years: yearsRate(since) });
      const sim = simNow(sandboxNow().clock, at);
      setReal(at);
      setNow(sim);
      const moment = cycleAt(sim, minutes);
      const line = lineAt(seen.current, moment);
      seen.current = moment;
      if (line !== null) setSaid({ line, at });
      else setSaid((was) => (was !== undefined && !lineStands(was, at, moment) ? undefined : was));
    };
    tick();
    const timer = window.setInterval(tick, fast ? 200 : 1000);
    const stopPicture = subscribeToPictureAt(tick);
    return () => {
      stopPicture();
      window.clearInterval(timer);
      seen.current = null;
      setSaid(undefined);
    };
  }, [shown, fast, minutes]);
  // `?passing=1` (`passing-key.ts`): told to the sky a few times over, for its thread may still be starting. Nothing without the address.
  useEffect(() => {
    if (!ours || !passingAsked(window.location.search)) return;
    let left = 12;
    const say = () => {
      fireBackdropAction('cyclical', PASSING_ON);
      if ((left -= 1) <= 0) window.clearInterval(timer);
    };
    const timer = window.setInterval(say, 700);
    say();
    return () => window.clearInterval(timer);
  }, [ours]);
  // V (and I, for HEARTH's five), as the sky's other keys: on the bare page (or with the corner's own key, or the settings' SEEN IN, just pressed), with nothing held. Whoever else hears the key hears it
  // first (ANIMATE's V hides a drawing's layer), and one that took it keeps it.
  useEffect(() => {
    if (!ours) return;
    const key = (event: KeyboardEvent) => {
      const by = event.key.toLowerCase();
      if ((by !== 'v' && !(by === 'i' && HEARTH.on)) || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target !== document.body && !(event.target instanceof Element && event.target.matches('[data-seen-in], [data-omega-way]'))) return;
      window.setTimeout(() => {
        if (event.defaultPrevented) return;
        if (by === 'v') seeNext();
        else seeLens();
      }, 0);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [ours]);
  if (!ours) return null;
  const extras = (
    <>
      <Contained name="OMEGA's SANDBOX strip"><SandboxStrip minutes={minutes} /></Contained>
      {HOME.on && <Contained name="OMEGA's HOME panel"><HomeArrival minutes={minutes} /></Contained>}
      {HEARTH.on && <Contained name="OMEGA's way of seeing, by name"><WayName values={values} meters={meters} /></Contained>}
      <Contained name="OMEGA's hover label"><CyclicalLabel /></Contained>
      <Contained name="OMEGA's crash marks"><CyclicalMarks /></Contained>
      <Contained name="OMEGA's EDIT card"><OmegaInspect /></Contained>
      {picking && <Contained name="OMEGA's list of worlds"><SystemList words={shown} hidden={showing || meters.some((meter) => meter.id === 'survey' && meter.value === 1)} /></Contained>}
    </>
  );
  const show = <Contained name="OMEGA's SHOW view"><ShowView act={shown && now !== null ? actOf(cycleAt(now, minutes)) : null} /></Contained>;
  if (!shown || now === null)
    return (
      <>
        {extras}
        {show}
      </>
    );
  const asked = Number(values.parallel);
  const panes = sandbox.on ? 1 : asked === 2 || asked === 3 || asked === 4 ? asked : 1;
  const lines = readoutAt(now, minutes, meters.some((meter) => meter.id === 'entropy') ? meters : null, panes, values.spread === 'step', sandbox.clock.own && sandbox.clock.then === true);
  // Push 3: the scale in view after the phase; inside a galaxy its own stage, and its own time rate on the scale's line.
  const moment = cycleAt(now, minutes);
  const { f } = moment;
  const inside = galaxyLines(meters, moment);
  // NO SCALE: which measurements there are to give at this moment (the same rule as SANDBOX's strip and HOME's panel).
  const measured = measuresAt(f);
  // OMEGA-STRUCTURE part 5: one line saying where you are and how far (nothing until its readings come). And HOME switched off: how to go into a galaxy, while on the web.
  const { where, way } = webWords(meters, moment, sandbox.on || (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches));
  // LOOK BACK: at a star, how old the oldest light about it is (its reading comes only with that switched on).
  const oldest = oldestLine(meters);
  // LIFE SEEN FROM AFAR: the worlds of the galaxy one is in (its readings come only with the address).
  const living = lifeWords(meters);
  // GL6: at the cosmos scale, how much of the universe's true width is in view, and whether it is spreading out or drawing in.
  const width = widthReadout(now, minutes, meters);
  // SCALE-STRETCH M2: the ruler down the right edge, and where the view's width is on it.
  // THE CROSSING: in the black nothing has a size or an hour, so nothing is given.
  const black = inBlack(meters);
  const ruled = measured.size && !black ? rulerMark(meters) : null;
  // Inside a galaxy its worlds' pace and the universe's, each named.
  const pace = paceLine(f, inside.scale !== null && inside.scale !== 'COSMOS', inside.rate, easedRate(cosmosRate(sandbox.clock, real, minutes), slowed?.speed ?? NO_EASE(Infinity)), slowed?.years);
  // WHOLE (`survey.ts`): the words say so, and how to get back.
  const survey = meters.some((meter) => meter.id === 'survey' && meter.value === 1);
  // THE WHOLE (`whole-journey.ts`): past the map, how much of everything is in the window (its readings come only out there). What the map says of itself is not so there.
  const across = meters.find((meter) => meter.id === WHOLE_ACROSS);
  const waits = meters.some((meter) => meter.id === WHOLE_WAITS && meter.value === 1);
  const wayOn = meters.some((meter) => meter.id === WHOLE_ON);
  // (Its own step stands at the ruler's top, over the widest there was.)
  const mark = ruled !== null && across !== undefined ? { ...ruled, at: 0, band: WHOLE_STEP.name } : ruled;
  const steps = across !== undefined || wayOn ? [WHOLE_STEP, ...RULER_NAMES] : RULER_NAMES;
  return (
    <>
      {extras}
      {show}
      <div className={`cyclical-readout cyclical-readout-label ${showing ? 'z-sky-label' : 'z-sky-corner'} frame bg-hardware text-label max-sm:hidden`} data-cyclical-readout="" data-cyclical-moment={now} data-sandbox-keep="">
        <div aria-hidden="true">
        {showing ? (
          <>
            {showCornerLines(now, minutes, meters).map((line) => (
              <div key={line.kind + line.text} data-show-line={line.kind}>
                {line.text}
              </div>
            ))}
            <Contained name="OMEGA's SHOW way out"><LeaveLine /></Contained>
          </>
        ) : black ? (
          <>
            <div data-cyclical-title="">{blackTitle(moment.n)}</div>
            <div data-cyclical-clock="">{`TIME ${NO_MEASURE} · AGE ${NO_MEASURE}`}</div>
          </>
        ) : (
        <>
        <div data-cyclical-title="">{inside.scale === null ? lines.title : `${lines.title} · ${inside.scale}`}</div>
        {across !== undefined ? (
          <div className="font-strong" data-cyclical-whole="">{wholeLine(across.value / 100, waits)}</div>
        ) : survey ? (
          <div className="font-strong" data-cyclical-survey="">{wayOn ? ON_LINE : 'THE WHOLE UNIVERSE. W TAKES YOU BACK'}</div>
        ) : null}
        {said === undefined ? null : (
          <div key={said.at} className="cyclical-line" data-cyclical-line="">
            {said.line}
          </div>
        )}
        <div data-cyclical-clock="">
          {lines.then === null ? (
            lines.status
          ) : (
            <>
              {lines.status.slice(0, -lines.then.length)}
              <span className="time-scale" data-cyclical-then="">
                {lines.then}
              </span>
            </>
          )}
        </div>
        {inside.galaxy === null ? null : <div data-cyclical-galaxy="">{inside.galaxy}</div>}
        {where === null || across !== undefined ? null : <div data-cyclical-where="">{whereRows(where)}</div>}
        {width === null || across !== undefined ? null : <div data-cyclical-width="">{width}</div>}
        <div data-cyclical-sky="">{skyLine(f)}</div>
        {oldest === null ? null : <div data-cyclical-oldest="">{oldest}</div>}
        {living === null ? null : <div data-cyclical-life="">{living}</div>}
        {way === null || across !== undefined ? null : <div data-cyclical-way="">{way}</div>}
        {inside.live === null ? null : <div data-cyclical-live="">{inside.live}</div>}
        <div className="time-scale" data-time-scale="">
          {pace}
        </div>
        {slowed === undefined || slowed.words === null ? null : <div data-cyclical-pace="">{slowed.words}</div>}
        </>
        )}
        </div>
        {/* The corner's controls. The words say what you look through, a press looks through the next (Luke, 2026-12-22: "switchable layers"); SHOW sets it out for a room. */}
        <div className="corner-keys">
          <button type="button" className="seen-in" onClick={pressNext} data-seen-in={wayOf(values).id} {...explain(wayTip(values, meters), `PRESS, OR V, FOR THE NEXT WAY OF SEEING.${HEARTH.on ? ' I FOR WHAT A GALAXY IS.' : ''} IT CHANGES HOW YOU LOOK, NEVER WHAT IS THERE`)}>
            {seenIn(values, meters)}
          </button>
          <button type="button" className="seen-in" onClick={pressShow} aria-pressed={showing} data-omega-show-key="" {...explain('Sets the sky out for a room: the windows go out of sight and the words stand large. Press again to have everything back.', 'PRESS, OR S. ESC BRINGS IT ALL BACK AS IT WAS')}>
            [ SHOW ]
          </button>
          {living !== null && !showing ? (
            <button type="button" className="seen-in" onClick={pressLife} aria-pressed={lifeMarks} data-omega-life-key="" {...explain('Marks the suns whose worlds bear life, and at a sun those worlds, or takes the marks off. They are a map’s marks: nothing there shines so.', 'MANY DOTS: GREEN. FOUR: LIFE STIRS. TWO: IT IS OVER. HOLD THE POINTER ON A WORLD AND IT SAYS WHY')}>
              [ LIFE ]
            </button>
          ) : null}
          {picking && !showing ? (
            <button type="button" className="seen-in" onClick={pressWorlds} aria-pressed={!worldsOut} data-omega-worlds-key="" {...explain('Puts the list of a sun’s worlds and their names away, or has them back.', 'AT A SUN, L GOES INTO THE LIST')}>
              [ WORLDS ]
            </button>
          ) : null}
          <button type="button" className="seen-in" ref={cardKey} onClick={() => setCard((was) => !was)} aria-expanded={card} data-omega-real-key="" {...explain('Says what here is worked out, what was chosen and what is only drawn.', 'Press again, or ESC, to shut it')}>
            [ WHAT IS REAL ]
          </button>
        </div>
      </div>
      {card && !showing ? <Contained name="OMEGA's WHAT IS REAL card"><WhatIsReal minutes={minutes} close={shutCard} opener={cardKey} /></Contained> : null}
      {mark === null ? null : (
        <div className="cyclical-ruler z-backdrop max-sm:hidden" aria-hidden="true" data-cyclical-ruler="" data-ruler-band={mark.band}>
          {RULER_TICKS.map((at, k) => (
            <span key={k} className="cyclical-ruler-tick" style={{ '--at': at } as CSSProperties} />
          ))}
          {steps.map((name) => (
            <span key={name.name} className={`cyclical-ruler-name text-label ${name.name === mark.band ? 'cyclical-ruler-here' : ''}`} style={{ '--at': name.at } as CSSProperties}>
              {name.name}
            </span>
          ))}
          <span className="cyclical-ruler-mark" data-ruler-at={mark.at.toFixed(4)} style={{ '--at': mark.at } as CSSProperties} />
        </div>
      )}
      {lines.panes.slice(1).map((line, j) => (
        <div
          key={j}
          className="cyclical-readout cyclical-readout-pane z-backdrop text-label max-sm:hidden"
          aria-hidden="true"
          data-cyclical-pane={j + 1}
          style={{ '--pane': (j + 1) / panes } as CSSProperties}
        >
          {line}
        </div>
      ))}
    </>
  );
}
