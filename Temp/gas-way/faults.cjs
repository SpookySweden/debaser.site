// TWO FAULTS OF A MOVING PICTURE among the clouds, counted in cells: cloud in the sky where none stands (a ghost), and upright straight edges.
// Pure functions over pictures (cells: red, green, blue from the lowest byte up); nothing here knows how the clouds near by are made. The claims use them with the same view drawn fresh; at the end, a reading of a film's file alone.
//   node Temp/gas-way/faults.cjs <film.mp4> [every n-th picture, 1] [--json]
'use strict';
const light = (px) => { const out = new Float32Array(px.length); for (let i = 0; i < px.length; i += 1) { const c = px[i]; out[i] = (c & 255) * 0.3 + ((c >>> 8) & 255) * 0.55 + ((c >>> 16) & 255) * 0.15; } return out; };

/** Which cells look over the horizon: `rays` as `draw.ts` gasRays gives them, copied. (From among the clouds: over the level line.) */
function overHorizon(w, h, rays) {
  const { eye, at, across, down } = rays, away = Math.hypot(...eye), edge = away > 1 ? -Math.sqrt(1 - 1 / (away * away)) : 0, out = new Uint8Array(w * h);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    let up = 0, long = 0;
    for (let n = 0; n < 3; n += 1) { const d = at[n] + across[n] * (x + 0.5) + down[n] * (y + 0.5); up += (d * eye[n]) / away; long += d * d; }
    if (up / Math.sqrt(long) > edge) out[y * w + x] = 1;
  }
  return out;
}

const hue = (px, shift) => { const out = new Int16Array(px.length); for (let i = 0; i < px.length; i += 1) out[i] = (px[i] >>> shift) & 255; return out; };
/** The most of each cell's surroundings, `reach` cells every way: along the rows, then down. */
function most(from, w, h, reach) {
  const a = from.slice(), b = new Int16Array(from.length);
  for (let i = 1; i <= reach; i += 1) for (let y = 0; y < h; y += 1) for (let x = 0, at = y * w; x < w; x += 1, at += 1) { if (x >= i && from[at - i] > a[at]) a[at] = from[at - i]; if (x + i < w && from[at + i] > a[at]) a[at] = from[at + i]; }
  b.set(a);
  for (let i = 1; i <= reach; i += 1) for (let at = 0; at < b.length; at += 1) { if (at >= i * w && a[at - i * w] > b[at]) b[at] = a[at - i * w]; if (at + i * w < b.length && a[at + i * w] > b[at]) b[at] = a[at + i * w]; }
  return b;
}
const least = (from, w, h, reach) => { const out = most(from.map((v) => -v), w, h, reach); for (let i = 0; i < out.length; i += 1) out[i] = -out[i]; return out; };
/** The cells of `px` that are lighter, darker (unless `lighter`: then only those) or of another colour, by more than `by`, than anything `than` has within `reach` cells. */
function strange(px, than, w, h, reach, by = 14, lighter = false) {
  const mask = new Uint8Array(w * h);
  for (const shift of [0, 8, 16]) { const now = hue(px, shift), old = hue(than, shift), hi = most(old, w, h, reach), lo = lighter ? null : least(old, w, h, reach); for (let i = 0; i < mask.length; i += 1) if (now[i] > hi[i] + by || (lo !== null && now[i] < lo[i] - by)) mask[i] = 1; }
  return mask;
}
/** How many of `mask`'s cells there are, and how many of them stand alone or in a scatter (at most two of the four beside them are in it too), not in one body. */
function counted(mask, w, h) {
  let all = 0, dots = 0;
  for (let y = 1; y < h - 1; y += 1) for (let x = 1; x < w - 1; x += 1) { const i = y * w + x; if (mask[i] === 0) continue; all += 1; if (mask[i - 1] + mask[i + 1] + mask[i - w] + mask[i + w] <= 2) dots += 1; }
  return { all, dots };
}
/**
 * GHOSTS, over the horizon: cells of cloud in the moving picture with none in the same view drawn fresh for `reach` cells round. What is cloud is told by the same view of a world without any
 * (`bare`: the sky, its haze, the stars and the ring): a cell unlike anything that has close by. So a cloud a few cells aside of its place is none, nor a thin one that stands there.
 */
function ghosts(moved, fresh, bare, over, w, h, reach = 6) {
  const cloud = strange(moved, bare, w, h, 2), stands = new Int16Array(w * h), mask = new Uint8Array(w * h);
  for (let i = 0; i < stands.length; i += 1) stands[i] = fresh[i] === bare[i] ? 0 : 1;
  const near = most(stands, w, h, reach);
  for (let i = 0; i < mask.length; i += 1) if (over[i] === 1 && cloud[i] === 1 && near[i] === 0) mask[i] = 1;
  return { ...counted(mask, w, h), mask };
}
/** SPECKS, under the horizon: single light cells, lighter than anything the fresh picture has close by (rows of dots over the ball, a dissolve). */
function specks(moved, fresh, over, w, h, reach = 6) {
  const mask = strange(moved, fresh, w, h, reach, 14, true);
  for (let i = 0; i < mask.length; i += 1) if (over[i] === 1) mask[i] = 0;
  return { ...counted(mask, w, h), mask };
}

/**
 * LOOSE SCRAPS over the horizon: cells unlike the same view of a world without a cloud (`bare`), at least two and at most `most` of them hanging together (corners too), and with no other cloud
 * within a cell. (A single cell is the pattern's: a veil thins out in them.) `bright`: only scraps lighter than that on the whole; a veil's last cells are dim.
 */
function scraps(px, bare, over, w, h, most = 14, bright = 120) {
  const cloud = new Uint8Array(w * h), l = light(px), out = []; for (let i = 0; i < cloud.length; i += 1) if (px[i] !== bare[i]) cloud[i] = 1;
  for (let s = 0; s < cloud.length; s += 1) {
    if (cloud[s] !== 1) continue;
    const list = [s]; cloud[s] = 2; let edge = false, sum = 0;
    for (let n = 0; n < list.length; n += 1) {
      const i = list[n], x = i % w, y = (i / w) | 0; sum += l[i]; if (over[i] === 0 || x === 0 || y === 0 || x === w - 1 || y === h - 1) { edge = true; }
      for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) { const q = i + b * w + a; if (x + a >= 0 && x + a < w && q >= 0 && q < cloud.length && cloud[q] === 1) { cloud[q] = 2; list.push(q); } }
    }
    if (!edge && list.length >= 2 && list.length <= most && sum / list.length > bright) out.push({ x: s % w, y: (s / w) | 0, cells: list.length });
  }
  return out;
}

/**
 * UPRIGHT RUNS: more than `least` cells one under another where the light makes one and the same step (the way it goes, and at least `by`) between a column and the one beside it. The light is
 * evened over two columns and four cells downward: any two columns side by side hold the pattern's tones nearly evenly, so the pattern alone makes no step. An edge, not a slope: greatest
 * at this very column, and all but gone two columns off.
 */
function uprights(px, w, h, by = 14, least = 8) {
  const l = light(px), even = new Float32Array(w * h), step = new Float32Array(w * h), runs = [];
  for (let x = 0; x < w; x += 1) { let s = l[x] + l[w + x] + l[2 * w + x]; for (let y = 3; y < h; y += 1) { s += l[y * w + x]; even[(y - 3) * w + x] = s / 8; s -= l[(y - 3) * w + x]; } }
  for (let y = 0; y < h - 3; y += 1) for (let x = 2; x < w - 1; x += 1) { const i = y * w + x; step[i] = even[i] + even[i + 1] - even[i - 1] - even[i - 2]; }
  for (let x = 4; x < w - 3; x += 1) {
    let way = 0, from = 0, sum = 0;
    for (let y = 0; y <= h - 3; y += 1) {
      let d = 0;
      if (y < h - 3) {
        const i = y * w + x; d = step[i]; const s = Math.sign(d), a = d * s;
        if (a < by || step[i - 1] * s > a || step[i + 1] * s >= a || step[i - 2] * s > a / 2 || step[i + 2] * s > a / 2) d = 0;
      }
      const s = Math.sign(d);
      if (s !== way) { if (way !== 0 && y - from + 3 > least) runs.push({ x, y: from, long: y - from + 3, step: sum / (y - from) }); way = s; from = y; sum = 0; }
      sum += d;
    }
  }
  return runs;
}
/** Those runs the fresh picture hasn't: none of the same way within `reach` columns, by half as long beside it. */
const uprightsOver = (moved, fresh, reach = 6) => moved.filter((r) => !fresh.some((f) => Math.abs(f.x - r.x) <= reach && f.step * r.step > 0 && Math.min(f.y + f.long, r.y + r.long) - Math.max(f.y, r.y) > r.long / 2));

/**
 * LONE DOTS, with nothing to hold the picture against: cells lighter by `by` than the four that the sky's pattern has like them (four cells off, up, down and aside) and than those beside them, in the
 * rows down to `rows`, where at least six stand in a square of 16 (stars are sparser). A cloud seen through, or going by a scatter, is made of them.
 */
function lone(px, w, rows, by = 30) {
  const l = light(px), square = new Uint16Array(Math.ceil(w / 16) * Math.ceil(rows / 16));
  for (let y = 4; y < rows; y += 1) for (let x = 4; x < w - 4; x += 1) {
    const i = y * w + x, v = l[i] - by;
    if (v > l[i - 4] && v > l[i + 4] && v > l[i - 4 * w] && v > l[i + 4 * w] && v > (l[i - 1] + l[i + 1] + l[i - w] + l[i + w]) / 4) square[(y >> 4) * Math.ceil(w / 16) + (x >> 4)] += 1;
  }
  return square.reduce((sum, n) => sum + (n >= 6 ? n : 0), 0);
}
/** Each picture of a film's file as its cells (it shows them two for one): `see(f, cells)`. */
async function readFilm(file, see, w = 600, h = 323) {
  const ff = require('node:child_process').spawn('ffmpeg', ['-loglevel', 'error', '-i', file, '-vf', `scale=${w}:${h}:flags=area,format=rgba`, '-f', 'rawvideo', '-'], { stdio: ['ignore', 'pipe', 'inherit'] }), one = Buffer.alloc(w * h * 4);
  let have = 0, f = 0;
  for await (const part of ff.stdout) for (let at = 0; at < part.length;) { const n = Math.min(part.length - at, one.length - have); part.copy(one, have, at, at + n); at += n; have += n; if (have === one.length) { await see(f, new Uint32Array(one.buffer.slice(one.byteOffset, one.byteOffset + one.length))); f += 1; have = 0; } }
  return f;
}
/** The middle one of a list, and its greatest. */
const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1] ?? 0;

module.exports = { light, overHorizon, strange, ghosts, specks, scraps, uprights, uprightsOver, lone, readFilm, middle };
if (require.main === module) (async () => {
  setTimeout(() => process.exit(3), 170_000).unref();
  const [file, every = '1'] = process.argv.slice(2).filter((a) => a !== '--json'), [W, H] = [600, 323], all = [];
  // (The page keeps the horizon between a third and a half of the way down, from afar and from near: over the first third there is only sky.)
  await readFilm(file, (f, px) => { if (f % +every !== 0) return; const runs = uprights(px, W, H); all.push({ f, runs: runs.length, longest: Math.max(0, ...runs.map((r) => r.long)), dots: lone(px, W, Math.floor(H / 3)) }); });
  if (process.argv.includes('--json')) { console.log(JSON.stringify(all)); return; }
  console.log('second   upright runs, middle / most (longest)   lone dots in the sky, middle / most');
  for (let s = 0; s * 30 <= all[all.length - 1].f; s += 1) { const of = all.filter((a) => Math.floor(a.f / 30) === s); if (of.length > 0) console.log(`${String(s).padStart(6)}   ${String(middle(of.map((a) => a.runs))).padStart(12)} / ${String(Math.max(...of.map((a) => a.runs))).padStart(4)} (${String(Math.max(...of.map((a) => a.longest))).padStart(3)})   ${String(middle(of.map((a) => a.dots))).padStart(24)} / ${String(Math.max(...of.map((a) => a.dots))).padStart(5)}`); }
  for (const [what, name] of [['runs', 'most upright runs'], ['dots', 'most lone dots']]) console.log(`${name}: ${[...all].sort((a, b) => b[what] - a[what]).slice(0, 8).map((a) => `${(a.f / 30).toFixed(2)} s (${a[what]})`).join(', ')}`);
})();
