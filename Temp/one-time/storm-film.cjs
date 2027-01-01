/* eslint-disable */
// TWO PEOPLE IN ONE STORM, before and now: one who has been at a world ten minutes and one just come, given one view down in the storm, twenty seconds of it. Above: a commit without the record; below: these files.
//   node Temp/one-time/storm-film.cjs <folder for it> --was <commit>      (one process a half: --half <root> <file>)
'use strict';
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { execFileSync, spawn } = require('node:child_process'), ROOT = path.join(__dirname, '..', '..');
const arg = (n, or) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]; }, [W, H] = [480, 270], FPS = 30, SECONDS = 20, N = FPS * SECONDS;

/** The check's own pages (open, go, given ...), over the files of `root`. */
function half(root, file) {
  process.env.ONE_TIME_PART = 'film';
  const own = path.join(ROOT, 'Temp', 'check-omega-one-time.cjs'), src = fs.readFileSync(own, 'utf8').replace(/\r\n/g, '\n');
  const put = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(`moved: ${a.slice(0, 60)}`); return s.replace(a, () => b); };
  let code = src.slice(0, src.indexOf('/* ------------------------------------------------------------------ the parts */'));
  code = put(code, "path.join(__dirname, '..', 'app', 'lib')", JSON.stringify(path.join(root, 'app', 'lib')));
  code = put(code, '[W, H] = [240, 135]', `[W, H] = [${W}, ${H}]`);
  // (The site's own inks.)
  code = put(code, "const engine = O.omegaEngine;", "for (const [k, hex] of Object.entries(need('../ui/themes.js').DYES)) { const ink = k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`); if (E.DYES.includes(ink)) palette[ink] = E.pixelFromHex(hex); }\n  const engine = O.omegaEngine;");
  code = put(code, "'backdrops/cyclical/def.ts', ", "'backdrops/cyclical/def.ts', 'ui/themes.ts', ");
  code += `
const out = ${JSON.stringify(path.join(os.tmpdir(), `storm-film-${process.pid}`))}; build(out);
const { CYCLE_EPOCH } = require(path.join(out, 'backdrops/cyclical/cycle.js')); let a, b, dot, where;
const hour0 = CYCLE_EPOCH + 24 * 3600000;
const named = () => a.galaxy.storms.list.some((s) => !s.over && s.seen >= 25 && s.light > 0.5), inside = () => a.M.inside.FELT.round;
// (By day, and deep in it: the sun well over the ground under the eye.)
const day = () => { const t = a.galaxy.visit?.terrain; if (!t) return -1; const s = hour(a).sun, g = t.c.g; return s[0] * g[0] + s[1] * g[1] + s[2] * g[2]; }, good = () => inside() >= 0.5 && day() > 0.2;
// World after world, each from the twenty-second minute on, ten minutes there first.
found: for (let n = 0; n < 8; n += 1) {
  clock.real = hour0 + 1300000; a = open(out, true); dot = dotOf(a, n); where = go(a, dot, null, false); pass([a], 600, 10);
  for (let k = 0; k < 9 && clock.real < hour0 + 2500000; k += 1) {
    for (let t = 0; t < 120 && !named(); t += 1) pass([a], 0.5, 10);
    if (!named()) break;
    if (a.galaxy.storms.ride === null) a.act('follow');
    for (let t = 0; t < 30 && !good() && a.galaxy.storms.ride !== null; t += 1) { pass([a], 1, 30); a.draw(); }
    if (!good()) continue;
    b = open(out, true); go(b, dot, where); pass([a, b], 40, 30); a.draw();
    if (good()) break found;
    b = undefined;
  }
}
if (b === undefined) throw new Error('no storm by day long enough');
console.log('galaxy ' + dot + ', world ' + where + ': down in ' + a.galaxy.storms.ride?.storm.name + ', ' + inside().toFixed(2) + ' of it round one, the sun at ' + day().toFixed(2));
a.act('storm:'); given(a, b); pass([a, b], 1); b.draw(); given(a, b);
const fd = fs.openSync(${JSON.stringify(file)}, 'w'); let apartAll = 0, flashes = [0, 0], was = [NaN, NaN];
for (let n = 0; n < ${N}; n += 1) { pass([a, b], 1 / ${FPS}); const px = [a.draw(), b.draw()]; for (const p of px) fs.writeSync(fd, Buffer.from(p.buffer, p.byteOffset, p.byteLength)); apartAll += differ(px[0], px[1]); [a, b].forEach((p, i) => { const s = p.galaxy.storms.inside; if (s.age >= 0 && s.age < 0.7 && s.flash.slot !== was[i]) { flashes[i] += 1; was[i] = s.flash.slot; } }); }
console.log('of a picture ' + (100 * apartAll / ${N} / (W * H)).toFixed(1) + ' in 100 differ between the two, on the mean; flashes ' + flashes.join(' and ') + '; storms ' + [a, b].map((p) => p.galaxy.storms.list.filter((s) => s.light > 0.1).map((s) => s.name).join(' ')).join(' | '));
fs.closeSync(fd); fs.rmSync(out, { recursive: true, force: true });
`;
  const Module = require('node:module'), m = new Module(own); m.filename = own; m.paths = Module._nodeModulePaths(path.dirname(own)); m._compile(code, own);
}

(async () => {
  if (process.argv[2] === '--half') return half(process.argv[3], process.argv[4]);
  const to = path.resolve(process.argv[2]), was = arg('--was'), old = fs.mkdtempSync(path.join(os.tmpdir(), 'storm-was-')), sharp = require('sharp');
  fs.mkdirSync(to, { recursive: true });
  const names = execFileSync('git', ['-C', ROOT, 'ls-tree', '-r', '--name-only', was, '--', 'app/lib'], { maxBuffer: 1 << 28 }).toString().split('\n').filter(Boolean);
  for (const name of names) { const f = path.join(old, name); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, execFileSync('git', ['-C', ROOT, 'show', `${was}:${name}`], { maxBuffer: 1 << 28 })); }
  const raws = ['before', 'now'].map((w) => path.join(to, `${w}.raw`));
  await Promise.all([old, ROOT].map((root, i) => new Promise((ok, no) => { const c = spawn(process.execPath, [__filename, '--half', root, raws[i]], { stdio: ['ignore', 'pipe', 'inherit'] }); c.stdout.on('data', (d) => process.stdout.write(String(d).split('\n').map((l) => (l ? `${['BEFORE', 'NOW'][i]}: ${l}` : l)).join('\n'))); c.on('exit', (code) => (code === 0 ? ok() : no(new Error(`half ${i}: ${code}`)))); })));
  const bar = (t) => Buffer.from(`<svg width="${W * 2 + 8}" height="34"><rect width="100%" height="100%" fill="#222"/><text x="8" y="24" font-family="DejaVu Sans Mono,monospace" font-size="18" font-weight="bold" fill="#ffd070">${t}</text></svg>`);
  const words = ['BEFORE: THERE TEN MINUTES, AND JUST COME', 'NOW: THERE TEN MINUTES, AND JUST COME'], wide = W * 2 + 8, tall = (H + 34) * 2, fds = raws.map((f) => fs.openSync(f, 'r')), one = Buffer.alloc(W * H * 4), frames = path.join(to, 'frames'); fs.mkdirSync(frames, { recursive: true });
  for (let n = 0; n < N; n += 1) { const parts = []; for (const [i, fd] of fds.entries()) { parts.push({ input: bar(words[i]), left: 0, top: i * (H + 34) }); for (const side of [0, 1]) { fs.readSync(fd, one, 0, one.length, (n * 2 + side) * one.length); parts.push({ input: Buffer.from(one), raw: { width: W, height: H, channels: 4 }, left: side * (W + 8), top: 34 + i * (H + 34) }); } } const f = sharp({ create: { width: wide, height: tall, channels: 3, background: '#555' } }).composite(parts); await f.png({ compressionLevel: 1 }).toFile(path.join(frames, `${String(n).padStart(4, '0')}.png`)); if (n % 150 === 60) fs.copyFileSync(path.join(frames, `${String(n).padStart(4, '0')}.png`), path.join(to, `still-${n}.png`)); }
  for (const [i, fd] of fds.entries()) { fs.closeSync(fd); fs.rmSync(raws[i]); }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(frames, '%04d.png'), '-vf', 'scale=iw*3/2:ih*3/2:flags=neighbor,pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(to, 'one-storm-two-people.mp4')]);
  fs.rmSync(frames, { recursive: true, force: true }); fs.rmSync(old, { recursive: true, force: true });
})().catch((e) => { console.log('RED', e.stack); process.exit(1); });
