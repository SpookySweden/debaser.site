/*
 * THE LAST GULF: a film (`film.cjs`) gone through picture by picture, TODAY on the left and NEW on the right.
 *   node Temp/last-gulf/film-count.cjs <film.mp4>
 * STAR-LIKE cells (brighter by a quarter than those round them) in each picture; the most by which their number changes from one picture to the next, and within a second (15 pictures), as a share of
 * the most there are; and how many come with nothing near by, in the picture before, that they can have come from (4 cells about).
 */
const { spawnSync } = require('node:child_process'), W = 776, H = 216, w = 384;
const raw = spawnSync('ffmpeg', ['-loglevel', 'error', '-i', process.argv[2], '-vf', `scale=${W}:${H}:flags=area,format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 2 ** 30 }).stdout, n = raw.length / (W * H);
for (const [name, x0] of [['today', 0], ['new', W - w]]) {
  const at = (f, x, y) => raw[f * W * H + y * W + x0 + x], many = [], fresh = [];
  for (let f = 0; f < n; f += 1) {
    let [s, c] = [0, 0];
    for (let y = 4; y < H - 4; y += 1) for (let x = 4; x < w - 4; x += 1) {
      const v = at(f, x, y); if (v < 76) continue;
      let sum = 0; for (let b = -2; b <= 2; b += 1) for (let a = -2; a <= 2; a += 1) sum += at(f, x + a, y + b); if (v - (sum - v) / 24 < 60) continue;
      s += 1; if (f === 0) continue;
      let from = false; for (let b = -4; b <= 4 && !from; b += 1) for (let a = -4; a <= 4; a += 1) if (at(f - 1, x + a, y + b) > v / 2) { from = true; break; }
      if (!from) c += 1;
    }
    many.push(s); fresh.push(c);
  }
  const jump = (k) => { let best = [0, 0]; for (let f = k; f < n; f += 1) { const d = Math.abs(many[f] - many[f - k]); if (d > best[0]) best = [d, f]; } return `${best[0]} (to ${(best[1] / 15).toFixed(1)} s)`; };
  const top = fresh.map((v, f) => [v, f]).sort((a, b) => b[0] - a[0]).slice(0, 4).map(([v, f]) => `${v} at ${(f / 15).toFixed(1)} s`).join(', ');
  console.log(`${name.padEnd(5)} ${n} pictures, stars ${Math.min(...many)} to ${Math.max(...many)}; most change in one picture ${jump(1)}, in a second ${jump(15)}; out of nothing ${(fresh.reduce((a, b) => a + b, 0) / n).toFixed(1)} a picture, most ${top}`);
}
