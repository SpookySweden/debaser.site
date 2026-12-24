// THE NEW GROUND, D3: a flight at its REAL pace, the helper threads working beside it as on the site (every other bench waits for everything): measured by STEADY's meter, and kept as pictures, a film, or both. One way after another, never two at once.
//   node Temp/new-ground/real.cjs outdir [--ways net,D] [--world temperate:0] [--path fall|film] [--sun 0.62] [--stills 60,90,...] [--film out.mp4] [--cold] [--size 384x216]
if (process.argv.join(' ').includes(',D') && !process.env.D_TREE) { console.error('D: D_TREE says where the older checkout is'); process.exit(1); }
// fall: laptop.cjs's own (from 1.35 radii up to 0.006 in 2.8 s), then two seconds low down, sliding on. film: 20 s, a look from orbit, his fall, along the ground, up again and a second, quicker fall elsewhere. --cold: not waiting for anything before the first picture, the world's list neither.
const fs = require('node:fs'), path = require('node:path'), { spawn } = require('node:child_process');
const { open, flight } = require('./laptop.cjs'), { compare, walked, drawn } = require('./meter.cjs');
if (process.argv.join(' ').match(/--ways \S*D/) && !process.env.D_TREE) { console.error('D: say where the older checkout is: D_TREE'); process.exit(1); }
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
const out = args[0], [W, H] = opt('size', '384x216').split('x').map(Number), [kind, nth] = opt('world', 'temperate:0').split(':'), way = opt('path', 'fall'), Z = Number(opt('zoom', 4));
const ease = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const PATHS = {
  fall: { frames: 290, high: (n) => [1.35, 0.006, Math.min(1, n / 169)], slide: (n) => (n > 190 ? 0.0022 : 0) },
  // (Seconds: 0 to 2 orbit; to 6 the fall; to 11 along the ground; to 13.5 up; to 14.5 across; to 17.3 the quick fall; low to the end.)
  film: { frames: 1200, high: (n) => { const s = n / 60; return s < 11 ? [1.35, 0.006, ease((s - 1.5) / 4.8)] : s < 14.5 ? [0.006, 0.7, ease((s - 11) / 2.5)] : [0.7, 0.005, ease((s - 14.5) / 2.8)]; }, slide: (n) => { const s = n / 60; return s > 6 && s < 11 ? 0.002 * ease(s - 6) * ease(11 - s) : s > 12.5 && s < 14.5 ? 0.45 * ease((s - 12.5) / 0.6) * ease((14.5 - s) / 0.6) : s > 17.6 ? 0.002 * ease(s - 17.6) : 0; } },
};
/** The places of a picture's cells on the land (ground-net.ts `placeOf`), worked out afterwards: while it flies there is no time. */
function placesOf({ lb, high, C, at }) {
  const P = new Float32Array(W * H * 3).fill(NaN), k = at.k / at.r;
  for (let i = 0; i < W * H; i += 1) {
    if (lb[i] === 255) continue;
    const u = ((i % W) - at.cx + 0.5) * k, w = (((i / W) | 0) - at.cy + 0.5) * k, x = C[9] + u * C[3] + w * C[6], y = C[10] + u * C[4] + w * C[7], z = C[11] + u * C[5] + w * C[8];
    const a = x * x + y * y + z * z, b = x * C[0] + y * C[1] + z * C[2], R = 1 + high[i] * at.lift, disc = b * b - a * (C[0] * C[0] + C[1] * C[1] + C[2] * C[2] - R * R);
    if (disc < 0) continue;
    const d = (-b - Math.sqrt(disc)) / a;
    P[i * 3] = C[0] + x * d; P[i * 3 + 1] = C[1] + y * d; P[i * 3 + 2] = C[2] + z * d;
  }
  return P;
}
const pct = (list, p) => { const s = list.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const rows = [];
  for (const name of opt('ways', 'net').split(',')) {
    const L = open(name), keep = [];
    L.G.NOTED.on = true;
    const { times, cpu } = await flight(L, ['', kind, Number(nth), 1.006, true], (n, took, high, px) => { const { CE, PROBE_AT } = L.G.probe(); keep.push({ n, high: Math.hypot(CE[0], CE[1], CE[2]) - 1, px: px.slice(), lb: L.NET.LAID.what.slice(0, W * H), tall: L.NET.LAID.high.slice(0, W * H), C: Float64Array.from(CE), at: { ...PROBE_AT }, W, H }); }, null, { ...PATHS[way], sun: Number(opt('sun', 0.62)), cold: args.includes('--cold') });
    const png = (k, file) => new Promise((ok) => { const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-i', '-', '-vf', `scale=${W * Z}:${H * Z}:flags=neighbor`, '-frames:v', '1', file], { stdio: ['pipe', 'inherit', 'inherit'] }); ff.on('exit', ok); ff.stdin.end(solid(k.px)); });
    const solid = (px) => { const o = px.slice(); for (let i = 0; i < o.length; i += 1) if (o[i] === 0) o[i] = 0xff000000; return Buffer.from(o.buffer); };
    await Promise.all(opt('stills', '').split(',').filter(Boolean).map((n) => png(keep[Number(n)], path.join(out, `${name}-${String(n).padStart(4, '0')}.png`))));
    if (opt('film') !== undefined && name === 'net') await new Promise((ok) => { const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', '60', '-i', '-', '-vf', `scale=${W * 5}:${H * 5}:flags=neighbor`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', opt('film')], { stdio: ['pipe', 'inherit', 'inherit'] }); ff.on('exit', ok); for (const k of keep) ff.stdin.write(solid(k.px)); ff.stdin.end(); });
    if (!args.includes('--nometer')) {
      // (Every second picture, as the other benches do.)
      const all = [], last = [];
      for (const k of keep) { if (k.n % 2 !== 0) continue; k.high1 = k.high; const now = { n: k.n, px: k.px, C: k.C, at: k.at, W, H, high: k.high, P: placesOf({ lb: k.lb, high: k.tall, C: k.C, at: k.at }) }; if (last.length > 1) { const a = last[last.length - 2], b = last[last.length - 1], r = compare(a, b, now, null); const w = last.length > 14 && (k.n / 2) % 3 === 0 ? walked(last[last.length - 15], b) : null; all.push({ n: b.n, high: b.high, ...r, ...(w ? { walk: Math.min(w.gone / Math.max(1, w.of0), w.come / Math.max(1, w.of1)) } : {}), ...drawn(b) }); } last.push(now); if (last.length > 16) last.shift(); }
      const part = (is) => { const r = all.filter((x) => is(x) && x.ground > 0), s = (f) => r.reduce((a, x) => a + x[f], 0), g = Math.max(1, s('ground')), w = r.filter((x) => x.walk !== undefined); return `${((100 * s('pop')) / g).toFixed(2)} / ${((100 * s('blink')) / g).toFixed(2)} / ${w.length ? ((100 * w.reduce((a, x) => a + x.walk, 0)) / w.length).toFixed(1) : '-'}`; };
      const worst = all.filter((x) => x.ground > 2000).sort((a, b) => b.pop / b.ground - a.pop / a.ground).slice(0, 5).map((x) => `${x.n}: ${((100 * x.pop) / x.ground).toFixed(1)}`).join(', ');
      rows.push({ way: name, 'orbit to 0.3': part((x) => x.high > 0.3), '0.3 to 0.05': part((x) => x.high <= 0.3 && x.high > 0.05), 'under 0.05, coming down': part((x) => x.high <= 0.05 && x.n <= 200), 'low down': part((x) => x.high <= 0.05 && x.n > 200), 'worst pictures, % of the land': worst });
    }
    console.log(name, `ms a picture ${pct(times, 0.5).toFixed(1)} / ${pct(times, 0.95).toFixed(1)}, the most ${pct(times, 1).toFixed(0)}; own work ${pct(cpu, 0.5).toFixed(1)} / ${pct(cpu, 0.95).toFixed(1)}, the most ${pct(cpu, 1).toFixed(0)}`);
  }
  if (rows.length) { console.log('POP / BLINK / WALKED, %'); console.table(rows); }
  process.exit(0);
})();
