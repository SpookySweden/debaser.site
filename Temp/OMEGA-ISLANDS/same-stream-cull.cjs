/** The segment cull of drawStream changes no pixel: the committed (HEAD) source and the working one draw the same on thousands of random streams, on and off the screen. Run: node Temp/OMEGA-ISLANDS/same-stream-cull.cjs */
const ts = require('typescript'); const fs = require('node:fs'); const path = require('node:path'); const { execFileSync } = require('node:child_process');
const FILE = 'app/lib/backdrops/cyclical/stream-look.ts';
const load = (src) => {
  const out = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const m = { exports: {} };
  const req = (id) => {
    if (id === '../engine') return { mix: (a, b, q) => { const f = (s) => ((a >>> s) & 255) + (((b >>> s) & 255) - ((a >>> s) & 255)) * q; return (0xff000000 | (Math.round(f(16)) << 16) | (Math.round(f(8)) << 8) | Math.round(f(0))) >>> 0; } };
    if (id === './cycle') return { STILL_FROM: 0.85 };
    if (id === './hole-look') return { LIT_FROM: 0.25 };
    if (id === './rails') return { hash: (a, b) => (Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 1, 0xc2b2ae35)) >>> 0 };
    if (id === './web-bend') return {};
    throw new Error(id);
  };
  new Function('module', 'exports', 'require', out)(m, m.exports, req);
  return m.exports;
};
const newer = load(fs.readFileSync(FILE, 'utf8'));
const older = load(execFileSync('git', ['show', 'HEAD:' + FILE], { encoding: 'utf8', maxBuffer: 1 << 26 }));
let seed = 12345; const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const W = 228; const H = 128; let diff = 0; let cells = 0; let gone = 0;
for (let n = 0; n < 3000; n += 1) {
  const pos = (s) => (rnd() - 0.5) * s;
  const st = { gx: W / 2 + pos(W * 4), gy: H / 2 + pos(H * 4), hx: W / 2 + pos(W * 3), hy: H / 2 + pos(H * 3), r: 2 + rnd() * 25, showing: { front: 0.2 + rnd() * 0.8, rear: rnd() * 0.5, strength: 0.3 + rnd() * 0.7 }, phase: rnd() * 3600, id: 1 + Math.floor(rnd() * 1e6), wind: rnd() < 0.5 ? 1 : -1, colours: rnd() < 0.3 ? [0xff6080ff, 0xffff8060] : [0xff80c0ff], white: 0xfffaebff };
  const a = new Uint32Array(W * H); const b = new Uint32Array(W * H);
  const ra = older.drawStream(a, W, H, st); const rb = newer.drawStream(b, W, H, st);
  if (ra !== rb) diff += 1;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) { diff += 1; break; }
  cells += ra; if (ra === 0) gone += 1;
}
console.log(`3000 streams, ${cells} grains in all, ${gone} drawing nothing: ${diff} differ`);
if (diff > 0) process.exit(1);
console.log('THE SEGMENT CULL CHANGES NO PIXEL');
