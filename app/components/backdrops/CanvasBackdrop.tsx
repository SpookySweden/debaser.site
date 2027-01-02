'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { FromBackdropThread, ToBackdropThread } from '../../lib/backdrops/backdrop.worker';
import { BLOCK_FADES } from '../../lib/backdrops/cyclical/block-words';
import { DYES, pixelFromHex, type Box, type Engine, type EngineEnv, type Palette, type Reading } from '../../lib/backdrops/engine';
import { CYCLE_EPOCH, keepPin, PINNED } from '../../lib/backdrops/cyclical/cycle';
import { LAND_HOUR, landAsked } from '../../lib/backdrops/fly-the-land';
import { AUTO_DOTS, autoDots, MAP_DOTS } from '../../lib/backdrops/cyclical/auto-near';
import { dotsKept, dotsTold, keepDots, sameSize } from '../../lib/backdrops/cyclical/dots-kept';
import type { Values } from '../../lib/backdrops/knobs';
import { makeRest, setProbe } from '../../lib/backdrops/probe';
import { setBackdropCard } from '../../lib/backdrops/card';
import { setBackdropMarks } from '../../lib/backdrops/marks';
import { pickerWanted } from '../../lib/backdrops/system-away';
import { tellBackdropScene } from '../../lib/backdrops/scene-road';
import { loudness } from '../../lib/backdrops/starfieldplus/music';
import { savePicture, shotHere, shutter } from '../../lib/backdrops/starfieldplus/photo';
import { backdropThread } from '../../lib/backdrops/threads';
import { EVEN_WHEEL, rollMoment, wheelAsked, wheelTime } from '../../lib/backdrops/even-wheel';
import { LOOK_BACK, lookBackAsked } from '../../lib/backdrops/look-back-key';
import { PACE, paceAsked, TURNS } from '../../lib/backdrops/starfieldplus/shared-pace';
import { ONE_TIME, oneTimeAsked } from '../../lib/backdrops/starfieldplus/world-pace';
import { OLD_HOLES, OLD_WORDS, oldHolesAsked, ONE_HOLE } from '../../lib/backdrops/cyclical/one-hole-switch';
import { SUNS, sunsAsked } from '../../lib/backdrops/cyclical/suns-switch';
import { fetchTables, leaper, tablesAhead, tablesHere, tableGiver, tablesMade, trueMapHere, trueMapWords, trueMapRuns } from '../../lib/backdrops/true-map-files';
import { endingHere } from '../../lib/backdrops/ending-here';
import { ENDING_WORDS } from '../../lib/backdrops/cyclical/ending-switch';
import { throughAhead, throughBlack, throughHeard, throughHere } from '../../lib/backdrops/through-here';
import { movesThrough, THROUGH } from '../../lib/backdrops/cyclical/through-switch';
import { makeRoller } from '../../lib/backdrops/wheel';
import { backdropMeters, backgroundCovered, onBackdropAction, onBareBackground, pointerNow, setBackdropMeters, setPictureAt, takePointerTrail, watchLiveValues, watchPointer, type PointerNow } from '../../lib/backdrops/runtime';
import { notePageError } from '../../lib/ops/page-errors';
import { subscribeToSiteHidden } from '../../lib/ui/site-hidden';
import { backdropValues, subscribeToBackdropScenes } from '../../lib/backdrops/store';
import { THEME_KEY, currentThemeId, drawnValues, subscribeToTheme, themeGround, themePalette } from '../../lib/backdrops/theme';
import { backdropState, subscribeToBackdrop, type BackdropState } from '../../lib/ui/backdrop-slot';

/**
 * The one component that runs every simulated background (SPEC-backgrounds.md): SAND, FLUID, STARFIELD, MYSTIFY. Each of those
 * is an `Engine` - plain functions that make a small world, move it on a step and colour a grid from it
 * (`../../lib/backdrops/engine.ts`). This owns everything about being on a page: one canvas the size of the grid, shown at a
 * whole number of screen pixels a cell with `image-rendering: pixelated`; one `requestAnimationFrame` loop; the pointer, a press
 * on the bare background, and where the page is solid; and resting when there is nothing to see.
 *
 * Drawn in the browser only, fixed under everything like the aquarium (`.aquarium` in globals.css lays the black down before
 * the first paint), and only while its background is the chosen one. Under `prefers-reduced-motion` it shows one settled frame
 * and runs no loop (OMEGA can still be travelled: the wheel, a click and the keys each bring one settled frame of where they lead). In a hidden tab, and while the site window fills the screen, the loop rests.
 *
 * It draws from `drawnValues`: the reader's settings with the site theme laid over them while the background's `[ THEME ]` is on
 * (`../../lib/backdrops/theme.ts`), which also repaints the dyes in the theme's colours and tints the empty ground toward its desk.
 */

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
/** EVEN WHEEL as it is shipped, read before a page changes it. */
const WHEEL_SHIPPED = EVEN_WHEEL.on;

function subscribeToReducedMotion(listener: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
}

const reducedMotion = () => window.matchMedia(REDUCED_MOTION).matches;

/** How long after a press is let go, or a window last moved, where windows are is still read every step. */
const BUSY_AFTER_MS = 1000;

/** The site's dyes as the page has them, read from the token variables: no colour is written in a background. */
function readPalette(): Palette {
  const style = getComputedStyle(document.documentElement);
  const palette: Record<string, number> = {};
  for (const name of DYES) {
    const colour = pixelFromHex(style.getPropertyValue(`--dye-${name}`));
    if (colour !== null) palette[name] = colour;
  }
  return palette;
}

/**
 * What is solid just now, in cells. Behind the page: the site window, the docked windows, OMEGA's list of worlds, and the strips along the top and
 * bottom. On a stage (round a fullscreen video): whatever in the fullscreen box is marked `data-backdrop-solid`, the picture.
 */
function readSolids(cell: number, w: number, h: number, stage: boolean): Box[] {
  const boxes: Box[] = [];
  const add = (left: number, top: number, right: number, bottom: number) => {
    const box = { x0: Math.max(0, Math.floor(left / cell)), y0: Math.max(0, Math.floor(top / cell)), x1: Math.min(w, Math.ceil(right / cell)), y1: Math.min(h, Math.ceil(bottom / cell)) };
    if (box.x1 > box.x0 && box.y1 > box.y0) boxes.push(box);
  };
  for (const element of document.querySelectorAll(stage ? '[data-backdrop-solid]' : '[data-site-window="frame"], [data-dock-window], [data-system-list][data-room]')) {
    // A window folded away keeps its box, only unseen (your room's X folds it so its video plays on: `invisible` in
    // DockWindow.tsx): what can't be seen is not solid. The water used to keep going round a room that was closed until
    // the page was loaded again (list 4, Luke: "fluid seems to obey a closed room winodw sometimes").
    if (element.closest('[data-minimized="true"]') !== null || getComputedStyle(element).visibility === 'hidden') continue;
    const rect = element.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) continue;
    // A frame trimmed of its bars is bigger than what shows of it (`data-backdrop-inset`: the share cut from each side, then
    // from top and foot): only the part that shows is solid.
    const [insetX, insetY] = (element.getAttribute('data-backdrop-inset') ?? '').split(' ').map(Number);
    const dx = insetX > 0 && insetX < 0.5 ? rect.width * insetX : 0;
    const dy = insetY > 0 && insetY < 0.5 ? rect.height * insetY : 0;
    add(rect.left + dx, rect.top + dy, rect.right - dx, rect.bottom - dy);
  }
  if (stage) return boxes;
  const root = document.documentElement.style;
  const top = parseFloat(root.getPropertyValue('--top-bar')) || 0;
  // (`--block-bar`: the block's strip, while its switch is on: `OmegaBlock.tsx`.)
  const bottom = Math.max(parseFloat(root.getPropertyValue('--bottom-bar')) || 0, parseFloat(root.getPropertyValue('--block-bar')) || 0);
  if (top > 0) add(0, 0, window.innerWidth, top);
  if (bottom > 0) add(0, window.innerHeight - bottom, window.innerWidth, window.innerHeight);
  return boxes;
}

const sameBoxes = (a: readonly Box[], b: readonly Box[]) => a.length === b.length && a.every((box, n) => box.x0 === b[n].x0 && box.y0 === b[n].y0 && box.x1 === b[n].x1 && box.y1 === b[n].y1);

/** The picture on a canvas, on a canvas of its own laid over it. */
function pictureOf(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const copy = canvas.cloneNode() as HTMLCanvasElement;
  copy.getContext('2d')?.drawImage(canvas, 0, 0);
  return copy;
}
/** One still picture giving way to the next, with motion off: nothing moves, the old one fades. */
function fadeOut(copy: HTMLCanvasElement, canvas: HTMLCanvasElement): void {
  copy.dataset.fading = '';
  canvas.after(copy);
  const done = () => copy.remove();
  copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, easing: 'ease-in-out' }).finished.then(done, done);
}

/**
 * Canvases handed to a thread, with it. A canvas can be handed over once only, so the thread is kept with its canvas and
 * stopped a moment after the effect is cleaned up, unless the effect starts again on the same canvas first.
 */
const handedOver = new WeakMap<HTMLCanvasElement, { worker: Worker; offscreen: OffscreenCanvas; stop: ReturnType<typeof setTimeout> | null }>();
/** Canvases drawn on from the page (a canvas drawn on can't be handed to a thread afterwards). */
const drawnHere = new WeakSet<HTMLCanvasElement>();

/**
 * `restart`: draw a fresh canvas and start again - with `onPage` true, on the page from then on (the thread failed), else
 * because this canvas is held by a thread and is wanted on the page now (motion turned off).
 */
function Running<State>({ engine, still, stage, onPage, restart }: { engine: Engine<State>; still: boolean; stage: boolean; onPage: boolean; restart: (onPage: boolean) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  /** THE TRUE MAP: this universe's table has been asked for (the world is made after that; nobody else waits). */
  const [tabled, setTabled] = useState(false);

  useEffect(() => {
    const element = canvas.current;
    if (element === null) return;
    const byTable = engine.id === 'cyclical' && trueMapHere(window.location.search);
    if (byTable && !tabled) {
      let gone = false;
      void fetchTables().then(() => void (gone || setTabled(true)));
      return () => void (gone = true);
    }
    // THE ENDING, by `?ending=1` (the new black holes with it): the tab is pinned to a moment just before the turn.
    const byEnding = engine.id === 'cyclical' && endingHere(window.location.search);
    // ANOTHER LINE OF CAUSES, by `?through=1`: the tab is pinned to the start of the universe there is now.
    const byThrough = engine.id === 'cyclical' && throughHere(window.location.search);
    // (THE WHOLE's road, `?whole=1`, comes there too, past its last stop.)
    const toThrough = byThrough || (engine.id === 'cyclical' && throughAhead(window.location.search));
    // FLUID's world on a thread of its own where the browser can (PERF 1b: `../../lib/backdrops/backdrop.worker.ts`): this
    // keeps the clock, the pointer and the windows and sends them over; the thread steps, colours and draws. Not for a
    // settled still frame, and not once a thread has failed here: then the engine runs on the page, as it always did.
    const wantThread = !still && !onPage;
    const kept = handedOver.get(element);
    if (kept !== undefined) {
      if (!wantThread) {
        // A canvas handed to a thread can't be drawn on here again: a fresh one (the old thread stops as it goes).
        restart(false);
        return;
      }
      // Started again on the same canvas (React runs a new page's effects twice while developing): its thread carries on.
      if (kept.stop !== null) clearTimeout(kept.stop);
      kept.stop = null;
    } else if (wantThread) {
      const made = backdropThread(engine.id, element);
      if (made !== null) {
        try {
          handedOver.set(element, { worker: made, offscreen: element.transferControlToOffscreen(), stop: null });
        } catch {
          made.terminate();
          // Drawn on here before (motion was off): a fresh canvas can go to the thread.
          if (drawnHere.has(element)) {
            restart(false);
            return;
          }
        }
      }
    }
    const ownThread = handedOver.get(element) ?? null;
    const thread = ownThread?.worker ?? null;
    // Sent with the first `init` only; a thread started again on its canvas already has it.
    let offscreen = kept === undefined ? (ownThread?.offscreen ?? null) : null;
    const context = thread === null ? element.getContext('2d') : null;
    if (context !== null) drawnHere.add(element);
    if (thread === null && context === null) return;

    const dyes = readPalette();
    let values = drawnValues(engine.id);
    // The theme's colours and ground, worked out again only when the theme or the THEME switch changes, never a frame.
    let themed = '';
    let palette = dyes;
    let ground = 0;
    const retheme = () => {
      const on = values[THEME_KEY] === true;
      const theme = currentThemeId();
      if (themed === `${theme}:${on}`) return;
      themed = `${theme}:${on}`;
      palette = themePalette(theme, engine.id, dyes, on);
      ground = themeGround(theme, on);
      // What an empty cell is painted, for the drives that read the picture off the screen (`scripts/backdrop-pixels.cjs`).
      element.dataset.ground = String(ground);
    };
    retheme();
    // The cell's size is read from the stored settings, never the live ones: a GRID knob set to sway would otherwise start the
    // world again every time its value crossed a whole pixel.
    // OMEGA's AUTO, its last step near something (`../../lib/backdrops/cyclical/auto-near.ts`): dots one size bigger while its readings ask for
    // it. Nothing is written to the settings.
    let said: readonly Reading[] = [];
    // (On the whole map it is remembered in this browser for the window's size, and the next visit begins so: `dots-kept.ts`.)
    let size: readonly [number, number] = [window.innerWidth, window.innerHeight];
    let grown = engine.id === 'cyclical' && dotsKept(...size);
    /** When the sky was last told (ms): a reading still on its way from before it is not of this window. */
    let toldAt = 0;
    const readings = (list: readonly Reading[]) => {
      said = list;
      if (engine.id === 'cyclical' && !grown && performance.now() - toldAt > 1_500 && list.some((each) => each.id === AUTO_DOTS && each.value === MAP_DOTS)) {
        keepDots(...size);
        grown = true;
      }
      return list;
    };
    const cellNow = () => Math.max(1, Math.round(engine.cell(backdropValues(engine.id))) + autoDots(said, engine.id === 'cyclical' ? backdropValues(engine.id) : null, grown));
    let cell = cellNow();
    let env: EngineEnv = { w: 1, h: 1, pointer: null, solids: [], random: Math.random };
    let state: State | null = null;
    let image: ImageData | null = null;
    let pixels = new Uint32Array(0);
    /** Held down on the bare background: what pouring and stirring ask for. */
    let held = false;
    // OMEGA with motion off is travelled by still pictures, one after another, with no flight between (SMOOTH ROLLS, 2026-12-22).
    const stills = still && engine.id === 'cyclical';
    // STARFIELD's PRESS A STAR measures in screen pixels: it is given the grid as it is built, not a swaying GRID's value of
    // the moment. And told when it is on a stage, where two quick presses already mean "leave fullscreen".
    const sized = () => (engine.id === 'starfield' && (stage || values.cell !== cell) ? { ...values, cell, stage } : values);

    // With a thread: what it was last sent (the windows' boxes go only when they change, so the engine there still tells
    // "moved" by the array itself), and whether a step is still being worked on there. While one is, no other is sent: the
    // time owed keeps, as it does for a slow frame, and goes over with the next.
    let sent: { values: Values | null; palette: Palette | null; ground: number; solids: readonly Box[] | null } = { values: null, palette: null, ground: 0, solids: null };
    let working = false;
    let metersOwed: number | null = null;
    // The hover label (`Engine.probe`, CYCLICAL OMEGA): the hand's rest (`makeRest`: a late answer for a place left behind is
    // dropped), and the one question out at a time.
    const rest = makeRest();
    let probeOut = false;
    const answered = (id: number, text: string | null) => {
      probeOut = false;
      const at = rest.at;
      if (!rest.fresh(id)) return;
      setProbe(text === null || at === null ? null : { text, x: at.x, y: at.y });
    };
    // FLY THE LAND: `?land=1` in the address, for OMEGA behind the page.
    const land = engine.id === 'cyclical' && !stage ? landAsked(window.location.search) : null;
    // EVEN WHEEL, as it is shipped or by `?wheel=1` in the address; never for who asks for less motion. (Its thread is told with its first message.)
    const even = engine.id === 'cyclical' && !still && (WHEEL_SHIPPED || wheelAsked(window.location.search));
    if (engine.id === 'cyclical') EVEN_WHEEL.on = even;
    // LOOK BACK, by `?lookback=1` in the address (once asked for it stays, whatever a window does to the address).
    if (engine.id === 'cyclical' && lookBackAsked(window.location.search)) LOOK_BACK.on = true;
    // ONE TIME, by `?onetime=1`, the same way.
    if (engine.id === 'cyclical' && oneTimeAsked(window.location.search)) ONE_TIME.on = true;
    // THE SHARED PACE, by `?pace=1`: ONE TIME's one clock, quick until somebody is at work.
    if (engine.id === 'cyclical' && paceAsked(window.location.search)) PACE.on = ONE_TIME.on = true;
    // EVERY SPECK A SUN, by `?suns=1`, the same way.
    if (engine.id === 'cyclical' && sunsAsked(window.location.search)) SUNS.on = true;
    // ONE BLACK HOLE: on for everybody; for a week the old ones by `?holes=0`, for that tab.
    if (engine.id === 'cyclical' && oldHolesAsked(window.location.search)) OLD_HOLES.tab = true;
    const byHoles = engine.id === 'cyclical' && !OLD_HOLES.tab;
    ONE_HOLE.on = byHoles;
    const oldHoles = engine.id === 'cyclical' && OLD_HOLES.tab;
    let line: HTMLElement | null = null;
    // (Its picture is always of one hour of the universe: OMEGA's own words say that hour too, not the real clock's.)
    const opened = Date.now();
    const tellHour = () => setPictureAt(CYCLE_EPOCH + LAND_HOUR * 3_600_000 + Date.now() - opened);
    if (land !== null) tellHour();
    const hourly = land === null ? null : setInterval(tellHour, 1000);
    const landLine = (words: string) => {
      if (words === '') {
        line?.remove();
        line = null;
        return;
      }
      line ??= element.parentElement?.appendChild(Object.assign(document.createElement('p'), { className: 'fixed top-16 left-4 bg-paper px-2 text-label text-ink' })) ?? null;
      if (line !== null) line.textContent = words;
    };
    const tell = (message: ToBackdropThread, transfer: Transferable[] = []) => thread?.postMessage(message, transfer);
    if (thread !== null) {
      thread.onmessage = (event: MessageEvent<FromBackdropThread>) => {
        const reply = event.data;
        if (reply.type === 'failed') {
          notePageError("the sky's thread", reply.message);
          restart(true);
          return;
        }
        // PHOTO's picture, made on the thread: saved from here, where the app's own save is. Not a step's reply.
        if (reply.type === 'picture') {
          savePicture(reply.blob);
          return;
        }
        // FLY THE LAND: its line in the corner (made here, and only once it has something to say).
        if (reply.type === 'land') {
          landLine(reply.words);
          return;
        }
        // The hover label's answer (CYCLICAL OMEGA): kept only if the pointer has not moved since it was asked. Not a step's reply.
        if (reply.type === 'probed') {
          answered(reply.id, reply.text);
          return;
        }
        working = false;
        // CYCLICAL OMEGA's EDIT card, when the step had something new for it.
        if (reply.card !== undefined) setBackdropCard(reply.card);
        if (reply.scene !== undefined) tellBackdropScene(reply.scene);
        if (reply.marks !== undefined) setBackdropMarks(reply.marks, cell);
        // (THE SHARED PACE: its list, as the sky's thread has it, for the corner's hour.)
        if (reply.turns !== undefined) TURNS.list = reply.turns;
        if (reply.made !== undefined) tablesMade(reply.made);
        if (reply.meters !== null && metersOwed !== null) {
          setBackdropMeters([...readings(reply.meters), { id: 'steps', label: 'STEPS A SECOND', value: metersOwed, most: Math.max(1, engine.rate(values)) }]);
          metersOwed = null;
          if (toThrough) cornerLine();
        }
      };
      thread.onerror = (event) => {
        notePageError("the sky's thread", event.message || 'its file did not load');
        restart(true);
      };
    }

    const build = () => {
      const w = Math.max(1, Math.ceil(window.innerWidth / cell));
      const h = Math.max(1, Math.ceil(window.innerHeight / cell));
      // A whole number of screen pixels a cell: the grid may hang a little over the right and bottom edges, never squeezed to fit.
      element.style.width = `${w * cell}px`;
      element.style.height = `${h * cell}px`;
      // The cell's size on the canvas itself, for the drives that read the picture off the screen (a canvas handed to a
      // thread no longer says how big its grid is).
      element.dataset.cell = String(cell);
      env = { w, h, pointer: null, solids: readSolids(cell, w, h, stage), random: Math.random, still };
      if (thread !== null) {
        // The thread makes the world and sizes the canvas (a canvas handed over can't be sized from here).
        tell({ type: 'init', engine: engine.id, canvas: offscreen ?? undefined, w, h, values, solids: env.solids, palette, ground, ...(land === null ? {} : { land }), ...(even ? { wheel: true } : {}), ...(LOOK_BACK.on ? { lookback: true } : {}), ...(ONE_TIME.on && engine.id === 'cyclical' ? { onetime: true } : {}), ...(PACE.on && engine.id === 'cyclical' ? { pace: true } : {}), ...(SUNS.on && engine.id === 'cyclical' ? { suns: true } : {}), ...(byHoles ? { holes: true } : {}), ...(byEnding ? { ending: { pin: PINNED.by } } : {}), ...(byThrough || (toThrough && THROUGH.line !== 0) ? { through: { line: THROUGH.line, black: throughBlack(), pin: PINNED.by } } : {}), ...(byTable ? { truemap: { files: tablesHere(), pin: PINNED.by, running: trueMapRuns() } } : {}) }, offscreen === null ? [] : [offscreen]);
        offscreen = null;
        sent = { values, palette, ground, solids: env.solids };
        working = false;
        return;
      }
      element.width = w;
      element.height = h;
      if (state === null || (still && !stills) || engine.keeps !== true) state = engine.init(env, values);
      image = (context as CanvasRenderingContext2D).createImageData(w, h);
      pixels = new Uint32Array(image.data.buffer);
    };
    const paint = () => {
      if (state === null || image === null || context === null) return;
      // The ground the empty cells get, for a background whose faintest light must stand off it (STARFIELDPLUS's far stars).
      env.ground = ground;
      engine.render(state, values, pixels, palette, env);
      // The empty background in the theme's ground rather than the black behind.
      if (ground !== 0) for (let i = 0; i < pixels.length; i += 1) if (pixels[i] === 0) pixels[i] = ground;
      context.putImageData(image, 0, 0);
    };
    /** Told to the page after a picture drawn here: the EDIT card and the scene, when there is something new. */
    const report = () => {
      if (state === null) return;
      const card = engine.card?.(state, sized(), env);
      if (card !== undefined) setBackdropCard(card);
      const scene = engine.scene?.(state);
      if (scene !== undefined) tellBackdropScene(scene);
    };
    /** The world let settle out of sight, and one picture of it; OMEGA's own words are of that picture's moment. */
    let gone = false;
    const settle = () => {
      const files = engine.files?.() ?? null;
      if (files !== null) {
        void files.then(() => {
          if (!gone) settle();
        });
        return;
      }
      if (stills) env.solids = readSolids(cell, env.w, env.h, stage);
      for (let n = 0; n < engine.stillSteps && state !== null; n += 1) engine.step(state, values, env);
      paint();
      // The page is told its readings, and its moment for the words. (Not by a stage's copy: the page has its own.)
      if (!stills || state === null || stage) return;
      report();
      // (OMEGA's list of worlds goes with the marks; of those, with motion off, it alone.)
      if (engine.id === 'cyclical' && (values.worlds === 'on' || pickerWanted())) {
        const marks = engine.marks?.(state, values, env) as { system?: unknown } | undefined;
        if (marks?.system !== undefined) setBackdropMarks({ mode: 'smart', rate: 1, marks: [], system: marks.system }, cell);
      }
      setBackdropMeters(engine.meters?.(state, values, env) ?? []);
      setPictureAt(Date.now());
    };
    /** One still picture for all that is asked before the next one is drawn (a flick of the wheel is many rolls). */
    let asked = 0;
    const repeats = new Map<string, string>();
    const settleSoon = () => {
      if (asked === 0) asked = requestAnimationFrame(() => {
        asked = 0;
        settle();
      });
    };
    const sayDots = () => {
      if (engine.id !== 'cyclical') return;
      toldAt = performance.now();
      if (thread !== null) tell({ type: 'action', name: dotsTold(grown) });
      else if (state !== null) engine.action?.(state, dotsTold(grown), values, env);
    };
    build();
    sayDots();
    // THE TRUE MAP: its line, looked at again as one universe follows another.
    // (All that are asked for, each on a line of its own here, so that two who add one don't meet.)
    const cornerLine = () => {
      // (THE CROSSING's line stands by itself: one thing at a time.)
      const its = toThrough ? throughHeard(backdropMeters(), thread !== null) : '';
      const words = its !== '' ? [its] : [
        byTable ? trueMapWords() : '',
        oldHoles ? OLD_WORDS : '',
        byEnding ? ENDING_WORDS : '',
      ].filter((line) => line !== '');
      // (THE CROSSING's goes once one is home.)
      if (words.length > 0 || toThrough) landLine(words.join(' · · · '));
    };
    cornerLine();
    // (And the next universe's table, asked for while this one runs, goes to the thread as it comes. The page's own engine has it from the same hand that took it.)
    const tables = tableGiver(thread === null ? null : (file, again) => tell({ type: 'table', file, again, running: trueMapRuns() }));
    const trueTimer = byTable ? setInterval(() => {
      tablesAhead();
      tables.give();
      cornerLine();
    }, 2000) : null;
    // (THE CROSSING: the page's clock goes by what the sky says of it.)
    const throughTimer = toThrough ? setInterval(cornerLine, 200) : null;
    /** SANDBOX gone to another universe: its table first, if it can be here within a second. */
    const leaps = byTable ? leaper(tables, (action) => act(action, undefined, true)) : null;

    // A press counts on the bare background: the desk round the site window, or (on a stage) the surround of a fullscreen picture.
    const onBare = (target: EventTarget | null) =>
      stage ? target instanceof Element && target.closest('[data-backdrop-press]') !== null && target.closest('[data-backdrop-solid]') === null : onBareBackground(target);
    const noSelect = (event: Event) => event.preventDefault();
    // A crash mark (CyclicalMarks) takes hover and a plain click only: a press on it, and the wheel over it, go on to the sky (a drag holds the body under the mark).
    const onMark = (target: EventTarget | null) => target instanceof Element && target.closest('[data-crash-marks]') !== null;
    const press = (event: PointerEvent) => {
      if (event.button !== 0 || (!onBare(event.target) && !onMark(event.target))) return;
      held = true;
      // A star held and dragged must not paint a text selection across whatever it passes (STARFIELD's PRESS A STAR).
      // Nor may CYCLICAL OMEGA's web, dragged.
      if ((engine.id === 'starfield' && values.touch !== 'off') || engine.id === 'cyclical') document.addEventListener('selectstart', noSelect);
      if (thread !== null) tell({ type: 'press', x: event.clientX / cell, y: event.clientY / cell, move: event.shiftKey });
      else if (state !== null) engine.press?.(state, event.clientX / cell, event.clientY / cell, sized(), env, event.shiftKey);
    };
    const release = () => {
      held = false;
      document.removeEventListener('selectstart', noSelect);
    };
    /** A press anywhere (a window's title bar being dragged, its X): windows may move, so where they are is read each step. */
    let pressing = false;
    let busyUntil = 0;
    const pressAnywhere = () => {
      pressing = true;
    };
    const releaseAnywhere = () => {
      pressing = false;
      busyUntil = performance.now() + BUSY_AFTER_MS;
    };
    /** `at`: when the wheel was rolled (EVEN WHEEL). */
    const act = (action: string, at?: number, leapt = false) => {
      if (!leapt && leaps?.take(action) === true) return;
      if (thread !== null) {
        // PHOTO: the 800 ms guard is kept here, on the page, where every copy of the sky shares it (a fullscreen copy has a
        // thread of its own): one key, one file. A copy sent no shot makes no picture.
        tell({ type: 'action', name: action, shot: action === 'photo' && shutter() ? shotHere(cell, env.w, env.h) : undefined, at });
        return;
      }
      if (state === null) return;
      if (at !== undefined) rollMoment(at);
      const was = still && (action === 'survey' || BLOCK_FADES.has(action)) && context !== null ? pictureOf(element) : null;
      engine.action?.(state, action, values, env);
      // (The home and SANDBOX's clock are told again on a timer: a new picture only when they say something new.)
      const again = /^(home-pick|sandbox) /.test(action) && repeats.get(action.split(' ')[0]) === action;
      if (stills) repeats.set(action.split(' ')[0], action);
      if (still && !stills) paint();
      else if (stills && !again) settleSoon();
      if (was !== null) fadeOut(was, element);
    };
    const stopActions = onBackdropAction(engine.id, (action) => act(action));
    // STARFIELDPLUS's FIND: the wheel over the bare desk zooms onto what the pointer is over (R1130-41), and with nothing
    // focused the arrow keys turn the view, + and - zoom, ESC leaves (`../../lib/backdrops/starfieldplus/sim.ts`). CYCLICAL
    // OMEGA's camera on the cosmos takes the same (SPEC-starfield-3 push 1, `../../lib/backdrops/cyclical/sim.ts`).
    const universe = engine.id === 'starfieldplus' || engine.id === 'cyclical';
    // The camera moved under a resting pointer: the hover label named what was there, so it goes, and the rest starts again.
    const unlabel = () => {
      if (engine.probe === undefined) return;
      rest.see(null, 0);
      setProbe(null);
    };
    // OMEGA's web and galaxies are one roll after another, so a trackpad's many small pushes make notches of a wheel first.
    const roller = makeRoller();
    const wheelOver = (event: WheelEvent) => {
      // A crash mark under the pointer (CyclicalMarks) takes hover and click but never the wheel: the roll goes on to the sky.
      // (A storm's name, StormTags, the same: through the one roller, or a trackpad's every few pixels would be a notch.)
      const overMark = onMark(event.target) || (event.target instanceof Element && event.target.closest('[data-storm-tags], [data-post-names], [data-system-list]:not([data-scrolls])') !== null);
      if ((!overMark && !onBare(event.target)) || event.deltaY === 0) return;
      const notches = engine.id === 'cyclical' ? roller(event.deltaY, event.deltaMode, event.timeStamp) : Math.sign(event.deltaY);
      if (stills) env.pointer = { x: event.clientX / cell, y: event.clientY / cell, down: false };
      for (let n = Math.abs(notches); n > 0; n -= 1) act(notches < 0 ? 'wheel-in' : 'wheel-out', even ? event.timeStamp : undefined);
      unlabel();
    };
    const KEYS: Readonly<Record<string, string>> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', '+': 'zoom-in', '=': 'zoom-in', '-': 'zoom-out', Escape: 'wide', ...(engine.id === 'cyclical' ? { w: 'survey', W: 'survey' } : {}) };
    /**
     * WHOLE's key: a letter, so only with nothing focused or on one of OMEGA's own keys (its button keeps the focus once pressed), and
     * only if nobody else on the page wanted it (the beat box plays on W, ANIMATE picks a tool), asked once everybody has heard it.
     */
    const wholeKey = (event: KeyboardEvent) => {
      if (KEYS[event.key] !== 'survey') return false;
      const own = event.target === document.body || (event.target instanceof HTMLButtonElement && event.target.closest('[data-sandbox-strip], [data-omega-settings]') !== null);
      if (own && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) {
        setTimeout(() => {
          if (event.defaultPrevented) return;
          act('survey');
          unlabel();
        }, 0);
      }
      return true;
    };
    const keyDown = (event: KeyboardEvent) => {
      if (wholeKey(event)) return;
      // An ESC a window already took is not the sky's: since R1130-46 an ESC with a window in front shuts that window
      // (`../DockWindow.tsx` hears it first and marks it), and one ESC does one thing (coordinator's ruling, 2026-12-01).
      if (event.key === 'Escape' && event.defaultPrevented) return;
      if (event.target !== document.body || event.ctrlKey || event.metaKey || event.altKey) return;
      const action = KEYS[event.key];
      if (action === undefined) return;
      if (action !== 'wide') event.preventDefault();
      act(action);
      unlabel();
    };

    if (still) {
      // Motion off: one settled frame. In OMEGA the wheel, a click and the keys bring the next; elsewhere they would need motion.
      const pressStill = (event: PointerEvent) => {
        if (event.button !== 0 || !onBare(event.target) || state === null) return;
        env.pointer = { x: event.clientX / cell, y: event.clientY / cell, down: true };
        press(event);
        engine.step(state, values, env);
      };
      const releaseStill = (event: PointerEvent) => {
        if (!held || state === null) return;
        release();
        // Moved first, still held (a drag), then let go: at once, for how long a press lasted tells a click from a hold.
        const at = { x: event.clientX / cell, y: event.clientY / cell };
        env.pointer = { ...at, down: true };
        engine.step(state, values, env);
        env.pointer = { ...at, down: false };
        engine.step(state, values, env);
        settleSoon();
      };
      const cancelStill = () => {
        release();
        if (env.pointer !== null) env.pointer.down = false;
      };
      if (stills) {
        window.addEventListener('wheel', wheelOver, { passive: true });
        window.addEventListener('keydown', keyDown);
        document.addEventListener('pointerdown', pressStill);
        window.addEventListener('pointerup', releaseStill);
        window.addEventListener('pointercancel', cancelStill);
      }
      settle();
      // A changed knob, or a new window size, makes a new still frame - a moment after the last change, so a slider being dragged
      // or a window being resized is settled once, not at every pixel.
      let waiting: ReturnType<typeof setTimeout> | null = null;
      const again = () => {
        if (waiting !== null) clearTimeout(waiting);
        waiting = setTimeout(() => {
          waiting = null;
          const was = values;
          values = drawnValues(engine.id);
          if ((byTable || byEnding || byThrough) && typeof values.minutes === 'number') keepPin(values.minutes, Date.now());
          // (Only what it is seen through: the same world looked at another way, never made again.)
          const seenOnly = was.layer !== values.layer && Object.keys({ ...was, ...values }).every((key) => key === 'layer' || was[key] === values[key]);
          if (seenOnly && env.w === Math.max(1, Math.ceil(window.innerWidth / cell)) && env.h === Math.max(1, Math.ceil(window.innerHeight / cell))) {
            paint();
            return;
          }
          retheme();
          cell = cellNow();
          build();
          settle();
        }, 200);
      };
      const stopScenes = subscribeToBackdropScenes(again);
      // A new site theme is a new still frame too, while THEME is on.
      const stopTheme = subscribeToTheme(again);
      // The site window put away or brought back changes what is solid: the still frame is made again (it kept the
      // window's shape cut out of it, with sand heaped on a window that was no longer there).
      const stopHidden = stage ? () => undefined : subscribeToSiteHidden(again);
      window.addEventListener('resize', again);
      return () => {
        gone = true;
        if (waiting !== null) clearTimeout(waiting);
        stopScenes();
        stopTheme();
        stopHidden();
        window.removeEventListener('resize', again);
        window.removeEventListener('wheel', wheelOver);
        window.removeEventListener('keydown', keyDown);
        document.removeEventListener('pointerdown', pressStill);
        window.removeEventListener('pointerup', releaseStill);
        window.removeEventListener('pointercancel', cancelStill);
        document.removeEventListener('selectstart', noSelect);
        stopActions();
        if (!stills) return;
        cancelAnimationFrame(asked);
        if (stage) return;
        setPictureAt(null);
        setBackdropMeters([]);
        setBackdropCard(null);
        setBackdropMarks(null, cell);
      };
    }

    const stopPointer = watchPointer();
    if (universe) {
      window.addEventListener('wheel', wheelOver, { passive: true });
      window.addEventListener('keydown', keyDown);
    }
    document.addEventListener('pointerdown', press);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('pointerdown', pressAnywhere, { capture: true, passive: true });
    window.addEventListener('pointerup', releaseAnywhere, { capture: true, passive: true });
    window.addEventListener('pointercancel', releaseAnywhere, { capture: true, passive: true });
    window.addEventListener('keydown', releaseAnywhere, { capture: true, passive: true });
    // A window of another size is another picture to work out: what is known of that size, or judged anew.
    const resized = () => {
      const now = [window.innerWidth, window.innerHeight] as const;
      if (engine.id === 'cyclical' && !sameSize(size, now)) {
        size = now;
        grown = dotsKept(...now);
        said = [];
        sayDots();
        cell = cellNow();
      }
      build();
    };
    window.addEventListener('resize', resized);

    let frame = 0;
    let last = performance.now();
    let owed = 0;
    let ticks = 0;
    let covered = false;
    let stepped = 0;
    let reported = last;
    const readEvery = () => (toThrough && movesThrough(backdropMeters()) ? 120 : 500);
    let looked = 0;
    /** Where the real pointer was last, GHOST aside. */
    let hand: PointerNow | null = null;
    /**
     * The hover label: any move clears it and drops the question out; once the hand has rested half a second on the bare
     * background (not held), the background is asked what is under it, and again each second while it rests there.
     */
    const probeAt = (at: PointerNow | null, time: number) => {
      const now = rest.see(at === null || held ? null : at, time);
      if (now === 'clear') setProbe(null);
      if (now !== 'ask' || at === null) return;
      if (probeOut) {
        rest.later();
        return;
      }
      // (A window come over the pointer while it rested: the label goes.)
      if (!onBare(document.elementFromPoint(at.x, at.y))) return setProbe(null);
      if (thread !== null) {
        probeOut = true;
        tell({ type: 'probe', x: at.x / cell, y: at.y / cell, id: rest.asking });
      } else if (state !== null) answered(rest.asking, engine.probe?.(state, at.x / cell, at.y / cell, sized(), env) ?? null);
    };

    const tick = (time: number) => {
      frame = requestAnimationFrame(tick);
      if (document.hidden || (thread === null && state === null)) {
        last = time;
        takePointerTrail();
        return;
      }
      values = drawnValues(engine.id);
      if ((byTable || byEnding || byThrough) && typeof values.minutes === 'number') keepPin(values.minutes, Date.now());
      retheme();
      // A new grain size is a new grid: the world starts again at it.
      const wanted = cellNow();
      if (wanted !== cell) {
        cell = wanted;
        build();
      }
      const step = 1 / Math.max(1, engine.rate(values));
      // A stall (a busy page, a tab just back) is not caught up on: the world carries on from where it was.
      owed += Math.min(0.25, (time - last) / 1000);
      last = time;
      if (owed < step) return;
      if (working) {
        // The thread is still on the last step: what is owed waits for the next (never more than three steps' worth).
        owed = Math.min(owed, 3 * step);
        return;
      }
      const steps = Math.min(3, Math.floor(owed / step));
      owed = Math.min(step, owed - steps * step);
      ticks += 1;
      if (ticks % 20 === 1) covered = !stage && backgroundCovered();
      if (covered) {
        // Where the pointer went while nothing of the water showed is no stroke: it is let go, not drawn when it shows again.
        takePointerTrail();
        // Nor does the hover label stand over what covers it.
        if (engine.probe !== undefined) setProbe(null);
        return;
      }
      // Where the page is solid. It was looked up twice a second, always, and that was the whole of why a dragged window
      // reached the water in jumps (list 4, Luke: "the tick rate for those movements also need to be increased"): now it is
      // looked up every step while a window can be moving - a press is held (a title bar dragged), a key was pressed, or a
      // window moved a moment ago - and twice a second while the page sits still, since measuring every frame costs.
      const busy = pressing || time < busyUntil;
      if (busy || time - looked > 500) {
        looked = time;
        const solids = readSolids(cell, env.w, env.h, stage);
        if (!sameBoxes(solids, env.solids)) {
          env = { ...env, solids };
          busyUntil = time + BUSY_AFTER_MS;
        }
      }
      const now = pointerNow();
      if (now?.ghost === false) hand = now;
      // A star in the hand (STARFIELD's THROW) is held by the real hand only: the GHOST neither holds it nor takes it over when
      // the hand rests while still pressed.
      // STARFIELDPLUS's POWERS are the same: what the hand holds, only the hand holds.
      const stars = (engine.id === 'starfield' && values.touch !== 'off') || universe;
      const spot = stars && held && now?.ghost === true ? hand : now;
      env.pointer = spot === null ? null : { x: spot.x / cell, y: spot.y / cell, down: held || (spot.ghost && !stars) };
      const trail = takePointerTrail();
      env.trail = spot === null || spot.ghost ? undefined : trail.map((point) => ({ x: point.x / cell, y: point.y / cell }));
      if (engine.probe !== undefined) probeAt(now?.ghost === false ? now : null, time);
      if (thread !== null) {
        // The same step, worked out and drawn on the thread: only what changed goes over.
        stepped += steps;
        const meters = time - reported >= readEvery();
        if (meters) {
          metersOwed = (stepped * 1000) / (time - reported);
          stepped = 0;
          reported = time;
        }
        tell({
          type: 'step',
          steps,
          values: values === sent.values ? undefined : values,
          palette: palette === sent.palette ? undefined : palette,
          ground: ground === sent.ground ? undefined : ground,
          solids: env.solids === sent.solids ? undefined : env.solids,
          pointer: env.pointer,
          trail: env.trail,
          meters,
          // STARFIELDPLUS's MUSIC, read off the page's sound graph here (only while the knob is up, as the engine reads it).
          loud: universe && Number(values.music) > 0 ? loudness.current() : undefined,
          time: even ? time : undefined,
        });
        sent = { values, palette, ground, solids: env.solids };
        env.trail = undefined;
        working = true;
        return;
      }
      if (even) wheelTime(time);
      for (let n = 0; n < steps && state !== null; n += 1) {
        engine.step(state, sized(), env);
        // The way the pointer came is spent on the first step: the ones after it see it resting where it is.
        env.trail = undefined;
      }
      paint();
      report();
      if (state !== null && engine.marks !== undefined) {
        const marks = engine.marks(state, sized(), env);
        if (marks !== undefined) setBackdropMarks(marks, cell);
      }
      stepped += steps;
      if (time - reported >= readEvery() && state !== null) {
        setBackdropMeters([...readings(engine.meters?.(state, values, env) ?? []), { id: 'steps', label: 'STEPS A SECOND', value: (stepped * 1000) / (time - reported), most: Math.max(1, engine.rate(values)) }]);
        stepped = 0;
        reported = time;
      }
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      // The thread stops a moment later, unless the effect starts again on this canvas first (see `handedOver`).
      if (ownThread !== null) {
        ownThread.stop = setTimeout(() => {
          ownThread.worker.terminate();
          handedOver.delete(element);
        }, 0);
      }
      stopPointer();
      stopActions();
      window.removeEventListener('wheel', wheelOver);
      window.removeEventListener('keydown', keyDown);
      document.removeEventListener('pointerdown', press);
      document.removeEventListener('selectstart', noSelect);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      window.removeEventListener('pointerdown', pressAnywhere, { capture: true });
      window.removeEventListener('pointerup', releaseAnywhere, { capture: true });
      window.removeEventListener('pointercancel', releaseAnywhere, { capture: true });
      window.removeEventListener('keydown', releaseAnywhere, { capture: true });
      window.removeEventListener('resize', resized);
      setBackdropMeters([]);
      line?.remove();
      if (trueTimer !== null) clearInterval(trueTimer);
      if (throughTimer !== null) clearInterval(throughTimer);
      leaps?.stop();
      if (hourly !== null) {
        clearInterval(hourly);
        setPictureAt(null);
      }
      if (engine.probe !== undefined) setProbe(null);
      if (engine.card !== undefined) setBackdropCard(null);
      if (engine.marks !== undefined) setBackdropMarks(null, cell);
    };
  }, [engine, still, stage, onPage, restart, tabled]);

  return (
    <div aria-hidden="true" className={stage ? 'backdrop-stage' : 'aquarium z-backdrop'} data-backdrop-scene={engine.id} data-backdrop-running={still ? 'still' : 'on'}>
      <canvas ref={canvas} className="backdrop-canvas" />
    </div>
  );
}

/**
 * `stage`: drawn inside the box it is put in (the surround of a fullscreen picture), filling it, instead of fixed behind the
 * page. A stage copy runs while the page's own copy rests (nothing of the page shows in fullscreen).
 */
export default function CanvasBackdrop<State>({ engine, stage = false }: { engine: Engine<State>; stage?: boolean }) {
  // Nothing on the server or while hydrating: the server cannot know what this browser chose.
  const chosen = useSyncExternalStore<BackdropState | null>(subscribeToBackdrop, backdropState, () => null);
  const still = useSyncExternalStore(subscribeToReducedMotion, reducedMotion, () => false);
  const on = chosen?.id === engine.id;
  useEffect(() => (on ? watchLiveValues(engine.id) : undefined), [on, engine.id]);
  // A fresh canvas on each restart (a canvas handed to a thread can't be taken back); on the page for good once a thread failed.
  const [run, setRun] = useState({ n: 0, onPage: false });
  const restart = useCallback((onPage: boolean) => setRun((was) => ({ n: was.n + 1, onPage: was.onPage || onPage })), []);

  if (!on) return null;

  return <Running key={run.n} engine={engine} still={still} stage={stage} onPage={run.onPage} restart={restart} />;
}
