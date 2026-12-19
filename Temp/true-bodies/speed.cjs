/**
 * TRUE BODIES: the black-hole-filling-the-view picture time of three trees, INTERLEAVED (check-starfieldplus.cjs's own scene: STARFIELDPLUS-3 step 2,
 * the sky bent at its biggest, 300 pictures a round, far stages on), so a machine that drifts slows all alike; the middle round of each is its figure.
 *   node Temp/true-bodies/speed.cjs <label=sha> <label=sha> ...   (run on the gaming PC alone: heavy-step --alone --worker-only)
 * Each tree is app/lib out of git (`git show` a file at a time) into the temp folder and loaded with a transpile-only loader. It stops after LIMIT_S seconds whatever is left.
 */
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');
const { execFileSync } = require('node:child_process');
const ts = require('typescript');

const LIMIT_S = 12 * 60;
const ROUNDS = 9;
const started = Date.now();
const specs = process.argv.slice(2).map((a) => a.split('='));
if (specs.length < 2) throw new Error('give label=sha pairs');
const ROOT = path.join(__dirname, '..', '..');
const TMP = path.join(os.tmpdir(), 'tb-speed');
fs.rmSync(TMP, { recursive: true, force: true });

const loaderFor = (dir) => {
  const cache = new Map();
  const load = (file) => {
    if (cache.has(file)) return cache.get(file).exports;
    const js = ts.transpileModule(fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText;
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
  return (rel) => load(path.join(dir, 'app', 'lib', 'backdrops', rel));
};

const trees = specs.map(([label, sha]) => {
  const dir = path.join(TMP, label);
  fs.mkdirSync(dir, { recursive: true });
  // (No tar: a worker may not have it. Each file of app/lib comes out of git by itself.)
  const files = execFileSync('git', ['-C', ROOT, 'ls-tree', '-r', '--name-only', sha, 'app/lib'], { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').filter((f) => /\.(ts|tsx|json)$/.test(f));
  for (const f of files) {
    const out = path.join(dir, f);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, execFileSync('git', ['-C', ROOT, 'show', `${sha}:${f}`], { maxBuffer: 1 << 26 }));
  }
  const at = loaderFor(dir);
  const ST = at('starfieldplus/sim.ts');
  const U = at('starfieldplus/universe.ts');
  const D = at('starfieldplus/def.ts');
  const K = at('knobs.ts');
  const E = at('engine.ts');
  const values = K.parseValues(D.STARFIELD_PLUS_DEF, { ...D.STARFIELD_PLUS_OLD_DEFAULTS, twinkle: 0 });
  const [w, h] = [640, 360];
  const env = { w, h, pointer: null, solids: [], random: () => 0.5 };
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  const engine = ST.starfieldplusEngine;
  const near = engine.init(env, values);
  engine.step(near, values, env);
  const nh = near.holes[0];
  const pixels = new Uint32Array(w * h);
  const round = () => {
    const t = process.hrtime.bigint();
    for (let n = 0; n < 300; n += 1) {
      Object.assign(near.camera, { x: nh.x, y: nh.y, z: nh.z - 6, yaw: 0, pitch: 0 });
      U.aimCamera(near.camera);
      engine.render(near, values, pixels, palette, env);
    }
    return Number(process.hrtime.bigint() - t) / 1e6 / 300;
  };
  round(); // warm
  return { label, sha, round, figures: [] };
});

for (let r = 0; r < ROUNDS; r += 1) {
  if ((Date.now() - started) / 1000 > LIMIT_S) { console.log(`time limit after ${r} rounds`); break; }
  for (const t of trees) t.figures.push(t.round());
}
const middle = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
for (const t of trees) console.log(`${t.label} (${t.sha}): median ${middle(t.figures).toFixed(3)} ms a picture over ${t.figures.length} rounds: ${t.figures.map((x) => x.toFixed(2)).join(' ')}`);
const base = middle(trees[0].figures);
for (const t of trees.slice(1)) console.log(`${t.label} against ${trees[0].label}: ${((middle(t.figures) / base - 1) * 100).toFixed(1)} %`);
console.log(`host ${os.hostname()}`);
