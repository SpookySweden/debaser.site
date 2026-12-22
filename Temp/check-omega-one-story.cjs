/**
 * ONE STORY (docs/lanes/one-story/BRIEF.md, 2026-12-22): OMEGA's words never disagree with each other. The words themselves are held by
 * check-cyclical-readout; this holds that two of them say the same thing at the same moment, read off a real sky at 40 moments:
 *   1. the corner's act and the act a knot's hover (or the whole sky's, while it is drawn small) names are one;
 *   2. no age on the screen is greater than the universe's: a galaxy stayed in for the rest of its cycle, over the turn, and sent
 *      on and back in SANDBOX; from another cycle it says which, with no years; its place on the web goes with that web;
 *   3. what is in view is never more than there is, at any zoom, and all of it is said as ALL;
 *   4. inside a galaxy the corner's nearest galaxy and heart are the hover's own, and distances go with the universe's width;
 *   5. both paces are named inside a galaxy; the years are said to stop where the age does, and nowhere else;
 *   6. the key's MOST is the most, over 20 cycles; and a dropped black hole is not called small;
 *   7. a label under a still pointer is asked for again as the clock runs.
 * The plants (Temp/cyclical/mutate-one-story.cjs) point ONE_STORY_OUT at a copy with one fault in it.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/def.ts app/lib/backdrops/cyclical/map-key.ts app/lib/backdrops/probe.ts --rootDir app/lib --outDir Temp/one-story-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const OUT = path.join(process.env.ONE_STORY_OUT || path.join(__dirname, 'one-story-out'), 'backdrops');
const need = (file) => require(path.join(OUT, file));
const D = need('cyclical/dive.js');
const S = need('cyclical/sim.js');
const K = need('cyclical/cosmology.js');
const C = need('cyclical/cycle.js');
const R = need('cyclical/readout.js');
const W = need('cyclical/width-words.js');
const B = need('cyclical/sandbox.js');
const P = need('cyclical/places.js');
const RAILS = need('cyclical/rails.js');
const G = need('cyclical/galaxies.js');
const { CYCLICAL_DEF } = need('cyclical/def.js');
const { KINDS } = need('cyclical/map-key.js');
const PROBE = need('probe.js');

const MINUTES = 60;
const LENGTH = MINUTES * 60_000;
const N0 = 410;
const MOMENTS = Array.from({ length: 40 }, (_, k) => (k + 0.5) / 40);
const values = { ...CYCLICAL_DEF.defaults, detail: 'low', minutes: MINUTES };
const env = { w: 480, h: 240, palette: null, pointer: null, solids: [], random: () => 0.5, cell: 4, loud: 0, still: false };
let clock = 0;
S.CYCLICAL_CLOCK.now = () => clock;
const at = (f, n = N0) => {
  clock = C.CYCLE_EPOCH + (n + f) * LENGTH;
};
const figures = { BILLION: 1e9, MILLION: 1e6, THOUSAND: 1e3 };
/** `10.1 BILLION`, `26,000` as a number. */
const number = (text) => {
  const [, n, unit] = /([\d,.]+)(?: (BILLION|MILLION|THOUSAND))?/.exec(text);
  return Number(n.replace(/,/g, '')) * (figures[unit] ?? 1);
};

/* 1. One set of names. */
at(0.3);
const web = S.cyclicalEngine.init(env, values);
let knots = 0;
const widthFrom = (f, z) => R.widthReadout(C.CYCLE_EPOCH + (N0 + f) * LENGTH, MINUTES, [{ id: 'scale', value: 0 }, { id: 'view-ly', value: S.UNIVERSE_LY / z }]);
for (const f of MOMENTS) {
  at(f);
  S.cyclicalEngine.step(web, values, env);
  const title = R.readoutAt(clock, MINUTES, null).title.split(' · ').pop();
  for (let x = 8; x < env.w; x += 24)
    for (let y = 8; y < env.h; y += 24) {
      const words = S.probeCyclical(web, x, y, env);
      if (words === null) continue;
      if (C.scaleAt(f) < 1) assert.equal(words, title, `at ${f} the sky drawn small is called ${words}, the corner says ${title}`);
      else if (/^KNOT/.test(words)) {
        knots += 1;
        assert.equal(words.split(' · ')[1], title, `at ${f} a knot's hover says ${words}, the corner ${title}`);
        assert.ok(!/SUNS?\b/.test(words), `each dot of a knot is a galaxy, not a sun (${words})`);
      }
    }
  /* 3. In view, never more than there is. */
  for (const z of [0.2, 1 / K.spreadAt(f), 1, 1.7, 6, 48]) {
    const line = widthFrom(f, z);
    if (!K.measuresAt(f).size) {
      assert.equal(line, 'WIDTH —', `at ${f} there is no size to give (${line})`);
      continue;
    }
    const all = number(W.widthFigure(W.widthLy(f)));
    const part = /^IN VIEW (.+) OF (.+) LIGHT-YEARS?/.exec(line);
    if (part === null) {
      assert.match(line, /^ALL .+ LIGHT-YEARS? IN VIEW · /, line);
      assert.ok(z * K.spreadAt(f) <= 1.02, `ALL only when it is all in view (${f}, zoom ${z}: ${line})`);
    } else {
      const unit = /BILLION|MILLION/.test(part[1]) ? part[1] : `${part[1]} ${part[2].split(' ')[1] ?? ''}`;
      assert.ok(number(unit) < number(part[2]) && number(part[2]) === all, `VIEW is less than WIDTH (${f}, zoom ${z}: ${line})`);
      assert.ok(z * K.spreadAt(f) > 1, `and only when some of it is out of view (${line})`);
    }
  }
  assert.equal(widthFrom(f, 1 / K.spreadAt(f)).startsWith('IN VIEW'), false, `WHOLE (the whole universe on the screen) says ALL at ${f}`);
}
// Through the dawn: a knot dark because none of its galaxies has lit is not one that has gone out.
let dark = 0;
for (const f of [0.2502, 0.251, 0.252, 0.254]) {
  at(f);
  S.cyclicalEngine.step(web, values, env);
  for (let x = 8; x < env.w; x += 16)
    for (let y = 8; y < env.h; y += 16) {
      const [, knot, left] = /^KNOT (\d+) .*NO GALAXIES ALIGHT (.*)$/.exec(S.probeCyclical(web, x, y, env) ?? '') ?? [];
      if (knot === undefined) continue;
      const ever = web.cycle.owner.some((h, i) => h === Number(knot) - 1 && web.cycle.ignite[i] <= f);
      assert.equal(left, ever ? 'ANY MORE' : 'YET', `knot ${knot} at ${f}: ${ever ? 'some' : 'none'} of its galaxies has ever lit`);
      if (!ever) dark += 1;
    }
}
assert.ok(dark > 0, 'knots still dark in the dawn were seen');
assert.ok(knots >= 20, `knots were named (${knots})`);

/* 2, 4, 5. Inside a galaxy, for the rest of its cycle and over the turn. */
const fresh = () => {
  const state = D.omegaEngine.init(env, values);
  D.omegaEngine.step(state, values, env);
  return state;
};
/** The corner inside a galaxy now, as the page makes it. */
const corner = (state) => {
  const meters = D.omegaEngine.meters(state, values, env);
  const moment = C.cycleAt(clock, MINUTES);
  const universe = B.cosmosRate(state.cosmos.root.sandbox.clock, clock, MINUTES);
  const lines = R.galaxyLines(meters, moment);
  return { bars: R.readoutAt(clock, MINUTES, meters).status, moment, lines, where: R.whereLine(meters, moment.f), pace: R.paceLine(moment.f, true, lines.rate, universe), meters };
};
const rephased = (state) => {
  for (let k = 0; k < D.PHASE_EVERY; k += 1) D.omegaEngine.step(state, values, env);
};
/** No years in a line are more than the universe's own at the moment. */
const young = (said, f, what) => {
  for (const [, years] of (said ?? '').matchAll(/([\d,.]+(?: (?:BILLION|MILLION|THOUSAND))?) YEARS IN/g)) assert.ok(number(years) <= K.yearsAt(f) + 5e7, `${what}: ${said}, in a universe of ${K.ageAt(f)}`);
};
const dots = (state, f, want) => {
  const { cosmos } = state;
  const { matter } = cosmos.cycle;
  const places = P.placesOf(cosmos.cycle);
  for (let i = 0; i < matter.n; i += 1) {
    if (cosmos.rails.matterIn[i] === 1 || P.KIND_IDS[places.kind[P.patchIndexOf(matter.qx[i], matter.qy[i])]] !== want.kind) continue;
    if (G.galaxySeed(cosmos.u, cosmos.n, matter, i) === G.HOME_SEED) continue;
    if (cosmos.cycle.ignite[i] <= f - 0.05 || want.unlit) return i;
  }
  throw new Error(`no ${want.kind} at ${f}`);
};
let years = 0;
for (const [from, kind] of [[0.22, 'giant'], [0.27, 'spiral'], [0.36, 'spiral'], [0.5, 'dwarf']]) {
  at(from);
  const state = fresh();
  const dot = dots(state, from, { kind, unlit: from < 0.3 });
  const hover = S.galaxyLine(state.cosmos, dot).split('\n');
  D.dive(state, dot, values, env);
  for (let k = 0; k < 200 && state.rung !== 'galaxy'; k += 1) D.omegaEngine.step(state, values, env);
  assert.equal(state.rung, 'galaxy', 'gone in');
  const first = corner(state);
  // 4. The two say one heart and one distance.
  const heart = / · ((?:NO HEART YET|NO HEART|HEAVY SEED [^·\n]+|HEART [^·\n]+?))$/.exec(hover[0])[1];
  assert.ok(first.where.includes(` · ${heart} · `) || first.where.endsWith(` · ${heart}`) || first.meters.find((r) => r.id === 'scale').value !== 1, `${kind} at ${from}: the hover says ${heart}, the corner ${first.where}`);
  const galaxyScale = R.whereLine(first.meters.map((r) => (r.id === 'scale' ? { ...r, value: 1 } : r)), from);
  assert.ok(`${galaxyScale} · `.includes(` · ${heart} · `), `${kind} at ${from}: the hover says ${heart}, the corner ${galaxyScale}`);
  const near = /NEAREST GALAXY [\d,.]+(?: \w+)? LY/;
  assert.equal(near.exec(galaxyScale)[0], near.exec(hover.join('\n'))[0], `${kind} at ${from}: one distance to the nearest galaxy`);
  const box = first.meters.find((r) => r.id === 'near-galaxy-ly').value;
  assert.equal(near.exec(galaxyScale)[0], `NEAREST GALAXY ${R.lyWords((box * W.widthLy(from)) / S.UNIVERSE_LY)}`, 'measured with the universe as it is now, not at its widest');
  // 2. Stayed in, the shared clock running on through this cycle and the next.
  for (const n of [N0, N0 + 1])
    for (const f of MOMENTS) {
      if (n === N0 && f <= from) continue;
      at(f, n);
      rephased(state);
      const now = corner(state);
      young(now.lines.galaxy, f, `a ${kind} gone into at ${from}, cycle ${n}, ${f}`);
      if (/YEARS IN/.test(now.lines.galaxy)) years += 1;
      if (n === N0 && /YEARS IN/.test(now.lines.galaxy)) assert.equal(now.lines.galaxy.endsWith(', AS YOU FOUND IT'), K.yearsAt(f) - K.yearsAt(from) >= R.FOUND_YEARS - 1e6, `the universe gone on without it is said (${now.lines.galaxy}, from ${from}, at ${f})`);
      if (n !== N0) {
        assert.match(now.lines.galaxy, new RegExp(`^THIS GALAXY · FROM CYCLE ${N0} · [A-Z ]+$`), `kept from the last cycle, it says which, and no years (${now.lines.galaxy})`);
        assert.ok(!now.meters.some((r) => r.id === 'here-place' || r.id === 'near-galaxy-ly'), "and nothing of where it stood on a web that is gone");
      }
      assert.match(now.bars, n === N0 ? /E [■·]{5} P [■·]{5} F [■·]{5}$/ : /E — P — F —$/, `the last universe's entropy is not given as this one's (cycle ${n}, ${now.bars})`);
      // 5. Two paces, named.
      if (!K.measuresAt(f).rate) assert.equal(now.pace, '1 S = —');
      else assert.match(now.pace, f >= C.STILL_FROM ? /^ITS WORLDS 1 S = 1 DAY · THE UNIVERSE TIME STOPPED · NO YEARS LEFT TO COUNT$/ : /^ITS WORLDS 1 S = 1 DAY · THE UNIVERSE 1 S = [\d.]+ [A-Z ]+$/, `both paces, each named (${now.pace})`);
    }
}
assert.ok(years > 20, `and years were said on the way (${years})`);
// Sent on and back by hand, to the end of the stillness: held with the universe's age.
{
  at(0.4);
  const state = fresh();
  D.dive(state, dots(state, 0.4, { kind: 'spiral' }), values, env);
  for (let k = 0; k < 200 && state.rung !== 'galaxy'; k += 1) D.omegaEngine.step(state, values, env);
  const real = clock;
  let said = 0;
  for (const f of [0.6, 0.84, 0.86, 0.9, 0.915, 0.7, 0.45, 0.3]) {
    state.cosmos.root.sandbox.clock = { ...B.SHARED, own: true, anchorReal: real, anchorSim: C.CYCLE_EPOCH + (N0 + f) * LENGTH, speed: 1, paused: true };
    state.phase.life.fate[2] = Infinity; // (Never taken: it is the years that are asked about.)
    rephased(state);
    const meters = D.omegaEngine.meters(state, values, env);
    young(R.galaxyLines(meters, { n: N0, f }).galaxy, f, `sent to ${f} by hand`);
    const own = meters.find((r) => r.id === 'galaxy-years').value;
    assert.ok(own <= K.yearsAt(f) + 1, `its years (${own}) are no more than the universe's (${K.yearsAt(f)}) at ${f}`);
    said += own > 0 ? 1 : 0;
  }
  // Sped up, it goes on with the universe a second at a time: never AS YOU FOUND IT, coming and going with each (seen in the browser).
  state.cosmos.root.sandbox.clock = { ...B.SHARED, own: true, anchorReal: real, anchorSim: C.CYCLE_EPOCH + (N0 + 0.4) * LENGTH, speed: 60, paused: false };
  rephased(state);
  for (let ms = 0; ms <= 3000; ms += 100) {
    clock = real + ms;
    const words = R.galaxyLines(D.omegaEngine.meters(state, values, env), { n: N0, f: 0.4 + (ms * 60) / LENGTH }).galaxy;
    assert.ok(/YEARS IN$/.test(words), `sped up: ${words}`);
  }
  assert.ok(said >= 6, `its years were read (${said})`);
}
// 5. On the web: the years stop once, where the age does.
for (const f of MOMENTS) assert.equal(/NO YEARS LEFT TO COUNT/.test(R.paceLine(f, false, null, B.cosmosRate(B.SHARED, C.CYCLE_EPOCH + (N0 + f) * LENGTH, MINUTES))), f >= C.STILL_FROM && f < K.MEASURED.goneFrom, `NO YEARS LEFT TO COUNT at ${f}`);

/* 6. The key's MOST, counted. */
{
  const count = [0, 0, 0];
  for (let n = 400; n < 420; n += 1) {
    const { kind } = P.placesOf(RAILS.makeCycle(0, n, 'low'));
    const own = [0, 0, 0];
    for (const k of kind) own[k] += 1;
    own.forEach((v, k) => (count[k] += v));
    assert.equal(own.indexOf(Math.max(...own)), 0, `cycle ${n}: dwarfs are the most (${own.join(', ')})`);
  }
  const most = KINDS.filter((row) => /\bMOST\b/.test(row.says));
  assert.deepEqual(most.map((row) => P.KIND_IDS.indexOf(row.id)), [count.indexOf(Math.max(...count))], `the key says ${most.map((row) => row.word)} are the most; counted, dwarfs, spirals, giants: ${count.join(', ')}`);
  // (A dropped hole is not a small one.)
  const press = CYCLICAL_DEF.knobs.find((knob) => knob.key === 'pointer').options.find((o) => o.value === 'hole').tip;
  for (const tip of [press, B.TOOLS.find((tool) => tool.id === 'hole').tip]) assert.ok(!/SMALL/.test(tip), `it starts at hundreds of millions of suns (${tip})`);
}

/* 7. A label under a still hand keeps up with the clock. */
{
  const rest = PROBE.makeRest();
  let asked = 0;
  for (let t = 0; t <= 10_000; t += 16) if (rest.see({ x: 5, y: 5 }, t) === 'ask') asked += 1;
  assert.ok(asked >= 9 && asked <= 11, `ten seconds under a still hand: asked about once a second (${asked})`);
}
console.log(`check-omega-one-story: OK (${MOMENTS.length} moments, ${knots} knots named, ${years} galaxy ages, 20 cycles counted)`);
