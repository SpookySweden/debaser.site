// NOTHING CHANGES PLACE on the way up: from nine heights, 6 m to 3 km, each look that shows the ground is asked what it met there, and the columns what truly lies at that place: one bend of the river, one rock face, one
// meadow. Of the looks standing a cell or more within a thing's edge at least 90 in 100 must say the same. Edges are told apart from mistakes by asking all round, a cell away.
//   node Temp/valley/place.cjs [--plant]     (--plant: the truth is asked 25 m to the east: it has to be seen)
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads');
const NAMES = ['the bend', 'the rock face', 'the meadow'], LEAST = 90;
if (isMainThread) {
  const plant = process.argv.includes('--plant'), rows = [];
  Promise.all([0, 1, 2, 3].map((p) => new Promise((done, bad) => new Worker(__filename, { workerData: { p, plant } }).on('message', (r) => rows.push(...r)).on('error', bad).on('exit', done)))).then(() => {
    rows.sort((a, b) => a.up - b.up); let bad = 0;
    for (const r of rows) console.log(`${String(Math.round(r.up)).padStart(5)} m up   ` + r.of.map(([ask, same], n) => { const v = (100 * same) / ask; if (ask >= 60 && v < LEAST) bad += 1; return `${NAMES[n]} ${ask < 60 ? '(not to be seen)' : `${v.toFixed(1)} in 100 of ${ask}`}`; }).join('   '));
    console.log(bad ? `FAIL PLACE  ${bad} of these under ${LEAST} in 100` : `ok   PLACE  everything seen from every height is what lies there${plant ? ' (AND THE PLANT WAS NOT SEEN)' : ''}`); process.exitCode = bad ? 1 : 0;
  });
} else {
  const { p, plant } = workerData, W = 384, H = 216, ss = 3, land = require('./land.cjs')(require('./make.cjs').kept(3)), { ON } = land, D = require('./draw.cjs')(land, W, H, ss), { by, toSun } = require('./scenes.cjs'), L = land.L, out = [];
  // (The bend at 1,914 m; the scree and face east of it; the meadow inside the loop.)
  const T = by(L, 1914, 0), spots = [[T[0], T[1], 60], [L.face[0], L.face[1], 70], [T[0] + 75, T[1] - 10, 45]], kindOf = (on) => (on === 30 ? 0 : on === ON.ROCK || on === ON.SCREE ? 1 : on === ON.GRASS || on === ON.SEDGE || on === ON.REED || on === ON.DRY ? 2 : 3);
  const o = {}, g = {}, truly = (x, y) => { if (plant) x += 25; if (land.wetAt(x, y) > 0.03) return 0; land.ground(x, y, g); const cut = g.cut, z = g.z, a = land.high(x + 1, y) - land.high(x - 1, y), b = land.high(x, y + 1) - land.high(x, y - 1); void z; land.matter(x, y, o); return kindOf(land.top(o, x, y, cut, Math.sqrt(a * a + b * b) / 2, 0.5)); };
  const ups = [6, 20, 60, 150, 300, 600, 1000, 1800, 3000];
  for (let n = p; n < ups.length; n += 4) {
    const up = ups[n], row = { up, of: [] };
    for (let s = 0; s < 3; s += 1) {
      const [X0, Y0, R] = spots[s], pitch = 62 * Math.PI / 180, d = up / Math.tan(pitch), f = D.draw({ x: X0, y: Y0 - d, z: land.high(X0, Y0) + up, yaw: Math.PI / 2, pitch: -pitch, wide: 74 }, toSun(200, 38), 0, { calm: true }), v = f.view; let [ask, same] = [0, 0];
      for (let y = 1; y < H * ss; y += up < 200 ? 5 : 1) for (let x = 1; x < W * ss; x += up < 200 ? 5 : 1) {
        const i = y * f.SW + x; if (f.KB[i] !== 1) continue; const a = (x + 0.5 - (W * ss) / 2) / v.foc, b = (y + 0.5 - v.SH / 2) / v.foc, w = 1 / f.ZB[i], X = v.ex + (v.fx + a * v.rx + b * v.dxx) * w, Y = v.ey + (v.fy + a * v.ry + b * v.dyy) * w;
        if ((X - X0) ** 2 + (Y - Y0) ** 2 > R * R) continue;
        const cell = Math.max(0.6, (w / v.foc) * ss * 1.5), t = truly(X, Y); if (t !== s || truly(X + cell, Y) !== t || truly(X - cell, Y) !== t || truly(X, Y + cell) !== t || truly(X, Y - cell) !== t) continue;
        ask += 1; if (kindOf(f.TOP[i]) === s) same += 1;
      }
      row.of.push([ask, same]);
    }
    out.push(row);
  }
  parentPort.postMessage(out);
}
