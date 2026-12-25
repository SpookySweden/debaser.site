/*
 * THE LAST GULF, to look at.
 *   node Temp/last-gulf/film.cjs film <out.mp4> [--kind spiral] [--nth 3] [--ground black]     TODAY beside NEW, from the nearest sun to the hole and back, a roll every 4 pictures of 15 a second
 *   node Temp/last-gulf/film.cjs stills <folder> --bench <folder of the bench's roll-N.png>    the eight rolls, the bench left, this right, on near-black
 */
const { spawn } = require('node:child_process'), fs = require('node:fs'), path = require('node:path');
const { K, begin, roll } = require('./road.cjs');
const opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; };
const [, , what, out] = process.argv, how = { kind: opt('kind', 'spiral'), nth: +opt('nth', 3), ground: opt('ground', 'black'), middle: opt('kind', 'spiral') !== 'giant', clouds: true };
if (what === 'stills') {
  const { execFileSync } = require('node:child_process'), rolls = [6, 17, 25, 32, 41, 49, 59, 72], p = begin(how); fs.mkdirSync(out, { recursive: true });
  for (let r = 1; r <= 72; r += 1) { roll(p); if (!rolls.includes(r)) continue; p.step(4); p.draw(); const own = path.join(out, 'own.png'); K.png(own, p, [p.px], 2); execFileSync('convert', ['(', path.join(opt('bench'), `roll-${r}.png`), '-filter', 'point', '-resize', '200%', ')', own, '-background', '#404040', '+smush', '12', path.join(out, `still-${String(r).padStart(2, '0')}.png`)]); fs.rmSync(own); console.log(`still-${r}: ${p.ly().toPrecision(3)} light-years`); }
} else {
  const both = [begin({ ...how, on: false }), begin({ ...how, on: true })], { w, h } = both[0], gap = 8, big = 2, W = (w * 2 + gap) * big, H = h * big;
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', '15', '-i', '-', '-c:v', 'libx264', '-crf', opt('crf', '23'), '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const frame = async () => { const b = new Uint32Array(W * H).fill(0xff404040); both.forEach((p, q) => { p.step(2); p.draw(); for (let y = 0; y < H; y += 1) for (let x = 0; x < w * big; x += 1) b[y * W + x + q * (w + gap) * big] = p.px[(y >> 1) * w + (x >> 1)] || p.env.ground; }); if (!ff.stdin.write(Buffer.from(b.buffer))) await new Promise((go) => ff.stdin.once('drain', go)); };
  (async () => {
    const last = 76, one = async (way) => { for (const p of both) roll(p, 1, way); for (let k = 0; k < 4; k += 1) await frame(); };
    for (let k = 0; k < 8; k += 1) await frame();
    for (let r = 1; r <= last; r += 1) { await one('in'); if ([8, 25, 33, 49].includes(r)) for (let k = 0; k < 12; k += 1) await frame(); }
    for (let k = 0; k < 10; k += 1) await frame();
    for (let r = last; r >= 1; r -= 1) await one('out');
    ff.stdin.end(); ff.on('close', () => console.log(out, (fs.statSync(out).size / 1e6).toFixed(1), 'MB'));
  })();
}
