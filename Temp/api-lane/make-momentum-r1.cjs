// MOMENTUM r1: TODAY above, the event's carry-on below, the same clock, same view (cycle 1169, 0.56, holes in view). The realm pulse
// (every hole's ring brightens) at 640x360; a frame every 64 ms of real time, shown 250 ms each (quarter pace).
// Run from the worktree root, through heavy-step on the PC: node Temp/api-lane/make-momentum-r1.cjs. Writes Temp/api-lane/out/.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ROOT = process.cwd();
const { GIFEncoder, quantize, applyPalette } = require('gifenc');
const { canvas } = require(path.join(__dirname, 'bounce-r5', 'kit.cjs'));
const harness = require(path.join(__dirname, 'bounce-r5', 'motion-harness.cjs'));
const BASE = 'eaf7d4d3';
const TMP = path.join('Temp', 'api-lane', 'momentum-tmp');
const OUT = path.join('Temp', 'api-lane', 'out');
const tsc = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');

function compile(lib, out) {
  fs.rmSync(out, { recursive: true, force: true });
  const files = ['sim.ts', 'def.ts', 'dive.ts'].map((f) => path.join(lib, 'backdrops', 'cyclical', f));
  const r = spawnSync(process.execPath, [tsc, ...files, '--outDir', out, '--rootDir', lib, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { encoding: 'utf8' });
  if (!fs.existsSync(path.join(out, 'backdrops', 'cyclical', 'sim.js'))) throw new Error('compile: ' + (r.stdout + r.stderr).slice(0, 500));
}
fs.rmSync(TMP, { recursive: true, force: true });
fs.mkdirSync(TMP, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });
const todayLib = path.join(TMP, 'today-lib');
fs.cpSync(path.join('app', 'lib'), todayLib, { recursive: true });
const old = spawnSync('git', ['show', `${BASE}:app/lib/backdrops/cyclical/sim.ts`], { encoding: 'utf8', maxBuffer: 1 << 26 });
if (old.status !== 0) throw new Error('git show failed');
fs.writeFileSync(path.join(todayLib, 'backdrops', 'cyclical', 'sim.ts'), old.stdout);
compile(todayLib, path.join(TMP, 'today-out'));
compile(path.join('app', 'lib'), path.join(TMP, 'mine-out'));

const [W, H] = [640, 360];
const CYCLE = 1169;
const LEN = 3_600_000;
const STEP = 64;
const hA = harness(path.join(TMP, 'today-out'), CYCLE, [W, H]);
const hB = harness(path.join(TMP, 'mine-out'), CYCLE, [W, H]);
const S = hB.mods.S;
const C = hB.mods.C;
const pulseAt = C.CYCLE_EPOCH + S.realmStart(Math.floor((CYCLE * LEN + 0.56 * LEN) / 80_000) + 1);
const first = pulseAt - 640;
hA.atMs(first);
hB.atMs(first);
const a = [];
const b = [];
const stamp = [];
let t = first + 8 * 16;
// The harness steps by the ms it is given; one big step is one frame (the picture depends on the clock, not the step).
while (t < pulseAt + 6800) {
  a.push(hA.frame(STEP));
  b.push(hB.frame(STEP));
  t += STEP;
  stamp.push(t - pulseAt);
}
console.log('frames', a.length);

const HEAD = 12;
const H2 = (H + HEAD) * 2;
const compose = (i) => {
  const c = canvas(W, H2, [20, 16, 30]);
  [[a, 0, "TODAY'S CODE", [255, 255, 255]], [b, 1, 'EVENT CARRIES ON (NOT IN THE SITE YET)', [255, 210, 90]]].forEach(([set, row, label, col]) => {
    const y0 = row * (H + HEAD);
    c.text(4, y0 + 2, `${label}   ${(stamp[i] / 1000).toFixed(2)} S AFTER THE PULSE BEGAN`, col, 1);
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const k = (y * W + x) * 3; c.put(x, y0 + HEAD + y, [set[i][k], set[i][k + 1], set[i][k + 2]]); }
  });
  return c;
};
const cvs = a.map((_, i) => compose(i));
const rgbaOf = (cv) => { const r = new Uint8Array(W * H2 * 4); for (let q = 0; q < W * H2; q += 1) { r[q * 4] = cv.px[q * 3]; r[q * 4 + 1] = cv.px[q * 3 + 1]; r[q * 4 + 2] = cv.px[q * 3 + 2]; r[q * 4 + 3] = 255; } return r; };
const sample = [0, 5, 10, 20, 40, 60, 90].filter((k) => k < cvs.length).map((k) => rgbaOf(cvs[k]));
const all = new Uint8Array(sample.reduce((n, x) => n + x.length, 0));
let o = 0;
for (const x of sample) { all.set(x, o); o += x.length; }
const pal = quantize(all, 64, { format: 'rgb565' });
const enc = GIFEncoder();
cvs.forEach((cv, i) => enc.writeFrame(applyPalette(rgbaOf(cv), pal, 'rgb565'), W, H2, { palette: pal, delay: i === cvs.length - 1 ? 1500 : 250 }));
enc.finish();
fs.writeFileSync(path.join(OUT, 'timeline-motion-momentum-r1.gif'), enc.bytes());
console.log('gif', (enc.bytes().length / 1048576).toFixed(2), 'MB', cvs.length, 'frames');

// The strip: frames at 0.4, 0.8, 1.5, 2.5, 4.0, 5.5 s after the pulse began, TODAY left, NEW right, half size.
const picks = [0.4, 0.8, 1.5, 2.5, 4.0, 5.5].map((s) => stamp.findIndex((v) => v >= s * 1000));
const [sw, sh] = [W / 2, H / 2];
const strip = canvas(sw * 2 + 4, picks.length * (sh + 12), [20, 16, 30]);
picks.forEach((i, r) => {
  const y0 = r * (sh + 12);
  strip.text(2, y0 + 2, `TODAY ${(stamp[i] / 1000).toFixed(2)} S`, [255, 255, 255], 1);
  strip.text(sw + 6, y0 + 2, 'NEW (EVENT CARRIES ON)', [255, 210, 90], 1);
  [a, b].forEach((set, col) => {
    for (let y = 0; y < sh; y += 1) for (let x = 0; x < sw; x += 1) {
      const k = ((y * 2) * W + x * 2) * 3;
      strip.put(col * (sw + 4) + x, y0 + 12 + y, [set[i][k], set[i][k + 1], set[i][k + 2]]);
    }
  });
});
strip.png(path.join(OUT, 'timeline-motion-momentum-r1-strip.png'));

// Frame cost: ms a frame over the carry-on, today vs new (this machine).
for (const [name, dir] of [['today', 'today-out'], ['new', 'mine-out']]) {
  for (let rep = 0; rep < 3; rep += 1) {
    const h = harness(path.join(TMP, dir), CYCLE, [W, H]);
    h.atMs(pulseAt + 300);
    const t0 = process.hrtime.bigint();
    for (let i = 0; i < 60; i += 1) h.frame(16);
    console.log(`cost ${name} run ${rep + 1}: ${(Number(process.hrtime.bigint() - t0) / 60e6).toFixed(2)} ms a frame (60 frames inside the carry-on)`);
  }
}
