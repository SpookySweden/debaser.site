import { CAST, drawnAt, type LifeView } from './life-cast';
import { onSkin } from './life-block';
import { DARK, FALL, MAP_AT, type Fallen } from './life-dark';
import { seenAt } from './life-look';
import { ROUND } from './life-ripples';
import { deepAt, lightAt as mapLight, lookOut, OUT, sizeOf, type Chart, type Pose } from './out-view';
import { eyeOf, LENS, type Stand, type V3 } from './web-eye';
import { ease, MIDDLE } from './web-ripples';

/**
 * THE LIFE OF THE SHAPE, the way from the whole map out to the whole. ONE CAMERA AND ONE WEB: the round whole has the map's own block in it, 96 degrees round from the centre. The drawing is a map round a place, and that place is the
 * map's middle as one leaves: there the drawing keeps angles, as the block lies, so the map's own flat camera (`out-view.ts`) and this one are the same. Once the map's edges have been left behind (`GOES.from`) the drawing's middle goes
 * round to the centre, and all that is on it with it. By `k`, how far one has rolled out, and by nothing else.
 */
export const GOES = { /** So many times the map's width: till here the map lies flat. */ from: Math.log(1.46), /** Of the way that is left: by here the middle has come to the centre. */ to: 0.93 };
/** How far out the whole hangs, map widths; and how far one has rolled when one is there. */
export const wholeSize = (minute: number): number => {
  const { round, size } = seenAt(minute);
  return (ROUND.radius * round) / (size * LENS * (9 / 16));
};
export const farAt = (per: number, w: number, h: number, minute: number): number => Math.max(GOES.from + 0.4, Math.log(wholeSize(minute) / sizeOf(per, w, h)));
/** How far the drawing's middle has gone from the map (0) to the centre (1). */
export const goneAt = (k: number, far: number): number => ease((k - GOES.from) / ((far - GOES.from) * GOES.to));

/** The camera as the map's plane has it (`Stand`: places in the block's own room), good while the map lies flat; and from there on the same, its middle the drawing's. */
export function standAt(chart: Chart, pose: Pose, far: number, w: number, h: number): Stand {
  const { k } = pose;
  const size = sizeOf(chart.per, w, h) * Math.exp(k);
  const t = ease((k / far - 0.35) / 0.65);
  const turn = pose.turn + OUT.turn * t;
  const tip = Math.max(-1.45, Math.min(1.45, pose.tip + OUT.tip * t));
  const on = 1 - goneAt(k, far);
  const to: V3 = [MIDDLE[0] + (chart.x - MIDDLE[0]) * on + pose.slide[0], MIDDLE[1] + (chart.y - MIDDLE[1]) * on + pose.slide[1], MIDDLE[2] + pose.slide[2]];
  const { ahead } = eyeOf({ at: [0, 0, 0], turn, tip, size });
  return { at: [to[0] - ahead[0] * size, to[1] - ahead[1] * size, to[2] - ahead[2] * size], turn, tip, size };
}
/** What of the web one sees from there. `side`: on which side of the map the centre lies (`sideOf`). */
export function viewAt(stand: Stand, k: number, far: number, minute: number, side: 1 | -1): LifeView {
  const gone = goneAt(k, far);
  const { ahead } = eyeOf(stand);
  const aside = [0, 1, 2].map((q) => stand.at[q] - MIDDLE[q] + ahead[q] * stand.size) as unknown as V3;
  const seen = seenAt(minute);
  // (About the turn most of all is seen and most of it moves: a fifth fewer points.)
  const share = 1 - 0.22 * ease((minute - 34) / 3) * (1 - ease((minute - 44) / 3));
  const common = { share, minute, turn: stand.turn, tip: stand.tip, per: ROUND.radius, from: stand.size, aside };
  if (gone >= 1) return common;
  // (Beside the map only a layer as thin as the map is in; then more before and behind it.)
  const look = lookOut(stand, k, null);
  const deep = deepAt(k);
  const wide = 1 + 0.6 * (1 - gone);
  const go = (a: number, b: number): number => a + (b - a) * gone;
  const about = seen.round * ROUND.radius;
  // (On the way the map's own galaxies are gone through as well, one by one: the web has somewhat fewer points for it.)
  return { ...common, share: share * (0.58 + 0.42 * gone ** 6), slide: MAP_AT * (1 - gone), way: [side, 0, 0], flat: 1 - ease(gone * 2), round: [seen.full * wide, seen.out * wide], near: go(look.near, 0.02), clear: go(look.clear, 0.04), from1: go(look.from, stand.size - about * 0.75), third: go(look.haze, about / (0.75 * CAST.haze)), light: go(0.9 * mapLight(k) * (0.4 + 0.6 * deep), 1) };
}
/** Where a place of the map's own room (as `Stand` has places) stands in that drawing, in that room's own numbers, and how far round from its middle (below 0: gone in): on it goes, round the skin, as the drawing's middle leaves the map. */
export function rider(k: number, far: number, side: 1 | -1, { minute, edge, to }: Fallen): (x: number, y: number, z: number, out: Float64Array) => void {
  const gone = goneAt(k, far);
  const slide = MAP_AT * (1 - gone);
  const flat = 1 - ease(gone * 2);
  const [ct, st] = [Math.cos(slide), Math.sin(slide)];
  const p = new Float64Array(4);
  return (x, y, z, out) => {
    onSkin(x - MIDDLE[0], y - MIDDLE[1], z - MIDDLE[2], p);
    // (After the turn it falls, as all else does; gone in, it is nowhere.)
    if (minute > DARK.from) {
      const was = Math.acos(Math.max(-1, Math.min(1, p[3])));
      const u = (was / Math.PI) * FALL.n;
      const j = Math.min(FALL.n - 1, Math.floor(u));
      const now = to[j] + (to[j + 1] - to[j]) * (u - j);
      if (now <= edge) {
        out[3] = -1;
        return;
      }
      const s = Math.sin(now) / Math.max(1e-9, Math.sin(was));
      p[0] *= s;
      p[1] *= s;
      p[2] *= s;
      p[3] = Math.cos(now);
    }
    const e = p[0] * side;
    const along = Math.max(-1, Math.min(1, p[3] * ct + e * st));
    const across = (-p[3] * st + e * ct) * side;
    const r = Math.acos(along);
    const m = r < 1e-6 ? ROUND.radius : (drawnAt(r, flat) / Math.sin(r)) * ROUND.radius;
    out[0] = MIDDLE[0] + across * m;
    out[1] = MIDDLE[1] + p[1] * m;
    out[2] = MIDDLE[2] + p[2] * m;
    out[3] = r;
  };
}
