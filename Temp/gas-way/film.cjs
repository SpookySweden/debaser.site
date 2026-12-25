// THE FILM: in by rolls to the dark and out again, today beside new, 600 x 323 each, 30 pictures a second, 25 s. node Temp/gas-way/film.cjs <out.mp4> k p
// Two halves side by side, each drawn by a process of its own; ffmpeg puts them together.
const { spawn, execFileSync } = require('node:child_process'), path = require('node:path'), fs = require('node:fs');
const [out, k = '17', p = '3', side] = process.argv.slice(2), [W, H, SECONDS] = [600, 323, 25];
if (side === undefined) {
  const parts = ['today', 'new'].map((s) => `${out}.${s}.mp4`); let left = 2;
  for (const [n, s] of ['today', 'new'].entries()) spawn(process.execPath, [__filename, parts[n], k, p, s], { stdio: 'inherit' }).on('close', () => {
    if ((left -= 1) > 0) return;
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', parts[0], '-i', parts[1], '-filter_complex', `[0]pad=${W + 8}:${H + 1}:0:0:0x111111[a];[1]pad=${W}:${H + 1}:0:0:0x111111[b];[a][b]hstack=inputs=2,scale=iw:ih,format=yuv420p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '24', '-movflags', '+faststart', out]);
    for (const f of parts) fs.unlinkSync(f);
    console.log(out, (fs.statSync(out).size / 1e6).toFixed(1), 'MB');
  });
} else {
  const P = require('./page.cjs'), { kit, world, WAY } = P;
  WAY.GAS_WAY.on = side === 'new';
  const w = P.open(W, H), state = world.follow(w, +k, +p), px = new Uint32Array(W * H);
  if (side === 'new') P.ready(state, +k, +p);
  for (let n = 0; n < 140; n += 1) { world.run(w, state, 1); P.draw(w, state, px); }
  state.visit.zoom = 0.8; for (let n = 0; n < 60; n += 1) { world.run(w, state, 1); P.draw(w, state, px); }
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', '30', '-i', '-', '-vf', 'pad=600:324', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '10', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const g = kit.ground, frames = SECONDS * 30;
  (async () => {
    for (let f = 0; f < frames; f += 1) {
      // (A second whole; in by a roll each eleventh picture; three seconds in the dark; out a little faster.)
      if (f >= 30 && f < 400 && f % 11 === 0) P.act(w, state, 'zoom-in');
      if (f >= 470 && f < 735 && f % 8 === 0 && state.visit.zoom < 0.8) P.act(w, state, 'zoom-out');
      world.run(w, state, 2); P.draw(w, state, px);
      const b = Buffer.alloc(W * H * 4); for (let i = 0; i < px.length; i += 1) b.writeUInt32LE(px[i] === 0 ? g : px[i], i * 4);
      if (!ff.stdin.write(b)) await new Promise((r) => ff.stdin.once('drain', r));
    }
    ff.stdin.end(); await new Promise((r) => ff.on('close', r)); process.exit(0);
  })();
}
void path;
