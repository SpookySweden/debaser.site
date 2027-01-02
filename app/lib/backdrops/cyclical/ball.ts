/**
 * A BLACK BALL SEEN FROM CLOSE BY (`through-journey.ts`): for an eye that holds still at `r` half-widths from the middle of a black hole that does not turn, how much of its sky is black, and for every other way it looks, which way
 * the light it meets there has come from. The plain law (a ray's path in the field of one mass), worked out and not painted: half the sky is black at one and a half half-widths, all of it at the edge.
 *
 * Angles are counted from the way to the ball's middle. Pure, no clock.
 */
const ROWS = 1024;
/** The ray that only just gets away passes the middle at so many half-widths. */
const JUST = 1.5 * Math.sqrt(3);
/** Places and weights for a sum over 0 to 1 (Gauss, so many of them). */
const [AT, WEIGH] = ((n: number): [Float64Array, Float64Array] => {
  const [at, weigh] = [new Float64Array(n), new Float64Array(n)];
  for (let i = 0; i < n; i += 1) {
    let x = Math.cos((Math.PI * (i + 0.75)) / (n + 0.5));
    let slope = 1;
    for (let k = 0; k < 20; k += 1) {
      let [p, q] = [1, 0];
      for (let j = 1; j <= n; j += 1) [p, q] = [((2 * j - 1) * x * p - (j - 1) * q) / j, p];
      slope = (n * (x * p - q)) / (x * x - 1);
      x -= p / slope;
    }
    at[i] = (1 - x) / 2;
    weigh[i] = 1 / ((1 - x * x) * slope * slope);
  }
  return [at, weigh];
})(32);

/** `edge`: so far out from its middle all is black (radians). `come`: where the light of a way has come from, by even steps of the root of how far past the edge that way is. */
export type Ball = { readonly r: number; readonly edge: number; readonly come: Float64Array };

/** Where the light has come from that is met at the angle `psi` (past the edge) by an eye at `r`: the same angle, were there no ball; under 0: from beyond its middle, round the other side. */
function cameFrom(r: number, psi: number): number {
  const u1 = 1 / r;
  const b = (r * Math.sin(psi)) / Math.sqrt(1 - u1);
  if (b < 1e-6) return Math.PI;
  const rest = 1 / (b * b);
  let turn = 0;
  if (b > JUST) {
    // (Its nearest place to the middle, 1 / `near`, and the two other roots.)
    const a = Math.acos(Math.max(-1, 1 - 13.5 * rest));
    const [near, far, under] = [4 * Math.PI, 0, 2 * Math.PI].map((q) => (1 + 2 * Math.cos((a + q) / 3)) / 3);
    const part = (from: number): number => {
      const way = near - from;
      if (way <= 0) return 0;
      let sum = 0;
      for (let i = 0; i < ROWS_OF_SUM; i += 1) {
        const u = near - way * AT[i] * AT[i];
        sum += WEIGH[i] / Math.sqrt((far - u) * (u - under));
      }
      return 2 * Math.sqrt(way) * sum;
    };
    turn = psi < Math.PI / 2 ? part(0) + part(u1) : part(0) - part(u1);
  } else for (let i = 0; i < ROWS_OF_SUM; i += 1) {
    const u = u1 * AT[i];
    turn += (u1 * WEIGH[i]) / Math.sqrt(Math.max(1e-9, rest - u * u + u * u * u));
  }
  return Math.PI - turn;
}
const ROWS_OF_SUM = AT.length;

let kept: Ball | null = null;
/** The ball as it is seen from `r` half-widths (over 1). The last one asked for is kept. */
export function ballAt(r: number): Ball {
  if (kept !== null && kept.r === r) return kept;
  const half = Math.asin(Math.min(1, (JUST * Math.sqrt(1 - 1 / r)) / r));
  const edge = r < 1.5 ? Math.PI - half : half;
  const come = new Float64Array(ROWS + 1);
  for (let i = 1; i <= ROWS; i += 1) come[i] = cameFrom(r, edge + (Math.PI - edge) * (i / ROWS) ** 2);
  come[0] = come[1];
  kept = { r, edge, come };
  return kept;
}
/** Where the light met at `psi` has come from. (Not asked of the black: there it is the edge's.) */
export function lightAt({ edge, come }: Ball, psi: number): number {
  const s = Math.sqrt(Math.max(0, psi - edge) / (Math.PI - edge)) * ROWS;
  const i = Math.min(ROWS - 1, s | 0);
  return come[i] + (come[i + 1] - come[i]) * (s - i);
}
/** And the other way: at which angle one meets what lies at `from` (0 to half a turn): the nearer of the two ways it is seen. */
export function seenAt({ edge, come }: Ball, from: number): number {
  let [lo, hi] = [0, ROWS];
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (come[mid] < from) lo = mid;
    else hi = mid;
  }
  const part = come[hi] > come[lo] ? Math.max(0, Math.min(1, (from - come[lo]) / (come[hi] - come[lo]))) : 0;
  return edge + (Math.PI - edge) * ((lo + part) / ROWS) ** 2;
}
/** The share of the whole sky that is black. */
export const blackOf = ({ edge }: Ball): number => (1 - Math.cos(edge)) / 2;
/** The ball the opening's sky is drawn with (`opening-inside.ts`), its middle where the opening comes from; null, as everywhere but in the crossing: none. `look`: how far the eye is turned away from it (radians; half a turn: it has it at its back).
 * `fine`: so far past the edge (radians) the sky is aimed cell by cell; farther out the bend is so even that a net of every eighth will do. */
export const BALL: { by: Ball | null; look: number; fine: number } = { by: null, look: 0, fine: 0.12 };
