/*
 * NEBULA BODY: the measure. A picture of a cloud alone, and the camera it was taken from. Between two pictures a solid body can only do
 * what its place, its depth and the camera's own move say; whatever else happened on the screen is a fault, and this says how much.
 *
 * `moved(a, b)`: every patch of `b` is looked for in `a` where a body would have it: at any depth from the cloud's near side to its far
 * side, whichever fits best (so folds sliding over each other as you pass are right, never a fault).
 *   strange: the share of the light no depth explains (0: a solid; about 1: another picture altogether)
 *   slide:   how far (cells) the patches really went from where any depth would have put them: the middle, and one in ten
 * `whole(p)`: where the light's middle is and how wide it is, against the true body's.
 */
const near0 = 1;

/** Light, blurred over the dither's own square (two boxes of `R` each way). */
function light(px, w, h, R = 4) {
  let a = new Float32Array(w * h), b = new Float32Array(w * h);
  for (let i = 0; i < a.length; i += 1) { const c = px[i]; a[i] = 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255); }
  for (let turn = 0; turn < 2; turn += 1) {
    for (let y = 0; y < h; y += 1) { let s = 0; const o = y * w; for (let x = -R; x < w; x += 1) { if (x + R < w) s += a[o + x + R]; if (x - R - 1 >= 0) s -= a[o + x - R - 1]; if (x >= 0) b[o + x] = s / (2 * R + 1); } }
    for (let x = 0; x < w; x += 1) { let s = 0; for (let y = -R; y < h; y += 1) { if (y + R < h) s += b[(y + R) * w + x]; if (y - R - 1 >= 0) s -= b[(y - R - 1) * w + x]; if (y >= 0) a[y * w + x] = s / (2 * R + 1); } }
  }
  return a;
}

/** The cloud from a camera: how far off its middle, where that is on the screen, and how many cells its size is. */
function seenFrom(cloud, c, w, h) {
  const [x, y, z] = [cloud.x - c.x, cloud.y - c.y, cloud.z - c.z];
  const off = Math.hypot(x, y, z), ahead = x * c.fx + y * c.fy + z * c.fz;
  return { off, ahead, sx: w / 2 + ((x * c.rx + y * c.ry + z * c.rz) / ahead) * c.focal, sy: h / 2 - ((x * c.ux + y * c.uy + z * c.uz) / ahead) * c.focal, cells: (cloud.r * c.focal) / Math.max(off, 1e-6) };
}

const DEPTHS = 9;
/** Where in `a` (camera ca) the thing seen at cell (sx, sy) of `b` (camera cb), `deep` ahead, was. */
function back(ca, cb, sx, sy, deep, w, h, out) {
  const p = ((sx - w / 2) / cb.focal) * deep, q = ((h / 2 - sy) / cb.focal) * deep;
  const x = cb.x + cb.fx * deep + cb.rx * p + cb.ux * q - ca.x, y = cb.y + cb.fy * deep + cb.ry * p + cb.uy * q - ca.y, z = cb.z + cb.fz * deep + cb.rz * p + cb.uz * q - ca.z;
  const ahead = x * ca.fx + y * ca.fy + z * ca.fz;
  if (ahead < near0) return false;
  out.x = w / 2 + ((x * ca.rx + y * ca.ry + z * ca.rz) / ahead) * ca.focal;
  out.y = h / 2 - ((x * ca.ux + y * ca.uy + z * ca.uz) / ahead) * ca.focal;
  return out.x >= 2 && out.y >= 2 && out.x < w - 3 && out.y < h - 3;
}
const readAt = (v, w, x, y) => { const i = x | 0, j = y | 0, f = x - i, g = y - j, o = j * w + i; return (v[o] * (1 - f) + v[o + 1] * f) * (1 - g) + (v[o + w] * (1 - f) + v[o + w + 1] * f) * g; };

const mid = (v, at = 0.5) => (v.length === 0 ? 0 : [...v].sort((p, q) => p - q)[Math.min(v.length - 1, Math.floor(v.length * at))]);
/**
 * Two pictures of one cloud, `a` before and `b` after: { strange, slide, slideMost, like }. `like`: how alike the patches' shapes are at the best
 * depth, whatever their brightness (1: the same folds). `search`: look for where each patch went (slower).
 */
function moved(a, b, cloud, w, h, search = true, DEPTHS_ = DEPTHS) {
  const sb = seenFrom(cloud, b.camera, w, h), reach = cloud.reach ?? cloud.r;
  const nearest = Math.max(near0 * 2, sb.off - reach, reach * 0.06), farthest = Math.max(nearest * 1.01, sb.off + reach);
  const deep = Array.from({ length: DEPTHS_ }, (_, k) => 1 / (1 / nearest + (1 / farthest - 1 / nearest) * (k / (DEPTHS_ - 1))));
  // (Asked of every picture, a quarter of the patches, side by side, say as much.)
  const P = 16, S = DEPTHS_ < DEPTHS ? 16 : 8, at = { x: 0, y: 0 };
  let [odd, all] = [0, 0];
  const slides = [], likes = [];
  let most = 0;
  for (let i = 0; i < b.light.length; i += 7) if (b.light[i] > most) most = b.light[i];
  if (most < 4) return { strange: 0, slide: 0, slideMost: 0, like: 1, patches: 0 };
  for (let y0 = 2; y0 + P < h - 2; y0 += S) for (let x0 = 2; x0 + P < w - 2; x0 += S) {
    let [sum, sum2, n] = [0, 0, 0];
    for (let y = 0; y < P; y += 2) for (let x = 0; x < P; x += 2) { const v = b.light[(y0 + y) * w + x0 + x]; sum += v; sum2 += v * v; n += 1; }
    const mean = sum / n, spread = Math.sqrt(Math.max(0, sum2 / n - mean * mean));
    if (mean < most * 0.04) continue;
    let [best, bestLike] = [Infinity, -1];
    const cx = x0 + P / 2, cy = y0 + P / 2, long = Math.sqrt(1 + ((cx - w / 2) / b.camera.focal) ** 2 + ((cy - h / 2) / b.camera.focal) ** 2);
    const places = [];
    for (const d of deep) {
      let [off, s1, s2, s12, m] = [0, 0, 0, 0, 0];
      for (let y = 0; y < P; y += 2) for (let x = 0; x < P; x += 2) {
        if (!back(a.camera, b.camera, x0 + x, y0 + y, d / long, w, h, at)) continue;
        const v = b.light[(y0 + y) * w + x0 + x], u = readAt(a.light, w, at.x, at.y);
        off += Math.abs(v - u); s1 += u; s2 += u * u; s12 += u * v; m += 1;
      }
      if (m < n * 0.8) continue;
      off /= m;
      if (off < best) best = off;
      const su = Math.sqrt(Math.max(0, s2 / m - (s1 / m) ** 2));
      if (su > 0.5 && spread > 0.5) bestLike = Math.max(bestLike, (s12 / m - (s1 / m) * mean) / (su * spread));
      if (back(a.camera, b.camera, cx, cy, d / long, w, h, at)) places.push([at.x, at.y]);
    }
    if (best === Infinity) continue;
    odd += Math.min(best, mean); all += mean;
    if (spread > mean * 0.08 && spread > 1.5 && bestLike > -1) likes.push(bestLike);
    // Where did it go? The patch looked for in `a`, all round, against the nearest place a body could have had it.
    if (search && spread > mean * 0.12 && spread > 2 && places.length > 0 && ((x0 >> 3) & 1) === 0 && ((y0 >> 3) & 1) === 0) {
      const [ex, ey] = places[places.length >> 1], R = 14;
      let [low, lx, ly] = [Infinity, 0, 0];
      for (let my = -R; my <= R; my += 2) for (let mx = -R; mx <= R; mx += 2) {
        const [ox, oy] = [Math.round(ex + mx - P / 2), Math.round(ey + my - P / 2)];
        if (ox < 0 || oy < 0 || ox + P >= w || oy + P >= h) continue;
        let e = 0, m1 = 0;
        for (let y = 0; y < P; y += 4) for (let x = 0; x < P; x += 4) m1 += a.light[(oy + y) * w + ox + x];
        m1 /= 16;
        for (let y = 0; y < P; y += 4) for (let x = 0; x < P; x += 4) e += Math.abs(b.light[(y0 + y) * w + x0 + x] - mean - a.light[(oy + y) * w + ox + x] + m1);
        e += 0.02 * spread * Math.hypot(mx, my);
        if (e < low) [low, lx, ly] = [e, ex + mx, ey + my];
      }
      if (low < Infinity) { let near = Infinity; for (const [px, py] of places) near = Math.min(near, Math.hypot(px - lx, py - ly)); slides.push(near); }
    }
  }
  return { strange: all > 0 ? odd / all : 0, slide: mid(slides), slideMost: mid(slides, 0.9), like: likes.length > 3 ? mid(likes) : Number.NaN, patches: likes.length };
}

/** The light's middle and width on the screen, as shares of the true body's size there: a solid keeps both, however near. */
function whole(p, cloud, w, h) {
  const s = seenFrom(cloud, p.camera, w, h);
  let [m, x, y] = [0, 0, 0];
  for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const v = p.light[j * w + i]; if (v < 1.5) continue; m += v; x += v * i; y += v * j; }
  if (m === 0) return { ...s, light: 0, dx: 0, dy: 0, wide: 0 };
  [x, y] = [x / m, y / m];
  let q = 0;
  for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const v = p.light[j * w + i]; if (v >= 1.5) q += v * ((i - x) ** 2 + (j - y) ** 2); }
  return { ...s, light: m / (w * h), dx: (x - s.sx) / s.cells, dy: (y - s.sy) / s.cells, wide: Math.sqrt(q / m) / s.cells };
}
module.exports = { light, mid, moved, seenFrom, whole };
