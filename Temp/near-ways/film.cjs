/** Ten seconds from the system whole to its world: by the wheel as a hand turns it, or by one click. Thirty pictures a second, 1200 x 646. node Temp/near-ways/film.cjs <out.mp4> <case> <wheel | click> [seconds, 10] [today]
 * It says which pictures stand out: changed far more than those beside them (a leap). */
const { stand } = require('./kit.cjs'), { spawn } = require('node:child_process');
const [out, which, by, secs = '10', today] = process.argv.slice(2), W = 600, H = 323, T = stand(which, { near: today !== 'today', w: W, h: H }), { g, who } = T;
if (process.env.OFF === 'dust') T.N.dust = false;
(async () => {
  T.atSun(who.sun); T.go(60, 3);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', '30', '-i', '-', '-vf', 'scale=1200:646:flags=neighbor', '-c:v', 'libx264', '-crf', '25', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const n = Number(secs) * 30, every = 8, changed = []; let last = null;
  if (by === 'click') { T.go(1, 1); T.St.goTo(g, who.sun, T.gv(), who.planet); }
  for (let f = 0; f < n; f += 1) {
    if (by === 'wheel' && f % every === 0 && !(g.visit.planet >= 0 && g.visit.zoom < 0.9 * (g.visit.first ?? 1))) { const p = T.spot(who.sun, who.planet); if (g.visit.planet < 0) T.point(p); T.act('wheel-in'); }
    T.go(2, 2);
    const buf = Buffer.alloc(W * H * 3); let c = 0;
    for (let i = 0; i < T.pixels.length; i += 1) { const q = T.pixels[i]; buf[i * 3] = q & 255; buf[i * 3 + 1] = (q >>> 8) & 255; buf[i * 3 + 2] = (q >>> 16) & 255; if (last !== null) { const d = Math.abs(buf[i * 3 + 1] - last[i * 3 + 1]); if (d > 12) c += d; } }
    if (last !== null) changed.push(c); last = buf;
    if (!ff.stdin.write(buf)) await new Promise((q) => ff.stdin.once('drain', q));
  }
  ff.stdin.end(); await new Promise((q) => ff.on('close', q));
  const odd = changed.map((v, i) => [i, v, v / (1 + [i - 3, i - 2, i + 2, i + 3].map((k) => changed[k] ?? v).sort((a, b) => a - b)[2])]).filter((x) => x[1] > 30000 && x[2] > 2);
  console.log(`${out}: ${changed.length + 1} pictures; stand out: ${odd.map((x) => `${((x[0] + 1) / 30).toFixed(2)} s x${x[2].toFixed(1)}`).join(', ') || 'none'}`);
})();
