import { greenAbout, roundly, type GalaxyKind } from '../../life/galaxies';
import { dye, mix, type EngineEnv, type Palette, type Reading } from '../engine';
import { yearsAt } from './cosmology';
import { fateAt, fateOf, newFate } from './fate';
import { LIFE, LIFE_MAP_READINGS } from './life-switch';
import { KIND_IDS, patchIndexOf, placesOf } from './places';
import { eachGalaxySeen, GALAXY_ALSO, lifeDotOf, webOvalOf, type CyclicalState } from './sim';

/**
 * LIFE OVER THE WHOLE MAP (`?life=1`): which galaxies bear it, about how much, and since when, by `life/galaxies.ts` from each galaxy's own kind and the moment it lights. So the map goes green as its galaxies light, thread by thread, and dark again as they
 * are swallowed. The marks are a map's, as those over a galaxy are (`life-live.ts`), and the same key puts them away.
 */
type Lives = { readonly kind: Uint8Array; readonly lit: Float64Array; readonly end: Float32Array; readonly starts: Float32Array; green: Float32Array; at: number; alight: number; living: number; worlds: number };
const LIVES = new WeakMap<object, Lives>();
/** What the map knows of its galaxies' lives: worked out once a cycle. */
function livesOf(state: CyclicalState): Lives {
  const { cycle } = state;
  const known = LIVES.get(cycle);
  if (known !== undefined) return known;
  const q = cycle.matter;
  const places = placesOf(cycle);
  const made: Lives = { kind: new Uint8Array(q.n), lit: new Float64Array(q.n), end: new Float32Array(q.n), starts: new Float32Array(q.n), green: new Float32Array(q.n), at: Number.NaN, alight: 0, living: 0, worlds: 0 };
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
  lives.alight = lives.living = lives.worlds = 0;
  for (let i = 0; i < lives.kind.length; i += 1) {
    const alight = f >= lives.starts[i] && f < lives.end[i] && matterIn[i] !== 1;
    const green = alight ? greenAbout(KIND_IDS[lives.kind[i]] as GalaxyKind, years - lives.lit[i]) : -1;
    lives.green[i] = green;
    if (!alight) continue;
    lives.alight += 1;
    if (green < 0.5) continue;
    lives.living += 1;
    lives.worlds += green;
  }
  return lives;
}

/**
 * How strong a mark is for so many green worlds: from `faint` to `full`, which it is at `most` and over. While life is in few galaxies each mark has arms too, `arm` of it, shorter of light the more there are and gone at `many`: the first ones are
 * found, and a full map is not painted over. A galaxy near enough to have a shape (its half `ring` cells) wears a ring: `least` dots, and one more for every `each` of its green worlds.
 */
export const MAP_LIFE = { most: 150, faint: 0.55, full: 0.95, arm: 0.75, many: 5000, ring: 2, least: 4, each: 12, out: 3 } as const;

/** The marks over the map: a galaxy's own cell leaning to green by how much lives there; near ones ringed. */
export function drawLifeMap(state: CyclicalState, marks: boolean, pixels: Uint32Array, palette: Palette, env: EngineEnv): void {
  if (!LIFE.on || !marks) return;
  const { green, living } = greenNow(state);
  const arm = MAP_LIFE.arm * Math.max(0, 1 - living / MAP_LIFE.many);
  const ink = dye(palette, 'emerald');
  const { w, h } = env;
  const ground = env.ground ?? 0;
  const put = (x: number, y: number, light: number): void => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const was = pixels[y * w + x];
    pixels[y * w + x] = mix(was === 0 ? ground : was, ink, light);
  };
  eachGalaxySeen(state, env, (dot, x, y, zoom) => {
    const much = green[dot];
    if (much < 0.5) return;
    const light = MAP_LIFE.faint + (MAP_LIFE.full - MAP_LIFE.faint) * Math.min(1, much / MAP_LIFE.most);
    const reach = zoom > 0 ? webOvalOf(state, dot, zoom).half : 0;
    if (reach < MAP_LIFE.ring) {
      const [cx, cy] = [Math.round(x), Math.round(y)];
      put(cx, cy, light);
      if (arm > 0.05) for (const d of [-1, 1]) {
        put(cx + d, cy, light * arm);
        put(cx, cy + d, light * arm);
      }
      return;
    }
    const r = reach + MAP_LIFE.out;
    const dots = MAP_LIFE.least + Math.round(much / MAP_LIFE.each);
    for (let n = 0; n < dots; n += 1) put(Math.round(x + r * Math.sin((2 * Math.PI * n) / dots)), Math.round(y - r * Math.cos((2 * Math.PI * n) / dots)), MAP_LIFE.full);
  });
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
