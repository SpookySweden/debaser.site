/**
 * TRUE BODIES, L1's GLARE DRAWN (SCALE-STRETCH 17.2, card 4's last part): `beacons.ts` `glareCross` / `glareFor`, and the exact
 * lines that put it in the sky, proved on a PATCHED COPY of `sim.ts` held in this file (`HOOK`: sim.ts is STARFIELD's until G1
 * lands; the same lines go in then, from the hand-over). Nothing here changes a pixel of the shipped sky.
 *
 *   1. THE CROSS: four equal arms, `ceil(arm)` cells each, never the sun's own cell; the light is at most the strength, falls along
 *      the arm, and a growing arm brightens its last cell in (no cell switches on: no step of a thousandth of a cell moves a cell's
 *      light, or the cross's total, by more than 1 %).
 *   2. THE GLARE: none while STARS is 1; none while the sun is wholly a SPARK or wholly open; by the sun's light, never its disc
 *      (equal light, equal cross); a hot giant's arms longer than a cool dwarf's; longer and brighter every roll nearer.
 *   3. THE SKY (OMEGA, patched sim): with the gear off the sky is pixel for pixel today's; with the gear on (`gearStars(true)`), between the SPARK and the HALO,
 *      a plus of cells lights beyond the one-cell glint (arms of 2 or more cells on a row and a column through the sun's cell), the
 *      sun's own cell untouched; BEACONS off, or plain STARFIELD (not OMEGA): untouched.
 * Run: node Temp/check-omega-glare.cjs (the clean run, then every plant: each must fail on its own claim).
 */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const { execFileSync } = require('node:child_process');

const APP = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'starfieldplus');
const PLANT = process.env.GLARE_PLANT || '';

/** The exact lines for sim.ts (STARFIELD's, after G1): each `from` is in sim.ts exactly once, as it stands on main. */
/** G1 step 1 (0fac515a) is on main: `RATIOS` is imported and every system but the followed one is drawn `gearG` times farther in the frame, so nothing is stood in for here. */
const BASE = []; // (unused now: the hook is in sim.ts itself)
const HOOK = [
  // (2026-12-19: STARFIELD's RT2 imports more of beacons.ts (arcLight, behindOf, wakeOf, WAKE_PEAK) and its code stays when the glare hook is taken out, so both sides keep them.)
  // (The import line is left alone when the hook is taken out: a name imported and not used changes nothing.)
  [
    'const spark = sunInFront && staged ? loud * sparkWeight(stageR, k) : 0;',
    'const spark = sunInFront && staged ? loud * (BEACONS.on && state.features.omega && spread ? sunTiers(stageR, k, gearG).spark : sparkWeight(stageR, k)) : 0;',
  ],
  // (THE NEAR WAYS, 2026-12-25: their hard point, off with their switch, stands between the glare and the halo.)
  // (SUNS LIVE AND DIE, 2026-12-23: a sun's width, heat and disc are its own of now, and a dead one has no cross.)
  [
    '      farCell(farCells, pixels, w, h, cx, cy + 1, armCol);\n    }\n    if (ahead > 0 && mine > 0.02 && sunInFront',
    '      farCell(farCells, pixels, w, h, cx, cy + 1, armCol);\n    }\n' +
      '    // SCALE STRETCH L1, the GLARE (OMEGA): a sun still one cell, far or inside the old reach, its cross lengthening and\n' +
      '    // brightening as you fall toward it (`beacons.ts` `glareFor`: in as the SPARK goes, out as the HALO opens). Only a sun drawn\n' +
      '    // gearG times farther in the frame (`spread`: the gear on, not the followed sun); gear off, nothing here runs.\n' +
      '    if (BEACONS.on && state.features.omega && spread && sunInFront && !dead) {\n' +
      '      const cells = glareFor(stageR, k, gearG, (state.rushing ? system.radius : system.radius / state.span) * wideNow, kelvinOf(sun === null ? system.heat : heatNow * cool), GLARE_CELLS);\n' +
      '      const gx = Math.round(where.sx - 0.5), gy = Math.round(where.sy - 0.5);\n' +
      '      for (let c = 0; c < cells; c += 1) farCell(farCells, pixels, w, h, gx + GLARE_CELLS.dx[c], gy + GLARE_CELLS.dy[c], mix(farGround, signature, GLARE_CELLS.w[c] * fade));\n' +
      '    } else if (BEACONS.on && state.features.omega && RATIOS.SUN !== 1 && sunInFront && !dead) {\n' +
      '      // THE SUN KEEPS ITS CROSS INSIDE ITS OWN SYSTEM (SCALE-STRETCH 23.4 rule 2): at true size the sun you are in is under a cell, so its cross\n' +
      '      // (its own at the end of its fall) and its cell at full light hand over to its disc by 6 cells of radius. Only with trueSun on.\n' +
      '      // (And out of its system it fades to a SPARK as any sun does: from the far end of its galaxy no cross stands over it.)\n' +
      '      const disc = (radiusNow * size * focal) / depth;\n' +
      '      const shown = 1 - sunTiers(stageR, k, gearG).spark;\n' +
      '      const cells = ownCrossFor((state.rushing ? system.radius : system.radius / state.span) * wideNow, kelvinOf(sun === null ? system.heat : heatNow * cool), disc, GLARE_CELLS, fallOf(stageR, k, gearG), shown);\n' +
      '      const gx = Math.round(where.sx - 0.5), gy = Math.round(where.sy - 0.5);\n' +
      '      const keep = ownCrossWeight(disc) * shown;\n' +
      '      if (keep > 0) farCell(farCells, pixels, w, h, gx, gy, mix(farGround, signature, keep * fade));\n' +
      '      for (let c = 0; c < cells; c += 1) farCell(farCells, pixels, w, h, gx + GLARE_CELLS.dx[c], gy + GLARE_CELLS.dy[c], mix(farGround, signature, GLARE_CELLS.w[c] * fade));\n' +
      '    }\n' +
      '    if (ahead > 0 && mine > 0.02 && sunInFront', // (NEAR WAYS, off: what stands after the hook now)
  ],
];

const PLANTS = {
  // Rule 1 (23.4): the arm's line as it was (the light leads, the nearness follows).
  'thinker-first-line': ['beacons.ts', 'arm: ARM_LEAST + (ARM_MOST - ARM_LEAST) * 10 ** (near - 1) * (0.45 + 0.55 * own),', 'arm: ARM_LEAST + (ARM_MOST - ARM_LEAST) * (0.25 + 0.75 * near) * (0.45 + 0.55 * own),', /RT1 RULE 1/],
  'old-arm-line': ['beacons.ts', 'arm: ARM_LEAST + (ARM_MOST - ARM_LEAST) * 10 ** (near - 1) * (0.45 + 0.55 * own),', 'arm: ARM_LEAST + (ARM_MOST - ARM_LEAST) * own * (0.35 + 0.65 * near),', /RT1 RULE 1/],
  'light-with-own': ['beacons.ts', 'light: GLARE_LIGHT_FROM + (GLARE_LIGHT_TO - GLARE_LIGHT_FROM) * near,', 'light: GLARE_LIGHT_FROM + (GLARE_LIGHT_TO - GLARE_LIGHT_FROM) * near * (0.6 + 0.4 * own),', /RT1 RULE 1/],
  // Rule 2: the sun's cross given up inside its own system.
  'own-cross-dropped': ['beacons.ts', 'export const ownCrossWeight = (disc: number): number => 1 - ease(OWN_FULL, OWN_GONE, disc);', 'export const ownCrossWeight = (disc: number): number => 0;', /RT1 RULE 2/],
  // Rule 2: the hand-over to the disc a step.
  'own-cross-step': ['beacons.ts', 'export const ownCrossWeight = (disc: number): number => 1 - ease(OWN_FULL, OWN_GONE, disc);', 'export const ownCrossWeight = (disc: number): number => (disc < (OWN_FULL + OWN_GONE) / 2 ? 1 : 0);', /RT1 RULE 2/],
  // The cross: an arm's last cell switched on whole.
  step: ['beacons.ts', 'out.w[n] = strength * cover * (1 - (s - 0.5) / (arm + 0.5));', 'out.w[n] = strength * (1 - (s - 1) / Math.ceil(arm));', /1\. THE CROSS: no step/],
  // The glare sized by the disc, not the light.
  disc: ['beacons.ts', '  const light = lightOfSun(radius, kelvin);\n  // The faintest', '  const light = radius * radius;\n  // The faintest', /2\. THE GLARE: equal light/],
  // The light not falling along the arm.
  flat: ['beacons.ts', 'out.w[n] = strength * cover * (1 - (s - 0.5) / (arm + 0.5));', 'out.w[n] = strength * cover;', /1\. THE CROSS: the light falls/],
  // One arm gone.
  lopsided: ['beacons.ts', '[[1, 0], [-1, 0], [0, 1], [0, -1]]', '[[1, 0], [-1, 0], [0, 1]]', /1\. THE CROSS: four equal arms/],
  // The sun's own cell taken into the cross.
  centre: ['beacons.ts', 'for (let s = 1; s <= reach; s += 1) {', 'for (let s = 0; s <= reach; s += 1) {', /1\. THE CROSS: four equal arms/],
  // STARS 1 not left alone.
  stars1: ['beacons.ts', '  if (stars <= 1) return 0;\n  const tiers = sunTiers(r, k, stars);', '  const tiers = sunTiers(r, k, 211);', /2\. THE GLARE: none while STARS is 1/],
  // The cross at the SPARK's weight, not the GLARE's.
  wrongtier: ['beacons.ts', 'return glareCross(out, g.arm, tiers.glare * g.light);', 'return glareCross(out, g.arm, tiers.spark * g.light);', /2\. THE GLARE: none while the sun is wholly/],
  // Rule 2's call not in the sky.
  'own-unwired': ['HOOK', 'RATIOS.SUN !== 1 && sunInFront && !dead', 'false && sunInFront && !dead', /RT1 RULE 2 \(the sky\)/],
  // The hook not in the sky.
  unwired: ['HOOK', 'spread && sunInFront && !dead', 'false && sunInFront && !dead', /3\. THE SKY: a plus/],
};

if (process.env.GLARE_CHILD !== '1') {
  const run = (env) => {
    try {
      return { code: 0, out: execFileSync(process.execPath, [__filename], { env: { ...process.env, ...env, GLARE_CHILD: '1' }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) };
    } catch (error) {
      return { code: error.status ?? 1, out: String(error.stdout ?? '') + String(error.stderr ?? '') };
    }
  };
  const clean = run({});
  process.stdout.write(clean.out);
  assert.equal(clean.code, 0, 'the clean run is green');
  let caught = 0;
  for (const [name, plant] of Object.entries(PLANTS)) {
    const result = run({ GLARE_PLANT: name });
    const failed = result.out.split('\n').filter((line) => line.includes('FAIL'));
    const ok = result.code !== 0 && failed.some((line) => plant[3].test(line));
    console.log(`  ${ok ? 'red ' : 'MISS'} plant ${name}: ${failed.length} claim(s) failed${ok ? '' : ` — expected ${plant[3]}; got: ${failed.join(' | ') || result.out.slice(-300)}`}`);
    if (ok) caught += 1;
  }
  assert.equal(caught, Object.keys(PLANTS).length, `every plant is caught by its own claim (${caught} of ${Object.keys(PLANTS).length})`);
  console.log(`check-omega-glare: green, and ${caught} of ${Object.keys(PLANTS).length} plants red`);
  process.exit(0);
}

// ---- The child. ----
const ts = require('typescript');
const { isPiece, pieceWith } = require('./omega-sim.cjs');
const makeLoader = (mode) => {
  const hooked = mode === 'hooked';
  const cache = new Map();
  const load = (file) => {
    if (cache.has(file)) return cache.get(file).exports;
    let source = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    const base = path.basename(file);
    const here = path.dirname(file) === APP;
    // sim.ts as it stands holds the hook (TRUE BODIES pushed it with this check). The baseline world is sim.ts with the hook taken
    // back out (each `to` put back as its `from`), so the two skies differ by the hook alone.
    // (sim.ts or the piece cut from it that holds the line: Temp/omega-sim.cjs, which also says when a line is not there exactly once.)
    if (here && isPiece(file) && !hooked) {
      for (const [from, to] of HOOK) if (pieceWith(APP, to) === file) source = source.replace(to, () => from);
    }
    const plant = PLANTS[PLANT];
    if (plant !== undefined && here) {
      if (plant[0] === base) {
        assert.equal(source.split(plant[1]).length, 2, `the plant ${PLANT} finds its place`);
        source = source.replace(plant[1], plant[2]);
      } else if (plant[0] === 'HOOK' && isPiece(file) && hooked && pieceWith(APP, plant[1]) === file) {
        assert.equal(source.split(plant[1]).length, 2, `the plant ${PLANT} finds its place in the hook`);
        source = source.replace(plant[1], plant[2]);
      }
    }
    const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText;
    const mod = { exports: {} };
    cache.set(file, mod);
    const near = Module.createRequire(file);
    const req = (spec) => {
      if (!spec.startsWith('.')) return near(spec);
      const target = path.resolve(path.dirname(file), spec);
      for (const f of [`${target}.ts`, `${target}.tsx`, path.join(target, 'index.ts'), target]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f.endsWith('.json') ? near(f) : load(f);
      throw new Error(`cannot resolve ${spec} from ${file}`);
    };
    new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
    return mod.exports;
  };
  return load;
};
// The pure parts are tested in the hooked world too (one beacons.ts instance there); the unhooked world is the baseline sky.
const loadHooked = makeLoader('hooked');
const loadPlain = makeLoader('base');
const loadRaw = makeLoader('raw');
const B = loadHooked(path.join(APP, 'beacons.ts'));
const S = loadHooked(path.join(APP, 'stages.ts'));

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

const STARS = 211;
const cellsOf = (out, n) => Array.from({ length: n }, (_, i) => ({ dx: out.dx[i], dy: out.dy[i], w: out.w[i] }));
const crossOf = (arm, strength) => {
  const out = B.newGlareCells();
  return cellsOf(out, B.glareCross(out, arm, strength));
};
const total = (cells) => cells.reduce((sum, c) => sum + c.w, 0);

// ---- 1. THE CROSS ----
claim('1. THE CROSS: four equal arms of ceil(arm) cells, never the sun\'s own cell', () => {
  for (const arm of [1, 1.2, 2.5, 3, 6.9, 7]) {
    const cells = crossOf(arm, 1);
    assert.equal(cells.length, 4 * Math.ceil(arm), `arm ${arm}: ${cells.length} cells`);
    assert.ok(cells.every((c) => c.dx !== 0 || c.dy !== 0), `arm ${arm}: the sun's own cell is not in the cross`);
    const arms = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([ax, ay]) => cells.filter((c) => c.dx * ax + c.dy * ay > 0 && (ax === 0 ? c.dx === 0 : c.dy === 0)));
    for (const one of arms) {
      assert.equal(one.length, Math.ceil(arm), `arm ${arm}: each arm has ${Math.ceil(arm)} cells`);
      near(total(one), total(arms[0]), 1e-6, `arm ${arm}: the arms are as bright as each other`);
    }
  }
  assert.equal(crossOf(0, 1).length, 0);
  assert.equal(crossOf(3, 0).length, 0);
});
function near(got, want, tolerance, what) {
  assert.ok(Math.abs(got - want) <= tolerance, `${what}: ${got} is not within ${tolerance} of ${want}`);
}
claim('1. THE CROSS: the light falls along the arm, never past the strength', () => {
  for (const arm of [2, 3.5, 6]) {
    const cells = crossOf(arm, 0.8);
    const right = cells.filter((c) => c.dy === 0 && c.dx > 0).sort((a, b) => a.dx - b.dx);
    for (let i = 0; i < right.length; i += 1) {
      assert.ok(right[i].w <= 0.8 + 1e-6 && right[i].w > 0, `arm ${arm}, cell ${i + 1}: ${right[i].w}`);
      if (i > 0) assert.ok(right[i].w < right[i - 1].w, `arm ${arm}: cell ${i + 1} is dimmer than cell ${i}`);
    }
  }
});
claim('1. THE CROSS: no step: a growing arm brightens its last cell in; no thousandth of a cell moves a cell or the total by over 1 %', () => {
  let before = null;
  for (let arm = 1; arm <= 7; arm += 0.001) {
    const cells = crossOf(arm, 1);
    if (before !== null) {
      assert.ok(Math.abs(total(cells) - total(before.cells)) <= 0.01 * Math.max(1, total(before.cells)), `the total steps at arm ${arm.toFixed(3)}`);
      const was = new Map(before.cells.map((c) => [`${c.dx},${c.dy}`, c.w]));
      for (const c of cells) {
        // (A cell that comes in does so from nothing: it was not there, and its first light is under 1 %.)
        const had = was.get(`${c.dx},${c.dy}`) ?? 0;
        assert.ok(Math.abs(c.w - had) <= 0.01, `cell (${c.dx}, ${c.dy}) steps at arm ${arm.toFixed(3)}: ${had} to ${c.w}`);
      }
    }
    before = { arm, cells };
  }
});

// ---- 2. THE GLARE ----
const kelvinHot = 30000;
const kelvinCool = 3500;
const out = B.newGlareCells();
const glareAt = (r, k, stars, radius, kelvin) => cellsOf(out, B.glareFor(r, k, stars, radius, kelvin, out));
claim('2. THE GLARE: none while STARS is 1, at any size on the screen', () => {
  for (let r = 0.001; r < 50; r *= 1.05) assert.equal(glareAt(r, 3, 1, 1, 5772).length, 0, `size ${r}`);
});
claim('2. THE GLARE: none while the sun is wholly a SPARK or wholly open; some between', () => {
  const k = 7;
  const middle = S.SPARK_AT * (1 + S.offsetOf(k));
  assert.equal(glareAt(middle * 0.7 / STARS, k, STARS, 1, 5772).length, 0, 'wholly a SPARK');
  assert.equal(glareAt(middle * 1.5, k, STARS, 1, 5772).length, 0, 'wholly open');
  assert.ok(glareAt(middle / Math.sqrt(STARS) * 0.9, k, STARS, 1, 5772).length > 0, 'between');
});
claim('2. THE GLARE: equal light, equal cross (by its light, never its disc); a hot giant\'s arms longer than a cool dwarf\'s', () => {
  const k = 9;
  const middle = S.SPARK_AT * (1 + S.offsetOf(k));
  const r = middle * 0.45;
  // (A sun twice the size at 0.5**0.5 ... the Sun's light is radius^2 x (T / 5772)^4: radius 2 at T/sqrt(2) shines as radius 1 at T.)
  const a = glareAt(r, k, STARS, 1, 5772);
  const b = glareAt(r, k, STARS, 2, 5772 / Math.SQRT2);
  assert.equal(a.length, b.length, 'the same number of cells');
  for (let i = 0; i < a.length; i += 1) near(a[i].w, b[i].w, 1e-5, `cell ${i} of equal light`);
  const hot = glareAt(r, k, STARS, 6, kelvinHot);
  const cool = glareAt(r, k, STARS, 0.5, kelvinCool);
  assert.ok(hot.length > cool.length, `a hot giant's cross (${hot.length} cells) is longer than a cool dwarf's (${cool.length})`);
});
claim('RT1 RULE 1: NEARNESS LEADS THE GLARE (the whole grid of lights and nearness): the sun at least a third further through its fall has the longer arm AND the brighter cell; equally near the arm grows with its light and the cells are equal', () => {
  // A grid of suns from a hundredth of the Sun's light to ten thousand Suns (a quarter of a decade apart), and the fall from 0 to 1 by fiftieths.
  const suns = [];
  for (let i = 0; i <= 24; i += 1) suns.push([1, 5772 * 10 ** ((-2 + i * 0.25) / 4)]);
  const falls = [];
  for (let i = 0; i <= 50; i += 1) falls.push(i / 50);
  const grid = [];
  for (const sun of suns) for (const fall of falls) grid.push({ own: suns.indexOf(sun), fall, g: B.glareOf(sun[0], sun[1], fall) });
  let pairs = 0;
  let worst = Infinity;
  for (const a of grid) {
    for (const b of grid) {
      if (b.fall >= a.fall + 1 / 3 - 1e-9) {
        pairs += 1;
        worst = Math.min(worst, b.g.arm - a.g.arm);
        assert.ok(b.g.arm > a.g.arm, `a sun ${b.fall.toFixed(2)} through its fall (light step ${b.own}, arm ${b.g.arm.toFixed(3)}) has a longer arm than one ${a.fall.toFixed(2)} through (light step ${a.own}, arm ${a.g.arm.toFixed(3)})`);
        assert.ok(b.g.light > a.g.light, 'and a brighter cell');
      }
      if (b.fall === a.fall && b.own > a.own) {
        assert.ok(b.g.arm > a.g.arm, 'equally near the brighter sun has the longer arm');
        assert.equal(b.g.light, a.g.light, 'equally near the cells are equal');
      }
    }
  }
  assert.ok(pairs > 100000, `the grid held ${pairs} pairs`);
  assert.ok(worst > 0.01, `the least margin over the grid is ${worst.toFixed(3)} of a cell`);
  // The section's own figures: blue (own 0.72) 1.51 at the start, 2.61 halfway, 6.08 at the end; red (0.27) 1.36, 2.14, 4.59.
  assert.ok(B.glareOf(1, 3500, 0.5).arm > B.glareOf(1, 20000, 0).arm, 'a red sun halfway through its fall has a longer cross than a blue one at the start of its');
});
claim('RT1 RULE 2: THE SUN KEEPS ITS CROSS INSIDE ITS OWN SYSTEM: full under 2 cells of disc, gone by 6, smooth; its arms the end of its fall\'s', () => {
  assert.equal(B.ownCrossWeight(0), 1);
  assert.equal(B.ownCrossWeight(B.OWN_FULL), 1);
  assert.equal(B.ownCrossWeight(B.OWN_GONE), 0);
  assert.equal(B.ownCrossWeight(50), 0);
  let was = 1;
  for (let disc = 0; disc <= 8; disc += 0.001) {
    const w = B.ownCrossWeight(disc);
    assert.ok(w <= was + 1e-12, `the weight only falls as the disc grows (${disc.toFixed(3)})`);
    assert.ok(was - w <= 0.01, `no step: ${was.toFixed(4)} to ${w.toFixed(4)} at ${disc.toFixed(3)}`);
    was = w;
  }
  for (const sun of [[0.3, 3300], [1, 5772], [8, 12000], [30, 30000]]) {
    const cells = B.newGlareCells();
    const n = B.ownCrossFor(sun[0], sun[1], 1, cells);
    assert.ok(n >= 4, `the sun ${sun} has a cross of ${n} cells under 2 cells of disc`);
    const full = B.glareOf(sun[0], sun[1], 1);
    assert.ok(Math.max(...cellsOf(cells, n).map((c) => c.w)) <= full.light + 1e-6, 'its brightest cell is the glare\'s light at the end of its fall');
    assert.equal(B.ownCrossFor(sun[0], sun[1], 7, cells), 0, 'none once its disc is over 6 cells');
    // (2026-12-22: and pulled back out of its system it goes as every other sun's cross goes.)
    assert.equal(B.ownCrossFor(sun[0], sun[1], 0.1, cells, 0, 0), 0, 'none once the sun is a SPARK again');
    assert.ok(B.ownCrossFor(sun[0], sun[1], 0.1, cells, 0.2, 1) < B.ownCrossFor(sun[0], sun[1], 0.1, cells, 1, 1), 'and shorter the farther out it is');
  }
});
claim('2. THE GLARE: longer and brighter with every roll nearer (the arm, and the cell next to the sun, between the two hand-overs)', () => {
  const k = 4;
  let lastArm = 0;
  const arms = [];
  for (let r = 1.5 / STARS; r <= 0.95; r *= 1.25) {
    const cells = glareAt(r, k, STARS, 4, 9000);
    arms.push(cells.length / 4);
  }
  // (Where the cross is in, in its middle: the length never shortens while the sun grows on the screen.)
  const inside = arms.slice(2, arms.length - 2);
  for (const n of inside) {
    assert.ok(n >= lastArm, `the arm shortens (${lastArm} to ${n}): ${arms.join(' ')}`);
    lastArm = n;
  }
  assert.ok(inside[inside.length - 1] > inside[0], `the arm lengthens over the fall: ${arms.join(' ')}`);
});

// ---- 3. THE SKY ----
{
  const E = loadHooked(path.join(APP, '..', 'engine.ts'));
  const D = loadHooked(path.join(APP, 'def.ts'));
  const K = loadHooked(path.join(APP, '..', 'knobs.ts'));
  const [W, H] = [320, 180];
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  const V = K.parseValues(D.STARFIELD_PLUS_DEF, { ...D.STARFIELD_PLUS_OLD_DEFAULTS, spin: 0, dust: 0, moments: 0, music: 0, nebulae: 0, galaxy: 0, glow: 0, stars: 0, systems: 160, detail: 'low', twinkle: 0 });
  const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };
  const L = (p) => (p & 255) + ((p >>> 8) & 255) + ((p >>> 16) & 255);
  const sky = (load, stars, omega, beacons, zoom) => {
    const ST = load(path.join(APP, 'sim.ts'));
    const SR = load(path.join(APP, 'stretch.ts'));
    SR.trueSun(false); // (TRUE BODIES, 2026-12-19: the true width loads ON; this claim is about the glare of the sky with it off, as shipped before)
    SR.trueMoons(false);
    const BC = load(path.join(APP, 'beacons.ts'));
    BC.BEACONS.on = beacons;
    SR.gearStars(stars > 1);
    try {
      const engine = ST.starfieldplusEngine;
      const state = omega ? ST.newStars(W, H, { atlas: null }) : ST.newStars(W, H);
      engine.step(state, V, env, 1 / 60);
      const k = state.systems.findIndex((s, i) => i < V.systems && s.planets.length >= 3);
      ST.goTo(state, k, V, -1);
      for (let n = 0; n < 900 && state.visit.arrive < 1; n += 1) engine.step(state, V, env, 1 / 60);
      for (let n = 0; n < 30; n += 1) {
        state.visit.zoom = zoom;
        state.visit.shown = zoom;
        engine.step(state, V, env, 1 / 60);
      }
      const px = new Uint32Array(W * H);
      engine.render(state, V, px, palette, env);
      return px;
    } finally {
      SR.gearStars(false);
      BC.BEACONS.on = true;
    }
  };
  const same = (a, b) => a.every((p, i) => p === b[i]);
  const ZOOMS = [0.15, 0.22, 0.33, 0.5, 0.75, 1.1, 1.7, 2.5, 3.7, 5.5, 8, 12];
  claim('3. THE SKY: with the gear off the sky is today\'s, pixel for pixel, at every size (the hook changes nothing)', () => {
    for (const zoom of ZOOMS) assert.ok(same(sky(loadRaw, 1, true, true, zoom), sky(loadHooked, 1, true, true, zoom)), `zoom ${zoom} differs`);
  });
  claim('3. THE SKY: a plus of cells lights beyond the glint with the gear on (arms of 2 or more on a row and a column through the sun\'s cell), the sun\'s own cell untouched', () => {
    let best = 0;
    let said = '';
    for (const zoom of ZOOMS) {
      const a = sky(loadPlain, 3, true, true, zoom);
      const b = sky(loadHooked, 3, true, true, zoom);
      const lit = new Set();
      for (let i = 0; i < a.length; i += 1) if (L(b[i]) > L(a[i])) lit.add(i);
      // The sun's cell: an unchanged lit cell with changed (newly lit) cells running out from it on all four sides.
      for (let i = 0; i < a.length; i += 1) {
        if (lit.has(i) || L(a[i]) === 0) continue;
        const [x, y] = [i % W, Math.floor(i / W)];
        const arm = (dx, dy) => {
          let n = 0;
          while (n < 8 && lit.has((y + dy * (n + 1)) * W + x + dx * (n + 1))) n += 1;
          return n;
        };
        const arms = [arm(1, 0), arm(-1, 0), arm(0, 1), arm(0, -1)];
        const score = Math.min(...arms);
        if (score > best) {
          best = score;
          said = `zoom ${zoom}: arms ${arms.join(',')} about (${x}, ${y})`;
        }
        if (arms.every((n) => n >= 1) && b[i] !== a[i]) throw new Error(`the sun's own cell changed at (${x}, ${y})`);
      }
    }
    assert.ok(best >= 2, `a plus of arms of 2 or more (best ${best}${said ? `: ${said}` : ''})`);
  });
  claim('RT1 RULE 2 (the sky): with trueSun and the gear on, in the system\'s own view the sun has its own cell lit and a cross of at least four cells (a cool dwarf, a Sun-like, a hot giant)', () => {
    const own = (load, k) => {
      const SRx = load(path.join(APP, 'stretch.ts'));
      const BC = load(path.join(APP, 'beacons.ts'));
      const ST = load(path.join(APP, 'sim.ts'));
      BC.BEACONS.on = true;
      SRx.gearStars(true);
      SRx.trueSun(true);
      try {
        const engine = ST.starfieldplusEngine;
        const state = ST.newStars(W, H, { atlas: null, features: { omega: true, terrain: false, skySound: false } });
        ST.goTo(state, k, V, -1);
        const frame = () => { engine.step(state, V, env, 1 / 60); engine.render(state, V, new Uint32Array(W * H), palette, env); };
        for (let n = 0; n < 4000 && (n < 1 || state.visit.arrive < 1); n += 1) frame();
        for (let n = 0; n < 60; n += 1) frame();
        const px = new Uint32Array(W * H);
        engine.render(state, V, px, palette, env);
        // (A sun past the old reach has no last place; the visit puts the sun it follows at the view's middle.)
        const known = Number.isFinite(state.lastX[k]);
        return { px, cx: known ? Math.round(state.lastX[k] - 0.5) : Math.round(W / 2 - 0.5), cy: known ? Math.round(state.lastY[k] - 0.5) : Math.round(H / 2 - 0.5), state };
      } finally {
        SRx.gearStars(false);
        SRx.trueSun(false);
      }
    };
    const probeState = loadPlain(path.join(APP, 'sim.ts')).newStars(W, H, { atlas: null, features: { omega: true, terrain: false, skySound: false } });
    const pool = probeState.systems.map((sy, i) => [i, sy.heat]).filter(([i]) => i < V.systems && probeState.systems[i].planets.length >= 2);
    pool.sort((a, b) => a[1] - b[1]);
    const picks = [pool[0][0], pool[Math.floor(pool.length / 2)][0], pool[pool.length - 1][0]];
    for (const k of picks) {
      const a = own(loadPlain, k);
      const b = own(loadHooked, k);
      assert.ok(Number.isFinite(a.cx) && a.cx >= 0 && a.cx < W, `system ${k}: the sun is drawn in the view (${a.cx}, ${a.cy})`);
      const at = (px, x, y) => (x >= 0 && x < W && y >= 0 && y < H ? px[y * W + x] : 0);
      // (The cell is the sun's own: the body draws it, and the glare's call lays it at full light under it: never dimmer than without the cross.)
      assert.ok(L(at(b.px, b.cx, b.cy)) >= L(at(a.px, a.cx, a.cy)) && L(at(b.px, b.cx, b.cy)) > 0, `system ${k}: the sun's own cell is lit (${L(at(b.px, b.cx, b.cy))} against ${L(at(a.px, a.cx, a.cy))} without the cross)`);
      let lit = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) if (L(at(b.px, b.cx + dx, b.cy + dy)) > L(at(a.px, a.cx + dx, a.cy + dy))) lit += 1;
      assert.ok(lit >= 4, `system ${k}: the cross lights at least four cells beyond the sun's own (${lit} of the eight nearest)`);
    }
  });
  claim('3. THE SKY: BEACONS off, and plain STARFIELD (not OMEGA), are untouched with the gear on', () => {
    for (const zoom of [0.33, 1.1, 3.7]) {
      assert.ok(same(sky(loadPlain, 3, true, false, zoom), sky(loadHooked, 3, true, false, zoom)), `beacons off at zoom ${zoom}`);
      assert.ok(same(sky(loadPlain, 3, false, true, zoom), sky(loadHooked, 3, false, true, zoom)), `plain STARFIELD at zoom ${zoom}`);
    }
  });
}

console.log(fails.length === 0 ? 'claims: all green' : `claims: ${fails.length} failed`);
process.exit(fails.length === 0 ? 0 : 1);
