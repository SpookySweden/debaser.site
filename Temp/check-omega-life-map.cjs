#!/usr/bin/env node
/*
 * LIFE OVER THE WHOLE MAP (`?life=1`; app/lib/life/galaxies.ts, cyclical/life-map.ts), in plain node on OMEGA's own engine.
 *   node Temp/check-omega-life-map.cjs [--only 1,2] [--plants]
 *   1 the law against galaxies it was not counted from, each worked out world by world   2 the map's counts: none before a galaxy lights, more as they light, none once they are taken   3 off: no word, no cell   4 on: only living galaxies are marked, the key puts the marks away   5 the hover and the corner say what the map shows
 */
const { spawn } = require('node:child_process');
const { story } = require('./THE-DEVICE/bench.cjs');
const [LAW, MAP] = ['life/galaxies.ts', 'cyclical/life-map.ts'];
const PLANTS = {
  'a giant taken for a dwarf': [1, LAW, 'const law = LAW.green[kind];', "const law = LAW.green[kind === 'giant' ? 'dwarf' : kind];"],
  'life by the age of all things': [1, LAW, 'const at = years / 1e9;', 'const at = years / 4e9;'],
  'green before it lights': [2, MAP, 'const alight = f >= lives.starts[i] && ', 'const alight = '],
  'green in what was swallowed': [2, MAP, ' && f < lives.end[i] && matterIn[i] !== 1', ''],
  'marks on the silent': [4, MAP, '    if (much < 0.5) return;\n', '    if (much < 0) return;\n'],
  'rich and poor alike': [4, MAP, 'markOf(round[y * w + x] / average)', 'MAP_LIFE.full'],
  'life seen in the dark of a hole': [4, MAP, 'hole.r * MAP_LIFE.dark)', '0)'],
  'marks that stay': [4, MAP, 'if (!LIFE.on || !marks) return;', 'if (!LIFE.on) return;'],
  'the hover by another moment': [5, MAP, '`ABOUT ${roundly(green)} GREEN WORLDS`', '`ABOUT ${roundly(green * 2)} GREEN WORLDS`'],
};
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);
if (process.argv.includes('--plants')) {
  const todo = Object.keys(PLANTS), all = todo.length;
  let caught = 0;
  const one = async () => { for (let name = todo.shift(); name !== undefined; name = todo.shift()) {
    const claim = String(PLANTS[name][0]);
    const said = await new Promise((done) => { const run = spawn(process.execPath, [__filename, '--only', claim], { env: { ...process.env, LIFE_PLANT: name } }); let text = ''; for (const s of [run.stdout, run.stderr]) s.on('data', (d) => (text += d)); run.on('exit', (code) => done({ code, text })); });
    const red = said.text.split('\n').find((line) => line.startsWith(`FAIL ${claim}.`)), yes = said.code === 1 && red !== undefined;
    caught += yes ? 1 : 0;
    console.log(`${yes ? 'seen red' : 'NOT SEEN'}: ${name} | ${red ?? said.text.slice(-300)}`);
  } };
  Promise.all([one(), one(), one()]).then(() => { console.log(`life on the map: ${caught} of ${all} faults seen`); process.exit(caught === all ? 0 : 1); });
  return;
}
const only = arg('--only')?.split(',').map(Number), plant = process.env.LIFE_PLANT === undefined ? null : [PLANTS[process.env.LIFE_PLANT].slice(1)];
let [bad, claims, claim] = [0, 0, 0];
const ok = (yes, what) => { claims += 1; if (!yes) bad += 1; console.log(`${yes ? 'ok  ' : 'FAIL'} ${claim}. ${what}`); };
const asked = (n) => { claim = n; return only === undefined || only.includes(n); };
const [w, h, N] = [400, 225, 420];
const s = story({ plant, w, h, N });
const [GA, LM, SW, C, O, G, BH, B, LY, P, H, F, W, SN, SF, S] = ['../life/galaxies', 'cyclical/life-map', 'cyclical/life-switch', 'cyclical/cosmology', 'cyclical/dive', 'cyclical/galaxies', 'cyclical/book-held', 'cyclical/book', 'starfieldplus/layers', 'starfieldplus/terrain/planet', 'cyclical/home-arrival', 'cyclical/fate', '../life/worlds', 'starfieldplus/sun-now', 'cyclical/sun-fate', 'cyclical/sim'].map((name) => s.lib(`${name}.ts`));
const say = (state, word) => s.E.action(state, word, s.values, s.env);
const kindOfIn = (state, dot) => G.specOfDot(state.cosmos.cycle, state.cosmos.cycle.matter, dot, G.galaxySeed(0, N, state.cosmos.cycle.matter, dot)).kind;
const q = (list, share) => [...list].sort((a, b) => a - b)[Math.floor(list.length * share)];
const of = (meters, id) => meters.find((each) => each.id === id)?.value;

if (asked(1)) {
  const state = s.begin(0.4), { cosmos } = state, { cycle } = cosmos, off = { all: [] }, MANY = 30;
  for (let i = 0; i < MANY; i += 1) {
    const dot = Math.floor(((i + 0.5) / MANY) * cycle.matter.n), life = O.lifeOf(cosmos, dot), fate = life?.fate ? F.fateOf(life.fate) : null, seed = G.galaxySeed(cosmos.u, cosmos.n, cycle.matter, dot);
    if (fate === null || !(fate.ignite < 0.6)) continue;
    const spec = G.specOfDot(cycle, cycle.matter, dot, seed);
    G.rememberGalaxy(seed, spec);
    const made = G.enterGalaxy(seed), book = B.bookOf(BH.bookInput(made.systems, made.portrait.field, seed, fate)), greens = [];
    for (const sys of LY.bodiesOf(made.systems)) for (const body of sys.bodies) {
      if (body.moon !== -1 || body.planet < 0 || !sys.suns[0]) continue;
      const first = P.worldBasics(body, sys.suns[0]), k = body.system, born = book.born[k] ?? -1, dies = book.dies[k];
      const one = W.livingWorld({ id: body.id, system: k, planet: body.planet, kind: first.kind, seed: first.seed, water: first.water, air: first.thick, living: H.LIVING[first.kind] ?? 0, light: 1, moons: 0, suns: 1, litAt: born < 0 ? null : C.yearsAt(born / B.STEPS), outAt: born < 0 || book.end[k] === SF.END.outlives ? null : C.yearsAt(Math.max(born, dies - SN.swellsFor(dies - born, book.mass[k] >= B.HEAVY * 1000)) / B.STEPS) });
      if (one.greenAt !== null) greens.push(one);
    }
    G.leaveGalaxy(seed);
    for (const years of [1e9, 3e9, 8e9, 16e9]) {
      const then = C.yearsAt(fate.ignite) + years;
      if (then >= C.yearsAt(Math.min(fate.swallow, 0.85))) continue;
      const is = greens.filter((each) => W.stageOf(each, then) === 'GREEN').length, said = GA.greenAbout(spec.kind, years);
      if (is > 15) { const by = Math.abs(said - is) / is; off.all.push(by); (off[spec.kind] ??= []).push(by); }
    }
  }
  const kinds = Object.keys(off).filter((kind) => kind !== 'all');
  ok(off.all.length > 30 && q(off.all, 0.5) < 0.2 && q(off.all, 0.9) < 0.5 && kinds.every((kind) => q(off[kind], 0.5) < 0.3), `said about galaxies of universe ${N}, which it was not counted from: off by ${(q(off.all, 0.5) * 100).toFixed(0)} in 100 in the middle, ${(q(off.all, 0.9) * 100).toFixed(0)} at nine in ten (${kinds.map((kind) => `${kind} ${(q(off[kind], 0.5) * 100).toFixed(0)}`).join(', ')}; ${off.all.length} moments)`);
  ok(['dwarf', 'spiral', 'giant'].every((kind) => GA.LAW.green[kind].length === GA.LAW.since.length && GA.greenAbout(kind, 0) === 0 && GA.greenAbout(kind, -1e9) === 0), 'of every kind a number for every moment, and none before it lights');
}
if (asked(2)) {
  const at = (f) => { const state = s.begin(f, N); say(state, SW.LIFE_SAYS.marked); s.step(state, 1, 0.001); const m = LM.lifeMapReadings(state.cosmos); return { alight: of(m, 'life-map-alight'), living: of(m, 'life-map-living'), worlds: of(m, 'life-map-worlds'), state }; };
  const f = (years) => C.fOfYears(years), [dark, first, early, grown, late] = [f(5e7), f(1.5e8), f(6e8), 0.4, 0.84].map(at);
  ok(dark.alight === 0 && dark.worlds === 0, 'fifty million years in no galaxy is alight, and nothing lives');
  ok(first.alight > 0 && first.living < early.living && early.living < grown.living && early.worlds < grown.worlds && grown.living <= grown.alight, `life spreads as they light: in ${first.living} galaxies of ${first.alight} at 150 million years, ${early.living} of ${early.alight} at 600, ${grown.living} of ${grown.alight} at minute 4, about ${GA.roundly(grown.worlds)} worlds`);
  ok(late.living < grown.living * 0.5, `and goes with them: ${late.living} left at minute 8.4`);
  const { state } = grown, { rails, cycle } = state.cosmos;
  let wrong = 0;
  for (let i = 0; i < cycle.matter.n; i += 97) { const line = S.galaxyLine(state.cosmos, i), life = O.lifeOf(state.cosmos, i), fate = F.fateOf(life.fate), alight = rails.f >= fate.ignite && rails.f < fate.swallow && rails.matterIn[i] !== 1; if (alight !== /GREEN WORLDS|NO WORLD GREEN YET/.test(line)) wrong += 1; }
  ok(wrong === 0, `every galaxy's hover speaks of life while it is alight, and only then (${wrong} wrong of ${Math.ceil(cycle.matter.n / 97)})`);
}
if (asked(3)) { SW.LIFE.on = false; const state = s.begin(0.4); const px = s.draw(state); ok(SW.LIFE.on === false && LM.lifeMapReadings(state.cosmos).length === 0 && !/GREEN WORLDS/.test(S.galaxyLine(state.cosmos, 50)) && px.length === w * h, 'nobody asks: no count, and no galaxy says a word of it'); }
if (asked(4)) {
  const state = s.begin(C.fOfYears(2e9)), plain = s.draw(state);
  const over = (marks) => { const px = plain.slice(); LM.drawLifeMap(state.cosmos, marks, px, s.palette, s.env); return px; };
  say(state, SW.LIFE_SAYS.marked);
  const on = over(true), off = over(false), living = new Set(), dark = new Set();
  const years = C.yearsAt(state.cosmos.rails.f), { cycle } = state.cosmos, kindOf = (dot) => G.specOfDot(cycle, cycle.matter, dot, G.galaxySeed(0, N, cycle.matter, dot)).kind;
  S.eachGalaxySeen(state.cosmos, s.env, (dot, x, y) => { const px = Math.round(x), py = Math.round(y), inside = (cx, cy) => cx >= 0 && cy >= 0 && cx < w && cy < h; const fate = F.fateOf(O.lifeOf(state.cosmos, dot).fate); if (fate.ignite < 0.85 && state.cosmos.rails.f < fate.swallow && GA.greenAbout(kindOf(dot), years - C.yearsAt(fate.ignite)) >= 0.5) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { if (inside(px + dx, py + dy)) living.add((py + dy) * w + px + dx); } else if (inside(px, py)) dark.add(py * w + px); });
  const changed = on.reduce((list, c, i) => (c !== plain[i] ? [...list, i] : list), []);
  ok(changed.length > 50 && changed.every((i) => living.has(i)), `${changed.length} cells are marked, every one at a galaxy with green worlds (${changed.filter((i) => !living.has(i)).length} astray; ${dark.size} cells hold one without)`);
  // A full map: how strongly each living galaxy's own cell was changed, against how much lives round it.
  const full = s.begin(0.4), bare = s.draw(full), rich = bare.slice(), pal = { ...s.palette };
  say(full, SW.LIFE_SAYS.marked);
  LM.drawLifeMap(full.cosmos, true, rich, pal, s.env);
  const near = new Float32Array(w * h), ours = [], green = (dot) => GA.greenAbout(kindOfIn(full, dot), C.yearsAt(full.cosmos.rails.f) - C.yearsAt(F.fateOf(O.lifeOf(full.cosmos, dot).fate).ignite));
  S.eachGalaxySeen(full.cosmos, s.env, (dot, x, y) => { const px = Math.round(x), py = Math.round(y), fate = F.fateOf(O.lifeOf(full.cosmos, dot).fate); if (px < 0 || py < 0 || px >= w || py >= h || !(fate.ignite < full.cosmos.rails.f) || full.cosmos.rails.f >= fate.swallow) return; const much = green(dot); near[py * w + px] += much; ours.push(py * w + px); });
  const about = (i) => { const [cx, cy] = [i % w, Math.floor(i / w)]; let sum = 0; for (let y = Math.max(0, cy - 5); y <= Math.min(h - 1, cy + 5); y += 1) for (let x = Math.max(0, cx - 5); x <= Math.min(w - 1, cx + 5); x += 1) sum += near[y * w + x]; return sum; };
  const cellsOf = [...new Set(ours)].map((i) => ({ i, much: about(i), marked: rich[i] !== bare[i] })).sort((p, q) => p.much - q.much), tenth = Math.floor(cellsOf.length / 10), share = (list) => list.filter((one) => one.marked).length / list.length;
  const [poor, best, all] = [share(cellsOf.slice(0, tenth)), share(cellsOf.slice(-tenth)), share(cellsOf)];
  ok(poor === 0 && best > 0.95 && all < 0.75, `on a full map the mark says where life is rich: of the tenth of galaxies with least round them ${(poor * 100).toFixed(0)} in 100 are marked, of the richest tenth ${(best * 100).toFixed(0)}, of all ${(all * 100).toFixed(0)}`);
  // Minute 6: great holes, and galaxies falling into them.
  const late = s.begin(0.6), sky = s.draw(late), lit = sky.slice();
  say(late, SW.LIFE_SAYS.marked);
  LM.drawLifeMap(late.cosmos, true, lit, s.palette, s.env);
  const holes = S.holesShown(late.cosmos, s.env).filter((hole) => hole.r > 1), within = lit.reduce((n, c, i) => n + (c !== sky[i] && holes.some((hole) => Math.hypot((i % w) - hole.x, Math.floor(i / w) - hole.y) < hole.r) ? 1 : 0), 0);
  ok(holes.length > 3 && within === 0, `no mark in the dark of a black hole (${within} cells in ${holes.length} holes at minute 6)`);
  ok(off.every((c, i) => c === plain[i]), 'the key puts them away: the map of today');
}
if (asked(5)) {
  const state = s.begin(0.4);
  say(state, SW.LIFE_SAYS.marked);
  s.step(state, 1, 0.001);
  const { cycle, rails } = state.cosmos;
  let [seen, wrong] = [0, 0];
  for (let i = 0; i < cycle.matter.n; i += 211) { const said = /ABOUT ([\d,]+) GREEN WORLDS/.exec(S.galaxyLine(state.cosmos, i)); if (said === null) continue; seen += 1; const fate = F.fateOf(O.lifeOf(state.cosmos, i).fate), seed = G.galaxySeed(0, N, cycle.matter, i), kind = G.specOfDot(cycle, cycle.matter, i, seed).kind; if (said[1] !== GA.roundly(GA.greenAbout(kind, C.yearsAt(rails.f) - C.yearsAt(fate.ignite)))) wrong += 1; }
  const line = SW.lifeWords(s.E.meters(state, s.values, s.env));
  ok(seen > 15 && wrong === 0 && /^LIFE: IN [\d,]+ OF [\d,]+ GALAXIES ALIGHT · ABOUT [\d,]+ GREEN WORLDS$/.test(line ?? ''), `${seen} galaxies asked, each says its own number (${wrong} wrong); the corner: ${line}`);
}
console.log(`LIFE ON THE MAP: ${claims - bad} of ${claims} claims hold`);
process.exit(bad === 0 ? 0 : 1);
