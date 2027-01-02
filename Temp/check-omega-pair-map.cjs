/**
 * GALAXIES MEET ON THE MAP (app/lib/backdrops/cyclical/pair-map.ts, sim.ts; docs/lanes/galaxies-meet-map/BRIEF.md): the hour's great collisions where they happen.
 *   1 off, nothing of it is asked: no meeting, no mark, no ride (that the map is `main`'s cell for cell: Temp/SPLIT-OMEGA/same-sky.cjs)
 *   2 a meeting begins with its two where the map has them, and they stand where the pass has them (`heartsOf`) all through
 *   3 pointing: the hover, the camera for a dot, a click and the dive find each galaxy of a pair where it is drawn; the lighter, once it is one with the other, is not there
 *   4 nothing leaps: seen from a still camera, neither moves more than a cell in a sixtieth of a second, begin and end counted
 *   5 the same moment is the same picture: paused, back in time, and for somebody who came another way
 *   6 three pairs at once, each in its grains, and never more
 *   7 LOW, MEDIUM and HIGH: a meeting begins at the same minute, and from the first pass on stands at the same place
 *   8 the marks: at most two, never round a black hole, none in a galaxy; its words; a click rides it, one slow flight, near enough that the two fill half the picture, to the end with both in view; ESC and a drag let go where you are; clicked once it rides, again it goes to the
 *    galaxy, and once more in
 *   9 making: no slice over 3 ms, and what is left of a pair that is over is its one stamp
 *  10 a meeting's grains are drawn: tails and all, more cells than the two ovals, and the one that is left is not the old host's oval
 *  11 a ride at CYCLE 10, as Luke watches it, rests the eye: no body goes more than its own length in half a second, and the picture never changes by more than 4 in a
 *    thirtieth of a second (mean brightness a cell; the quiet parts have about 1.5). The film he found jarring ran 2.7 times as fast and had up to 9.9: its plant is `hurry`
 * Run: node Temp/check-omega-pair-map.cjs [--only 3,8]    the claims (in three processes side by side)
 *      node Temp/check-omega-pair-map.cjs --plants         each planted fault must be caught (three at a time)
 */
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { spawn } = require('node:child_process');
const K = require('../scripts/omega-pair-kit.cjs');

const MAP = 'cyclical/pair-map.ts';
const SIM = 'cyclical/sim.ts';
/** name: [file, what is there, what is put there, the claim that must catch it] */
const PLANTS = {
  always: [MAP, '  if (!MEET.on) return null;\n  const meets = meetsOf(state);', '  const meets = meetsOf(state);', '1'],
  hop: [MAP, 'now.dx = way[0] - first[0] * now.still;', 'now.dx = way[0];', '2'],
  railed: [SIM, '  if (own !== null) return own;\n  const s = Math.max(env.w / W, env.h / H) * dotZoom', '  const s = Math.max(env.w / W, env.h / H) * dotZoom', '3'],
  aside: [SIM, '  const own = pairCam(state, i, z, x, y, env);\n  if (own !== null) return own;\n', '', '3'],
  ghost: [MAP, 'if (meets.flags[dot] === MERGED || state.rails.matterIn[dot] === 1) continue;', 'if (state.rails.matterIn[dot] === 1) continue;', '3'],
  leap: [MAP, '    x += (v.x - h.x) * now.still;', '    x += (v.x - h.x) * (now.still > 0.5 ? 1 : 0);', '4'],
  wander: [MAP, '  now.f = (rails.f - m.start) / m.len;', '  now.f = (rails.f - m.start) / m.len + 1e-4 * ((globalThis.__n = (globalThis.__n ?? 0) + 1) % 7);', '5'],
  one: [MAP, '  most: 3,\n  budget', '  most: 1,\n  budget', '6'],
  own: [MAP, 'const part = (1 - now.still) * ease(', 'const part = 0 * ease(', '7'],
  crowd: [MAP, '  most: 2,\n  least', '  most: 5,\n  least', '8'],
  deaf: [MAP, '  ride.on = meet;\n', '  ride.on = null;\n', '8'],
  breathes: [MAP, 'const long = Math.min(env.h * RIDE.big, reachOf(state, meet, goal, env))', 'const long = 80 * (1 + 0.1 * Math.sin(meet.now.f * 30))', '8'],
  hurry: [MAP, '  budget: 2.5,\n', '  budget: 2.51,\n', '11'],
  boil: ['cyclical/pair-draw.ts', '(i * 7 + q * 29 + d * 13) & 63', '(i * 7 + q * 29 + d * 13 + Math.floor(f * 9600) * 17) & 63', '11'],
  short: [MAP, 'const now = (ride.lens * root.cam.z) / goal;', 'const now = ride.lens;', '8'],
  balls: [MAP, 'others: { lens: 0.12, light: 0.45 }', 'others: { lens: 3, light: 1 }', '8'],
  thin: [MAP, 'near: near ?? Math.min(1,', 'near: near ?? 0 * Math.min(1,', '8'],
  jolt: [MAP, '  steps: 300,\n', '  steps: 9,\n', '8'],
  stuck: [SIM, '      rideEnd(root);\n', '', '8'],
  circle: [SIM, 'const mark = again ? null : under;', 'const mark = under;', '8'],
  lump: ['cyclical/pair-make.ts', 'slice: { tide: 1500, grains: 40 }', 'slice: { tide: 60_000, grains: 4000 }', '9'],
  never: [MAP, '!holds.has(meet) && !over.has(meet) &&', '!holds.has(meet) &&', '9'],
  flat: [SIM, '      const met = dotAt(state, i, env);\n      d = met', '      const met = null as { x: number; y: number } | null;\n      d = met', '3'],
  stale: [MAP, '  if (cycle === askedOf) return asked;', '  if (askedOf !== null) return asked;', '7'],
  bare: [MAP, '    if (part > 0) jobs.push({ ...job, part });', '    if (part > 2) jobs.push({ ...job, part });', '10'],
};
const argv = process.argv.slice(2);
const run = (args, env) => new Promise((go) => {
  const p = spawn(process.execPath, [__filename, ...args], { env: { ...process.env, ...env } });
  let [out, err] = ['', ''];
  p.stdout.on('data', (d) => (out += d));
  p.stderr.on('data', (d) => (err += d));
  p.on('close', (code) => go({ code, out, err }));
});
async function pool(jobs, most) {
  const left = [...jobs];
  await Promise.all(Array.from({ length: most }, async () => { while (left.length > 0) await left.shift()(); }));
}
async function main() {
  let bad = 0;
  if (argv.includes('--plants')) {
    await pool(Object.entries(PLANTS).map(([name, plant]) => async () => {
      const r = await run(['--one', plant[3]], { MEET_PLANT: name });
      const said = (/AssertionError[^:]*: (.*)/.exec(r.err) || [])[1] || r.err.slice(0, 300);
      const ok = r.code !== 0 && said.startsWith(`${plant[3]} `);
      if (!ok) bad += 1;
      console.log(`${ok ? 'red, as it must be' : 'NOT CAUGHT RIGHTLY'}: ${name}: ${said}`);
    }), 3);
  } else {
    await pool(['1,2,3,4', '5,7,9,11', '6,8,10'].map((claims) => async () => {
      const r = await run(['--one', claims], {});
      process.stdout.write(r.out);
      if (r.code !== 0) { bad += 1; process.stdout.write(r.err); }
    }), 3);
    if (bad === 0) console.log('check-omega-pair-map: passed');
  }
  process.exit(bad === 0 ? 0 : 1);
}

function claims(which) {
  const plant = PLANTS[process.env.MEET_PLANT];
  const L = K.loader((file, text) => {
    if (plant === undefined || file !== plant[0]) return text;
    assert.equal(text.split(plant[1]).length, 2, 'the plant finds its place');
    return text.replace(plant[1], () => plant[2]);
  });
  const E = L('engine.ts');
  const S = L(SIM);
  const O = L('cyclical/dive.ts');
  const M = L(MAP);
  const C = L('cyclical/cycle.ts');
  const LI = L('cyclical/lift.ts');
  const D = L('cyclical/pair-draw.ts');
  const MK = L('cyclical/pair-make.ts');
  const CO = L('cyclical/cosmology.ts');
  const SB = L('cyclical/sandbox.ts');
  const { parseValues } = L('knobs.ts');
  const { CYCLICAL_DEF } = L('cyclical/def.ts');
  const { goOf } = L('cyclical/click-go.ts');
  const palette = K.paletteOf(E);
  const [W, H] = [480, 270];
  S.AUTO.on = false;
  let now = 0;
  S.CYCLICAL_CLOCK.now = () => now;
  let tick = 0;
  S.CYCLICAL_CLOCK.perf = () => (tick += 0.02);
  const HOUR = 3_600_000;
  /** Somebody's sky in an hour of the cosmos. */
  function sky(hour, detail = 'high') {
    const start = C.CYCLE_EPOCH + hour * HOUR;
    const v = parseValues(CYCLICAL_DEF, { detail, cell: 4, readout: 'off' });
    const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5, ground: palette.nigrosine, still: false };
    now = start + 0.5 * HOUR;
    const state = O.omegaEngine.init(env, v);
    const px = new Uint32Array(W * H);
    const me = {
      state, env, v, px, c: state.cosmos,
      at: (f) => { now = start + f * HOUR; me.step(); },
      step: () => O.omegaEngine.step(state, v, env),
      go: (n, draw = true) => { for (let k = 0; k < n; k += 1) { now += 1000 / 60; me.step(); if (draw) me.draw(); } },
      draw: () => { O.omegaEngine.render(state, v, px, palette, env); return px; },
// (The galaxies alone: the far field and the haze behind them have a flicker of their own, on main too.)
      sum: () => { const all = new Uint32Array(W * H); for (let k = 0; k < 2; k += 1) S.renderNeighbours(me.c, all.fill(0), palette, env, me.c.root.cam, -1); /* (twice: the first after a leap has plain ovals) */ return createHash('sha1').update(new Uint8Array(all.buffer)).digest('hex'); },
      look: (dot, z, x = W / 2, y = H / 2) => { const cam = S.camForDot(me.c, dot, z, x, y, env); me.c.root.cam = { ...cam }; me.c.root.camTo = { ...cam }; me.c.root.lag = 0; },
      act: (a) => O.omegaEngine.action(state, a, v, env),
      still: (on) => { env.still = on; },
      meets: () => { const was = now; now = start + 0.85 * HOUR; me.step(); const list = M.pairsAt(me.c)?.list ?? []; now = was; me.step(); return list; }, // (None at all, at LOW, in some hours of the map that gathers gently.)
    };
    return me;
  }
  const when = (meet, f) => meet.m.start + f * meet.m.len;
  const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  const viewOf = (me, cam = me.c.root.cam) => ({ w: W, h: H, x: cam.x, y: cam.y, height: LI.heightOf(cam.z, cam.lift ?? 0), seen: cam.z, k: CO.spreadAt(me.c.rails.f) });
  const test = {
    1() {
      M.MEET.on = false;
      const me = sky(412);
      me.at(0.44);
      assert.ok(M.pairsAt(me.c) === null, '1 switched off, no meeting is on');
      me.draw();
      assert.equal(M.marksShown(me.c).length + (M.riding(me.c) ? 1 : 0), 0, '1 switched off, no mark and no ride');
      assert.ok(M.markUnder(me.c, 240, 135, me.env) === null, '1 switched off, no mark under the pointer');
      M.MEET.on = true;
      console.log('1 switched off, no meeting, mark or ride is there to ask for');
    },
    2() {
      const me = sky(412);
      let n = 0;
      let worst = 0;
      const wide = [];
      for (const meet of me.meets().slice(0, 14)) {
        wide.push(meet.gap);
        for (const z of [1.5, 6, 26]) {
          me.at(meet.m.start + 1e-9);
          me.look(meet.host, z);
          const cam = me.c.root.cam;
          const on = [meet.host, meet.visitor].map((dot) => S.dotAt(me.c, dot, me.env));
          M.MEET.on = false;
          const off = [meet.host, meet.visitor].map((dot) => S.dotAt(me.c, dot, me.env));
          M.MEET.on = true;
          // (One the view has gone by is held at its fade: not drawn either way.)
          const seen = LI.zoomOf(LI.heightOf(cam.z, cam.lift), LI.liftsOf(me.c.cycle).lift[meet.visitor]);
          assert.ok(far(on[0], off[0]) < 0.02 && (seen === 0 || seen > 60 || far(on[1], off[1]) < 0.02), `2 a meeting begins where the map has its two (${far(on[0], off[0]).toFixed(2)} and ${far(on[1], off[1]).toFixed(2)} cells off, zoom ${z})`);
          for (const f of [0.1, 0.25, 0.4, 0.54, 0.7, 0.9, 1.1]) {
            me.at(when(meet, f));
            me.look(meet.host, z);
            const v = viewOf(me);
            const s = LI.baseOf(W, H) * v.k;
            const { lift } = LI.liftsOf(me.c.cycle);
            const hz = LI.zoomOf(v.height, lift[meet.host]);
            const vz = LI.zoomOf(v.height, M.pairLift(me.c, meet.visitor));
            if (vz === 0 || vz > 60) continue; // (going by the view: held where it fades)
            const near = (d, w) => d - w * Math.round(d / w);
            const rail = (dot, zoom) => ({ x: W / 2 + near(me.c.rails.matterX[dot] - v.x, 1) * s * zoom, y: H / 2 + near(me.c.rails.matterY[dot] - v.y, 0.5) * s * zoom });
            const want = D.heartsOf({ ...meet.plan, ask: meet.ask }, f, rail(meet.host, hz), rail(meet.visitor, vz), S.webOvalOf(me.c, meet.host, hz).half);
            for (const [q, dot] of [[0, meet.host], [1, meet.visitor]]) worst = Math.max(worst, far(want[q], S.dotAt(me.c, dot, me.env)));
            n += 1;
          }
        }
      }
      assert.ok(worst < 0.05, `2 the two stand where the pass has them (${worst.toFixed(3)} cells off)`);
      assert.ok(Math.max(...wide) <= 20, '2 no meeting is wider than 20 half lengths');
      console.log(`2 the two begin on their rails and stand where the pass has them: ${n} moments, at most ${worst.toFixed(3)} cells off`);
    },
    3() {
      const me = sky(412);
      const list = me.meets();
      let n = 0;
      // (None beside a black hole, which bends their light: they are seen beside where they stand, and the pointer finds them where they stand. On the map that gathers gently the first
      // two to meet do so beside the great one.)
      const clear = (meet) => { me.at(when(meet, 0.12)); const { holeX, holeY, matterX, matterY } = me.c.rails; const near = (d, span) => d - span * Math.round(d / span); return Array.from(holeX).every((x, k) => Math.hypot(near(x - matterX[meet.host], 1), near(holeY[k] - matterY[meet.host], 0.5)) > 0.03); };
      const picked = [list[8], list[2], list[0]].map((meet, k) => (clear(meet) ? meet : list.filter(clear)[k]));
      for (const meet of picked) for (const f of [0.12, 0.3, 0.58, 0.9, 1.5]) for (const who of ['host', 'visitor']) {
        me.at(when(meet, f));
        const dot = meet[who];
        const merged = f > 0.8;
        for (const z of [1.4, 7, 26, 47, 60]) {
          me.look(dot, z, 200.3, 111.6);
          const p = S.dotAt(me.c, dot, me.env);
          assert.ok(far(p, { x: 200.3, y: 111.6 }) < 0.01, `3 the camera for a galaxy of a pair puts it where it is asked (${far(p, { x: 200.3, y: 111.6 }).toFixed(1)} cells off, ${who}, ${f}, zoom ${z})`);
          if (z < 7) {
            assert.equal(S.dotUnder(me.c, p.x, p.y, me.env, 1e-3), merged ? meet.host : dot, `3 on the flat map too the pointer finds the ${who} where it is drawn (${f})`);
            continue;
          }
          const under = S.dotUnder(me.c, p.x, p.y, me.env, 1);
          assert.equal(under, merged ? meet.host : dot, `3 the pointer finds the ${who} where it is drawn (${f}, zoom ${z})`);
          if (z === 26 && !merged) {
            // Its cells are there: with it taken from the picture they are not.
            me.still(true);
            const lit = Array.from(me.draw()).filter((c, i) => Math.hypot((i % W) - p.x, Math.floor(i / W) - p.y) < 6 && c !== palette.nigrosine && c !== 0).length;
            me.still(false);
            assert.ok(lit > 12, `3 it is drawn where the pointer finds it (${lit} cells lit)`);
          }
          n += 1;
        }
        if (who === 'visitor' && merged) {
          const all = [new Int32Array(64), new Float32Array(64), new Float32Array(64)];
          me.look(meet.host, 26);
          const many = S.dotsNear(me.c, W / 2, H / 2, me.env, 200, ...all);
          assert.ok(!Array.from(all[0].subarray(0, many)).includes(dot), '3 the lighter, one with the other, is not there to point at');
        }
      }
      // Clicked, and gone into.
      const meet = list[8];
      me.at(when(meet, 0.3));
      me.look(meet.host, 20);
      me.draw();
      const p = S.dotAt(me.c, meet.visitor, me.env);
      me.env.pointer = { ...p, down: true };
      goOf(me.c.root).pending = { at: now, x: p.x, y: p.y, dot: S.goDotAt(me.c, p.x, p.y, me.env), acted: false };
      me.c.root.drag = { x: p.x, y: p.y, vx: 0, vy: 0, far: 0, poke: null };
      me.env.pointer = { ...p, down: false };
      me.go(60, false);
      assert.ok(far(S.dotAt(me.c, meet.visitor, me.env), { x: W / 2, y: H / 2 }) < 1.5, '3 a click on one of the two brings it to the middle');
      for (let k = 0; k < 14 && me.state.rung === 'cosmos'; k += 1) { me.env.pointer = null; me.act('zoom-in'); me.go(12, false); }
      me.go(40, false);
      assert.ok(me.state.rung === 'galaxy' && me.state.dot === meet.visitor, `3 the dive goes into it (${me.state.rung}, ${me.state.dot === meet.visitor})`);
      console.log(`3 pointing: each galaxy of a pair found where it is drawn, ${n} times over five zooms; clicked it comes to the middle, and the dive goes in`);
    },
    4() {
      const me = sky(412);
      let worst = 0;
      let where = '';
      for (const meet of me.meets().slice(0, 12)) {
        me.at(when(meet, 0.02));
        me.look(meet.host, 26);
        // The rails' own motion is the map's: only what the meeting adds is measured, a frame at a time where it is quickest and at the joins.
        for (const mid of [0, 0.05, 0.12, 0.125, 0.18, 0.24, 0.26, 0.3, 0.53, 0.55, 0.6, 0.7, 0.79, 0.8, 1, 1.3]) {
          let had = null;
          for (let k = -2; k <= 2; k += 1) {
            now = C.CYCLE_EPOCH + (412 + when(meet, mid)) * HOUR + k * (1000 / 60);
            me.c.rails.f >= 0 && L('cyclical/rails.ts').stateAt(me.c.cycle, (now - C.CYCLE_EPOCH) / HOUR - 412, me.c.rails);
            const at = [meet.host, meet.visitor].map((dot) => S.dotAt(me.c, dot, me.env));
            if (had) for (const q of [0, 1]) if (far(at[q], had[q]) > worst) { worst = far(at[q], had[q]); where = `${q ? 'visitor' : 'host'} at ${mid}`; }
            had = at;
          }
        }
      }
      assert.ok(worst < 1, `4 neither leaps (${worst.toFixed(2)} cells in a sixtieth of a second, the ${where})`);
      console.log(`4 nothing leaps: at most ${worst.toFixed(2)} cells in a sixtieth of a second (the ${where})`);
    },
    5() {
      const one = sky(412);
      const meet = one.meets()[8];
      const picture = (me, f) => { me.at(when(me.c === one.c ? meet : me.meets()[8], f)); me.look(meet.host, 28); me.still(true); me.step(); const s = me.sum(); me.still(false); return s; };
      const first = [0.2, 0.34, 0.62, 0.9, 1.2].map((f) => picture(one, f));
      const back = [1.2, 0.9, 0.62, 0.34, 0.2].map((f) => picture(one, f)).reverse();
      assert.deepEqual(back, first, '5 back in time it runs back: the same pictures');
      const two = sky(412);
      const others = [0.9, 0.2, 1.2, 0.34, 0.62];
      const seen = others.map((f) => [f, picture(two, f)]).sort((a, b) => a[0] - b[0]).map((q) => q[1]);
      assert.deepEqual(seen, first, '5 somebody who came another way sees the same');
      // Paused on the live sky: SANDBOX's clock held.
      one.at(when(meet, 0.62));
      one.look(meet.host, 28);
      one.go(70);
      const spots = () => [meet.host, meet.visitor].map((dot) => S.dotAt(one.c, dot, one.env));
      const f0 = one.c.rails.f;
      one.c.root.sandbox = { ...one.c.root.sandbox, on: true, clock: SB.togglePause(one.c.root.sandbox.clock, now) };
      one.go(2);
      const a = [spots(), one.sum()];
      one.go(240, false);
      assert.ok(Math.abs(one.c.rails.f - f0) * HOUR < 100, '5 the clock is held');
      assert.deepEqual([spots(), one.sum()], a, '5 paused, the two stand');
      console.log('5 the same moment, the same picture: five moments forwards, backwards and in another order in another sky');
    },
    6() {
      let me = sky(387);
      let list = me.meets();
      // (A place and a moment with three of them on the screen: the eighth at 0.49 of hour 387, or the first there is.)
      const three = (meet, f, z) => { if (!(meet.m.start < f && f < meet.m.end)) return false; me.at(f); me.look(meet.host, z); return list.filter((m) => f > when(m, 0.1) && f < when(m, 0.75) && me.c.rails.matterIn[m.host] !== 1 && S.dotZoom(me.c, m.host) > 9 && S.dotZoom(me.c, m.host) < 60 && [m.host, m.visitor].every((dot) => { const p = S.dotAt(me.c, dot, me.env); return p.x > 0 && p.x < W && p.y > 0 && p.y < H; })).length >= 3; };
      const spotsOf = () => [[list[7], 0.49, 17], ...[17, 12, 9].flatMap((z) => [0.31, 0.33, 0.35, 0.37, 0.39, 0.42, 0.45].flatMap((f) => list.map((meet) => [meet, f, z])))];
      let spot = spotsOf().find((one) => three(...one));
      for (const hour of [412, 425, 430, 440, 450, 460]) if (spot === undefined) { me = sky(hour); list = me.meets(); spot = spotsOf().find((one) => one[0] !== undefined && three(...one)); }
      assert.ok(spot !== undefined, '6 a moment with three on the screen');
      const [centre, moment, zoom] = spot;
      me.at(moment);
      me.look(centre.host, zoom);
      me.go(6);
      let most = 0;
      for (let k = 0; k < 900; k += 1) {
        me.look(centre.host, zoom);
        me.go(1);
        most = Math.max(most, list.filter((m) => m.pair || m.work).length);
        if (list.filter((m) => m.come === 1).length === 3) break;
      }
      const all = list.filter((m) => m.come === 1 && m.pair);
      assert.equal(all.length, 3, `6 three pairs at once have their grains (${all.length})`);
      assert.ok(most <= 3, `6 never more than three (${most})`);
      const bytes = all.reduce((s, m) => s + m.pair.bytes, 0);
      // Rolled away to others: the grains of those out of sight are let go when others want them.
      me.at(0.42);
      for (const m of list.slice(0, 12)) { if (m.m.start > 0.42) continue; me.look(m.host, 26); me.go(3); assert.ok(list.filter((q) => q.pair || q.work).length <= 3, '6 never more than three, wherever you go'); }
      console.log(`6 three pairs at once in their grains (${(bytes / 1048576).toFixed(1)} MB), never more, wherever the view goes`);
    },
    7() {
      const high = sky(412);
      const all = high.meets();
      const said = [];
      for (const detail of ['medium', 'low']) {
        // (Few of an hour's meetings have both their dots at LOW: three hours are looked at.)
        let n = 0;
        let worst = 0;
        let within = 0;
        for (const hour of [411, 412, 413]) {
          const top = hour === 412 ? high : sky(hour);
          const list = hour === 412 ? all : top.meets();
          const me = sky(hour, detail);
          for (const meet of me.meets()) {
            const same = list.find((m) => m.m.i === meet.m.i && m.m.j === meet.m.j);
            assert.ok(same !== undefined && same.m.start === meet.m.start && same.ask.dx === meet.ask.dx, `7 ${detail} has HIGH's meetings, at HIGH's minutes`);
            for (const f of [0.26, 0.5, 0.75]) {
              top.at(when(same, f));
              top.look(same.host, 26);
              const cam = { ...top.c.root.cam };
              me.at(when(meet, f));
              me.c.root.cam = { ...cam };
              me.c.root.camTo = { ...cam };
              for (const who of ['host', 'visitor']) worst = Math.max(worst, far(S.dotAt(top.c, same[who], top.env), S.dotAt(me.c, meet[who], me.env)));
            }
            n += 1;
          }
          within += list.length;
        }
        assert.ok(n > 0 && worst < 0.5, `7 ${detail} has them where HIGH has them (${worst.toFixed(2)} cells off, ${n} meetings)`);
        said.push(`${detail} ${n} of HIGH's ${within}, at most ${worst.toFixed(2)} cells off`);
      }
      console.log(`7 LOW, MEDIUM and HIGH agree: ${said.join('; ')}`);
    },
    8() {
      const me = sky(412);
      const list = me.meets();
      let most = 0;
      let seen = 0;
      const holes = [];
      for (const f of [0.36, 0.41, 0.42, 0.46, 0.5]) for (const z of [0.4, 1, 2.5, 6, 18]) for (const q of [8, 14]) {
        me.at(f);
        me.look(list[q].host, z);
        me.go(40);
        const marks = M.marksShown(me.c);
        most = Math.max(most, marks.length);
        seen += marks.length;
        for (const m of marks) for (const hole of S.holesShown(me.c, me.env)) holes.push(Math.hypot(hole.x - m.x, hole.y - m.y) - hole.r - m.r);
      }
      assert.ok(seen > 20 && most <= 2, `8 at most two marks (${most}, ${seen} seen)`);
      assert.ok(Math.min(...holes) > 0, `8 no mark is round a black hole (${Math.min(...holes).toFixed(1)} cells)`);
      const meet = list[8];
      const press = (p) => { me.env.pointer = { ...p, down: true }; O.omegaEngine.press(me.state, p.x, p.y, me.v, me.env, false); me.go(3); me.env.pointer = { ...p, down: false }; me.go(2); };
      const ride = (f = 0.08) => {
        me.act('wide');
        me.c.root.camTo = { x: 0.5, y: 0.25, z: 1 };
        me.at(when(meet, f));
        me.look(meet.host, 3.4, 300, 90);
        me.go(45);
        const mark = M.marksShown(me.c).find((m) => m.meet === meet);
        assert.ok(mark !== undefined, '8 a great collision on the map has its mark');
        const p = { x: mark.x + mark.r * 0.7, y: mark.y + mark.r * 0.5 };
        const words = O.omegaEngine.probe(me.state, p.x, p.y, me.v, me.env);
        // (The kind of the other and the minute, whichever two these are.)
        const said = `MEETING A ${['DWARF', 'SPIRAL', 'GIANT'][S.traitsOf(me.c.cycle)[meet.visitor] & 3]} SINCE MINUTE ${Math.floor(meet.m.start * 60)} · A GREAT COLLISION`;
        assert.ok((words ?? '').includes(said), `8 its mark says what it is (${words})`);
        press(p);
        assert.ok(M.riding(me.c) === meet, '8 a click on the mark rides it');
        me.go(310);
        const seen = S.dotZoom(me.c, meet.host);
        assert.ok(seen > 21.9 && seen < 40.1, `8 it comes near enough to see (zoom ${seen.toFixed(1)})`);
      };
      ride();
      const out = [];
      for (let f = 0.24; f < 1.28; f += 0.02) {
        me.at(when(meet, f));
        me.go(20, false);
        for (const who of ['host', 'visitor']) { const p = S.dotAt(me.c, meet[who], me.env); out.push(Math.max(-p.x, p.x - W, -p.y, p.y - H)); }
        assert.ok(M.riding(me.c) === meet, `8 the ride goes on (${f.toFixed(2)})`);
      }
      assert.ok(Math.max(...out) < 0, `8 both stay in the picture to the end (${Math.max(...out).toFixed(0)} cells past its edge)`);
      // One slow flight, then as near as the two need.
      M.rideEnd(me.c.root);
      me.go(200, false);
      assert.equal(M.lensOf(me.c), 1, '8 the ride over, its lens is gone');
      me.at(when(meet, 0.2));
      me.look(meet.host, 1, 300, 90);
      M.rideArm(me.c, meet);
      M.rideTake(me.c, true, me.env);
      let had = null;
      let quick = 0;
      let back = 0;
      for (let k = 0; k < 320; k += 1) {
        me.go(1, false);
        const near = Math.log(me.c.root.cam.z * M.lensOf(me.c));
        if (had !== null) { quick = Math.max(quick, Math.abs(near - had)); if (k < 290) back = Math.max(back, had - near); }
        had = near;
      }
      assert.ok(quick < 0.06 && back < 1e-3, `8 the ride goes there in one slow movement (${quick.toFixed(3)} a step, back ${back.toFixed(3)})`);
      // The same with the wheel rolled out meanwhile: it ends farther off than the camera's own part goes, and still without a jump.
      M.rideEnd(me.c.root);
      me.go(200, false);
      me.look(meet.host, 1, 300, 90);
      M.rideArm(me.c, meet);
      M.rideTake(me.c, true, me.env);
      M.RIDE.own = [0.1, 2.2];
      for (let k = 0; k < 20; k += 1) me.act('wheel-out');
      let out2 = null;
      let leapt = 0;
      for (let k = 0; k < 420; k += 1) { me.go(1, false); const near = Math.log(me.c.root.cam.z * M.lensOf(me.c)); if (out2 !== null) leapt = Math.max(leapt, Math.abs(near - out2)); out2 = near; }
      assert.ok(leapt < 0.06, `8 nor does it jump at the end of a flight that stays far off (${leapt.toFixed(3)} a step)`);
      M.RIDE.own = [0.4, 2.2];
      M.rideEnd(me.c.root);
      me.go(200, false);
      M.rideArm(me.c, meet);
      M.rideTake(me.c, true, me.env);
      me.go(320, false);
      // ONE distance: the same from the first pass to the second, then a single slow drift nearer; the whole swing in the picture; nothing beside the two larger or as bright.
      const far1 = [];
      const nearness = (f) => {
        me.at(when(meet, f));
        me.go(200, false);
        for (const who of f > 0.8 ? ['host'] : ['host', 'visitor']) {
          const p = S.dotAt(me.c, meet[who], me.env);
          far1.push(Math.max(-p.x, p.x - W, -p.y, p.y - H));
        }
        const half = S.webOvalOf(me.c, meet.host, S.dotZoom(me.c, meet.host)).half;
        for (let i = 0; i < me.c.cycle.matter.n; i += 211) {
          if (me.c.rails.matterIn[i] === 1 || i === meet.host || i === meet.visitor) continue;
          const zoom = S.dotZoom(me.c, i);
          if (zoom < 60) assert.ok(S.webOvalOf(me.c, i, Math.min(30, zoom)).half <= half, '8 no other galaxy is larger than the pair ridden');
          assert.ok(M.besideRide(me.c, i) < ((S.traitsOf(me.c.cycle)[i] & 3) === 0 ? 0.3 : 0.75), '8 the others are dimmer while it lasts, the dwarfs all but gone');
        }
        return half;
      };
      const held = [0.24, 0.3, 0.36, 0.42, 0.5].map(nearness);
      assert.ok(Math.max(...held) / Math.min(...held) < 1.02, `8 riding, the view keeps one distance from the first pass on (${held.map((x) => x.toFixed(0)).join(', ')} cells)`);
      const after = [0.6, 0.7, 0.8, 0.9, 1.05].map(nearness);
      assert.ok(after.every((x, k) => x >= (k ? after[k - 1] : held[4]) - 0.5) && after[4] / held[4] < 1.7, `8 then drifts nearer once (${after.map((x) => x.toFixed(0)).join(', ')})`);
      assert.ok(Math.max(...far1) < 0, `8 the whole swing is in the picture (${Math.max(...far1).toFixed(0)} cells past its edge)`);
      const bright = () => me.draw().reduce((n, c) => n + (c !== 0 && c !== palette.nigrosine ? 1 : 0), 0);
      me.at(when(meet, 0.34));
      me.go(200);
      const full = bright();
      const was5 = D.LOOK.near.most;
      D.LOOK.near.most = 0;
      const bare = bright();
      D.LOOK.near.most = was5;
      assert.ok(full - bare > 60, `8 seen near, the tails have more grains (${full} cells lit, ${bare} without)`);
      const lens = M.lensOf(me.c);
      me.act('wheel-in');
      me.act('wheel-in');
      me.go(120, false);
      assert.ok(M.riding(me.c) === meet && M.lensOf(me.c) > lens * 1.15, '8 the wheel is yours on the ride');
      me.at(when(meet, 1.27));
      me.go(120, false);
      const was = { ...me.c.root.cam };
      me.at(when(meet, 1.31));
      me.go(5, false);
      assert.ok(M.riding(me.c) === null, '8 the ride ends as the last of the tails is home');
      assert.ok(Math.abs(me.c.root.cam.z / was.z - 1) < 0.05, '8 and the view stays there');
      ride(0.3);
      const z = me.c.root.cam.z;
      me.act('wide');
      me.go(30, false);
      assert.ok(M.riding(me.c) === null && Math.abs(me.c.root.cam.z / z - 1) < 0.02, '8 ESC lets go and stays');
      ride(0.3);
      const c = { x: 60, y: 200 };
      me.env.pointer = { ...c, down: true };
      O.omegaEngine.press(me.state, c.x, c.y, me.v, me.env, false);
      for (let k = 1; k < 8; k += 1) { me.env.pointer = { x: c.x + k * 6, y: c.y, down: true }; me.go(1); }
      me.env.pointer = { x: c.x + 42, y: c.y, down: false };
      me.go(10);
      assert.ok(M.riding(me.c) === null, '8 a drag lets go');
      // Click by click: the ride, the galaxy, in. (Till 2026-12-24 the mark took the third click too, and the ride began again. Only a smaller one has its mark back by then: over
      // `MEET_MARK.near` cells it is gone. So one is looked for whose mark is there again.)
      const home = () => { for (let k = 0; k < 12 && me.state.rung !== 'cosmos'; k += 1) { me.env.pointer = null; me.act('wide'); me.go(90, false); } me.act('wide'); me.c.root.camTo = { x: 0.5, y: 0.25, z: 1 }; me.go(20, false); };
      let third = 0;
      for (const one of list) {
        home();
        me.at(when(one, 0.3));
        me.look(one.host, 3.4, 300, 90);
        me.go(45);
        const mark = M.marksShown(me.c).find((m) => m.meet === one);
        if (mark === undefined) continue;
        press({ x: mark.x + mark.r * 0.7, y: mark.y + mark.r * 0.5 });
        if (M.riding(me.c) !== one) continue;
        me.go(310);
        press(S.dotAt(me.c, one.host, me.env));
        me.go(120);
        const to = goOf(me.c.root).to;
        assert.ok(M.riding(me.c) === null && (to === one.host || to === one.visitor), '8 a second click ends the ride and goes to the galaxy');
        const p = S.dotAt(me.c, to, me.env);
        assert.ok(far(p, { x: W / 2, y: H / 2 }) < 8, `8 (and there it is, in the middle: ${far(p, { x: W / 2, y: H / 2 }).toFixed(1)} cells off, it drifts on)`);
        if (M.markUnder(me.c, p.x, p.y, me.env) !== one) continue;
        press(p);
        for (let k = 0; k < 60 && me.state.rung === 'cosmos'; k += 1) me.go(20, false);
        assert.ok(me.state.rung === 'galaxy' && me.state.dot === to, `8 a third click goes in, its mark there again or not (${me.state.rung}${M.riding(me.c) === null ? '' : ', riding again'})`);
        third += 1;
        break;
      }
      assert.equal(third, 1, '8 (one was found whose mark is there again after the second click)');
      home();
      assert.equal(me.state.rung, 'cosmos', '8 (and out again)');
      me.env.pointer = null;
      me.look(meet.host, 47.9);
      for (let k = 0; k < 8 && me.state.rung === 'cosmos'; k += 1) { me.act('zoom-in'); me.go(20); }
      me.go(40);
      assert.ok(me.state.rung === 'galaxy' && M.marksShown(me.c).length === 0, '8 none is marked while a galaxy is entered');
      console.log(`8 the marks: at most ${most} over 50 views, never round a hole; one says what it is, a click rides it, both in view to the end; ESC and a drag let go; clicked again it goes to the galaxy, and once more in`);
    },
    9() {
      const me = sky(412);
      const meet = me.meets()[8];
      // (A slice's own cost is the least of several makes: what the machine does beside it is not counted.)
      let least = [];
      let pair;
      const { ask, plan } = meet;
      let total = Infinity;
      for (let q = 0; q < 6; q += 1) {
        const work = MK.makePair(ask, plan);
        const took = [];
        for (;;) { const t = performance.now(); const r = work.next(); took.push(performance.now() - t); if (r.done) { pair = r.value; break; } }
        total = Math.min(total, took.reduce((a, b) => a + b, 0));
        least = took.map((t, i) => Math.min(t, least[i] ?? Infinity));
      }
      const worst = Math.max(...least);
      assert.ok(worst < 3, `9 no slice of making is over 3 ms (${worst.toFixed(1)})`);
      assert.ok(pair.kept > 0, '9 it is made');
      me.at(when(meet, 1.4));
      me.look(meet.host, 28);
      me.still(true);
      me.draw();
      assert.ok(meet.pair === null && meet.left !== null, '9 what is left of one that is over is its one stamp');
      // Come upon on the live map when it is over: made in slices, and there.
      const later = sky(412);
      const old = later.meets()[8];
      later.at(when(old, 1.5));
      later.look(old.host, 28);
      later.go(120);
      assert.ok(old.left !== null && old.come > 0, '9 one come upon after it is over has its last stamp made');
      console.log(`9 made in ${least.length} slices, the longest ${worst.toFixed(1)} ms, ${total.toFixed(0)} ms in all; over, only its stamp is kept (${meet.left.stamp.dens.byteLength * 2} bytes)`);
    },
    10() {
      const me = sky(412);
      const meet = me.meets()[8];
      const count = (f, grains) => {
        me.at(when(meet, f));
        me.look(meet.host, 38);
        me.still(true);
        const was = M.MEET.most;
        if (!grains) M.MEET.most = 0;
        const left = meet.left;
        if (!grains) meet.left = null;
        const p = Uint32Array.from(me.draw());
        M.MEET.most = was;
        meet.left = left ?? meet.left;
        me.still(false);
        return p;
      };
      const said = [];
      for (const f of [0.34, 0.66]) {
        const [with_, without] = [count(f, true), count(f, false)];
        let more = 0;
        with_.forEach((c, i) => { if (c !== without[i]) more += 1; });
        assert.ok(more > 150, `10 the two are drawn in their grains (${more} cells differ from the ovals', at ${f})`);
        said.push(`${more} at ${f}`);
      }
      me.at(when(meet, 1.4));
      me.look(meet.host, 38);
      me.still(true);
      const left = Uint32Array.from(me.draw());
      M.MEET.on = false;
      const old = Uint32Array.from(me.draw());
      M.MEET.on = true;
      let more = 0;
      left.forEach((c, i) => { if (Math.hypot((i % W) - W / 2, Math.floor(i / W) - H / 2) < 40 && c !== old[i]) more += 1; });
      assert.ok(more > 100, `10 what is left is a new galaxy (${more} cells)`);
      console.log(`10 drawn in its grains: cells that are not the ovals' ${said.join(', ')}; what is left differs from the old host in ${more}`);
    },
    11() {
      const LEN = 600_000;
      const pace = process.env.MEET_PLANT === 'hurry' ? 2.7 : 1;
      const v = parseValues(CYCLICAL_DEF, { detail: 'high', cell: 4, readout: 'off', minutes: 10 });
      const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5, ground: palette.nigrosine, still: false };
      now = C.CYCLE_EPOCH + 414.8 * LEN;
      const state = O.omegaEngine.init(env, v);
      const c = state.cosmos;
      const step = () => O.omegaEngine.step(state, v, env);
      step();
      const meet = M.pairsAt(c).list[5];
      const at = (f) => C.CYCLE_EPOCH + (414 + when(meet, f)) * LEN;
      const px = new Uint32Array(W * H);
      const luma = (q) => (q === 0 ? 22 : 0.3 * (q & 255) + 0.59 * ((q >>> 8) & 255) + 0.11 * ((q >>> 16) & 255));
      now = at(0.2);
      step();
      M.rideArm(c, meet);
      M.rideTake(c, true, env);
      let [most, quick] = [0, 0];
      const all = [];
      for (let f = 0.2; f < 1.27; f += 0.02) {
        // (Each look: the grains and the lens put there at once, then the page's own steps, and two pictures a thirtieth of a second apart.)
        env.still = true;
        now = at(f);
        step();
        O.omegaEngine.render(state, v, px, palette, env);
        env.still = false;
        const seen = [];
        const spots = [];
        for (const k of [-2, -1, 0, 1]) {
          for (const q of [1, 2]) { now = at(f) + ((k * 2 + q) * 1000 * pace) / 60; step(); }
          O.omegaEngine.render(state, v, px, palette, env);
          if (k < 0) continue;
          seen.push(Float32Array.from(px, luma));
          spots.push([meet.host, meet.visitor].map((dot) => ({ ...S.dotAt(c, dot, env), long: 2 * S.webOvalOf(c, dot, S.dotZoom(c, dot)).half })));
        }
        const change = seen[0].reduce((n, x, i) => n + Math.abs(x - seen[1][i]), 0) / (W * H);
        all.push(change);
        if (process.env.SHOW) console.log(f.toFixed(2), change.toFixed(2));
        most = Math.max(most, change);
        if (f < 0.78) for (const q of [0, 1]) quick = Math.max(quick, (far(spots[0][q], spots[1][q]) * 15) / spots[0][q].long);
      }
      const quiet = [...all].sort((a, b) => a - b)[all.length >> 1];
      assert.ok(quick < 1, `11 no body goes more than its own length in half a second (${quick.toFixed(2)})`);
      assert.ok(most < 4, `11 the picture never changes by more than 4 (${most.toFixed(1)}, ${quiet.toFixed(1)} in the middle)`);
      // (Grains dealt afresh from picture to picture are a small change each time, and never stop: the middle shows them.)
      assert.ok(quiet < 1.85, `11 the picture is quiet for most of the event (${quiet.toFixed(2)} in the middle)`);
      console.log(`11 at CYCLE 10 the event lasts ${(meet.m.len * 600).toFixed(0)} s; a body goes at most ${quick.toFixed(2)} of its length in half a second; the picture changes by at most ${most.toFixed(1)}, ${quiet.toFixed(1)} in the middle`);
    },
  };
  M.MEET.on = true;
  for (const n of which.split(',')) { const t = performance.now(); test[n](); if (process.env.TIMES) console.log(`   (${((performance.now() - t) / 1000).toFixed(1)} s)`); }
}
const one = argv.indexOf('--one');
const only = argv.indexOf('--only');
if (one >= 0) claims(argv[one + 1]);
else if (only >= 0) claims(argv[only + 1]);
else void main();
