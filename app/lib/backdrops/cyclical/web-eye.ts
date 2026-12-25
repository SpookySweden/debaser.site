import { nearest } from './web-cloth';
import { PLACES, RANKS } from './web-points';
import { eyeAt, PAINT, WORTH, type Eye, type Look, type Shown } from './web-paint';
import { ease, MIDDLE, SIDE } from './web-ripples';

/**
 * THE WEB IN DEPTH, the hand and the eye. TWO LAWS: letting go changes nothing; and what one took hold of stands still on the screen while everything
 * goes round it, and it never tips sideways. Both are so by the way the eye is moved: about the place held, never about a middle of its own.
 */
export type V3 = readonly [number, number, number];
export type Stand = {
  at: V3;
  /** Turned about the upright, and tipped over it (radians). It never leans. */
  turn: number;
  tip: number;
  /** How large a piece one looks at: the distance, in map widths, at which the picture is `2 * LENS` of it wide. Only the wheel changes it. */
  size: number;
  /** Another lens than the window's own: the map's (`under-pane.ts`). */
  lens?: number;
};
export const LENS = 0.42;
/** `LENS` is for a window of 16 by 9. Another shows as much from top to foot and more or less at its sides: so the shape fills the same part of the height in every window. (One taller than it is wide: the shape still has room.) */
export const lensFor = (w: number, h: number): number => LENS * Math.max(0.62, (w * 9) / (h * 16));
/** `far`: the shape. `web`: it fills the screen. `room`: from here in one is in it. `least`: here the glow has thinned and the way in ends. (THE NEXT LANE TAKES OVER THE EYE HERE: where `size` comes to `least`, at `inAtLast` below, the flight to one galaxy begins.) */
export const SIZES = { far: 3.5, web: 1.25, room: 0.75, least: 0.24 };
/** Whether one has gone in as far as this web goes (`least`: as far as it is there by now, `web-near.ts`): the one place where the way on, to a galaxy, begins. */
export const inAtLast = (s: Stand, least = SIZES.least): boolean => s.size <= least * 1.0001;
const TIP = 1.45;
/** The map's own piece: how far it reaches from its middle (map widths). */
const PIECE = [0.49, 0.24, 0.24];

export const eyeOf = (s: Stand, w = 16, h = 9): Eye => {
  const e = eyeAt([0, 0, 0], 0, s.turn, s.tip, s.lens ?? lensFor(w, h));
  return { ...e, at: s.at };
};
/** The shape, from without: its middle in the middle. */
export function atShape(middle: V3, turn: number, tip: number): Stand {
  const { ahead } = eyeAt([0, 0, 0], 0, turn, tip, LENS);
  return { at: [middle[0] - ahead[0] * SIZES.far, middle[1] - ahead[1] * SIZES.far, middle[2] - ahead[2] * SIZES.far], turn, tip, size: SIZES.far };
}
/** How it is seen from there: all of it goes by `size` alone, so nothing changes but by the wheel. (`open`: how far the shape's own end is let go of; the way out has its own, `out-view.ts`.) */
export function lookOf(s: Stand, cut: Look['cut'] = null, middle: V3 | null = null, open = 1 - ease((s.size - 0.95) / 1.55)): Look {
  const { ahead } = eyeOf(s);
  const reach = 0.95 * (SIDE / 2);
  const from = (0.65 + 0.18 * (1 - open)) * s.size;
  const at = [0, 1, 2].map((q) => s.at[q] + ahead[q] * s.size);
  return {
    // (While it is still a shape the box is unrolled about the shape's own middle (`middle`), and only little by little about what one looks at: else its far side would come in again beside it.)
    about: at.map((v, q) => (middle === null ? v : v + nearest(middle[q] - v) * (1 - open))) as unknown as V3,
    open,
    near: 0.22 * s.size,
    clear: 0.62 * s.size,
    // (Cut open, all there is to see is seen.)
    cap: cut === null ? PAINT.cap + (8 - PAINT.cap) * open : 8,
    from,
    // (Nothing is seen from farther than the box reaches: its sides never show.)
    // (The shape falls off by itself; its far side is dimmer and bluer, and what lies deep in it a glow. Cut open, all is plain.)
    haze: (s.size + reach - from) / 3 * open + (cut === null ? 1.2 : 3) * (1 - open),
    cut,
  };
}

/** Nearer to `to` (`by` under 1) or farther from it: it stays where it is on the screen. Out at the last the shape's middle comes to the middle. */
export function zoomed(s: Stand, to: V3, by: number, middle: V3, least = SIZES.least): { stand: Stand; /** The place gone to from here on: another, if the way bent. */ to: V3 } {
  let on = to;
  const size = Math.max(least, Math.min(SIZES.far, s.size * by));
  const k = size / s.size;
  let at: V3 = [to[0] + (s.at[0] - to[0]) * k, to[1] + (s.at[1] - to[1]) * k, to[2] + (s.at[2] - to[2]) * k];
  if (k < 1) {
    // (Only the map's own piece is fine enough to stand in. Pointed at a place beside it, the way in bends to its nearest place, little by little: from the web that fills the screen on, and wholly by the room.)
    const near = (v: number): number => ease(Math.log((SIZES.web * 1.25) / v) / Math.log((SIZES.web * 1.25) / SIZES.room));
    const left = 1 - near(s.size);
    const part = left <= 1e-6 ? 1 : 1 - (1 - near(size)) / left;
    const way = [0, 1, 2].map((q) => {
      const off = nearest(to[q] - MIDDLE[q]);
      return (Math.max(-PIECE[q], Math.min(PIECE[q], off)) - off) * part;
    });
    // (And never by a leap.)
    const long = Math.sqrt(way[0] * way[0] + way[1] * way[1] + way[2] * way[2]);
    const by1 = long > 0 ? Math.min(1, (0.04 * size) / long) : 0;
    at = [0, 1, 2].map((q) => at[q] + way[q] * by1) as unknown as V3;
    on = [0, 1, 2].map((q) => to[q] + way[q] * by1) as unknown as V3;
  }
  if (k > 1) {
    const whole = (v: number): number => ease(Math.log(v / SIZES.web) / Math.log(SIZES.far / SIZES.web));
    const left = 1 - whole(s.size);
    const part = left <= 1e-6 ? 1 : 1 - (1 - whole(size)) / left;
    const home = atShape(middle, s.turn, s.tip).at;
    const { ahead } = eyeOf(s);
    const back = SIZES.far - size;
    at = [0, 1, 2].map((q) => at[q] + nearest(home[q] + ahead[q] * back - at[q]) * part) as unknown as V3;
  }
  return { stand: { ...s, at, size }, to: on };
}
/** What one steers at comes into the full light: `size` goes over, a little a step, to how far off `to` is. The eye stands where it stood, and nothing moves on the screen. */
export function focused(s: Stand, to: V3, least: number): Stand {
  const { ahead } = eyeOf(s);
  const far = [0, 1, 2].reduce((sum, q) => sum + nearest(to[q] - s.at[q]) * ahead[q], 0);
  if (far <= 0) return s;
  const by = Math.max(-0.02, Math.min(0.02, 0.12 * Math.log(far / s.size)));
  return { ...s, size: Math.max(least, Math.min(SIZES.room, s.size * Math.exp(by))) };
}
/** Turned about `held`, which does not move on the screen. */
export function turned(s: Stand, held: V3, dTurn: number, dTip: number): Stand {
  const e = eyeOf(s);
  const d = [held[0] - s.at[0], held[1] - s.at[1], held[2] - s.at[2]];
  const in3 = [e.right, e.down, e.ahead].map((w) => w[0] * d[0] + w[1] * d[1] + w[2] * d[2]);
  const next: Stand = { ...s, turn: s.turn + dTurn, tip: Math.max(-TIP, Math.min(TIP, s.tip + dTip)) };
  const f = eyeOf(next);
  return { ...next, at: [0, 1, 2].map((q) => held[q] - f.right[q] * in3[0] - f.down[q] * in3[1] - f.ahead[q] * in3[2]) as unknown as V3 };
}

/** The place under a spot of the picture (cells): where along that line of sight most of the web lies near before far; with nothing there, as far as one looks. */
export function pointed(shown: readonly Shown[], s: Stand, x: number, y: number, w: number, h: number, look: Look = lookOf(s)): V3 {
  const e = eyeOf(s, w, h);
  const u = ((x - w / 2) / (w / 2)) * e.lens;
  const v = ((y - h / 2) / (w / 2)) * e.lens;
  const way = [0, 1, 2].map((q) => e.ahead[q] + e.right[q] * u + e.down[q] * v);
  const steps = 96;
  const least = Math.max(0.03, look.near);
  const most = look.from + 2.5 * look.haze;
  const much = new Float64Array(steps);
  const spread = (5 / (w / 2)) * e.lens;
  for (const { grains: g, level, late, runs = 0 } of shown) {
    if (late || (level === 1 && s.size > 1.5)) continue;
    const half = g.brick / 2;
    for (let b = 0; b < g.held.length; b += 1) {
      const c = [0, 1, 2].map((q) => nearest(g.box[b * 3 + q] + half - look.about[q]) + look.about[q] - s.at[q]);
      const d = c[0] * e.ahead[0] + c[1] * e.ahead[1] + c[2] * e.ahead[2];
      if (d < least - half || d > most) continue;
      const off = Math.hypot(c[0] - way[0] * d, c[1] - way[1] * d, c[2] - way[2] * d);
      if (off > half * 1.8 + spread * d + runs * (g.far ?? 0)) continue;
      for (let i = g.first[b * RANKS]; i < g.first[(b + 1) * RANKS]; i += 1) {
        const at = g.at[i];
        const go = g.go === undefined ? 0 : g.go[i];
        const p = [(at & 1023) / PLACES, ((at >>> 10) & 1023) / PLACES, (at >>> 20) / PLACES].map((t, q) => c[q] - half + (g.go === undefined ? t : t + (runs * (((go >>> (q * 10)) & 1023) - 512)) / 128) * g.brick);
        const z = p[0] * e.ahead[0] + p[1] * e.ahead[1] + p[2] * e.ahead[2];
        if (z < least || z >= most) continue;
        const far = Math.hypot(p[0] - way[0] * z, p[1] - way[1] * z, p[2] - way[2] * z);
        if (far > spread * z) continue;
        much[Math.floor((steps * Math.log(z / least)) / Math.log(most / least))] += (WORTH[g.much[i]] / (z * z)) * Math.exp(-Math.max(0, z - look.from) / look.haze);
      }
    }
  }
  let best = -1;
  let top = 0;
  for (let i = 0; i < steps; i += 1) {
    const near = (much[i - 1] ?? 0) + much[i] + (much[i + 1] ?? 0);
    if (near > top) [best, top] = [i, near];
  }
  const d = best < 0 ? s.size : least * (most / least) ** ((best + 0.5) / steps);
  return [s.at[0] + way[0] * d, s.at[1] + way[1] * d, s.at[2] + way[2] * d];
}
