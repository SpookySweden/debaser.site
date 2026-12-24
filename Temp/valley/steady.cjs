// THE WALK'S LAW: as one moves slowly a cell's colour may only change because something else is now in it. At moments of the walk two pictures a thirtieth of a second apart (4.7 cm of way), the wind and the water's
// waves held still: every cell that holds land in the second is followed back to where that very place stood in the first; only places that stood square on a cell in both are asked (within 0.15 of a cell, as the site's
// own flicker meter does), and only if the same place is what was seen there (not a blade or a stone in front of it). CHANGED: more than 12 of 255 in red, green or blue. At most 5 in 100 may.
//   node Temp/valley/steady.cjs [--plant grain|tone] [--size 384x216]      (about a minute, four at once; a plant is a fault put in on purpose: it has to be seen)
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; }, MOST = 5;
if (isMainThread) {
  const plant = opt('plant', ''), rows = [], all = [0, 1, 2, 3].map((p) => new Promise((done, bad) => new Worker(__filename, { workerData: { p, plant, size: opt('size', '384x216'), scene: opt('scene', 'walk'), ss: Number(opt('ss', 4)) } }).on('message', (r) => rows.push(...r)).on('error', bad).on('exit', done)));
  Promise.all(all).then(() => {
    rows.sort((a, b) => a.t - b.t); const sum = (k) => rows.reduce((a, r) => a + r[k], 0), of = (a, b) => ((100 * a) / Math.max(1, b)).toFixed(1);
    for (const r of rows) console.log(`${r.t.toFixed(1).padStart(5)} s   changed ${of(r.changed, r.asked).padStart(5)} in 100 of ${r.asked}   ground ${of(r.kinds[1][1], r.kinds[1][0])}, stones ${of(r.kinds[2][1], r.kinds[2][0])}, blades ${of(r.kinds[3][1], r.kinds[3][0])}   within a cell of there ${of(r.far, r.asked)}`);
    const got = +of(sum('changed'), sum('asked')), worst = Math.max(...rows.map((r) => +of(r.changed, r.asked))), ok = got <= MOST, over = rows.filter((r) => +of(r.changed, r.asked) > MOST).length;
    console.log(`${ok ? 'ok  ' : 'FAIL'} STEADY  ${got} in 100 change over the walk (at most ${MOST}); ${over} of ${rows.length} moments are over it by themselves, the worst ${worst}${plant ? `, with the fault "${plant}"` : ''}`); process.exitCode = ok ? 0 : 1;
  });
} else {
  const { p, plant, size, scene } = workerData, [W, H] = size.split('x').map(Number), ss = workerData.ss, { kept } = require('./make.cjs'), land = require('./land.cjs')(kept(3)), D = require('./draw.cjs')(land, W, H, ss), at = require('./scenes.cjs').SCENES[scene].make(land), out = [];
  const shot = (t) => { const s = at(t), f = D.draw(s.cam, s.sun, 0, { ...s.opt, calm: true }), n = W * H, Z = new Float32Array(n), K = new Uint8Array(n), px = f.px.slice(); for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const i = (y * ss + (ss >> 1)) * f.SW + x * ss + (ss >> 1), k = y * W + x; Z[k] = f.ZB[i]; K[k] = f.WB[i] > f.ZB[i] ? 9 : f.KB[i]; } 
    if (plant) for (let k = 0; k < n; k += 1) if (K[k] > 0 && K[k] < 9) { const by = plant === 'grain' ? ((k * 7 + ((k / W) | 0) * 3) % 16) * 2.4 - 18 : ((s.cam.x * 9) % 1) * 30; px[k] = [0, 8, 16].reduce((a, b) => a | (Math.max(0, Math.min(255, ((px[k] >>> b) & 255) + by)) << b), 0) >>> 0; } // (grain: a grain that stands on the screen; tone: a tone that goes by where one stands)
    return { Z, K, px, v: f.view }; };
  const placeOf = (f, x, y) => { const v = f.v, w = f.Z[y * W + x], a = (x * ss + (ss >> 1) + 0.5 - (W * ss) / 2) / v.foc, b = (y * ss + (ss >> 1) + 0.5 - v.SH / 2) / v.foc, d = 1 / w; return [v.ex + (v.fx + a * v.rx + b * v.dxx) * d, v.ey + (v.fy + a * v.ry + b * v.dyy) * d, v.ez + (v.fz + b * v.dzz) * d]; };
  for (let n = p; n < 12; n += 4) {
    const t = 0.7 + n * 2.1, A = shot(t), B = shot(t + 1 / 30), v = A.v, row = { t, asked: 0, changed: 0, far: 0, kinds: { 1: [0, 0], 2: [0, 0], 3: [0, 0] } };
    const diff = (a, b) => Math.max(Math.abs((a & 255) - (b & 255)), Math.abs(((a >>> 8) & 255) - ((b >>> 8) & 255)), Math.abs(((a >>> 16) & 255) - ((b >>> 16) & 255)));
    for (let y = 1; y < H - 1; y += 1) for (let x = 1; x < W - 1; x += 1) {
      const k = y * W + x, kind = B.K[k]; if (kind < 1 || kind > 3) continue;
      const P = placeOf(B, x, y), X = P[0] - v.ex, Y = P[1] - v.ey, Q = P[2] - v.ez, deep = X * v.fx + Y * v.fy + Q * v.fz; if (deep < 0.2) continue;
      const u = ((W * ss) / 2 + ((X * v.rx + Y * v.ry) * v.foc) / deep - (ss >> 1) - 0.5) / ss, w = (v.SH / 2 + ((X * v.dxx + Y * v.dyy + Q * v.dzz) * v.foc) / deep - (ss >> 1) - 0.5) / ss, i = Math.round(u), j = Math.round(w);
      if (i < 1 || j < 1 || i > W - 2 || j > H - 2 || Math.abs(u - i) > 0.15 || Math.abs(w - j) > 0.15) continue;
      const q = j * W + i; if (A.K[q] !== kind || Math.abs(A.Z[q] * deep - 1) > 0.02) continue;
      row.asked += 1; row.kinds[kind][0] += 1; if (diff(A.px[q], B.px[k]) <= 12) continue;
      row.changed += 1; row.kinds[kind][1] += 1; let near = false; for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) if (diff(A.px[q + b * W + a], B.px[k]) <= 12) near = true; if (!near) row.far += 1;
    }
    out.push(row);
  }
  parentPort.postMessage(out);
}
