/**
 * TERRAIN's rivers and lakes (app/lib/backdrops/starfieldplus/terrain/rivers.ts, TERRAIN-API-RIVERS for T5, R1206-09), held
 * from worlds this check makes itself (bodies.ts and universe.ts's own bodies, planet.ts's makeWorld). Each claim first
 * throws on the first thing wrong, with what it saw:
 *   1  DETERMINISTIC  a seed bakes the same net twice, and in slices of 0.3 ms the same as in one go; two worlds differ; the
 *                     world is frozen going in and its numbers are the same coming out; the source has no Math.random
 *   2  DRAINS         every land cell's way down ends at a root (sea or dry basin) within the grid's cells: no loop, no
 *                     pit; the way down is a neighbour and never rises on the filled surface; flow never falls going
 *                     downstream; the rain is all accounted for (the roots' flow adds up to all the rain)
 *   3  LAKES          each lake (cells joined) has one level, sits above its ground, and its rim is no lower than it; the
 *                     level riverAt gives inside a lake is a lake cell's own level
 *   4  SEAMLESS       neighbours across a cube edge are across it (near, and on the other face), some rivers cross an edge,
 *                     and riverAt either side of an edge differs by under SEAM_RIVER
 *   5  RAIN           a desert world has under DESERT_SHARE of a temperate world's river cells, and some; airless, volcanic
 *                     and metal worlds none and riverAt gives nothing; ocean and ice worlds report theirs
 *   6  WIDTH          width is RIVER_WIDTH * sqrt(flow) and grows downstream (the lower third of a river at least WIDER
 *                     times its upper third)
 *   7  BLOCKY         on a fine raster, under BLOCKY_SHARE of a thin channel's cross-sections are centred on a grid line
 *   8  ORBIT          at footprint 0.01 every river that shows has the flow its width needs (over two footprints' worth
 *                     fades in from one); fewer show than at 0.0005
 *   9  NO POP         coming down from 0.01 to 1e-6 in 1% steps, the river at a point never moves more than POP_STEP
 *   10 ALLOC          riverAt allocates no object or array per call
 *   11 CARVE          valleys: never negative nor over CARVE_MAX, under the big rivers, deeper along bigger ones
 *   12 LINES          close in (footprint 0.0005) the small rivers show as thin lines (at least LINES_MIN points on a
 *                     channel under RIVER_SHOW / 2 flow, which shows only that way), none from LINE_FP out; coming down
 *                     from 0.01 to 1e-4 in 1% steps a thin line's point never steps more than POP_STEP
 * Speed (printed, nothing asserted): node Temp/check-terrain-rivers.cjs --speed, through heavy-step --alone.
 * RIVERS_SRC names another rivers.ts to test (the mutate script's plants). The modules are transpiled in memory.
 * Run: node Temp/check-terrain-rivers.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const v8 = require('node:v8');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const SF = path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus');
const REAL = path.join(SF, 'terrain', 'rivers.ts');
const SRC = process.env.RIVERS_SRC || REAL;

/** A desert world's river cells over a temperate world's, at most. */
const DESERT_SHARE = 0.35;
/** The biggest change of `river` across a cube edge (3e-6 apart), and of flow (a share). */
const SEAM_RIVER = 0.15;
const SEAM_FLOW = 0.5;
/** How much wider a river's lower third is than its upper third, at least. */
const WIDER = 1.5;
/** The share of a thin channel's edge crossings on a grid line, at most. */
const BLOCKY_SHARE = 0.15;
/** The most bytes a riverAt call may allocate beyond its engine-boxed doubles (an object or array of its own is over it). */
// ABSOLUTE bytes a call (2026-12-18): riverAt makes 146 a call, before and after BAKE B1 (noise.ts's snoise became a thin wrapper over a
// scratch version; that made the control's one noise call cheaper, 80 to 16 bytes, so the old bound on the DIFFERENCE, 120, read 66 then and
// 130 now with riverAt itself unchanged). An object or array of its own adds 32 bytes or more.
const ALLOC_BYTES = 190;
/** The biggest change in `river` at a point between footprints 1% apart. */
const POP_STEP = 0.06;
/** LINES: the points of 12,000 on a thin line close in, at least. */
const LINES_MIN = 40;

/* ------------------------------------------------------------------ loading: .ts transpiled in memory */

const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  const text = fs.readFileSync(file === REAL ? SRC : file, 'utf8');
  const js = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const dir = path.dirname(file);
  const req = (spec) => {
    if (!spec.startsWith('.')) return require(spec);
    const base = path.resolve(dir, spec);
    for (const candidate of [base + '.ts', path.join(base, 'index.ts')]) if (fs.existsSync(candidate)) return load(candidate);
    throw new Error(`cannot find ${spec} from ${file}`);
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const R = load(REAL);
const P = load(path.join(SF, 'terrain', 'planet.ts'));
const TL = load(path.join(SF, 'terrain', 'tiles.ts'));
const BO = load(path.join(SF, 'bodies.ts'));
const UN = load(path.join(SF, 'universe.ts'));

/* ------------------------------------------------------------------ worlds and bakes */

const all = BO.makeBodies(UN.makeUniverse());
const pairs = [];
for (const entry of all) for (const body of entry.bodies) pairs.push({ body, sun: entry.suns[0] });
function worldsOf(kind, count) {
  const out = [];
  for (const { body, sun } of pairs) {
    if (body.kind === 'gas' || body.kind === 'anomaly') continue;
    const w = P.makeWorld(body, sun);
    if (w.kind === kind) out.push(w);
    if (out.length >= count) break;
  }
  return out;
}
function bake(w, ms = 100000) {
  const net = R.makeRivers(w);
  while (!R.bakeRiversSome(net, ms));
  return net;
}
const riverCells = (net) => {
  let n = 0;
  for (let c = 0; c < net.cells; c += 1) if (net.height[c] >= 0 && net.flow[c] >= R.RIVER_SHOW) n += 1;
  return n;
};
const sameArrays = (a, b, keys) => keys.every((k) => a[k].length === b[k].length && a[k].every((v, i) => v === b[k][i]));
const KEYS = ['height', 'filled', 'rain', 'down', 'flow', 'lake', 'nbr'];
const fingerprint = (w) => [w.plates, w.lift, w.warpNoise.perm, w.contNoise.perm, w.hillNoise.perm].map((a) => a.reduce((s, v) => (s * 31 + v) % 1000003, 7)).join(',') + `:${w.sea}:${w.landScale}:${w.seed}`;
const near = (net, c) => net.P.subarray(c * 3, c * 3 + 3);
const chord = (net, a, b) => Math.hypot(net.P[a * 3] - net.P[b * 3], net.P[a * 3 + 1] - net.P[b * 3 + 1], net.P[a * 3 + 2] - net.P[b * 3 + 2]);

const t0 = Date.now();
const temperate = worldsOf('temperate', 2);
assert.equal(temperate.length, 2, 'two temperate worlds exist');
const ocean = worldsOf('ocean', 1)[0];
const ice = worldsOf('ice', 1)[0];
const desert = worldsOf('desert', 1)[0];
assert.ok(ocean && ice && desert, `ocean, ice and desert worlds exist (${!!ocean} ${!!ice} ${!!desert})`);
const dry = ['airless', 'volcanic', 'metal'].map((k) => worldsOf(k, 1)[0]).filter(Boolean);
assert.ok(dry.length >= 2, 'at least two of airless, volcanic, metal exist');

if (process.argv.includes('--speed')) {
  const w = temperate[0];
  const net = R.makeRivers(w);
  const a = process.hrtime.bigint();
  let slices = 0;
  while (!R.bakeRiversSome(net, 2)) slices += 1;
  const bakeMs = Number(process.hrtime.bigint() - a) / 1e6;
  const pts = TL; // eslint-disable-line no-unused-vars
  const out = R.makeRiverOut();
  const pa = P.fibonacci(20000);
  for (const fp of [0.01, 3e-4, 1e-5]) {
    const b = process.hrtime.bigint();
    for (let i = 0; i < 20000; i += 1) R.riverAt(net, pa[i * 3], pa[i * 3 + 1], pa[i * 3 + 2], fp, out);
    console.log(`riverAt fp ${fp}: 20000 calls ${(Number(process.hrtime.bigint() - b) / 1e6).toFixed(1)} ms`);
  }
  console.log(`machine: ${os.hostname()} (${os.cpus()[0].model}), node ${process.version}`);
  console.log(`bake: ${bakeMs.toFixed(0)} ms in slices of 2 ms (${slices} slices; each at most about 2 ms + one cell batch)`);
  process.exit(0);
}

/* ------------------------------------------------------------------ 1 DETERMINISTIC */
const tA = bake(temperate[0]);
const lines = { push: (s) => console.log(s) };
{
  const prints = fingerprint(temperate[0]);
  const origin = pairs.find((q) => P.makeWorld(q.body, q.sun).seed === temperate[0].seed);
  const frozen = Object.freeze(P.makeWorld(origin.body, origin.sun));
  const before = fingerprint(frozen);
  const n1 = bake(frozen);
  assert.equal(fingerprint(frozen), before, 'the world is the same after a bake');
  assert.equal(prints, before, 'the same world makes the same fingerprint');
  assert.ok(sameArrays(n1, tA, KEYS), 'two bakes of one world differ');
  const sliced = R.makeRivers(temperate[0]);
  let slices = 0;
  while (!R.bakeRiversSome(sliced, 0.3)) slices += 1;
  assert.ok(slices > 3, `0.3 ms slices actually slice the bake (${slices})`);
  assert.ok(sameArrays(sliced, tA, KEYS), 'a sliced bake differs from one go');
  const tB = bake(temperate[1]);
  let differ = 0;
  let either = 0;
  for (let c = 0; c < tA.cells; c += 1) {
    const a = tA.flow[c] >= R.RIVER_SHOW;
    const b = tB.flow[c] >= R.RIVER_SHOW;
    if (a || b) either += 1;
    if (a !== b) differ += 1;
  }
  assert.ok(differ / Math.max(1, either) > 0.5, `two worlds' rivers differ (${differ}/${either})`);
  const src = fs.readFileSync(SRC, 'utf8');
  assert.ok(!/Math\.random/.test(src), 'rivers.ts uses Math.random');
  lines.push(`1 DETERMINISTIC ok (${slices} slices of 0.3 ms; worlds differ in ${(100 * differ / either).toFixed(0)}% of river cells)`);
}

/* ------------------------------------------------------------------ 2 DRAINS */
const nets = [tA, bake(temperate[1]), bake(ocean), bake(ice), bake(desert)];
{
  for (const net of nets) {
    const kind = net.world.kind;
    let rootsFlow = 0;
    let rain = 0;
    let rivers = 0;
    for (let c = 0; c < net.cells; c += 1) {
      rain += net.rain[c];
      const d = net.down[c];
      assert.ok(d !== -2, `${kind}: cell ${c} was never reached by the flood`);
      if (d === -1) {
        rootsFlow += net.flow[c];
        continue;
      }
      assert.ok(net.nbr.subarray(c * 8, c * 8 + 8).includes(d), `${kind}: the way down of ${c} is not its neighbour`);
      assert.ok(net.filled[d] <= net.filled[c], `${kind}: cell ${c} flows uphill on the filled surface (${net.filled[c]} to ${net.filled[d]})`);
      assert.ok(net.filled[c] >= net.height[c], `${kind}: cell ${c} is filled below its ground`);
      if (net.filled[c] === net.height[c]) assert.ok(net.height[d] <= net.height[c], `${kind}: unfilled ground ${c} drains uphill to ${d}`);
      assert.ok(net.flow[d] >= net.flow[c] - 1e-9, `${kind}: flow falls going downstream at ${c}`);
      assert.ok(net.flow[c] >= net.rain[c] - 1e-9, `${kind}: cell ${c} has less flow than its own rain`);
    }
    // Following every way down reaches a root within the grid's cells (memoised so it is quick: a loop stays unmarked).
    const ends = new Int8Array(net.cells);
    for (let c = 0; c < net.cells; c += 1) {
      let at = c;
      let steps = 0;
      while (net.down[at] !== -1 && !ends[at]) {
        at = net.down[at];
        steps += 1;
        assert.ok(steps <= net.cells, `${kind}: a loop from cell ${c}`);
      }
      let mark = c;
      while (mark !== at) {
        ends[mark] = 1;
        mark = net.down[mark];
      }
      ends[at] = 1;
    }
    assert.ok(Math.abs(rootsFlow - rain) <= 1e-6 * Math.max(1, rain), `${kind}: the roots' flow ${rootsFlow} is not all the rain ${rain}`);
    // A land cell lower than all its neighbours is a pit: it must be a lake (or too shallow to count).
    for (let c = 0; c < net.cells; c += 1) {
      if (net.height[c] < 0 || net.down[c] === -1) continue;
      let lowest = true;
      for (let d = 0; d < 8; d += 1) {
        const to = net.nbr[c * 8 + d];
        if (to >= 0 && net.height[to] < net.height[c]) lowest = false;
      }
      if (lowest) assert.ok(net.filled[c] > net.height[c] || net.height[c] - net.height[net.down[c]] <= 0, `${kind}: pit at ${c} not filled`);
    }
    rivers = riverCells(net);
    lines.push(`2 DRAINS ${kind.padEnd(9)} ok: ${rivers} river cells of ${net.cells}, max flow ${net.maxFlow.toFixed(0)}, rain ${rain.toFixed(0)}`);
  }
}

/* ------------------------------------------------------------------ 3 LAKES */
{
  let lakes = 0;
  let lakeCells = 0;
  for (const net of nets) {
    const seen = new Uint8Array(net.cells);
    for (let c = 0; c < net.cells; c += 1) {
      if (!net.lake[c] || seen[c]) continue;
      const comp = [c];
      seen[c] = 1;
      for (let k = 0; k < comp.length; k += 1) {
        for (let d = 0; d < 8; d += 1) {
          const to = net.nbr[comp[k] * 8 + d];
          if (to >= 0 && net.lake[to] && !seen[to]) {
            seen[to] = 1;
            comp.push(to);
          }
        }
      }
      const level = net.filled[c];
      for (const m of comp) {
        assert.equal(net.filled[m], level, `${net.world.kind}: a lake has two levels (${net.filled[m]} and ${level})`);
        assert.ok(level - net.height[m] > 0, 'a lake cell has ground above its level');
        for (let d = 0; d < 8; d += 1) {
          const to = net.nbr[m * 8 + d];
          if (to >= 0 && !net.lake[to]) assert.ok(net.height[to] >= level - R.LAKE_DEPTH - 1e-9, `${net.world.kind}: a lake's rim (${net.height[to]}) is lower than its level ${level}`);
        }
      }
      lakes += 1;
      lakeCells += comp.length;
    }
  }
  assert.ok(lakes >= 3, `the five worlds have lakes (${lakes})`);
  // riverAt inside a lake gives a lake cell's own level.
  const out = R.makeRiverOut();
  let inside = 0;
  for (const net of nets) {
    for (let c = 0; c < net.cells && inside < 4000; c += 7) {
      if (!net.lake[c]) continue;
      R.riverAt(net, net.P[c * 3], net.P[c * 3 + 1], net.P[c * 3 + 2], 1e-4, out);
      if (out.lake < 0.5) continue;
      inside += 1;
      const around = [c, ...net.nbr.subarray(c * 8, c * 8 + 8)].filter((m) => m >= 0 && net.lake[m]).map((m) => net.filled[m]);
      assert.ok(around.includes(out.level), `riverAt's lake level ${out.level} is not a lake cell's (${around.slice(0, 3)})`);
      assert.ok(out.river === 0, 'a river runs over a lake');
    }
  }
  assert.ok(inside > 20, `points inside lakes found (${inside})`);
  lines.push(`3 LAKES ok: ${lakes} lakes, ${lakeCells} cells, ${inside} riverAt points on their level`);
}

/* ------------------------------------------------------------------ 4 SEAMLESS */
{
  const net = tA;
  const n = net.n;
  let across = 0;
  let crossingRivers = 0;
  for (let c = 0; c < net.cells; c += 1) {
    const face = Math.floor(c / (n * n));
    const i = c % n;
    const j = Math.floor(c / n) % n;
    const onEdge = i === 0 || j === 0 || i === n - 1 || j === n - 1;
    for (let d = 0; d < 8; d += 1) {
      const to = net.nbr[c * 8 + d];
      if (to < 0) continue;
      assert.ok(chord(net, c, to) < 3.2 * (2 / n), `a neighbour of ${c} is ${chord(net, c, to)} away (not adjacent)`);
      if (Math.floor(to / (n * n)) !== face) across += 1;
    }
    const dn = net.down[c];
    if (dn >= 0 && Math.floor(dn / (n * n)) !== face && net.flow[c] >= R.RIVER_SHOW) crossingRivers += 1;
    if (onEdge) {
      const other = [...net.nbr.subarray(c * 8, c * 8 + 8)].some((to) => to >= 0 && Math.floor(to / (n * n)) !== face);
      assert.ok(other, `edge cell ${c} has no neighbour across the edge`);
    }
  }
  assert.ok(across > 12 * n * 2, `neighbour links cross cube edges (${across})`);
  assert.ok(crossingRivers >= 3, `rivers cross cube edges (${crossingRivers})`);
  // Either side of an edge.
  const out1 = R.makeRiverOut();
  const out2 = R.makeRiverOut();
  const e = 3e-6;
  const norm = (a, b, c) => {
    const l = Math.hypot(a, b, c);
    return [a / l, b / l, c / l];
  };
  let pairsOn = 0;
  let worstRiver = 0;
  let badFlow = 0;
  let bothFlow = 0;
  const perEdge = 8000;
  for (const sn of [-1, 1]) {
    for (const sm of [-1, 1]) {
      for (let axes = 0; axes < 3; axes += 1) {
        const [ia, ib] = [[0, 1], [0, 2], [1, 2]][axes];
        const ic = 3 - ia - ib;
        for (let k = 0; k < perEdge; k += 1) {
          const t = -0.999 + (1.998 * (k + 0.5)) / perEdge;
          const a = [0, 0, 0];
          const b = [0, 0, 0];
          a[ia] = sn * (1 + e);
          a[ib] = sm * (1 - e);
          b[ia] = sn * (1 - e);
          b[ib] = sm * (1 + e);
          a[ic] = t;
          b[ic] = t;
          const pa = norm(a[0], a[1], a[2]);
          const pb = norm(b[0], b[1], b[2]);
          R.riverAt(net, pa[0], pa[1], pa[2], 1e-4, out1);
          R.riverAt(net, pb[0], pb[1], pb[2], 1e-4, out2);
          if (out1.river > 0.3 || out2.river > 0.3) {
            pairsOn += 1;
            worstRiver = Math.max(worstRiver, Math.abs(out1.river - out2.river));
          }
          if (out1.river > 0.5 && out2.river > 0.5) {
            bothFlow += 1;
            if (Math.abs(out1.flow - out2.flow) > SEAM_FLOW * Math.max(out1.flow, out2.flow)) badFlow += 1;
          }
        }
      }
    }
  }
  assert.ok(pairsOn >= 6, `rivers meet the cube's edges (${pairsOn} pairs)`);
  assert.ok(worstRiver <= SEAM_RIVER, `river jumps ${worstRiver.toFixed(3)} across a cube edge (bound ${SEAM_RIVER})`);
  assert.ok(badFlow <= Math.max(1, 0.03 * bothFlow), `flow jumps across cube edges at ${badFlow} of ${bothFlow} pairs`);
  lines.push(`4 SEAMLESS ok: ${across} links across edges, ${crossingRivers} rivers cross, ${pairsOn} river pairs at edges, worst jump ${worstRiver.toFixed(3)}`);
}

/* ------------------------------------------------------------------ 5 RAIN */
{
  const t = Math.max(riverCells(nets[0]), riverCells(nets[1]));
  const d = riverCells(nets[4]);
  assert.ok(t > 100, `a temperate world has rivers (${t})`);
  assert.ok(d >= 1, `a desert world still has some (${d})`);
  assert.ok(d < DESERT_SHARE * t, `desert ${d} river cells vs temperate ${t} (bound ${DESERT_SHARE})`);
  assert.ok(riverCells(nets[2]) > 50 && riverCells(nets[3]) > 10, `ocean ${riverCells(nets[2])} and ice ${riverCells(nets[3])} worlds report rivers`);
  const out = R.makeRiverOut();
  const pa = P.fibonacci(3000);
  for (const w of dry) {
    const net = bake(w);
    assert.equal(riverCells(net), 0, `${w.kind} has river cells`);
    assert.equal(net.baked, true);
    let any = 0;
    for (let i = 0; i < 3000; i += 1) {
      R.riverAt(net, pa[i * 3], pa[i * 3 + 1], pa[i * 3 + 2], 1e-4, out);
      any += out.river + out.flow + out.width + out.lake + out.level + out.carve;
    }
    assert.equal(any, 0, `${w.kind} riverAt found something`);
  }
  lines.push(`5 RAIN ok: temperate ${t}, desert ${d} (${(100 * d / t).toFixed(1)}%), ocean ${riverCells(nets[2])}, ice ${riverCells(nets[3])}; ${dry.map((w) => w.kind).join(', ')} none`);
}

/* ------------------------------------------------------------------ 6 WIDTH */
{
  const net = tA;
  const out = R.makeRiverOut();
  let checked = 0;
  for (let c = 0; c < net.cells; c += 1) {
    if (net.flow[c] < R.RIVER_SHOW || net.height[c] < 0) continue;
    R.riverAt(net, net.P[c * 3], net.P[c * 3 + 1], net.P[c * 3 + 2], 1e-4, out);
    if (out.flow <= 0) continue;
    checked += 1;
    assert.ok(Math.abs(out.width - R.RIVER_WIDTH * Math.sqrt(out.flow)) <= 1e-12, `width ${out.width} is not RIVER_WIDTH * sqrt(${out.flow})`);
  }
  assert.ok(checked > 100, `river points found (${checked})`);
  // The biggest river, from its head along the biggest inflow at each junction to its mouth: the lower third wider than the upper.
  let mouth = -1;
  for (let c = 0; c < net.cells; c += 1) if (net.height[c] >= 0 && net.down[c] >= 0 && net.height[net.down[c]] < 0 && (mouth < 0 || net.flow[c] > net.flow[mouth])) mouth = c;
  const inflow = new Map();
  for (let c = 0; c < net.cells; c += 1) {
    const d = net.down[c];
    if (d >= 0 && net.height[c] >= 0 && (!inflow.has(d) || net.flow[c] > net.flow[inflow.get(d)])) inflow.set(d, c);
  }
  const best = [];
  for (let at = mouth; at !== undefined; at = inflow.get(at)) best.push(at);
  best.reverse();
  assert.ok(best.length >= 15, `a long river exists (${best.length})`);
  const widths = [];
  for (const c of best) {
    R.riverAt(net, net.P[c * 3], net.P[c * 3 + 1], net.P[c * 3 + 2], 1e-4, out);
    if (out.width > 0) widths.push(out.width);
  }
  const third = Math.floor(widths.length / 3);
  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  const up = mean(widths.slice(0, third));
  const low = mean(widths.slice(-third));
  assert.ok(low >= WIDER * up, `the lower third (${low}) is not ${WIDER} times the upper (${up})`);
  for (let k = 1; k < best.length; k += 1) assert.ok(net.flow[best[k]] >= net.flow[best[k - 1]], 'flow falls down the river');
  lines.push(`6 WIDTH ok: ${checked} points obey sqrt; a ${best.length}-cell river widens ${(low / up).toFixed(1)}x (${up.toExponential(2)} to ${low.toExponential(2)} rad)`);
}

/* ------------------------------------------------------------------ 7 BLOCKY */
{
  // A fine raster (24 pixels a cell) over the six windows of 8 x 8 cells with the most thin channels. The cross-section of a
  // thin channel along a raster row (or column), a run of at most 4 pixels, has a middle: where the channel's edge crossings
  // balance. It is "on a grid line" when that middle lies within 0.04 cell of a cell-centre line (the line the flow follows,
  // across the row for a row's run, along the column for a column's): a channel straight along the grid has all its runs
  // there; a meandering one has about 8% (and a diagonal one about as few).
  const net = tA;
  const n = net.n;
  const step = 2 / n;
  const out = R.makeRiverOut();
  const cellsAcross = 8;
  const PIX = 24;
  const W = cellsAcross * PIX;
  const frames = [];
  const thin = (c) => net.height[c] >= 0 && net.flow[c] >= R.RIVER_SHOW && R.RIVER_WIDTH * Math.sqrt(net.flow[c]) < 0.15 * step * 0.8;
  for (let face = 0; face < 6; face += 1) {
    for (let j0 = 0; j0 + cellsAcross <= n; j0 += cellsAcross) {
      for (let i0 = 0; i0 + cellsAcross <= n; i0 += cellsAcross) {
        let rc = 0;
        for (let j = j0; j < j0 + cellsAcross; j += 1) for (let i = i0; i < i0 + cellsAcross; i += 1) if (thin((face * n + j) * n + i)) rc += 1;
        frames.push({ face, i0, j0, rc });
      }
    }
  }
  frames.sort((a, b) => b.rc - a.rc);
  const pt = new Float64Array(3);
  const fpRaster = (step * 0.5) / PIX;
  let crossings = 0;
  let onGrid = 0;
  for (const fr of frames.slice(0, 6)) {
    const grid = new Float32Array(W * W);
    const width = new Float32Array(W * W);
    for (let y = 0; y < W; y += 1) {
      for (let x = 0; x < W; x += 1) {
        const a = -1 + (fr.i0 + (x + 0.5) / PIX) * step;
        const b = -1 + (fr.j0 + (y + 0.5) / PIX) * step;
        TL.facePoint(fr.face, a, b, pt);
        R.riverAt(net, pt[0], pt[1], pt[2], fpRaster, out);
        grid[y * W + x] = out.river;
        width[y * W + x] = out.width;
      }
    }
    // Runs along rows (their middle's u) and along columns (their middle's v).
    for (const alongRow of [true, false]) {
      for (let line = 0; line < W; line += 1) {
        let start = -1;
        for (let k = 0; k <= W; k += 1) {
          const inside = k < W && (alongRow ? grid[line * W + k] : grid[k * W + line]) > 0.5;
          if (inside && start < 0) start = k;
          if (!inside && start >= 0) {
            const len = k - start;
            const w0 = alongRow ? width[line * W + start] : width[start * W + line];
            // A run touching the window's edge is cut: skip it. Thin channels only.
            if (len <= 4 && start > 0 && k < W && w0 < 0.15 * step * 0.8) {
              crossings += 1;
              const mid = (alongRow ? fr.i0 : fr.j0) + (start + len / 2) / PIX;
              if (Math.abs((mid % 1) - 0.5) < 0.04) onGrid += 1;
            }
            start = -1;
          }
        }
      }
    }
  }
  assert.ok(crossings > 300, `thin-channel runs found on the raster (${crossings})`);
  assert.ok(onGrid / crossings < BLOCKY_SHARE, `${(100 * onGrid / crossings).toFixed(1)}% of ${crossings} channel runs are centred on a grid line (bound ${100 * BLOCKY_SHARE}%)`);
  lines.push(`7 BLOCKY ok: ${(100 * onGrid / crossings).toFixed(1)}% of ${crossings} channel runs centred on a grid line (bound ${100 * BLOCKY_SHARE}%)`);
}

/* ------------------------------------------------------------------ 8 ORBIT and 9 NO POP */
{
  const net = tA;
  const out = R.makeRiverOut();
  const pa = P.fibonacci(12000);
  const showing = (fp) => {
    let n = 0;
    let lowest = Infinity;
    for (let i = 0; i < 12000; i += 1) {
      R.riverAt(net, pa[i * 3], pa[i * 3 + 1], pa[i * 3 + 2], fp, out);
      if (out.river > 0.01) {
        n += 1;
        lowest = Math.min(lowest, out.flow);
      }
    }
    return { n, lowest };
  };
  const far = showing(0.01);
  const mid = showing(5e-4);
  const needs = (0.01 / R.RIVER_WIDTH) ** 2;
  assert.ok(mid.n > 30, `rivers show at 0.0005 (${mid.n})`);
  assert.ok(far.n < mid.n * 0.4, `at 0.01 ${far.n} points show, at 0.0005 ${mid.n}`);
  assert.ok(far.lowest >= needs * 0.9, `at 0.01 a river with flow ${far.lowest} shows (it needs ${needs.toFixed(0)})`);
  // No pop, at 400 river points (rivers are thin, so many points are needed for some to sit at a channel's edge, where a pop shows).
  let worst = 0;
  let tested = 0;
  for (let c = 0; c < net.cells && tested < 400; c += 1) {
    if (net.height[c] < 0 || net.flow[c] < 15) continue;
    tested += 1;
    let last = -1;
    for (let fp = 0.01; fp > 1e-6; fp *= 0.99) {
      R.riverAt(net, net.P[c * 3], net.P[c * 3 + 1], net.P[c * 3 + 2], fp, out);
      if (last >= 0) worst = Math.max(worst, Math.abs(out.river - last));
      last = out.river;
    }
  }
  assert.ok(tested >= 30, `river points to descend on (${tested})`);
  assert.ok(worst <= POP_STEP, `river steps ${worst.toFixed(3)} for a 1% step of footprint (bound ${POP_STEP})`);
  lines.push(`8 ORBIT ok: at 0.01 ${far.n} points show (lowest flow ${far.lowest.toFixed(0)}, needs ${needs.toFixed(0)}), at 0.0005 ${mid.n}; maxFlow ${net.maxFlow.toFixed(0)}`);
  lines.push(`9 NO POP ok: worst step ${worst.toFixed(3)} over ${tested} points descending 0.01 to 1e-6 (bound ${POP_STEP})`);
}

/* ------------------------------------------------------------------ 10 ALLOC */
{
  const net = tA;
  const out = R.makeRiverOut();
  const pa = P.fibonacci(2000);
  // At footprint 0.2 the meander has no octave left, so riverAt's only call into the noise is the lake's shore wobble, and the
  // control makes that one call the same way: the engine boxing a double for a call is then the same on both sides (the
  // meander's 27 calls at fine footprints each box four, about 1.8 KB, which is the engine's, as in sample).
  const NO = load(path.join(SF, 'terrain', 'noise.ts'));
  const noise = NO.makeNoise(7);
  let sink = 0;
  const call = (k) => R.riverAt(net, pa[(k % 2000) * 3], pa[(k % 2000) * 3 + 1], pa[(k % 2000) * 3 + 2], 0.2, out);
  const control = (k) => {
    sink += NO.snoise(noise, pa[(k % 2000) * 3] * 9 + 3.3, pa[(k % 2000) * 3 + 1] * 9 - 1.9, pa[(k % 2000) * 3 + 2] * 9 + 6.1);
    out.river = sink * 1e-9;
  };
  /** The heap the loop grows by, summed from the climbs between samples (a scavenge's fall is not counted). */
  const grown = (fn) => {
    for (let k = 0; k < 150000; k += 1) fn(k); // warm-up: unoptimised code boxes its doubles, the engine's doing
    let sum = 0;
    let last = process.memoryUsage().heapUsed;
    for (let k = 0; k < 400000; k += 1) {
      fn(k);
      if (k % 200 === 0) {
        const h = process.memoryUsage().heapUsed;
        if (h > last) sum += h - last;
        last = h;
      }
    }
    return sum;
  };
  const base = grown(control);
  const mine = grown(call);
  // The calls to its helpers box a few doubles (about 66 bytes a call, measured: the engine's); an object or array of its own
  // would add more than ALLOC_BYTES. And no 'new', slice, map or spread in the lookup's own text.
  assert.ok(mine / 400000 < ALLOC_BYTES, `riverAt allocates ${(mine / 400000).toFixed(0)} bytes a call (bound ${ALLOC_BYTES}; the one noise call alone: ${(base / 400000).toFixed(0)})`);
  const text = fs.readFileSync(SRC, 'utf8');
  const from = text.indexOf('export function riverAt');
  const body = text.slice(from, text.indexOf('\n}\n', from));
  assert.ok(!/\bnew\b|\.slice\(|\.subarray\(|\.map\(|\.concat\(|\.\.\.|Array\(/.test(body), 'riverAt makes an object or array per call');
  lines.push(`10 ALLOC ok: heap grew ${(mine / 1e6).toFixed(1)} MB over 400,000 calls against ${(base / 1e6).toFixed(1)} MB for the one noise call alone`);
}

/* ------------------------------------------------------------------ 12 LINES */
{
  const net = tA;
  const out = R.makeRiverOut();
  const pa = P.fibonacci(12000);
  const thinAt = (fp) => {
    const at = [];
    for (let i = 0; i < 12000; i += 1) {
      R.riverAt(net, pa[i * 3], pa[i * 3 + 1], pa[i * 3 + 2], fp, out);
      if (out.river > (fp < R.LINE_FP ? 0.5 : 0.01) && out.flow < R.RIVER_SHOW * 0.5) at.push(i);
    }
    return at;
  };
  const near = thinAt(5e-4);
  const far = thinAt(R.LINE_FP);
  assert.ok(near.length >= LINES_MIN, `close in ${near.length} points on thin lines (wanted at least ${LINES_MIN})`);
  assert.ok(far.length === 0, `from LINE_FP out ${far.length} points on thin lines (wanted none)`);
  let worst = 0;
  for (const i of near.slice(0, 60)) {
    let last = -1;
    for (let fp = 0.01; fp > 1e-4; fp *= 0.99) {
      R.riverAt(net, pa[i * 3], pa[i * 3 + 1], pa[i * 3 + 2], fp, out);
      if (last >= 0) worst = Math.max(worst, Math.abs(out.river - last));
      last = out.river;
    }
  }
  assert.ok(worst <= POP_STEP, `a thin line steps ${worst.toFixed(3)} for a 1% step of footprint (bound ${POP_STEP})`);
  lines.push(`12 LINES ok: close in ${near.length} of 12000 points on thin lines, ${far.length} from ${R.LINE_FP}; worst step ${worst.toFixed(3)} over ${Math.min(60, near.length)} (bound ${POP_STEP})`);
}

/* ------------------------------------------------------------------ 11 CARVE */
{
  const net = tA;
  const out = R.makeRiverOut();
  let most = 0;
  let along = 0;
  let deep = 0;
  const flows = [];
  for (let c = 0; c < net.cells; c += 1) {
    if (net.height[c] < 0 || net.flow[c] < 100) continue;
    R.riverAt(net, net.P[c * 3], net.P[c * 3 + 1], net.P[c * 3 + 2], 1e-4, out);
    assert.ok(out.carve >= 0 && out.carve <= R.CARVE_MAX + 1e-12, `carve ${out.carve} outside 0 to ${R.CARVE_MAX}`);
    most = Math.max(most, out.carve);
    along += 1;
    if (out.carve > 0.001) deep += 1;
    flows.push([net.flow[c], out.carve]);
  }
  assert.ok(along > 20, `big river cells found (${along})`);
  assert.ok(deep / along >= 0.3, `only ${deep} of ${along} big river cells are carved`);
  flows.sort((a, b) => a[0] - b[0]);
  const mean = (a) => a.reduce((x, v) => x + v[1], 0) / a.length;
  const third = Math.floor(flows.length / 3);
  assert.ok(mean(flows.slice(-third)) >= mean(flows.slice(0, third)), 'valleys are not deeper along bigger rivers');
  const pa = P.fibonacci(4000);
  for (let i = 0; i < 4000; i += 1) {
    R.riverAt(net, pa[i * 3], pa[i * 3 + 1], pa[i * 3 + 2], 1e-4, out);
    assert.ok(out.carve >= 0 && out.carve <= R.CARVE_MAX + 1e-12, 'carve out of range');
  }
  lines.push(`11 CARVE ok: ${deep} of ${along} big river cells carved, deepest ${most.toFixed(4)} (cap ${R.CARVE_MAX})`);
}

void v8;
void near;
void tA;
console.log(`check-terrain-rivers: all claims held (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
