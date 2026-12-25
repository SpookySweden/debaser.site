// check-cyclical-aim-oval (Luke, 2026-12-12, live: an unlit giant "as you zoom it just goes black and points to another nearby
// galaxy, hovering shows no info"): a roll that starts with the pointer inside a galaxy's drawn oval, where the hover names it
// but more than AIM.reach cells off its middle, goes to THAT galaxy. Claims, for unlit giants first, then other kinds:
//   1. the first notch aims at the galaxy the hover names (before: it aimed at none, and the zoom left the galaxy behind);
//   2. notch by notch, the pointer held still, the galaxy stays where it was drawn against the pointer (within 1.5 cells) and
//      the hover keeps naming it;
//   3. the roll dives into it.
/*
 * Shares check-cyclical-dive's compiled folder; built with:
 *   npx tsc app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/def.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/backdrop.worker.ts app/lib/backdrops/knobs.ts app/lib/backdrops/engine.ts --outDir Temp/cyclical-dive-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 */
const assert = require('node:assert/strict');
const OUT = process.cwd() + '/Temp/cyclical-dive-out/backdrops';
const O = require(OUT + '/cyclical/dive.js'), S = require(OUT + '/cyclical/sim.js'), C = require(OUT + '/cyclical/cycle.js'), K = require(OUT + '/knobs.js');
const { CYCLICAL_DEF } = require(OUT + '/cyclical/def.js');
S.AUTO.on = false;
let t = C.CYCLE_EPOCH + 24 * 3600000 + 0.3 * 3600000;
S.CYCLICAL_CLOCK.now = () => t;
S.CYCLICAL_CLOCK.perf = () => t;
const [W, H] = [455, 256];
const v = K.parseValues(CYCLICAL_DEF, {});
const env = { w: W, h: H, pointer: null, solids: [], random: Math.random, ground: 0 };
const e = O.omegaEngine;
const steps = (s, n) => {
  for (let k = 0; k < n; k += 1) {
    t += 1000 / 60;
    e.step(s, v, env);
  }
};
// (On a black hole the roll aims at the hole: by one, a galaxy's oval can lie half under it.)
const byHole = (cosmos, p) => S.holesShown(cosmos, env).some((o) => Math.hypot(o.x - p.x, o.y - p.y) <= o.r + 1);
let passed = 0;
const ok = (cond, msg) => {
  assert.ok(cond, msg);
  passed += 1;
  console.log(`ok - ${msg}`);
};

// The galaxies to point at: unlit giants with a heart first (Luke's), then a spiral and a dwarf.
const s0 = e.init(env, v);
steps(s0, 2);
const lines = [];
for (let d = 0; d < s0.cosmos.cycle.matter.n; d += 1) if (s0.cosmos.rails.matterIn[d] !== 1) lines.push({ d, line: S.galaxyLine(s0.cosmos, d) });
const pick = (re, n) => lines.filter((g) => re.test(g.line)).slice(0, n);
const wanted = [...pick(/GIANT · IN A KNOT OF \d+ · UNLIT · HEART/, 6), ...pick(/SPIRAL/, 2), ...pick(/DWARF/, 1)];
ok(wanted.length >= 6, `galaxies to point at: ${wanted.length} (${wanted.filter((g) => /UNLIT/.test(g.line)).length} unlit giants)`);

let tried = 0;
for (const g of wanted) {
  for (const z of [10, 20]) {
    const s = e.init(env, v);
    steps(s, 2);
    S.centreOnDot(s.cosmos, g.d, z);
    env.pointer = { x: W >> 1, y: H >> 1, down: false };
    steps(s, 4);
    // A cell inside its oval, more than AIM.reach off its middle, where the hover names it (round the oval, outward).
    const mid = S.dotAt(s.cosmos, g.d, env);
    let spot = null;
    for (let r = S.AIM.reach + 1; r <= 12 && spot === null; r += 1) {
      for (let a = 0; a < 8 && spot === null; a += 1) {
        const p = { x: Math.round(mid.x + r * Math.cos((a * Math.PI) / 4)), y: Math.round(mid.y + r * Math.sin((a * Math.PI) / 4)) };
        if (Math.hypot(p.x - mid.x, p.y - mid.y) <= S.AIM.reach + 0.5) continue;
        if (S.hoverDot(s.cosmos, p.x, p.y, env) === g.d && S.dotUnder(s.cosmos, p.x, p.y, env, S.AIM.reach) < 0 && !byHole(s.cosmos, p)) spot = p;
      }
    }
    if (spot === null) continue;
    tried += 1;
    env.pointer = { ...spot, down: false };
    const off0 = { x: mid.x - spot.x, y: mid.y - spot.y };
    let worst = 0;
    let lost = -1;
    let notches = 0;
    let firstAim = null;
    for (let k = 0; k < 60 && s.rung === 'cosmos'; k += 1) {
      e.action(s, 'wheel-in', v, env);
      notches += 1;
      if (k === 0) firstAim = s.cosmos.root.aim ? s.cosmos.root.aim.dot : -1;
      steps(s, 6);
      if (s.rung !== 'cosmos') break;
      const at = S.dotAt(s.cosmos, g.d, env);
      worst = Math.max(worst, Math.hypot(at.x - spot.x - off0.x, at.y - spot.y - off0.y));
      if (lost < 0 && S.hoverDot(s.cosmos, spot.x, spot.y, env) !== g.d) lost = k;
    }
    const tag = `${g.line} (dot ${g.d}, zoom ${z}, pointer ${Math.hypot(off0.x, off0.y).toFixed(1)} cells off its middle)`;
    ok(firstAim === g.d, `1. ${tag}: the first notch aims at it (aimed at ${firstAim})`);
    ok(worst <= 1.5 && lost < 0, `2. ${tag}: held where it was drawn against the pointer (worst ${worst.toFixed(2)} cells), the hover naming it all the way${lost >= 0 ? ` (lost at notch ${lost})` : ''}`);
    ok(s.rung !== 'cosmos' && s.dot === g.d, `3. ${tag}: the roll dives into it after ${notches} notches (into ${s.dot})`);
  }
}
ok(tried >= 8, `pointed at ${tried} galaxies off their middles`);
console.log(`check-cyclical-aim-oval: ${passed} passed`);
