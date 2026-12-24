// PAPER LAND (Luke, 2026-12-23: "for the terrain, paper is in a great direction, since its readable and from afar it even feels map like"; docs/lanes/paper-land/): the ground as
// stacked cut sheets. Files it reads and plants on: app/lib/backdrops/starfieldplus/terrain/paper.ts, paper-sheet.ts, paper-shadow.ts, globe.ts, tiles.ts. Its bench is
// Temp/terrain-readable/lib.cjs and flicker.cjs, and Temp/paper-land/crumbs.cjs.
//   AIMED   every plant's text is still in its file
//   OFF     the switch off, the ground is the readable one's, to the bit: as it is without paper.ts at all
//   STEADY  dragged so that the ground crosses whole cells, at most 5.5% of it changes from one picture to the next, over four worlds, and 8% on none (the readable
//           ground: 4 to 9%); standing still nothing does
//   DOWN    coming down (in 4 seconds: three times as fast as the films) no picture changes more than 22% of the ground, and the middling one no more than 7%
//   EDGES   coming down as fast as the films, no edge jumps: of an edge's cells, 98% had an edge within a cell of the same place on the land in the picture before
//   SPLIT   the step halves without a break: at a whole step the thinner sheets' edges are the thicker ones', and a new edge starts from the old one
//   CRUMBS  nothing is drawn that is smaller than a hand can point at: under 1% of an edge's cells lie in a piece of fewer than six
//   THIN    ...and an edge is two cells wide: at most 13% of its cells lie in no two by two square of it
//   SHADE   the shade is the sun's: more of the land lies in it under a low sun than a high one, and none once the sun is down
//   STAYS   a shadow stays on the land as the camera comes down: how high it stands over a place is the same from both heights
//   SEA     the sea's sheets go darker with the depth
//   STANDS  near the ground the walls stand: most of an edge's cells are in runs four rows deep or more (painted lines are two or three; how tall each wall is by its height is not measured)
//   STRATA  walls show beds on a world of old mountains and hardly any on gentle sand (two views; which wall has which bed is not measured)
//   NIGHT   the sun down, no wall is lit by it: every one is darker than its sheet
//   SEAM    no line where ground comes into view: what the picture's foot shows was asked for before it was seen
// Run: npm run checks -- --names check-paper-land.cjs   (or: node Temp/check-paper-land.cjs; --plants runs every plant, four at a time)
const path = require('node:path');
const { spawn } = require('node:child_process');
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads');
const { load, fly, TERRAIN, text } = require('./terrain-readable/lib.cjs');
const { measure, keep, whereIn } = require('./terrain-readable/flicker.cjs');
const { crumbs, thin } = require('./paper-land/crumbs.cjs');

const P = 'paper.ts';
const PLANTS = [
  { n: 1, red: 'OFF', what: 'the taller land stands up with the switch off too', at: [['globe.ts', '(read && papered() ? landRise(h0) * PAPER_TALL : rs)', '(read ? landRise(h0) * PAPER_TALL : rs)']] },
  { n: 2, red: 'STEADY', what: 'the cells pick their sheet by a dither tied to the screen', at: [[P, 'const h = r1 + x * (h1 + x * (h2 + x * h3));\n      if (turns)', 'const h = r1 + x * (h1 + x * (h2 + x * h3)) + (((x * 7 + y * 13) % 5) - 2) * thin * 0.1;\n      if (turns)']] },
  { n: 3, red: 'EDGES', what: 'a new edge is there all at once', at: [[P, 'const x = (0.8 - part) / 0.6;', 'const x = part < 0.5 ? 1 : 0;']] },
  { n: 4, red: 'SPLIT', what: 'the thinner step is a third of the thicker one, not half', at: [[P, '2 ** (n - 20)', '3 ** (n - 20)']] },
  { n: 5, red: 'CRUMBS', what: 'the land has a grain of its own under every cell', at: [[P, 'const h = r1 + x * (h1 + x * (h2 + x * h3));\n      if (turns)', 'const h = r1 + x * (h1 + x * (h2 + x * h3)) - ((x * 7 + y * 13) % 11 === 0 ? thin * 0.3 : 0);\n      if (turns)'], [P, 'const quick = !turns;', 'const quick = false;']] },
  { n: 6, red: 'THIN', what: 'an edge one cell wide', at: [[P, 'const WIDE = 2;', 'const WIDE = 1;'], [P, 'const WIDE_HEAVY = 3;', 'const WIDE_HEAVY = 1;']] },
  { n: 7, red: 'SHADE', what: 'shadows go on after sunset', at: [['paper-shadow.ts', '(mu <= 0.005 ? 0 : mu >= 0.07 ? 1 : (mu - 0.005) / 0.065)', '(mu <= -9 ? 0 : 1)'], [P, 'const lit = sMu[s] > 0;', 'const lit = sMu[s] > -0.5;'], ['paper-shadow.ts', 'if (mu < -0.02) {', 'if (mu < -9) {']] },
  { n: 8, red: 'SHADE', what: 'the shade is as long at noon as at evening', at: [['paper-shadow.ts', 'const m = mu < LOWEST ? LOWEST : mu;', 'const m = 0.3;']] },
  { n: 9, red: 'STAYS', what: "the shadows go by the camera's height", at: [['paper-shadow.ts', 'const fall = fallOf(mu);\n      const fp', 'const fall = fallOf(mu) * (1 + ((frame * 7) % 5) * 0.2);\n      const fp']] },
  { n: 10, red: 'SEA', what: 'the deep sea as light as the shallows', at: [[P, 'const SEA_TONES = [1, 0.95, 0.87, 0.77, 0.67];', 'const SEA_TONES = [1, 1, 1, 1, 1];']] },
  { n: 11, red: 'SEAM', what: 'ground is asked for only when it is seen', at: [[P, 'const AHEAD = [5, 12];', 'const AHEAD: number[] = [];']] },
  { n: 12, red: 'DOWN', what: 'the step trembles from one picture to the next', at: [[P, '0.5 * Math.log2(plain2 + step * step + Math.min(0.02 * near, seen * seen)));', '0.5 * Math.log2(plain2 + step * step + Math.min(0.02 * near, seen * seen)) + (v.frame & 1) * 0.4);']] },
  { n: 13, red: 'STANDS', what: 'the sheets are painted on the slope and no wall stands', at: [[P, 'if (v.lift <= 0) return;\n  if (xBottom', 'if (v.lift > -1) return;\n  if (xBottom']] },
  { n: 14, red: 'STRATA', what: 'every wall shows its bed, on gentle land too', at: [[P, 'const CUT_FROM = 9;', 'const CUT_FROM = -1;']] },
  { n: 15, red: 'NIGHT', what: 'walls stay lit by a sun that has set', at: [[P, 'const SUN_GONE = 0.06;', 'const SUN_GONE = 99;']] },
];
const PLANT = Number(process.env.PAPER_PLANT ?? 0);
const WORLDS = [['temperate', 0], ['ice', 1], ['desert', 0], ['airless', 0]];
const CLAIMS = {
  OFF(L) {
    // (main just before this: the merge it came in by.)
    const old = load({ rev: '46765ce3' }); // (Main as it was last merged here: it has no paper.ts. Move it with each merge, or it measures main's own changes.)
    old.FIN.READ.on = true;
    L.PAPER.on = false;
    let views = 0;
    let other = 0;
    for (const [kind, nth, away, sunHigh] of [['temperate', 0, 1.012, 0.62], ['ice', 1, 1.05, 0.62], ['temperate', 0, 1.3, 0.1], ['desert', 0, 2.2, 0.62], ['temperate', 0, 1.02, -0.2]]) {
      const [a, b] = [old, L].map((one) => { let px = null; fly(one, { kind, nth, away, sunHigh, path: 'still', frames: 1 }, (f) => { px = f.px.slice(); }); return px; });
      views += 1;
      for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) other += 1;
    }
    return [other === 0, `with the switch off ${other} cells of ${views} views are other than before paper.ts`];
  },
  STEADY(L) {
    // (Fast enough for the ground to cross whole cells: slower, the meter follows only ground that has not left its cell, and a pattern tied to the screen scores nothing.)
    let worst = 0;
    let at = '';
    let sum = 0;
    const views = [['temperate', 0, 1.012], ['ice', 1, 1.05], ['airless', 0, 1.5], ['desert', 0, 2.2], ['desert', 4, 1.012]];
    for (const [kind, nth, away] of views) {
      const m = measure(L, { kind, nth, path: 'drag', away, frames: 6, skip: 40, clouds: false, pace: 4 });
      sum += m.change / views.length;
      if (m.change > worst) { worst = m.change; at = `${kind} ${away}`; }
    }
    const still = measure(L, { kind: 'temperate', nth: 0, path: 'still', away: 1.05, frames: 4, skip: 10, clouds: false }).change;
    return [worst <= 8 && sum <= 5.5 && still === 0, `dragged across whole cells, ${sum.toFixed(1)}% of the ground changes a picture (5.5 at most), ${worst}% at the most (${at}; 8); standing still ${still}%`];
  },
  DOWN(L) {
    let ok = true;
    const said = [];
    for (const [kind, nth] of WORLDS.slice(0, 3)) {
      const m = measure(L, { kind, nth, path: 'down', away: 1.006, frames: 240, every: 1, clouds: false });
      if (!(m.worst <= 22 && m.change <= 7)) ok = false;
      said.push(`${kind} ${m.change}%, worst ${m.worst}%`);
    }
    return [ok, `coming down in 4 seconds, the ground that changes a picture: ${said.join('; ')} (7 and 22 at most)`];
  },
  EDGES(L) {
    let all = 0;
    let far = 0;
    let worst = 0;
    for (const [kind, nth] of [['temperate', 0], ['desert', 4]]) {
      let was = null;
      fly(L, { kind, nth, path: 'down', away: 1.006, frames: 260, clouds: false }, (f) => {
        const now = Object.assign(keep(f), { edge: Uint8Array.from(L.PAPERS.edgeCells().subarray(0, f.W * f.H)) });
        if (was !== null) {
          let a = 0;
          let n = 0;
          for (let i = 0; i < now.edge.length; i += 1) {
            if (now.edge[i] === 0 || Number.isNaN(now.P[i * 3])) continue;
            const j = whereIn(was, now, i);
            const x = j % f.W;
            if (j < 0 || x < 2 || x > f.W - 3 || j < 2 * f.W || j >= f.W * (f.H - 2)) continue;
            a += 1;
            let near = false;
            for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) if (was.edge[j + dy * f.W + dx] !== 0) near = true;
            if (!near) n += 1;
          }
          all += a;
          far += n;
          if (a > 500) worst = Math.max(worst, n / a);
        }
        was = now;
      });
    }
    const share = 1 - far / all;
    return [share >= 0.98, `coming down as the films do, ${(100 * share).toFixed(1)}% of the edges' cells had an edge within a cell of there the picture before (98 at least; the worst picture ${(100 * (1 - worst)).toFixed(0)}%)`];
  },
  SPLIT(L) {
    const { split, cutsAt } = L.PAPERS;
    let ok = split(0) === 1 && split(1) === 0;
    let last = 1;
    for (let n = 0; n <= 1000; n += 1) { const t = split(n / 1000); if (t > last + 1e-9 || last - t > 0.01) ok = false; last = t; }
    // (Just under a whole step and just over it, the edges between two heights are the same.)
    let same = true;
    for (let l = -9; l <= -3; l += 1) if (JSON.stringify(cutsAt(l - 1e-9, 0, 1)) !== JSON.stringify(cutsAt(l + 1e-9, 0, 1))) same = false;
    return [ok && same, `a new edge goes from the old one to the middle of its sheet without a step (${ok}), and at each whole step the edges are the same ones (${same})`];
  },
  CRUMBS(L) {
    let worst = 0;
    let at = '';
    let least = Infinity;
    for (const [kind, nth, away] of [['desert', 4, 1.008], ['temperate', 0, 1.012], ['ice', 1, 1.012], ['temperate', 0, 1.05], ['temperate', 0, 2.2]]) fly(L, { kind, nth, away, path: 'still', frames: 1, clouds: false }, (f) => {
      const c = crumbs({ kind: L.PAPERS.edgeCells(), W: f.W, H: f.H });
      least = Math.min(least, c.all);
      if (c.small / c.all > worst) { worst = c.small / c.all; at = `${kind} ${away}`; }
    });
    return [worst <= 0.01 && least > 4000, `at most ${(100 * worst).toFixed(2)}% of an edge's cells are crumbs of fewer than six (${at}; 1 at most)`];
  },
  THIN(L) {
    let worst = 0;
    let at = '';
    let least = Infinity;
    for (const [kind, nth, away] of [['desert', 4, 1.008], ['temperate', 0, 1.012], ['ice', 1, 1.012], ['temperate', 0, 1.05], ['temperate', 0, 2.2]]) fly(L, { kind, nth, away, path: 'still', frames: 1, clouds: false }, (f) => {
      const t = thin({ kind: L.PAPERS.edgeCells(), W: f.W, H: f.H });
      least = Math.min(least, t.all);
      if (t.one / t.all > worst) { worst = t.one / t.all; at = `${kind} ${away}`; }
    });
    return [worst <= 0.13 && least > 4000, `at most ${(100 * worst).toFixed(1)}% of an edge's cells are a line one cell wide (${at}; 13 at most)`];
  },
  SHADE(L) {
    const share = (sunHigh) => { let out = 0; fly(L, { kind: 'temperate', nth: 0, away: 1.03, path: 'still', frames: 1, clouds: false, sunHigh }, (f) => { const s = L.PAPERS.shadeCells(); let n = 0; for (let i = 0; i < f.W * f.H; i += 1) if (s[i] > 0) n += 1; out = n / (f.W * f.H); }); return out; };
    const [noon, evening, night] = [0.9, 0.18, -0.12].map(share);
    return [noon > 0.005 && evening > noon * 1.5 && night === 0, `of the picture in shade: ${(100 * noon).toFixed(1)}% with the sun high, ${(100 * evening).toFixed(1)}% with it low, ${(100 * night).toFixed(2)}% with it down`];
  },
  STAYS(L) {
    // (How high the shadow stands at places of the world, from two heights over the same spot, the sun where it was.)
    const seen = [1.03, 1.024].map((away) => { const at = new Map(); fly(L, { kind: 'temperate', nth: 0, away, path: 'still', frames: 1, clouds: false, sunHigh: 0.3 }, (f) => { const wt = [...f.ts.seen.values()][0].tiles; const walk = (t) => { if (t.cast !== null && !t.castRough && t.castSun !== null) at.set(`${t.face}:${t.level}:${t.i}:${t.j}`, Float32Array.from(t.cast)); for (const c of t.children) if (c !== null) walk(c); }; wt.roots.forEach(walk); }); return at; });
    let n = 0;
    let off = 0;
    for (const [k, a] of seen[0]) { const b = seen[1].get(k); if (b === undefined) continue; for (let i = 0; i < a.length; i += 1) { n += 1; if (Math.abs(a[i] - b[i]) > 0.004) off += 1; } }
    return [n > 5000 && off <= n * 0.02, `at ${(100 * off / Math.max(1, n)).toFixed(2)}% of ${n} places the shadow stands at another height from lower down (2 at most)`];
  },
  SEA(L) {
    let light = null;
    fly(L, { kind: 'temperate', nth: 0, away: 1.3, path: 'still', frames: 1, clouds: false }, (f) => {
      const { sH, sBiome, sMu, PROBE_AT } = f.probe;
      const sum = [0, 0, 0, 0];
      for (let y = 0; y < f.H - 4; y += PROBE_AT.SN) for (let x = 0; x < f.W - 4; x += PROBE_AT.SN) {
        const s = (y / PROBE_AT.SN) * PROBE_AT.GW + x / PROBE_AT.SN;
        if (sBiome[s] > 1 || sMu[s] < 0.4) continue;
        const c = f.px[y * f.W + x];
        const b = 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
        const k = sH[s] < -0.75 ? 2 : sH[s] > -0.3 ? 0 : -1;
        if (k >= 0) { sum[k] += b; sum[k + 1] += 1; }
      }
      light = [sum[0] / sum[1], sum[2] / sum[3]];
    });
    return [light[1] < light[0] * 0.84, `the deep sea has ${(light[1] / light[0]).toFixed(2)} of the shallower sea's light (0.84 at most)`];
  },
  STANDS(L) {
    // (Of the edges' cells, how many lie in a run of four or more down the screen: painted lines are two or three.)
    const tall = [['temperate', 0, 1.006], ['ice', 1, 1.012], ['desert', 4, 1.006]].map(([kind, nth, away]) => {
      let share = 0;
      fly(L, { kind, nth, away, path: 'still', frames: 1, clouds: false }, (f) => {
        const E = L.PAPERS.edgeCells();
        let all = 0;
        let high = 0;
        for (let x = 0; x < f.W; x += 1) for (let y = 0; y < f.H; y += 1) {
          let n = 0;
          while (y + n < f.H && E[(y + n) * f.W + x] !== 0) n += 1;
          all += n;
          if (n >= 4) high += n;
          y += n;
        }
        share = high / Math.max(1, all);
      });
      return share;
    });
    return [Math.min(...tall) >= 0.6, `${tall.map((t) => (100 * t).toFixed(0)).join(', ')}% of the walls near the ground of three worlds are four rows tall or more (60 at least)`];
  },
  STRATA(L) {
    // (The same picture with the beds and without: where they are.)
    const share = (kind, nth, away) => {
      const [a, b] = [true, false].map((on) => { L.PAPERS.STRATA.on = on; let px = null; fly(L, { kind, nth, away, path: 'still', frames: 1, clouds: false }, (f) => { px = f.px.slice(); }); return px; });
      let n = 0;
      for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1;
      return n / a.length;
    };
    const cut = share('temperate', 0, 1.006);
    const plain = share('desert', 4, 1.006);
    return [cut > 0.04 && plain < 0.02, `the beds colour ${(100 * cut).toFixed(1)}% of a picture of old mountains (4 at least), ${(100 * plain).toFixed(1)}% of one of gentle sand (2 at most)`];
  },
  NIGHT(L) {
    // (Every wall's cell beside the sheet over it: the first cell up its column that is none.)
    let least = Infinity;
    const lit = (sunHigh) => {
      let bright = 0;
      let all = 0;
      fly(L, { kind: 'temperate', nth: 0, away: 1.01, path: 'still', frames: 1, clouds: false, sunHigh }, (f) => {
        const E = L.PAPERS.edgeCells();
        const light = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
        for (let x = 0; x < f.W; x += 1) for (let y = Math.round(f.H / 2); y < f.H; y += 1) {
          const i = y * f.W + x;
          if (E[i] === 0 || E[i - f.W] !== 0) continue;
          all += 1;
          if (light(f.px[i]) > light(f.px[i - f.W]) + 6) bright += 1;
        }
      });
      least = Math.min(least, all);
      return bright / Math.max(1, all);
    };
    const [day, night] = [0.62, -0.2].map(lit);
    return [day > 0.1 && night < 0.05 && least > 1000, `${(100 * night).toFixed(1)}% of the walls are brighter than the sheet over them with the sun down (5 at most), ${(100 * day).toFixed(1)}% by day (10 at least)`];
  },
  SEAM(L) {
    // (Coming down, a tile drawn for the first time that its neighbours were long since: how many tiles in the lowest rows are still coming in.)
    let young = 0;
    let all = 0;
    fly(L, { kind: 'temperate', nth: 0, path: 'trip', away: 1.006, frames: 750, upto: 300, clouds: false, pace: 5 }, (f) => {
      if (f.n < 120 || f.n % 4 !== 0) return;
      const { sBiome, sQx, sQy, sQz, PROBE_AT: { GW, SN } } = f.probe;
      const wt = [...f.ts.seen.values()][0].tiles;
      const gj = Math.floor((f.H - 1) / SN) - 1;
      for (let gi = 0; gi < GW - 1; gi += 3) {
        const s = gj * GW + gi;
        if (sBiome[s] === 255) continue;
        L.TL.faceOf(sQx[s], sQy[s], sQz[s]);
        const [face, a, b] = L.TL.FA;
        let t = wt.roots[face];
        for (;;) { const h = t.side / 2; const c = t.children[(a >= t.a0 + h ? 1 : 0) + (b >= t.b0 + h ? 2 : 0)]; if (c === null || c === undefined || c.asked) break; t = c; }
        const p = t.parent;
        all += 1;
        if (p !== null && f.clock - p.born < 0.3) young += 1;
      }
    });
    return [young <= all * 0.03, `${(100 * young / all).toFixed(1)}% of the places at the picture's foot are drawn off ground still coming in (3 at most)`];
  },
};

if (!isMainThread) {
  const L = load({ plants: PLANTS.find((p) => p.n === workerData.plant)?.at ?? [] });
  L.FIN.READ.on = true;
  L.PAPER.on = true;
  parentPort.postMessage([workerData.name, ...CLAIMS[workerData.name](L)]);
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
      console.log(`PLANT ${p.n} (${p.what}): ${red !== undefined ? 'red as wanted' : 'NOT RED'}\n    ${(red ?? out.trim().split('\n').pop() ?? '').slice(0, 220)}`);
      done();
    });
  });
  Promise.all(Array.from({ length: 4 }, async () => { while (next < list.length) await one(list[next++]); })).then(() => {
    console.log(bad === 0 ? 'check-paper-land --plants: every plant turned its claim red' : `${bad} plant(s) did not`);
    process.exit(bad === 0 ? 0 : 1);
  });
} else {
  let failed = 0;
  const claim = (name, ok, said) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(7)} ${said}`); if (!ok) failed += 1; };
  for (const p of PLANTS) for (const [file, from] of p.at) if (!text(path.join(TERRAIN, file)).includes(from)) claim('AIMED', false, `plant ${p.n}: its text is gone from ${file}: ${from.slice(0, 60)}`);
  if (failed === 0) claim('AIMED', true, `${PLANTS.length} plants, each text in its file`);
  const names = Object.keys(CLAIMS).filter((n) => process.env.PAPER_ONLY === undefined || process.env.PAPER_ONLY === n);
  let next = 0;
  const run = async () => {
    while (next < names.length) {
      const name = names[next++];
      await new Promise((done) => new Worker(__filename, { workerData: { name, plant: PLANT } }).on('message', ([n, ok, said]) => claim(n, ok, said)).on('error', (e) => { claim(name, false, String(e.stack ?? e).slice(0, 300)); }).on('exit', done));
    }
  };
  Promise.all(Array.from({ length: 4 }, run)).then(() => {
    console.log(failed === 0 ? 'check-paper-land: all claims hold' : `check-paper-land: ${failed} claim(s) failed`);
    process.exit(failed === 0 ? 0 : 1);
  });
}
