// THE FILM: from the whole ball by rolls down between the towers, a while there, and out again: the way alone, 30 pictures a second, 25 s, 600 x 323 cells shown two for one (1,200 wide).
//   node Temp/gas-way/film.cjs <out.mp4> [k p]
setTimeout(() => process.exit(3), 170_000).unref();
const { spawn } = require('node:child_process'), fs = require('node:fs'), P = require('./page.cjs'), { kit, world, WAY } = P;
const [out, k = '7', p = '3'] = process.argv.slice(2), [W, H, FRAMES] = [600, 323, 750];
WAY.GAS_WAY.on = true;
const w = P.open(W, H), state = world.follow(w, +k, +p), px = new Uint32Array(W * H), g = kit.ground;
P.ready(state, +k, +p);
for (let n = 0; n < 190; n += 1) { world.run(w, state, 1); P.draw(w, state, px); }
state.visit.zoom = 0.8; for (let n = 0; n < 60; n += 1) { world.run(w, state, 1); P.draw(w, state, px); }
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', '30', '-i', '-', '-vf', 'scale=1200:646:flags=neighbor', '-c:v', 'libx264', '-preset', 'fast', '-crf', '25', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
(async () => {
  let next = 30;
  for (let f = 0; f < FRAMES; f += 1) {
    // (A second whole; in by rolls, slower among the clouds; there four seconds and more; and out.)
    const z = state.visit.zoom;
    if (f < 400 && f >= next && z > 0.0062) { P.act(w, state, 'zoom-in'); next = f + (z > 0.05 ? 9 : 16); }
    if (f >= 440 && f >= next && z < 0.78) { P.act(w, state, 'zoom-out'); next = f + (z > 0.03 ? 8 : 18); }
    world.run(w, state, 2); P.draw(w, state, px);
    const b = Buffer.alloc(W * H * 4); for (let i = 0; i < px.length; i += 1) b.writeUInt32LE(px[i] === 0 ? g : px[i], i * 4);
    if (!ff.stdin.write(b)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r));
  console.log(out, (fs.statSync(out).size / 1e6).toFixed(1), 'MB, ended at zoom', state.visit.zoom.toFixed(3)); process.exit(0);
})();
