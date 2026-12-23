// PAPER STEADY's meter: what changes on the picture though the land did not. Every cell's place on the land is known (the bench's own rays), so it is followed back to where that land stood in the picture
// before. POP: its ink is nowhere within a cell of there (a line crawling by a cell is no pop). BLINK: a pop that is gone again in the next picture. DRIFT: the same as POP over half a second.
const far = (a, b) => Math.max(Math.abs((a & 255) - (b & 255)), Math.abs(((a >>> 8) & 255) - ((b >>> 8) & 255)), Math.abs(((a >>> 16) & 255) - ((b >>> 16) & 255)));
const SEEN = 12; // (Of 255 in one of red, green and blue: under it, haze and light going on evenly.)

/** The places of a picture's cells on the land, and its camera. */
function keep(f) {
  const { sHit, sQx, sQy, sQz, sH, sBiome, CE, M, PROBE_AT: at } = f.probe;
  const { W, H } = f;
  const P = new Float32Array(W * H * 3).fill(NaN);
  const { SN, GW, lift } = at;
  for (let y = 0; y < H; y += 1) {
    const gj = (y / SN) | 0, v = y / SN - gj;
    for (let x = 0; x < W; x += 1) {
      const gi = (x / SN) | 0, u = x / SN - gi;
      const a = gj * GW + gi, b = a + 1, c = a + GW, d = c + 1;
      if (sBiome[a] === 255 || sBiome[b] === 255 || sBiome[c] === 255 || sBiome[d] === 255 || sHit[a] !== 1 || sHit[b] !== 1 || sHit[c] !== 1 || sHit[d] !== 1) continue;
      const wa = (1 - u) * (1 - v), wb = u * (1 - v), wc = (1 - u) * v, wd = u * v;
      const px = sQx[a] * wa + sQx[b] * wb + sQx[c] * wc + sQx[d] * wd, py = sQy[a] * wa + sQy[b] * wb + sQy[c] * wc + sQy[d] * wd, pz = sQz[a] * wa + sQz[b] * wb + sQz[c] * wc + sQz[d] * wd;
      const k = (1 + (sH[a] * wa + sH[b] * wb + sH[c] * wc + sH[d] * wd) * lift) / Math.sqrt(px * px + py * py + pz * pz);
      const o = (y * W + x) * 3;
      P[o] = px * k; P[o + 1] = py * k; P[o + 2] = pz * k;
    }
  }
  return { n: f.n, px: f.px.slice(), P, C: Float64Array.from(CE), at: { ...at }, W, H };
}
const OUT = [0, 0, 0];
function seenIn({ C, at }, x, y, z) {
  const dx = x - C[0], dy = y - C[1], dz = z - C[2];
  const d = dx * C[9] + dy * C[10] + dz * C[11];
  OUT[0] = ((dx * C[3] + dy * C[4] + dz * C[5]) / d / at.k) * at.r + at.cx - 0.5;
  OUT[1] = ((dx * C[6] + dy * C[7] + dz * C[8]) / d / at.k) * at.r + at.cy - 0.5;
  OUT[2] = d;
  return d > 0;
}
/** Cell i of `now` in picture `was`: its cell there, or -1 (off it, or behind another hill). */
function whereIn(was, now, i) {
  const x = now.P[i * 3], y = now.P[i * 3 + 1], z = now.P[i * 3 + 2];
  if (Number.isNaN(x) || !seenIn(now, x, y, z)) return -1;
  const nx = OUT[0], ny = OUT[1];
  if (!seenIn(was, x, y, z)) return -1;
  const cx = Math.round((i % now.W) + OUT[0] - nx), cy = Math.round(((i / now.W) | 0) + OUT[1] - ny);
  if (cx < 1 || cy < 1 || cx >= was.W - 1 || cy >= was.H - 1) return -1;
  const j = cy * was.W + cx;
  const ex = was.P[j * 3] - x, ey = was.P[j * 3 + 1] - y, ez = was.P[j * 3 + 2] - z;
  const e = Math.sqrt(ex * ex + ey * ey + ez * ez);
  return e < ((OUT[2] * was.at.k) / was.at.r) * 8 ? j : -1;
}
/** Whether ink c lies within a cell of cell j. */
function near(px, W, j, c) {
  if (far(px[j], c) < SEEN) return true;
  for (let b = -W; b <= W; b += W) for (let a = -1; a <= 1; a += 1) if (far(px[j + b + a], c) < SEEN) return true;
  return false;
}
/** `was`, `now`, `next` (null: no blinks). mask: 1 a pop, 2 a blink. */
function compare(was, now, next, mask) {
  let ground = 0, pop = 0, blink = 0;
  for (let i = 0; i < now.px.length; i += 1) {
    const j = whereIn(was, now, i);
    if (j < 0) continue;
    ground += 1;
    const c = now.px[i];
    if (near(was.px, was.W, j, c)) continue;
    pop += 1;
    if (mask) mask[i] = 1;
    if (next === null) continue;
    const k = whereIn(next, now, i);
    if (k >= 0 && !near(next.px, next.W, k, c)) { blink += 1; if (mask) mask[i] = 2; }
  }
  return { ground, pop, blink };
}
/** How much is drawn: the share of the ground's cells whose ink is plainly another than the next one's to the right or below. */
function drawn({ px, P, W, H }) {
  let n = 0, e = 0;
  for (let i = 0; i < W * (H - 1); i += 1) { if (Number.isNaN(P[i * 3]) || Number.isNaN(P[i * 3 + 3]) || Number.isNaN(P[(i + W) * 3])) continue; n += 1; if (far(px[i], px[i + 1]) >= SEEN || far(px[i], px[i + W]) >= SEEN) e += 1; }
  return { edge: e, of: n };
}
module.exports = { drawn, keep, compare, whereIn, near, far, seenIn, OUT };
