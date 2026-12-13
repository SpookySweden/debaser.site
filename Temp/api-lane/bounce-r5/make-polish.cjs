// BOUNCE r5: TODAY above, the no-backward-motion BOUNCE below; the same frames as r4 (9..29 of 84 at 210 ms of game time each, shown at
// 50 ms a frame: quarter pace). Run from the worktree root: node Temp/api-lane/bounce-r5/make-r5.cjs <todaySha>
// (todaySha: the commit whose darkmatter.ts is TODAY's, default 8300559c). Needs the main checkout's gifenc and typescript.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ROOT = process.cwd();
const MAIN = 'C:/DRIVES/G/debaser.site/node_modules';
const { GIFEncoder, quantize, applyPalette } = require(MAIN + '/gifenc');
const { canvas } = require('./kit.cjs');
const harness = require('./motion-harness.cjs');
const sha = process.argv[2] || '8300559c';
const HAND = 'I:/DEBASER/sessions/handovers';
const TMP = path.join('Temp', 'api-lane', 'bounce-polish-tmp');

function compile(srcLib, outDir) {
  fs.rmSync(outDir, { recursive: true, force: true });
  const files = ['sim.ts', 'def.ts', 'dive.ts'].map((f) => path.join(srcLib, 'backdrops', 'cyclical', f));
  const r = spawnSync(process.execPath, [MAIN + '/typescript/bin/tsc', ...files, '--outDir', outDir, '--rootDir', srcLib, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { encoding: 'utf8' });
  if (!fs.existsSync(path.join(outDir, 'backdrops', 'cyclical', 'darkmatter.js'))) throw new Error('compile: ' + (r.stdout + r.stderr).slice(0, 500));
}
fs.rmSync(TMP, { recursive: true, force: true });
fs.mkdirSync(TMP, { recursive: true });
const todayLib = path.join(TMP, 'today-lib');
fs.cpSync(path.join('app', 'lib'), todayLib, { recursive: true });
const old = spawnSync('git', ['show', `${sha}:app/lib/backdrops/cyclical/darkmatter.ts`], { encoding: 'utf8', maxBuffer: 1 << 26 });
if (old.status !== 0) throw new Error('git show failed');
fs.writeFileSync(path.join(todayLib, 'backdrops', 'cyclical', 'darkmatter.ts'), old.stdout);
compile(todayLib, path.join(TMP, 'today-out'));
compile(path.join('app', 'lib'), path.join(TMP, 'mine-out'));

const [W, H] = [480, 270];
const WALL = 100;
const FROM = 0;
const TO = 450;
function frames(dir) {
  const h = harness(dir, 1169, [W, H]);
  let first = h.at(0);
  const out = [first];
  for (let i = 1; i <= TO; i += 1) out.push(h.frame(WALL));
  return out;
}
const a = frames(path.join(TMP, 'today-out'));
const b = frames(path.join(TMP, 'mine-out'));

const HEAD = 12;
const W2 = W;
const H2 = (H + HEAD) * 2;
const compose = (i) => {
  const c = canvas(W2, H2, [20, 16, 30]);
  [[a, 0, "TODAY'S CODE", [255, 255, 255]], [b, 1, 'POLISHED BOUNCE (NOT ON THE SITE YET)', [255, 210, 90]]].forEach(([set, row, label, col]) => {
    const y0 = row * (H + HEAD);
    c.text(4, y0 + 2, `${label}   ${((i * WALL) / 1000).toFixed(2)} S`, col, 1);
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const k = (y * W + x) * 3; c.put(x, y0 + HEAD + y, [set[i][k], set[i][k + 1], set[i][k + 2]]); }
  });
  return c;
};
const idx = [];
for (let i = FROM; i <= TO; i += 1) idx.push(i);
const cvs = idx.map(compose);

(async () => {
  const sample = [];
  for (const k of [0, 20, 40, 80, 150, 250, 350, cvs.length - 1]) { const rgba = new Uint8Array(W2 * H2 * 4); for (let q = 0; q < W2 * H2; q += 1) { rgba[q * 4] = cvs[k].px[q * 3]; rgba[q * 4 + 1] = cvs[k].px[q * 3 + 1]; rgba[q * 4 + 2] = cvs[k].px[q * 3 + 2]; rgba[q * 4 + 3] = 255; } sample.push(rgba); }
  const all = new Uint8Array(sample.reduce((n, x) => n + x.length, 0));
  let o = 0; for (const x of sample) { all.set(x, o); o += x.length; }
  const pal = quantize(all, 64, { format: 'rgb565' });
  const enc = GIFEncoder();
  cvs.forEach((cv, i) => {
    const rgba = new Uint8Array(W2 * H2 * 4);
    for (let q = 0; q < W2 * H2; q += 1) { rgba[q * 4] = cv.px[q * 3]; rgba[q * 4 + 1] = cv.px[q * 3 + 1]; rgba[q * 4 + 2] = cv.px[q * 3 + 2]; rgba[q * 4 + 3] = 255; }
    enc.writeFrame(applyPalette(rgba, pal, 'rgb565'), W2, H2, { palette: pal, delay: i === cvs.length - 1 ? 3000 : 100 });
  });
  enc.finish();
  fs.mkdirSync(HAND, { recursive: true });
  fs.writeFileSync(`${HAND}/timeline-motion-bounce-polish.gif`, enc.bytes());
  console.log('gif', (enc.bytes().length / 1048576).toFixed(2), 'MB', cvs.length, 'frames');

  // The strip: six frames in a row, TODAY left, the new one right, each at half size.
  const picks = [0, 10, 30, 50, 70, 90, 110, 130, 145, 200];
  const [sw, sh] = [W / 2, H / 2];
  const strip = canvas(sw * 2 + 4, picks.length * (sh + 12), [20, 16, 30]);
  picks.forEach((i, r) => {
    const y0 = r * (sh + 12);
    strip.text(2, y0 + 2, `TODAY ${((i * WALL) / 1000).toFixed(2)} S`, [255, 255, 255], 1);
    strip.text(sw + 6, y0 + 2, 'POLISHED', [255, 210, 90], 1);
    [a, b].forEach((set, col) => {
      for (let y = 0; y < sh; y += 1) for (let x = 0; x < sw; x += 1) {
        const k = ((y * 2) * W + x * 2) * 3;
        strip.put(col * (sw + 4) + x, y0 + 12 + y, [set[i][k], set[i][k + 1], set[i][k + 2]]);
      }
    });
  });
  strip.png(`${HAND}/timeline-motion-bounce-polish-strip.png`);
  console.log('strip written');

  // Numbers for the report: the farthest lit cell from the middle, every frame, both.
  const reach = (set, i) => { const f = set[i]; const fl = [f[0], f[1], f[2]]; let far = 0; for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const k = (y * W + x) * 3; if (f[k] === fl[0] && f[k + 1] === fl[1] && f[k + 2] === fl[2]) continue; far = Math.max(far, Math.hypot(x + 0.5 - W / 2, y + 0.5 - H / 2)); } return far; };
  const ra = [], rb = [];
  for (let i = 0; i <= TO; i += 1) { ra.push(reach(a, i)); rb.push(reach(b, i)); }
  console.log('reach today', ra.map((v) => v.toFixed(0)).join(' '));
  console.log('reach new  ', rb.map((v) => v.toFixed(0)).join(' '));
  let back = 0;
  for (let i = 1; i < rb.length; i += 1) if (rb[i] < rb[i - 1] - 1.5) { back += 1; console.log('dip at', (i*WALL/1000).toFixed(1)+'s', rb[i-1].toFixed(0), '->', rb[i].toFixed(0)); }
let backA=0; for (let i = 1; i < ra.length; i += 1) if (ra[i] < ra[i - 1] - 1.5) { backA += 1; console.log('today dip at', (i*WALL/1000).toFixed(1)+'s', ra[i-1].toFixed(0), '->', ra[i].toFixed(0)); }
  console.log('frames where the new reach came in by more than 1.5 cells:', back);
})();
