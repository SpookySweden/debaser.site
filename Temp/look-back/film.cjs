/*
 * LOOK BACK, the film: today above, this below, the same place and moments; each side a process of its own.
 *   node Temp/look-back/film.cjs <out.mp4> [--from 14.5] [--to 19] [--fps 30] [--seconds 45] [--stage world] [--out 0] [--turn left,left]     at CYCLE 10: ten seconds a minute of the hour
 */
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawn } = require('node:child_process'), sharp = require('sharp');
const K = require('./kit.cjs'), opt = (n, d) => { const i = process.argv.indexOf(n); return i < 0 ? d : process.argv[i + 1]; };
const out = process.argv[2], [from, to, fps] = [Number(opt('--from', 14.5)), Number(opt('--to', 19)), Number(opt('--fps', 30))];
const how = { stage: opt('--stage', 'world'), out: Number(opt('--out', 0)), turn: opt('--turn', '').split(',').filter(Boolean) };
// (Ten seconds a minute is CYCLE 10; `--seconds`: the hour runs through in that time, faster than any page's, and what turns and swims goes at its own pace.)
const SECONDS = Number(opt('--seconds', (to - from) * 10)), quick = opt('--seconds', null) !== null, n = Math.round(SECONDS * fps), S = 2, HEAD = 40, w = K.W * S, h = K.H * S, tall = 2 * (HEAD + h);
function side(on, dir) {
  const me = K.stand(on, how), cells = fs.openSync(path.join(dir, `${on}.raw`), 'w'), told = [];
  me.at(from, 90);
  // (Sixty steps a second, as on the page; every other one is drawn.)
  for (let k = 0; k < n; k += 1) { if (quick) me.minute(from + ((to - from) * k) / n); for (let q = 0; q < 60 / fps; q += 1) me.picture(); fs.writeSync(cells, Buffer.from(me.px.buffer, me.px.byteOffset, me.px.byteLength)); told.push(me.specks); }
  fs.writeFileSync(path.join(dir, `${on}.json`), JSON.stringify(told));
}
const words = async (t) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${HEAD}"><rect width="100%" height="100%" fill="#15171a"/><text x="14" y="29" font-family="DejaVu Sans" font-weight="bold" font-size="25" fill="#f0f0e6">${t}</text></svg>`)).removeAlpha().raw().toBuffer();
async function main() {
  if (opt('--side', null) !== null) return side(opt('--side') === 'true', opt('--dir'));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'look-back-'));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await Promise.all([false, true].map((on) => new Promise((ok, no) => spawn(process.execPath, [__filename, ...process.argv.slice(2), '--side', String(on), '--dir', dir], { stdio: 'inherit' }).on('close', (c) => (c === 0 ? ok() : no(new Error('a side failed')))))));
  const files = [false, true].map((on) => fs.openSync(path.join(dir, `${on}.raw`), 'r')), told = [false, true].map((on) => JSON.parse(fs.readFileSync(path.join(dir, `${on}.json`), 'utf8')));
  const film = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${w}x${tall}`, '-r', String(fps), '-i', '-', '-c:v', 'libx264', '-crf', '17', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const cells = Buffer.alloc(K.W * K.H * 4), heads = new Map();
  for (let k = 0; k < n; k += 1) {
    const o = Buffer.alloc(w * tall * 3), at = Math.floor((from + ((to - from) * k) / n) * 60 + 1e-6), clock = `${Math.floor(at / 60)}:${String(at % 60).padStart(2, '0')}`;
    for (const s of [0, 1]) {
      const name = `${clock} · ${s ? 'LIGHT TAKES TIME' : 'TODAY'}`;
      if (!heads.has(name)) heads.set(name, await words(name));
      heads.get(name).copy(o, s * (HEAD + h) * w * 3);
      fs.readSync(files[s], cells, 0, cells.length, k * cells.length);
      for (let y = 0; y < K.H; y += 1) {
        const row = (s * (HEAD + h) + HEAD + y * S) * w * 3;
        for (let x = 0; x < K.W; x += 1) { const c = (y * K.W + x) * 4; for (let q = 0; q < S; q += 1) { const i = row + (x * S + q) * 3; o[i] = cells[c]; o[i + 1] = cells[c + 1]; o[i + 2] = cells[c + 2]; } }
        o.copy(o, row + w * 3, row, row + w * 3);
      }
    }
    // (A frame every five seconds beside it, to be looked at in full size.)
    if (k % (5 * fps) === 0 || k === n - 1) { await sharp(o, { raw: { width: w, height: tall, channels: 3 } }).png().toFile(`${out.replace(/\.mp4$/, '')}-${clock.replace(':', '')}.png`); console.log(`${clock}: far galaxies in view ${told[0][k]} today, ${told[1][k]} this`); }
    if (!film.stdin.write(o)) await new Promise((go) => film.stdin.once('drain', go));
  }
  film.stdin.end(); await new Promise((go) => film.on('close', go));
  fs.rmSync(dir, { recursive: true });
  console.log(`${out}: ${(fs.statSync(out).size / 1e6).toFixed(1)} MB, ${n} pictures`);
}
main().catch((e) => { console.error(e); process.exitCode = 1; });
