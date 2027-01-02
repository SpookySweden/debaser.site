import { greenOf, livingWorld, seaOf, stageOf, whyOf, type LivingWorld, type Stage } from '../../life/worlds';
import { dye, mix, type Palette, type Reading } from '../engine';
import { END } from './sun-fate';
import { bodiesOf } from '../starfieldplus/layers';
import { WHOLE } from '../starfieldplus/powers';
import { galaxyCameraOf, type StarState } from '../starfieldplus/sim';
import { livedBy, swellsFor } from '../starfieldplus/sun-now';
import { worldBasics } from '../starfieldplus/terrain/planet';
import { NEAR_PLANE, project, type Camera, type Projected } from '../starfieldplus/universe';
import { HEAVY, STEPS, type Book } from './book';
import { yearsAt } from './cosmology';
import { LIVING } from './home-arrival';
import { LIFE, LIFE_READINGS, LIFE_SAYS } from './life-switch';

/**
 * LIFE SEEN FROM AFAR, the sky's half (`?life=1`; `life-switch.ts`): a galaxy's worlds by the law of `life/worlds.ts`, each under its own sun's life out of the galaxy's book. It gives
 *   the share each world has grown by (the globe and the dot of it take their inks by it: `terrain/alive.ts`), the words of a hover, the corner's counts, and the marks.
 * THE MARKS are a map's, and come off with the corner's key: nothing in the sky shines so. Dots round a sun for its most living world, and, at that sun, round each world. Green, stirring and over differ by how many dots, not only by ink.
 */
const SHOWS = { marks: true };
export const marksUp = (): boolean => SHOWS.marks;
/** The page's word; false: it was not one of these. It is no touch: the view goes on. */
export function lifeHears(action: string): boolean {
  if (action !== LIFE_SAYS.marked && action !== LIFE_SAYS.plain) return false;
  LIFE.on = true;
  SHOWS.marks = action === LIFE_SAYS.marked;
  return true;
}

type Known = { book: Book; told: number; worlds: LivingWorld[]; at: Map<number, LivingWorld>; basics: Map<number, ReturnType<typeof basicsOf>> };
const KNOWN = new WeakMap<StarState, Known>();
const keyOf = (system: number, planet: number): number => system * 256 + planet;

/** What the ground of a galaxy's planets is, as the globe has it (`terrainWorld` asks the same). */
function basicsOf(body: Parameters<typeof worldBasics>[0], sun: Parameters<typeof worldBasics>[1]): ReturnType<typeof worldBasics> {
  return worldBasics(body, sun);
}
/** A sun's quiet life, in years: lit, and the moment it begins to swell (null: not in this cycle). */
function quietOf(book: Book, k: number): { lit: number | null; out: number | null } {
  const born = book.born[k] ?? -1;
  if (born < 0) return { lit: null, out: null };
  const lit = yearsAt(born / STEPS);
  if (book.end[k] === END.outlives) return { lit, out: null };
  const dies = book.dies[k];
  return { lit, out: yearsAt(Math.max(born, dies - swellsFor(dies - born, book.mass[k] >= HEAVY * 1000)) / STEPS) };
}
/** All that the book says of when suns light and go, as one number: another one, and the worlds are worked out anew. */
function toldBy(book: Book): number {
  let sum = 0;
  for (let k = 0; k < book.born.length; k += 1) sum = (Math.imul(sum, 31) + (book.born[k] | 0) * 7 + (book.dies[k] | 0) + book.end[k]) | 0;
  return sum;
}
/** Galaxy `galaxy`'s worlds (null: its book is not open, as with STARFIELDPLUS's own). */
export function livingWorlds(galaxy: StarState): Known | null {
  const lived = livedBy(galaxy);
  if (lived === null) return null;
  const { book } = lived;
  const was = KNOWN.get(galaxy);
  const told = toldBy(book);
  if (was !== undefined && was.told === told) return was;
  const basics: Known['basics'] = was?.basics ?? new Map();
  const worlds: LivingWorld[] = [];
  const at = new Map<number, LivingWorld>();
  for (const sys of bodiesOf(galaxy.systems)) {
    const sun = sys.suns[0];
    if (sun === undefined) continue;
    for (const body of sys.bodies) {
      if (body.moon !== -1 || body.planet < 0) continue;
      const key = keyOf(body.system, body.planet);
      let first = basics.get(key);
      if (first === undefined) basics.set(key, (first = basicsOf(body, sun)));
      const { lit, out } = quietOf(book, body.system);
      const world = livingWorld({ id: body.id, system: body.system, planet: body.planet, kind: first.kind, seed: first.seed, water: first.water, air: first.thick, living: LIVING[first.kind] ?? 0, light: first.light, moons: sys.bodies.filter((each) => each.planet === body.planet && each.moon >= 0).length, suns: sys.suns.length, litAt: lit, outAt: out });
      worlds.push(world);
      at.set(key, world);
    }
  }
  const known: Known = { book, told, worlds, at, basics };
  KNOWN.set(galaxy, known);
  return known;
}
const yearsNow = (galaxy: StarState): number => yearsAt(livedBy(galaxy)?.f ?? 0);

/** Before a galaxy is drawn: its globe and its dots are told how far each world has grown. */
export function lifeStep(galaxy: StarState): void {
  if (!LIFE.on) return;
  const known = livingWorlds(galaxy);
  if (known === null) return void (galaxy.terrain.alive = undefined);
  const years = yearsNow(galaxy);
  galaxy.terrain.alive = (system, planet) => {
    const world = known.at.get(keyOf(system, planet));
    // (Without air there is nothing green to be bare of; a giant has no ground.)
    return world === undefined || world.never === 'air' || world.never === 'ground' ? undefined : { share: greenOf(world, years), sea: seaOf(world, years), bears: world.never === null };
  };
}

const RANK: Readonly<Record<Stage, number>> = { BARE: 0, OVER: 1, STIRRING: 2, GREEN: 3 };
/** The words of a hover with life in them: a world's why; of a sun, its living worlds. */
export function withLifeWords(galaxy: StarState, under: readonly [number, number] | null, words: string | null): string | null {
  if (!LIFE.on || under === null || words === null) return words;
  const known = livingWorlds(galaxy);
  if (known === null) return words;
  const years = yearsNow(galaxy);
  const [k, p] = under;
  if (p >= 0) {
    const world = known.at.get(keyOf(k, p));
    return world === undefined ? words : `${words} · ${whyOf(world, years)}`;
  }
  const stages = known.worlds.filter((world) => world.system === k).map((world) => stageOf(world, years));
  const many = (stage: Stage, say: string): string => { const n = stages.filter((each) => each === stage).length; return n === 0 ? '' : ` · ${n} ${say}`; };
  const said = `${many('GREEN', 'GREEN')}${many('STIRRING', 'STIRRING')}${many('OVER', 'WHERE LIFE IS OVER')}`;
  return stages.length === 0 ? words : `${words}${said === '' ? ' · NO LIFE' : said}`;
}

/** Whether sun `k` is on show: the SKY dial's first so many, and any it must not hide; and whole. */
const onShow = ({ sb }: StarState, k: number, count: number): boolean => (k < count || sb.pins[k] === 1) && sb.how[k] === WHOLE;

export function lifeReadings(galaxy: StarState, count: number): Reading[] {
  if (!LIFE.on) return [];
  const known = livingWorlds(galaxy);
  if (known === null) return [];
  const years = yearsNow(galaxy);
  const n: Record<Stage, number> = { BARE: 0, STIRRING: 0, GREEN: 0, OVER: 0 };
  for (const world of known.worlds) if (onShow(galaxy, world.system, count) || world.endsAt !== null && years >= world.endsAt) n[stageOf(world, years)] += 1;
  const say = (id: string, value: number): Reading => ({ id, label: 'LIFE', value, most: Math.max(1, known.worlds.length), quiet: true });
  return [say(LIFE_READINGS.green, n.GREEN), say(LIFE_READINGS.stirring, n.STIRRING), say(LIFE_READINGS.over, n.OVER), say(LIFE_READINGS.worlds, n.BARE + n.STIRRING + n.GREEN + n.OVER)];
}

/** The marks: how many dots, how far outside what they stand round (cells), and their ink. */
export const MARKS: Readonly<Record<Exclude<Stage, 'BARE'>, { dots: number; dye: 'emerald' | 'light-blue' | 'ash' }>> = { GREEN: { dots: 8, dye: 'emerald' }, STIRRING: { dots: 4, dye: 'light-blue' }, OVER: { dots: 2, dye: 'ash' } };
/** `apart`: how far suns lie from one another here (the galaxy's own units); a sun's ring takes `of` that, `most` cells at most, and where that is under `least` its mark is one cell, the sun's own. */
const ROUND = { world: 3, light: 0.9, arm: 0.6, apart: 50, of: 0.3, least: 2.5, most: 4 } as const;
const CAMERA: Camera = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, focal: 1, fx: 0, fy: 0, fz: 1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0 };
const WHERE: Projected = { sx: 0, sy: 0, depth: 0 };

function mark(pixels: Uint32Array, w: number, h: number, ground: number, sx: number, sy: number, r: number, stage: Exclude<Stage, 'BARE'>, palette: Palette): void {
  const { dots, dye: name } = MARKS[stage];
  const ink = dye(palette, name);
  // (Round a large disc as thickly set as round a small one: a third of its way round a dot, at most.)
  const many = Math.max(dots, Math.round((dots / 8) * 0.8 * r));
  for (let n = 0; n < many; n += 1) {
    const a = (2 * Math.PI * (n + 0.5)) / many;
    const [x, y] = [Math.round(sx + r * Math.cos(a)), Math.round(sy + r * Math.sin(a))];
    if (x < 0 || x >= w || y < 0 || y >= h) continue;
    const was = pixels[y * w + x];
    pixels[y * w + x] = mix(was === 0 ? ground : was, ink, ROUND.light);
  }
}

/** ...and where suns stand too close for rings: a small cross, fainter outward; lying down for a world that stirs, one cell for one where it is over. */
function dot(pixels: Uint32Array, w: number, h: number, ground: number, sx: number, sy: number, stage: Exclude<Stage, 'BARE'>, palette: Palette): void {
  const [x, y] = [Math.round(sx), Math.round(sy)];
  const ink = dye(palette, MARKS[stage].dye);
  const put = (px: number, py: number, light: number): void => {
    if (px < 0 || px >= w || py < 0 || py >= h) return;
    const was = pixels[py * w + px];
    pixels[py * w + px] = mix(was === 0 ? ground : was, ink, light);
  };
  put(x, y, ROUND.light);
  if (stage === 'OVER') return;
  for (const d of [-1, 1]) {
    put(x + d, y, ROUND.arm);
    if (stage === 'GREEN') put(x, y + d, ROUND.arm);
  }
}

/** The marks drawn: over a galaxy, round each sun with life; at a sun, round each of its worlds (`planetAt`: where one is drawn). */
export function drawLife(galaxy: StarState, near: boolean, count: number, planetAt: (system: number, planet: number) => { sx: number; sy: number; r: number } | null, pixels: Uint32Array, palette: Palette, w: number, h: number, ground: number): void {
  if (!LIFE.on || !SHOWS.marks) return;
  const known = livingWorlds(galaxy);
  if (known === null) return;
  const years = yearsNow(galaxy);
  const visiting = galaxy.visit?.system ?? -1;
  if (near) {
    for (const world of known.worlds) {
      if (world.system !== visiting) continue;
      const stage = stageOf(world, years);
      const at = stage === 'BARE' ? null : planetAt(world.system, world.planet);
      if (stage !== 'BARE' && at !== null) mark(pixels, w, h, ground, at.sx, at.sy, at.r + ROUND.world, stage, palette);
    }
    return;
  }
  const best = new Map<number, Stage>();
  for (const world of known.worlds) {
    const stage = stageOf(world, years);
    if (RANK[stage] > RANK[best.get(world.system) ?? 'BARE']) best.set(world.system, stage);
  }
  const camera = galaxyCameraOf(galaxy, CAMERA);
  const { off } = galaxy.sb;
  for (const [k, stage] of best) {
    const system = galaxy.systems[k];
    if (stage === 'BARE' || system === undefined || !onShow(galaxy, k, count)) continue;
    project(camera, system.x + off[k * 3], system.y + off[k * 3 + 1], system.z + off[k * 3 + 2], w, h, WHERE);
    if (WHERE.depth < NEAR_PLANE) continue;
    const r = Math.min(ROUND.most, (ROUND.of * ROUND.apart * camera.focal) / WHERE.depth);
    if (r >= ROUND.least) mark(pixels, w, h, ground, WHERE.sx, WHERE.sy, r, stage, palette);
    else dot(pixels, w, h, ground, WHERE.sx, WHERE.sy, stage, palette);
  }
}
