/**
 * WHAT A SHRUNKEN SEA LEFT (docs/lanes/seas-that-shrink/): which ground lies on the floor of a sea that fell (`seas.ts`), told in the dried sea's own words (`dry.ts` `LAID`, `layAt`:
 * mud and its cracks, salt and its ridges, the pink and the red). One number decides, how deep the sea was at a place before it fell, seen broadly, so no speck of one ground lies in
 * another. How much water is left decides what lies round it: a third or more, blue still, with a thin pale rim; to a tenth, brine with a white one; less, salt, and life in it.
 *
 * `biome.ts` asks it before its own table, `tiles.ts` adds the relief it leaves. (It reads `planet.ts` only inside a function: they load in a ring.)
 */
import { sampleBefore, OUT, type World } from '../planet';
import { LAID, RELIEF_LAID, layAt, type LaidKind } from './dry';
import { EACH, FALLEN, IS, LIP, fallAt } from './seas';

export type LeftKind = LaidKind | 'CRACK' | 'SILT' | 'BRINE' | 'BRINE_DEEP' | 'COLD_DESERT';
const smooth = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Whether the last place asked is a dried floor (tiles.ts: its relief is in `RELIEF_LAID`, no dunes blow over it, and its height is never under the water's). */
export const LEFT = { floor: false };

/** How broadly the old depth is seen (radians); of a sea that fell by little, more broadly: the world's coasts wander up and down by half as much as that, and its floor was all crumbs of mud and salt. */
const BROAD = 0.006;
const BROADEST = 0.022;
const broadOf = (fell: number): number => BROAD + (BROADEST - BROAD) * smooth(0.3, 0.12, fell);
/** No floor lies higher than this. */
const FLOOR_MOST = 0.02;
/** Brine with less of its water than this is dark; and under this depth, too. */
const BRINE_FROM = 3;
const SALT_FROM = 10;
const BRINE_DARK = 0.07;
/** Near the last water its rims go by the water's own line, not by the broad depth: by so much of the way down at the most. */
const AS_IT_LIES = 0.12;
/** The mud has settled finer and darker from this much of its way down: the one old waterline seen from afar. */
const SILT_FROM = 0.5;

/** How thick the mud is, 0 to 1, by how much of the way from the old shore to the salt. */
const mudOf = (q: number): number => (q <= 0 ? 0 : q >= 1 ? 1 : q * Math.sqrt(q));

/** The kind of ground at a place whose height is `h` now, looked at `fp` radians fine, warmed to `heat` degrees; null: no dried floor nor brine, but whatever else is there. */
export function leftAt(w: World, x: number, y: number, z: number, h: number, fp: number, heat: number): LeftKind | null {
  LEFT.floor = false;
  const { seas } = w;
  if (seas === undefined || h > FLOOR_MOST || !fallAt(seas, x, y, z, true) || FALLEN[1] < 0.5 || FALLEN[10] < 0) return null;
  const o = FALLEN[10] * EACH;
  const { each } = seas;
  const l = FALLEN[0];
  if (each[o + IS.FELL] <= 0) return null;
  const less = each[o + IS.LESS];
  if (h < 0 && each[o + IS.GONE] === 0) return less < BRINE_FROM || heat < 0 ? null : h < -BRINE_DARK ? 'BRINE_DEEP' : 'BRINE';
  const [lx, ly, lz] = [FALLEN[3], FALLEN[4], FALLEN[5]];
  const broad = broadOf(each[o + IS.FELL]);
  const d = -sampleBefore(w, x, y, z, fp > broad ? fp : broad, true);
  if (d <= 0) return null;
  LEFT.floor = true;
  RELIEF_LAID.fill(0);
  if (heat < 0) return 'COLD_DESERT';
  const salt = each[o + IS.SALT];
  const [dx, dy, dz] = [-OUT[1], -OUT[2], -OUT[3]];
  let q = d / l;
  if (each[o + IS.GONE] === 0) {
    const lies = Math.min(1, Math.max(0, 1 - h / LIP));
    const by = Math.max(-AS_IT_LIES, Math.min(AS_IT_LIES, lies - q));
    q = Math.min(0.9999, q + by * smooth(0.6, 0.9, q > lies ? q : lies));
  }
  // (Of a sea that is gone nothing lies past the salt.)
  const span = each[o + IS.GONE] === 1 ? 3 * Math.max(0.2, each[o + IS.DEEP] / l - salt) : 1 - salt;
  LAID.way = (q - salt) / span;
  LAID.waySlope[0] = (dx - q * lx) / l / span;
  LAID.waySlope[1] = (dy - q * ly) / l / span;
  LAID.waySlope[2] = (dz - q * lz) / l / span;
  LAID.mud = mudOf(q / salt);
  const byMud = q < salt ? (1.5 * Math.sqrt(q / salt)) / (salt * l) : 0;
  LAID.mudSlope[0] = byMud * dx;
  LAID.mudSlope[1] = byMud * dy;
  LAID.mudSlope[2] = byMud * dz;
  const steep = Math.max(0.05, Math.sqrt(dx * dx + dy * dy + dz * dz));
  LAID.shore = d / steep;
  LAID.shoreSlope[0] = dx / steep;
  LAID.shoreSlope[1] = dy / steep;
  LAID.shoreSlope[2] = dz / steep;
  LAID.deep = 0;
  LAID.salty = less >= SALT_FROM;
  LAID.thin = true;
  const silt = q > salt * SILT_FROM;
  const kind = layAt(w, x, y, z, fp, (cx, cy, cz) => {
    if (!fallAt(seas, cx, cy, cz, false) || FALLEN[10] < 0) return 0;
    const [fell, own] = [FALLEN[0], FALLEN[10] * EACH];
    return mudOf(-sampleBefore(w, cx, cy, cz, broadOf(each[own + IS.FELL]), false) / Math.max(1e-6, fell * each[own + IS.SALT]));
  });
  LAID.salty = true;
  LAID.thin = false;
  // (Dried mud has cracks a little darker than itself where they are only just wide enough to be seen.)
  return kind === 'MUD' ? (silt ? 'SILT' : 'MUD') : kind === 'RUST' || (kind === 'DUNES' && silt) ? 'CRACK' : kind === 'DUNES' ? 'SILT' : kind;
}
