import { SCALE } from './whole-ink';
import { comesFrom, LAW, TABLES, tablesOf } from './whole-laws';
import { betweenOf } from './whole-grains';
import type { Matter } from './whole-matter';
import { VIEW, type Eye, type Free } from './whole-view';

/**
 * THE WHOLE ROAD, HOW ONE GOES ALONG IT: in at ANY place, and out again the same way. There is one camera for all of it. It stands `far` off what it looks at, always the same number of window heights, so that going in by half is the whole scene twice as large about
 * the place one goes to: that place stays under the pointer all the way, and everything near passes by on its own side. Nothing here knows what is drawn.
 *
 * `at`: what stands in the window's middle, map widths from the body's own middle; `wide`: how many map widths the window is across there; `turn`, `tip`: from where it is seen. Pure.
 */
export type Place = readonly [number, number, number];
export type Road = { at: Place; wide: number; turn: number; tip: number };
export const ROAD = {
  /** The nearest there is matter for, as yet: among the threads (maps across the window). */
  least: 1 / 16,
  /** No place farther out than this is gone to: there the body thins out (map widths from its middle). */
  reach: 0.62,
  /** A place is looked for so many cells about the pointer, then so many; by so many steps of depth; and at most so many dots are asked. */
  about: [6, 18], steps: 48, asked: 400_000,
  /** Tipped no farther than this. */
  tip: 1.45,
} as const;

/** All of it in the window. */
export const fullOf = (w: number, free: Free): number => (w * VIEW.high) / free.high;
export function eyeOn({ at, wide, turn, tip }: Road, w: number, h: number, free: Free = { mid: h / 2, high: h }): Eye {
  const per = w / wide;
  const [cosTurn, sinTurn, cosTip, sinTip] = [Math.cos(turn), Math.sin(turn), Math.cos(tip), Math.sin(tip)];
  // (The middle of what the bars leave is not the window's own: looked at so much beside it, along the window's height.)
  const down = (h / 2 - free.mid) / per;
  return { at: [at[0] + down * sinTip * sinTurn, at[1] + down * cosTip, at[2] - down * sinTip * cosTurn], cosTurn, sinTurn, cosTip, sinTip, far: (VIEW.lens * h) / per, per };
}
/** The place that stands at a cell, `away` off. */
export function placeAt(x: number, y: number, away: number, { at, cosTurn: ct, sinTurn: st, cosTip: cp, sinTip: sp, far, per }: Eye, w: number, h: number): Place {
  const g = away / (per * far);
  const [ex, ey, d] = [(x - w / 2) * g, (y - h / 2) * g, away - far];
  const Z = d * cp - ey * sp;
  return [at[0] + ex * ct - Z * st, at[1] + ey * cp + d * sp, at[2] + ex * st + Z * ct];
}
/** Where a place stands: its cell, and how far off. */
export function seenAt([X, Y, Z0]: Place, { at, cosTurn: ct, sinTurn: st, cosTip: cp, sinTip: sp, far, per }: Eye, w: number, h: number): Place {
  const [x, y, z] = [X - at[0], Y - at[1], Z0 - at[2]];
  const Z = z * ct - x * st;
  const away = far + Z * cp + y * sp;
  const g = (per * far) / away;
  return [w / 2 + (x * ct + z * st) * g, h / 2 + (y * cp - Z * sp) * g, away];
}

/** In, or a little out, about `anchor`: it stays where it is in the window. */
export function toward(road: Road, anchor: Place, wide: number): Road {
  const s = wide / road.wide;
  return { ...road, wide, at: [0, 1, 2].map((c) => anchor[c] + (road.at[c] - anchor[c]) * s) as unknown as Place };
}
/** Out: as one came. Who went in to a place from where all of it stood (`full`) had it to the same side all the way; backwards that is a straight way to the body's middle, which one reaches as all of it is in the window again. */
export function outward(road: Road, wide: number, full: number): Road {
  const left = 1 - Math.min(1, wide / full);
  const was = 1 - Math.min(1, road.wide / full);
  const s = was <= 1e-9 ? 0 : Math.min(1, left / was);
  return { ...road, wide, at: road.at.map((v) => v * s) as unknown as Place };
}

const LIGHT = tablesOf().slice(TABLES.light, TABLES.light + 256);
const bins = new Float64Array(ROAD.steps);
const low = (v: number): number => (v << 16) >> 16;
/**
 * WHAT THE POINTER IS ON, in depth: of all the matter that lies behind those few cells, near to far, the depth where the most light comes from. Null: there is nothing there, near it or beside it.
 * (The dots themselves are asked, and far fewer of them where the window holds them all: a few thousandths of a second, once for a roll.)
 */
export function pickAt(matter: Matter, grown: number, x: number, y: number, eye: Eye, w: number, h: number): Place | null {
  const { count, home, dots, gap, step, grow } = matter;
  const { k, f } = betweenOf(grow, grown);
  const { at, cosTurn: ct, sinTurn: st, cosTip: cp, sinTip: sp, far, per } = eye;
  const scale = per * far;
  const few = Math.max(1, Math.floor(count / ROAD.asked));
  // (From just before the eye to twice as far as what one looks at, and on: by even steps of nearness.)
  const binOf = (away: number): number => Math.min(ROAD.steps - 1, Math.floor((1 - (LAW.passed * far) / away) * ROAD.steps));
  for (const about of ROAD.about) {
    bins.fill(0);
    let most = 0;
    for (let i = 0; i < count; i += few) {
      const a = (k * count + i) * 2;
      const b = a + count * 2;
      const begun = home[i];
      const X = ((begun & 255) + 0.25) * gap - 1 - at[0] + (low(dots[a]) + (low(dots[b]) - low(dots[a])) * f) * step;
      const Y = (((begun >>> 8) & 255) + 0.25) * gap - 1 - at[1] + ((dots[a] >> 16) + ((dots[b] >> 16) - (dots[a] >> 16)) * f) * step;
      const Z0 = (((begun >>> 16) & 255) + 0.25) * gap - 1 - at[2] + (low(dots[a + 1]) + (low(dots[b + 1]) - low(dots[a + 1])) * f) * step;
      const Z = Z0 * ct - X * st;
      const away = far + Z * cp + Y * sp;
      if (away <= LAW.passed * far) continue;
      const g = scale / away;
      const [dx, dy] = [w / 2 + (X * ct + Z0 * st) * g - x, h / 2 + (Y * cp - Z * sp) * g - y];
      const off = dx * dx + dy * dy;
      if (off > about * about) continue;
      const light = LIGHT[(dots[a + 1] >>> 16) & 255] * comesFrom(away, far) * (1 - off / (about * about)) * (g / SCALE.per) ** 2;
      bins[binOf(away)] += light;
      most += light;
    }
    if (most <= 0) continue;
    let [best, at0] = [0, 0];
    for (let n = 0; n < ROAD.steps; n += 1) {
      const sum = bins[n] * 2 + (bins[n - 1] ?? 0) + (bins[n + 1] ?? 0);
      if (sum > best) [best, at0] = [sum, n];
    }
    const away = (LAW.passed * far) / (1 - (at0 + 0.5) / ROAD.steps);
    const place = placeAt(x, y, away, eye, w, h);
    const out = Math.hypot(...place);
    return out <= ROAD.reach ? place : (place.map((v) => (v * ROAD.reach) / out) as unknown as Place);
  }
  return null;
}
