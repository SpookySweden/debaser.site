/*
 * NEBULA LOOK: IS A PICTURE LAID WHOLE? Every dot of it is given its own number and it is laid as the page lays it; of every cell, which way its dot was looked at. Where the ways of three cells side by side turn the other way round, it lies backwards (wax);
 * where two of them lie far apart, it is torn. `whole(T, w, h, c, tiles, made, full)`: the shares of both, `T`: `kept.ts` as the page has it, `c`: the eye, `made`: where the picture was looked at from.
 */
function whole(T, w, h, c, tiles, made, full) {
  const wide = Math.max(...tiles.map((t) => t.w)) + 1, high = Math.max(...tiles.map((t) => t.h)) + 1;
  if (wide * high * tiles.length > 0xffffff) throw new Error('too many dots to number');
  const own = tiles.map((t, k) => { const code = new Int32Array(t.w * t.h); for (let j = 0; j < t.h; j += 1) for (let i = 0; i < t.w; i += 1) code[j * t.w + i] = 1 + i + wide * (j + high * k); return { ...t, under: code, over: code }; });
  const sheet = new Int32Array(w * h);
  if (T.lay(sheet, w, h, c, own, made[0], made[1], made[2], 0, 256, 0, 1, { light: 1, hides: 1, scattered: false, ground: 0, big: 0, full }) === 0) return null;
  const way = (x, y) => { const code = sheet[y * w + x] & 0xffffff; if (code === 0) return null; const q = code - 1, k = Math.floor(q / (wide * high)), j = Math.floor(q / wide) % high, i = q % wide, t = tiles[k]; if (t === undefined || i >= t.w || j >= t.h) return null; const a = t.left + ((i + 0.5) / t.w) * t.wide, b = t.low + ((j + 0.5) / t.h) * t.high, v = [t.nx + t.rx * a + t.ux * b, t.ny + t.ry * a + t.uy * b, t.nz + t.rz * a + t.uz * b], l = Math.hypot(...v); return v.map((s) => s / l); };
  const G = 6, cells = [];
  for (let y = 0; y + G < h; y += 3) for (let x = 0; x + G < w; x += 3) {
    const [p, q, r] = [way(x, y), way(x + G, y), way(x, y + G)];
    if (p === null || q === null || r === null) continue;
    const turn = p[0] * (q[1] * r[2] - q[2] * r[1]) + p[1] * (q[2] * r[0] - q[0] * r[2]) + p[2] * (q[0] * r[1] - q[1] * r[0]);
    cells.push([turn, Math.max(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), Math.hypot(p[0] - r[0], p[1] - r[1], p[2] - r[2]))]);
  }
  if (cells.length < 60) return null;
  const mid = cells.map((q) => q[1]).sort((a, b) => a - b)[cells.length >> 1];
  return { back: cells.filter(([turn]) => turn > 0.02 * mid * mid).length / cells.length, torn: cells.filter(([, d]) => d > 6 * mid).length / cells.length };
}
module.exports = { whole };
