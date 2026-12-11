// Where the dots' time goes: none, 3,000 behind the camera (the loop only), 3,000 on screen (loop, sort, draw). Alone; stops itself.
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path'); const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 5 * 60_000).unref();
const ROOT = path.join(__dirname, '..', '..');
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'dots-split-'));
const B = 'app/lib/backdrops';
spawnSync(process.execPath, [path.join(ROOT, 'node_modules/typescript/bin/tsc'), ...['sim', 'def', 'universe', 'powers'].map((n) => `${B}/starfieldplus/${n}.ts`), `${B}/engine.ts`, `${B}/knobs.ts`, '--outDir', OUT, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { cwd: ROOT });
try { os.setPriority(0, os.constants.priority.PRIORITY_HIGH); } catch {}
const O = path.join(OUT, 'backdrops');
const ST = require(O + '/starfieldplus/sim.js'), U = require(O + '/starfieldplus/universe.js'), D = require(O + '/starfieldplus/def.js'), E = require(O + '/engine.js'), K = require(O + '/knobs.js');
const [w, h] = [640, 360];
const palette = Object.fromEntries(E.DYES.map((n, k) => [n, E.pixel((k * 97 + 20) % 256, (k * 57 + 140) % 256, (k * 151 + 60) % 256)]));
const env = { w, h, pointer: null, solids: [], random: () => 0.5 };
const values = K.parseValues(D.STARFIELD_PLUS_DEF, { ...D.STARFIELD_PLUS_OLD_DEFAULTS, dust: 0, moments: 0, music: 0, nebulae: 0, galaxy: 0, glow: 0, twinkle: 0, stars: 20, systems: 320 });
const state = ST.newStars(w, h, { atlas: null });
Object.assign(state.camera, { x: 10, y: 4, z: -120, yaw: Math.PI, pitch: 0, focal: w * 0.55 }); U.aimCamera(state.camera);
const c = state.camera; let s = 11; const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
const N = Number(process.argv[2] ?? 3000);
const mk = (back) => { const m = { count: N, x: new Float64Array(N), y: new Float64Array(N), z: new Float64Array(N), tone: new Float32Array(N), light: new Float32Array(N).fill(0.7) };
  for (let k = 0; k < N; k += 1) { const d = (back ? -1 : 1) * (20 + rnd() * 200), a = (rnd() - 0.5) * 1.7, u = (rnd() - 0.5) * 0.95;
    m.x[k] = c.x + d * (c.fx + a * c.rx + u * c.ux); m.y[k] = c.y + d * (c.fy + a * c.ry + u * c.uy); m.z[k] = c.z + d * (c.fz + a * c.rz + u * c.uz); m.tone[k] = rnd(); } return m; };
const sets = { none: null, behind: mk(true), shown: mk(false) };
const px = new Uint32Array(w * h);
const round = (d) => { state.dots = d; const t = process.hrtime.bigint(); for (let n = 0; n < 60; n += 1) ST.starfieldplusEngine.render(state, values, px, palette, env); return Number(process.hrtime.bigint() - t) / 1e6 / 60; };
const best = { none: 9e9, behind: 9e9, shown: 9e9 };
for (let r = 0; r < 15; r += 1) for (const k of Object.keys(sets)) best[k] = Math.min(best[k], round(sets[k]));
console.log(N, 'dots, best of 15:', Object.entries(best).map(([k, v]) => `${k} ${v.toFixed(2)}`).join('  '), '| loop only', (best.behind - best.none).toFixed(2), '| all', (best.shown - best.none).toFixed(2));
