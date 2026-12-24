import { seeded } from '../starfieldplus/universe';
import { darkOrHole } from './block-dark';
import { D, foldsOf, newRails3, P3, railAt, webAt3, type Fields, type Rails3 } from './block-fields';
import { fallTo, HALF_CUT, type BlockLife } from './block-life';
import { STILL_FROM, universeTime } from './cycle';
import { BY_EDGE, BY_HOLE } from './drawing-in';
import { carriedAt, CYCLICAL_SEED, FALL, gentleFrom, H, hash, LAST_SWALLOW, movesAt, nearsOf, patchRailsOf, stateAt, W, type Cycle, type HolePlaces } from './rails';

/**
 * CYCLICAL OMEGA's block (`block.ts`), its dust: what the dark web's threads are laid from (`darkmatter.ts`), by the same roads as the
 * galaxies and taken by the same holes and the same edge, as `rails.ts` has the map's own dust. The map's stands at the first cut, thinned
 * to be as thick on the ground as the block's.
 */

/** Columns, rows, layers: about 44,000 to a cut. */
export const DUST = { cols: 128, rows: 64, layers: 64 };
/** How early a hole may take dust at all (`rails.ts` `makeCycle`). */
const DUST_FROM = 0.6;

const near = (d: number, span: number): number => d - span * Math.round(d / span);
const wrapped = (v: number, span: number): number => v - span * Math.floor(v / span);

export type BlockDust = {
  count: number;
  rails: Rails3;
  owner: Int16Array;
  swallow: Float32Array;
  by: Uint8Array;
  /** The growth from which each is on a thread (it has folded two ways). */
  thread: Float32Array;
  /** The map's own that are counted: which, and how deep each stands. */
  map: Int32Array;
  depth: Float32Array;
};

export function makeDust(cycle: Cycle & HolePlaces, fields: Fields, life: BlockLife): BlockDust {
  const { u, n, goo } = cycle;
  const { cols, rows, layers } = DUST;
  const all = cols * rows * layers;
  const rails = newRails3(all);
  const owner = new Int16Array(all);
  const swallow = new Float32Array(all);
  const by = new Uint8Array(all);
  const thread = new Float32Array(all);
  const random = seeded(hash(CYCLICAL_SEED, 64, u, n));
  const { holes, spacing } = life;
  const { drawn } = patchRailsOf(cycle);
  const many = holes.length;
  const whole = movesAt(n, STILL_FROM);
  const ends = carriedAt(n, STILL_FROM);
  const nears = nearsOf(n);
  const hx = Float64Array.from(holes, (hole) => wrapped(hole.x + whole * hole.px, W));
  const hy = Float64Array.from(holes, (hole) => wrapped(hole.y + whole * hole.py, H));
  const hz = Float64Array.from(holes, (hole) => wrapped(hole.z + whole * hole.pz, D));
  const pulls = Float64Array.from(holes, (hole) => hole.pull);
  let count = 0;
  for (let l = 0; l < layers; l += 1) {
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const z = ((l + 0.5 - layers / 2 + 0.9 * (random() - 0.5)) / layers) * D;
        const x = ((c + 0.5 + 0.9 * (random() - 0.5)) / cols) * W;
        const y = ((r + 0.5 + 0.9 * (random() - 0.5)) / rows) * H;
        const luck = random();
        // (The first cut's own dust is the map's.)
        if (Math.abs(z) < HALF_CUT) continue;
        const i = count;
        railAt(fields, rails, i, x, y, z);
        thread[i] = foldsOf(rails, i)[1];
        webAt3(rails, i, ends);
        const [px, py, pz] = [wrapped(P3[0], W), wrapped(P3[1], H), wrapped(P3[2], D)];
        let [best, most, away] = [0, -1, 0];
        for (let k = 0; k < many; k += 1) {
          let dx = Math.abs(hx[k] - px);
          let dy = Math.abs(hy[k] - py);
          let dz = Math.abs(hz[k] - pz);
          if (dx > W / 2) dx = W - dx;
          if (dy > H / 2) dy = H - dy;
          if (dz > D / 2) dz = D - dz;
          const d2 = dx * dx + dy * dy + dz * dz;
          const pull = pulls[k] / (d2 + 1e-5);
          if (pull > most) [most, best, away] = [pull, k, d2];
        }
        owner[i] = best;
        const distance = Math.sqrt(away);
        const start = Math.max(DUST_FROM, holes[best].fall + FALL);
        const share = Math.min(1, 0.1 + 0.9 * Math.pow(Math.min(1, distance / spacing), nears) * (0.75 + 0.25 * luck));
        if (drawn === null) swallow[i] = start + (LAST_SWALLOW - start) * share;
        else [swallow[i], by[i]] = darkOrHole(drawn, holes[best].joins, px, py, near(pz, D), distance, start, share);
        count += 1;
      }
    }
  }
  // The map's own: as many as a slab of the block that thick would hold.
  const keep = (all * ((2 * HALF_CUT) / D)) / goo.n;
  const map: number[] = [];
  const depth: number[] = [];
  for (let i = 0; i < goo.n; i += 1) {
    const luck = hash(u, n, i, 71) / 4294967296;
    if (luck >= keep) continue;
    map.push(i);
    depth.push((hash(u, n, i, 72) / 4294967296 - 0.5) * 2 * HALF_CUT);
  }
  return { count, rails, owner, swallow, by, thread, map: Int32Array.from(map), depth: Float32Array.from(depth) };
}

/**
 * The dust at a moment: where each grain is (z from -D/2 to D/2), whose hole it goes to, when it is taken and by what, and whether it is on a
 * thread by now; `id`: its number, the same at every moment. Only the grains still there. (`fallen` false: the block's own falling into a hole
 * are told where they fall from.)
 */
export type DustPlaces = { count: number; id: Int32Array; x: Float32Array; y: Float32Array; z: Float32Array; owner: Int16Array; swallow: Float32Array; by: Uint8Array; thread: Uint8Array };

export function dustAt(cycle: Cycle & HolePlaces, life: BlockLife, dust: BlockDust, f: number, fallen = true): DustPlaces {
  const t = universeTime(f);
  const g = movesAt(life.n, t);
  const gg = carriedAt(life.n, t);
  const gentle = gentleFrom(life.n);
  const { rails, swallow, owner, by, thread, map, depth } = dust;
  const all = dust.count + map.length;
  const out: DustPlaces = { count: 0, id: new Int32Array(all), x: new Float32Array(all), y: new Float32Array(all), z: new Float32Array(all), owner: new Int16Array(all), swallow: new Float32Array(all), by: new Uint8Array(all), thread: new Uint8Array(all) };
  let k = 0;
  const put = (id: number, x: number, y: number, z: number, whose: number, date: number, how: number, on: boolean): void => {
    out.id[k] = id;
    out.x[k] = wrapped(x, W);
    out.y[k] = wrapped(y, H);
    out.z[k] = near(z, D);
    out.owner[k] = whose;
    out.swallow[k] = date;
    out.by[k] = how;
    out.thread[k] = on ? 1 : 0;
    k += 1;
  };
  for (let i = 0; i < dust.count; i += 1) {
    const left = swallow[i] - t;
    if (left <= 0) continue;
    webAt3(rails, i, gg);
    if (fallen && left < FALL && by[i] !== BY_EDGE) fallTo(life.holes[owner[i]], g, left);
    put(i, P3[0], P3[1], P3[2], owner[i], swallow[i], by[i], gg >= thread[i]);
  }
  // (The map's, where the map has it: at the first cut.)
  const own = stateAt(cycle, Math.min(f, STILL_FROM));
  for (let j = 0; j < map.length; j += 1) {
    const i = map[j];
    if (own.gooIn[i] === 1) continue;
    put(dust.count + j, own.gooX[i], own.gooY[i], depth[j], cycle.gooOwner[i], cycle.gooSwallow[i], cycle.gooBy[i] === BY_EDGE ? BY_EDGE : BY_HOLE, gg >= cycle.goo.d2[i] || (gentle && cycle.goo.d2[i] === Infinity && gg >= cycle.goo.d1[i]));
  }
  out.count = k;
  return out;
}

