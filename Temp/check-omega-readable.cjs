/**
 * TRUE BODIES, RT2's pure half (SCALE-STRETCH 23.4 rules 3, 4 and 5; `beacons.ts`): what each function gives, at its ends and in between.
 *   RULE 3 `beaconCell(rho, id)`: a body under half a cell is exactly one cell in its own ink at `beaconLight` (never under 0.55): at 0 cells 0.55, at
 *     0.5 cells the whole 1; it hands over to the disc by `worldTiers` (beacon + disc = 1) and is gone at 1.5 cells (1.65 at the most: each world's own
 *     shift); smooth.
 *   RULE 4 `wakeOf(behind, orbitLight, bodyLight, disc)`: at the body 0.8 of the body's light, back to the orbit's own at a quarter turn behind, the orbit's
 *     own ahead; no step; the whole wake at a disc of 1 cell, half of it at 2, none from 3.
 *   RULE 5 `arcLight(depth, near, far)`: 1 at the nearest dot, 0.5 at the farthest, smooth; face-on all 1.
 * Plants (each must fail its own claim): the cell left to the disc, the cell without its floor, a wake ahead of the body, a wake that steps, a wake that
 * never fades with the disc, a wake above 0.8, the arc lit the other way round, a face-on orbit lit unevenly.
 * Run: node Temp/check-omega-readable.cjs (the clean run, then every plant).  RT2's call lines for sim.ts are STARFIELD's (hand-over).
 */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const { execFileSync } = require('node:child_process');

const APP = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'starfieldplus');
const PLANT = process.env.READABLE_PLANT || '';
const PLANTS = {
  'cell-left-to-disc': ['beacons.ts', 'return worldTiers(rho, id).beacon * beaconLight(rho);', 'return 0;', /RT2 RULE 3/],
  'cell-without-floor': ['beacons.ts', 'return worldTiers(rho, id).beacon * beaconLight(rho);', 'return worldTiers(rho, id).beacon * clamp01(rho / DISC_FROM);', /RT2 RULE 3/],
  'wake-ahead': ['beacons.ts', 'if (!(behind >= 0) || behind >= WAKE_TURN) return orbitLight;', 'if (!(Math.abs(behind) >= 0) || Math.abs(behind) >= WAKE_TURN) return orbitLight;', /RT2 RULE 4/],
  'wake-step': ['beacons.ts', 'const wake = peak - (peak - orbitLight) * ease(0, WAKE_TURN, behind);', 'const wake = peak - (peak - orbitLight) * (behind < WAKE_TURN / 2 ? 0 : 1);', /RT2 RULE 4/],
  'wake-never-fades': ['beacons.ts', 'const keep = 1 - ease(WAKE_FULL, WAKE_GONE, disc);', 'const keep = 1;', /RT2 RULE 4/],
  'wake-too-bright': ['beacons.ts', 'export const WAKE_PEAK = 0.8;', 'export const WAKE_PEAK = 1;', /RT2 RULE 4/],
  'behind-reversed': ['beacons.ts', 'const gap = bodyM - (dotE - e * Math.sin(dotE));', 'const gap = (dotE - e * Math.sin(dotE)) - bodyM;', /RT2 RULE 4 \(where/],
  'arc-other-way': ['beacons.ts', 'return 1 - (1 - ARC_FAR) * ease(near, far, depth);', 'return ARC_FAR + (1 - ARC_FAR) * ease(near, far, depth);', /RT2 RULE 5/],
  'arc-face-on-uneven': ['beacons.ts', 'if (!(far - near > 1e-9)) return 1;', 'if (far === near) return 0.5;', /RT2 RULE 5/],
};

if (process.env.READABLE_CHILD !== '1') {
  const run = (env) => {
    try {
      return { code: 0, out: execFileSync(process.execPath, [__filename], { env: { ...process.env, ...env, READABLE_CHILD: '1' }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 }) };
    } catch (error) {
      return { code: error.status ?? 1, out: String(error.stdout ?? '') + String(error.stderr ?? '') };
    }
  };
  const clean = run({});
  process.stdout.write(clean.out);
  assert.equal(clean.code, 0, 'the clean run is green');
  let caught = 0;
  for (const [name, plant] of Object.entries(PLANTS)) {
    const result = run({ READABLE_PLANT: name });
    const failed = result.out.split('\n').filter((line) => line.includes('FAIL'));
    const ok = result.code !== 0 && failed.some((line) => plant[3].test(line));
    console.log(`  ${ok ? 'red ' : 'MISS'} plant ${name}: ${failed.length} claim(s) failed${ok ? '' : ` - expected ${plant[3]}; got: ${failed.join(' | ') || result.out.slice(-300)}`}`);
    if (ok) caught += 1;
  }
  assert.equal(caught, Object.keys(PLANTS).length, `every plant is caught by its own claim (${caught} of ${Object.keys(PLANTS).length})`);
  console.log(`check-omega-readable: green, and ${caught} of ${Object.keys(PLANTS).length} plants red`);
  process.exit(0);
}

const ts = require('typescript');
const cache = new Map();
const load = (file) => {
  if (cache.has(file)) return cache.get(file).exports;
  let source = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const plant = PLANTS[PLANT];
  if (plant !== undefined && path.dirname(file) === APP && path.basename(file) === plant[0]) {
    assert.equal(source.split(plant[1]).length, 2, `the plant ${PLANT} finds its place`);
    source = source.replace(plant[1], plant[2]);
  }
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const near = Module.createRequire(file);
  const req = (spec) => {
    if (!spec.startsWith('.')) return near(spec);
    const target = path.resolve(path.dirname(file), spec);
    for (const f of [`${target}.ts`, path.join(target, 'index.ts'), target]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return load(f);
    throw new Error(`cannot resolve ${spec} from ${file}`);
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
};
const B = load(path.join(APP, 'beacons.ts'));

const fails = [];
const claim = (name, fn) => {
  try {
    fn();
    console.log(`  ok   ${name}`);
  } catch (error) {
    fails.push(name);
    console.log(`  FAIL ${name}: ${String(error.message).split('\n')[0]}`);
  }
};
const near = (got, want, tolerance, what) => assert.ok(Math.abs(got - want) <= tolerance, `${what}: ${got} is not within ${tolerance} of ${want}`);

claim('RT2 RULE 3: A BEACON IS A CELL OF ITS OWN: 0.55 at no size, the whole at half a cell, gone by 1.5 (1.65 at most), never under the floor in between; beacon + disc = 1; smooth', () => {
  let ends = 0;
  for (let id = 0; id < 300; id += 1) {
    near(B.beaconCell(0, id), B.BEACON_FLOOR, 1e-12, `a body of no size (world ${id})`);
    near(B.beaconCell(B.DISC_FROM * 0.5, id), B.BEACON_FLOOR + (1 - B.BEACON_FLOOR) * 0.5, 1e-12, 'a quarter cell');
    assert.ok(B.beaconCell(0.3, id) >= B.BEACON_FLOOR - 1e-12, `under half a cell the cell is never under the floor (world ${id})`);
    assert.equal(B.beaconCell(1.7, id), 0, `a disc of 1.7 cells needs no cell of its own (world ${id})`);
    const t = B.worldTiers(1.0, id);
    near(t.beacon + t.disc, 1, 1e-12, 'beacon + disc = 1');
    let was = B.beaconCell(0, id);
    for (let rho = 0.001; rho <= 2; rho += 0.001) {
      const now = B.beaconCell(rho, id);
      assert.ok(Math.abs(now - was) <= 0.02, `no step: ${was.toFixed(3)} to ${now.toFixed(3)} at ${rho.toFixed(3)} (world ${id})`);
      was = now;
    }
    ends += 1;
  }
  near(B.beaconCell(B.DISC_FROM, 5), B.beaconCell(B.DISC_FROM, 5), 0, 'a number');
  assert.equal(ends, 300);
});
claim('RT2 RULE 4: THE WAKE: at the body 0.8 of its light, the orbit\'s own at a quarter turn behind and ahead; no step; whole at 1 cell of disc, half at 2, none from 3', () => {
  const orbit = 0.2;
  const body = 1;
  near(B.wakeOf(0, orbit, body, 0), 0.8, 1e-12, 'at the body, a body of no size');
  near(B.wakeOf(0, orbit, body, 1), 0.8, 1e-12, 'at the body, a disc of one cell');
  near(B.wakeOf(B.WAKE_TURN, orbit, body, 0), orbit, 1e-12, 'a quarter turn behind');
  near(B.wakeOf(0.6, orbit, body, 0), orbit, 1e-12, 'far behind');
  near(B.wakeOf(-0.01, orbit, body, 0), orbit, 1e-12, 'just ahead of the body');
  near(B.wakeOf(-0.3, orbit, body, 0), orbit, 1e-12, 'well ahead of the body');
  near(B.wakeOf(0, orbit, body, 2), orbit + (0.8 - orbit) * 0.5, 1e-12, 'a disc of two cells: half the wake');
  near(B.wakeOf(0, orbit, body, 3), orbit, 1e-12, 'a disc of three cells: none');
  near(B.wakeOf(0, orbit, body, 9), orbit, 1e-12, 'a bigger disc: none');
  // a faint body's wake never goes under the orbit's own light
  assert.ok(B.wakeOf(0, 0.5, 0.2, 0) >= 0.5, 'a wake is never dimmer than the orbit');
  for (const disc of [0, 1, 1.5, 2, 2.5, 3]) {
    let was = B.wakeOf(0, orbit, body, disc);
    for (let behind = 0.0005; behind <= 0.3; behind += 0.0005) {
      const now = B.wakeOf(behind, orbit, body, disc);
      assert.ok(now <= was + 1e-12, `the wake only fades going back (disc ${disc}, ${behind.toFixed(4)})`);
      assert.ok(was - now <= 0.01, `no step: ${was.toFixed(4)} to ${now.toFixed(4)} (disc ${disc}, ${behind.toFixed(4)} turns behind)`);
      was = now;
    }
  }
  // the wake behind is brighter than the orbit ahead for every disc under 3 cells
  for (const disc of [0, 0.5, 1, 2, 2.9]) assert.ok(B.wakeOf(0.05, orbit, body, disc) > B.wakeOf(-0.05, orbit, body, disc), `the dots behind are brighter than those ahead (disc ${disc})`);
});
claim('RT2 RULE 4 (where behind is): behindOf is 0 at the body, 0.25 a quarter of the period behind, near 1 just ahead, on round and eccentric orbits alike', () => {
  const turn = Math.PI * 2;
  const solve = (m, e) => {
    let big = m;
    for (let pass = 0; pass < 60; pass += 1) big -= (big - e * Math.sin(big) - m) / (1 - e * Math.cos(big));
    return big;
  };
  for (const e of [0, 0.2, 0.5, 0.9]) {
    for (const bodyM of [-3, -1, 0, 0.7, 2.5, 3.1, 9]) {
      const at = (back) => B.behindOf(bodyM, solve(bodyM - back * turn, e), e);
      near(at(0), 0, 1e-9, `at the body (e ${e})`);
      near(at(0.25), 0.25, 1e-9, `a quarter of the period behind (e ${e})`);
      near(at(0.1), 0.1, 1e-9, `a tenth behind (e ${e})`);
      near(at(-0.1), 0.9, 1e-9, `a tenth ahead is 0.9 (e ${e})`);
      assert.equal(B.wakeOf(at(-0.1), 0.2, 1, 0), 0.2, `ahead of the body the dot keeps the orbit's own light (e ${e})`);
    }
  }
});
claim('RT2 RULE 5: THE NEAR ARC: 1 at the nearest dot, 0.5 at the farthest, smooth between; face-on all equal; a factor never above 1', () => {
  near(B.arcLight(10, 10, 14), 1, 1e-12, 'the nearest dot');
  near(B.arcLight(14, 10, 14), 0.5, 1e-12, 'the farthest dot');
  near(B.arcLight(12, 10, 14), 0.75, 1e-12, 'half way');
  assert.equal(B.arcLight(10, 10, 10), 1, 'face-on: all equal');
  assert.equal(B.arcLight(10.0000000001, 10, 10.0000000001), 1, 'face-on to rounding: all equal');
  let was = 1;
  for (let depth = 10; depth <= 14; depth += 0.001) {
    const now = B.arcLight(depth, 10, 14);
    assert.ok(now <= was + 1e-12 && was - now <= 0.01, `smooth and only dimmer going away: ${was.toFixed(4)} to ${now.toFixed(4)} at ${depth.toFixed(3)}`);
    assert.ok(now <= 1 && now >= 0.5 - 1e-12, 'between 0.5 and 1');
    was = now;
  }
  // a tilted orbit: its nearest dot is twice as bright as its farthest
  near(B.arcLight(10, 10, 14) / B.arcLight(14, 10, 14), 2, 1e-12, 'the nearest dot is twice the farthest');
});

console.log(fails.length === 0 ? 'claims: all green' : `claims: ${fails.length} failed`);
process.exit(fails.length === 0 ? 0 : 1);
