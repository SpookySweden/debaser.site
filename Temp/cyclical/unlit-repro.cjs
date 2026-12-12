// Luke, 2026-12-12 (live, cd21547d): an UNLIT giant galaxy in a knot can't be entered: "as you zoom it just goes black and points
// to another nearby galaxy, hovering shows no info". This finds giants with a heart (unlit first) and, for each, points at it on
// the web and rolls in, logging what the hover says and which galaxy the roll is aimed at / dives into.
//   node Temp/cyclical/unlit-repro.cjs [count]
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(ROOT, 'Temp', 'unlit-repro-out');
if (!process.env.NO_TSC) execFileSync(process.execPath, [path.join(ROOT, 'node_modules/typescript/bin/tsc'), 'app/lib/backdrops/cyclical/dive.ts', 'app/lib/backdrops/cyclical/def.ts', '--outDir', OUT, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--lib', 'es2023,dom,dom.iterable', '--skipLibCheck', '--strict', '--types', 'node'], { cwd: ROOT, stdio: 'inherit' });
const mod = (f) => require(path.join(OUT, 'backdrops/cyclical', f));
const O = mod('dive.js');
const S = mod('sim.js');
const C = mod('cycle.js');
const { CYCLICAL_DEF } = mod('def.js');
const W = 455;
const H = 256;
const V = { ...CYCLICAL_DEF.defaults };
let now = C.CYCLE_EPOCH + 24.3 * 3600_000;
S.CYCLICAL_CLOCK.now = () => now;
S.CYCLICAL_CLOCK.perf = () => now;
S.AUTO.on = false;
const count = Number(process.argv[2] ?? 4);
const env = { w: W, h: H, pointer: { x: W / 2, y: H / 2, down: false }, solids: [], random: Math.random, ground: 0 };
const frames = (s, n) => {
  for (let k = 0; k < n; k += 1) {
    now += 16.7;
    O.omegaEngine.step(s, V, env);
  }
};
const s0 = O.omegaEngine.init(env, V);
frames(s0, 2);
const cos = s0.cosmos;
const list = [];
for (let d = 0; d < cos.cycle.matter.n; d += 1) {
  if (cos.rails.matterIn[d] === 1) continue;
  const line = S.galaxyLine(cos, d);
  if (!/GIANT/.test(line) || /NO HEART/.test(line)) continue;
  list.push({ d, line, unlit: /UNLIT/.test(line) });
}
list.sort((a, b) => Number(b.unlit) - Number(a.unlit));
console.log(`giants with a heart: ${list.length}, unlit ${list.filter((g) => g.unlit).length}`);
let entered = 0;
for (const g of list.slice(0, count)) {
  const s = O.omegaEngine.init(env, V);
  frames(s, 2);
  // Start at zoom START round the galaxy (FIXED: from the whole cosmos's home view, the pointer put on it once and held
  // still, as a person does), else re-aimed at the galaxy before every roll.
  const fixed = process.argv[3] === 'fixed';
  if (!fixed) S.centreOnDot(s.cosmos, g.d, Number(process.argv[4] ?? 4));
  frames(s, 4);
  const log = [];
  let into = -1;
  const first = S.dotAt(s.cosmos, g.d, env, s.cosmos.root.cam);
  // OFFSET: the pointer put inside the galaxy's oval, 0.6 of its drawn radius right of its middle, and held there (from
  // zoom argv[4]): where the hover already names it.
  const offset = process.argv[3] === 'offset';
  if (offset) {
    const r = S.smudgeRadius(s.cosmos.root.cam.z, S.traitsOf(s.cosmos.cycle)[g.d]);
    first.x += Math.max(2.5, 0.6 * r);
  }
  const held = fixed || offset;
  for (let k = 0; k < 40; k += 1) {
    const at = held ? first : S.dotAt(s.cosmos, g.d, env, s.cosmos.root.cam);
    env.pointer = { x: Math.round(at.x), y: Math.round(at.y), down: false };
    const hover = O.omegaEngine.probe(s, env.pointer.x, env.pointer.y, V, env);
    O.omegaEngine.action(s, 'wheel-in', V, env);
    frames(s, 7);
    const aim = s.cosmos.root.aim;
    if (k % 4 === 0 || s.rung !== 'cosmos') log.push(`  roll ${k}: rung ${s.rung} z ${s.cosmos.root.cam.z.toFixed(1)} lift ${(s.cosmos.root.cam.lift ?? 0).toFixed(2)} aim ${aim ? aim.dot : 'none'} dot ${s.dot ?? -1} drawn at ${at.x.toFixed(0)},${at.y.toFixed(0)} hover "${hover}"`);
    if (s.rung !== 'cosmos') {
      into = s.dot;
      break;
    }
  }
  if (into === g.d) entered += 1;
  console.log(`${g.d} ${g.line}: ${into === g.d ? 'ENTERED' : into >= 0 ? `went into ${into} instead` : 'NOT ENTERED'}`);
  console.log(log.join('\n'));
}
console.log(`entered ${entered} of ${Math.min(count, list.length)}`);
