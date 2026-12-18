/** GL10 stream drawn alone on a black sky: Run: node Temp/OMEGA-ISLANDS/stream-synth.cjs <out.png>  (stages one colour, then a pair) */
const fs = require('node:fs'); const path = require('node:path'); const ts = require('typescript');
const { writeStrip } = require('./png.cjs');
const DIR = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical');
const made = new Map();
function load(file) {
  if (made.has(file)) return made.get(file).exports;
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} }; made.set(file, mod);
  new Function('module', 'exports', 'require', js)(mod, mod.exports, (spec) => spec.startsWith('.') ? load(path.resolve(path.dirname(file), spec + (spec.endsWith('engine') ? '' : '') + '.ts').replace(/cyclical[\\/]\.\.[\\/]engine\.ts$/, 'engine.ts')) : require(spec));
  return mod.exports;
}
const SL = load(path.join(DIR, 'stream-look.ts'));
const W = 150, H = 120;
const rgb = (r, g, b) => (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
const white = rgb(255, 250, 235);
const blue = rgb(90, 160, 255), red = rgb(255, 90, 70);
const frames = [];
const D = 55;
const stages = [150, 110, 80, 45, 25, 8];
for (const sec of stages) {
  const px = new Uint32Array(W * H).fill(rgb(6, 6, 12));
  const showing = SL.showingAt((sec / 180) * SL.LEAD);
  // the dot falls in only in the last 43 s: place it by FALL
  const fall = Math.max(0, 1 - ((sec / 180) * SL.LEAD) / 0.012);
  const gd = D * (1 - 0.85 * fall * fall);
  const ang = -0.6;
  const st = { gx: 75 + Math.cos(ang) * gd, gy: 60 + Math.sin(ang) * gd, hx: 75, hy: 60, r: 6, showing, phase: 5.37, id: 4, wind: 1, colours: [blue], white };
  if (showing) SL.drawStream(px, W, H, st);
  // the hole's disc
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x - 75) ** 2 + (y - 60) ** 2 <= 36) px[y * W + x] = rgb(0, 0, 0);
  frames.push(px);
}
for (const sec of [110, 45]) {
  const px = new Uint32Array(W * H).fill(rgb(6, 6, 12));
  const showing = SL.showingAt((sec / 180) * SL.LEAD);
  SL.drawStream(px, W, H, { gx: 75 + Math.cos(-0.6) * D, gy: 60 + Math.sin(-0.6) * D, hx: 75, hy: 60, r: 6, showing, phase: 5.37, id: 4, wind: 1, colours: [blue, red], white });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x - 75) ** 2 + (y - 60) ** 2 <= 36) px[y * W + x] = rgb(0, 0, 0);
  frames.push(px);
}
writeStrip(process.argv[2], frames, W, H, 3);
console.log('wrote', process.argv[2]);
if (process.env.TIMING) {
  let grains = 0; const t0 = process.hrtime.bigint();
  for (let rep = 0; rep < 20; rep++) { const px = new Uint32Array(480 * 270); grains = 0; for (let j = 0; j < SL.MOST; j += 1) grains += SL.drawStream(px, 480, 270, { gx: 240 + Math.cos(j) * 200, gy: 135 + Math.sin(j) * 110, hx: 240 + Math.cos(j * 2.3) * 40, hy: 135 + Math.sin(j * 1.7) * 30, r: 8, showing: SL.showingAt((70 / 180) * SL.LEAD), phase: 3.3, id: j, wind: 1, colours: [blue], white }); }
  console.log('grains', grains, 'ms/frame', Number(process.hrtime.bigint() - t0) / 1e6 / 20);
}
