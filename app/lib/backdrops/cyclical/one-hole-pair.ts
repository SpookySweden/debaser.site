import { cosTurn, sinTurn, soft } from './one-hole';

/**
 * ONE BLACK HOLE, two of them: what goes round one goes by the pull of BOTH. Matter keeps to a line of equal pull (1 / its way to the one + the other's weight / its way to that one), as it keeps to a circle round a hole that is alone. Far in, that is still
 * a ring of its hole's own; farther out than the place between the two where they pull alike there is none round one of them any more: what stands there goes over, round the other, and back. So as two come near, the outer parts of both rings stream
 * from hole to hole and close round both, the nearer the more, and once the two are one it is a ring again. Nothing else makes a stream of it.
 *
 * It lies in the plane they circle in (the picture's), so the rings of two that come near turn to that (`PAIRS.opens`), and the heavier says which way round. Lengths are in half widths of the hole whose ring it is. Pure: no clock, no random, and only
 * sums, products and roots.
 */
export const PAIRS = {
  /** From how far apart (in both half widths) they begin to turn to one plane, and by where they lie in it. */
  opens: [4.6, 3.3],
  /** From how far apart each feels the other's pull at all, and from where on all of it. */
  pulls: [4.6, 3.2],
  /** Rings under the first of these half widths (cells) are too small for any of it to be seen, until the two begin to circle; over the second all of it. */
  from: 3.4,
  full: 6.5,
};
/** The other hole, for what goes round this one: how far off it is (cells), its half width (cells), and how much of its pull is felt (0 to 1); `faces`: which way round it stands in the plane they circle in, in turns, counted on and never begun anew; `settles`: the two are one, and all of it goes back to the plain ring, 0 to 1. */
export type Pair = { dx: number; dy: number; r: number; pulls: number; faces: number; settles: number };
export const opensAt = (apart: number): number => soft((PAIRS.opens[0] - apart) / (PAIRS.opens[0] - PAIRS.opens[1]));
export const pullsAt = (apart: number): number => soft((PAIRS.pulls[0] - apart) / (PAIRS.pulls[0] - PAIRS.pulls[1]));
export const seenAt = (r: number): number => soft((r - PAIRS.from) / (PAIRS.full - PAIRS.from));

/** Which way (`x`, `y`) is, in turns from 0 to 1. */
export function turnOf(x: number, y: number): number {
  const [a, b] = [Math.abs(x), Math.abs(y)];
  const most = Math.max(a, b);
  if (!(most > 0)) return 0;
  const v = Math.min(a, b) / most;
  const q = v * v;
  // (An eighth of a turn by sums and products: to a hundred thousandth of a turn.)
  const eighth = (v * (0.99997726 + q * (-0.33262347 + q * (0.19354346 + q * (-0.11643287 + q * (0.05265332 - q * 0.01172120)))))) / 6.283185307179586;
  const quarter = a >= b ? eighth : 0.25 - eighth;
  const half = x >= 0 ? quarter : 0.5 - quarter;
  return y >= 0 ? half : half === 0 ? 0 : 1 - half;
}

/** How far out from a hole of weight `own` a line of equal pull is, on the way (`c`, `s`) from it, the other, `other` heavy, standing `far` off along (1, 0); begun from `q`. */
function outAt(own: number, other: number, far: number, pull: number, c: number, s: number, q: number): number {
  for (let k = 0; k < 9; k += 1) {
    const dx = q * c - far;
    const dy = q * s;
    q *= (own / q + other / Math.sqrt(dx * dx + dy * dy + 1e-6)) / pull;
  }
  return q;
}
/** Where a dot is now: (`a`, `b`) from the hole it is at, in half widths of its own hole, along its ring's plane; `other`: that is the other one; `light`: how much of its light is left. */
export const ROUND = { a: 0, b: 0, other: false, light: 1 };
/** So near the line between its own and both's (a share of it) a dot that goes on round the other hole is dark: there it changes over. */
export const LAPS = { same: 0.04 };
/**
 * A dot `rho` off its hole, in the direction (`c`, `s`) of its ring's plane, which has gone round `turns` times in all; (`fx`, `fy`): where the other hole stands in that plane (half widths), `faces` turns round; `weight`: how heavy the other is against its own; `pulls`: how much of that is felt.
 */
export function roundBoth(rho: number, c: number, s: number, turns: number, fx: number, fy: number, faces: number, weight: number, pulls: number, settles: number): void {
  const apart = Math.sqrt(fx * fx + fy * fy);
  const [ux, uy] = apart > 1e-9 ? [fx / apart, fy / apart] : [1, 0];
  const far = Math.max(1e-3, apart / Math.max(1e-3, pulls));
  // Its line: that of a ring so wide, were the other gone, and of one as wide round both, were they one.
  const pull = 1 / rho + weight / Math.sqrt(far * far + rho * rho);
  const root = Math.sqrt(weight);
  const between = ((1 + root) * (1 + root)) / far;
  const [ca, sa] = [c * ux + s * uy, s * ux - c * uy];
  // (How often it has passed the line from the one hole to the other.)
  const own = turnOf(ca, sa);
  const laps = Math.round(turns - faces - own);
  const odd = (laps & 1) !== 0;
  ROUND.light = odd ? soft(Math.abs(pull / between - 1) / LAPS.same) : 1;
  ROUND.other = false;
  let [x, y] = [0, 0];
  if (pull >= between) {
    const q = outAt(1, weight, far, pull, ca, sa, rho);
    [x, y] = [q * ca, q * sa];
  } else {
    // How wide the stream is where it passes between them; each half of the way round begins and ends there.
    const [xa, xb] = [far / (1 + root), (far * root) / (1 + root)];
    let d = Math.max(xa, rho);
    for (let k = 0; k < 9; k += 1) {
      const high2 = Math.max(0, d * d - xa * xa);
      d *= (1 / d + weight / Math.sqrt(xb * xb + high2 + 1e-6)) / pull;
    }
    const high = Math.sqrt(Math.max(0, d * d - xa * xa));
    const from = turnOf(odd ? xb : xa, high);
    const at = from + (1 - 2 * from) * own;
    const [cb, sb] = [cosTurn(at), sinTurn(at)];
    const q = odd ? outAt(weight, 1, far, pull, cb, sb, rho) : outAt(1, weight, far, pull, cb, sb, rho);
    if (settles > 0) {
      // Once they are one: on, or back, to where the plain ring has it.
      const seen = odd ? at + 0.5 : at;
      const off = own - seen - Math.round(own - seen);
      const to = seen + off * settles;
      const wide = q + (rho - q) * settles;
      ROUND.light = 1 - 4 * settles * (1 - settles) * soft((Math.abs(off) - 0.42) / 0.08);
      [x, y] = [wide * cosTurn(to), wide * sinTurn(to)];
    } else {
      [x, y] = odd ? [-q * cb, -q * sb] : [q * cb, q * sb];
      ROUND.other = odd;
    }
  }
  ROUND.a = x * ux - y * uy;
  ROUND.b = x * uy + y * ux;
}
