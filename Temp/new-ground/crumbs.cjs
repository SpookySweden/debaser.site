// THE NEW GROUND, piece B: no crumbs of light. The land painted by its light alone (plain, shade, sunlit: in memory only), over many views; every patch of light or shade, and every hole in one, that lies free on the land and is smaller than it may be
// (40 cells near the ground, 60 from COUNTRY up: 0.0004 radians a cell) is counted.
// And no rings: no tone of the land changes where neither its kind nor its light does.
//   node Temp/new-ground/crumbs.cjs --prove          both claims and their planted faults, under a minute
//   node Temp/new-ground/crumbs.cjs [plant] [--say]  the count over all views
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads');
const VIEWS = [['temperate', 0], ['desert', 4], ['ice', 0], ['temperate', 1], ['airless', 0], ['volcanic', 0], ['ocean', 0]].flatMap(([kind, nth]) => [2.2, 1.5, 1.1, 1.02, 1.006].map((away) => ({ kind, nth, away })));
const PAINT = [['ground-net.ts', "  const { tone, bare, haze, gi } = PATCH;\n", "  if (what < 9) return 0xff000001 + (what === 0 ? shaded : what === 2 ? 7 : 9);\n  const { tone, bare, haze, gi } = PATCH;\n"], ['ground-net.ts', '    if (gapEnd[x] - gapTop[x] < MISSED || gapWall[x] > 0) continue;', '    if (x >= 0) continue;']];
const W = 480, H = 270;
if (!isMainThread) {
  const { load, fly } = require('../terrain-readable/lib.cjs');
  const own = require('./plants.cjs')[workerData.plant] ?? [];
  // (The picture as it is, to be laid beside the painted one; without haze, night or shadow's fading being taken for a ring: only neighbours that differ plainly.)
  const [L, R] = [[...PAINT, ...own], own].map((plants) => { const l = load({ plants }); l.FIN.READ.on = l.GROUND.on = l.G.NOTED.on = true; return l; });
  const lum = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
  const out = [];
  for (const v of workerData.views) fly(L, { ...v, path: 'drag', frames: 1, skip: 40, W, H, clouds: false }, (f) => {
    const px = f.px, on = L.NET.LAID.what, seen = new Uint8Array(W * H), limit = v.away >= 1.1 ? 60 : 40, crumbs = [];
    for (let s = 0; s < W * H; s += 1) {
      const c = px[s] - 0xff000001;
      if (seen[s] || on[s] === 255 || c < 0 || c > 2) continue;
      const list = [s]; seen[s] = 1; let free = true;
      for (let q = 0; q < list.length; q += 1) {
        const k = list[q], x = k % W, y = (k / W) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
          const X = x + dx, Y = y + dy, r = Y * W + X;
          if (X < 0 || Y < 0 || X >= W || Y >= H || on[r] === 255) { free = false; continue; }
          if (dx * dy !== 0 && px[r] - 0xff000001 !== c) continue;
          const d = px[r] - 0xff000001;
          if (d === c) { if (!seen[r]) { seen[r] = 1; list.push(r); } } else if (d < 0 || d > 2) free = false; // (It ends at water, a wall or the sky: that is their edge, not its own.)
        }
      }
      if (free && list.length < limit) crumbs.push([list.length, s % W, (s / W) | 0, c]);
    }
    let rings = 0;
    fly(R, { ...v, path: 'drag', frames: 1, skip: 40, W, H, clouds: false }, (g) => {
      const what = R.NET.LAID.what, s = R.NET.sunNow(), o = [0, 0, 0];
      // (By full day: at the night's edge each cell has its own hour.)
      const day = (i) => R.NET.placeOf(i, o) && (o[0] * s[0] + o[1] * s[1] + o[2] * s[2]) / Math.hypot(...o) > 0.25;
      for (let y = 0; y < H - 1; y += 1) for (let x = 0, i = y * W; x < W - 1; x += 1, i += 1) for (const j of [i + 1, i + W]) if (what[i] < 100 && what[i] === what[j] && px[i] === px[j] && px[i] - 0xff000001 >= 0 && px[i] - 0xff000001 < 3 && Math.abs(lum(g.px[i]) - lum(g.px[j])) > 9 && day(i) && day(j)) { rings += 1; if (rings % 200 === 1 && workerData.where) console.log(v.kind, v.away, i % W, y, what[i], (g.px[i] >>> 0).toString(16), (g.px[j] >>> 0).toString(16)); }
    });
    out.push({ rings, view: `${v.kind} ${v.nth} ${v.away}`, n: crumbs.length, cells: crumbs.reduce((a, b) => a + b[0], 0), crumbs });
  });
  parentPort.postMessage(out);
} else {
  const job = (plant, views, k, of) => new Promise((done, bad) => new Worker(__filename, { workerData: { where: process.argv.includes('--say'), plant, views: views.filter((_, i) => i % of === k) } }).on('message', done).on('error', bad));
  const sum = (all) => ({ n: all.reduce((a, b) => a + b.n, 0) / all.length, rings: all.reduce((a, b) => a + b.rings, 0) / all.length });
  if (process.argv.includes('--prove')) {
    // (Fifteen views, the net as it is and with each fault planted, side by side: under a minute.)
    const views = VIEWS.slice(0, 15), MOST = 10, RINGS = 15;
    (async () => {
      const [a, b, left, rings, finely] = await Promise.all([job(undefined, views, 0, 2), job(undefined, views, 1, 2), job('crumbs left', views, 1, 2), job('rings back', views, 1, 3), job('light read finely', views, 1, 3)]);
      const now = sum([...a, ...b]), half = sum(b), l = sum(left), r = sum(rings), f = sum(finely), same = sum([...a, ...b].filter((x) => finely.some((y) => y.view === x.view)));
      let red = 0;
      const say = (bad, text) => { if (bad) red += 1; console.log(`${bad ? 'RED' : 'ok '} ${text}`); };
      say(now.n > MOST, `crumbs of light: ${now.n.toFixed(1)} a picture (at most ${MOST})`);
      say(now.rings > RINGS, `rings: ${now.rings.toFixed(1)} pairs of neighbouring cells a picture whose tone changes though kind and light are one (at most ${RINGS})`);
      say(l.n < half.n * 1.15, `planted, the crumbs left lying: ${l.n.toFixed(1)}, against ${half.n.toFixed(1)} in the same pictures`);
      say(r.rings <= RINGS * 3, `planted, a tone to every so much of height: ${r.rings.toFixed(0)} pairs`);
      say(f.n < same.n * 1.5, `planted, the light read off each tile's own fine slope: ${f.n.toFixed(1)}, against ${same.n.toFixed(1)}`);
      console.log(red ? `${red} RED` : 'ALL OK');
      process.exit(red ? 1 : 0);
    })();
  } else {
    const plant = process.argv[2]?.startsWith('--') ? undefined : process.argv[2];
  Promise.all([0, 1, 2, 3].map((k) => job(plant, VIEWS, k, 4))).then((r) => {
    const all = r.flat().sort((a, b) => b.n - a.n), n = all.reduce((a, b) => a + b.n, 0);
    if (process.argv.includes('--say')) for (const a of all) console.log(a.view, a.n, 'rings', a.rings, a.cells, JSON.stringify(a.crumbs.slice(0, 3)));
    console.log(`${n} crumbs of light in ${all.length} pictures, ${(n / all.length).toFixed(2)} a picture; the most in one ${all[0].n} (${all[0].view}); of one to four cells: ${all.reduce((a, b) => a + b.crumbs.filter((c) => c[0] < 5).length, 0)}`);
  });
  }
}
