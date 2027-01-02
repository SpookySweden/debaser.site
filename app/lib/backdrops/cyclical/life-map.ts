import { greenAbout, roundly, type GalaxyKind } from '../../life/galaxies';
import { dye, mix, type EngineEnv, type Palette, type Reading } from '../engine';
import { yearsAt } from './cosmology';
import { fateAt, fateOf, newFate } from './fate';
import { LIFE, LIFE_MAP_READINGS } from './life-switch';
import { KIND_IDS, patchIndexOf, placesOf } from './places';
import { eachGalaxySeen, GALAXY_ALSO, holesShown, lifeDotOf, webOvalOf, type CyclicalState } from './sim';

/**
 * LIFE OVER THE WHOLE MAP (`?life=1`): which galaxies bear it, about how much, and since when, by `life/galaxies.ts` from each galaxy's own kind and the moment it lights. So the map goes green as its galaxies light, thread by thread, and dark again as they
 * are swallowed. The marks are a map's, as those over a galaxy are (`life-live.ts`), and the same key puts them away.
 */
type Lives = { readonly kind: Uint8Array; readonly lit: Float64Array; readonly end: Float32Array; readonly starts: Float32Array; green: Float32Array; at: number; alight: number; living: number; worlds: number; /** The most any one galaxy holds now. */ richest: number };
const LIVES = new WeakMap<object, Lives>();
/** What the map knows of its galaxies' lives: worked out once a cycle. */
function livesOf(state: CyclicalState): Lives {
  const { cycle } = state;
  const known = LIVES.get(cycle);
  if (known !== undefined) return known;
  const q = cycle.matter;
  const places = placesOf(cycle);
  const made: Lives = { kind: new Uint8Array(q.n), lit: new Float64Array(q.n), end: new Float32Array(q.n), starts: new Float32Array(q.n), green: new Float32Array(q.n), at: Number.NaN, alight: 0, living: 0, worlds: 0, richest: 0 };
  const buf = newFate();
  for (let i = 0; i < q.n; i += 1) {
    const { ignite, swallow } = fateOf(fateAt(cycle, lifeDotOf(state, i), buf));
    made.kind[i] = places.kind[patchIndexOf(q.qx[i], q.qy[i])];
    made.starts[i] = ignite;
    made.lit[i] = Number.isFinite(ignite) ? yearsAt(ignite) : Number.POSITIVE_INFINITY;
    made.end[i] = swallow;
  }
  LIVES.set(cycle, made);
  return made;
}
/** So small a part of the cycle that nothing of it is seen (a tenth of a second of an hour). */
const SOON = 3e-5;
/** ...and how many of each one's worlds are green at the moment there is (-1: it is not alight). */
function greenNow(state: CyclicalState): Lives {
  const lives = livesOf(state);
  const { f, matterIn } = state.rails;
  if (Math.abs(f - lives.at) < SOON) return lives;
  const years = yearsAt(f);
  lives.at = f;
  lives.alight = lives.living = lives.worlds = lives.richest = 0;
  for (let i = 0; i < lives.kind.length; i += 1) {
    const alight = f >= lives.starts[i] && f < lives.end[i] && matterIn[i] !== 1;
    const green = alight ? greenAbout(KIND_IDS[lives.kind[i]] as GalaxyKind, years - lives.lit[i]) : -1;
    lives.green[i] = green;
    if (!alight) continue;
    lives.alight += 1;
    if (green < 0.5) continue;
    lives.living += 1;
    lives.worlds += green;
    lives.richest = Math.max(lives.richest, green);
  }
  return lives;
}

/**
 * THE MARK SAYS HOW RICH IT IS HERE. On the far map a galaxy is a cell, and life is rich where living galaxies stand close: a galaxy is marked as bright as there are green worlds round it, `reach` cells each way, against what the whole map has on average:
 * nothing up to `from` times that, all of it (`full`) at `to` times. So on a full map the knots stand out, if it is they that are rich. While life is in few galaxies (under `many`) each of them is found by itself, with arms, `arm` of it: the first
 * life there is. Nearer in, where the map is no longer seen as one, each goes by its own number beside the `richest` galaxy; and one near enough to have a shape (its half `ring` cells) wears a ring: `dots`, and one more for every `each` green worlds.
 */
export const MAP_LIFE = { reach: 5, from: 1.5, to: 9, least: 0.04, full: 0.95, arm: 0.75, many: 5000, ring: 2, dots: 4, each: 12, out: 3, dark: 1.15 } as const;
/** How bright the mark is where there are `times` as many green worlds as on average. */
export const markOf = (times: number): number => MAP_LIFE.full * Math.min(1, Math.max(0, (times - MAP_LIFE.from) / (MAP_LIFE.to - MAP_LIFE.from)));

/** The far map's cells: what lives in each, and round each; kept from picture to picture. */
let sums = new Float32Array(0);
let round = new Float32Array(0);
/** What is round each cell, `r` each way (at the picture's edge only what is in it), as if spread over a whole such square. */
function spread(from: Float32Array, to: Float32Array, w: number, h: number, r: number): void {
  const line = new Float32Array(w * h);
  for (let y = 0; y < h; y += 1) {
    let sum = 0;
    for (let x = -r; x < w; x += 1) {
      if (x + r < w) sum += from[y * w + x + r];
      if (x - r - 1 >= 0) sum -= from[y * w + x - r - 1];
      if (x >= 0) line[y * w + x] = sum;
    }
  }
  for (let x = 0; x < w; x += 1) {
    let sum = 0;
    for (let y = -r; y < h; y += 1) {
      if (y + r < h) sum += line[(y + r) * w + x];
      if (y - r - 1 >= 0) sum -= line[(y - r - 1) * w + x];
      if (y >= 0) {
        const wide = Math.min(w - 1, x + r) - Math.max(0, x - r) + 1;
        const high = Math.min(h - 1, y + r) - Math.max(0, y - r) + 1;
        to[y * w + x] = sum / (wide * high);
      }
    }
  }
}
/** The marks over the map: each galaxy leaning to green by how much lives round it; near ones ringed. */
export function drawLifeMap(state: CyclicalState, marks: boolean, pixels: Uint32Array, palette: Palette, env: EngineEnv): void {
  if (!LIFE.on || !marks) return;
  const { green, living, worlds, richest } = greenNow(state);
  const few = Math.max(0, 1 - living / MAP_LIFE.many);
  const ink = dye(palette, 'emerald');
  const { w, h } = env;
  const ground = env.ground ?? 0;
  const put = (x: number, y: number, light: number): void => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const was = pixels[y * w + x];
    pixels[y * w + x] = mix(was === 0 ? ground : was, ink, light);
  };
  if (sums.length < w * h) [sums, round] = [new Float32Array(w * h), new Float32Array(w * h)];
  sums.fill(0, 0, w * h);
  // (Nothing is seen in a black hole's dark, nor marked there: a galaxy falling in is counted until it is gone.)
  const darks = holesShown(state, env).filter((hole) => hole.r > 1);
  const cells = eachGalaxySeen(state, env, (dot, x, y, zoom) => {
    const much = green[dot];
    if (much < 0.5) return;
    if (darks.some((hole) => Math.hypot(x - hole.x, y - hole.y) < hole.r * MAP_LIFE.dark)) return;
    const reach = zoom > 0 ? webOvalOf(state, dot, zoom).half : 0;
    if (reach < MAP_LIFE.ring) {
      const [cx, cy] = [Math.round(x), Math.round(y)];
      if (cx >= 0 && cx < w && cy >= 0 && cy < h) sums[cy * w + cx] += much;
      return;
    }
    const r = reach + MAP_LIFE.out;
    const dots = MAP_LIFE.dots + Math.round(much / MAP_LIFE.each);
    for (let n = 0; n < dots; n += 1) put(Math.round(x + r * Math.sin((2 * Math.PI * n) / dots)), Math.round(y - r * Math.cos((2 * Math.PI * n) / dots)), MAP_LIFE.full);
  });
  const average = cells > 0 ? worlds / cells : 0;
  if (average > 0) spread(sums, round, w, h, MAP_LIFE.reach);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const much = sums[y * w + x];
    if (much === 0) continue;
    // (While there are few, one galaxy alone is as bright as any: it is the first life there is.)
    const light = Math.max(average > 0 ? markOf(round[y * w + x] / average) : MAP_LIFE.full * Math.min(1, much / Math.max(1, richest)), few * few * MAP_LIFE.full);
    if (light < MAP_LIFE.least) continue;
    put(x, y, light);
    if (few > 0.05) for (const d of [-1, 1]) {
      put(x + d, y, light * few * MAP_LIFE.arm);
      put(x, y + d, light * few * MAP_LIFE.arm);
    }
  }
}

/** One line more on a galaxy's hover. */
GALAXY_ALSO.says = (state, dot) => {
  if (!LIFE.on) return null;
  const green = greenNow(state).green[dot];
  return green < 0 ? null : green < 0.5 ? 'NO WORLD GREEN YET' : `ABOUT ${roundly(green)} GREEN WORLDS`;
};

export function lifeMapReadings(state: CyclicalState): Reading[] {
  if (!LIFE.on) return [];
  const { alight, living, worlds } = greenNow(state);
  const say = (id: string, value: number): Reading => ({ id, label: 'LIFE', value, most: Math.max(1, value), quiet: true });
  return [say(LIFE_MAP_READINGS.alight, alight), say(LIFE_MAP_READINGS.living, living), say(LIFE_MAP_READINGS.worlds, worlds)];
}
