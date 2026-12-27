/**
 * THE NEAR WAYS, 4: ONE COLOUR, NEAR AND FAR. A world too far off to show its land is a dot of the mean of that land, as it will be seen close by: the terrain draws it, small, out of sight, once, and that mean is kept. There is no
 * second rule for the far one: `true-colour.ts` had one, and in one roll an ice world went from violet to green.
 *
 * Made for the worlds of the system one is in, one after another, a little a picture (a world's land is some hundred milliseconds' work: `terrain/globe.ts` makes it in slices), the one gone to first; and it comes in evenly.
 */
import { mix, pixel } from '../engine';
import { LAND } from '../fly-the-land';
import { LOOK } from './edits';
import { type GlobeView, terrainDraw, terrainWorld } from './terrain';
import type { StarState } from './state';

/** So many cells across its radius the hidden disc is; from so many sides it is looked at (a world turns, and its sides differ), after so many drawings of each, in which its land comes. */
const DISC = { r: 9, sides: 3, looks: 4 };
const SIDE = DISC.r * 2 + 6;
type Sum = [number, number, number, number];
/** It comes in, in so many pictures. */
const COMES = 45;
/** The world followed goes on being looked at, so often (pictures), as it stands and is lit now: it turns, and its sides differ. Its ink goes after that by so much a picture. */
const AGAIN = 10;
const AFTER = 0.06;
/** How a world is turned and lit. */
export type Pose = Pick<GlobeView, 'lx' | 'ly' | 'lz' | 'spin' | 'tilt' | 'frame'>;
type Known = { look: number; ink: number; /** The same, unrounded, and what it is on its way to. */ at: [number, number, number]; to: [number, number, number]; again: number; part: number; looks: number; sum: Sum; none: boolean };
const KNOWN = new WeakMap<StarState, Map<number, Known>>();
const cells = new Uint32Array(SIDE * SIDE);

/** A WORLD FROM AFAR: with FLY THE LAND's key, a world whose land it draws is a point of its own small ball's mean, as it stands now (null: another world's, or no key). */
const landInk = (state: StarState, k: number, p: number): number | null => (LAND.hand === null ? null : LAND.hand.ink(state.terrain.worlds.get(`${k}:${p}:-1`)));
/** A world's ink from afar: the mean of its near disc as far as that is known (`was`: what it wore). */
export function ownInk(state: StarState, k: number, p: number, was: number): number {
  const land = landInk(state, k, p); if (land !== null) return land;
  const known = KNOWN.get(state)?.get(k * 16 + p);
  return known === undefined || known.part <= 0 ? was : known.part >= 1 ? known.ink : mix(was, known.ink, known.part);
}
/** How much of a world's ink from afar is its own mean (its sun's colour is in that already). */
export const ownPart = (state: StarState, k: number, p: number): number => landInk(state, k, p) !== null ? 1 : KNOWN.get(state)?.get(k * 16 + p)?.part ?? 0;

/** A picture's share of it, for the system one is in. `first`: the world followed (-1: its sun). `resting`: nothing moves, so the others may be made too. `view`: what the terrain is drawn with there. `still`: at once. */
export function learnInks(state: StarState, k: number, first: number, resting: boolean, still: boolean, view: (p: number) => Omit<GlobeView, 'cx' | 'cy' | 'r' | 'away' | keyof Pose>, posed: (p: number) => Pose | null): void {
  const { planets } = state.systems[k];
  let all = KNOWN.get(state);
  if (all === undefined) KNOWN.set(state, (all = new Map()));
  for (const p of planets.keys()) { const one = all.get(k * 16 + p); if (one !== undefined && one.looks >= DISC.sides * DISC.looks && one.part < 1) one.part = still ? 1 : Math.min(1, one.part + 1 / COMES); }
  const wants = (p: number): boolean => { const one = all.get(k * 16 + p); return planets[p] !== undefined && planets[p].gone !== true && (one === undefined || one.look !== LOOK.version || (!one.none && one.looks < DISC.sides * DISC.looks)); };
  const mine = first < 0 ? undefined : all.get(k * 16 + first);
  if (mine !== undefined && mine.part > 0 && mine.look === LOOK.version) {
    const world = still || (mine.again += 1) % AGAIN === 0 ? terrainWorld(state.terrain, state.systems, k, first) : null, pose = world === null ? null : posed(first);
    if (world !== null && pose !== null) {
      look(state, world, view(first), pose);
      const sum: Sum = [0, 0, 0, 0];
      dayOf(pose, sum);
      if (sum[3] > 12) mine.to = [sum[0] / sum[3], sum[1] / sum[3], sum[2] / sum[3]];
    }
    for (let c = 0; c < 3; c += 1) mine.at[c] += (mine.to[c] - mine.at[c]) * (still ? 1 : AFTER);
    mine.ink = pixel(Math.round(mine.at[0]), Math.round(mine.at[1]), Math.round(mine.at[2]));
  }
  // (WORLDS LET GO: nor any other while the one followed is being made again: one is made at a time.)
  const p = first >= 0 && wants(first) ? first : resting && !(first >= 0 && state.terrain.gone?.has(`${k}:${first}:-1`)) ? [...planets.keys()].find(wants) ?? -1 : -1;
  state.terrain.learns = p < 0 ? undefined : `${k}:${p}:-1`;
  if (p < 0) return;
  let known = all.get(k * 16 + p);
  if (known === undefined || known.look !== LOOK.version) all.set(k * 16 + p, (known = { look: LOOK.version, ink: known?.ink ?? 0, at: [0, 0, 0], to: [0, 0, 0], again: 0, part: 0, looks: 0, sum: [0, 0, 0, 0], none: false }));
  const world = terrainWorld(state.terrain, state.systems, k, p);
  if (world === null) {
    // (Not made yet; or one the terrain does not draw, a giant: its bands keep the ink they have.)
    if (state.terrain.worlds.has(`${k}:${p}:-1`)) known.none = true;
    return;
  }
  const side = Math.floor(known.looks / DISC.looks);
  // (Lit as it is come to: its sun behind one, and off to a side.)
  const pose = { lx: 0.55, ly: -0.12, lz: -0.826, spin: (side * Math.PI * 2) / DISC.sides, tilt: 0 };
  look(state, world, view(p), pose);
  known.looks += 1;
  if (known.looks % DISC.looks !== 0) return;
  dayOf(pose, known.sum);
  if (known.looks < DISC.sides * DISC.looks) return;
  const [r, g, b, many] = known.sum;
  known.at = [r / many, g / many, b / many];
  known.to = [...known.at];
  known.ink = pixel(Math.round(r / many), Math.round(g / many), Math.round(b / many));
  known.part = still ? 1 : 0.001;
}
/** A world drawn small, out of sight. */
function look(state: StarState, world: NonNullable<ReturnType<typeof terrainWorld>>, view: Omit<GlobeView, 'cx' | 'cy' | 'r' | 'away' | keyof Pose>, pose: Pose): void {
  cells.fill(0);
  terrainDraw(state.terrain, world, cells, SIDE, SIDE, { ...view, ...pose, cx: SIDE / 2, cy: SIDE / 2, r: DISC.r, away: 60 });
}
/** What of it the day is on, added up. */
function dayOf({ lx, ly, lz }: Pose, sum: Sum): void {
  for (let y = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1) {
    const [u, v] = [(x + 0.5 - SIDE / 2) / DISC.r, (y + 0.5 - SIDE / 2) / DISC.r], rest = 1 - u * u - v * v;
    if (rest < 0.05 || u * lx + v * ly - Math.sqrt(rest) * lz < 0.13) continue;
    const c = cells[y * SIDE + x];
    sum[0] += c & 255; sum[1] += (c >>> 8) & 255; sum[2] += (c >>> 16) & 255; sum[3] += 1;
  }
}
