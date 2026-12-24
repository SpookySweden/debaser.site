// THE NEW GROUND: one piece of water, one ink. (1) The sand world from orbit, where film-A's lake lay in white, violet and blue cells: how many pairs of neighbouring water cells by day differ plainly in light. (2) The sea's bed stays
// where it is in a tile that also holds a lake (it came up to nought, and the sea lay in lighter squares off the green and the ocean world's coasts).
//   node Temp/new-ground/water.cjs            both claims, and their two planted faults seen red; a few seconds
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads');
const { load, fly } = require('../terrain-readable/lib.cjs');
const W = 480, H = 270, MOST = 20; // (Pairs in eight pictures: a sheet of ice beside water may be some.)
const lum = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
function look(plants, water) {
  const L = load({ plants });
  L.FIN.READ.on = L.GROUND.on = L.G.NOTED.on = true;
  L.GROUND.water = water;
  // (The planted fault lay on the sand world's shallow pools, which run dry since piece E: with them back it is seen.)
  if (!water) L.GROUND.shores = false;
  let pairs = 0, cells = 0, raised = 0, beds = 0;
  fly(L, { kind: 'desert', nth: 4, path: 'trip', away: 1.006, frames: 420, upto: 85, every: 12, W, H, clouds: false, pace: 3 }, (f) => {
    const at = L.NET.LAID.what;
    // (Not at the night's edge: there each cell has its own hour.)
    const day = (i) => { const o = [0, 0, 0]; if (!L.NET.placeOf(i, o)) return false; const l = Math.hypot(...o), s = L.NET.sunNow(); return (o[0] * s[0] + o[1] * s[1] + o[2] * s[2]) / l > 0.3; };
    // (Nor along the shore: a cell there is laid soft, partly in the land's ink, and beside pale salt that is plain to see. What is asked is whether a lake is one inside.)
    const inside = (x, y) => { for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) if (at[(y + b) * W + x + a] !== 100) return false; return true; };
    for (let y = 1; y < H - 2; y += 1) for (let x = 1, i = y * W + 1; x < W - 2; x += 1, i += 1) if (at[i] === 100) {
      cells += 1;
      for (const [j, a, b] of [[i + 1, 1, 0], [i + W, 0, 1]]) if (at[j] === 100 && inside(x, y) && inside(x + a, y + b) && Math.abs(lum(f.px[i]) - lum(f.px[j])) > 14 && day(i)) pairs += 1;
    }
  });
  for (const [kind, away] of [['ocean', 1.5], ['temperate', 2.2]]) fly(L, { kind, nth: 0, away, path: 'drag', frames: 1, skip: 40, W, H, clouds: false }, (f) => {
    const walk = (t) => { if (t === null || t.asked) return; const n = t.sheet?.net; if (n) for (let k = 0; k < n.h.length; k += 1) { const j = (k / 33) | 0, i = k % 33, bed = t.sheet.height[j * 2 * 65 + i * 2]; if (n.wet[k] > 250 && bed < -0.1) { beds += 1; if (n.h[k] > bed + 0.05 && n.h[k] < 0.004) raised += 1; } } t.children.forEach(walk); };
    for (const s of f.ts.seen.values()) s.tiles?.roots.forEach(walk);
  });
  return { pairs, cells, raised, beds };
}
const JOBS = [[[], true], [[], false], [[['ground-net.ts', 'if (LEVEL[k] > 0 && LEVEL[k] > H[k]', 'if (LEVEL[k] > H[k]']], true]];
if (!isMainThread) parentPort.postMessage(look(...JOBS[workerData]));
else Promise.all(JOBS.map((_, n) => new Promise((done, bad) => new Worker(__filename, { workerData: n }).on('message', done).on('error', bad)))).then(([now, dashes, bed]) => {
  let red = 0;
  const say = (bad, text) => { if (bad) red += 1; console.log(`${bad ? 'RED' : 'ok '} ${text}`); };
  say(now.pairs > MOST || now.cells < 5000, `lakes in one ink: ${now.pairs} pairs of water cells that differ, of ${now.cells} cells (at most ${MOST})`);
  say(now.raised > 0 || now.beds < 1000, `the sea's bed lies where it lies: ${now.raised} of ${now.beds} places come up to nought`);
  say(dashes.pairs <= MOST, `planted, the sun in single cells and depths in pools: ${dashes.pairs} pairs`);
  say(bed.raised === 0, `planted, a bed raised by a lake elsewhere in its tile: ${bed.raised} places`);
  console.log(red ? `${red} RED` : 'ALL OK');
  process.exit(red ? 1 : 0);
});
