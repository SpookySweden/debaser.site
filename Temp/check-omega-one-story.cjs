/**
 * ONE STORY (docs/lanes/one-story/BRIEF.md, 2026-12-22): OMEGA's words never disagree with each other. The words themselves are held by
 * check-cyclical-readout; this holds that two of them say the same thing at the same moment, read off a real sky at 40 moments:
 *   1. the corner's act and the act a knot's hover (or the whole sky's, while it is drawn small) names are one;
 *   2. no age on the screen is greater than the universe's: a galaxy stayed in for the rest of its cycle, over the turn, and sent
 *      on and back in SANDBOX; from another cycle it says which, with no years; its place on the web goes with that web;
 *   3. what is in view is never more than there is, at any zoom, and all of it is said as ALL; with the web on the map is a piece of it (`mapLy`), so on the map it is never ALL;
 *   4. inside a galaxy the corner's nearest galaxy and heart are the hover's own, and distances go with the universe's width;
 *   5. both paces are named inside a galaxy; the years are said to stop where the age does, and nowhere else;
 *   6. the key's MOST is the most, over 20 cycles, and its colours are ones galaxies come to; and a dropped black hole is not called small;
 *   7. a label under a still pointer is asked for again as the clock runs.
 * The plants (Temp/cyclical/mutate-one-story.cjs) point ONE_STORY_OUT at a copy with one fault in it.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/survey.ts app/lib/backdrops/cyclical/def.ts app/lib/backdrops/cyclical/map-key.ts app/lib/backdrops/probe.ts --rootDir app/lib --outDir Temp/one-story-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const WEB = require('./cyclical/both-widths.cjs').bothWidths(__filename);

const OUT = path.join(process.env.ONE_STORY_OUT || path.join(__dirname, 'one-story-out'), 'backdrops');
const need = (file) => require(path.join(OUT, file));
const D = need('cyclical/dive.js');
const S = need('cyclical/sim.js');
const V = need('cyclical/survey.js').surveyEngine;
const K = need('cyclical/cosmology.js');
const C = need('cyclical/cycle.js');
const R = need('cyclical/readout.js');
const W = need('cyclical/width-words.js');
const B = need('cyclical/sandbox.js');
const P = need('cyclical/places.js');
const RAILS = need('cyclical/rails.js');
const G = need('cyclical/galaxies.js');
const { CYCLICAL_DEF } = need('cyclical/def.js');
const { KINDS, LEAST_LEFT, colourRows } = need('cyclical/map-key.js');
const FATE = need('cyclical/fate.js');
const MW = need('cyclical/map-width.js');
if (WEB) MW.widthSaid('under-on');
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
const widthFrom = (f, z) => R.widthReadout(C.CYCLE_EPOCH + (N0 + f) * LENGTH, MINUTES, [{ id: 'scale', value: 0 }, { id: 'view-ly', value: MW.mapLy() / z }]);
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
        const own = Number(/\d+/.exec(words)[0]) - 1;
        let alight = 0;
        for (let i = 0; i < web.cycle.matter.n; i += 1) if (web.cycle.owner[i] === own && web.rails.matterIn[i] !== 1 && FATE.stageOf(FATE.fateOf(FATE.fateAt(web.cycle, i, FATE.newFate())), f).stage !== 'unlit') alight += 1;
        assert.equal(Number(/(\d+) GALAX/.exec(words)?.[1] ?? 0), alight, `it counts the galaxies whose own hovers say they are lit (${words}, ${f})`);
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
    if (!WEB) {
      if (part === null) {
        assert.match(line, /^ALL .+ LIGHT-YEARS? IN VIEW · /, line);
        assert.ok(z * K.spreadAt(f) <= 1.02, `ALL only when it is all in view (${f}, zoom ${z}: ${line})`);
      } else {
        const unit = /BILLION|MILLION/.test(part[1]) ? part[1] : `${part[1]} ${part[2].split(' ')[1] ?? ''}`;
        assert.ok(number(unit) < number(part[2]) && number(part[2]) === all, `VIEW is less than WIDTH (${f}, zoom ${z}: ${line})`);
        assert.ok(z * K.spreadAt(f) > 1, `and only when some of it is out of view (${line})`);
      }
      continue;
    }
    assert.ok(part !== null, `the map is a piece of what there is: never ALL (${f}, zoom ${z}: ${line})`);
    const unit = /BILLION|MILLION/.test(part[1]) ? part[1] : `${part[1]} ${part[2].split(' ')[1] ?? ''}`;
    assert.ok(number(unit) < number(part[2]) && number(part[2]) === all, `VIEW is less than WIDTH (${f}, zoom ${z}: ${line})`);
    // The map as wide as it is now, and as much of it as the zoom shows.
    const map = (MW.mapLy() * W.widthLy(f)) / (W.POINT_B_LY * W.WIDTH.widest);
    assert.equal(number(unit), number(W.widthFigure(map / (z * K.spreadAt(f)))), `as wide as the map is now, through the zoom (${f}, zoom ${z}: ${line})`);
  }
  if (!WEB) assert.equal(widthFrom(f, 1 / K.spreadAt(f)).startsWith('IN VIEW'), false, `WHOLE (the whole universe on the screen) says ALL at ${f}`);
  // (All there is in view, wider than any map: that is said as ALL.)
  if (K.measuresAt(f).size) assert.match(W.viewWidthLine(f, W.POINT_B_LY * W.WIDTH.widest * K.spreadAt(f)), /^ALL .+ LIGHT-YEARS? IN VIEW · /, `ALL when it is all in view, at ${f}`);
}
// The sky's own reading on a real screen's shape: the web fills it, so a narrower screen than the web cuts its sides off.
{
  at(0.88);
  S.cyclicalEngine.step(web, values, env);
  const said = (w, h, z) => {
    Object.assign(web, { countW: w, countH: h });
    web.root.cam.z = z;
    return R.widthReadout(clock, MINUTES, [{ id: 'scale', value: 0 }, ...S.cyclicalMeters(web)]);
  };
  assert.equal(said(1280, 800, 1), WEB ? 'IN VIEW 533 MILLION OF 31 BILLION LIGHT-YEARS · POINT B' : 'IN VIEW 25 OF 31 BILLION LIGHT-YEARS · POINT B', 'at 1280 by 800 a fifth of the map is off the sides');
  assert.equal(said(1920, 1080, 1), WEB ? 'IN VIEW 593 MILLION OF 31 BILLION LIGHT-YEARS · POINT B' : 'IN VIEW 28 OF 31 BILLION LIGHT-YEARS · POINT B', 'and at 1920 by 1080 a ninth');
  assert.equal(said(317, 160, 1), WEB ? 'IN VIEW 660 MILLION OF 31 BILLION LIGHT-YEARS · POINT B' : 'ALL 31 BILLION LIGHT-YEARS IN VIEW · POINT B', "WHOLE's own box (2 to 1, a cell out) holds the whole map");
  web.root.cam.z = 1;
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
let counted = 0;
// (Since OUT BEFORE THE END, 2026-12-22, nobody is left in a galaxy that is gone: check-omega-way-out. The words are held all the same, for
// somebody kept in one by hand.)
const OUTS = need('cyclical/way-out.js');
const { whyGone } = OUTS;
OUTS.whyGone = () => null;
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
  // (Not lit yet, the corner says nothing of a galaxy, only the place, since 2026-12-24; what it will say is held against the hover below, as if it were lit.)
  const unlit = state.phase.place.stage === 'unlit';
  assert.equal(unlit, from < 0.3, `${kind} at ${from}: lit or not, as it was asked for`);
  if (unlit) assert.ok(!/HEART|ACROSS|NEAREST|DWARF|SPIRAL|GIANT/.test(first.where ?? ''), `${kind} at ${from}: not lit yet, and the corner says ${first.where}`);
  else assert.ok(first.where.includes(` · ${heart} · `) || first.where.endsWith(` · ${heart}`) || first.meters.find((r) => r.id === 'scale').value !== 1, `${kind} at ${from}: the hover says ${heart}, the corner ${first.where}`);
  const galaxyScale = R.whereLine(first.meters.map((r) => (r.id === 'scale' || (unlit && r.id === 'galaxy-stage') ? { ...r, value: 1 } : r)), from);
  assert.ok(`${galaxyScale} · `.includes(` · ${heart} · `), `${kind} at ${from}: the hover says ${heart}, the corner ${galaxyScale}`);
  const near = /NEAREST GALAXY [\d,.]+(?: \w+)? LY/;
  assert.equal(near.exec(galaxyScale)[0], near.exec(hover.join('\n'))[0], `${kind} at ${from}: one distance to the nearest galaxy`);
  const box = first.meters.find((r) => r.id === 'near-galaxy-ly').value;
  assert.equal(near.exec(galaxyScale)[0], `NEAREST GALAXY ${R.lyWords((box * W.widthLy(from)) / (W.POINT_B_LY * W.WIDTH.widest))}`, 'measured with the universe as it is now, not at its widest');
  // 5. Paused, the sandbox sends no pace of either: the corner says so once, as the strip says PAUSED; at LIVE never.
  assert.equal(R.paceLine(from, true, 0, 0), 'ITS WORLDS AND THE UNIVERSE TIME STOPPED', 'paused inside a galaxy, both paces in one: time is stopped');
  assert.equal(R.paceLine(from, false, null, 0), 'TIME STOPPED', 'paused on the web: the corner says time is stopped');
  // 2. Stayed in, the shared clock running on through this cycle and the next.
  for (const n of [N0, N0 + 1])
    for (const f of MOMENTS) {
      if (n === N0 && f <= from) continue;
      at(f, n);
      rephased(state);
      const now = corner(state);
      young(now.lines.galaxy, f, `a ${kind} gone into at ${from}, cycle ${n}, ${f}`);
      if (/YEARS IN/.test(now.lines.galaxy)) years += 1;
      if (n !== N0) {
        assert.match(now.lines.galaxy, new RegExp(`^THIS GALAXY · FROM CYCLE ${N0} · [A-Z ]+$`), `kept from the last cycle, it says which, and no years (${now.lines.galaxy})`);
        assert.ok(!now.meters.some((r) => r.id === 'here-place' || r.id === 'near-galaxy-ly'), "and nothing of where it stood on a web that is gone");
      }
      // (The web is kept up over the turn too, 2026-12-22: the bars are this universe's own, not a dash.)
      assert.match(now.bars, /E [■·]{5} P [■·]{5} F [■·]{5}$/, now.bars);
      assert.equal(state.cosmos.n, n, `the bars are of the universe there is (cycle ${n}, ${now.bars})`);
      assert.ok(!/—/.test(`${now.lines.galaxy}${now.where}`), `never a bare dash (${now.lines.galaxy} | ${now.where})`);
      if (!K.measuresAt(f).age) assert.ok(!/YEARS IN/.test(now.lines.galaxy), `no years where the universe has none (${now.lines.galaxy}, ${f})`);
      // (The same readings at the sun it landed by.)
      const bySun = R.whereLine(now.meters.map((r) => (r.id === 'scale' ? { ...r, value: 2 } : r)), f) ?? '';
      if (/UNLIT/.test(now.lines.galaxy)) assert.ok(!/NEAREST SUN|SUNS? WITHIN|CHARTED/.test(bySun), `no suns counted before they light (${bySun})`);
      else if (/NEAREST SUN/.test(bySun)) counted += 1;
      // 5. Two paces, named.
      if (!K.measuresAt(f).rate) assert.equal(now.pace, '1 S = —');
      else assert.match(now.pace, f >= C.STILL_FROM ? /^ITS WORLDS 1 S = 1 DAY · THE UNIVERSE TIME STOPPED · NO YEARS LEFT TO COUNT$/ : /^ITS WORLDS 1 S = 1 DAY · THE UNIVERSE 1 S = (?:< )?[\d.]+ [A-Z ]+$/, `both paces, each named (${now.pace})`);
    }
}
assert.ok(years > 20 && counted > 0, `and years were said on the way, and suns once lit (${years}, ${counted})`);
// WHOLE (W) opened in there before the turn and shut after it: that galaxy is gone, and nothing of it is said.
{
  OUTS.whyGone = whyGone;
  at(0.4);
  const state = fresh();
  D.dive(state, dots(state, 0.4, { kind: 'spiral' }), values, env);
  for (let k = 0; k < 200 && state.rung !== 'galaxy'; k += 1) V.step(state, values, env);
  const whole = () => {
    V.action(state, 'survey', values, env);
    for (let k = 0; k < 240; k += 1) {
      clock += 16;
      V.step(state, values, env);
    }
  };
  whole();
  assert.equal(V.meters(state, values, env).find((r) => r.id === 'survey')?.value, 1, 'WHOLE is up');
  at(0.3, N0 + 1);
  whole();
  const { galaxy } = R.galaxyLines(V.meters(state, values, env), C.cycleAt(clock, MINUTES));
  assert.ok(state.rung === 'cosmos' && galaxy === null, `WHOLE over the turn: out on the web, and no galaxy is named (${galaxy})`);
  OUTS.whyGone = () => null;
}
// Sent on and back by hand, to the end of the stillness: held with the universe's age.
{
  at(0.4);
  const state = fresh();
  D.dive(state, dots(state, 0.4, { kind: 'spiral' }), values, env);
  for (let k = 0; k < 200 && state.rung !== 'galaxy'; k += 1) D.omegaEngine.step(state, values, env);
  const real = clock;
  let said = 0;
  for (const f of [0.6, 0.84, 0.86, 0.9, 0.915, 0.95, 0.7, 0.45, 0.3]) {
    state.cosmos.root.sandbox.clock = { ...B.SHARED, own: true, anchorReal: real, anchorSim: C.CYCLE_EPOCH + (N0 + f) * LENGTH, speed: 1, paused: true };
    state.phase.life.fate[2] = Infinity; // (Never taken: it is the years that are asked about.)
    rephased(state);
    const meters = D.omegaEngine.meters(state, values, env);
    young(R.galaxyLines(meters, { n: N0, f }).galaxy, f, `sent to ${f} by hand`);
    if (!K.measuresAt(f).age) assert.ok(!/YEARS IN/.test(R.galaxyLines(meters, { n: N0, f }).galaxy), `no years where the universe has none (${f})`);
    const own = meters.find((r) => r.id === 'galaxy-years').value;
    assert.ok(own <= K.yearsAt(f) + 1, `its years (${own}) are no more than the universe's (${K.yearsAt(f)}) at ${f}`);
    said += own > 0 ? 1 : 0;
  }
  assert.ok(said >= 6, `its years were read (${said})`);
}
// 5. On the web: the years stop once, where the age does.
for (const f of MOMENTS) assert.equal(/NO YEARS LEFT TO COUNT/.test(R.paceLine(f, false, null, B.cosmosRate(B.SHARED, C.CYCLE_EPOCH + (N0 + f) * LENGTH, MINUTES))), f >= C.STILL_FROM && f < K.MEASURED.goneFrom, `NO YEARS LEFT TO COUNT at ${f}`);

/* 6. The key's MOST, counted. */
{
  const count = [0, 0, 0];
  for (let n = 400; n < 420; n += 1) {
    const { kind } = P.placesOf(RAILS.makeCycle(0, n, { detail: 'low' }));
    const own = [0, 0, 0];
    for (const k of kind) own[k] += 1;
    own.forEach((v, k) => (count[k] += v));
    assert.equal(own.indexOf(Math.max(...own)), 0, `cycle ${n}: dwarfs are the most (${own.join(', ')})`);
  }
  // The colours: no row for what no galaxy comes to, and the last is one some do.
  let least = 1;
  for (let n = 400; n < 420; n += 1) {
    const cycle = RAILS.makeCycle(0, n, { detail: 'low' });
    for (const f of [0.55, 0.7, 0.8, 0.84]) {
      const rails = RAILS.stateAt(cycle, f);
      for (let i = 0; i < cycle.matter.n; i += 1) if (rails.matterIn[i] !== 1) least = Math.min(least, rails.potential[i]);
    }
  }
  assert.ok(least >= LEAST_LEFT && least < 0.2, `the least any galaxy has left is ${least.toFixed(3)}`);
  assert.deepEqual(colourRows(S.RAMP).map((row) => row.ink), S.RAMP.filter((stop) => stop.p >= least - 0.01).map((stop) => stop.name), 'a row for every colour a galaxy comes to, and no other');
  assert.equal(colourRows(S.RAMP).at(-1).word, FATE.stageWord('spent'), "the key's last colour is called what the hover calls such a galaxy");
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
