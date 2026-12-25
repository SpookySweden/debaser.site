/**
 * THE BOX OF A PIECE HOLDS THE PIECE. What lies outside the picture is told by a box round each piece (`squares.ts`, makeNode, pick): land past its box is neither drawn nor missing nor asked for. For pieces of each size, points all over them:
 * how far past the box the farthest lies, as a share of the box (nought or less: all inside). `squares`: the compiled `starfieldplus/terrain/round/squares.js`.
 */
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
exports.past = ({ makeNode, facePoint, RADIUS }, G = 7) => {
  const out = [];
  for (let g = 0; g <= G; g += 1) {
    const n = 2 ** g, step = Math.max(1, n >> 4); let worst = -1, deep = -1e9;
    for (let f = 0; f < 6; f += 1) for (let i = 0; i < n; i += step) for (let j = 0; j < n; j += step) {
      const b = makeNode(g, f, i, j, null), low = RADIUS - (b.hx ** 2 + b.hy ** 2) / (2 * RADIUS);
      for (let p = 0; p <= 16; p += 1) for (let q = 0; q <= 16; q += 1) {
        const P = facePoint(f, -1 + (2 * (i + p / 16)) / n, -1 + (2 * (j + q / 16)) / n, [0, 0, 0]);
        worst = Math.max(worst, Math.abs(dot(P, b.ea)) * RADIUS / b.hx - 1, Math.abs(dot(P, b.eb)) * RADIUS / b.hy - 1); deep = Math.max(deep, low - dot(P, b.mid) * RADIUS);
      }
    }
    out.push({ g, side: worst, /** Metres under the box's foot. */ deep });
  }
  return out;
};
