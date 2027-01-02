/**
 * EVEN WHEEL: many rolls are one glide (docs/lanes/even-wheel/BRIEF.md; `app/lib/backdrops/even-wheel.ts`). OMEGA itself, headless, rolled as a hand rolls; every number is read off the eye. A roll: 1.25 times nearer, or one notch over the ground.
 *   1 even rolls, at two, three and four a second, at every stage, in and out: from a moment after the second roll (it has told the hand's beat) to the last, the pace is never under 80 nor over 125 of 100 of its mean
 *   2 after n rolls one is where one is today, to a thousandth of a roll, at every stage (through the door to a hundredth: which star is meant, and how long a roll toward it is, is read from where the eye is just then, today too); and over the seam to the ground and back, where today loses what was still to go, every roll counts
 *   3 no one waits for the first roll: 40 ms after it the eye has moved; and the last glide is over within 0.6 s of the last roll, to a hundredth of a roll, and at rest there
 *   4 at 30, 60 and 144 pictures a second the same place at the same moment, to a hundredth of a roll
 *   5 turned round in the middle of a glide: no picture changes the pace by more than a soft start's worth, nothing goes past where it was sent, and it ends where it should
 *   6 a picture 200 ms late makes no leap of the eye of more than two usual ones, and nothing is lost
 *   7 a roll in the middle of a click's flight goes on from its pace
 *   8 whoever asks where a glide ends is told where it ends and when (`glideEnds`); rolls still owed (`owedNow`) are carried out at the hand's pace, all of them
 *   9 switched off (it is shipped on since 2026-12-26): ten ways by the wheel are the pictures of `--base` (else origin/main, its switch off as well), cell for cell
 *   10 a sky made in the very moment a hand rolls out of another one sets off by its own first roll, as if there had been none, and is where it would have been to the last digit
 *   11 what no wheel sent goes as it always did: a storm ridden down from orbit to the ground is at every step as high as with the law switched off; and clicked in the middle of a roll it is at the ground as high as then
 *   12 let go of in the middle of a roll (a star marked and gone to does so), the eye stands where it is at once: it goes no hair's breadth on
 * node Temp/check-even-wheel.cjs [--only 1,4]     all at once, each claim in a process of its own, some four side by side
 * node Temp/check-even-wheel.cjs --plants         each planted fault must be seen by its claim
 */
const assert = require('node:assert/strict'), { createHash } = require('node:crypto'), { spawn } = require('node:child_process');
const K = require('./even-wheel/kit.cjs');
const argv = process.argv.slice(2), opt = (n, or = null) => { const i = argv.indexOf(n); return i < 0 ? or : argv[i + 1]; };
const LAW = 'even-wheel.ts', GROUND = 'starfieldplus/step-ground.ts', VISIT = 'starfieldplus/step-visit.ts';
/** name: [file, what is there, what is put there, the claim that must see it, its part] */
const PLANTS = {
  beat: [LAW, '  if (gaps.length === 0) return LAW.beat;', '  if (gaps.length >= 0) return LAW.beat;', '1:suns'],
  stops: [LAW, "Math.max(it.size, 1e-6), LAW.over, most);", "Math.max(it.size, 1e-6), LAW.over, most); it.plan.v = 0;", '1:web'],
  seam: [LAW, 'Math.min(1.2 * Math.abs(rolls), Math.max(0.87 * Math.abs(rolls), Math.abs(same)))', 'Math.abs(same)', '1:seam'],
  stands: [VISIT, "glideTakes(c, 'ground', -c.lh, handedPace(", "glideTakes(c, 'ground', -c.lh, 0 * handedPace(", '1:seam'],
  foretold: ['starfieldplus/gas/live.ts', 'in: n / 60 }', 'in: 0 }', '8:clouds'],
  short: ['cyclical/sim.ts', 'const z = Math.exp(by ?? lz', 'const z = Math.exp(by !== null ? by * 0.999 : lz', '2:web'],
  past: [LAW, '  let { ends } = it.plan, now = at(it.plan, CLOCK.now);', '  let { ends } = it.plan, now = at(it.plan, CLOCK.now); if (now.v > 0) now.x += 2;', '8:law'],
  lost: [VISIT, 'c.lhAim = Math.max(Math.log(c.floor), c.lh -', 'c.lhAim = Math.max(Math.log(c.floor), c.lh - 0 *', '2:seam'],
  dropped: [GROUND, "    if (EVEN_WHEEL.on && (terrain.over ?? 0) > 0) {", "    if (EVEN_WHEEL.on && (terrain.over ?? 0) > 1e9) {", '2:seam'],
  waits: [LAW, '  const s = Math.max(0, t - p.t), left', '  const s = Math.max(0, t - p.t - 0.05), left', '3:web'],
  long: [LAW, '  over: 0.59,', '  over: 0.7,', '3:web'],
  pictures: [LAW, '  CLOCK.now += CLOCK.told === null ? 1 / 60 : CLOCK.step;', '  CLOCK.now += 1 / 60;', '4:suns'],
  moment: [LAW, '  HAND.next = ms / 1000;\n', '', '4:web'],
  jerk: [LAW, 'sets = v * (goal - x) < 0 ? LAW.turns', 'sets = v * (goal - x) < 0 ? 0.01', '5:suns'],
  leap: [LAW, '1.9 * CLOCK.usual, Math.min(gone, 1.75 * CLOCK.usual) + 0.15 * CLOCK.usual', 'Infinity', '6:suns'],
  dead: [VISIT, "glideFlies(visit, Math.log(was / now) * 60, MOST_ZOOM * 60);", '', '7:flight'],
  seen: ['cyclical/sim.ts', "glideSeen(root, 'near', lz, Math.log(z), lt);", "glideSeen(root, 'near', lz, lz, lt);", '7:web'],
  told: [LAW, 'in: Math.max(0, plan.ends - CLOCK.now) }', 'in: Math.max(0, plan.ends - plan.t) }', '8:suns'],
  owed: [LAW, '  owed.next += beat();', '  owed.next += beat() * 1.6;', '8:suns'],
  anew: [LAW, '  Object.assign(LAST, { v: 0, size: 0, on: -Infinity });\n', '', '10:web'],
  clock: [LAW, '  if (CLOCK.told === null) Object.assign(CLOCK, { now: 0, was: 0, ends: 0 });\n', '', '10:web'],
  rides: [VISIT, ' && glideEnds(visit) !== null && visit.shown', ' && visit.shown', '11:storm'],
  taken: ['starfieldplus/storms.ts', '  wheelLetGo();\n', '', '11:rolled'],
  runson: [LAW, '  } else if (x === goal) {', '  } else if (x === goal && CLOCK.now < 0) {', '12:law'],
  shipped: [LAW, '{ on: true as boolean }', '{ get on() { return true; }, set on(v: boolean) { void v; } }', '9:suns'],
};
const PLANT = opt('--plant');
let put = 0;
/** An engine at a stage, the law on (or off), this run's fault in it. */
function at(stage, { on = true, root = K.ROOT } = {}) {
  const ways = stage === 'way', plants = PLANT === null || root !== K.ROOT ? [] : [PLANTS[PLANT].slice(0, 3)];
  const me = K.place(root, stage, { ways, plants, before: (L) => { L(LAW).EVEN_WHEEL.on = on; /* (ONE BLACK HOLE off on both sides: what is held to main's pictures here is of another switch.) */ require('./no-hitch/kit.cjs').holesOff(L); /* (And so for the web's one grid.) */ if (!on) require('./no-hitch/kit.cjs').gridOff(L); } });
  put += plants.length;
  return me;
}
const even = (n, a) => Array.from({ length: n }, (_, k) => k / a);
const one = (stage) => (stage === 'ground' ? Math.log(1.4 / 0.003) / 26 / K.ONE : 1);
const say = (s) => console.log(s);
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a.toFixed(4)} and ${b.toFixed(4)}`);
const end = (list) => list[list.length - 1].u;

const test = {
  1(stage) {
    const said = [];
    // (The seam: from an orbit down to the ground and on, and back.)
    const far = [], seam = stage === 'seam', me = at(seam ? 'low' : stage);
    for (const a of [2, 3, 4]) for (const way of ['in', 'out']) {
      const times = even(seam ? (way === 'in' ? 14 : 13) : 10, a), list = K.ride(me, times, `wheel-${way}`, { each: () => { if (seam) { const g = me.state.galaxy, t = me.L('starfieldplus/whereabouts.ts').visitTarget(g, g.visit, { x: 0, y: 0, z: 0 }); far.push({ d: Math.hypot(g.camera.x - t.x, g.camera.y - t.y, g.camera.z - t.z), ground: (g.visit.terrain ?? null) !== null }); } } });
      K.rest(me, 60);
      const on = list.filter((q) => q.t > times[1] + 0.13 && q.t <= times[times.length - 1] + 1e-6 && q.pace !== null);
      if (seam) {
        // In rolls, over the seam and all: the picture in which one has it after the other is told by where the eye stands. And what is seen, how fast the world's middle comes nearer, changes there by no more than a roll's two lengths need.
        const k = far.findIndex((q, n) => n > 0 && q.ground !== far[n - 1].ground), pace = (n) => Math.log(far[n - 1].d / far[n].d), jump = Math.abs(pace(k + 1) / pace(k - 1) - 1);
        assert.ok(k > 5 && jump < 0.5, `1 seam ${way}: at the hand-over the eye's own pace changes by ${(100 * jump).toFixed(0)} of 100`);
        const to = way === 'in' ? Infinity : list[k].t + 0.45; // (Out, the orbit ends at a world's far zoom soon after.)
        const P = on.filter((q) => q.t <= to).map((q) => Math.abs(q.pace) / (q.stage === 'ground' ? one('ground') : 1)), mean = P.reduce((x, y) => x + y, 0) / P.length, [least, most] = [Math.min(...P) / mean, Math.max(...P) / mean];
        said.push(least, most); far.length = 0;
        if (way === 'out') { me.act('wheel-out'); K.rest(me, 60); far.length = 0; } // (The fourteenth: back where one was.)
        assert.ok(P.length > 60 && least >= 0.8 && most <= 1.25, `1 seam ${way}, ${a} rolls a second: the pace goes from ${(100 * least).toFixed(0)} to ${(100 * most).toFixed(0)} of 100 of its mean`);
        continue;
      }
      {
        const P = on.map((q) => Math.abs(q.pace)), mean = P.reduce((x, y) => x + y, 0) / P.length;
        assert.ok(P.length > 60, `1 ${stage}: there is something to measure (${P.length})`);
        assert.ok(mean > 0.5, `1 ${stage}: the eye goes at all`);
        const [least, most] = [Math.min(...P) / mean, Math.max(...P) / mean];
        said.push(least, most);
        assert.ok(least >= 0.8 && most <= 1.25, `1 ${stage} ${way}, ${a} rolls a second: the pace goes from ${(100 * least).toFixed(0)} to ${(100 * most).toFixed(0)} of 100 of its mean`);
      }
    }
    say(`ok 1  ${stage}: even rolls, two to four a second: between ${(100 * Math.min(...said)).toFixed(0)} and ${(100 * Math.max(...said)).toFixed(0)} of 100 of the mean pace`);
  },
  2(stage) {
    if (stage === 'seam') {
      const me = at('low'), v = () => me.state.galaxy.visit, u0 = K.read(me).u, n = 13;
      K.ride(me, even(n, 3), 'wheel-in');
      assert.ok(v().terrain, '2 the ground\'s camera has it');
      const c = v().terrain.c, notch = one('ground') * K.ONE, below = (Math.log(1.4) - c.lh) / notch;
      // Where the orbit's numbers stand at 2.4 radii is told by the ratio of the world's first distance: so many of the thirteen rolls were gone there.
      const R = me.L('starfieldplus/framing.ts'), g = me.state.galaxy, gv = me.O.galaxyValues(me.state, me.v);
      const there = -Math.log((2.4 * R.radiusOf(g, v(), gv)) / R.visitDistance(g, v(), gv, g.aim.r, 1)) / K.ONE;
      near(there - u0 + below, n, 0.05, '2 rolls from orbit to the ground, all of them counted');
      K.ride(me, even(5, 3), 'wheel-in'); K.ride(me, even(n + 5, 3), 'wheel-out');
      // (Out again it stops at the far zoom of a world, as ever: one comes that far.)
      assert.ok((v().terrain ?? null) === null, '2 the orbit has it again');
      const top = -Math.log(R.planetMost(g, v(), gv)) / K.ONE;
      if (v().planet >= 0) near(K.read(me).u, Math.max(top, u0), 0.05, '2 back out in orbit');
      say(`ok 2  seam: ${n} rolls from an orbit to the ground are ${(there - u0 + below).toFixed(3)} rolls of way; and as many out are back in orbit`);
      return;
    }
    const ends = [false, true].map((on) => { let me = null; const l = []; for (const [n, a] of [[1, 2], [3, 3], [6, 4]]) for (const way of ['in', 'out']) { if (me === null || (stage === 'way' && way === 'in')) { me = at(stage, { on: false }); me.L(LAW).EVEN_WHEEL.on = on; } /* (A world goes on round its sun: each ride with the pointer on it afresh.) */ l.push(end(K.ride(me, even(n, a), `wheel-${way}`, { rest: 1.8 }))); } return l; });
    ends[0].forEach((was, k) => near(ends[1][k], was, stage === 'door' ? 0.01 : 0.001, `2 ${stage}, ride ${k}: with the glide and today`));
    say(`ok 2  ${stage}: after one, three and six rolls, in and out, one is where one is today (${Math.max(...ends[0].map((q, k) => Math.abs(q - ends[1][k]))).toExponential(1)} of a roll off at the most)`);
  },
  3(stage) {
    const me = at(stage), size = one(stage);
    K.page(me, 60, [[0.5, 'none']], { rest: 0.5 });
    const u0 = K.read(me).u;
    // (Rolled just after a picture: the worst that can be.)
    const list = K.page(me, 60, [[0.201, 'wheel-in']], { rest: 1 }), moved = list.find((q) => Math.abs(q.u - u0) > 1e-4 * size);
    assert.ok(moved !== undefined && moved.t - 0.201 <= 0.04, `3 ${stage}: the eye sets off ${moved === undefined ? 'never' : `${(1000 * (moved.t - 0.201)).toFixed(0)} ms after the first roll`}`);
    let latest = 0;
    for (const [n, a] of [[1, 2], [6, 2], [6, 4], [5, 12]]) {
      const times = even(n, a).map((t) => [t + 0.1, 'wheel-in']), l = K.page(me, 60, times, { rest: 1 }), z = end(l), over = [...l].reverse().find((q) => Math.abs(q.u - z) > 0.01 * size).t - times[n - 1][0];
      latest = Math.max(latest, over);
      assert.ok(over <= 0.6, `3 ${stage}, ${n} rolls ${a} a second: the glide is over ${over.toFixed(2)} s after the last`);
      const still = l.filter((q) => q.t > times[n - 1][0] + 0.62);
      assert.ok(still.length > 10 && still.every((q) => Math.abs(q.u - z) < 1e-6), `3 ${stage}: at rest after it`);
      K.page(me, 60, times.map(([t]) => [t, 'wheel-out']), { rest: 1 });
    }
    say(`ok 3  ${stage}: moved ${(1000 * (moved.t - 0.201)).toFixed(0)} ms after the first roll, over ${latest.toFixed(2)} s after the last`);
  },
  4(stage) {
    const times = [0.107, 0.513, 0.881, 1.207, 1.463, 2.111], size = one(stage), rides = [30, 60, 144].map((fps) => { const me = at(stage); K.page(me, fps, [[0.6, 'none']], { rest: 0.4 }); return K.page(me, fps, times.map((t) => [t, 'wheel-in'])); });
    // (Between two of the sixty a second: by the curve through four of them.)
    const read = (l, t) => { const i = l.findIndex((q) => q.t >= t); if (i < 2 || i > l.length - 2) return null; const p = l.slice(i - 2, i + 2); return p.reduce((s, a, n) => s + a.u * p.reduce((m, b, k) => (k === n ? m : (m * (t - b.t)) / (a.t - b.t)), 1), 0); };
    let worst = 0, n = 0, when = '';
    for (const l of [rides[0], rides[2]]) for (const q of l) { const u = read(rides[1], q.t); if (u === null) continue; n += 1; const off = Math.abs(u - q.u) / size; if (off > worst) [worst, when] = [off, `${l === rides[0] ? 30 : 144} a second, ${q.t.toFixed(3)} s: ${(q.u / size).toFixed(3)}, ${(u / size).toFixed(3)}`]; }
    assert.ok(n > 150, `4 (${n} moments)`);
    assert.ok(worst <= 0.01, `4 ${stage}: at 30 or 144 pictures a second the eye is ${worst.toFixed(3)} of a roll from where it is at 60 (${when})`);
    say(`ok 4  ${stage}: 30, 60 and 144 pictures a second, ${n} moments: ${worst.toFixed(4)} of a roll apart at the most`);
  },
  5(stage) {
    const me = at(stage), size = one(stage), u0 = K.read(me).u;
    let worst = 0;
    for (const gap of [0.05, 0.12, 0.25, 0.4]) {
      const start = K.read(me).u, ins = even(4, 4), outs = even(4, 4).map((t) => ins[3] + gap + t), list = [];
      let done = [0, 0], pace = 0, far = -Infinity;
      for (let k = 0; k < 200; k += 1) {
        for (const [n, l, act] of [[0, ins, 'wheel-in'], [1, outs, 'wheel-out']]) while (done[n] < 4 && l[done[n]] <= k / 60 + 1e-6) { me.act(act); done[n] += 1; }
        const a = K.read(me); me.picture(); const b = K.read(me), p = ((b.u - a.u) * 60) / size;
        worst = Math.max(worst, Math.abs(p - pace)); pace = p; far = Math.max(far, b.u); list.push(b.u);
      }
      near(end([{ u: list[199] }]), start, 0.001, `5 ${stage}: four in and four out are back where one was`);
      assert.ok(far - start <= 4.001 * size, `5 ${stage}: it went past where it was sent (${((far - start) / size).toFixed(3)} rolls)`);
    }
    // (At four a second each way the pace turns by some ten rolls a second; softly that is under 1.6 a picture. Today it is ten and more in one.)
    assert.ok(worst < 1.6, `5 ${stage}: turned round, one picture changes the pace by ${worst.toFixed(2)} rolls a second`);
    void u0; say(`ok 5  ${stage}: turned round in mid-glide at four moments: no picture changes the pace by more than ${worst.toFixed(2)} rolls a second; back where it was, never past`);
  },
  6(stage) {
    const size = one(stage), times = even(8, 3).map((t) => [t + 0.1, 'wheel-in']), run = (slow) => { const me = at(stage); K.page(me, 60, [[0.6, 'none']], { rest: 0.4 }); return K.page(me, 60, times, { slow, rest: 1.5 }); };
    const smooth = run(null), usual = Math.max(...smooth.slice(1).map((q, k) => q.u - smooth[k].u));
    let worst = 0;
    for (const k of [20, 75, 140]) {
      const l = run({ k, by: 0.2 }), leap = Math.max(...l.slice(1).map((q, n) => q.u - l[n].u)); worst = Math.max(worst, leap / usual);
      assert.ok(leap <= 2 * usual, `6 ${stage}: a picture 200 ms late makes a leap of ${(leap / usual).toFixed(1)} usual ones`);
      near(end(l) / size, end(smooth) / size, 0.001, `6 ${stage}: nothing is lost`);
    }
    say(`ok 6  ${stage}: a picture 200 ms late, at three moments: ${worst.toFixed(2)} usual ones at the most, and the same end`);
  },
  7(what) {
    const me = at(what === 'web' ? 'web' : 'suns'), deep = () => Math.log(what === 'web' ? me.cosmos.root.cam.z : 1 / me.dist()) / K.ONE;
    let act;
    if (what === 'web') { const { w, h } = me.env; me.click(w / 2, h / 2); me.picture(); me.picture(); me.up(); act = 'zoom-in'; } // (The + key: a roll of the wheel there goes in to the galaxy clicked, which is a flight still.)
    else {
      // To another sun by a click's flight: how far off it is, is read where the eye stands.
      const g = me.state.galaxy, W = me.L('starfieldplus/whereabouts.ts'), out = { x: 0, y: 0, z: 0 };
      me.dist = () => { const t = W.visitTarget(g, g.visit, out); return Math.hypot(t.x - g.camera.x, t.y - g.camera.y, t.z - g.camera.z); };
      me.act('next'); act = 'wheel-out';
    }
    const paces = []; let was = null, rolled = -1;
    for (let k = 0; k < 90; k += 1) {
      const u = deep(); me.picture(); const p = (deep() - u) * 60; paces.push(p);
      if (rolled < 0 && k > 4 && Math.abs(p) > 2 && (what === 'web' ? was !== null && Math.abs(p) < Math.abs(was) : (me.state.galaxy.visit.arrive > 0.3))) { rolled = k; me.act(act); }
      was = p;
    }
    assert.ok(rolled > 0, '7 (a flight was on)');
    const step = Math.abs(paces[rolled + 1] - paces[rolled]) / Math.abs(paces[rolled]);
    assert.ok(step < 0.35, `7 ${what}: a roll in the flight changes its pace by ${(100 * step).toFixed(0)} of 100 in one picture (${paces[rolled].toFixed(2)}, then ${paces[rolled + 1].toFixed(2)})`);
    say(`ok 7  ${what}: a roll in the middle of a click's flight: ${paces[rolled].toFixed(2)} rolls a second before it, ${paces[rolled + 1].toFixed(2)} in the next picture`);
  },
  8(stage) {
    if (stage === 'law') {
      // The law by itself, asked anything at all: a number always, never past where it was sent by a roll the same way, and there at the end.
      const W = require('./no-hitch/kit.cjs').loader(K.ROOT, PLANT === null ? [] : [PLANTS[PLANT].slice(0, 3)])(LAW), dice = (() => { let s = 9; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); })();
      put += PLANT === null ? 0 : 1;
      W.EVEN_WHEEL.on = true;
      for (let n = 0; n < 400; n += 1) {
        const who = {}; let x = 0, goal = 0, inward = dice() < 0.5, still = dice() < 0.3;
        for (let k = 0; k < 260; k += 1) {
          if (k < 160 && dice() < 0.12) { if (!still && dice() < 0.2) inward = !inward; W.wheelHeard(inward ? 'wheel-in' : 'wheel-out'); goal = Math.max(-3, Math.min(3, goal + (inward ? 1 : -1) * (dice() < 0.1 ? 0 : dice()))); if (dice() < 0.05) goal = x; }
          W.wheelStep(); const to = W.glide(who, 'near', x, goal, dice() < 0.1 ? 4 : Infinity);
          if (to !== null) x = to; assert.ok(Number.isFinite(x) && Math.abs(x) < 3.5, `8 the law gives ${x}`);
        }
        near(x, goal, 1e-6, '8 the law, asked anything: it ends where it was sent');
      }
      say('ok 8  the law by itself: 400 hands at random, each ends where it was sent'); return;
    }
    if (stage === 'clouds') {
      // Close over a gas world's clouds the view sets off a tenth of a second after the wheel (`HEARD`), and what is near is made ahead for where it will be.
      const me = at(stage), { zoomLater } = me.L('starfieldplus/gas/live.ts'), v = me.state.galaxy.visit, said = []; let worst = 0, n = 0, last = -1;
      for (let k = 0; k < 200; k += 1) { if (k % 24 === 0 && k < 120) { me.act('wheel-in'); last = k; } me.picture(); const z = zoomLater(v, 8); said.push(z); const was = said[k - 8]; if (was !== undefined && was !== null && last <= k - 8) { n += 1; worst = Math.max(worst, Math.abs(Math.log(was / v.shown))); } }
      assert.ok(n > 60, `8 (${n} times foretold)`); assert.ok(worst < 1e-3, `8 clouds: foretold eight steps ahead it is off by ${worst.toFixed(4)}`); near(Math.log(v.shown), Math.log(v.zoom), 1e-6, '8 clouds: at its end');
      say(`ok 8  clouds: over a gas world, where the view is in eight steps is known to ${worst.toExponential(1)}, ${n} times asked`); return;
    }
    const me = at(stage), W = me.L(LAW), who = () => (stage === 'web' ? me.cosmos.root : stage === 'ground' ? me.state.galaxy.visit.terrain.c : me.state.galaxy.visit);
    for (const n of [1, 2, 3]) { me.act('wheel-in'); for (let k = 0; k < 14; k += 1) me.picture(); void n; }
    const told = W.glideEnds(who()), soon = W.glideAt(who(), 0.1), u = () => K.read(me).u * K.ONE;
    assert.ok(told !== null && told.in > 0.1, '8 (it glides)');
    for (let k = 0; k < 6; k += 1) me.picture();
    near(u(), soon, 0.001, `8 ${stage}: where it will be in a tenth of a second`);
    let k = 6; const goal = told.at; while (W.glideEnds(who()) !== null && k < 200) { me.picture(); k += 1; }
    near(u(), goal, 1e-6, `8 ${stage}: where it ends`); near(k / 60, told.in, 0.02, `8 ${stage}: when it ends`);
    // Three rolls by hand, three a second, and five owed: one hand's eight.
    const before = K.read(me).u, owed = { rolls: 5 }, P = [];
    K.rest(me, 60);
    let hand = 0;
    for (let q = 0; q < 240; q += 1) { if (q % 20 === 0 && hand < 3) { me.act('wheel-in'); hand += 1; } if (hand === 3 && W.owedNow(owed)) me.act('wheel-in'); const a = K.read(me).u; me.picture(); P.push(((K.read(me).u - a) * 60) / one(stage)); }
    near((K.read(me).u - before) / one(stage), 8, 0.02, `8 ${stage}: every roll owed is carried out`);
    const on = P.slice(30, 140), mean = on.reduce((a, b) => a + b, 0) / on.length;
    assert.ok(Math.min(...on) > 0.8 * mean && Math.max(...on) < 1.25 * mean, `8 ${stage}: owed rolls go on at the pace that runs (${Math.min(...on).toFixed(2)} to ${Math.max(...on).toFixed(2)})`);
    say(`ok 8  ${stage}: a glide's end is told ${told.in.toFixed(2)} s ahead; five rolls owed go on at the hand's pace, ${Math.min(...on).toFixed(2)} to ${Math.max(...on).toFixed(2)} a second`);
  },
  9(stage) {
    const film = (root) => { const me = at(stage, { on: false, root }), list = []; for (const way of ['in', 'out']) K.ride(me, K.HANDS.uneven().slice(0, 7), `wheel-${way}`, { rest: 0.5, each: () => list.push(createHash('sha1').update(new Uint8Array(me.px.buffer)).digest('hex')) }); return list; };
    const base = opt('--base', 'origin/main'), [was, now] = [film(base), film(K.ROOT)];
    assert.ok(new Set(now).size > 40, '9 (there is something to compare)');
    assert.equal(now.findIndex((q, k) => q !== was[k]), -1, `9 ${stage}: off, a picture is another than ${base}'s`);
    say(`ok 9  ${stage}: off, in and out: ${now.length} pictures, ${new Set(now).size} different ones among them, are ${base}'s, cell for cell`);
  },
};
test[10] = () => {
  const film = (rolled) => {
    const me = at('web'), E = me.L('cyclical/dive.ts').omegaEngine;
    if (rolled) K.ride(me, even(6, 4), 'wheel-out', { rest: 0 }); else { K.rest(me, 75); for (let k = 0; k < 35; k += 1) me.L(LAW).wheelStep(); } // (The same moment for the sky, another for the law's clock.)
    const s = E.init(me.env, me.v), said = [];
    for (let k = 0; k < 90; k += 1) { if (k % 12 === 0) E.action(s, 'wheel-in', me.v, me.env); E.step(s, me.v, me.env); said.push(Math.log(s.cosmos.root.cam.z)); }
    return said;
  };
  const [alone, after] = [film(false), film(true)], off = Math.max(...alone.map((u, k) => Math.abs(u - after[k]))) / K.ONE;
  assert.ok(Math.abs(alone[89] - alone[0]) > 2 * K.ONE, '10 (it goes somewhere)');
  assert.ok(off < 0.01, `10 a sky made while a hand rolled out of another goes another way than one by itself: ${off.toFixed(3)} rolls off`);
  assert.equal(after.findIndex((u, k) => u !== alone[k]), -1, '10 a sky made after another is at some moment a last digit from where it would have been');
  say(`ok 10 a sky made while a hand rolled out of another: ${off.toExponential(1)} rolls off the way it goes by itself`);
};
test[11] = (stage) => {
  const rolled = stage === 'rolled';
  const { loadOf, sceneAt } = require('./weather/place.cjs');
  const ride = (on) => {
    const me = at('web', { on }), said = []; me.point(null); me.act(loadOf(sceneAt(3, 2, 0))); K.rest(me, 600);
    const [storm] = me.state.galaxy.storms.list.filter((o) => !o.over && o.light >= 1).sort((a, b) => b.top - a.top); assert.ok(storm, '11 (a storm to ride)');
    if (rolled) { me.act('wheel-in'); for (let k = 0; k < 4; k += 1) me.picture(); }
    me.act(`storm:${storm.name}`); for (let k = 0; k < 420; k += 1) { me.picture(); const { stage, u } = K.read(me); said.push([stage, u]); }
    return said;
  };
  const [was, now] = [ride(false), ride(true)], down = was.findIndex(([stage]) => stage === 'ground');
  assert.ok(down > 60 && down < 360 && was[419][1] - was[down][1] > 5, '11 (it comes down to the ground)');
  if (rolled) {
    // (The first roll itself goes another way with the law; it is over long before the ground.)
    const far = was.map(([at, u], k) => (at === 'ground' && now[k][0] === 'ground' ? Math.abs(u - now[k][1]) : 0)), worst = Math.max(...far);
    assert.ok(worst < 0.02, `11 a storm clicked in the middle of a roll is ridden up to ${worst.toFixed(3)} rolls from where it was without the law`);
    say(`ok 11 a storm clicked in the middle of a roll: over the ground at most ${worst.toFixed(4)} rolls from the way it always went`); return;
  }
  let most = 0; now.forEach(([stage, u], k) => { assert.equal(stage, was[k][0], '11 a storm ridden comes to the ground at another moment'); most = Math.max(most, Math.abs(u - was[k][1])); });
  assert.ok(most < 1e-6, `11 a storm ridden down, no wheel touched, is up to ${most.toFixed(2)} rolls from where it was without the law`);
  say(`ok 11 a storm ridden from orbit to the ground (there after ${down} steps), no wheel touched: ${most.toExponential(1)} rolls off the way it always went`);
};
test[12] = () => {
  const W = require('./no-hitch/kit.cjs').loader(K.ROOT, PLANT === null ? [] : [PLANTS[PLANT].slice(0, 3)])(LAW); put += PLANT === null ? 0 : 1; let most = 0, went = 0;
  W.EVEN_WHEEL.on = true;
  for (const out of [true, false]) for (const again of ['wheel-in', 'wheel-out', null]) for (const every of [4, 9, 20]) {
    const who = {}; let x = 0, goal = 0; const step = () => { W.wheelStep(); x = W.glide(who, 'near', x, goal) ?? x; };
    for (let k = 0; k < 6; k += 1) { W.wheelHeard(out ? 'wheel-out' : 'wheel-in'); goal += (out ? -1 : 1) * K.ONE; for (let j = 0; j < every; j += 1) step(); }
    went = Math.max(went, Math.abs(goal - x)); const stood = (goal = x); if (again !== null) W.wheelHeard(again);
    for (let k = 0; k < 40; k += 1) { step(); most = Math.max(most, Math.abs(x - stood) / K.ONE); }
  }
  assert.ok(went > 0.3 * K.ONE, '12 (it was in the middle of a roll)');
  assert.ok(most < 1e-9, `12 let go of in the middle of a roll the eye goes on by ${most.toFixed(2)} rolls`);
  say('ok 12 let go of in the middle of a roll, in or out, the eye stands where it is');
};
const PARTS = { 1: ['web', 'door', 'suns', 'way', 'ground', 'seam'], 2: ['web', 'door', 'suns', 'way', 'ground', 'seam'], 3: ['web', 'suns', 'ground'], 4: ['web', 'suns', 'ground'], 5: ['web', 'suns', 'ground'], 6: ['suns', 'ground'], 7: ['web', 'flight'], 8: ['suns', 'ground', 'clouds', 'law'], 9: ['web', 'door', 'suns', 'way', 'ground'], 10: ['web'], 11: ['storm', 'rolled'], 12: ['law'] };

const run = (args) => new Promise((done) => { const p = spawn(process.execPath, [__filename, ...args, ...(opt('--base') === null ? [] : ['--base', opt('--base')])]); let said = ''; p.stdout.on('data', (d) => { said += d; }); p.stderr.on('data', (d) => { said += d; }); p.on('close', (code) => done({ code, said })); });
async function all(jobs, each) { const left = [...jobs]; await Promise.all(Array.from({ length: Math.min(4, left.length) }, async () => { while (left.length > 0) { const job = left.shift(); await each(job); } })); }
(async () => {
  const part = opt('--part');
  if (part !== null) { const [n, stage] = part.split(':'); test[n](stage); if (PLANT !== null && put === 0) throw new Error('the fault was never put in'); return; }
  let bad = 0;
  if (argv.includes('--plants')) {
    const only = opt('--only')?.split(',');
    await all(Object.entries(PLANTS).filter(([name]) => !only || only.includes(name)), async ([name, plant]) => {
      const { code, said } = await run(['--part', plant[3], '--plant', name]), line = /AssertionError[^:]*: (.*)/.exec(said)?.[1] ?? null;
      if (code !== 0 && line !== null && line.startsWith(plant[3].split(':')[0])) say(`seen   ${name}: ${line}`);
      else { bad += 1; say(`MISSED ${name} (${plant[3]}): ${said.trim().split('\n').slice(0, 6).join(' | ')}`); }
    });
  } else {
    const only = opt('--only')?.split(',');
    await all(Object.entries(PARTS).flatMap(([n, l]) => l.map((s) => `${n}:${s}`)).filter((p) => !only || only.includes(p) || only.includes(p.split(':')[0])), async (p) => { const { code, said } = await run(['--part', p]); if (code === 0) process.stdout.write(said); else { bad += 1; say(`FAILED ${p}: ${/AssertionError[^:]*: (.*)/.exec(said)?.[1] ?? said.trim().split('\n').slice(0, 8).join(' | ')}`); } });
  }
  if (bad > 0) { say(`${bad} not as it should be`); process.exitCode = 1; } else say('all as it should be');
})().catch((e) => { console.error(e); process.exitCode = 1; });
