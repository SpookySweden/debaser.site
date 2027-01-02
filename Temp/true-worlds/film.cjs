/** Twenty-five seconds by the wheel from the system whole to its world, a moment there, and out again: node Temp/true-worlds/film.cjs <out.mp4> <case> [now]. It says which pictures stand out: changed far more than those beside them (a leap). */
const { stand } = require('../near-ways/kit.cjs'), { spawn } = require('node:child_process');
const [out, which, now] = process.argv.slice(2), W = 600, H = 323, T = stand(which, { worlds: now !== 'now', w: W, h: H }), { g, who } = T, SECS = 25;
(async () => {
  T.atSun(who.sun); T.go(60, 3);
  for (let k = 0; k < 40; k += 1) { const p = T.spot(who.sun, who.planet), s = T.spot(who.sun, -1), wide = p !== null && p.x > 8 && p.x < W - 8 && p.y > 8 && p.y < H - 8; if (wide && Math.hypot(p.x - s.x, p.y - s.y) > 14 + g.sunR) break; if (!wide) { T.point(null); T.act('wheel-out'); } T.go(20, 10); }
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', '30', '-i', '-', '-vf', 'scale=1200:646:flags=neighbor', '-c:v', 'libx264', '-crf', '27', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const n = SECS * 30, changed = []; let last = null, there = -1, rolls = 0, back = 0;
  for (let f = 0; f < n; f += 1) {
    const at = g.visit.planet >= 0 && g.visit.zoom < 1.02 * (g.visit.first ?? 1);
    if (there < 0 && at) there = f;
    if (f > 20 && there < 0 && f % 12 === 0) { if (g.visit.planet < 0) T.point(T.spot(who.sun, who.planet)); T.act('wheel-in'); rolls += 1; }
    if (there >= 0 && f > there + 75 && f % 10 === 0 && (g.visit.planet >= 0 || back < rolls)) { T.act('wheel-out'); back += 1; }
    T.go(2, 2);
    const buf = Buffer.alloc(W * H * 3); let c = 0;
    for (let i = 0; i < T.pixels.length; i += 1) { const q = T.pixels[i]; buf[i * 3] = q & 255; buf[i * 3 + 1] = (q >>> 8) & 255; buf[i * 3 + 2] = (q >>> 16) & 255; if (last !== null) { const d = Math.abs(buf[i * 3 + 1] - last[i * 3 + 1]); if (d > 12) c += d; } }
    if (last !== null) changed.push(c); last = buf;
    if (!ff.stdin.write(buf)) await new Promise((q) => ff.stdin.once('drain', q));
  }
  ff.stdin.end(); await new Promise((q) => ff.on('close', q));
  const odd = changed.map((v, i) => [i, v, v / (1 + [i - 3, i - 2, i + 2, i + 3].map((k) => changed[k] ?? v).sort((a, b) => a - b)[2])]).filter((x) => x[1] > 30000 && x[2] > 2);
  console.log(`${out}: ${rolls} rolls in, there at ${(there / 30).toFixed(1)} s, ${back} out, on ${g.visit.planet < 0 ? 'the sun' : 'the world'}; stand out: ${odd.map((x) => `${((x[0] + 1) / 30).toFixed(2)} s x${x[2].toFixed(1)}`).join(', ') || 'none'}`);
})();
