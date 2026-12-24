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
/**
 * WALKING told from COMING IN, over half a second. An edge that walks over the land leaves its old place empty and stands at another: edges gone AND edges new. One that comes in where it belongs, as one comes
 * nearer, leaves all the old ones standing: new ones, none gone (going up: gone, none new). So what walked is the lesser of the two shares; the greater, less that, is detail coming or going as it should.
 */
/** An edge is a step of so much between two cells. (EDGE=14 for a dim hour: there every border is fainter, and those that lie about 20 come and go by a breath of haze.) */
const EDGE = Number(process.env.EDGE ?? 20);
const edgesOf = ({ px, P, W, H }) => {
  const e = new Uint8Array(W * H);
  for (let i = 0; i < W * (H - 1); i += 1) if (!Number.isNaN(P[i * 3]) && !Number.isNaN(P[i * 3 + 3]) && !Number.isNaN(P[(i + W) * 3]) && (far(px[i], px[i + 1]) >= EDGE || far(px[i], px[i + W]) >= EDGE)) e[i] = 1;
  return e;
};
const by = (e, W, H, r) => { const o = new Uint8Array(W * H); for (let y = r; y < H - r; y += 1) for (let x = r; x < W - r; x += 1) if (e[y * W + x]) for (let b = -r; b <= r; b += 1) for (let a = -r; a <= r; a += 1) o[(y + b) * W + x + a] = 1; return o; };
function walked(was, now) {
  const { W, H } = now;
  const e0 = edgesOf(was), e1 = edgesOf(now), d0 = by(e0, W, H, 2), d1 = by(e1, W, H, 2);
  let gone = 0, of0 = 0, come = 0, of1 = 0;
  for (let i = 0; i < W * H; i += 1) {
    if (e0[i]) { const j = whereIn(now, was, i); if (j >= 0) { of0 += 1; if (!d1[j]) gone += 1; } }
    if (e1[i]) { const j = whereIn(was, now, i); if (j >= 0) { of1 += 1; if (!d0[j]) come += 1; } }
  }
  return { gone, of0, come, of1 };
}
/** The meter's own proof: the land painted with rings of its own. 'still': fixed to the world; 'walk': going over it, a ring's width in two seconds; 'come': every second ring comes in as one comes nearer. */
function painted(f, how) {
  const { px, P, C } = f;
  for (let i = 0; i < px.length; i += 1) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    if (Number.isNaN(x)) continue;
    const high = Math.sqrt(C[0] * C[0] + C[1] * C[1] + C[2] * C[2]) - 1;
    const s = (x * 0.8 + y * 0.36 + z * 0.48) * 80 + (how === 'walk' ? (f.n / 2) / 60 : 0);
    const q = s - Math.floor(s);
    const on = q < 0.12 || (how === 'come' && high < 0.35 && Math.abs(q - 0.5) < 0.06);
    px[i] = on ? 0xffffffff : 0xff404040;
  }
}
module.exports = { walked, painted, drawn, keep, compare, whereIn, near, far, seenIn, OUT };
