/**
 * THE LIST OF A ROPE'S CLOTHS, fixed by the web and never by the view (Temp/WEAVE-B, `mixed.py`; ready for the page, which lays it into its helper). Pure sums, no sines and no dice: the same in every browser.
 *
 * A rope is told by where its matter began and by its three ways (`ropeOf`), ONCE, from the web about a place on it. Through that line go three planes, a sixth of a turn apart, at every depth the same: a finer depth's piece is set into the coarser one's, and
 * its dots glide out of it. Beside the first plane lie leaves, for a fan leaves the room off its line empty; they come in as one nears.
 */
export type V3 = readonly [number, number, number];
/** `middle`: where its matter began (map widths). `along`: the rope's way there; `a`, `b`: the two it fell in, square to it. */
export type Rope = { middle: V3; along: V3; a: V3; b: V3 };
/** One cloth of a depth. `from`: the middle of its piece where matter was even (map widths); `across`, `up`: its second way, and square to it. `glides`: it comes out of the same plane of the depth before (a leaf comes in instead). */
export type Cloth = { name: string; depth: number; from: V3; along: V3; across: V3; up: V3; wide: readonly [number, number]; gap: number; glides: boolean };
/** Its pieces by depth, in widths of that depth's picture: along, across, between two dots. `leaves`: how far off the line they lie; `cap`: no dot stands for more than so far to a side. */
export const CLOTHS = {
  size: [[0, 0, 1], [1.3, 1.3, 0.0011], [2.2, 2.2, 0.0018], [2.6, 3.6, 0.002], [2.6, 5, 0.0022], [3, 6, 0.0025]] as const,
  leaves: [-1.2, -0.9, -0.6, 0.6, 0.9, 1.2],
  cap: 0.4, reach: 3.2, step: 0.02, fine: 0.001,
};
const H60 = Math.sqrt(0.75);
/** Each cloth in the plane across the rope: its way there, and how far off the line. */
const LINES: readonly { name: string; x: number; y: number; off: number }[] = [
  { name: 'fan-0', x: 1, y: 0, off: 0 },
  { name: 'fan-60', x: 0.5, y: H60, off: 0 },
  { name: 'fan-120', x: -0.5, y: H60, off: 0 },
  ...CLOTHS.leaves.map((off) => ({ name: `leaf${off}`, x: 1, y: 0, off })),
];
const dot = (p: V3, q: V3): number => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
const mixed = (p: V3, x: number, q: V3, y: number): V3 => [p[0] * x + q[0] * y, p[1] * x + q[1] * y, p[2] * x + q[2] * y];
const cross = (p: V3, q: V3): V3 => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
const middleOf = (list: number[]): number => {
  const s = list.sort((p, q) => p - q);
  return s.length % 2 === 1 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

/** All cloths of a depth. */
export function clothsOf(rope: Rope, depth: number): Cloth[] {
  const [l, w, gap] = CLOTHS.size[depth];
  let unit = 1;
  for (let k = 1; k < depth; k += 1) unit /= 4;
  return LINES.map(({ name, x, y, off }, i) => ({ name, depth, from: mixed(rope.middle, 1, rope.b, off * unit), along: rope.along, across: mixed(rope.a, x, rope.b, y), up: mixed(rope.b, x, rope.a, -y), wide: [l, w] as const, gap, glides: i < 3 && depth > 1 }));
}
/**
 * How thick a piece of the even beginning each cloth's dot stands for, by how far along its second way it began (picture widths, from -`reach` on, `step` apart, at the middle of each step): straight up and down from it, as far as no other cloth is nearer.
 * Its light, its pull and its galaxies go by that. For a dot that glides, `gone` (0 to 1) of the way: `thickAt(t) * gone + 4 * thickAt(t / 4) * (1 - gone)`; for a leaf `thickAt(t) * gone`.
 */
export function sharesOf(): { name: string; thick: Float64Array }[] {
  const { cap, reach, step, fine } = CLOTHS;
  const [n, m] = [Math.round((2 * reach) / step), Math.round((2 * cap) / fine)];
  return LINES.map((c, i) => ({
    name: c.name,
    thick: Float64Array.from({ length: n }, (_, k) => {
      const t = (k + 0.5) * step - reach;
      let many = 0;
      for (let j = 0; j < m; j += 1) {
        const u = (j + 0.5) * fine - cap;
        const [px, py, mine] = [t * c.x - u * c.y, t * c.y + u * c.x + c.off, Math.abs(u)];
        let ok = true;
        for (let q = 0; q < LINES.length && ok; q += 1) {
          if (q === i) continue;
          const d = Math.abs((py - LINES[q].off) * LINES[q].x - px * LINES[q].y);
          ok = d > mine || (d === mine && q > i);
        }
        if (ok) many += 1;
      }
      return many * fine;
    }),
  }));
}
/** Read from such a table, straight between two of its steps. */
export function thickAt(thick: Float64Array, t: number): number {
  const u = Math.max(0, Math.min(thick.length - 1, (t + CLOTHS.reach) / CLOTHS.step - 0.5));
  const i = Math.min(thick.length - 2, Math.floor(u));
  return thick[i] + (thick[i + 1] - thick[i]) * (u - i);
}

/** The ways of a round-about thing: of a square table that is its own mirror, the ways it is longest in, longest first. (Turned until nothing is left beside the middle line.) */
function waysOf(s: number[][]): V3[] {
  const a = s.map((r) => [...r]);
  const v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let turn = 0; turn < 40; turn += 1) for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) {
    if (Math.abs(a[p][q]) < 1e-300) continue;
    const h = (a[q][q] - a[p][p]) / (2 * a[p][q]);
    const t = (h >= 0 ? 1 : -1) / (Math.abs(h) + Math.sqrt(h * h + 1));
    const c = 1 / Math.sqrt(t * t + 1);
    const d = t * c;
    for (let k = 0; k < 3; k += 1) [a[k][p], a[k][q]] = [c * a[k][p] - d * a[k][q], d * a[k][p] + c * a[k][q]];
    for (let k = 0; k < 3; k += 1) [a[p][k], a[q][k]] = [c * a[p][k] - d * a[q][k], d * a[p][k] + c * a[q][k]];
    for (let k = 0; k < 3; k += 1) [v[k][p], v[k][q]] = [c * v[k][p] - d * v[k][q], d * v[k][p] + c * v[k][q]];
  }
  return [0, 1, 2].sort((p, q) => a[q][q] - a[p][p]).map((k) => {
    const w = [v[0][k], v[1][k], v[2][k]] as const;
    // (A way and its opposite are one and the same: the one whose largest part is above 0.)
    const big = w.reduce((m, x) => (Math.abs(x) > Math.abs(m) ? x : m), 0);
    return (big < 0 ? w.map((x) => -x) : [...w]) as unknown as V3;
  });
}
/**
 * The rope about a place: of the web's dots that end within `near` of it, where they began (`began`, three numbers a dot) against where they are (`at`, `stride` numbers a dot), all in one measure and counted from one middle.
 * The way that was kept longest is the rope's own; the others are the two it fell in. `middle`: the same told of a finer run, where one has it.
 */
export function ropeOf(began: Float32Array, at: Float32Array, stride: number, near: number): Rope {
  const some: number[] = [];
  for (let i = 0; i < began.length / 3; i += 1) if (at[i * stride] * at[i * stride] + at[i * stride + 1] * at[i * stride + 1] + at[i * stride + 2] * at[i * stride + 2] < near * near) some.push(i);
  const mean = (list: Float32Array, by: number): number[] => [0, 1, 2].map((c) => some.reduce((s, i) => s + list[i * by + c], 0) / some.length);
  const [mq, mx] = [mean(began, 3), mean(at, stride)];
  const qq = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const qx = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (const i of some) for (let r = 0; r < 3; r += 1) for (let c = 0; c < 3; c += 1) {
    qq[r][c] += (began[i * 3 + r] - mq[r]) * (began[i * 3 + c] - mq[c]);
    qx[r][c] += (began[i * 3 + r] - mq[r]) * (at[i * stride + c] - mx[c]);
  }
  // Where a dot is, by where it began: x = q B, the best such B; and the ways B keeps longest.
  const rows = qq as unknown as V3[];
  const under = dot(rows[0], cross(rows[1], rows[2]));
  const back = [cross(rows[1], rows[2]), cross(rows[2], rows[0]), cross(rows[0], rows[1])];
  const B = [0, 1, 2].map((r) => [0, 1, 2].map((c) => [0, 1, 2].reduce((s, k) => s + (back[k][r] / under) * qx[k][c], 0)));
  const [along, a, b] = waysOf([0, 1, 2].map((r) => [0, 1, 2].map((c) => B[r][0] * B[c][0] + B[r][1] * B[c][1] + B[r][2] * B[c][2])));
  return { middle: [0, 1, 2].map((c) => middleOf(some.map((i) => began[i * 3 + c]))) as unknown as V3, along, a, b };
}
