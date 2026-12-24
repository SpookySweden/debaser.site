// THE NEW GROUND: what the film showed. (1) THREADS: coming up from a world, one-cell lines hung from the lakes' edges, for a column of the picture remembered only one gap at a time. (2) WINDOWS: under a wall that stands in a lake the last
// few rows took what lay beside them, grass here and rock there. (3) FINS: walls that stand with their backs to us, laid before the ledge that hides them (the ice world at 1.02, at the picture's left foot).
//   node Temp/new-ground/threads.cjs            all three, and each planted back and seen; about half a minute
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads');
const { load, fly } = require('../terrain-readable/lib.cjs');
const W = 480, H = 270, NET = 'ground-net.ts';
const JOBS = [
  { name: '', plants: [] },
  { name: 'one gap to a column', plants: [[NET, '  const o = x * WAITING;\n', '  if (end >= top) return;\n  const o = x * WAITING;\n']] },
  { name: 'walls with their backs to us', fins: true, plants: [[NET, 'if (!above && facesAway(A, at, count)) return;', '']] },
  { name: 'fins as they are', fins: true, plants: [] },
  { name: 'walls without a foot', old: true, plants: [[NET, 'const FOOTING = 12;', 'const FOOTING = 0;'], [NET, 'if (long <= 0.7 && !above) return;', '']] },
];
const apart = (p, q) => Math.abs((p & 255) - (q & 255)) + Math.abs(((p >>> 8) & 255) - ((q >>> 8) & 255)) + Math.abs(((p >>> 16) & 255) - ((q >>> 16) & 255));
function look({ plants, fins, old }) {
  const L = load({ plants });
  L.FIN.READ.on = L.PAPER.on = L.GROUND.on = L.G.NOTED.on = true;
  // (That wall stood in a lake whose shore has moved with piece E: planted on the shores and in the light there were.)
  if (old) L.GROUND.shores = L.GROUND.bands = L.GROUND.hour = false;
  if (fins) {
    let cells = 0;
    fly(L, { kind: 'ice', nth: 1, away: 1.02, path: 'drag', frames: 1, skip: 40, W, H, clouds: false }, () => { for (let y = 230; y < H; y += 1) for (let x = 0; x < 110; x += 1) if (L.NET.LAID.what[y * W + x] === 200) cells += 1; });
    return cells;
  }
  let threads = 0, windows = 0, pictures = 0, walls = 0, n = -1;
  fly(L, { kind: 'temperate', nth: 9, path: 'trip', away: 1.008, frames: 480, every: 4, W, H, sunHigh: 0.4, clouds: false, pace: 3 }, (f) => {
    n += 1;
    const px = f.px, at = L.NET.LAID.what;
    pictures += 1;
    // (Coming up: a line one cell wide and three or more tall, the same ink left and right of it, over water or land. Not a wall's beds, seen from its end.)
    if (n * 4 >= 390) for (let x = 1; x < W - 1; x += 1) for (let y = 1, run = 0; y < H; y += 1) {
      const i = y * W + x;
      if (at[i] !== 255 && at[i] < 200 && apart(px[i - 1], px[i + 1]) < 12 && apart(px[i], px[i - 1]) > 40) { run += 1; if (run === 3) threads += 1; } else run = 0;
    }
    // (Near: land at most four cells wide between two bits of wall, water within eight rows under it. A strip of real grass between two walls, past a corner, is most of what is left.)
    if (n * 4 >= 180 && n * 4 < 360) for (let y = 1; y < H - 9; y += 1) for (let x = 1; x < W - 6; x += 1) {
      const i = y * W + x;
      if (at[i - 1] === 200) walls += 1;
      if (at[i - 1] !== 200 || at[i] >= 100) continue;
      let w = 1;
      while (w < 5 && at[i + w] < 100) w += 1;
      if (w > 4 || at[i + w] !== 200) continue;
      let wet = false;
      for (let d = 1; d <= 8 && !wet; d += 1) wet = at[i + d * W] === 100;
      if (wet) windows += w;
    }
  });
  return { threads, windows, pictures, walls };
}
if (!isMainThread) parentPort.postMessage(look(JOBS[workerData]));
else Promise.all(JOBS.map((_, n) => new Promise((done, bad) => new Worker(__filename, { workerData: n }).on('message', done).on('error', bad)))).then(([now, one, backs, fins, bare]) => {
  let red = 0;
  const say = (bad, text) => { if (bad) red += 1; console.log(`${bad ? 'RED' : 'ok '} ${text}`); };
  say(now.threads > THREADS || now.pictures < 100, `threads on the way up: ${now.threads} in the pictures from 390 on (at most ${THREADS})`);
  say(now.windows > WINDOWS || now.walls < 5000, `windows under walls that stand in water: ${now.windows} cells, beside ${now.walls} of wall (at most ${WINDOWS})`);
  say(one.threads <= THREADS, `planted "${JOBS[1].name}", seen: ${one.threads} threads`);
  say(bare.windows <= WINDOWS, `planted "${JOBS[4].name}", seen: ${bare.windows} cells`);
  say(fins > 5, `fins on the ice: ${fins} cells of wall where none faces us (at most 5)`);
  say(backs <= 40, `planted "${JOBS[2].name}", seen: ${backs} cells`);
  console.log(red ? `${red} RED` : 'ALL OK');
  process.exit(red ? 1 : 0);
});
const THREADS = 30, WINDOWS = 300;  // (THREADS: since D2 a map from orbit shows what is half as wide, and the thin tips of lakes count here: 23 of them; the planted fault gives 56.)
