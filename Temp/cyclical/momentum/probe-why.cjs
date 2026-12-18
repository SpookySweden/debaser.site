// Diagnosis (not a check): why the pulse's ring light lands nowhere since GL6b. A copy of app/lib with counters in renderPane's
// hole loop and drawHole, run through the momentum check's harness at the pulse's peak.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..', '..');
const tsc = require.resolve('typescript/bin/tsc');
const TMP = path.join(ROOT, 'Temp', 'cyclical', 'momentum', 'probe-why');
fs.rmSync(TMP, { recursive: true, force: true });
const lib = path.join(TMP, 'lib');
fs.cpSync(path.join(ROOT, 'app', 'lib'), lib, { recursive: true });
const simFile = path.join(lib, 'backdrops', 'cyclical', 'sim.ts');
let s = fs.readFileSync(simFile, 'utf8');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 60)); s = s.replace(a, () => b); };
const G = '(globalThis as unknown as { P: Record<string, unknown> }).P';
rep('  const lit = rails.f < STILL_FROM ? pulse * PULSE : 0;', `  const lit = rails.f < STILL_FROM ? pulse * PULSE : 0;\n  ${G} = { pulse, lit, f: rails.f, born: born.length, s, ox, oy, ws, hs, free, w, h, k: low.k, holes: born.slice(0, 4).map((k) => [rails.holeX[k] * s - ox, rails.holeY[k] * s - oy, discOf(rails.holeMass[k], s / low.k, h)]), drawn: 0, litPx: 0 };`);
rep('function drawHole(state: CyclicalState, pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, lit: number, bright: number, floor: number, rippling = false): void {', `function drawHole(state: CyclicalState, pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, lit: number, bright: number, floor: number, rippling = false): void {\n  const PP = ${G}; if (PP) (PP.drawn as number) += 1;`);
rep('        if (lit > 0) pixels[y * w + x] = mix(', `        if (lit > 0 && ${G}) (${G}.litPx as number) += 1;\n        if (lit > 0) pixels[y * w + x] = mix(`);
fs.writeFileSync(simFile, s);
const out = path.join(TMP, 'out');
const files = ['sim.ts', 'def.ts', 'dive.ts'].map((f) => path.join(lib, 'backdrops', 'cyclical', f));
const r = spawnSync(process.execPath, [tsc, ...files, '--outDir', out, '--rootDir', lib, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { cwd: ROOT, encoding: 'utf8' });
if (!fs.existsSync(path.join(out, 'backdrops', 'cyclical', 'sim.js'))) throw new Error((r.stdout || '') + (r.stderr || ''));
const harness = require(path.join(ROOT, 'Temp', 'api-lane', 'bounce-r5', 'motion-harness.cjs'));
const hA = harness(path.relative(ROOT, out), 1169, [320, 180]);
const { S, C } = hA.mods;
const LEN = 3_600_000;
const pulseAt = C.CYCLE_EPOCH + S.realmStart(Math.floor((1169 * LEN + 0.56 * LEN) / 80_000) + 1);
hA.atMs(pulseAt - 600);
let t = pulseAt - 600 + 8 * 16;
globalThis.P = undefined;
while (t < pulseAt + 200) {
  hA.frame(16);
  t += 16;
}
process.stdout.write(`at ${t - pulseAt} ms: ${JSON.stringify(globalThis.P)}\n`);
process.stdout.write(`rung ${hA.state.rung}; stand ${JSON.stringify(hA.state.stand ?? null)}; standIn ${JSON.stringify(hA.state.cosmos.standIn ?? null)}\n`);
