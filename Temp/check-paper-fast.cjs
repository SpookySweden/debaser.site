// PAPER FAST (docs/lanes/paper-fast/): paper land inside its budget, and its last flickers. Files it reads and plants on: app/lib/backdrops/starfieldplus/terrain/paper.ts, paper-shadow.ts,
// globe.ts. Its bench is Temp/terrain-readable/lib.cjs and flicker.cjs, Temp/paper-fast/count.cjs and walls.cjs.
//   AIMED   every plant's text is still in its file
//   WORK    a picture's work, counted and not timed (so the machine does not matter): its samples, the land's cells asked one by one, those of them that work a slope out
//   SUN     the shadows are not worked out again while the sun has gone less than a cell's worth: for a sun gone 0.005 radians no wide tile's are, for one gone 0.2 they are
//   TONE    dragged low over the land, the sun standing, at most 0.3% of the walls' columns are another tone than the picture before (film 4's code: up to 1.3%)
//   SLIVER  no wall stands in the picture one cell wide (film 4's code: 0.2% of the columns)
//   RISES   coming down, the edges do not go all at once: from one picture to the next no more than a fifth of them (film 4's code: a third, where the land begins to stand)
//   LAKE    a lake is three sheets of water, each darker than the one round it
// Run: npm run checks -- --names check-paper-fast.cjs   (or: node Temp/check-paper-fast.cjs; --plants runs every plant, four at a time; PAPER_REV=<commit>: the claims on that commit's code)
const path = require('node:path');
const { spawn } = require('node:child_process');
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads');
const lib = require('./terrain-readable/lib.cjs');
const { load, fly, TERRAIN, text } = lib;

const P = 'paper.ts';
const PLANTS = [
  { n: 1, red: 'WORK', what: 'every cell of land asked, plain sheet or not', at: [[P, 'const quick = !turns;', 'const quick = false;']] },
  { n: 2, red: 'WORK', what: 'a slope worked out however far the edge', at: [[P, 'const climb1 = 0.6 * Math.max(ax1, ay1) + 0.4 * (ax1 + ay1) + 1e-9;', 'const climb1 = 99;']] },
  { n: 3, red: 'WORK', what: 'the samples as near as the readable ground has them', at: [[P, 'PAPER_STRIDE = 6', 'PAPER_STRIDE = 4']] },
  { n: 4, red: 'SUN', what: 'the shadows done again for every small way the sun goes', at: [['paper-shadow.ts', 'return went > Math.min(SUN_WENT_MOST, (WORTH * t.side * mu * mu) / SPAN) ? 1 : 0;', 'return 1;']] },
  { n: 5, red: 'TONE', what: "a wall's light goes by the screen's columns", at: [[P, 'const tone = lean < 0 ? LIT : DARK;', 'const tone = lean + Math.sin(i * 0.13) * 1.5 < 0 ? LIT : DARK;']] },
  { n: 6, red: 'SLIVER', what: 'a wall one cell wide is left standing', at: [[P, 'if (cWall[k] === STOOD && cWall[k - 1] !== STOOD && cWall[k + 1] !== STOOD)', 'if (cWall[k] === 7)']] },
  { n: 7, red: 'RISES', what: 'the near ground\'s thick sheets come in all in one picture', at: [[P, 'const NEAR_FROM = RISES_FROM;', 'const NEAR_FROM = 0.2;'], [P, 'Math.min(0.02 * near, seen * seen)', 'Math.min(0.02, seen * seen)']] },
  { n: 8, red: 'LAKE', what: 'a lake is one flat tone', at: [[P, 'const LAKE_TONES = [0.93, 0.85];', 'const LAKE_TONES = [1, 1];']] },
];
const PLANT = Number(process.env.PAPER_PLANT ?? 0);
const REV = process.env.PAPER_REV;
/** The most of each a picture may ask for (a tenth over what it asked when this was written). */
const MOST = { 'temperate 1.012': [30000, 10500], 'temperate 1.5': [22500, 17800], 'ice 1.5': [32500, 24500], 'desert 1.5': [29500, 24500], 'temperate 2.2': [10300, 8200] };
const CLAIMS = {
  WORK(L, plants) {
    const views = Object.keys(MOST).map((v) => { const [kind, away] = v.split(' '); return [kind, kind === 'ice' ? 1 : 0, Number(away)]; });
    const got = require('./paper-fast/count.cjs').count(views, lib, plants);
    let samples = 0;
    fly(L, { kind: 'temperate', nth: 0, away: 1.5, path: 'still', frames: 1, clouds: false }, (f) => { samples = f.probe.PROBE_AT.GW * Math.ceil(f.H / f.probe.PROBE_AT.SN + 1); });
    let ok = samples <= 4000;
    const said = Object.entries(MOST).map(([view, [asked, near]]) => {
      const a = got[view]['land cells asked'];
      const b = got[view]['...near an edge'];
      if (!(a > 1000 && a <= asked && b <= near)) ok = false;
      return `${view} ${a} (${asked}), ${b} (${near})`;
    });
    return [ok, `${samples} samples (4000 at most); land cells asked, and slopes: ${said.join('; ')}`];
  },
  SUN(L) {
    // (The tiles in view with their shadows, and the same after the sun has gone a little way: which are worked out again.)
    const { castSome } = L.SHADOW;
    const out = [];
    fly(L, { kind: 'temperate', nth: 0, away: 1.5, path: 'still', frames: 1, clouds: false, sunHigh: 0.8 }, (f) => {
      const wt = [...f.ts.seen.values()][0].tiles;
      const all = [];
      const walk = (t) => { if (t.cast !== null && !t.castRough && t.level <= 3) all.push(t); for (const c of t.children) if (c !== null) walk(c); };
      wt.roots.forEach(walk);
      const s = all[0].castSun;
      const mu = (t) => { const q = new Float64Array(3); L.TL.facePoint(t.face, t.a0 + t.side / 2, t.b0 + t.side / 2, q); return q[0] * s[0] + q[1] * s[1] + q[2] * s[2] - t.side * 0.5; };
      const high = all.filter((t) => mu(t) > 0.45);
      const e = Math.hypot(s[0], s[1]);
      for (const way of [0.005, 0.2]) {
        const was = high.map((t) => t.cast);
        const now = [s[0] - (s[1] / e) * way, s[1] + (s[0] / e) * way, s[2]];
        castSome(wt, high, ...now, f.clock, 1e9, () => 0, Uint8Array.from({ length: 256 }, (_, b) => b), f.ts.frame);
        out.push(high.filter((t, k) => t.cast !== was[k]).length);
      }
      out.push(high.length);
    });
    return [out[2] >= 5 && out[0] === 0 && out[1] === out[2], `of ${out[2]} wide tiles under a high sun ${out[0]} are done again when it has gone 0.005 radians (none), ${out[1]} when 0.2 (all)`];
  },
  TONE(L) {
    const { walls, VIEWS } = require('./paper-fast/walls.cjs');
    const got = VIEWS.map((v) => walls(L, lib, require('./terrain-readable/flicker.cjs'), v, 14));
    return [Math.max(...got.map((g) => g.tone)) <= 0.3 && Math.min(...got.map((g) => g.same)) > 5000, `${got.map((g) => g.tone.toFixed(2)).join(', ')}% of the walls' columns change their tone a picture (0.3 at most)`];
  },
  SLIVER(L) {
    const { walls, VIEWS } = require('./paper-fast/walls.cjs');
    const got = [VIEWS[0], VIEWS[1], VIEWS[4]].map((v) => walls(L, lib, require('./terrain-readable/flicker.cjs'), v, 10));
    return [Math.max(...got.map((g) => g.sliver)) <= 0.01, `${got.map((g) => g.sliver.toFixed(3)).join(', ')}% of the walls' columns stand one cell wide (0.01 at most)`];
  },
  RISES(L) {
    let worst = 0;
    let at = 0;
    for (const [kind, nth] of [['desert', 0], ['temperate', 0]]) {
      let was = 0;
      fly(L, { kind, nth, path: 'down', away: 1.006, frames: 240, upto: 160, clouds: false }, (f) => {
        const E = L.PAPERS.edgeCells();
        let n = 0;
        for (let i = 0; i < f.W * f.H; i += 1) if (E[i] !== 0) n += 1;
        if (f.n > 110 && was > 1000 && 1 - n / was > worst) { worst = 1 - n / was; at = f.n; }
        was = n;
      });
    }
    return [worst <= 0.2, `coming down, at most ${(100 * worst).toFixed(0)}% of the edges' cells go in one picture (${at}; 20 at most)`];
  },
  LAKE(L) {
    let tones = [];
    fly(L, { kind: 'temperate', nth: 0, away: 1.012, path: 'still', frames: 1, clouds: false }, (f) => {
      // (The lake before the place: its middle rows, from the shore in; the colours it has, each of at least 300 cells.)
      const { sBiome, sH, PROBE_AT: { GW, SN } } = f.probe;
      const count = new Map();
      for (let y = 170; y < f.H - 6; y += 1) for (let x = 100; x < 360; x += 1) {
        const s = ((y / SN) | 0) * GW + ((x / SN) | 0);
        if ([s, s + 1, s + GW, s + GW + 1].some((k) => sBiome[k] !== 2 || Math.abs(sH[k] - 0.152) > 0.002)) continue;
        const c = f.px[y * f.W + x];
        // (By its light, haze and all: steps of four are one tone.)
        const light = Math.round((0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255)) / 4);
        count.set(light, (count.get(light) ?? 0) + 1);
      }
      tones = [...count].filter(([, n]) => n >= 300).sort((a, b) => b[0] - a[0]);
    });
    return [tones.length >= 3 && tones[0][0] - tones[tones.length - 1][0] >= 4, `the lake has ${tones.length} tones of 300 cells or more, ${tones.map(([l, n]) => `${l * 4} (${n})`).join(', ')} (three at least, 16 apart)`];
  },
};

if (!isMainThread) {
  const plants = PLANTS.find((p) => p.n === workerData.plant)?.at ?? [];
  const L = load({ plants, rev: workerData.rev });
  L.FIN.READ.on = true;
  L.PAPER.on = true;
  parentPort.postMessage([workerData.name, ...CLAIMS[workerData.name](L, plants)]);
} else if (process.argv.includes('--plants')) {
  let bad = 0;
  let next = 0;
  const only = process.argv[process.argv.indexOf('--plants') + 1];
  const list = only === undefined ? PLANTS : PLANTS.filter((p) => only.split(',').includes(String(p.n)));
  const one = (p) => new Promise((done) => {
    const c = spawn(process.execPath, [__filename], { env: { ...process.env, PAPER_PLANT: String(p.n), PAPER_ONLY: p.red } });
    let out = '';
    c.stdout.on('data', (d) => (out += d));
    c.stderr.on('data', (d) => (out += d));
    c.on('close', () => {
      // (A plant that only breaks the code proves nothing.)
      const red = out.split('\n').find((l) => l.startsWith(`FAIL ${p.red}`) && !/Error:/.test(l));
      if (red === undefined) bad += 1;
      console.log(`PLANT ${p.n} (${p.what}): ${red !== undefined ? 'red as wanted' : 'NOT RED'}\n    ${(red ?? out.trim().split('\n').pop() ?? '').slice(0, 260)}`);
      done();
    });
  });
  Promise.all(Array.from({ length: 4 }, async () => { while (next < list.length) await one(list[next++]); })).then(() => {
    console.log(bad === 0 ? 'check-paper-fast --plants: every plant turned its claim red' : `${bad} plant(s) did not`);
    process.exit(bad === 0 ? 0 : 1);
  });
} else {
  let failed = 0;
  const claim = (name, ok, said) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(7)} ${said}`); if (!ok) failed += 1; };
  for (const p of PLANTS) for (const [file, from] of p.at) if (!text(path.join(TERRAIN, file)).includes(from)) claim('AIMED', false, `plant ${p.n}: its text is gone from ${file}: ${from.slice(0, 60)}`);
  if (failed === 0) claim('AIMED', true, `${PLANTS.length} plants, each text in its file`);
  const names = Object.keys(CLAIMS).filter((n) => process.env.PAPER_ONLY === undefined || process.env.PAPER_ONLY.split(',').includes(n));
  let next = 0;
  const run = async () => {
    while (next < names.length) {
      const name = names[next++];
      await new Promise((done) => new Worker(__filename, { workerData: { name, plant: PLANT, rev: REV } }).on('message', ([n, ok, said]) => claim(n, ok, said)).on('error', (e) => { claim(name, false, String(e.stack ?? e).slice(0, 300)); }).on('exit', done));
    }
  };
  Promise.all(Array.from({ length: 4 }, run)).then(() => {
    console.log(failed === 0 ? 'check-paper-fast: all claims hold' : `check-paper-fast: ${failed} claim(s) failed`);
    process.exit(failed === 0 ? 0 : 1);
  });
}
