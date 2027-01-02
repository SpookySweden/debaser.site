import { GROWN_FIRE } from './starfieldplus/terrain/grown/fire';
import { wholeDoor } from './cyclical/whole-door';
import { CYCLE_EPOCH, keepPin, PINNED, type Pin } from './cyclical/cycle';
import { CYCLICAL_CLOCK } from './cyclical/sim';
import { fluidEngine } from './fluid/sim';
import { LAND, LAND_HOUR, type LandKey } from './fly-the-land';
import { EVEN_WHEEL, rollMoment, wheelTime } from './even-wheel';
import { LOOK_BACK } from './look-back-key';
import { sendForLand } from './fly-the-land-send';
import { LAND_FOR_ALL, LAND_WATCH } from './land-for-all';
import { watchForLand } from './land-for-all-send';
import { byCard } from './last-hand-switch';
import { loudness } from './starfieldplus/music';
import { photographer, pictureOf, shutter, type Shot } from './starfieldplus/photo';
import { starfieldplusEngine } from './starfieldplus/sim';
import { PACE, TURNS, type Turn } from './starfieldplus/shared-pace';
import { ONE_TIME } from './starfieldplus/world-pace';
import { SUNS } from './cyclical/suns-switch';
import { GAS_WAY } from './starfieldplus/gas/way';
import { ONE_CENTRE } from './cyclical/ending-switch';
import { THROUGH } from './cyclical/through-switch';
import { ONE_HOLE } from './cyclical/one-hole-switch';
import { giveTable, type Made, madeLately, TRUE_MAP } from './cyclical/true-map';
import { landFiles } from './starfieldplus/terrain/grown/switch';
import type { Box, Engine, EngineEnv, Palette, Reading } from './engine';
import type { Values } from './knobs';

/**
 * A background's world on a thread of its own (PERF 1b, 2026-11-17; Luke: "the most laggy thing i see so far is moving a
 * window inside the fluid sim", then "B: do it now"). The page keeps everything about being a page - the clock, the pointer,
 * where the windows are, the theme's colours - and sends them here with each step (`../../components/backdrops/CanvasBackdrop.tsx`);
 * this moves the world on, colours it and draws it straight onto the page's canvas (handed over as an OffscreenCanvas), so a
 * dragged window never waits for the water. The engine is the very same one the page runs where there are no workers.
 *
 * FLUID runs here: it is the one background heavy enough to need it (60% of the page's time on a 3440-wide screen).
 * STARFIELDPLUS can too (STARFIELD DESCENT push 2, SPEC-starfield-descent.md; Luke, 2026-12-04: "Move all to a worker first"):
 * the page sends what only a page can read (its sound graph's loudness for MUSIC, SHIFT with a press) and the engine is told
 * the theme's ground as the page tells it (`Temp/check-starfieldplus-worker.cjs` holds every picture the page's, dot for dot).
 */

/** The page's messages. Windows' boxes come only when they change, so the engine still tells "moved" by the array itself. */
export type ToBackdropThread =
  | { type: 'init'; engine: string; canvas?: OffscreenCanvas; w: number; h: number; values: Values; solids: readonly Box[]; palette: Palette; ground: number; /** FLY THE LAND's key, only when the address has it. */ land?: LandKey; /** EVEN WHEEL's, the same way. */ wheel?: true; /** LOOK BACK's, the same way. */ lookback?: true; /** ONE TIME's, the same way. */ onetime?: true; /** THE SHARED PACE's, the same way. */ pace?: true; /** EVERY SPECK A SUN's, the same way. */ suns?: true; /** ONE BLACK HOLE's, the same way. */ holes?: true; /** THE ONE CENTRE's, the same way, and the moment the tab is pinned to. */ ending?: { readonly pin: Pin | null }; /** ANOTHER LINE OF CAUSES, the same way, and the moment the tab is pinned to. */ through?: { readonly line: number; readonly pin: Pin | null }; /** THE TRUE MAP's tables, the same way. */ truemap?: { readonly files: readonly ArrayBuffer[]; readonly pin: Pin | null; readonly running: number } }
  | {
      type: 'step';
      steps: number;
      values?: Values;
      palette?: Palette;
      ground?: number;
      solids?: readonly Box[];
      pointer: EngineEnv['pointer'];
      trail?: readonly { x: number; y: number }[];
      meters: boolean;
      /** STARFIELDPLUS's MUSIC: the page's reading of the sound graph (a thread has no page to read it from); kept until the next. */
      loud?: number | null;
      /** EVEN WHEEL, only with its key: the picture's own time (`requestAnimationFrame`'s). */
      time?: number;
    }
  /** `shot`: with STARFIELDPLUS's PHOTO, what only the page knows for the picture (`./starfieldplus/photo.ts`). */
  | { type: 'action'; name: string; shot?: Shot; /** EVEN WHEEL, only with its key: when the wheel was rolled (the event's `timeStamp`). */ at?: number }
  /** INTO A GAS WORLD (`?gas=1`), said once after `init`. */
  | { type: 'gas' }
  | { type: 'press'; x: number; y: number; move?: boolean }
  /** THE TRUE MAP: the table of a universe still to come. `again`: the map has left that universe, so it may be made anew by this. `running`: the universe of everybody's clock. */
  | { type: 'table'; file: ArrayBuffer; again: boolean; running: number }
  /** The hover label's question (`Engine.probe`): what is under this cell. `id` comes back with the answer. */
  | { type: 'probe'; x: number; y: number; id: number };

/**
 * What comes back: a step drawn (with the meters when they were asked for), that the thread could not go on, or a PHOTO's
 * picture for the page to save (the app's own save lives on the page: `savePicture`).
 */
export type FromBackdropThread =
  /** `card`: the EDIT card (`Engine.card`), only when there is something new to show. */
  | { type: 'drawn'; meters: Reading[] | null; card?: unknown; scene?: unknown; marks?: unknown; /** THE SHARED PACE's list, when it has changed. */ turns?: readonly Turn[]; /** THE TRUE MAP: which universes it made by a table, when that has changed. */ made?: readonly Made[] }
  | { type: 'failed'; message: string }
  | { type: 'picture'; blob: Blob }
  | { type: 'probed'; id: number; text: string | null }
  /** FLY THE LAND's line for the corner. */
  | { type: 'land'; words: string };

// TERRAIN BAKE2: in a real worker, the terrain's bake helpers (two more threads) are registered; a Node check has no WorkerGlobalScope.
if (typeof (globalThis as { WorkerGlobalScope?: unknown }).WorkerGlobalScope !== 'undefined') void import('./starfieldplus/terrain/bake-boot').catch(() => {}); // (a chunk that fails to load: the terrain bakes alone, as it always did)

// The grown land's files, before the first world is looked at (nothing while its switch is off).
if (typeof (globalThis as { WorkerGlobalScope?: unknown }).WorkerGlobalScope !== 'undefined') void landFiles();
// FIRE AND TIME's helper, the same way, and only with its switch on.
if (GROWN_FIRE.on && typeof (globalThis as { WorkerGlobalScope?: unknown }).WorkerGlobalScope !== 'undefined') void import('./starfieldplus/terrain/grown/fire-boot').catch(() => {}); // (No scars then.)

const ENGINES: Readonly<Record<string, Engine<unknown>>> = {
  fluid: fluidEngine as Engine<unknown>,
  starfieldplus: starfieldplusEngine as Engine<unknown>,
  cyclical: wholeDoor as Engine<unknown>,
};

let engine: Engine<unknown> | null = null;
let context: OffscreenCanvasRenderingContext2D | null = null;
let canvas: OffscreenCanvas | null = null;
let state: unknown = null;
let image: ImageData | null = null;
let pixels = new Uint32Array(0);
let env: EngineEnv = { w: 1, h: 1, pointer: null, solids: [], random: Math.random };
let values: Values = {};
let palette: Palette = {};
let ground = 0;
let loud: number | null = null;
// MUSIC reads the song's loudness here from what the page last sent (`./starfieldplus/music.ts` reads the page's sound graph).
loudness.current = () => loud;
/** PHOTO's page half, while an action that brought one is being done. */
let shot: Shot | null = null;

const say = (message: FromBackdropThread) => self.postMessage(message);

// PHOTO makes the picture here, from the canvas as last drawn (what is on the screen), and posts the file to the page.
photographer.current = () => {
  if (shot === null || canvas === null || !shutter()) return;
  pictureOf(canvas, shot)?.then(
    (blob) => say({ type: 'picture', blob }),
    () => undefined,
  );
};

/** The same picture the page paints: the engine's colours, and the empty background in the theme's ground. */
function paint(): void {
  if (engine === null || state === null) return;
  // The ground the empty cells get, for a background whose faintest light must stand off it (STARFIELDPLUS's far stages), as
  // the page tells its engine.
  env.ground = ground;
  engine.render(state, values, pixels, palette, env);
  if (ground !== 0) for (let i = 0; i < pixels.length; i += 1) if (pixels[i] === 0) pixels[i] = ground;
}
function draw(): void {
  if (engine === null || context === null || image === null || state === null) return;
  paint();
  if (LAND.hand !== null) {
    const done = LAND.hand.show(context, image);
    if (done === 'shown') return;
    if (done === 'again') paint();
  }
  if (!byCard(context, image)) context.putImageData(image, 0, 0);
}

/** THE TRUE MAP's list as the page last heard it. */
let heard: readonly Made[] = madeLately();
/** THE SHARED PACE's list as the page last heard it. */
let told: readonly Turn[] = TURNS.list;

self.onmessage = (event: MessageEvent<ToBackdropThread>) => {
  const message = event.data;
  try {
    if (message.type === 'init') {
      if (message.engine === 'cyclical') EVEN_WHEEL.on = message.wheel === true;
      if (message.lookback === true) LOOK_BACK.on = true;
      ONE_TIME.on = message.engine === 'cyclical' && message.onetime === true;
      PACE.on = ONE_TIME.on && message.pace === true;
      SUNS.on = message.engine === 'cyclical' && message.suns === true;
      ONE_HOLE.on = message.engine === 'cyclical' && message.holes === true;
      TRUE_MAP.on = message.engine === 'cyclical' && message.truemap !== undefined;
      ONE_CENTRE.on = message.engine === 'cyclical' && message.ending !== undefined;
      PINNED.by = message.engine === 'cyclical' ? (message.truemap?.pin ?? message.ending?.pin ?? message.through?.pin ?? null) : null;
      THROUGH.line = message.engine === 'cyclical' ? (message.through?.line ?? 0) : 0;
      TRUE_MAP.running = message.truemap?.running ?? -1;
      for (const file of message.truemap?.files ?? []) giveTable(file);
      if (message.canvas !== undefined) {
        canvas = message.canvas;
        context = canvas.getContext('2d');
      }
      const was = engine;
      engine = ENGINES[message.engine] ?? null;
      if (engine === null || canvas === null || context === null) throw new Error(`no background "${message.engine}" here`);
      const kept = state !== null && engine === was && engine.keeps === true;
      // The same world on a new grid: sizing the canvas empties it, so the last picture is put back, stretched, until the next step's.
      const last = kept && typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(canvas.width, canvas.height) : null;
      last?.getContext('2d')?.drawImage(canvas, 0, 0);
      canvas.width = message.w;
      canvas.height = message.h;
      if (last !== null) {
        context.imageSmoothingEnabled = false;
        context.drawImage(last, 0, 0, message.w, message.h);
      }
      values = message.values;
      palette = message.palette;
      ground = message.ground;
      env = { w: message.w, h: message.h, pointer: null, solids: message.solids, random: Math.random };
      if (message.land !== undefined && LAND.hand === null) {
        // FLY THE LAND: over a prepared world, whose suns are alight in one hour of the clock.
        const from = Date.now();
        CYCLICAL_CLOCK.now = () => CYCLE_EPOCH + LAND_HOUR * 3_600_000 + Date.now() - from;
      }
      if (!kept) state = engine.init(env, values);
      image = context.createImageData(message.w, message.h);
      pixels = new Uint32Array(image.data.buffer);
      if (message.land !== undefined) sendForLand(message.land, (words) => say({ type: 'land', words }));
      // LAND FOR EVERYBODY (nothing while its switch is off; with the key the prepared world has the page).
      else if (LAND_FOR_ALL.on && message.engine === 'cyclical') watchForLand();
      else LAND_WATCH.now?.end();
      return;
    }
    if (message.type === 'gas') {
      GAS_WAY.on = true;
      return;
    }
    if (message.type === 'table') {
      // (THE TRUE MAP: a universe's table, sent ahead of it. Its cycle made already: then that one keeps today's places.)
      TRUE_MAP.running = message.running;
      giveTable(message.file, message.again);
      return;
    }
    if (engine === null || state === null) {
      // The hover label waits for its answer before it asks again: one asked before the thread has a picture is told "nothing".
      if (message.type === 'probe') say({ type: 'probed', id: message.id, text: null });
      return;
    }
    if (message.type === 'step') {
      if (message.values !== undefined) {
        values = message.values;
        if (typeof values.minutes === 'number') keepPin(values.minutes, Date.now());
      }
      if (message.palette !== undefined) palette = message.palette;
      if (message.ground !== undefined) ground = message.ground;
      if (message.loud !== undefined) loud = message.loud;
      if (message.solids !== undefined) env = { ...env, solids: message.solids };
      env.pointer = message.pointer;
      env.trail = message.trail;
      if (LAND_WATCH.now !== null && engine === ENGINES.cyclical) LAND_WATCH.now.step(state);
      if (message.time !== undefined) wheelTime(message.time);
      if (LAND.hand !== null) state = LAND.hand.step(state, values, env, palette);
      for (let n = 0; n < message.steps; n += 1) {
        engine.step(state, values, env);
        // The way the pointer came is spent on the first step, as on the page.
        env.trail = undefined;
      }
      draw();
      say({ type: 'drawn', meters: message.meters ? (engine.meters?.(state, values, env) ?? []) : null, card: engine.card?.(state, values, env), scene: engine.scene?.(state), marks: engine.marks?.(state, values, env), ...(PACE.on && told !== TURNS.list ? { turns: (told = TURNS.list) } : {}), ...(heard !== madeLately() ? { made: (heard = madeLately()) } : {}) });
    } else if (message.type === 'action') {
      shot = message.shot ?? null;
      if (message.at !== undefined) rollMoment(message.at);
      try {
        engine.action?.(state, message.name, values, env);
      } finally {
        shot = null;
      }
    } else if (message.type === 'press') engine.press?.(state, message.x, message.y, values, env, message.move === true);
    else if (message.type === 'probe') say({ type: 'probed', id: message.id, text: engine.probe?.(state, message.x, message.y, values, env) ?? null });
  } catch (failure) {
    say({ type: 'failed', message: failure instanceof Error ? failure.message : String(failure) });
  }
};
