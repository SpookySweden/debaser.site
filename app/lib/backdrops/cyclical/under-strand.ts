/** THE STRAND A GALAXY HANGS ON, looked for in a picture of the leaves by the helper that made it (`web-still.ts`), for the page to move the patch by (`under-pane.ts`). */
export const LAST = { /** Looked for so far off (cells at 600 across); and a strand twice as thick may lie so many cells farther: it is the rope one saw from outside, not the nearest hair. */ far: 40, bold: 7, /** So thick against what lies about it is a strand: the thickest so many in 100 of the cells about. */ of: 0.85 };
/** How far off a place in a picture of matter the nearest strand lies (cells); null: the place isn't in it, or nothing stands out there. */
export function strandBy(lit: Float32Array, w: number, h: number, x: number, y: number): readonly [number, number] | null {
  const far = Math.round((LAST.far * w) / 600);
  const edge = far + Math.round(w / 40);
  const [x0, y0, side] = [Math.floor(x) - edge, Math.floor(y) - edge, 2 * edge + 1];
  if (x0 < 1 || y0 < 1 || x0 + side >= w - 1 || y0 + side >= h - 1) return null;
  // (By the logarithm, a little soft, and against what lies about it.)
  const soft = new Float32Array(side * side);
  for (let b = 0; b < side; b += 1) for (let a = 0; a < side; a += 1) {
    let sum = 0;
    for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) sum += Math.log2(lit[((y0 + b + j) * w + x0 + a + i) * 4] + 0.05) * (2 - Math.abs(i)) * (2 - Math.abs(j));
    soft[b * side + a] = sum / 16;
  }
  const r = Math.max(3, Math.round((9 * w) / 600));
  const sums = new Float64Array((side + 1) * (side + 1));
  for (let b = 0; b < side; b += 1) for (let a = 0; a < side; a += 1) sums[(b + 1) * (side + 1) + a + 1] = soft[b * side + a] + sums[b * (side + 1) + a + 1] + sums[(b + 1) * (side + 1) + a] - sums[b * (side + 1) + a];
  const out = soft.map((v, i) => {
    const [a, b] = [i % side, Math.floor(i / side)];
    const [a0, a1, b0, b1] = [Math.max(0, a - r), Math.min(side, a + r + 1), Math.max(0, b - r), Math.min(side, b + r + 1)];
    return v + 0.5 * (v - (sums[b1 * (side + 1) + a1] - sums[b0 * (side + 1) + a1] - sums[b1 * (side + 1) + a0] + sums[b0 * (side + 1) + a0]) / ((a1 - a0) * (b1 - b0)));
  });
  const least = out.slice().sort()[Math.floor(out.length * LAST.of)];
  let [best, X, Y] = [Infinity, 0, 0];
  for (let b = 1; b < side - 1; b += 1) for (let a = 1; a < side - 1; a += 1) {
    const v = out[b * side + a];
    if (v < least) continue;
    const [i, j] = [x0 + a + 0.5 - x, y0 + b + 0.5 - y];
    const d = Math.sqrt(i * i + j * j);
    if (d > far) continue;
    const score = d - LAST.bold * (v - least);
    if (score < best) [best, X, Y] = [score, i, j];
  }
  return best === Infinity ? null : [X, Y];
}
