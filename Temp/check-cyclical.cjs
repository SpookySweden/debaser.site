/**
 * CYCLICAL OMEGA (SPEC-starfield-2.md, push 1, "the rails"): Luke's cosmology as plain numbers, run with no browser.
 *
 * Held here:
 *   1. the clock: the real clock gives the same cycle and point to everyone; the seven phases, in order, in his words;
 *      the web's growth only rises and its inverse undoes it; the zoom's size is the same either side of the turn;
 *   2. the same seed gives the same universe at any moment, and a moment worked out straight from the time equals the one
 *      reached step by step;
 *   3. 85 / 15 at every detail; no black hole ever shrinks; nothing swallowed comes back; everything is inside by POINT B
 *      and ENTROPY is full there: it is what POTENTIAL is not, never falls on the way, and is empty as the next cycle opens
 *      (2026-12-22); POINT B is still (nothing changes from 0.85 to the end); burning peaks about a third of
 *      the way through (SPEC: "Burning peaks about a third of the way through and then dies down");
 *   4. GROWS WHERE OLD HOLES WERE: cycle n+1's ripples stand high where cycle n's holes were, and a far cycle's don't;
 *      a hole carried on sits within a drift of where it was;
 *   5. siblings share their parent's holes but have their own ripples and newborns; a wide PBH SPREAD gives more holes
 *      and an earlier web;
 *   6. what the goo does at POINT B: Luke's answer, 'swallowed' ("The holes take it too": by POINT B only the holes are
 *      left), the default; and the switch's other two ways, 'even' and 'frozen';
 *   7. every number finite, every meter 0 to 1, every dot inside the universe; the new field made in under 150 ms;
 *   8. the picture (push 2): every phase looks as the SPEC's table says (no hole before FRICTION, nothing burning before
 *      it, voids in DARK MATTER, the holes grown and the matter gone by EVENT HORIZON, only the holes and their faint
 *      light at POINT B, which is still); THEME recolours it and leaves its shape; the empty sky is the page's ground; the
 *      goo moved a quarter a step stays the moment's own; the goo on the screen is one moment's, swapped in whole after a
 *      round of bands, never a band creeping down (Luke's scan lines, 2026-12-06; red: Temp/cyclical/mutate-scanlines.cjs);
 *      the six moments pinned; a frame under 6 ms of processor time.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/rails.ts app/lib/backdrops/cyclical/cycle.ts app/lib/backdrops/cyclical/sim.ts app/lib/backdrops/cyclical/def.ts app/lib/backdrops/cyclical/readout.ts --outDir Temp/cyclical-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 */
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): the pictures pinned here are of the view that rests on it
const assert = require('node:assert/strict');
const { inTime } = require('./speed.cjs');
const path = require('node:path');

// CYCLICAL_OUT: only for showing the check red on a deliberately broken compile (the run through `npm run checks` never sets it).
const OUT = process.env.CYCLICAL_OUT || path.join(__dirname, 'cyclical-out');
const R = require(path.join(OUT, 'cyclical/rails.js'));
const C = require(path.join(OUT, 'cyclical/cycle.js'));

const finite = (array) => Array.prototype.every.call(array, (v) => Number.isFinite(v));
const same = (a, b) => a.length === b.length && Array.prototype.every.call(a, (v, i) => Object.is(v, b[i]));
const near = (d, span) => d - span * Math.round(d / span);
const copy = (state) => ({
  gooX: Float32Array.from(state.gooX),
  gooY: Float32Array.from(state.gooY),
  gooIn: Uint8Array.from(state.gooIn),
  matterX: Float32Array.from(state.matterX),
  matterY: Float32Array.from(state.matterY),
  matterIn: Uint8Array.from(state.matterIn),
  potential: Float32Array.from(state.potential),
  friction: Float32Array.from(state.friction),
  holeX: Float32Array.from(state.holeX),
  holeY: Float32Array.from(state.holeY),
  holeMass: Float64Array.from(state.holeMass),
  meters: [state.entropy, state.potentialLeft, state.frictionNow],
});
const KEYS = ['gooX', 'gooY', 'gooIn', 'matterX', 'matterY', 'matterIn', 'potential', 'friction', 'holeX', 'holeY', 'holeMass', 'meters'];
const sameState = (a, b) => KEYS.filter((key) => !same(a[key], b[key]));
const at = (cycle, f) => copy(R.stateAt(cycle, f));

// 1. The clock and the phases.
{
  const { n, f } = C.cycleAt(C.CYCLE_EPOCH + 90 * 60_000, 60);
  assert.ok(n === 1 && Math.abs(f - 0.5) < 1e-12, `an hour and a half after the start, with hour-long cycles, it is half way through cycle 1 (n ${n}, f ${f})`);
  const short = C.cycleAt(C.CYCLE_EPOCH + 5 * 60_000, 1);
  assert.ok(short.n === 0 && Math.abs(short.f - 0.5) < 1e-12, 'a cycle is never shorter than ten minutes');
  const before = C.cycleAt(C.CYCLE_EPOCH - 15 * 60_000, 60);
  assert.ok(before.n === -1 && Math.abs(before.f - 0.75) < 1e-12, 'before the start it counts back (cycle -1, three quarters through)');
  const sibling = C.cycleAt(C.CYCLE_EPOCH + 90 * 60_000, 60, 0.25);
  assert.ok(sibling.n === 1 && Math.abs(sibling.f - 0.75) < 1e-12, 'an offset puts a sibling at its own point');

  const words = C.PHASES.map((phase) => phase.word);
  assert.deepEqual(
    words,
    ['OPEN MOMENT', 'THE GOO', 'DARK MATTER', 'FRICTION', 'EVENT HORIZON', 'POINT B', 'THAT IS THIS AND THIS IS THAT'],
    'the seven phases, in order, in his words',
  );
  assert.ok(C.PHASES[0].from === 0 && C.PHASES[C.PHASES.length - 1].to === 1, 'the phases cover the whole cycle');
  for (let k = 1; k < C.PHASES.length; k += 1) assert.ok(C.PHASES[k].from === C.PHASES[k - 1].to && C.PHASES[k].to > C.PHASES[k].from, `${C.PHASES[k].word} follows ${C.PHASES[k - 1].word} with no gap`);
  assert.ok(C.phaseAt(0).id === 'open' && C.phaseAt(0.3).id === 'friction' && C.phaseAt(0.86).id === 'pointb' && C.phaseAt(0.999).id === 'rescale', 'the phase at a point');
  const pointB = C.PHASES.find((phase) => phase.id === 'pointb');
  assert.ok(pointB.from === C.STILL_FROM, 'POINT B starts where the universe goes still');

  let last = -1;
  for (let k = 0; k <= 2000; k += 1) {
    const g = C.growthAt(k / 2000);
    assert.ok(g >= last, `the web's growth never falls (at ${k / 2000})`);
    last = g;
  }
  assert.ok(C.growthAt(0) === 0 && C.growthAt(C.STILL_FROM) === 1 && C.growthAt(0.99) === 1, 'growth runs 0 to 1, full at POINT B and held');
  for (const t of [0.01, 0.05, 0.1, 0.2, 0.33, 0.5, 0.7, 0.84]) assert.ok(Math.abs(C.timeOfGrowth(C.growthAt(t)) - t) < 1e-9, `timeOfGrowth undoes growthAt at ${t}`);
  assert.ok(C.timeOfGrowth(1.01) === Infinity, 'growth beyond the full never happens');

  const end = C.scaleAt(1 - 1e-9);
  const start = C.scaleAt(0);
  assert.ok(Math.abs(end / start - 1) < 1e-6, `the zoom's size is the same either side of the turn (${end} against ${start})`);
  assert.ok(Math.abs(start - Math.exp(-C.ZOOM_LN)) < 1e-12 && C.scaleAt(0.5) === 1, 'tiny at the turn, full size through the middle');
  for (let k = 1; k <= 100; k += 1) {
    assert.ok(C.scaleAt(C.RESCALE_FROM + (k * (1 - C.RESCALE_FROM)) / 101) <= C.scaleAt(C.RESCALE_FROM + ((k - 1) * (1 - C.RESCALE_FROM)) / 101), 'the zoom only shrinks');
    assert.ok(C.scaleAt((k * C.SPREAD_TO) / 101) >= C.scaleAt(((k - 1) * C.SPREAD_TO) / 101), 'the new cycle only spreads out');
  }
}

// 2. The same seed, the same universe; straight from the time equals step by step.
const cycle = R.makeCycle(0, 5, { detail: 'low' });
{
  const again = R.makeCycle(0, 5, { detail: 'low' });
  assert.deepEqual(again.holes, cycle.holes, 'the same seed gives the same black holes');
  for (const key of ['qx', 'qy', 'px', 'py', 'd1', 'd2']) assert.ok(same(again.goo[key], cycle.goo[key]) && same(again.matter[key], cycle.matter[key]), `and the same rails (${key})`);
  for (const key of ['ignite', 'tau', 'owner', 'swallow']) assert.ok(same(again[key], cycle[key]), `and the same fates (${key})`);
  for (const f of [0.03, 0.2, 0.4, 0.7, 0.86]) assert.deepEqual(sameState(at(again, f), at(cycle, f)), [], `and the same universe at ${f}`);
  const other = R.makeCycle(0, 6, { detail: 'low' });
  assert.ok(!same(other.goo.px, cycle.goo.px), 'the next cycle is a different universe');

  const state = R.newState(cycle);
  const steps = 700;
  let previousMass = new Float64Array(cycle.holes.length);
  let previousIn = new Uint8Array(cycle.matter.n);
  let previousGooIn = new Uint8Array(cycle.goo.n);
  let gooTaken = 0;
  let checked = 0;
  for (let k = 0; k <= steps; k += 1) {
    const f = (k / steps) * 0.999;
    R.advance(cycle, state, f);
    for (let h = 0; h < cycle.holes.length; h += 1) {
      assert.ok(state.holeMass[h] >= previousMass[h], `no black hole ever shrinks (hole ${h} at ${f.toFixed(3)}: ${previousMass[h]} to ${state.holeMass[h]})`);
      assert.ok(f < cycle.holes[h].born ? state.holeMass[h] === 0 : state.holeMass[h] >= cycle.holes[h].mass0, `a hole is nothing before it is born and at least its birth mass after (hole ${h})`);
    }
    for (let i = 0; i < cycle.matter.n; i += 1) assert.ok(state.matterIn[i] >= previousIn[i], `nothing swallowed comes back (dot ${i} at ${f.toFixed(3)})`);
    previousMass = Float64Array.from(state.holeMass);
    for (let i = 0; i < cycle.goo.n; i += 1) assert.ok(state.gooIn[i] >= previousGooIn[i], `no goo swallowed comes back (dot ${i} at ${f.toFixed(3)})`);
    previousIn = Uint8Array.from(state.matterIn);
    previousGooIn = Uint8Array.from(state.gooIn);
    gooTaken = Math.max(gooTaken, state.gooIn.reduce((a, b) => a + b, 0));
    if (k % 50 === 0) {
      assert.deepEqual(sameState(copy(state), at(cycle, f)), [], `the moment reached step by step equals the one worked out straight from the time (${f.toFixed(3)})`);
      checked += 1;
    }
  }
  assert.ok(checked >= 14, 'compared at fifteen moments');
  assert.ok(gooTaken === cycle.goo.n, `by default the holes take all the goo too, Luke's answer (${gooTaken} of ${cycle.goo.n})`);
  // Going back starts afresh and still agrees.
  R.advance(cycle, state, 0.31);
  assert.deepEqual(sameState(copy(state), at(cycle, 0.31)), [], 'going back gives the same moment as straight from the time');
}

// 3. 85 / 15, POINT B, ENTROPY, FRICTION.
{
  for (const detail of ['high', 'medium', 'low']) {
    const lattice = R.LATTICES[detail];
    const goo = lattice.goo[0] * lattice.goo[1];
    const matter = lattice.matter[0] * lattice.matter[1];
    const share = goo / (goo + matter);
    assert.ok(Math.abs(share - 0.85) <= 0.01, `the goo is 85% of the dots at ${detail} (${(share * 100).toFixed(2)}%)`);
  }
  const b = at(cycle, C.STILL_FROM);
  assert.ok(b.matterIn.every((v) => v === 1), 'by POINT B every bit of matter is inside a black hole');
  assert.ok(b.meters[0] === 1 && b.meters[1] === 0 && b.meters[2] === 0, `at POINT B ENTROPY is full, POTENTIAL and FRICTION empty (${b.meters})`);
  for (const f of [0.86, 0.9, 0.91, 0.95, 0.999]) assert.deepEqual(sameState(at(cycle, f), b), [], `POINT B is still: nothing has changed at ${f}`);
  const e = (f) => at(cycle, f).meters[0];
  assert.ok(e(0.2) === 0 && e(0.3) > 0 && e(0.4) > e(0.3) && e(0.45) > e(0.4), `ENTROPY is 0 before FRICTION and rises through it (${[0.2, 0.3, 0.4, 0.45].map((f) => e(f).toFixed(2))})`);
  for (const n of [3, 9, 41]) {
    for (const spread of [0, 1]) {
      const one = R.makeCycle(0, n, { detail: 'low', spread });
      const state = R.newState(one);
      let peak = 0;
      let most = -1;
      let hidden = 0;
      for (let k = 0; k <= 85; k += 1) {
        R.stateAt(one, k / 100, state);
        for (const m of [state.entropy, state.potentialLeft, state.frictionNow]) assert.ok(m >= 0 && m <= 1, `the meters read 0 to 1 (cycle ${n} at ${k / 100})`);
        // ENTROPY is what is hidden: it never falls, and it is what POTENTIAL is not.
        assert.ok(state.entropy >= hidden, `ENTROPY never falls (cycle ${n}, spread ${spread}, at ${k / 100}: ${state.entropy} after ${hidden})`);
        hidden = state.entropy;
        assert.ok(Math.abs(state.entropy + state.potentialLeft - 1) < 1e-12, `ENTROPY and POTENTIAL add up to the whole (cycle ${n} at ${k / 100}: ${state.entropy} and ${state.potentialLeft})`);
        if (state.frictionNow > most) {
          most = state.frictionNow;
          peak = k / 100;
        }
      }
      assert.equal(hidden, 1, `ENTROPY is full by POINT B (cycle ${n}, spread ${spread})`);
      assert.equal(R.stateAt(one, 0.999, state).entropy, 1, `and full through the zoom (cycle ${n}, spread ${spread})`);
      assert.equal(R.stateAt(R.makeCycle(0, n + 1, { detail: 'low', spread }), 0).entropy, 0, `and empty as the next cycle opens (cycle ${n + 1}, spread ${spread})`);
      assert.ok(peak >= 0.28 && peak <= 0.4, `burning peaks about a third of the way through (cycle ${n}, spread ${spread}: at ${peak})`);
    }
  }
  for (const f of [0, 0.05, 0.3, 0.6, 0.85, 0.95]) {
    const s = at(cycle, f);
    for (const key of KEYS) assert.ok(finite(s[key]), `every number is finite (${key} at ${f})`);
    assert.ok(s.gooX.every((x) => x >= 0 && x <= R.W) && s.gooY.every((y) => y >= 0 && y <= R.H), `every goo dot is inside the universe at ${f}`);
    assert.ok(s.matterX.every((x) => x >= 0 && x <= R.W) && s.matterY.every((y) => y >= 0 && y <= R.H), `every matter dot is inside the universe at ${f}`);
  }
  assert.ok(cycle.ignite.every((v) => v >= R.IGNITE.from || v === Infinity), 'nothing ignites before FRICTION');
}

// 4. GROWS WHERE OLD HOLES WERE.
{
  const ripples = (one) => {
    let sum = 0;
    let sq = 0;
    for (const v of one.ripples) {
      sum += v;
      sq += v * v;
    }
    const mean = sum / one.ripples.length;
    return { mean, spread: Math.sqrt(sq / one.ripples.length - mean * mean) };
  };
  let inherited = 0;
  for (const n of [5, 12, 30]) {
    const now = R.makeCycle(0, n, { detail: 'low' });
    const next = R.makeCycle(0, n + 1, { detail: 'low' });
    const far = R.makeCycle(0, n + 50, { detail: 'low' });
    const carried = now.holes.filter((hole) => next.holes.some((other) => other.id === hole.id));
    assert.ok(carried.length >= 3, `cycle ${n} carries some of its holes on (${carried.length})`);
    for (const hole of carried) {
      const later = next.holes.find((other) => other.id === hole.id);
      const d = Math.hypot(near(later.qx - hole.qx, R.W), near(later.qy - hole.qy, R.H));
      assert.ok(d < 0.0086 && later.inherited && later.mass0 > hole.mass0, `a carried hole sits within a drift of where it was, heavier (${d.toFixed(4)})`);
    }
    const score = (one) => {
      const { mean, spread } = ripples(one);
      return now.holes.reduce((sum, hole) => sum + (R.rippleAt(one, hole.qx, hole.qy) - mean) / spread, 0) / now.holes.length;
    };
    const nextScore = score(next);
    const farScore = score(far);
    assert.ok(nextScore > 1.5, `cycle ${n + 1}'s ripples stand high where cycle ${n}'s holes were (${nextScore.toFixed(2)} spreads above the mean)`);
    assert.ok(farScore < 1, `a far cycle's ripples don't (${farScore.toFixed(2)})`);
    inherited += 1;
  }
  assert.ok(inherited === 3, 'three cycles compared');
}

// 5. Siblings and PBH SPREAD.
{
  const parent = R.makeCycle(0, 9, { detail: 'low' });
  const sibling = R.makeCycle(1, 9, { detail: 'low' });
  const old = (one) => one.holes.filter((hole) => hole.inherited).map((hole) => [hole.id, hole.qx, hole.qy]);
  assert.deepEqual(old(sibling), old(parent), 'a sibling shares its parent\'s carried black holes');
  const newborn = (one) => one.holes.filter((hole) => !hole.inherited).map((hole) => hole.id);
  assert.ok(!newborn(sibling).some((id) => newborn(parent).includes(id)), 'but is born with its own');
  assert.ok(!same(sibling.goo.px, parent.goo.px), 'and has its own ripples');
  for (const n of [4, 17]) {
    const narrow = R.makeCycle(0, n, { detail: 'low', spread: 0 });
    const wide = R.makeCycle(0, n, { detail: 'low', spread: 1 });
    assert.ok(wide.holes.length > narrow.holes.length, `a wide PBH SPREAD gives more black holes (cycle ${n}: ${wide.holes.length} against ${narrow.holes.length})`);
    const early = (one) => one.goo.d1.filter((d) => d <= C.growthAt(0.15)).length / one.goo.n;
    assert.ok(early(wide) > early(narrow), `and an earlier web (cycle ${n}: ${(early(wide) * 100).toFixed(0)}% against ${(early(narrow) * 100).toFixed(0)}% collapsed by 0.15)`);
  }
}

// 6. The goo at POINT B, all three ways.
{
  const even = R.makeCycle(0, 7, { detail: 'low', gooAtPointB: 'even' });
  const swallowed = R.makeCycle(0, 7, { detail: 'low', gooAtPointB: 'swallowed' });
  const frozen = R.makeCycle(0, 7, { detail: 'low', gooAtPointB: 'frozen' });
  assert.ok(R.RAILS.gooAtPointB === 'swallowed' && R.makeCycle(0, 7, { detail: 'low' }).gooAtPointB === 'swallowed', "the default is Luke's answer, 'swallowed' (\"The holes take it too\")");
  for (const f of [0.1, 0.4, 0.6, 0.85]) assert.ok(at(even, f).gooIn.every((v) => v === 0), `'even': the goo is never swallowed (at ${f})`);
  const e = at(even, C.STILL_FROM);
  const g = even.goo;
  let off = 0;
  for (let i = 0; i < g.n; i += 1) {
    const c = i % g.cols;
    const r = (i - c) / g.cols;
    off = Math.max(off, Math.abs(near(e.gooX[i] - ((c + 0.5) / g.cols) * R.W, R.W)), Math.abs(near(e.gooY[i] - ((r + 0.5) / g.rows) * R.H, R.H)));
  }
  assert.ok(off < 1e-4, `'even': at POINT B the goo lies perfectly even (furthest off ${off.toExponential(1)})`);
  assert.deepEqual(sameState(at(even, 0.5), at(frozen, 0.5)), [], "'even' and 'frozen' are the same universe until the goo starts to even out");
  const z = at(frozen, C.STILL_FROM);
  let moved = 0;
  for (let i = 0; i < g.n; i += 1) moved += Math.hypot(near(z.gooX[i] - e.gooX[i], R.W), near(z.gooY[i] - e.gooY[i], R.H));
  assert.ok(moved / g.n > 0.002, `'frozen': the goo stays in its web, not even (${(moved / g.n).toFixed(4)} from the even places)`);
  assert.deepEqual(sameState(at(frozen, 0.95), z), [], "'frozen': and still");
  const s = at(swallowed, C.STILL_FROM);
  assert.ok(s.gooIn.every((v) => v === 1), "'swallowed': by POINT B every bit of goo is inside a black hole");
  let apart = 0;
  for (let i = 0; i < swallowed.goo.n; i += 1) {
    const h = swallowed.gooOwner[i];
    apart = Math.max(apart, Math.abs(s.gooX[i] - s.holeX[h]), Math.abs(s.gooY[i] - s.holeY[h]));
  }
  assert.ok(apart === 0, "'swallowed': and sits at its hole");
  assert.ok(at(swallowed, 0.3).gooIn.every((v) => v === 0), "'swallowed': none before EVENT HORIZON");
  const heavier = s.holeMass.reduce((a, b) => a + b, 0) > e.holeMass.reduce((a, b) => a + b, 0);
  assert.ok(heavier, "'swallowed': the holes end heavier for it");
}

// 7. The new field, in under 150 ms. Timed in processor time (the build is one thread), so a machine busy with other
// steps (SERVER at 100% beside other lanes, 2026-12-05) doesn't turn the check red; the clock's time is printed beside it.
{
  const cpu = [];
  const wall = [];
  let coldCpu = 0;
  let coldWall = 0;
  for (let k = 0; k < 6; k += 1) {
    const startCpu = process.cpuUsage();
    const start = performance.now();
    R.makeCycle(0, 100 + k, { detail: 'high' });
    const ms = performance.now() - start;
    const used = process.cpuUsage(startCpu);
    const cpuMs = (used.user + used.system) / 1000;
    if (k === 0) {
      coldCpu = cpuMs;
      coldWall = ms;
    } else {
      cpu.push(cpuMs);
      wall.push(ms);
    }
  }
  cpu.sort((a, b) => a - b);
  wall.sort((a, b) => a - b);
  const median = (list) => list[Math.floor(list.length / 2)];
  const line = `processor: first ${coldCpu.toFixed(0)} ms, then best ${cpu[0].toFixed(0)}, median ${median(cpu).toFixed(0)}; clock: first ${coldWall.toFixed(0)}, then best ${wall[0].toFixed(0)}, median ${median(wall).toFixed(0)}`;
  console.log(`  build at HIGH (${require('node:os').cpus()[0].model.trim()}): ${line}`);
  assert.ok(inTime(median(cpu) < 150), `the new cycle's field is made in under 150 ms at HIGH, once warm (${line})`);
}

// 8. The picture (push 2): the engine the page's thread runs, drawn at fixed moments of each phase.
const S = require(path.join(OUT, 'cyclical/sim.js'));
// (ONE BLACK HOLE on, whichever way it ships: what is asked of a hole here is asked of the new one.)
require(path.join(OUT, 'cyclical/one-hole.js')).ONE_HOLE.on = true;
require(path.join(OUT, 'cyclical/darkmatter.js')).DARK.look = 'goo'; // The grey goo's own drawing, kept as the way back; the unseen is check-omega-darkmatter.cjs's.
const E = require(path.join(OUT, 'engine.js'));
const D = require(path.join(OUT, 'cyclical/def.js'));
const K = require(path.join(OUT, 'knobs.js'));
// AUTO's ladder (SPEC-starfield-3 push 1) times real frames and could step DETAIL down on a busy machine mid-run: off where
// pictures are pinned (Temp/check-cyclical-sandbox.cjs holds the ladder itself, on a made-up clock).
S.AUTO.on = false;
{
  const P = (hex) => E.pixelFromHex(hex);
  const PALETTE = {
    'light-blue': P('#8ecae6'), white: P('#ffffff'), daffodil: P('#ffe135'), tangerine: P('#f28500'), salmon: P('#fa8072'),
    'deep-red': P('#8b0000'), ash: P('#9a9a9a'), 'moon-ink': P('#c8d0e0'),
  };
  const OTHER = { ...PALETTE, 'light-blue': P('#40e0d0'), daffodil: P('#e0c000'), tangerine: P('#ff6020'), 'moon-ink': P('#a0ffa0') };
  const w = 228;
  const h = 128;
  const minutes = 60;
  const base = C.CYCLE_EPOCH + 24 * minutes * 60_000;
  const values = K.parseValues(D.CYCLICAL_DEF, {});
  const HOLE = E.pixel(0, 0, 0);
  // `jump`: the first step lands that many ms on (as after a hidden tab), the rest a frame apart.
  const picture = (f, { palette = PALETTE, ground = 0, steps = 0, detail, jump = 33 } = {}) => {
    const env = { w, h, pointer: null, solids: [], random: Math.random, ground };
    const v = detail === undefined ? values : { ...values, detail };
    const start = base + f * minutes * 60_000;
    S.CYCLICAL_CLOCK.now = () => start;
    const state = S.cyclicalEngine.init(env, v);
    const pixels = new Uint32Array(w * h);
    // Drawn after the start and after every step, as the thread does.
    S.cyclicalEngine.render(state, v, pixels, palette, env);
    for (let k = 1; k <= steps; k += 1) {
      const now = start + jump + (k - 1) * 33;
      S.CYCLICAL_CLOCK.now = () => now;
      S.cyclicalEngine.step(state, v, env);
      S.cyclicalEngine.render(state, v, pixels, palette, env);
    }
    const goo = new Set(state.gooLut);
    const matter = new Set(state.matterLut);
    // Burning: the top half of the brightness steps (8 a colour, 32 colours).
    const brightest = new Set();
    for (let k = 0; k < 32; k += 1) for (let m = 4; m < 8; m += 1) brightest.add(state.matterLut[k * 8 + m]);
    const count = { empty: 0, hole: 0, goo: 0, matter: 0, burning: 0, other: 0 };
    for (const p of pixels) {
      if (p === 0) count.empty += 1;
      else if (p === HOLE) count.hole += 1;
      else if (goo.has(p)) count.goo += 1;
      else if (matter.has(p)) {
        count.matter += 1;
        if (brightest.has(p)) count.burning += 1;
      } else count.other += 1;
    }
    return { pixels, state, count };
  };
  const fnv = (pixels) => {
    let x = 0x811c9dc5;
    for (const p of pixels) x = Math.imul(x ^ p, 0x01000193) >>> 0;
    return x.toString(16);
  };
  const differ = (a, b) => a.reduce((sum, p, i) => sum + (p === b[i] ? 0 : 1), 0);

  // The knobs: CYCLE is his hour, the clock's range; DETAIL AUTO; the engine and the knobs share the id.
  assert.equal(S.cyclicalEngine.id, D.CYCLICAL_DEF.id, 'the engine and its knobs have one id');
  assert.equal(values.minutes, 60, 'CYCLE comes as an hour (his "About an hour")');
  const cycleKnob = D.CYCLICAL_DEF.knobs.find((knob) => knob.key === 'minutes');
  assert.ok(cycleKnob.min === C.CYCLE_MINUTES.least && cycleKnob.max === C.CYCLE_MINUTES.most, 'CYCLE runs over the clock\'s own range');
  assert.equal(values.detail, 'auto', 'DETAIL comes as AUTO (D5, 2026-12-18: it steps down on a slow machine; HIGH from ONE LOOK until then)');

  const PHASE_MOMENTS = { open: 0.01, pbh: 0.05, dark: 0.15, friction: 0.33, horizon: 0.7, pointb: 0.88 };
  const shots = {};
  // UV1b (2026-12-19): a dwarf galaxy sparkles or sits dim in inks of its own (cyclical/dwarfs.ts; check-dwarfs.cjs holds how). Each moment
  // is drawn three ways: as it is, the dwarfs off (the pictures as they were before them, pinned below), and every dwarf painted one ink.
  const DW = require(path.join(OUT, 'cyclical/dwarfs.js'));
  const MARK = E.pixel(255, 0, 254);
  const undwarfed = {};
  // GALAXIES MEET (on since 2026-12-24, `MEET.on`, cyclical/pair-map.ts): the hour's great collisions are drawn where they happen, and the last blue ones light from the
  // first picture. Each moment is drawn with them off too: `unmet` and `plain` (the dwarfs off as well) are the pictures as they were, held to the pins they had; and
  // whatever the meetings change is at a galaxy that meets or has just met, nothing else. (check-omega-pair-map.cjs holds how they are drawn.)
  const PM = require(path.join(OUT, 'cyclical/pair-map.js'));
  const LB = require(path.join(OUT, 'cyclical/last-blue.js'));
  const [unmet, plain] = [{}, {}];
  const NEAR = { meets: 14, blue: 3 };
  const byMeetings = (id) => {
    const { state } = shots[id];
    const env = { w, h, pointer: null, solids: [], random: Math.random, ground: 0 };
    const [meets, blue] = [PM.pairsAt(state), LB.lastBlueOf(state.cycle)];
    const spots = [];
    for (let dot = 0; dot < state.cycle.matter.n; dot += 1) {
      const reach = meets !== null && meets.flags[dot] !== 0 ? NEAR.meets : blue !== null && LB.blueAt(blue, dot, state.rails.f) > 0 ? NEAR.blue : 0;
      if (reach === 0) continue;
      spots.push({ ...S.dotAt(state, dot, env), reach });
      PM.MEET.on = false;
      spots.push({ ...S.dotAt(state, dot, env), reach });
      PM.MEET.on = true;
    }
    const s = Math.max(w / R.W, h / R.H) * S.spreadOf(state);
    const near = (d, span) => d - span * Math.round(d / span);
    let [changed, astray] = [0, 0];
    shots[id].pixels.forEach((p, i) => {
      if (p === unmet[id].pixels[i]) return;
      changed += 1;
      const [x, y] = [(i % w) + 0.5, Math.floor(i / w) + 0.5];
      if (!spots.some((at) => Math.hypot(near(x - at.x, R.W * s), near(y - at.y, R.H * s)) <= at.reach)) astray += 1;
    });
    return { changed, astray, spots: spots.length / 2 };
  };
  for (const [id, f] of Object.entries(PHASE_MOMENTS)) {
    assert.equal(C.phaseAt(f).id, id, `${f} is in ${id}`);
    shots[id] = picture(f);
    DW.DWARFS.on = false;
    undwarfed[id] = picture(f);
    PM.MEET.on = false;
    plain[id] = picture(f);
    DW.DWARFS.on = true;
    unmet[id] = picture(f);
    PM.MEET.on = true;
    const met = byMeetings(id);
    if (process.env.CYCLICAL_SHOW) console.log(`  ${id} ${f}: the meetings change ${met.changed} cells, ${met.astray} of them far from every galaxy that meets (${met.spots})`);
    assert.equal(met.astray, 0, `${id}: whatever the meetings change is at a galaxy that meets (${met.astray} of ${met.changed} cells are not)`);
    const { dwarfInk } = DW;
    DW.dwarfInk = () => MARK;
    const painted = picture(f);
    DW.dwarfInk = dwarfInk;
    const own = new Set([...shots[id].state.matterLut, ...shots[id].state.gooLut, HOLE, 0]);
    let strays = 0;
    let inked = 0;
    shots[id].pixels.forEach((p, i) => {
      if (p !== undwarfed[id].pixels[i] && painted.pixels[i] === undwarfed[id].pixels[i]) strays += 1;
      if (painted.pixels[i] === MARK && !own.has(p)) inked += 1;
    });
    assert.equal(strays, 0, `${id}: every cell the dwarfs change is a dwarf's (${strays} are not)`);
    // (A dwarf's own ink is the matter's.)
    shots[id].count.other -= inked;
    shots[id].count.matter += inked;
    if (process.env.CYCLICAL_SHOW) console.log(`  ${id} ${f}: ${JSON.stringify(shots[id].count)} ${fnv(shots[id].pixels)}, with the dwarfs off ${fnv(undwarfed[id].pixels)}`);
    // (UV3a: a feeding or blazing hole's ring, glare and jets are lit in the meal's own colour: allowed only where a hole is feeding.)
    const rails = shots[id].state.rails;
    const fed = rails.holeMass.some((m, k) => m > 0 && require(path.join(OUT, 'cyclical/hole-look.js')).holeLookOf(shots[id].state.cycle, k, rails.t, rails.f).state !== 0);
    // (GL10: a galaxy in its last three minutes is a stream of grains in its own colour heated toward white: allowed only where one is due.)
    const SLK = require(path.join(OUT, 'cyclical/stream-look.js'));
    const streaming = shots[id].state.cycle !== undefined && rails.f >= require(path.join(OUT, 'cyclical/hole-look.js')).LIT_FROM && rails.f < C.STILL_FROM && Array.from(shots[id].state.cycle.swallow).some((sw) => sw - rails.t > 0 && sw - rails.t <= SLK.LEAD * (SLK.STAGE_S.lean / SLK.STAGE_S.lead));
    assert.ok(fed || streaming ? shots[id].count.other < w * h * 0.15 : shots[id].count.other === 0, `${id}: every cell is the goo, the matter, a hole or empty (nothing else is drawn; a feeding hole's light aside)`);
  }
  assert.deepEqual(picture(0.33).pixels, shots.friction.pixels, 'the same moment, the same picture');
  const cells = w * h;
  const { open, pbh, dark, friction, horizon, pointb } = Object.fromEntries(Object.entries(shots).map(([id, shot]) => [id, shot.count]));

  // Phase by phase, what the SPEC's table says is on screen.
  assert.ok(open.hole === 0 && pbh.hole === 0 && dark.hole === 0, 'no black hole is drawn before FRICTION');
  assert.ok(open.goo > cells * 0.4, `OPEN MOMENT: the goo is everywhere (${open.goo} of ${cells} cells)`);
  assert.ok(open.burning === 0 && pbh.burning === 0 && dark.burning === 0, 'nothing burns before FRICTION');
  assert.ok(dark.empty > cells * 0.15, `DARK MATTER: the web has drawn itself in, leaving voids (${dark.empty} empty cells)`);
  assert.ok(friction.burning > cells * 0.02, `FRICTION: the matter burns (${friction.burning} cells bright)`);
  assert.ok(friction.hole > 0, 'FRICTION: black holes appear');
  assert.ok(horizon.matter < friction.matter / 2, `EVENT HORIZON: the holes have swallowed most of the matter (${horizon.matter} cells against ${friction.matter})`);
  assert.ok(horizon.hole > friction.hole, `EVENT HORIZON: the holes have grown (${horizon.hole} cells against ${friction.hole})`);
  assert.ok(horizon.burning < friction.burning / 4, `EVENT HORIZON: little burns (${horizon.burning} cells bright)`);
  assert.ok(pointb.matter === 0, 'POINT B: no matter left to see');
  assert.ok(pointb.hole >= horizon.hole && pointb.goo < cells * 0.05, `POINT B: the sky is dark, with only the holes and the faint light round them left (${pointb.hole} hole cells, ${pointb.goo} lit round them)`);
  assert.deepEqual(picture(0.9).pixels, shots.pointb.pixels, 'POINT B is still: the same picture later in it');
  // 299 steps: not a whole number of goo slices, so nothing that comes round every few steps hides.
  assert.deepEqual(picture(0.88, { steps: 299 }).pixels, shots.pointb.pixels, 'POINT B is still: ten seconds of steps change nothing');
  assert.deepEqual(picture(0.88, { steps: 3 }).pixels, shots.pointb.pixels, 'POINT B is still: nor do three');

  // THEME recolours it and leaves its shape; the empty sky is left for the page's ground.
  const themed = picture(0.33, { palette: OTHER });
  assert.ok(differ(themed.pixels, shots.friction.pixels) > cells * 0.1, 'another theme recolours it');
  // (GL10: a stream's grains are the galaxy's colour heated toward white, so which of matter or other such a grain counts as depends on the palette: the sum of the two is what a theme must leave.)
  const lit = (c) => c.matter + c.other; // (burning is a part of matter)
  assert.deepEqual({ empty: themed.count.empty, hole: themed.count.hole, goo: themed.count.goo, lit: lit(themed.count) }, { empty: friction.empty, hole: friction.hole, goo: friction.goo, lit: lit(friction) }, 'and leaves every cell what it was');
  const grounded = picture(0.88, { ground: P('#202040') });
  assert.equal(grounded.count.empty, pointb.empty, 'the empty sky is left at 0 for the page to paint its ground');
  // (ONE BLACK HOLE, 1 January 2027: no light of a hole's own, so at POINT B there is nothing left to mix, and every lit cell is black or as it was.)
  assert.equal(differ(grounded.pixels, shots.pointb.pixels), 0, 'POINT B: nothing but the holes is left, as black on any ground');
  // The faint light there is, is a hungry ring's: it is mixed toward that ground, not toward black. So no cell of a ring is darker than the page in red, in green and in blue at once.
  {
    const violet = P('#404080');
    const parts = (p) => [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
    const at = picture(0.6, { ground: violet });
    const { LAST } = require(path.join(OUT, 'cyclical/one-hole-map.js'));
    let [faint, under] = [0, 0];
    for (let i = 0; i < at.pixels.length; i += 1) {
      const p = at.pixels[i];
      if (p === 0 || (p & 0xffffff) === 0) continue;
      const [x, y] = [(i % w) + 0.5, Math.floor(i / w) + 0.5];
      if (!LAST.shown.some(({ discs: [d] }) => Math.hypot(x - d.x, y - d.y) < d.r * 4 + 4)) continue;
      faint += 1;
      if (parts(p).every((v, c) => v < parts(violet)[c] - 1)) under += 1;
    }
    assert.ok(faint > 60 && under === 0, `and the faint light of a ring is mixed toward that ground, not toward black (${under} of ${faint} cells darker than it)`);
  }

  // The goo moved a slice a step and drawn a band a frame: after two whole rounds (every dot moved, then every band drawn
  // since) the picture is the moment's own but for a sliver, even when the first step lands ten minutes on (the web has
  // drawn itself in by then: the goo of the start is far off).
  const jump = 600_000;
  const from = 0.1;
  const rounds = 2 * S.GOO_PARTS;
  const later = from + (jump + (rounds - 1) * 33) / (minutes * 60_000);
  // (GL6b: with the spread off. Its 1/512 steps between the slices put the older ones a sliver of a cell off the moment's own,
  // 1.3% of the cells; the slicing is what this claims, and check-cyclical-spread has the spread.)
  const SPREAD = require(path.join(OUT, 'cyclical/cosmology.js')).SPREAD;
  SPREAD.on = false;
  const stepped = picture(from, { steps: rounds, jump });
  const straight = picture(later);
  const off = differ(stepped.pixels, straight.pixels);
  const stale = differ(picture(from).state.gooLayer, straight.state.gooLayer);
  assert.ok(off < cells * 0.01, `${rounds} steps on (two rounds of goo slices) equals the moment drawn straight but for ${off} cells (under 1%)`);
  // And not before: after one round, the bands drawn early still show goo that had not moved yet (the slices and bands are real).
  const short = differ(picture(from, { steps: S.GOO_PARTS, jump }).pixels, straight.pixels);
  assert.ok(short > off, `after one round only, the bands drawn before every dot moved still differ (${short} cells against ${off})`);
  assert.ok(stale > cells * 0.05, `and ten minutes is a change the goo shows (${stale} cells of it from the start)`);
  SPREAD.on = true;
  assert.ok(picture(0.15, { detail: 'low' }).count.matter < dark.matter, 'LOW has fewer dots than HIGH');

  // Pinned: the six moments as drawn now (UV3a re-pinned horizon: a feeding hole's light; a change in the look turns these red on purpose: look at the pictures, then pin anew).
  // UV3b re-pinned horizon (grand-arms-2, 2026-12-18): the bubbles a blazing hole blows in the web now show at 0.7. With drawBubbles off the
  // picture is the old c5d7b87b exactly; on, only goo (14769 -> 12004 cells) and light (1155 -> 1715) change; holes, matter and burning do not.
  // UV3b web bend + GL10 stream hooked up (grand-arms-2, 2026-12-18): friction 0.33 gains 266 cells of stream grains (bend 0); horizon 0.7 gains the web bending in a ring round every taking hole (2732 cells; streams 0 at this zoom). Looked at both (Temp/OMEGA-ISLANDS/look-pins.cjs).
  // Push 3: OPEN and PBH are drawn small (the new cycle spreading out of the zoom), and the goo's tones are softer.
  // GL6b re-pinned dark, friction and horizon (CYCLICAL, 2026-12-18): the picture spreads (k 1.42, 2.37, 2.30 at 0.15, 0.33, 0.7), with the dark matter's far light placed spread;
  // before: dark 9702172, friction 7362938e, horizon 1c593f19. With SPREAD.on false they are the old ones exactly; open, pbh and pointb are untouched.
  // UV1b re-pinned friction and horizon (DWARFS, 2026-12-19): the dwarf galaxies sparkle blue-white and sit dim once spent: 365 and 60 cells, every one a
  // dwarf's (claimed above). With DWARFS.on false all six are the old ones exactly (UNDWARFED); open, pbh, dark (nothing burns yet) and pointb (nothing
  // left) are untouched with them on too. Looked at dark, friction and horizon, off beside on (Temp/cyclical/dwarf-pins.cjs).
  // THE LONG RED GLOW re-pinned friction and horizon (RED-GLOW-2, 2026-12-22; Luke, "Yes, build it"): the galaxies redden and glow on where they
  // went grey, and HOME has its stream like any other; the dwarfs-off picture is the red glow's own now, so its two moved with it. Open, pbh, dark
  // (nothing lit yet) and pointb (nothing left) are untouched. Looked at both moments, before and after (Temp/red-glow/web.cjs).
  // ONE LIFE re-pinned friction, horizon and pointb (K1, 2026-12-22): every galaxy lights and is taken by its patch's life, the same at every
  // DETAIL, so some are at another moment of it, and the holes at POINT B hold a few more or fewer. Open, pbh and dark (nothing lit yet) are
  // untouched. Looked at the web at minutes 18, 26, 34 and 44, before beside after (Temp/red-glow/web.cjs): the same look, the same meters.
  // (Friction once more, the same day: HOME's several dots live one life.)
  // THE MAP GATHERS GENTLY (2026-12-24, `rails.ts` GENTLE): these are the pins of the map as it was till GENTLE.from, drawn with it off whichever this hour is of; GENTLY's are
  // the same six moments on the map that gathers gently, first pinned that day (looked at as stills: docs/lanes/gentle-map/stills).
  // ONE BLACK HOLE (1 January 2027): all of those were drawn with the older holes, and are held to that still, so that it is seen that nothing else has moved; the same six moments with the new ones are ONES, looked at as stills the same day.
  const { ONE_HOLE } = require(path.join(OUT, 'cyclical/one-hole.js'));
  const drawnBy = (on, one = false) => {
    const was = { ...R.GENTLE };
    Object.assign(R.GENTLE, { on, from: 0 });
    ONE_HOLE.on = one;
    const [met, alone, bare] = [{}, {}, {}];
    for (const [id, f] of Object.entries(PHASE_MOMENTS)) {
      met[id] = picture(f);
      PM.MEET.on = false;
      alone[id] = picture(f);
      DW.DWARFS.on = false;
      bare[id] = picture(f);
      DW.DWARFS.on = true;
      PM.MEET.on = true;
    }
    Object.assign(R.GENTLE, was);
    ONE_HOLE.on = true;
    return [met, alone, bare];
  };
  {
    const [met, alone, bare] = drawnBy(false);
    for (const id of Object.keys(PHASE_MOMENTS)) [shots[id], unmet[id], plain[id]] = [met[id], alone[id], bare[id]];
  }
  const UNDWARFED = { open: '97f53ff8', pbh: '4815c4fa', dark: '28fef123', friction: '28353fba', horizon: '127d005a', pointb: '5da6a899' };
  const plainNow = Object.fromEntries(Object.keys(UNDWARFED).map((id) => [id, fnv(plain[id].pixels)]));
  if (JSON.stringify(plainNow) !== JSON.stringify(UNDWARFED)) console.log('dwarfs off, now:', JSON.stringify(plainNow), 'with them:', JSON.stringify(Object.fromEntries(Object.keys(UNDWARFED).map((id) => [id, fnv(shots[id].pixels)]))));
  for (const id of Object.keys(UNDWARFED)) assert.equal(fnv(plain[id].pixels), UNDWARFED[id], `${id}: with the dwarfs off the picture is the red glow's own, no dwarf in it`);
  // (Friction again, the same day: a dwarf that has just lit swells up, where it was there at a stroke. With the dwarfs off it is unmoved.)
  const UNMET = { ...UNDWARFED, friction: '460b31e', horizon: '3f53b340' };
  for (const id of Object.keys(UNMET)) assert.equal(fnv(unmet[id].pixels), UNMET[id], `${id}: with the meetings off the picture is the one pinned before them`);
  // GALAXIES MEET re-pinned friction (2026-12-24): two cells of the 29,184 at minute 20, side by side at a galaxy that meets (`byMeetings` above; looked at); the other five moments are untouched.
  const PINNED = { ...UNMET, friction: '920b6f42' };
  assert.ok(differ(shots.friction.pixels, unmet.friction.pixels) > 0, 'at minute 20 a meeting is there to see');
  if (process.env.CYCLICAL_PNG) for (const id of Object.keys(PINNED)) for (const [name, shot] of [['off', unmet[id]], ['on', shots[id]]]) {
    const raw = Buffer.alloc(cells * 3);
    shot.pixels.forEach((p, i) => { raw[i * 3] = p & 255; raw[i * 3 + 1] = (p >>> 8) & 255; raw[i * 3 + 2] = (p >>> 16) & 255; });
    require('sharp')(raw, { raw: { width: w, height: h, channels: 3 } }).resize(w * 5, h * 5, { kernel: 'nearest' }).png().toFile(path.join(process.env.CYCLICAL_PNG, `cyclical-${id}-${name}.png`));
  }
  const drawnNow = Object.fromEntries(Object.keys(PINNED).map((id) => [id, fnv(shots[id].pixels)]));
  if (JSON.stringify(drawnNow) !== JSON.stringify(PINNED)) console.log('pinned now:', JSON.stringify(drawnNow));
  for (const id of Object.keys(PINNED)) assert.equal(fnv(shots[id].pixels), PINNED[id], `${id}: the picture is the one pinned`);
  const GENTLY = { open: 'a9968816', pbh: 'e807ddd3', dark: 'a29d377f', friction: 'c0387e22', horizon: '1d3140ba', pointb: '4f656dc5' };
  const [gently] = drawnBy(true);
  const gentlyNow = Object.fromEntries(Object.keys(GENTLY).map((id) => [id, fnv(gently[id].pixels)]));
  if (JSON.stringify(gentlyNow) !== JSON.stringify(GENTLY)) console.log('gathering gently, now:', JSON.stringify(gentlyNow));
  for (const id of Object.keys(GENTLY)) assert.equal(gentlyNow[id], GENTLY[id], `${id}: gathering gently, the picture is the one pinned`);
  const ONES = { open: 'a9968816', pbh: 'e807ddd3', dark: 'a29d377f', friction: '182194a1', horizon: '67a95e61', pointb: '473dc5c5' };
  const [ones] = drawnBy(true, true);
  if (process.env.CYCLICAL_PNG) for (const id of ['friction', 'horizon', 'pointb']) for (const [name, shot] of [['older-holes', gently[id]], ['one-hole', ones[id]]]) {
    const raw = Buffer.alloc(cells * 3);
    shot.pixels.forEach((p, i) => { raw[i * 3] = p & 255; raw[i * 3 + 1] = (p >>> 8) & 255; raw[i * 3 + 2] = (p >>> 16) & 255; });
    require('sharp')(raw, { raw: { width: w, height: h, channels: 3 } }).resize(w * 4, h * 4, { kernel: 'nearest' }).png().toFile(path.join(process.env.CYCLICAL_PNG, `cyclical-${id}-${name}.png`));
  }
  const onesNow = Object.fromEntries(Object.keys(ONES).map((id) => [id, fnv(ones[id].pixels)]));
  if (JSON.stringify(onesNow) !== JSON.stringify(ONES)) console.log('COST with one black hole, now:', JSON.stringify(onesNow));
  for (const id of ['open', 'pbh', 'dark']) assert.equal(onesNow[id], gentlyNow[id], `${id}: before there is a hole the picture is the same with the older ones`);
  for (const id of Object.keys(ONES)) assert.equal(onesNow[id], ONES[id], `${id}: with one black hole, the picture is the one pinned (now ${JSON.stringify(onesNow)})`);

  // The frame: step and picture at 1366 x 768 on the 3-pixel grid, HIGH, in processor time. The budget (median 4 ms ALONE
  // on SERVER) is measured by the drive; this holds a looser line so a busy machine doesn't turn it red.
  {
    const W2 = 456;
    const H2 = 256;
    const env = { w: W2, h: H2, pointer: null, solids: [], random: Math.random, ground: 0 };
    const pixels = new Uint32Array(W2 * H2);
    const start = base + 0.5 * minutes * 60_000;
    S.CYCLICAL_CLOCK.now = () => start;
    const state = S.cyclicalEngine.init(env, values);
    // Windows counts processor time in ticks of about 15.6 ms, so one frame can't be timed by it: the mean over 60 is.
    const frame = (k) => {
      S.CYCLICAL_CLOCK.now = () => start + k * 33;
      S.cyclicalEngine.step(state, values, env);
      S.cyclicalEngine.render(state, values, pixels, PALETTE, env);
    };
    for (let k = 1; k <= 8; k += 1) frame(k);
    // (Three rounds of sixty, and the quickest of them: a computer that is busy beside it only ever adds. 1 January 2027, when one round on a busy one of GitHub's read 6.75 where eight by themselves read 5.0 to 5.3.)
    const rounds = [0, 1, 2].map((round) => {
      const wall = [];
      const before = process.cpuUsage();
      for (let k = 9 + round * 60; k < 69 + round * 60; k += 1) {
        const t0 = performance.now();
        frame(k);
        wall.push(performance.now() - t0);
      }
      const used = process.cpuUsage(before);
      return { wall, mean: (used.user + used.system) / 1000 / 60 };
    });
    const { wall, mean } = rounds.reduce((a, b) => (b.mean < a.mean ? b : a));
    wall.sort((a, b) => a - b);
    console.log(`  frame at HIGH, 456 x 256, mid FRICTION: processor mean ${mean.toFixed(2)} ms; clock median ${wall[30].toFixed(2)}, 95% ${wall[56].toFixed(2)}`);
    assert.ok(inTime(mean < 6), `a frame's step and picture under 6 ms of processor time on average (${mean.toFixed(2)})`);
  }

  // The goo on the screen is one moment's (Luke, 2026-12-06: "scan lines ... from top to bottom, as the pixels update"). A
  // frame sequence read from the goo layer each frame shows (`state.gooLayer`, what goes under the matter), with the goo moving
  // fast (ten seconds a frame): a frame either keeps the goo as it was or changes it all over at once, about once a round of
  // bands; never a band of rows a frame creeping down the screen. CYCLICAL_GOO_STRIP=1 prints the strip (frame:rows changed).
  // (At today's distances, GL6b: minute 18 is spread, and at ten seconds a frame the spread steps between every two, so the
  // goo is counted afresh each frame, all at once. Live the spread steps every two seconds, a round of bands is a quarter.)
  SPREAD.on = false;
  {
    const env = { w, h, pointer: null, solids: [], random: Math.random, ground: 0 };
    const start = base + 0.3 * minutes * 60_000;
    S.CYCLICAL_CLOCK.now = () => start;
    const state = S.cyclicalEngine.init(env, values);
    const pixels = new Uint32Array(w * h);
    S.cyclicalEngine.render(state, values, pixels, PALETTE, env);
    const frames = 4 * S.GOO_PARTS;
    const band = Math.ceil(h / S.GOO_PARTS);
    let last = Uint32Array.from(state.gooLayer);
    const changing = [];
    for (let k = 1; k <= frames; k += 1) {
      S.CYCLICAL_CLOCK.now = () => start + k * 10_000;
      S.cyclicalEngine.step(state, values, env);
      S.cyclicalEngine.render(state, values, pixels, PALETTE, env);
      const now = Uint32Array.from(state.gooLayer);
      let top = -1;
      let bottom = -1;
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          if (now[y * w + x] === last[y * w + x]) continue;
          if (top < 0) top = y;
          bottom = y;
          break;
        }
      }
      if (top >= 0) changing.push({ k, top, bottom });
      last = now;
    }
    const where = changing.map((c) => `${c.k}:${c.top}-${c.bottom}`).join(' ');
    if (process.env.CYCLICAL_GOO_STRIP === '1') console.log(`  goo strip (${frames} frames, ${h} rows, band ${band}): ${where}`);
    assert.ok(changing.length >= 2, `the goo moves over ${frames} frames ten seconds apart (${where})`);
    assert.ok(changing.length <= frames / S.GOO_PARTS + 1, `the goo on the screen changes about once a round of ${S.GOO_PARTS} bands, not a band every frame (${changing.length} frames of ${frames} changed: ${where})`);
    for (const c of changing) assert.ok(c.bottom - c.top > 2 * band, `a frame that changes the goo changes it top to bottom at once, not one band of ${band} rows (frame ${c.k}: rows ${c.top} to ${c.bottom})`);
  }
  SPREAD.on = true;

  // 9. The zoom into the next cycle (push 3): from POINT B's stillness the universe shrinks to a sixteenth, tiled (it is
  // periodic), the next cycle shows through it square by square, and the new cycle spreads back out. Watched a frame at a
  // time (30 a second) at points all through it: no frame changes more than a tenth of the screen (the spread's re-binning
  // once flickered a fifth at once), and the zoom's last frame is the next cycle's first but for a few squares.
  {
    const run = (f, frames, onFrame) => {
      const env = { w, h, pointer: null, solids: [], random: Math.random, ground: 0 };
      const start = base + f * minutes * 60_000;
      S.CYCLICAL_CLOCK.now = () => start;
      const state = S.cyclicalEngine.init(env, values);
      const bufs = [new Uint32Array(cells), new Uint32Array(cells)];
      for (let k = 1; k <= frames; k += 1) {
        S.CYCLICAL_CLOCK.now = () => start + k * 33.4;
        S.cyclicalEngine.step(state, values, env);
        S.cyclicalEngine.render(state, values, bufs[k & 1], PALETTE, env);
        onFrame(k, bufs[k & 1], bufs[(k + 1) & 1], state);
      }
      return state;
    };
    assert.ok(C.scaleAt(0.9) === 1 && C.scaleAt(0.95) < 0.5 && Math.abs(C.scaleAt(0.9999) - 1 / 16) < 0.01 && C.scaleAt(0.04) < 1 && C.scaleAt(0.09) === 1, 'the zoom: full size at POINT B, a sixteenth at the turn, full size again by DARK MATTER');
    let worst = 0;
    let where = 0;
    for (const f of [0.921, 0.94, 0.96, 0.98, 0.986, 0.99, 0.995, 0.9995, 1.0005, 1.01, 1.03, 1.05, 1.07, 1.079]) {
      run(f, 45, (k, now, before) => {
        if (k <= 15) return;
        const d = differ(now, before);
        if (d > worst) [worst, where] = [d, f];
      });
    }
    if (process.env.CYCLICAL_SHOW) console.log(`  zoom: most changed in a frame ${worst} of ${cells} (at ${where})`);
    assert.ok(worst < cells * 0.1, `through the zoom and the spread no frame changes a tenth of the screen (most ${worst} of ${cells}, at ${where})`);
    assert.ok(worst > 0, 'and the zoom moves (the check sees frames change)');
    // It is a zoom, not POINT B held to the end: the sky at 0.95 is POINT B's shrunk, not POINT B's.
    assert.ok(differ(picture(0.95).pixels, shots.pointb.pixels) > cells * 0.01, 'by 0.95 the sky is no longer POINT B\'s picture');
    // The turn: the last frames of cycle n, then the first of n+1, drawn by the same running engine.
    const end = base + 25 * minutes * 60_000;
    const env = { w, h, pointer: null, solids: [], random: Math.random, ground: 0 };
    S.CYCLICAL_CLOCK.now = () => end - 400;
    const state = S.cyclicalEngine.init(env, values);
    const last = new Uint32Array(cells);
    for (let k = 0; k <= 6; k += 1) {
      S.CYCLICAL_CLOCK.now = () => end - 1 - (6 - k) * 33.4;
      S.cyclicalEngine.step(state, values, env);
      S.cyclicalEngine.render(state, values, last, PALETTE, env);
    }
    const n0 = state.n;
    const first = new Uint32Array(cells);
    S.CYCLICAL_CLOCK.now = () => end + 1;
    S.cyclicalEngine.step(state, values, env);
    S.cyclicalEngine.render(state, values, first, PALETTE, env);
    const seam = differ(last, first);
    if (process.env.CYCLICAL_SHOW) console.log(`  the turn: ${seam} squares differ, cycle ${n0} to ${state.n}`);
    assert.equal(state.n, n0 + 1, 'the turn: the engine goes on into the next cycle');
    assert.ok(seam < cells * 0.002, `the zoom's last frame is the next cycle's first but for ${seam} squares (under 0.2%)`);
    // The new cycle's first moment drawn fresh equals the one the zoom ran into (one universe, however it is reached).
    const fresh = new Uint32Array(cells);
    S.CYCLICAL_CLOCK.now = () => end + 1;
    const freshState = S.cyclicalEngine.init(env, values);
    S.cyclicalEngine.render(freshState, values, fresh, PALETTE, env);
    assert.ok(differ(fresh, first) < cells * 0.002, `and the next cycle reached through the zoom is the one drawn straight (${differ(fresh, first)} squares apart)`);
  }

  // 10. The corner readout's words (push 3; SPEC "The phase readout"; COSMOLOGY.md C2 since 2026-12-12): `CYCLICAL OMEGA ·
  // CYCLE n · <act>` in his words for every act, the time into the cycle, `TIME —` from POINT B to the turn, the universe's age,
  // and the three strips as text-cell bars.
  {
    const O = require(path.join(OUT, 'cyclical/readout.js'));
    assert.equal(values.readout, 'on', 'READOUT comes on');
    const knob = D.CYCLICAL_DEF.knobs.find((k) => k.key === 'readout');
    assert.deepEqual(knob.options.map((o) => o.value), ['on', 'off'], 'READOUT is ON or OFF');
    const meters = [{ id: 'entropy', value: 37 }, { id: 'potential', value: 100 }, { id: 'friction', value: 4 }, { id: 'cycle', value: 24 }];
    const WORDS = { bounce: 'THE VAULTS OPEN', infant: 'THE GOO', dispersal: 'THE MAP', 'dark-ages': 'THE DARK AGES', 'phase-lock': 'THE SEED', dawn: 'COSMIC DAWN', friction: 'FRICTION', 'event-horizon': 'EVENT HORIZON', 'point-b': 'POINT B', shrink: 'THAT IS THIS AND THIS IS THAT', pinch: 'ONE HORIZON' };
    const MOMENTS = { bounce: 0.002, infant: 0.01, dispersal: 0.05, 'dark-ages': 0.15, 'phase-lock': 0.22, dawn: 0.255, friction: 0.33, 'event-horizon': 0.7, 'point-b': 0.88, shrink: 0.95, pinch: 0.99 };
    for (const [id, f] of Object.entries(MOMENTS)) {
      const lines = O.readoutAt(base + f * minutes * 60_000, minutes, meters);
      assert.equal(lines.title, `CYCLICAL OMEGA · CYCLE 24 · ${WORDS[id]}`, `${id}: the title line names the cycle and the act in his words`);
      const still = f >= C.STILL_FROM;
      assert.equal(lines.clock === 'TIME —', still, `${id}: the clock ${still ? 'stops' : 'runs'} (${lines.clock})`);
    }
    assert.equal(O.readoutAt(base + (19 * 60 + 48) * 1000, minutes, null).clock, 'TIME 19:48', 'the clock is the time into the cycle');
    assert.equal(O.readoutAt(base + (99 * 60 + 5) * 1000, 120, null).clock, 'TIME 1:39:05', 'past the hour it counts hours (CYCLE goes to three)');
    assert.equal(O.readoutAt(base + 1, 60, null).title, 'CYCLICAL OMEGA · CYCLE 24 · THE VAULTS OPEN', 'the cycle counts from the clock');
    assert.equal(O.readoutAt(base + 60 * 60_000 + 1, 60, null).title, 'CYCLICAL OMEGA · CYCLE 25 · THE VAULTS OPEN', 'and one more after the turn');
    const lines = O.readoutAt(base + 0.33 * minutes * 60_000, minutes, meters);
    assert.deepEqual(lines.strips.map((s) => s.label), ['ENTROPY', 'POTENTIAL', 'FRICTION'], 'the three strips, in the SPEC\'s order');
    // Push 4b (the corner label): five text cells, by their first letters, on the label's second line after the clock.
    assert.deepEqual(lines.strips.map((s) => s.bar), ['■■···', '■■■■■', '·····'], 'each a bar of five text cells, its value of 100 lit');
    assert.equal(lines.status, `${lines.clock} · ${lines.age} · E ■■··· P ■■■■■ F ·····`, `the label's second line: the clock, the age, then E, P and F (${lines.status})`);
    assert.equal(O.readoutAt(base + 0.0001 * minutes * 60_000, minutes, null).age, require(path.join(OUT, 'cyclical/soup.js')).SOUP.on ? 'AGE < 0.000001 SECONDS' : 'AGE 0 SECONDS', 'the age starts as a cycle opens');
    assert.equal(O.readoutAt(base + 0.08 * minutes * 60_000, minutes, null).age, 'AGE 380,000 YEARS', 'the last light at 0.08');
    assert.equal(O.readoutAt(base + 0.25 * minutes * 60_000, minutes, null).age, 'AGE 100 MILLION YEARS', 'the first sun at 0.25');
    assert.ok(O.readoutAt(base, minutes, null).strips.every((s) => s.bar === '·····' && s.value === null), 'before the sky says its numbers, the strips are empty');
    // The engine's own meters feed them: at POINT B ENTROPY is full and the strips hold still (the sky holds still).
    const held = [0.86, 0.88, 0.91].map((f) => S.cyclicalMeters(picture(f).state));
    assert.ok(held.every((m) => JSON.stringify(m) === JSON.stringify(held[0])), 'at POINT B the meters, and so the strips, stop');
    assert.equal(held[0].find((m) => m.id === 'entropy').value, 100, 'at POINT B ENTROPY reads 100');
    assert.equal(held[0].find((m) => m.id === 'potential').value, 0, 'and POTENTIAL 0');
    assert.equal(S.cyclicalMeters(picture(0.99).state).find((m) => m.id === 'entropy').value, 100, 'ENTROPY still reads 100 through the zoom');
    assert.equal(S.cyclicalMeters(picture(0.001).state).find((m) => m.id === 'entropy').value, 0, 'and 0 as a cycle opens');
  }

  // 11. Push 4 (SPEC "The parallel switch", "Black holes share one realm"): PARALLEL's panes are the sibling universes, at
  // evenly spread points or in step, sharing one budget; the realm's pulse lands on the same frame in every pane and never in
  // one at POINT B; a wide PBH SPREAD makes more big holes and an earlier web than a narrow one.
  {
    const O = require(path.join(OUT, 'cyclical/readout.js'));
    const knob = (key) => D.CYCLICAL_DEF.knobs.find((k) => k.key === key);
    assert.deepEqual(knob('parallel').options.map((o) => o.value), ['off', '2', '3', '4'], 'PARALLEL is OFF, 2, 3 or 4');
    assert.deepEqual(knob('spread').options.map((o) => o.label), ['SPREAD', 'IN STEP'], 'SPREAD is SPREAD or IN STEP');
    assert.deepEqual(knob('pbh').options.map((o) => o.label), ['NARROW', 'MIDDLE', 'WIDE'], 'PBH SPREAD is narrow to wide');
    assert.ok(values.parallel === 'off' && values.spread === 'spread' && values.pbh === 'middle', 'PARALLEL comes OFF, SPREAD spread, PBH SPREAD in the middle');
    assert.equal(knob('spread').options[0].tip, 'EVENLY APART, SO NONE IS FIRST: PARALLEL AND CONCURRENT', 'SPREAD\'s tip, his words of 2026-12-22');
    assert.equal(knob('pbh').tip, "HOW MUCH THE LAST UNIVERSE'S VAULTS DIFFER IN SIZE", 'PBH SPREAD\'s tip');
    assert.ok(/ONE REALM/.test(knob('parallel').tip) && /A POSSIBILITY/.test(knob('parallel').tip), 'the hover tip marks the shared realm as a possibility in his theory');
    assert.ok(knob('parallel').tab === 'cycle' && knob('spread').tab === 'cycle' && knob('pbh').tab === 'cycle', 'all three on the CYCLE tab');

    const low = { ...values, detail: 'low' };
    const env = { w, h, pointer: null, solids: [], random: Math.random, ground: 0 };
    const at = (v, now) => {
      S.CYCLICAL_CLOCK.now = () => now;
      return S.cyclicalEngine.init(env, v);
    };
    const now = base + 0.33 * minutes * 60_000;
    const off = at(low, now);
    assert.ok(off.panes.length === 0 && off.u === 0 && off.share === 1 && off.lenses === S.MOST_LENSES, 'OFF: one pane, the main timeline, every dot and lens');
    for (const k of [2, 3, 4]) {
      for (const spread of ['spread', 'step']) {
        const v = { ...low, parallel: String(k), spread };
        const state = at(v, now);
        const panes = [state, ...state.panes];
        assert.equal(panes.length, k, `PARALLEL ${k}: ${k} panes`);
        panes.forEach((pane, i) => {
          const where = C.cycleAt(now, minutes, spread === 'step' ? 0 : i / k);
          assert.ok(pane.u === i && pane.cycle.u === i, `PARALLEL ${k} ${spread}: pane ${i} is sibling universe ${i} (pane 0 the main timeline)`);
          assert.ok(pane.n === where.n && Math.abs(pane.rails.f - where.f) < 1e-9, `PARALLEL ${k} ${spread}: pane ${i} at cycle ${where.n}, ${where.f.toFixed(3)} (${spread === 'step' ? 'all at one moment' : `${i}/${k} of a cycle on`})`);
          const own = R.makeCycle(i, where.n, { detail: 'low', share: 1 / k, spread: 0.5 });
          assert.ok(own.goo.n === pane.cycle.goo.n && own.goo.qx.every((q, j) => q === pane.cycle.goo.qx[j]) && JSON.stringify(own.holes) === JSON.stringify(pane.cycle.holes), `PARALLEL ${k}: pane ${i} is exactly sibling ${i}'s cycle, made from its seed`);
          // Pane i of a later cycle in step with the main timeline shares the parent's carried holes (rails, section 5).
          if (i > 0 && spread === 'step') {
            const old = (one) => one.holes.filter((hole) => hole.inherited).map((hole) => hole.id).sort((a, b) => a - b);
            assert.deepEqual(old(pane.cycle), old(state.cycle), `PARALLEL ${k}: sibling ${i} carries its parent's black holes`);
          }
        });
        assert.ok(state.panes.every((pane) => !same(pane.cycle.goo.px, state.cycle.goo.px)), `PARALLEL ${k}: the siblings differ from the main timeline`);
        const dots = panes.reduce((sum, pane) => sum + pane.cycle.goo.n + pane.cycle.matter.n, 0);
        assert.ok(dots <= (off.cycle.goo.n + off.cycle.matter.n) * 1.01, `PARALLEL ${k}: the panes share one budget of dots (${dots} against ${off.cycle.goo.n + off.cycle.matter.n})`);
        assert.ok(panes.reduce((sum, pane) => sum + pane.lenses, 0) <= S.MOST_LENSES, `PARALLEL ${k}: at most ${S.MOST_LENSES} lenses between them`);
        // The readout places each pane where the sky does.
        const lines = O.readoutAt(now, minutes, null, k, spread === 'step');
        assert.equal(lines.title, `CYCLICAL OMEGA · ${lines.panes[0]}`, `PARALLEL ${k}: the label's title names the main timeline, the first pane (push 4b)`);
        const K = require(path.join(OUT, 'cyclical/cosmology.js'));
        assert.deepEqual(lines.panes, panes.map((pane) => `CYCLE ${pane.n} · ${K.actAt(pane.rails.f).name}`), `PARALLEL ${k} ${spread}: each pane's readout line names its own cycle and act`);
      }
    }
    assert.deepEqual(O.readoutAt(now, minutes, null).panes, [], 'OFF: no pane lines');

    // The panes on the screen: each drawn whole in its place (a tall pane turned a quarter), a dotted divider between them.
    {
      const v = { ...low, parallel: '4', spread: 'step' };
      const state = at(v, now);
      const pixels = new Uint32Array(w * h);
      S.cyclicalEngine.render(state, v, pixels, PALETTE, env);
      const panes = [state, ...state.panes];
      let ink = null;
      panes.forEach((pane, i) => {
        const box = S.paneBox(w, h, 4, i);
        assert.ok(box.turned && box.bw === h && box.bh === box.pw, `PARALLEL 4: pane ${i} (${box.pw} by ${h}) draws its universe turned a quarter`);
        let off2 = 0;
        for (let y = 0; y < h; y += 1) {
          for (let x = 0; x < box.pw; x += 1) {
            if (i > 0 && x === 0 && y % 2 === 0) continue;
            if (pixels[y * w + box.x0 + x] !== pane.buf[x * box.bw + y]) off2 += 1;
          }
        }
        assert.equal(off2, 0, `PARALLEL 4: pane ${i}'s picture fills its place, turned`);
        if (i > 0) {
          const dots = Array.from({ length: h >> 1 }, (_, j) => pixels[2 * j * w + box.x0]);
          ink ??= dots[0];
          assert.ok(dots.every((p) => p === ink) && ink !== 0, `PARALLEL 4: a dotted divider before pane ${i}, every other cell, one ink`);
        }
      });
      assert.ok(!S.paneBox(456, 256, 1, 0).turned, 'OFF is drawn upright');
    }

    // The realm: one pulse every 40 to 120 seconds on the real clock, a third of a second long, rising and falling.
    {
      const first = Math.floor((base - C.CYCLE_EPOCH) / S.REALM.slot);
      const starts = Array.from({ length: 300 }, (_, j) => S.realmStart(first + j));
      const gaps = starts.slice(1).map((t, j) => t - starts[j]);
      assert.ok(gaps.every((g) => g > 40_000 && g < 120_000), `the realm pulses every 40 to 120 seconds (${Math.min(...gaps) / 1000} to ${Math.max(...gaps) / 1000})`);
      const t = C.CYCLE_EPOCH + starts[0];
      assert.ok(S.realmPulse(t - 1) === 0 && S.realmPulse(t + S.REALM.lasts) === 0 && S.realmPulse(t + S.REALM.lasts / 2) > 0.99, 'a pulse lasts a third of a second, at its brightest in the middle');
      const between = Array.from({ length: 2000 }, (_, j) => S.realmPulse(t + S.REALM.lasts + 37 * j)).filter((p) => p > 0).length;
      assert.equal(between, 0, 'and between pulses nothing');
    }
    // On the same frame in every pane, and never in one at POINT B: drawn just before a pulse and at its middle, with nothing
    // moved between (no step), so the only change is the pulse. The main timeline at about 0.61: its panes at about 0.61, 0.86
    // (POINT B), 0.11 (DARK MATTER, no hole has mass yet) and 0.36.
    // (UV1b, 2026-12-19: the dwarfs off, or their sparkle would change the sky between the three moments too.)
    DW.DWARFS.on = false;
    {
      const target = base + 0.62 * minutes * 60_000;
      const pulseAt = C.CYCLE_EPOCH + S.realmStart(Math.floor((target - C.CYCLE_EPOCH) / S.REALM.slot));
      // (ONE BLACK HOLE, 1 January 2027: the pulse was in the glow round the older holes. The new ones have no light of their own, so with them nothing pulses in any pane, and that is asked too.)
      const { ONE_HOLE } = require(path.join(OUT, 'cyclical/one-hole.js'));
      for (const [parallel, one] of [['4', false], ['off', false], ['4', true], ['off', true]]) {
        ONE_HOLE.on = one;
        const v = { ...low, parallel };
        const state = at(v, pulseAt - 10);
        const before = new Uint32Array(w * h);
        // (GALAXIES MEET, on since 2026-12-24: each pane's meetings are asked for as it is first drawn, and from then on its galaxies that have just met shine blue: 18 cells
        // between the first picture and the second, with four panes. So it is drawn once before the picture that is kept.)
        S.cyclicalEngine.render(state, v, before, PALETTE, env);
        S.cyclicalEngine.render(state, v, before, PALETTE, env);
        S.CYCLICAL_CLOCK.now = () => pulseAt + S.REALM.lasts / 2;
        const during = new Uint32Array(w * h);
        S.cyclicalEngine.render(state, v, during, PALETTE, env);
        // (After its carry-on, momentum.ts: the ring cools slowly and the wave runs on for SETTLE after the pulse begins.)
        S.CYCLICAL_CLOCK.now = () => pulseAt + require(path.join(OUT, 'cyclical/momentum.js')).SETTLE + 50;
        const after = new Uint32Array(w * h);
        S.cyclicalEngine.render(state, v, after, PALETTE, env);
        const panes = [state, ...state.panes];
        let lit = 0;
        panes.forEach((pane, i) => {
          const box = S.paneBox(w, h, panes.length, i);
          let changed = 0;
          for (let y = 0; y < h; y += 1) for (let x = box.x0; x < box.x0 + box.pw; x += 1) if (before[y * w + x] !== during[y * w + x]) changed += 1;
          const still = pane.rails.f >= C.STILL_FROM;
          // The rails give a hole its mass from about a quarter of the way in: before that a pane has none to light.
          const holes = Array.from(pane.rails.holeMass).some((m) => m > 0);
          if (still) assert.equal(changed, 0, `PARALLEL ${parallel}: the pane at POINT B (${pane.rails.f.toFixed(3)}) does not pulse`);
          else if (one) assert.equal(changed, 0, `PARALLEL ${parallel}: pane ${i}, with one black hole: nothing of a hole's own shines, so nothing pulses (${changed} squares)`);
          else if (!holes) assert.equal(changed, 0, `PARALLEL ${parallel}: pane ${i} has no black hole yet (${pane.rails.f.toFixed(3)}): nothing to light`);
          else {
            assert.ok(changed > 0, `PARALLEL ${parallel}: pane ${i} (${C.phaseAt(pane.rails.f).word}) pulses on the frame the others do (${changed} squares)`);
            lit += 1;
          }
        });
        assert.equal(lit, one ? 0 : parallel === '4' ? 2 : 1, `PARALLEL ${parallel}: every pane with black holes, but the one at POINT B, pulsed`);
        assert.ok(before.every((p, j) => p === after[j]), `PARALLEL ${parallel}: after the pulse the sky is as it was (light only, nothing left behind)`);
        // Under reduced motion (the page's one still frame, env.still) there is no pulse: drawn at the pulse's middle, the
        // rings stay at their resting light, every pane as before it.
        S.CYCLICAL_CLOCK.now = () => pulseAt + S.REALM.lasts / 2;
        const quiet = new Uint32Array(w * h);
        S.cyclicalEngine.render(state, v, quiet, PALETTE, { ...env, still: true });
        assert.ok(before.every((p, j) => p === quiet[j]), `PARALLEL ${parallel}: under reduced motion the realm does not pulse (the still frame drawn at a pulse's middle is the resting sky)`);
      }
      ONE_HOLE.on = true;
    }

    DW.DWARFS.on = true;

    // PBH SPREAD through the knob: wide makes more big black holes (20 or more at POINT B) and an earlier web than narrow.
    for (const n of [4, 17, 24, 30]) {
      const now2 = C.CYCLE_EPOCH + n * minutes * 60_000 + 0.2 * minutes * 60_000;
      const narrow = at({ ...low, pbh: 'narrow' }, now2).cycle;
      const wide = at({ ...low, pbh: 'wide' }, now2).cycle;
      assert.ok(narrow.spread === 0 && wide.spread === 1 && at(low, now2).cycle.spread === 0.5, 'PBH SPREAD NARROW, MIDDLE and WIDE are the rails\' 0, 0.5 and 1');
      const big = (one) => Array.from(R.stateAt(one, C.STILL_FROM).holeMass).filter((m) => m >= 20).length;
      assert.ok(big(wide) > big(narrow), `a wide PBH SPREAD makes more big black holes (cycle ${n}: ${big(wide)} against ${big(narrow)})`);
      const early = (one) => one.goo.d1.filter((d) => d <= C.growthAt(0.15)).length / one.goo.n;
      assert.ok(early(wide) > early(narrow), `and an earlier web (cycle ${n}: ${(early(wide) * 100).toFixed(0)}% against ${(early(narrow) * 100).toFixed(0)}% collapsed by 0.15)`);
    }
  }
  S.CYCLICAL_CLOCK.now = () => Date.now();
}

console.log('check-cyclical: OK (clock and phases; same seed, same universe; straight equals stepped; 85/15; holes never shrink; nothing comes back; POINT B still with ENTROPY full, never falling on the way, empty as the next opens; burning peaks near a third; grows where old holes were; siblings; PBH SPREAD; the goo three ways; finite; under 150 ms; the picture phase by phase, still at POINT B, THEME, slices, the goo shown whole (no scan lines), pinned, the frame; the readout; push 4: the PARALLEL panes are the siblings, spread or in step, on one budget, turned and divided; the realm pulses together, never at POINT B; PBH SPREAD)');
