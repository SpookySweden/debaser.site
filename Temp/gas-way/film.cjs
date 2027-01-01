// THE FILM: from the whole ball by rolls down between the towers, a while there, and out again (`ride.cjs`): the way alone, 30 pictures a second, 25 s, 600 x 323 cells shown two for one (1,200 wide).
//   node Temp/gas-way/film.cjs <out.mp4> [k p]        Its faults: faults.cjs <out.mp4>; to look it through: sheet.cjs <out.mp4> <folder>.
setTimeout(() => process.exit(3), 170_000).unref();
require('./quick.cjs');
const { spawn } = require('node:child_process'), fs = require('node:fs'), P = require('./page.cjs'), { ride, W, H } = require('./ride.cjs');
const [out, k = '7', p = '3'] = process.argv.slice(2), g = P.kit.ground;
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', '30', '-i', '-', '-vf', 'scale=1200:646:flags=neighbor', '-c:v', 'libx264', '-preset', 'fast', '-crf', '25', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
(async () => {
  const state = await ride(P, { k: +k, p: +p, see: (f, px) => {
    // (The cells are the bytes ffmpeg wants, red first; an empty one is the page's ground. A copy: the next is drawn while this is on its way.)
    const b = Uint32Array.from(px); for (let i = 0; i < b.length; i += 1) if (b[i] === 0) b[i] = g;
    return ff.stdin.write(Buffer.from(b.buffer)) ? null : new Promise((r) => ff.stdin.once('drain', r));
  } });
  ff.stdin.end(); await new Promise((r) => ff.on('close', r));
  console.log(out, (fs.statSync(out).size / 1e6).toFixed(1), 'MB, ended at zoom', state.visit.zoom.toFixed(3)); process.exit(0);
})();
