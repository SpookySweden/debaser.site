/*
 * CYCLICAL OMEGA's block at rest on a turned cut (`cyclical/block-cut.ts`, `block-slice.ts`): the cut is a map of its own. In plain node:
 *  1. who: the map's galaxies on it keep their numbers, seeds, kinds and lives; every other has its own seed, life and kind, the same from every cut
 *     it is on; HOME's numbers are given to nobody; each stands where the block has it, as high over the map as it is off the cut;
 *     the holes on it are there, those off it are not; making it changes nothing of the map's own;
 *  2. look: threads are laid on it, in the map's own dust-light; its meters are the universe's; filled again a little later, each keeps its number;
 *  3. in: a roll goes into the very galaxy pointed at, one of the map's or one that is not, and its neighbours are the cut's; W shows the
 *     whole and goes back in; out, and home, the universe is its own again;
 *  4. hand: pulled, the cut slides along the block and stays as far turned; a click is no pull; turned again from inside a galaxy that is not
 *     the map's, one is out of it; W from a cut goes back to where one was before the whole came up;
 *  round: looked at from any side (`Look.b`): where each thing stands is where our own few sums have it, the boxes leave out nothing, once round is where one began,
 *     a hair's turn moves nothing by a cell, there is no edge and no gap however far round, and nothing tips over sideways;
 *  5. end: at POINT B a cut left standing gives the universe back, the black is black and the crunch the map's own; another DETAIL starts afresh.
 *   --only who,in    --plants    --plant <name>: holes, home, seed, flat, meters, stays, wrong, back, dust, life, line, boxes, strip, beside, blink, rolls, wraps, across, slab, whole
 */
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { block, sky } = require('./BLOCK/run.cjs');

/** Faults only seen with the room over the cut (`--room`). */
const ROOMED = ['mute'];
const CAUGHT_BY = { rolls: 'round', wraps: 'round', across: 'round', slab: 'round', whole: 'round', mute: 'hand', holes: 'who', home: 'who', seed: 'who', life: 'who', flat: 'who', line: 'who', meters: 'look', boxes: 'room', strip: 'room', blink: 'blink', dust: 'look', wrong: 'hand', beside: 'hand', back: 'in', stays: 'end' };
const PLANTS = {
  // Gone round: the nod first and the way round after it (it tips over sideways); the universe's width still going round on the screen; no copies of it beside it; a box's half taken as if one looked at it from the front; a picture gone wholly round not the one one began with.
  rolls: ['block-room.ts', '      aside = qx * cb + qz * sb;\n      qz = qz * cb - qx * sb;', '      const nod = qz * c - qy * s;\n      aside = qx * cb + nod * sb;\n      qz = (nod * cb - qx * sb + qy * s) / c;'],
  wraps: ['block-room.ts', '    if (round) {\n      if (!(fx >= 0 && fx < wide0)) continue;', '    if (round) {\n      fx -= Math.floor(fx / wide) * wide;\n      if (!(fx >= 0 && fx < wide0)) continue;'],
  across: ['block-room.ts', 'out.push([j * H, k * D, i * W]);', 'i === 0 && out.push([j * H, k * D, i * W]);'],
  slab: ['block-room.ts', 'const [corner, foot] = round ? [half[2], half[1]] : [flat, flat];', 'const [corner, foot] = [flat, flat];'],
  whole: ['block-room.ts', 'Math.abs(near(b, 2 * Math.PI)) > 1e-9', 'b !== 0'],
  // The room over a cut at rest, and nothing under it answering.
  mute: ['block.ts', 'b.off > 0 && !(REST.room && b.cut !== null && !b.cut.leaving);', 'b.off > 0;'],
  // The cut's holes are the map's own; HOME's numbers given away; a newcomer's seed by its number; its life not its own; no heights; the cut's own meters; a galaxy that is not the map's stayed in; the universe not put back for the way home; no dust; a cut left standing at POINT B.
  holes: ['block-cut.ts', 'map.holes.map((hole) => ({ ...hole }))', '[...map.holes]'],
  home: ['block-cut.ts', 'if (isHomePatch(...highPatchOf(m.qx[i], m.qy[i]))) continue;', ''],
  seed: ['block-cut.ts', 'seeds[i] = cellSeed(map.u, map.n, cell);', 'seeds[i] = cellSeed(map.u, map.n, i);'],
  life: ['block-cut.ts', 'to.swallow[k] = galaxies.swallow[j];', 'to.swallow[k] = Math.max(0.6, galaxies.swallow[j]);'],
  // (`line`: the map's own on one straight line, seen from the side.)
  line: ['block-cut.ts', 'seatOn(c, s, turn, y, standOf(map.u, map.n, i)[0]);', 'seatOn(c, s, turn, y, 0);'],
  flat: ['block-cut.ts', 'lift[i] = web[i] = -galaxies.w[j];', 'lift[i] = web[i] = 0;'],
  // (`blink`: the block behind a cut only once it has come to rest.)
  blink: ['block.ts', 'if (part < 1 && charted(state)) under(', 'if (part <= 0 && b.cut?.leaving !== true && charted(state)) under('],
  // (`strip`: what lies beside the chart left as it was. `boxes`: a box's far corner not thought of.)
  strip: ['block-room.ts', 'pixels.fill(0, y * w, (y + 1) * w);', ''],
  boxes: ['block-room.ts', 'const corner = Math.hypot(sizeY, sizeZ) / 2 + 0.003;', 'const corner = 0;'],
  meters: ['block-cut.ts', 'Object.assign(cut.rails, { entropy, potentialLeft, frictionNow });', ''],
  dust: ['block-cut.ts', 'const grains = Math.min(goo.n, dust.count);', 'const grains = 0;'],
  // (`beside`: the chart's hand reaching into the strips.)
  beside: ['block.ts', 'return x < x0 || x >= x0 + bw || y < y0 || y >= y0 + bh;', 'return x0 > 1e9;'],
  wrong: ['block.ts', "if (state.rung !== 'cosmos' && state.dot >= 0 && map.cells[state.dot] >= 0) letGalaxyGo(state, values, env);", ''],
  back: ['block.ts', "Object.assign(cosmos, { cycle: first.cycle, rails: first.rails, gooCell: new Int32Array(first.cycle.goo.n) });", ''],
  stays: ['block.ts', "if (!turnable(f) && state.rung === 'cosmos' && !surveying(state)) {", 'if (f > 2) {'],
};
const opt = (name) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : null);
if (process.argv.includes('--plants')) {
  const { spawnSync } = require('node:child_process');
  let missed = 0;
  for (const [name, by] of Object.entries(CAUGHT_BY)) {
    const run = spawnSync(process.execPath, [__filename, '--only', by, '--plant', name, ...(ROOMED.includes(name) ? ['--room'] : [])], { encoding: 'utf8', maxBuffer: 1 << 26 });
    if (run.status !== 0) missed += 1;
    console.log(`${run.status === 0 ? 'caught    ' : 'NOT CAUGHT'} ${name}\n${run.stdout.split('\n').filter((line) => /^ {2}RED/.test(line)).slice(0, 2).join('\n')}${run.stderr.split('\n').filter((line) => /Error/.test(line)).slice(0, 2).join('\n')}`);
  }
  process.exit(missed === 0 ? 0 : 1);
}
const [only, plant] = [opt('only'), opt('plant')];
const e = block(
  plant === null
    ? null
    : (file, source) => {
        const [name, from, to] = PLANTS[plant];
        if (path.basename(file) !== name) return source;
        assert.equal(source.split(from).length, 2, `the plant "${plant}" still has its line`);
        return source.replace(from, () => to);
      },
);
const { B, F, L, R, C, S, V, BLOCK } = e;
// (LETTING GO CHANGES NOTHING: on the page the room is drawn over the cut, `check-omega-block.cjs`, rest. What is asked here is the cut itself; with `--room` what the hand does is asked with the room over it.)
B.REST.room = process.argv.includes('--room');
/** Whether it stands on a cut that is a map (under the room, or drawn itself). */
const stands = (b) => b.cut !== null && !b.cut.leaving && (B.REST.room ? b.off >= 1 : b.off <= 0);
const { W, H } = R;
const G = e.lib('cyclical/galaxies.ts');
const P = e.lib('cyclical/places.ts');
const LIFT = e.lib('cyclical/lift.ts');
const SL = e.lib('cyclical/block-slice.ts');
let claims = 0;
const wrong = [];
const ok = (told, words) => {
  claims += 1;
  console.log(`  ${told ? 'ok  ' : 'RED '} ${words}`);
  if (!told) wrong.push(words);
};
const part = (name, run) => {
  if (only !== null && !only.split(',').includes(name)) return;
  const from = Date.now();
  run();
  console.log(`  (${name}: ${((Date.now() - from) / 1000).toFixed(1)} s)`);
};
const off = (a, b) => {
  let n = 0;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1;
  return n;
};
const near = (d, span) => d - span * Math.round(d / span);

/** A sky at rest on a cut turned about `angle` degrees. */
function onCut(angle = 45, options = {}) {
  const run = sky(e, { n: 463, ...options });
  run.step(2);
  run.act(BLOCK.on);
  run.step(100);
  run.b = B.blockOf(run.state);
  if (options.middle !== undefined) {
    const { root } = run.state.cosmos;
    root.cam = { ...root.cam, y: options.middle };
    root.camTo = { ...root.cam };
    run.step(1, 0);
  }
  run.turnTo = (by) => {
    const from = run.b.angle;
    run.act(BLOCK.turn);
    for (let k = 0; k < 2000 && Math.abs(run.b.angle - from) < by - 3; k += 1) run.step(1, 0);
    run.act(BLOCK.turnStop);
    for (let k = 0; k < 300 && !stands(run.b); k += 1) run.step(1, 0);
  };
  run.turnTo(angle);
  assert.ok(stands(run.b), 'at rest on a cut');
  return run;
}
/** Every typed array of a cycle, copied. */
function arraysIn(thing, at = '', out = new Map()) {
  for (const [key, value] of Object.entries(thing)) {
    if (ArrayBuffer.isView(value)) out.set(`${at}${key}`, value.slice());
    else if (value !== null && typeof value === 'object') arraysIn(value, `${at}${key}.`, out);
  }
  return out;
}
const same = (a, b) => a.size === b.size && [...a].every(([key, one]) => Buffer.compare(Buffer.from(one.buffer, one.byteOffset, one.byteLength), Buffer.from(b.get(key).buffer, b.get(key).byteOffset, b.get(key).byteLength)) === 0);

/* ---------------------------------------------------------------- 1. who is on it */
part('who', () => {
  const plain = sky(e, { n: 463 });
  plain.step(2);
  const before = arraysIn(plain.state.cosmos.cycle);
  const beforeHoles = JSON.stringify(plain.state.cosmos.cycle.holes);
  const seen = new Map();
  for (const angle of [8, 45, 90]) {
    const run = onCut(angle);
    const { cosmos } = run.state;
    const { cycle, rails } = cosmos;
    const { first, map } = run.b.cut;
    ok(same(before, arraysIn(first.cycle)) && beforeHoles === JSON.stringify(first.cycle.holes), `turned ${run.b.angle.toFixed(0)}: nothing of the map's own is changed (${before.size} arrays and its holes)`);
    const [traits, was] = [S.traitsOf(cycle), S.traitsOf(first.cycle)];
    const [places, wasPlaces] = [P.placesOf(cycle), P.placesOf(first.cycle)];
    const { lift } = LIFT.liftsOf(cycle);
    const life = L.makeLife(R.makeCycle(0, 463));
    const at = new Map([...life.cell.subarray(0, life.count)].map((cell, i) => [cell, i]));
    let [own, others, changed, homes, twins, lives, far, high, off] = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    const seeds = new Set();
    const a = (run.b.angle * Math.PI) / 180;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const now = L.placesAt(life, rails.f);
    const where = new Map([...now.cell].map((cell, i) => [cell, i]));
    for (let i = 0; i < cycle.matter.n; i += 1) {
      if (rails.matterIn[i] === 1) continue;
      const patch = R.patchAt(cycle.matter.qx[i], cycle.matter.qy[i]);
      const seed = G.galaxySeed(0, 463, cycle.matter, i);
      if (map.cells[i] < 0) {
        own += 1;
        if (cycle.by[i] === 1 || cycle.swallow[i] - rails.t > R.FALL) {
          const [depth] = L.standOf(0, 463, i);
          SL.seatOn(c, s, { a, y: run.b.middle.y, z: run.b.middle.z }, first.rails.matterY[i], depth);
          off = Math.max(off, Math.hypot(near(rails.matterX[i] - first.rails.matterX[i], W), near(rails.matterY[i] - (H / 2 + SL.VW[0]), H)), Math.abs(lift[i] + SL.VW[1]));
        }
        if (seed !== G.galaxySeed(0, 463, first.cycle.matter, i) || traits[i] !== was[i] || places.kind[patch] !== wasPlaces.kind[patch] || cycle.swallow[i] !== first.cycle.swallow[i] || cycle.ignite[i] !== first.cycle.ignite[i]) changed += 1;
        continue;
      }
      others += 1;
      const cell = map.cells[i];
      if (wasPlaces.home[patch] === 1) homes += 1;
      if (seeds.has(seed)) twins += 1;
      seeds.add(seed);
      const j = at.get(cell);
      if (Math.abs(cycle.swallow[i] - life.swallow[j]) > 1e-7 || Math.abs(cycle.tau[i] - life.tau[j]) > 1e-7 || places.kind[patch] !== life.kind[j] || (seen.has(cell) && seen.get(cell) !== `${seed} ${traits[i]}`)) lives += 1;
      seen.set(cell, `${seed} ${traits[i]}`);
      const k = where.get(cell);
      // (One falling into its hole falls by the map's rails: nearly where the block has it.)
      if (cycle.by[i] === 0 && cycle.swallow[i] - rails.t < R.FALL) continue;
      SL.seatOn(c, s, { a, y: run.b.middle.y, z: run.b.middle.z }, now.y[k], now.z[k]);
      // (A cell of a 384-wide chart is 0.0026.)
      far = Math.max(far, Math.hypot(near(rails.matterX[i] - now.x[k], W), near(rails.matterY[i] - (H / 2 + SL.VW[0]), H)));
      high = Math.max(high, Math.abs(lift[i] + SL.VW[1]));
    }
    ok(own > 300 && changed === 0, `${own} of the map's own are on it, each with its number, seed, look and life (${changed} changed)`);
    ok(others > 5000 && twins === 0 && lives === 0, `${others} that are not: each a seed of its own, and the same galaxy from every cut (${twins} twins, ${lives} changed)`);
    ok(far < 0.0005 && high < 0.0005, `each is where the block has it, and as high as it is off the cut (at most ${far.toExponential(1)} and ${high.toExponential(1)} of the width away)`);
    ok(off < 0.0005, `and the map's own each where they truly stand, their small depth and all (at most ${off.toExponential(1)} of the width away)`);
    const shown = [...rails.holeMass].filter((mass) => mass > 0).length;
    ok(shown > 0 && shown < first.cycle.holes.length + 4 && cycle.holes.length === life.holes.length, `${shown} holes stand on it, of ${cycle.holes.length} there are`);
  }

  // (HOME is in the middle, so on every cut above. One turned about a line far from it misses it.)
  {
    // (With HOME switched on: it may be off on the site, `home-switch.ts`, and then no number is HOME's.)
    const { HOME } = e.lib('cyclical/home-switch.ts');
    const was = HOME.on;
    HOME.on = true;
    const run = onCut(80, { middle: 0.44, n: 461 });
    const { cycle, rails } = run.state.cosmos;
    const { home } = P.placesOf(run.b.cut.first.cycle);
    let [given, there] = [0, 0];
    for (let i = 0; i < cycle.matter.n; i += 1) if (home[R.patchAt(cycle.matter.qx[i], cycle.matter.qy[i])] === 1) {
      if (run.b.cut.map.cells[i] >= 0) given += 1;
      else if (rails.matterIn[i] !== 1) there += 1;
    }
    const full = [...run.b.cut.map.cells].filter((cell) => cell >= 0).length;
    ok(home.includes(1) && given === 0 && there === 0, `on a cut that misses HOME, none of the ${full} newcomers has a number of HOME's (${given})`);
    // As full as a cut can be: more newcomers than there are numbers for is the hard case.
    const { slots, free } = run.b.cut.map;
    ok(slots.size === Math.min(slots.size + free.length, run.b.cut.map.slice.galaxies.count), `${slots.size} of ${run.b.cut.map.slice.galaxies.count} there are on it have one (${free.length} numbers left)`);
    const few = e.lib('cyclical/block-cut.ts');
    const crowd = { ...run.b.cut.map.slice, galaxies: Object.fromEntries(Object.entries(run.b.cut.map.slice.galaxies).map(([key, value]) => (ArrayBuffer.isView(value) ? [key, Object.assign(new value.constructor(value.length * 2), {})] : [key, value * 2]))) };
    for (const [key, value] of Object.entries(run.b.cut.map.slice.galaxies)) if (ArrayBuffer.isView(value)) {
      crowd.galaxies[key].set(value);
      crowd.galaxies[key].set(key === 'cell' ? value.map((cell) => cell + 1000000) : value, value.length);
    }
    const over = few.makeCut(run.b.cut.first, crowd);
    let taken = 0;
    for (let i = 0; i < cycle.matter.n; i += 1) if (over.cells[i] >= 0 && home[R.patchAt(cycle.matter.qx[i], cycle.matter.qy[i])] === 1) taken += 1;
    ok(taken === 0 && over.free.length === 0, `nor with twice as many as there are numbers for (${taken} of HOME's given)`);
    HOME.on = was;
  }
});

/* ---------------------------------------------------------------- 2. how it looks */
part('look', () => {
  const run = onCut(45);
  run.step(40, 0);
  const D = e.lib('cyclical/darkmatter.ts');
  run.draw();
  const { cosmos } = run.state;
  const threads = D.DREW.specks;
  const plain = sky(e, { n: 463, engine: V.surveyEngine });
  plain.step(2);
  plain.act('survey');
  plain.step(140);
  plain.draw();
  ok(threads > D.DREW.specks * 0.5, `threads are laid on it (${threads} specks of light, ${D.DREW.specks} on the map)`);
  const { first, map } = run.b.cut;
  ok(Math.abs(cosmos.rails.entropy - first.rails.entropy) < 1e-9 && Math.abs(cosmos.rails.potentialLeft - first.rails.potentialLeft) < 1e-9 && first.rails.entropy > 0.01, `its meters are the universe's (entropy ${cosmos.rails.entropy.toFixed(4)}, the map's ${first.rails.entropy.toFixed(4)})`);
  // A little later: filled again, in place.
  const numbers = new Map(map.slots);
  const { cycle } = cosmos;
  const before = run.draw();
  run.at(0.4531);
  run.step(6, 0);
  let kept = 0;
  let moved = 0;
  for (const [cell, i] of map.slots) if (numbers.has(cell)) {
    kept += 1;
    if (numbers.get(cell) !== i) moved += 1;
  }
  const after = run.draw();
  const lit = before.reduce((n, p) => n + (p !== 0 ? 1 : 0), 0);
  ok(cosmos.cycle === cycle && run.b.cut.fresh > 0.4505, `a little later it is filled again (at ${run.b.cut.fresh.toFixed(4)})`);
  ok(moved === 0 && kept > numbers.size * 0.95, `each galaxy keeps its number (${moved} of ${kept} moved; ${numbers.size - kept} gone)`);
  ok(off(before, after) < lit * 0.6, `and the picture is the same one a little on (${off(before, after)} cells differ of ${lit} lit)`);
});

/* ---------------------------------------------------------------- gone round it */
part('round', () => {
  const M = e.lib('cyclical/block-room.ts');
  const { D } = e.lib('cyclical/block-fields.ts');
  const run = onCut(45);
  const { places, order, dust, spacing } = run.b.places;
  const cosmos = { ...run.state.cosmos, ...run.b.cut.first };
  const { env } = run;
  const box = V.fitBox(env.w, env.h, env.solids);
  const chart = { ...box, cells: Math.max(box.bw / W, box.bh / H) };
  const things = { cosmos, places, order, dust, spacing, f: 0, to: 1 };
  // (One long list, a copy: nothing kept of the one is used for the other.)
  const plain = { ...things, places: { ...places }, order: { luck: order.luck, from: null }, dust: { ...dust, order: { luck: dust.order.luck, from: null } } };
  const seen = (what, a, b, more = {}) => {
    const room = M.newRoom();
    M.paintRoom(room, what, { a: (a * Math.PI) / 180, b: (b * Math.PI) / 180, x: 0.5, y: 0.25, z: 0, thicker: 0, open: 1, moving: 1, rings: true, only: false, at: 0.6, ...more }, chart, e.palette, env);
    return room;
  };
  const lit = (room) => room.best.reduce((n, v) => n + (v > 0 ? 1 : 0), 0);
  const VIEWS = [[0, 30], [20, 75], [45, 90], [70, 200], [120, 320], [-35, -50, { x: 0.93, y: 0.02, z: 0.21 }], [10, 181, { x: 0.1, y: 0.4, z: -0.2, thicker: 0.05 }]];

  // 1. Where our own few sums have them. All that lies on the cut is at its whole light, and nothing is drawn together there: so their cells are all the cells of whole light, but for the map's own.
  const near = (v, span) => v - span * Math.round(v / span);
  const { ox, middle } = M.seatAt(cosmos, 0.5, 0.25, chart);
  const own = cosmos.cycle.matter.n;
  let [asked, missing, strange, most] = [0, 0, 0, 0];
  for (const [a, b] of VIEWS.filter((v) => v.length === 2)) {
    const room = seen({ ...things, dust: null }, a, b);
    const [ca, sa, cb, sb] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180), Math.cos((b * Math.PI) / 180), Math.sin((b * Math.PI) / 180)];
    const across = near(0.5 * chart.cells - ox - chart.bw / 2, W * chart.cells) + chart.bw / 2;
    const cells = new Map();
    for (let i = 0; i < places.count; i += 1) for (let j = -3; j <= 3; j += 1) for (let k = -6; k <= 6; k += 1) for (let l = -6; l <= 6; l += 1) {
      const [x, y, z] = [places.x[i] + 0.6 * places.moves.x[i] - 0.5 + j * W, places.y[i] + 0.6 * places.moves.y[i] - 0.25 + k * H, places.z[i] + 0.6 * places.moves.z[i] + l * D];
      // (First round the upright line, then the nod.)
      const [u, away] = [x * cb + z * sb, z * cb - x * sb];
      const [v, w] = [y * ca + away * sa, away * ca - y * sa];
      if (Math.abs(w) > places.full[i]) continue;
      const [fx, fy] = [chart.x0 + across + u * chart.cells, chart.y0 + middle + v * chart.cells];
      if (fx < 0 || fy < 0 || fx >= env.w || fy >= env.h) continue;
      // (At the very edge of a cell singles and doubles may fall on either side.)
      cells.set(Math.floor(fy) * env.w + Math.floor(fx), Math.min(fx % 1, 1 - (fx % 1), fy % 1, 1 - (fy % 1)) < 0.002);
    }
    asked += cells.size;
    for (const [cell, edge] of cells) if (room.best[cell] < 1 && !edge) missing += 1;
    let whole = 0;
    for (let cell = 0; cell < room.best.length; cell += 1) if (room.best[cell] >= 1 && !cells.has(cell)) whole += 1;
    strange = Math.max(strange, whole);
    most = Math.max(most, whole / cells.size);
  }
  ok(asked > 3000 && missing === 0, `from five sides every galaxy on the cut stands where our own sums have it (${missing} of ${asked} missing)`);
  ok(strange <= own && most < 0.5, `and no others are there but the map's own (at most ${strange}, of the map's ${own})`);

  // 2. Boxes, and one long list.
  let [worst, all] = [0, 0];
  for (const view of VIEWS) {
    const [a, b] = [seen(things, ...view), seen(plain, ...view)];
    worst += off(a.best, b.best);
    all += lit(a);
  }
  ok(worst === 0 && all > 100000, `from seven sides the boxes leave out nothing that shows (${worst} of ${all} lit cells differ)`);

  // 3. Once round, and a hair's turn. (A hair: what is aside by one half of the universe goes deep by a twentieth of a cell.)
  const still = seen(things, 30, 0);
  ok(off(still.ink, seen(things, 30, 360).ink) === 0 && off(still.ink, seen(things, 30, -720).ink) === 0, 'once round, or twice the other way, is where one began');
  const hair = seen(things, 30, 0.02);
  ok(off(still.best, hair.best) < lit(still) * 0.12 && off(still.best, seen(things, 30, 20).best) > lit(still) * 0.6, `a hair's turn moves next to nothing (${off(still.best, hair.best)} cells of ${lit(still)}; twenty degrees ${off(still.best, seen(things, 30, 20).best)})`);

  // 4. No edge and no gap: as much light in every upright strip and every level one, however far round.
  const parts = (room, level) => {
    const sums = new Float64Array(12);
    for (let y = 0; y < env.h; y += 1) for (let x = 0; x < env.w; x += 1) sums[Math.floor(((level ? y / env.h : x / env.w)) * 12)] += room.best[y * env.w + x];
    const mean = sums.reduce((n, v) => n + v, 0) / 12;
    return Math.min(...sums) / mean;
  };
  const before = lit(seen(things, 30, 0));
  for (const b of [15, 45, 90, 135, 180, 270]) {
    const room = seen(things, 30, b);
    const [upright, level] = [parts(room, false), parts(room, true)];
    ok(upright > 0.4 && level > 0.4 && lit(room) > before * 0.6 && lit(room) < before * 1.6, `${b} degrees round there is no edge and no gap (the darkest twelfth ${upright.toFixed(2)} and ${level.toFixed(2)} of the mean; ${lit(room)} cells lit, ${before} from the front)`);
  }
});

/* ---------------------------------------------------------------- the room is all there, however it is looked for */
part('room', () => {
  const M = e.lib('cyclical/block-room.ts');
  const run = onCut(45);
  const { places, order, dust, spacing } = run.b.places;
  const { first } = run.b.cut;
  const cosmos = { ...run.state.cosmos, ...first };
  const { env } = run;
  const box = V.fitBox(env.w, env.h, env.solids);
  const chart = { ...box, cells: Math.max(box.bw / W, box.bh / H) };
  // (In boxes as the helper sorts them, and as one long list: a copy of the arrays, so that nothing kept of the one is used for the other.)
  const plain = { ...dust, order: { luck: dust.order.luck, from: null } };
  let [worst, lit] = [0, 0];
  // (By the plain way, whose strengths are the same to the last digit. The kernel looks into the very same boxes: `check-omega-block.cjs`, let, has it beside the plain way.)
  const { TURNING } = e.lib('cyclical/block-turned.ts');
  TURNING.kernel = false;
  for (const [angle, y, z, thicker, moving, only] of [[0, 0.25, 0, 0, 0, false], [3, 0.25, 0, 0, 1, false], [31, 0.25, 0, 0, 1, false], [45, 0.1, 0.12, 0, 0, true], [90, 0.4, -0.2, 0, 1, false], [133, 0.25, 0.05, 0, 0, false], [215, 0.02, 0.24, 0.05, 1, false], [300, 0.31, 0, 0.2, 0, false]]) {
    const look = { a: (angle * Math.PI) / 180, x: 0.5, y, z, thicker, open: M.openWith(angle, 1 + (thicker * 11) / 0.23, z), moving, rings: true, only, at: 0.6 };
    const [a, b] = [M.newRoom(), M.newRoom()];
    M.paintRoom(a, { cosmos, places, order, dust, spacing, f: 0, to: 1 }, look, chart, e.palette, env);
    M.paintRoom(b, { cosmos, places: { ...places }, order: { luck: order.luck, from: null }, dust: plain, spacing, f: 0, to: 1 }, look, chart, e.palette, env);
    worst += off(a.best, b.best);
    lit += a.best.reduce((n, v) => n + (v > 0 ? 1 : 0), 0);
  }
  TURNING.kernel = true;
  ok(worst === 0 && lit > 100000, `at eight angles, places and depths the boxes leave out nothing that shows (${worst} of ${lit} lit cells differ)`);

  // The window filled to every edge, at any shape of it, while it turns and at rest: no strip, no line, and above and below no second chart.
  // (At the sides of a window wider than the universe the block goes round: nothing is claimed of that.)
  for (const [w, h] of [[600, 323], [384, 216], [600, 251], [250, 350]]) {
    for (const rest of [false, true]) {
      const wide = onCut(45, { w, h });
      if (!rest) {
        wide.act(BLOCK.turn);
        wide.step(60, 0);
      }
      const shown = wide.draw();
      const at = V.fitBox(w, h, wide.env.solids);
      const share = (x0, y0, x1, y1) => {
        let n = 0;
        for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) if (shown[y * w + x] !== 0) n += 1;
        return n / ((x1 - x0) * (y1 - y0));
      };
      const middle = share(w >> 2, h >> 2, (3 * w) >> 2, (3 * h) >> 2);
      const rims = [share(0, 0, w, 12), share(0, h - 12, w, h), share(0, 0, 12, h), share(w - 12, 0, w, h)];
      // (A dotted line, or a straight run: every second cell of a row or a column lit alike.)
      let run = 0;
      const lines = [[at.y0 - 1, 0], [at.y0 + at.bh, 0], [at.x0 - 1, 1], [at.x0 + at.bw, 1]].filter(([k, up]) => k >= 0 && k < (up ? w : h));
      for (const [k, up] of lines) {
        let same = 0;
        for (let j = 2; j < (up ? h : w); j += 1) {
          const cell = (m) => shown[up ? m * w + k : k * w + m];
          same = cell(j) !== 0 && cell(j) === cell(j - 2) ? same + 1 : 0;
          run = Math.max(run, same);
        }
      }
      // (The strip below the chart against the chart's own top: were it the chart again, they would be alike.)
      // (As many as are lit in those rows of the chart are alike by chance alone; a copy would have them all.)
      let [alike, lit, all, cells] = [0, 0, 0, 0];
      for (let y = at.y0 + at.bh; y < h; y += 1) for (let x = 0; x < w; x += 1) {
        const up = shown[(y - at.bh) * w + x] !== 0;
        cells += 1;
        if (up) all += 1;
        if (shown[y * w + x] === 0) continue;
        lit += 1;
        if (up) alike += 1;
      }
      const chance = all / Math.max(1, cells);
      const over = lit === 0 ? 0 : (alike / lit - chance) / (1 - chance);
      ok(Math.min(...rims) > middle * 0.12 && run < 8 && (lit < 50 || over < 0.25), `${w} by ${h}, ${rest ? 'at rest' : 'turning'}: lit to every edge (${rims.map((one) => (100 * one).toFixed(0)).join(', ')} in 100 cells at the rims, ${(100 * middle).toFixed(0)} in the middle), no line (${run} alike in a row), and below it no second chart (${lit === 0 ? 'there are none' : `${((100 * alike) / lit).toFixed(0)} in 100 alike, ${(100 * chance).toFixed(0)} by chance`})`);
    }
  }
});

/* ---------------------------------------------------------------- it comes to rest and sets off with no blink */
part('blink', () => {
  const [w, h] = [384, 216];
  const run = onCut(45, { w, h });
  const at = V.fitBox(w, h);
  const watch = (frames) => {
    let [line, jump, before] = [0, 0, null];
    for (let k = 0; k < frames; k += 1) {
      run.step(1, 0);
      const shown = run.draw();
      let same = 0;
      for (let x = 2; x < w; x += 1) {
        const j = (at.y0 + at.bh) * w + x;
        same = shown[j] !== 0 && shown[j] === shown[j - 2] ? same + 1 : 0;
        line = Math.max(line, same);
      }
      // (Its light, not how many cells have any: one coming up has a hundredth of its light at first.)
      const lit = shown.reduce((n, p) => n + 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255), 0);
      if (before !== null) jump = Math.max(jump, Math.abs(lit - before) / before);
      before = lit;
    }
    return [line, jump];
  };
  run.draw();
  run.act(BLOCK.turn);
  const [lineOff, jumpOff] = watch(40);
  ok(lineOff < 8 && jumpOff < 0.08, `setting off from a cut: no line beside it (${lineOff} alike in a row), and from picture to picture its light changes by ${(100 * jumpOff).toFixed(1)} in 100 at most`);
  run.act(BLOCK.turnStop);
  const [lineOn, jumpOn] = watch(90);
  ok(stands(run.b) && lineOn < 8 && jumpOn < 0.08, `coming to rest on one: the same (${lineOn}, ${(100 * jumpOn).toFixed(1)} in 100)`);
});

/** Rolled in at galaxy `i` of what is on the chart until inside it. */
function rollInto(run, i) {
  const { state, env, values } = run;
  const box = V.fitBox(env.w, env.h, env.solids);
  const p = S.dotAt(state.cosmos, i, { ...env, w: box.bw, h: box.bh, solids: [] });
  env.pointer = { x: p.x + box.x0, y: p.y + box.y0, down: false };
  const words = B.blockEngine.probe(state, Math.floor(env.pointer.x), Math.floor(env.pointer.y), values, env);
  run.act('wheel-in');
  run.step(12, 0);
  for (let k = 0; k < 60 && state.rung !== 'galaxy'; k += 1) {
    if (state.rung === 'cosmos') {
      const q = S.dotAt(state.cosmos, i, env);
      env.pointer = { x: q.x, y: q.y, down: false };
      run.act('wheel-in');
    }
    run.step(6, 0);
  }
  env.pointer = null;
  run.step(60, 0);
  return words;
}
/** A galaxy on the cut near its middle, alight, of the map's own or not. */
function pick(run, own) {
  const { cycle, rails } = run.state.cosmos;
  let [best, least] = [-1, Infinity];
  for (let i = 0; i < cycle.matter.n; i += 1) {
    if (rails.matterIn[i] === 1 || (run.b.cut.map.cells[i] < 0) !== own || !(cycle.ignite[i] < 0.42) || !(cycle.swallow[i] > 0.6)) continue;
    const d = Math.hypot(rails.matterX[i] - 0.46, rails.matterY[i] - 0.21);
    if (d < least) [best, least] = [i, d];
  }
  return best;
}

/* ---------------------------------------------------------------- 3. into it and back */
part('in', () => {
  const still = sky(e, { n: 463, engine: V.surveyEngine });
  still.step(2);
  still.act('survey');
  still.step(100);
  for (const own of [true, false]) {
    const run = onCut(45);
    const { state } = run;
    const i = pick(run, own);
    const seed = G.galaxySeed(0, 463, state.cosmos.cycle.matter, i);
    rollInto(run, i);
    const name = own ? 'one of the map\'s own' : 'one that is not on the map';
    ok(state.rung === 'galaxy' && state.seed === seed && state.dot === i, `${name}: rolled at, one is inside it (${state.rung}, seed ${state.seed} for ${seed})`);
    const kind = P.KIND_IDS[P.placesOf(state.cosmos.cycle).kind[R.patchAt(state.cosmos.cycle.matter.qx[i], state.cosmos.cycle.matter.qy[i])]];
    ok(G.specOf(seed).kind === kind, `${name}: it is the ${kind} the cut showed`);
    // The nearest in its sky, against the nearest on the cut (in the block's own distances).
    const { rails, cycle } = state.cosmos;
    const { lift } = LIFT.liftsOf(cycle);
    const all = [];
    for (let k = 0; k < cycle.matter.n; k += 1) if (k !== i && rails.matterIn[k] !== 1) all.push([Math.hypot(near(rails.matterX[k] - rails.matterX[i], W), near(rails.matterY[k] - rails.matterY[i], H), lift[k] - lift[i]), k]);
    const nearest = all.sort((x, y) => x[0] - y[0]).slice(0, 10).map(([, k]) => k);
    const sky160 = new Set((state.sky ?? []).map((one) => one.dot));
    const there = nearest.filter((k) => sky160.has(k)).length;
    ok(there >= 8, `${name}: its sky holds its true neighbours (${there} of the nearest 10)`);
    run.act('survey');
    run.step(100, 0);
    ok(V.surveying(state) && run.b.cut !== null, `${name}: W shows the whole cut from inside it`);
    run.act('survey');
    run.step(100, 0);
    ok(state.rung === 'galaxy' && state.seed === seed, `${name}: and W goes back in`);
    for (let k = 0; k < 8 && state.rung !== 'cosmos'; k += 1) {
      run.act('wide');
      run.step(200, 0);
    }
    ok(state.rung === 'cosmos' && run.b.cut !== null, `${name}: ESC comes out onto the cut`);
    if (!V.surveying(state)) run.act('survey');
    run.step(120, 0);
    run.act(BLOCK.map);
    run.step(420, 0);
    const { cosmos } = state;
    ok(run.b.cut === null && run.b.angle === 0 && cosmos.cycle.matter.seeds === undefined && V.surveying(state), `${name}: B brings the universe itself back`);
    // (The same place under the camera, the same moment: the same picture.)
    still.at(0.45);
    still.step(1, 0);
    run.at(0.45);
    run.step(1, 0);
    cosmos.root.cam = { ...still.state.cosmos.root.cam };
    cosmos.root.camTo = { ...cosmos.root.cam };
    run.b.middle = { x: cosmos.root.cam.x, y: cosmos.root.cam.y, z: 0 };
    run.step(1, 0);
    still.step(1, 0);
    const at = (rails) => [...rails.matterX].concat([...rails.matterY]);
    const [a, b] = [at(still.state.cosmos.rails), at(cosmos.rails)];
    ok(a.length === b.length && a.every((v, k) => v === b[k]), `${name}: with every galaxy where it always was`);
  }
  // Pointed at, a galaxy says what it is. (The hover is asked on the web, near enough to tell one from another.)
  const run = onCut(45);
  const i = pick(run, false);
  run.env.pointer = null;
  const { state, env, values } = run;
  const box = V.fitBox(env.w, env.h, env.solids);
  const p = S.dotAt(state.cosmos, i, { ...env, w: box.bw, h: box.bh, solids: [] });
  env.pointer = { x: p.x + box.x0, y: p.y + box.y0, down: false };
  for (let k = 0; k < 14; k += 1) {
    run.act('wheel-in');
    run.step(12, 0);
    const q = S.dotAt(state.cosmos, i, env);
    env.pointer = { x: q.x, y: q.y, down: false };
  }
  const q = S.dotAt(state.cosmos, i, env);
  const words = B.blockEngine.probe(state, Math.round(q.x), Math.round(q.y), values, env) ?? '';
  ok(/GALAXY · (DWARF|SPIRAL|GIANT)/.test(words), `pointed at, it says what it is: ${words.split('\n')[0]}`);
});

/* ---------------------------------------------------------------- 4. the hand, and turning again */
part('hand', () => {
  const run = onCut(45);
  const { angle } = run.b;
  const from = { ...run.b.middle };
  run.env.pointer = { x: 190, y: 100, down: true };
  run.step(2, 0);
  run.env.pointer = { x: 191, y: 100, down: true };
  run.step(2, 0);
  ok(run.b.cut !== null && !run.b.cut.leaving, 'a press that hardly moves is a click: the cut stays a map');
  run.env.pointer = { x: 215, y: 84, down: true };
  run.step(4, 0);
  run.env.pointer = null;
  run.step(140, 0);
  const a = (angle * Math.PI) / 180;
  const [dy, dz] = [near(run.b.middle.y - from.y, H), near(run.b.middle.z - from.z, F.D)];
  ok(run.b.angle === angle && Math.hypot(near(run.b.middle.x - from.x, W), dy, dz) > 0.03 && Math.abs(dz * Math.cos(a) - dy * Math.sin(a)) < 1e-9, `pulled, it slides along its own cut, as far turned (${run.b.angle.toFixed(1)} degrees)`);
  ok(stands(run.b) && Math.abs(run.b.cut.map.slice.turn.y - run.b.middle.y) < 1e-12, 'and comes to rest as a map of the new place');

  // Beside the chart the block goes on: the chart's own hand is not there.
  {
    const wide = onCut(45, { w: 384, h: 216 });
    const at = V.fitBox(384, 216);
    ok(at.y0 > 4, `the chart leaves ${at.y0} rows free above it`);
    const { root } = wide.state.cosmos;
    for (const [x, y, name] of [[190, 2, 'above it'], [190, 100, 'on it']]) {
      const go = e.lib('cyclical/click-go.ts').goOf(root);
      Object.assign(go, { pending: null, to: -1, gliding: false, inward: false });
      root.drag = null;
      wide.env.pointer = { x, y, down: false };
      wide.step(1, 0);
      B.blockEngine.press(wide.state, x, y, wide.values, wide.env, false);
      const taken = root.drag !== null || go.pending !== null;
      ok(taken === (name === 'on it'), `a press ${name} is ${taken ? 'taken' : 'not taken'} by the chart`);
      Object.assign(go, { pending: null });
      root.drag = null;
    }
    wide.env.pointer = { x: 190, y: 2, down: false };
    ok(B.blockEngine.probe(wide.state, 190, 2, wide.values, wide.env) === null, 'and nothing is named there');
  }

  // In a galaxy that is not the map's, the whole brought up and turned: out of it.
  const i = pick(run, false);
  rollInto(run, i);
  assert.equal(run.state.rung, 'galaxy');
  run.act('survey');
  run.step(100, 0);
  run.turnTo(20);
  const stray = run.state.rung === 'galaxy' && run.state.dot >= 0 && G.galaxySeed(0, 463, run.state.cosmos.cycle.matter, run.state.dot) !== run.state.seed;
  ok(run.state.rung === 'cosmos' && !stray, `turned on from inside a galaxy that is not the map's, one is out of it (${run.state.rung})`);

  // W from a cut nobody has gone in from: back where one was.
  const two = sky(e, { n: 463 });
  two.step(2);
  const cam = { ...two.state.cosmos.root.cam };
  two.act(BLOCK.on);
  two.step(100, 0);
  two.b = B.blockOf(two.state);
  two.act(BLOCK.turn);
  two.step(120, 0);
  two.act(BLOCK.turnStop);
  two.step(120, 0);
  const was = two.b.angle;
  ok(two.b.cut !== null, 'on a cut');
  two.act('survey');
  two.step(100, 0);
  ok(two.b.cut === null && !V.surveying(two.state) && two.state.cosmos.root.cam.x === cam.x && two.state.cosmos.cycle.matter.seeds === undefined, 'W from it goes back to the map, where one was');
  two.act('survey');
  two.step(520, 0);
  ok(Math.abs(two.b.angle - was) < 1e-9 && two.b.cut !== null, `and W again to the cut as it was (${two.b.angle.toFixed(1)} degrees)`);
});

/* ---------------------------------------------------------------- 5. the end of the cycle */
part('end', () => {
  // Out on the web of a cut as POINT B comes.
  const run = onCut(45, { f: 0.8 });
  run.env.pointer = { x: 180, y: 90, down: false };
  run.act('wheel-in');
  run.step(20, 0);
  run.env.pointer = null;
  ok(!V.surveying(run.state) && run.b.cut !== null, 'out on the web of a cut');
  run.at(0.852);
  run.step(30, 0);
  ok(run.b.cut === null && run.state.cosmos.cycle.matter.seeds === undefined, 'at POINT B the universe itself is put back');
  const black = run.draw().reduce((n, p) => n + (p !== 0 ? 1 : 0), 0);
  ok(black === 0, `and it is black (${black} cells lit)`);
  // Whole, on a cut, as POINT B comes: home before the lights rise.
  const whole = onCut(45, { f: 0.845 });
  whole.at(0.851);
  whole.step(330, 0);
  ok(whole.b.cut === null && whole.b.angle === 0 && whole.b.off === 0, `a cut left standing comes home in the dark (${whole.b.angle} degrees)`);
  const plain = sky(e, { n: 463, f: 0.845, engine: V.surveyEngine });
  plain.step(2);
  plain.act('survey');
  plain.step(100);
  for (const f of [0.94, 0.97, 0.985, 0.995]) {
    plain.at(f);
    plain.step(12, 0);
    whole.at(f);
    whole.step(12, 0);
    // (The camera at the same place: B comes home to where the cut's middle was.)
    const differ = off(plain.draw(), whole.draw());
    ok(differ === 0, `at ${f} the picture is the map's own (${differ} cells differ)`);
  }
  // Another DETAIL: the sky makes its universe anew; the cut is asked for again.
  const other = onCut(45);
  Object.assign(other.values, { detail: 'medium' });
  other.step(3, 0);
  ok(other.b.cut === null || other.b.cut.map.cycle === other.state.cosmos.cycle, 'at another DETAIL the old cut is let go');
  for (let k = 0; k < 400 && !stands(other.b); k += 1) other.step(1, 0);
  ok(other.b.cut !== null && other.b.cut.map.cycle.matter.n === other.b.cut.first.cycle.matter.n && other.b.cut.first.cycle.matter.n < 18000, `and made again of the ${other.b.cut?.first.cycle.matter.n} there are at it`);
});

console.log(`${claims} claims, ${wrong.length} red`);
if (plant !== null) {
  console.log(wrong.length > 0 ? `CAUGHT: ${plant}` : `NOT CAUGHT: ${plant}`);
  process.exit(wrong.length > 0 ? 0 : 1);
}
if (claims === 0 || wrong.length > 0) process.exit(1);
