/**
 * HOW A SUN ENDS, DRAWN (Luke, 2026-12-23: the first film of it "needs lots of work"): `sun-now.ts` says what it is doing; here it is laid in the picture.
 *   - swollen: `giant.ts`, its boiling skin, drawn out toward a partner that takes it;
 *   - what it lets go of: `shellnear.ts`, one shell for each puff, one drawing at every distance (`GLIDE`);
 *   - its blast: a light that spills over everything, and is seen on the worlds of the suns round it (`blastOn`).
 * Nothing here runs for a sky that has no book (`SUNS_LIVE`).
 */
import { mix, type Palette } from '../engine';
import { looking, shedInk } from '../seeing/looking';
import { waistOf, type DealSun } from '../cyclical/nebula-deal';
import { STEPS, type Book } from '../cyclical/book';
import { END, type End } from '../cyclical/sun-fate';
import { farCells } from './draw-lists';
import { CORE, drawCradle, leastOf } from './cradle';
import { TONES, drawGiant, inksOf, lot, type GiantLook } from './giant';
import { drawQuiet, quietInks, quietLook } from './quiet';
import { SUN_FACE } from './sun-face-switch';
import { drawFace, faceGlow, faceInks, faceOf, grownAt, ownColour, secondInks } from './sun-face';
import { wildAt } from './mix';
import { drawShells, shellShare, shellSoon, shellsMayBeMade, shellsOf, type Out, type From, type ShellForm, type Ways } from './shellnear';
import { bodyLeft } from './hearth-live';
import { farCell } from './stages';
import { type StarState, gasTime } from './state';
import { WHOLE } from './powers';
import { livedBy, newSunNow, sunHere, sunNow, type SunNow } from './sun-now';
import type { StarSystem } from './universe';

/** How wide what it let go of runs, by how it ended: round its sun in the system's own ruler, and from across the galaxy in the galaxy's units (`GLIDE`). */
const RUNS: Readonly<Record<End, number>> = { [END.outlives]: 0, [END.fades]: 18, [END.ring]: 30, [END.bared]: 30, [END.blast]: 72, [END.bare]: 78, [END.dark]: 24 };
/** An outburst's lobes run so far. */
const LOBES = 26;

const clamp = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t);
const smooth = (a: number, b: number, x: number): number => clamp((x - a) / (b - a)) ** 2 * (3 - 2 * clamp((x - a) / (b - a)));

/* ------------------------------------------------------------------ what its shells are like: from what went round it, how it spun, how heavy it was */
const FORMS = new WeakMap<StarSystem, { readonly end: End; readonly shell: ShellForm; readonly burst: ShellForm; readonly breath: ShellForm; readonly late: ShellForm; readonly look: Omit<GiantLook, 'toward' | 'drawn' | 'dust'> }>();
export function formsOf(system: StarSystem, book: Book, k: number): { readonly shell: ShellForm; readonly burst: ShellForm; readonly breath: ShellForm; readonly late: ShellForm; readonly look: Omit<GiantLook, 'toward' | 'drawn' | 'dust'> } {
  const end = book.end[k] as End;
  const known = FORMS.get(system);
  if (known !== undefined && known.end === end) return known;
  const seed = (Math.imul(k + 1, 0x9e3779b1) ^ Math.round(system.x * 64)) >>> 0;
  const pressed = waistOf(system as DealSun);
  const l = Math.hypot(...pressed.axis) || 1;
  const axis = [pressed.axis[0] / l, pressed.axis[1] / l, pressed.axis[2] / l] as const;
  const great = end === END.blast || end === END.bare || end === END.dark;
  const waist = Math.min(1, pressed.waist / 9);
  const torn: ShellForm = { seed, kind: 'torn', axis, waist: 0, uneven: 0.55 + 0.45 * ((seed >>> 5) % 97) / 97 };
  const made = {
    end,
    shell: end === END.blast || end === END.bare ? torn : ({ seed, kind: 'ring', axis, waist: end === END.bared ? Math.max(0.75, waist) : waist, uneven: end === END.bared ? 0.6 : 0.2 } as const),
    burst: { seed: seed ^ 5, kind: 'lobes', axis, waist: 1, uneven: 0.5 } as const,
    // What it breathes off before its end, while there is nothing hot to light it: dust, in the red of its own light.
    breath: { seed: seed ^ 9, kind: 'ring', axis, waist: 0, uneven: 0.6 } as const,
    late: { seed: seed ^ 17, kind: 'late', axis, waist: 0, uneven: 0.25 } as const,
    // (The greater the sun against its own weight, the fewer the cells its skin has room for: Schwarzschild 1975.)
    look: { seed, cells: great ? 8 : end === END.fades ? 40 : 20, uneven: great ? 0.85 : 0.2 },
  };
  FORMS.set(system, made);
  return made;
}

/**
 * ONE CLOUD AT EVERY DISTANCE, AND AS LARGE AS IT IS (the coordinator, 2026-12-24): a dead sun's shells are the same drawing from their own worlds to the far side of the galaxy, smaller by their true share with every
 * roll. Where they truly cover no more than a cell there is one cell, a star among the others and as bright as one is at that distance; nothing is kept larger or brighter so that it can be found (2026-12-25). FROM OUTSIDE
 * the ruler is the galaxy's, and there a shell is next to nothing: as the view rises it draws together to that one cell, and that goes with the galaxy's own grains as HEARTH's light takes their place.
 * `spark`: how many cells to its rim a small one is drawn at (only its heart's cell of it where it is truly smaller: `wide`, from the one to the other); `turns`: how sharply the one goes over into the other; `faint`: how much
 * of its light a small one has. `on` false: nothing left once it is too small (a check's).
 */
export const GLIDE = { on: true as boolean, spark: 1.6, turns: 6, faint: 0.62, wide: [0.8, 1.9] as const };
/** How many cells it is to the rim of what is truly `size` cells. */
export function glided(size: number): number {
  if (!GLIDE.on || size <= 0) return size;
  const { spark, turns } = GLIDE;
  const [more, less] = size > spark ? [size, spark] : [spark, size];
  return more * (1 + (less / more) ** turns) ** (1 / turns);
}

/* ------------------------------------------------------------------ the shells of a picture */
type Seen = { k: number; depth: number; x: number; y: number; cells: number; veil: number; star: number; share: number; flash: number; near: boolean };
const seen: Seen[] = [];
/** Before a picture's suns. */
export function noEnds(sky: StarState): void {
  seen.length = 0;
  shellsOf(sky);
}
/** A sun with something round it, or in its flash: where it is on the picture, how many cells one unit of its own ruler is there, how much of its light the clouds before it let through (`veil`), and how much of it a star shows at that distance (`star`). */
export function endSeen(k: number, sun: SunNow, depth: number, x: number, y: number, cells: number, share: number, near: boolean, veil = 1, star = 1): void {
  if (sun.puffs > 0 || sun.flash > 0 || sun.gathers > 0) seen.push({ k, depth, x, y, cells, veil, star, share, flash: sun.flash, near });
}
const own = newSunNow();
const outs: Out[] = [];
/** What sun `k` will let go of next, made ahead while it swells, a little a picture: known minutes before it is seen. */
function shellAhead(state: StarState, book: Book, k: number, sun: SunNow, ways: Ways): void {
  const { shell, burst, breath } = formsOf(state.systems[k], book, k);
  if (sun.state !== 'swelling') return;
  // (A great one breathes off dust first; and one that falls in, nothing else.)
  if (sun.end === END.dark || (sun.end === END.blast && sun.puffs === 0)) shellSoon(k * 3 + 2, breath, ways);
  else if (sun.end === END.bare && sun.bare === 0) shellSoon(k * 3 + 1, burst, ways);
  else shellSoon(k * 3, shell, ways);
}
/** How many shells the last picture drew, and how wide the widest of them was, in cells (read by the check). */
export const endsDrawn = { shells: 0, flashes: 0, wide: 0 };

/** From so many cells to its rim (when it has run its course) a sun's shells have their full share of a picture's time; a smaller one a quarter of it. */
const LARGE = 24;
/** Under so many cells to its rim it is a spark, and none of it is made (`shellnear.ts` TINY). */
const SPARK_TO = 1.79;
/** A spark waiting for its turn among the bodies. */
type Spark = { readonly depth: number; readonly x: number; readonly y: number; readonly unit: number; readonly k: number; readonly form: ShellForm; readonly outs: readonly Out[]; readonly fresh: number; readonly from: From | undefined };
let sparks: Spark[] = [];
/**
 * The sparks as far off as `depth` or farther, the farthest first: just before the first body nearer than they are, and after the holes behind that body have bent the sky. (Drawn before them, a small hole beside a spark
 * moved three of its five cells away, its heart among them.)
 */
export function sparksTo(depth: number, pixels: Uint32Array, w: number, h: number, ways: Ways, ground: number, still: boolean): void {
  while (sparks.length > 0 && sparks[0].depth >= depth) {
    const s = sparks.shift() as Spark;
    drawShells(pixels, w, h, s.x, s.y, s.unit, s.k, s.k * 3, s.form, s.outs, ways, ground, s.fresh, still, s.from);
  }
}
/** How much of its light is left: what the clouds before it let through, and less as HEARTH's light takes the place of all that shines among the grains. */
export const lightLeft = (veil: number, hearth: number): number => veil * bodyLeft(hearth);
/** What a way of seeing makes of a shell's heart and its rim, by its kind (the light on it hard by its ember, softer at its rim). NATURAL, and none: null, its own colours. */
export function inksSeen(palette: Palette, kind: ShellForm['kind']): From['inks'] {
  const layer = looking();
  if (layer === null || layer === 'natural') return null;
  return kind === 'ring' || kind === 'late' ? [shedInk(layer, palette, 0.95, 20_000), shedInk(layer, palette, 0.4, 2000)] : [shedInk(layer, palette, 0.3, 4000), shedInk(layer, palette, 0.9, 2000)];
}
/** The shells and the flashes, the farthest first, under the bodies; what is no more than a spark waits (`sparksTo`). `hearth`: how much of the galaxy is drawn as one seen from outside (`hearth-live.ts`). */
export function drawEnds(state: StarState, pixels: Uint32Array, w: number, h: number, ways: Ways, ground: number, white: number, still: boolean, hearth: number, palette: Palette): void {
  endsDrawn.shells = 0;
  endsDrawn.flashes = 0;
  endsDrawn.wide = 0;
  sparks = [];
  const lived = livedBy(state);
  if (lived === null || seen.length === 0) return;
  shellsMayBeMade();
  const large = (s: Seen): boolean => { const runs = RUNS[lived.book.end[s.k] as End]; return s.near || runs * s.cells >= LARGE; };
  const many = seen.reduce((n, s) => n + (large(s) ? 1 : 0), 0);
  shellsOf(state);
  seen.sort((a, b) => b.depth - a.depth);
  for (const s of seen) {
    const system = state.systems[s.k];
    const sun = sunNow(lived.book, s.k, lived.f, own);
    if (sun.state === 'unborn') {
      cradleOf(state, pixels, w, h, s.k, sun, s.x, s.y, s.cells * system.radius, ways, ground, 'all', s.near);
      continue;
    }
    const { shell: own1, burst, breath, late } = formsOf(system, lived.book, s.k);
    const again = sun.state === 'gone' && !sun.great;
    const shell = again ? late : own1;
    const runs = again ? RUNS[END.blast] : RUNS[sun.end];
    // (Each begins at its sun's skin.)
    const begins = Math.min(9, (system.radius * sun.reached) / 52);
    const lobes = sun.end === END.bare && sun.state !== 'gone';
    const before = sun.great && (sun.state === 'swelling' || sun.end === END.dark) && !lobes;
    shellShare(large(s) ? Math.max(0.25, 1 / many) : 0.25);
    outs.length = 0;
    const wideOf = (n: number): number => begins + ((lobes ? LOBES : runs) - begins) * sun.puff[n].run;
    let widest = 0;
    for (let n = 0; n < sun.puffs; n += 1) if (sun.puff[n].much > 0.02) widest = Math.max(widest, wideOf(n));
    // (All of it together is never smaller than a spark.)
    const out = GLIDE.on ? Math.max(1 - s.share, hearth) : 0;
    const truly = widest * s.cells * (1 - smooth(0, 0.6, out));
    const unit = widest > 0 ? glided(Math.max(1e-3, truly)) / widest : s.cells;
    const form = lobes ? burst : before ? breath : shell;
    const from: From | undefined = GLIDE.on ? { wide: smooth(GLIDE.wide[0], GLIDE.wide[1], truly), star: s.star, inks: inksSeen(palette, form.kind) } : undefined;
    const inks = from?.inks ?? null;
    // (A way of seeing that sees nothing of it: nothing, and nothing darkened.)
    const seenAtAll = inks === null || Math.max(...inks[0], ...inks[1]) > 12;
    const left = !seenAtAll ? 0 : GLIDE.on ? lightLeft(s.veil, hearth) : s.share;
    const dim = GLIDE.on ? 1 - (1 - GLIDE.faint) * smooth(6, 2, widest * unit) : 1;
    for (let n = 0; n < sun.puffs; n += 1) {
      const p = sun.puff[n];
      const wide = wideOf(n);
      const cells = wide * unit;
      if (cells < 1.4 || cells > 4 * Math.max(w, h)) continue;
      // (Once you are deep inside it there is only its far side, faint, all round.)
      const inside = 1 - 0.6 * smooth(1.2, 3.5, cells / Math.max(w, h));
      const much = p.much * inside * dim * left;
      if (much < 0.02) continue;
      outs.push({ wide, lit: p.lit, age: p.run, much });
      endsDrawn.shells += 1;
      endsDrawn.wide = Math.max(endsDrawn.wide, cells);
    }
    // (All of them at once: they are one plate, laid on in one go.)
    if (outs.length > 0 && widest * unit < SPARK_TO) sparks.push({ depth: s.depth, x: s.x, y: s.y, unit, k: s.k, form, outs: [...outs], fresh: sun.fresh, from });
    else if (outs.length > 0) drawShells(pixels, w, h, s.x, s.y, unit, s.k, s.k * 3 + (lobes ? 1 : before ? 2 : 0), form, outs, ways, ground, sun.fresh, still, from);
    if (s.flash > 0) {
      // (It fills the sky of its own worlds, not of a galaxy you have rolled half out of: by how much of the picture their ways take.)
      flash(pixels, w, h, s.x, s.y, s.flash * s.share, s.near ? smooth(0.02, 0.15, (s.cells * system.reach) / Math.max(w, h)) : 0, ground, white);
      endsDrawn.flashes += 1;
    }
  }
}

const BAYER = Float32Array.from([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], (n) => (n + 0.5) / 16);
const FALLS = 2048;
const falls = new Float32Array(FALLS + 2);
/** A blast's light: white at its middle, spilling out in one soft fall; the nearer you are (`near`: 1 among its own worlds, 0 far from them) the more of the picture it takes. */
function flash(pixels: Uint32Array, w: number, h: number, x: number, y: number, much: number, near: number, ground: number, white: number): void {
  const reach = (near >= 1 ? 0.75 : 0.06 + 0.69 * near) * Math.max(w, h) * (0.35 + 0.65 * much);
  if (near <= 0 && reach < 3) {
    farCell(farCells, pixels, w, h, Math.floor(x), Math.floor(y), white);
    return;
  }
  const x0 = Math.max(0, Math.floor(x - reach));
  const x1 = Math.min(w - 1, Math.ceil(x + reach));
  const y0 = Math.max(0, Math.floor(y - reach));
  const y1 = Math.min(h - 1, Math.ceil(y + reach));
  // (How bright, by how far out, the same all round: worked out once a picture, by the square of how far, so no cell asks for a root.)
  for (let n = 0; n <= FALLS; n += 1) falls[n] = Math.min(1, 2.4 * much) * Math.min(1, (0.6 + 1.4 * much) * (1 - Math.sqrt(n / FALLS)) ** 2.2) * 12;
  const [wr, wg, wb] = [white & 255, (white >>> 8) & 255, (white >>> 16) & 255];
  const less = FALLS / (reach * reach);
  for (let cy = y0; cy <= y1; cy += 1) {
    const down = (cy + 0.5 - y) ** 2 * less;
    const line = (cy & 3) << 2;
    for (let cx = x0; cx <= x1; cx += 1) {
      const far = down + (cx + 0.5 - x) * (cx + 0.5 - x) * less;
      if (far >= FALLS) continue;
      const i = far | 0;
      const steps = falls[i] + (falls[i + 1] - falls[i]) * (far - i);
      const n = (steps | 0) + (steps - (steps | 0) > BAYER[line + (cx & 3)] ? 1 : 0);
      if (n <= 0) continue;
      const at = cy * w + cx;
      const was = pixels[at] === 0 ? ground : pixels[at];
      const by = n >= 11 ? 1 : n / 11;
      const [r, g, b] = [was & 255, (was >>> 8) & 255, (was >>> 16) & 255];
      pixels[at] = (0xff000000 | ((b + (wb - b) * by + 0.5) << 16) | ((g + (wg - g) * by + 0.5) << 8) | (r + (wr - r) * by + 0.5)) >>> 0;
    }
  }
}

/* ------------------------------------------------------------------ the swollen sun itself */
/** Draws sun `k` swollen. `toward`: where its near partner is on the picture (radians, NaN: none). */
export function drawSwollen(state: StarState, pixels: Uint32Array, w: number, h: number, k: number, sun: SunNow, x: number, y: number, r: number, heat: number, colour: (heat: number) => number, ground: number, still: boolean, toward: number, ways: Ways, shows = 1): void {
  const lived = livedBy(state);
  if (lived === null) return;
  if (!still) shellAhead(state, lived.book, k, sun, ways);
  const { look } = formsOf(state.systems[k], lived.book, k);
  const drawn = sun.end === END.bared && !Number.isNaN(toward) ? smooth(0.2, 0.7, sun.last) : 0;
  const inks = inksOf(colour, heat, sun.great ? 0.45 * sun.red : 0, ground);
  // (Laid bare it goes white-blue all over: the red is only the skin's.)
  if (sun.bare > 0) for (let n = 0; n < TONES; n += 1) inks[n] = mix(inks[n], mix(colour(1), 0xffffffff, n / TONES), sun.bare);
  drawGiant(pixels, w, h, x, y, r, { ...look, uneven: look.uneven * (0.5 + 0.5 * sun.last), dust: sun.dust, toward: Number.isNaN(toward) ? 0 : toward, drawn }, inks, gasTime(state) * 0.5, gasTime(state) * 0.012, sun.beat * (sun.great && sun.bare === 0 ? 0.84 : 1), still, shows, SUN_FACE.on);
}

/** Its clump falling together, or what is left of that round a newborn (`half`: behind it, or before it). */
export function cradleOf(state: StarState, pixels: Uint32Array, w: number, h: number, k: number, sun: SunNow, x: number, y: number, r: number, ways: Ways, ground: number, half: 'back' | 'front' | 'all', near: boolean): void {
  const lived = livedBy(state);
  if (lived === null) return;
  const system = state.systems[k];
  const { shell, look } = formsOf(system, lived.book, k);
  drawCradle(pixels, w, h, x, y, r, ways, shell.axis, look.seed, sun.gathers, sun.clears, gasTime(state), ground, half, near ? leastOf((r / system.radius) * system.reach) : 0);
}
/** Draws a sun in its quiet life (or an ember, which has no grain). `weight`: what it was born weighing. `from`: the radius its grain begins to show at. */
export function drawShining(state: StarState, pixels: Uint32Array, w: number, h: number, which: number, sun: SunNow, weight: number, x: number, y: number, r: number, from: number, heat: number, colour: (heat: number) => number, ground: number, still: boolean): void {
  const seed = (Math.imul(which + 77, 0x9e3779b1) ^ Math.round(state.systems[0].x * 64)) >>> 0;
  const inks = quietInks(colour, heat, ground);
  // (Newly lit it is the light its clump had at its core, and takes its own colour from that.)
  const young = sun.clears ** 3;
  if (young > 0.01) for (let n = 0; n < inks.length; n += 1) inks[n] = mix(inks[n], CORE, young * 0.92);
  drawQuiet(pixels, w, h, x, y, r, from, quietLook(seed, sun.state === 'ember' ? 9 : weight), inks, gasTime(state), Math.max(young, 0.55 + 0.45 * sun.light) * (sun.state === 'ember' ? 1 : sun.beat), still);
}

/** What a sun turns round, in space: square to its worlds' ways, a little off it (it and they came of one turning cloud); alone, any way. */
function axisOf(system: StarSystem, seed: number): readonly [number, number, number] {
  const [a, b, c] = [lot(seed, 1, 71) - 0.5, lot(seed, 2, 71) - 0.5, lot(seed, 3, 71) - 0.5];
  const way = system.planets[0];
  if (way === undefined) return [a, 0.55 + b * 0.5, c];
  const [x, y, z] = [way.py * way.qz - way.pz * way.qy, way.pz * way.qx - way.px * way.qz, way.px * way.qy - way.py * way.qx];
  const l = Math.hypot(x, y, z) || 1;
  return [x / l + 0.4 * a, y / l + 0.4 * b, z / l + 0.4 * c];
}
/** SUNS UP CLOSE: the strong colour a sun is seen in close up, by its heat where suns are seen by it: not in another way of seeing, nor in a set of colours that asks no heat. */
export function strongOf(colour: (heat: number) => number, grown: number, wild = false): (heat: number) => number {
  const layer = looking();
  const byHeat = !wild && (layer === 'natural' || (layer === null && colour(0) !== colour(1)));
  return (heat) => ownColour(colour(heat), heat, byHeat, grown);
}
/** SUNS UP CLOSE (`sun-face.ts`): the same sun with a face of its own, and its light round it. `which`: its number, or a partner's; `k`: the system it is of. `glow`: the knob's. */
export function drawFaced(state: StarState, pixels: Uint32Array, w: number, h: number, which: number, k: number, sun: SunNow, weight: number, x: number, y: number, r: number, from: number, heat: number, colour: (heat: number) => number, ground: number, still: boolean, ways: Ways, glow: number, toward: number, drawn: number): void {
  const system = state.systems[k];
  const seed = (Math.imul(which + 77, 0x9e3779b1) ^ Math.round(state.systems[0].x * 64)) >>> 0;
  const strange = wildAt(state, system) && (looking() ?? 'natural') === 'natural';
  const own = strongOf(colour, grownAt(r, from), strange)(heat);
  const face = faceOf(seed, weight, sun.old, sun.state === 'ember', strange), axis = axisOf(system, seed), inks = faceInks(own, ground);
  const young = sun.clears ** 3;
  if (young > 0.01) for (let n = 0; n < inks.length; n += 1) inks[n] = mix(inks[n], CORE, young * 0.92);
  drawFace(pixels, w, h, x, y, r, from, face, inks, gasTime(state), Math.max(young, 0.55 + 0.45 * sun.light) * (sun.state === 'ember' ? 1 : sun.beat), axis, ways, toward, drawn, still, young > 0.01 ? null : secondInks(face, own, ground));
  if (glow > 0) faceGlow(which, x, y, r, glow, face, own, sun.light, gasTime(state), axis, ways);
}

/* ------------------------------------------------------------------ what answers it */
/** How much a blast near by lights the worlds of sun `k` now, 0 to 1: by how far off it is, and how long ago (its light fades over about a minute). */
export function blastOn(state: StarState, k: number): number {
  const lived = livedBy(state);
  if (lived === null) return 0;
  const { book, f } = lived;
  const here = state.systems[k];
  let most = 0;
  for (let j = 0; j < book.born.length; j += 1) {
    if (j === k) continue;
    // (A blast's own moment: a great one's end, or a fed ember's long after its first. One a hand has done something to is that hand's.)
    const blows = book.end[j] === END.blast || book.end[j] === END.bare ? book.dies[j] : book.late[j];
    const since = f * STEPS - blows;
    if (!(since >= 0) || since > 24 || (state.sb.how[j] !== WHOLE && state.agedDwarf[j] !== 1)) continue;
    const s = state.systems[j];
    const near = 220 / Math.max(150, Math.hypot(s.x - here.x, s.y - here.y, s.z - here.z));
    if (near < 0.2) continue;
    most = Math.max(most, Math.min(1, near ** 2) * Math.exp(-since / 9));
  }
  return most;
}
/** Whether world `p` of sun `k` is no more: its sun's skin has reached it, or its sun has blown up or fallen in. */
export function worldEnded(state: StarState, k: number, p: number, full: number): boolean {
  const sun = sunHere(state, k), system = state.systems[k], world = system?.planets[p];
  return sun !== null && world !== undefined && (sun.state === 'gone' || (sun.reached > 1 && world.a < swallowsTo(system, sun, full)));
}
/** How far out what stood is swallowed: a little past where its skin has reached. */
export const swallowsTo = (system: StarSystem, sun: SunNow, full: number): number => (sun.reached <= 1 ? 0 : (system.radius * sun.reached * 1.06) / full);
const sweeps = { lived: null as object | null, k: -1, out: 0 };
/** Whether dust of system `k`, drawn at a place, has been swept up by its sun's skin (as wide as that has been drawn). */
export function sweptUp(state: StarState, k: number, { x, y, z }: { readonly x: number; readonly y: number; readonly z: number }): boolean {
  const lived = livedBy(state), system = state.systems[k];
  if (lived === null || system === undefined) return false;
  if (sweeps.lived !== lived || sweeps.k !== k) {
    const sun = sunHere(state, k);
    Object.assign(sweeps, { lived, k, out: sun === null ? 0 : sun.reached <= 1 ? 0 : system.radius * sun.reached * 1.06 });
  }
  const { off } = state.sb;
  return sweeps.out > 0 && Math.hypot(x - system.x - off[k * 3], y - system.y - off[k * 3 + 1], z - system.z - off[k * 3 + 2]) < sweeps.out;
}
/** How hot the swollen sun makes a world that far out glow, 0 to 1 (1: its skin reaches it). `reach`: how far out that skin is. */
export const scorched = (reach: number, away: number): number => smooth(0.28, 0.95, reach / Math.max(1e-6, away));
/** How far out sun `k`'s skin is now, as its worlds' orbits are measured. */
export const skinOut = (system: StarSystem, sun: SunNow, full: number): number => (system.radius * sun.size) / full;
