/**
 * THE MAP GATHERS GENTLY (docs/lanes/gentle-map/BRIEF.md; `rails.ts` GENTLE), by the site's own code:
 *   threads  the share of the galaxies within two squares of a thread (today's own at 5:00, when they stand clear: `gentle-map/bench.cjs` HOLD), at five minutes
 *            of five cycles: more of them gently at 15:00 and 27:00 in every cycle, and they move less than a fifth as far;
 *   lights   when each galaxy lights and how long it burns are `main`'s own, galaxy by galaxy (its fingerprints, taken from 17410caa6), and so are its name, kind and place;
 *   off      with the switch off, and in every cycle before `from`, where everything stands and when it goes are `main`'s own;
 *   shown    the great meetings of an hour are about as many as today (three quarters to one and a third of them over ten cycles);
 *   black    all is taken before POINT B, not one cell is lit from 51:00 to 55:48, and the lights rise after;
 *   ends     every galaxy that falls is taken by the hole that pulls hardest where the two END, and the holes have no more by 30:00 than half as much again as today.
 * Broken on purpose at the end of every run (PLANTS): each must fail, at the claim named.
 *   node Temp/check-omega-gentle-map.cjs [--only threads] [--no-plants]    (--print: the fingerprints, for a checkout of main: --root <it>)
 */
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { createHash } = require('node:crypto');

const PLANTS = {
  'places by the whole growth': ['threads', 'rails.ts', "GENTLE.share * (GENTLE.open + (1 - GENTLE.open) * growthAt(t)) : growthAt(t)", 'growthAt(t) : growthAt(t)'],
  'the lights by the gentle way too': ['lights', 'rails.ts', 'const first = timeOfGrowth(s.d1[i]) + LAG;', 'const first = timeOfGrowth(gentleFrom(cycle.n) ? s.d1[i] / 2 : s.d1[i]) + LAG;'],
  'the switch not asked': ['off', 'rails.ts', 'GENTLE.on && n >= GENTLE.from', 'n >= GENTLE.from'],
  'the first cycle not asked': ['off', 'rails.ts', 'GENTLE.on && n >= GENTLE.from', 'GENTLE.on'],
  'thinned as today': ['shown', 'great.ts', 'gentleFrom(n) ? GREAT.thinGentle : GREAT.thin', 'GREAT.thin'],
  'a hole that takes all but one': ['black', 'rails.ts', 'const startOf = (owner: number, from: number): number =>', 'const startOf = (owner: number, from: number): number => owner === 0 ? 0.9 :'],
  'a crunch without its black': ['black', 'rim-look.ts', '1 - ease((f - LAST_SWALLOW) / (STILL_FROM - LAST_SWALLOW))', '1'],
  'holes looked for where they would have ended': ['ends', 'rails.ts', 'const holesEnd = movesAt(cycle.n, STILL_FROM);', 'const holesEnd = 1;'],
  'the near ones taken as today': ['ends', 'rails.ts', 'gentleFrom(n) ? GENTLE.nears : 0.6', '0.6'],
};
const arg = (n) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : null);
const [only, plant] = [arg('--only'), arg('--plant')];
const PARTS = ['threads', 'lights', 'off', 'shown', 'black', 'ends'];
const CYCLES = [420, 431, 460, 466, 470];
/** `main`'s at 17410caa6, by `--print`: [the lights, everything else that a cycle is at five moments] of each of CYCLES. */
const MAIN = {'420': ['18752342cb96', '832599c31742'], '431': ['fd8bd481c978', 'bd96055ad37a'], '460': ['9b19e04cb432', 'e6277517b51a'], '466': ['4243b3a205ba', 'd1a389e8f9ec'], '470': ['09a9c8752b28', '53a7f0808b02']};

if (only === null && plant === null && !process.argv.includes('--print')) {
  // Each part, and each fault, in a run of its own, four at once.
  const jobs = [...PARTS.map((p) => ({ p, plant: null })), ...(process.argv.includes('--no-plants') ? [] : Object.entries(PLANTS).map(([name, [p]]) => ({ p, plant: name })))];
  let bad = 0;
  const lane = async () => {
    for (let job = jobs.shift(); job !== undefined; job = jobs.shift()) {
      const { p, plant: fault } = job;
      const [code, said] = await new Promise((done) => {
        const child = spawn(process.execPath, [__filename, '--only', p, ...(fault === null ? [] : ['--plant', fault])]);
        let out = '';
        child.stdout.on('data', (d) => (out += d));
        child.stderr.on('data', (d) => (out += d));
        child.on('close', (c) => done([c, out]));
      });
      // (A fault is caught by a claim that says so, never by a crash.)
      const red = /AssertionError \[ERR[^\n]*/.exec(said)?.[0];
      const ok = fault === null ? code === 0 : code !== 0 && red !== undefined && !/plant's line/.test(red);
      if (!ok) bad += 1;
      console.log(`${ok ? 'ok ' : 'RED'} ${p}${fault === null ? '' : ` · fault: ${fault} · ${ok ? 'caught' : 'NOT CAUGHT'}`}\n${fault === null ? said.trimEnd() : `      ${(red ?? said).slice(0, 220)}`}`);
    }
  };
  Promise.all([0, 1, 2, 3].map(lane)).then(() => {
    console.log(bad === 0 ? 'THE MAP GATHERS GENTLY: all hold, every fault caught' : `${bad} RED`);
    process.exit(bad === 0 ? 0 : 1);
  });
} else {
  const root = arg('--root') ?? path.join(__dirname, '..');
  const { engine, random } = require(path.join(path.resolve(root), 'Temp/THE-VIEW/load.cjs'));
  let edit = null;
  if (plant !== null) {
    const [, name, from, to] = PLANTS[plant];
    edit = (file, source) => {
      if (path.basename(file) !== name || !file.includes('cyclical')) return source;
      assert.equal(source.split(from).length, 2, `the plant's line: ${plant}`);
      return source.replace(from, () => to);
    };
  }
  const e = engine(edit);
  const R = e.lib('cyclical/rails.ts');
  const P = e.lib('cyclical/places.ts');
  const { DRAWN } = e.lib('cyclical/drawing-in.ts');
  const { galaxySeed } = e.lib('cyclical/galaxies.ts');
  const print = (...arrays) => { const h = createHash('sha1'); for (const a of arrays) h.update(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)); return h.digest('hex').slice(0, 12); };
  const make = (n, gentle) => { if (R.GENTLE) Object.assign(R.GENTLE, { on: gentle, from: 0 }); return R.makeCycle(0, n); };
  /** What a galaxy is and when it lights. */
  const lights = (c) => {
    const [L, W] = [R.patchRailsOf(c), P.placesOf(c)];
    const seeds = Uint32Array.from({ length: c.matter.n }, (_, i) => galaxySeed(0, c.n, c.matter, i) >>> 0);
    return print(L.ignite, L.tau, c.ignite, c.tau, W.kind, W.place, W.seat, seeds);
  };
  /** Where everything is and when it goes. */
  const rest = (c) => {
    const at = [0.02, 0.1, 0.25, 0.5, 0.8].map((f) => { const s = R.stateAt(c, f); return print(s.gooX, s.gooY, s.gooIn, s.matterX, s.matterY, s.matterIn, s.holeX, s.holeY, s.holeMass); });
    const L = R.patchRailsOf(c);
    return print(new Uint8Array(Buffer.from(at.join())), c.owner, c.swallow, c.gooOwner, c.gooSwallow, c.joins, L.owner, L.swallow, L.by);
  };
  if (process.argv.includes('--print')) {
    console.log(JSON.stringify(Object.fromEntries(CYCLES.map((n) => { const c = make(n, false); return [n, [lights(c), rest(c)]]; }))));
    process.exit(0);
  }
  const { clear, MINUTES } = require('./gentle-map/bench.cjs');
  const pct = (v) => `${(100 * v).toFixed(0)}%`;
  const taken = (L, m) => L.swallow.filter((s) => s <= m / 60).length / L.n;

  const parts = {
    threads() {
      DRAWN.from = 0;
      const sums = [MINUTES.map(() => 0), MINUTES.map(() => 0)];
      const moved = [0, 0];
      for (const n of CYCLES) {
        const both = [false, true].map((gentle, j) => {
          const c = make(n, gentle);
          const [a, b] = [R.stateAt(c, 5 / 60), R.stateAt(c, 27 / 60)];
          const d = Array.from(a.matterX, (x, i) => Math.hypot(x - b.matterX[i] - Math.round(x - b.matterX[i]), a.matterY[i] - b.matterY[i] - Math.round(2 * (a.matterY[i] - b.matterY[i])) / 2)).sort((p, q) => p - q);
          moved[j] += d[d.length >> 1] / CYCLES.length;
          return MINUTES.map((m, k) => { const { hold } = clear(e, c, m); sums[j][k] += hold / CYCLES.length; return hold; });
        });
        console.log(`   cycle ${n}: ${MINUTES.map((m, k) => `${m}:00 ${pct(both[0][k])} -> ${pct(both[1][k])}`).join('   ')}`);
        for (const k of [1, 2]) assert.ok(both[1][k] > both[0][k] + 0.03, `cycle ${n}, ${MINUTES[k]}:00: ${pct(both[1][k])} by a thread, today ${pct(both[0][k])}`);
      }
      console.log(`   middle: ${MINUTES.map((m, k) => `${m}:00 ${pct(sums[0][k])} -> ${pct(sums[1][k])}`).join('   ')}; moved from 5:00 to 27:00 ${(480 * moved[0]).toFixed(1)} -> ${(480 * moved[1]).toFixed(1)} cells of 480`);
      assert.ok(moved[1] < moved[0] / 5, 'they move less than a fifth as far');
    },
    lights() {
      for (const n of CYCLES) assert.equal(lights(make(n, true)), MAIN[n][0], `cycle ${n}: the lights, names, kinds and places are main's`);
      console.log(`   ${CYCLES.length} cycles, 18,050 galaxies each: lights, burning, names, kinds, places and seats are main's`);
    },
    off() {
      const { from, on } = R.GENTLE;
      assert.equal(on, false, 'the switch is off in what is pushed');
      for (const n of CYCLES) {
        assert.equal(rest(R.makeCycle(0, n)), MAIN[n][1], `cycle ${n} with the switch off is main's`);
        Object.assign(R.GENTLE, { on: true, from: n + 1 });
        assert.equal(rest(R.makeCycle(0, n)), MAIN[n][1], `cycle ${n}, before the first that gathers gently, is main's`);
        Object.assign(R.GENTLE, { on: false, from });
        assert.equal(rest(R.makeCycle(0, n)), MAIN[n][1], `cycle ${n} with the switch off again is main's`);
      }
      Object.assign(R.GENTLE, { on: false, from: 0 });
      assert.equal(rest(R.makeCycle(0, 460)), MAIN[460][1], 'off, whatever the first cycle is');
      Object.assign(R.GENTLE, { on: true });
      assert.notEqual(rest(R.makeCycle(0, 460)), MAIN[460][1], 'on, it is another map');
      console.log('   off, and before the first gentle cycle: main, number for number');
    },
    shown() {
      const G = e.lib('cyclical/great.ts');
      const count = [0, 0];
      for (const n of [420, 460, 466, 470, 700, 714]) for (const gentle of [false, true]) {
        const c = make(n, gentle);
        count[+gentle] += G.keptOf(G.meetingsOf(c), 'gassy', G.thinOf(n)).length / 6;
      }
      console.log(`   an hour's great meetings: today ${count[0].toFixed(1)}, gently ${count[1].toFixed(1)}`);
      assert.ok(count[1] > 0.75 * count[0] && count[1] < 1.34 * count[0], `${count[1].toFixed(1)} meetings shown, today ${count[0].toFixed(1)}`);
    },
    black() {
      DRAWN.from = 0;
      const GROUND = e.lib('theme.ts').themeGround('signal', true);
      const [w, h] = [320, 180];
      for (const n of [420, 460]) {
        const c = make(n, true);
        for (const list of [c.swallow, c.gooSwallow]) assert.ok(list.every((s) => s <= R.LAST_SWALLOW + 1e-6), `cycle ${n}: all is taken before POINT B`);
        const env = { w, h, pointer: null, solids: [], random: random(7), ground: GROUND };
        const values = e.values({ minutes: 60 });
        const V = e.V.surveyEngine;
        e.clock.now = e.moment(n, 50 / 60, 60);
        const state = V.init(env, values);
        const px = new Uint32Array(w * h);
        const lit = (m) => {
          for (let k = 0; k < 3; k += 1) { e.clock.now = e.moment(n, m / 60, 60) - (2 - k) * 33; V.step(state, values, env); px.fill(0); V.render(state, values, px, e.palette, env); }
          return px.reduce((a, p) => a + (p !== 0 && p !== GROUND ? 1 : 0), 0);
        };
        const said = [51.02, 52, 53, 54, 55, 55.75].map((m) => [m, lit(m)]);
        for (const [m, k] of said) assert.equal(k, 0, `cycle ${n}: ${k} cells lit at minute ${m}`);
        const later = [56.75, 58.25].map(lit);
        console.log(`   cycle ${n}: black from 51:01 to 55:45; lit at 56:45 ${later[0]}, at 58:15 ${later[1]}`);
        assert.ok(later[0] > 10 && later[1] > 2 * later[0], 'the lights rise after');
      }
    },
    ends() {
      DRAWN.from = 0;
      const { STILL_FROM } = e.C;
      for (const n of [420, 460, 470]) {
        const was = taken(R.patchRailsOf(make(n, false)), 30);
        const c = make(n, true);
        const L = R.patchRailsOf(c);
        const end = R.patchesAt(c, { ...L, swallow: new Float32Array(L.n).fill(Infinity) }, STILL_FROM);
        let wrong = 0;
        for (let i = 0; i < L.n; i += 1) {
          let [best, most] = [-1, -1];
          c.holes.forEach((hole, k) => {
            const dx = end.holeX[k] - end.x[i];
            const dy = end.holeY[k] - end.y[i];
            const pull = (hole.mass0 + 0.5) / ((dx - Math.round(dx)) ** 2 + (dy - Math.round(2 * dy) / 2) ** 2 + 1e-5);
            if (pull > most) [best, most] = [k, pull];
          });
          if (best !== L.owner[i]) wrong += 1;
        }
        const now = taken(L, 30);
        console.log(`   cycle ${n}: ${wrong} of ${L.n} with another hole than where they end says; by 30:00 taken ${pct(was)} -> ${pct(now)}`);
        assert.ok(wrong < 10, `cycle ${n}: ${wrong} galaxies with the wrong hole`);
        assert.ok(now < 1.5 * was + 0.02, `cycle ${n}: ${pct(now)} taken by 30:00, today ${pct(was)}`);
      }
    },
  };
  parts[only]();
}
