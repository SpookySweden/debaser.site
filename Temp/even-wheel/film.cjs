/*
 * EVEN WHEEL, the two films: today on the left, with the glide on the right, the same rolls at the same moments, sixty pictures a second; under each the eye's pace as it goes, a mark a roll.
 *   node Temp/even-wheel/film.cjs web|fall <out.mp4> [--stills <folder>]     each side a process of its own; some half a minute
 */
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawn, spawnSync } = require('node:child_process'), sharp = require('sharp');
const K = require('./kit.cjs'), W = 384, H = 216, S = 2, STRIP = 96, HEAD = 34, GAP = 8, opt = (n) => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; };
const even = (n, a, from) => Array.from({ length: n }, (_, k) => from + k / a);
const PARTS = {
  web: { stage: 'web', n: 720, rolls: [...even(10, 2, 0.5).map((t) => [t, 'wheel-in']), ...even(10, 2, 6.5).map((t) => [t, 'wheel-out'])], says: 'INTO THE WEB AND OUT AGAIN: TEN EVEN ROLLS, TWO A SECOND' },
  fall: { stage: 'low', n: 720, rolls: even(22, 2, 0.5).map((t) => [t, 'wheel-in']), says: 'FROM ORBIT TO THE GROUND: 22 EVEN ROLLS, TWO A SECOND' },
};
const [, , what, out] = process.argv, part = PARTS[what];

async function sideOf(on, dir) {
  const me = K.place(K.ROOT, part.stage, { w: W, h: H });
  me.L('even-wheel.ts').EVEN_WHEEL.on = on;
  // (The page's own colours, not the checks'.)
  const css = fs.readFileSync(path.join(K.ROOT, 'app/theme/tokens.css'), 'utf8');
  for (const n of me.E.DYES) me.palette[n] = me.E.pixelFromHex(new RegExp(`--dye-${n}:\\s*(#[0-9a-fA-F]{6})`).exec(css)[1]);
  me.env.ground = me.E.pixel(3, 7, 5);
  K.rest(me, 30);
  const cells = fs.openSync(path.join(dir, `${on}.raw`), 'w'), pace = [], at = [];
  let done = 0;
  for (let k = 0; k < part.n; k += 1) {
    while (done < part.rolls.length && part.rolls[done][0] <= k / 60 + 1e-6) { me.act(part.rolls[done][1]); done += 1; }
    const a = K.read(me); me.picture(); const b = K.read(me);
    // (A notch over the ground is one roll.)
    pace.push(a.stage === b.stage ? Math.abs(b.u - a.u) * 60 / (b.stage === 'ground' ? Math.log(1.4 / 0.003) / 26 / K.ONE : 1) : null); at.push(b.stage);
    fs.writeSync(cells, Buffer.from(me.px.buffer, me.px.byteOffset, me.px.byteLength));
  }
  fs.closeSync(cells);
  fs.writeFileSync(path.join(dir, `${on}.json`), JSON.stringify({ pace, at }));
}

async function main() {
  if (opt('--side') !== null) return sideOf(opt('--side') === 'true', opt('--dir'));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'even-wheel-'));
  await Promise.all([false, true].map((on) => new Promise((ok, no) => spawn(process.execPath, [__filename, what, out, '--side', String(on), '--dir', dir], { stdio: 'inherit' }).on('close', (c) => (c === 0 ? ok() : no(new Error('a side failed')))))));
  const told = [false, true].map((on) => JSON.parse(fs.readFileSync(path.join(dir, `${on}.json`), 'utf8'))), files = [false, true].map((on) => fs.openSync(path.join(dir, `${on}.raw`), 'r'));
  const w = W * S, wide = 2 * w + GAP, tall = HEAD + H * S + STRIP, top = Math.max(...told[0].pace.filter((p) => p !== null));
  const text = (x, y, t, size = 15) => `<text x="${x}" y="${y}" font-family="DejaVu Sans" font-size="${size}" fill="#d8d8d0">${t}</text>`;
  const frame = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${wide}" height="${tall}"><rect width="100%" height="100%" fill="#111"/>${text(8, 23, `TODAY · ${part.says}`)}${text(w + GAP + 8, 23, 'WITH THE GLIDE (?wheel=1) · THE SAME ROLLS')}</svg>`)).removeAlpha().raw().toBuffer();
  const film = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${wide}x${tall}`, '-r', '60', '-i', '-', '-c:v', 'libx264', '-crf', '24', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const cells = Buffer.alloc(W * H * 4), stills = opt('--stills'); if (stills) fs.mkdirSync(stills, { recursive: true });
  const dot = (o, x, y, r, g, b) => { if (x < 0 || y < 0 || x >= wide || y >= tall) return; const i = (Math.round(y) * wide + Math.round(x)) * 3; o[i] = r; o[i + 1] = g; o[i + 2] = b; };
  for (let k = 0; k < part.n; k += 1) {
    const o = Buffer.from(frame);
    for (const n of [0, 1]) {
      fs.readSync(files[n], cells, 0, cells.length, k * cells.length);
      const x0 = n * (w + GAP);
      for (let y = 0; y < H * S; y += 1) for (let x = 0; x < w; x += 1) { const c = ((y >> 1) * W + (x >> 1)) * 4, i = ((HEAD + y) * wide + x0 + x) * 3; o[i] = cells[c]; o[i + 1] = cells[c + 1]; o[i + 2] = cells[c + 2]; }
      const base = tall - 10, X = (q) => x0 + (q / part.n) * (w - 4) + 2;
      for (const [t] of part.rolls) if (t * 60 <= k) for (let y = 0; y < 6; y += 1) dot(o, X(t * 60), base + 2 + y, 150, 150, 150);
      let was = base;
      for (let q = 0; q <= k; q += 1) { const p = told[n].pace[q]; if (p === null) continue; const y = base - (p / top) * (STRIP - 18); for (let v = Math.min(y, was); v <= Math.max(y, was); v += 1) for (const d of [0, 1]) dot(o, X(q) + d, v, n ? 120 : 230, n ? 190 : 140, n ? 255 : 70); was = y; }
    }
    if (stills && k % 6 === 0) await sharp(o, { raw: { width: wide, height: tall, channels: 3 } }).png().toFile(path.join(stills, `${what}-${String(k).padStart(4, '0')}.png`));
    if (!film.stdin.write(o)) await new Promise((go) => film.stdin.once('drain', go));
  }
  film.stdin.end(); await new Promise((go) => film.on('close', go));
  fs.copyFileSync(path.join(dir, 'false.json'), `${out}.today.json`); fs.copyFileSync(path.join(dir, 'true.json'), `${out}.glide.json`);
  spawnSync('rm', ['-r', dir]);
  console.log(`${out}: ${(fs.statSync(out).size / 1e6).toFixed(1)} MB`);
}
main().catch((e) => { console.error(e); process.exitCode = 1; });
