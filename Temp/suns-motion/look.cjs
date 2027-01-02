/**
 * SUNS IN MOTION, what an eye can follow, and films with one thing changed at a time.
 *   node Temp/suns-motion/look.cjs <name> [today] [noglow] [held] [point] [along] [glide] [pass=0.3] [from=6000] [to=0] [secs=12] [which=middle]
 *   today: the crowd off | noglow: AFTERGLOW 0 | held: no sun lights or goes out | point: a sun's halo as large as it is from there | along: a sun's light lies along the way it went in the picture | glide: faint ones share their light between dots
 *   real: the page's own code draws it all, and lays the lines itself (counted as `along`) | keep: the raw pictures stay, for beside.cjs | root=<tree>: that tree's page
 *   at=500 turn=1 [jerk=4]: standing that many light-years off, the view turned to and fro, at the most so many radians a second (jerk: the hand heard only every so many pictures)
 * Into Temp/suns-motion/out: <name>.mp4, twelve stills, twelve sheets of 12 pictures laid over one another (the crowd alone: early blue, late yellow), and <name>.json.
 */
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp'), { execFileSync } = require('node:child_process'), { stand, W, H, LY } = require('../every-speck/kit.cjs');
const [name, ...rest] = process.argv.slice(2), is = (w) => rest.includes(w), num = (k, or) => { const a = rest.find((r) => r.startsWith(`${k}=`)); return a === undefined ? or : Number(a.split('=')[1]); }, which = (rest.find((r) => r.startsWith('which=')) ?? 'which=middle').slice(6), OUT = path.join(__dirname, 'out');
const FROM = num('from', 6000), SECS = num('secs', 12), N = Math.round(SECS * 60), EASE = 45, CRISP = 1.15, FAINT = 0.26;
fs.mkdirSync(OUT, { recursive: true });
const ROOT = rest.find((r) => r.startsWith('root='))?.slice(5), LAY = [...(is('held') ? [['cyclical/any-sun.ts', 'lived.f * STEPS', '((globalThis as any).__life ??= lived.f * STEPS)']] : [])];
const T = stand(which, { ...(ROOT === undefined ? {} : { root: path.resolve(ROOT) }), on: !is('today'), lay: LAY, dials: is('noglow') ? { afterglow: 0 } : {} }), law = T.K.at('cyclical/suns-by-address'), tables = T.A.tablesFor(T.g.portrait.field), goal = num('to', 0) || T.far();
// (`point`: a glow keeps its size on the screen only as far as the crowd is not there; among the crowd it is as large as it is from there.)
let crowd = 0; if (is('point')) { const W0 = T.K.at('starfieldplus/whereabouts'), was0 = W0.bloomStretch, share = T.A.crowdShare; T.A.crowdShare = (...a) => (crowd = share(...a)); W0.bloomStretch = (...a) => was0(...a) ** (1 - crowd); }
for (const k of ['open', 'most', 'dulls', 'spares']) if (rest.some((r) => r.startsWith(`${k}=`))) T.A.ANY_SUN.turning[k] = num(k, 0);
if (rest.some((r) => r.startsWith('pass='))) T.A.ANY_SUN.passes = num('pass', 0.3);
const ALSO = (rest.find((r) => r.startsWith('also=')) ?? 'also=').slice(5).split(',').filter(Boolean).map(Number), AT = num('at', 0), TURN = num('turn', 0), JERK = num('jerk', 1), yawOf = (n) => { const m = Math.floor(n / JERK) * JERK; return (TURN * 6) / (2 * Math.PI) * Math.sin((2 * Math.PI * m) / 360); };
const way = (n) => { if (AT > 0) return AT; const run = N - 1 - EASE, at = n < EASE ? (n * n) / (2 * EASE) : n < N - 1 - EASE ? n - EASE / 2 : run - (N - 1 - n) ** 2 / (2 * EASE); return FROM * (goal / FROM) ** (at / run); };
/* ---- the crowd laid here, for the tries: the kernel's list, its looks, and where each dot was a picture ago (by its place, from the last eye) */
let last = null, listed = null; const room = new Float32Array(W * H * 3), cl = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), crisp = (f) => cl((f - 0.5) * CRISP + 0.5), easy = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const put = (x, y, c, s) => { if (x < 0 || y < 0 || x >= W || y >= H || s <= 0.004) return; const i = (y * W + x) * 3; for (let k = 0; k < 3; k += 1) { const v = c[k], w = room[i + k]; room[i + k] = w + (Math.max(0, v - w) * 0.75 + (v - (v * w) / 255) * 0.25) * s; } };
function stamp(X, Y, m, ink, deep, part) {
  const sx = X - 0.5, sy = Y - 0.5, x = Math.floor(sx), y = Math.floor(sy);
  if (m <= 1) { const t = is('glide') ? 1 : cl((m - 0.75) * 4), hard = CRISP / Math.max(0.002, t), a = cl((sx - x - 0.5) * hard + 0.5), b = cl((sy - y - 0.5) * hard + 0.5), c = [0, 1, 2].map((k) => (ink[k] * m + deep[k] * (1 - m)) * m); put(x, y, c, (1 - a) * (1 - b) * part); put(x + 1, y, c, a * (1 - b) * part); put(x, y + 1, c, (1 - a) * b * part); put(x + 1, y + 1, c, a * b * part); return; }
  const r = Math.sqrt(m), far = Math.min(13, 1.05 * r * (1 + (0.03 * (r - 1)) / (1 + 0.12 * r))), rc = Math.min(3.2, Math.max(0.5, 0.26 * far)), white = 0.5 * easy(2.5, 9, m), core = ink.map((v) => v * (1 - white) + 255 * white), R = Math.max(far, 1);
  for (let v = Math.ceil(sy - R); v <= sy + R; v += 1) for (let u = Math.ceil(sx - R); u <= sx + R; u += 1) { const dx = Math.abs(u - sx), dy = Math.abs(v - sy), q = Math.hypot(dx, dy), cw = rc <= 0.5 ? cl(1 - dx) * cl(1 - dy) : cl(rc + 0.5 - q); let hw = 0; if (q < far) { const t = 1 - q / far, l = t * t * (0.68 + 0.77 * Math.max(cl(1 - dx), cl(1 - dy))); hw = cl((l - 0.05) * 3.1) * Math.min(1, l + 0.12) * (1 - cw) * 0.93; } if (cw + hw < 0.004) continue; put(u, v, [0, 1, 2].map((k) => core[k] * cw + ink[k] * hw), part); }
}
function lay(s, cam, pixels) {
  const inks = T.A.inksNow(), out = []; room.fill(0);
  for (let n = 0; n < s.many; n += 1) {
    const i = (s.ink[n] & 31) * 4, ink = [inks[i], inks[i + 1], inks[i + 2]], deep = [inks[i + 128], inks[i + 129], inks[i + 130]]; let m = s.light[n], x0 = s.x[n], y0 = s.y[n], L = 0;
    if (last !== null) { const a = (s.x[n] - W / 2) / cam.focal, b = (H / 2 - s.y[n]) / cam.focal, k = s.far[n] / LY / Math.sqrt(1 + a * a + b * b), P = ['x', 'y', 'z'].map((q) => cam[q] + (cam[`f${q}`] + cam[`r${q}`] * a + cam[`u${q}`] * b) * k - last[q]), z = P[0] * last.fx + P[1] * last.fy + P[2] * last.fz; if (z > 0) { x0 = W / 2 + ((P[0] * last.rx + P[1] * last.ry + P[2] * last.rz) * last.focal) / z; y0 = H / 2 - ((P[0] * last.ux + P[1] * last.uy + P[2] * last.uz) * last.focal) / z; L = Math.hypot(s.x[n] - x0, s.y[n] - y0); } }
    if (is('along') && L > 1) { m = (m + FAINT) / L - FAINT; if (m < 0.02) continue; const steps = Math.ceil(L); for (let q = 0; q < steps; q += 1) { const t = (q + 0.5) / steps; stamp(x0 + (s.x[n] - x0) * t, y0 + (s.y[n] - y0) * t, m, ink, deep, 1); } } else stamp(s.x[n], s.y[n], m, ink, deep, 1);
    out.push({ n, x: s.x[n], y: s.y[n], x0, y0, L, m, far: s.far[n], name: s.address[n] });
  }
  if (pixels !== null) for (let i = 0; i < W * H; i += 1) { const c = room.subarray(i * 3, i * 3 + 3); if (c[0] + c[1] + c[2] < 1) continue; const p = pixels[i] || T.ground, v = [0, 8, 16].map((b, k) => Math.max((p >>> b) & 255, Math.min(255, Math.round(c[k])))); pixels[i] = (0xff000000 | v[0] | (v[1] << 8) | (v[2] << 16)) >>> 0; }
  return out;
}
const own = is('along') || is('glide'); let alone = null;
{ const draw = T.A.drawCrowd, idle = new Uint32Array(W * H); T.A.drawCrowd = (state, pixels, w, h, cam, ...more) => { alone = new Uint32Array(W * H); draw(state, own ? idle : pixels, w, h, cam, ...more); const s = T.A.crowdSeen(); if (s === null) return; listed = lay(s, cam, own ? pixels : null); if (own) lay(s, cam, alone); else draw(state, alone, w, h, cam, ...more); last = { ...cam }; }; }
/* ---- flashes and leaps, as GALAXY SUNS counts them (film.cjs): squares of 8 dots; a flash goes up and back by over 4 in 100 within two pictures, a leap is over 8 in one */
let qa = null, qb = null; function flicker(b) { const S = 8, cols = Math.floor(W / S), rows = Math.floor(H / S), c = new Float32Array(cols * rows); let light = 0; for (let y = 0; y < rows * S; y += 1) for (let x = 0; x < cols * S; x += 1) { const i = (y * W + x) * 4, l = 0.3 * b[i] + 0.5 * b[i + 1] + 0.2 * b[i + 2]; light += l; c[(y >> 3) * cols + (x >> 3)] += l / 64 / 2.55; } let f = 0, l = 0; if (qa) for (let i = 0; i < c.length; i += 1) { const p = qb[i] - qa[i], q = c[i] - qb[i]; if (Math.abs(p) > 4 && Math.abs(q) > 4 && p * q < 0) f += 1; else if (Math.abs(p) > 8) l += 1; } qa = qb; qb = c; return { flash: f, leap: l, light: light / (c.length * 64) }; }
/* ---- what an eye can follow */
const median = (l) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : null; };
function follow(was, now) {
  const G = 8, cols = Math.ceil(W / G), grid = new Map(); for (const a of now) { const k = Math.floor(a.y / G) * cols + Math.floor(a.x / G); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(a); } const then = new Map(now.map((a) => [a.name, a]));
  let asked = 0, wrong = 0, hops = 0, aside = 0, faint = 0, quick = 0; const speed = [], movers = [], slow = [];
  for (const a of was) { const b = then.get(a.name); if (b === undefined) continue; const d = Math.hypot(b.x - a.x, b.y - a.y); asked += 1; speed.push(d); (d > 1 ? movers : slow).push(a.far);
    if (d > 1) quick += 1; if (!((is('along') || is('real')) && d > 1)) { let best = d, who = b; const gx = Math.floor(a.x / G), gy = Math.floor(a.y / G), R = Math.min(4, Math.ceil(d / G)); for (let j = -R; j <= R; j += 1) for (let i = -R; i <= R; i += 1) for (const c of grid.get((gy + j) * cols + gx + i) ?? []) { const e = Math.hypot(c.x - a.x, c.y - a.y); if (e < best - 1e-9) { best = e; who = c; } } if (who !== b) wrong += 1; }
    if (a.m < 0.75 && !is('glide')) { faint += 1; const ux = Math.floor(b.x) - Math.floor(a.x), uy = Math.floor(b.y) - Math.floor(a.y); if ((ux || uy) && d < 1) { hops += 1; aside += (Math.acos(cl((ux * (b.x - a.x) + uy * (b.y - a.y)) / (Math.hypot(ux, uy) * d + 1e-12))) * 180) / Math.PI; } } }
  return { many: now.length, asked, wrong, quick, hops, aside: hops ? aside / hops : 0, faint, speed: median(speed), movers: median(movers), slow: median(slow) };
}
const raw = path.join(OUT, `${name}.raw`), fd = fs.openSync(raw, 'w'), told = [], keep = []; T.off(AT > 0 ? AT : FROM, 150); let was = listed; const H0 = H * 2, box = (t) => Buffer.from(`<svg width="${W * 2}" height="44"><rect width="100%" height="100%" fill="#2a2a2a"/><text x="10" y="33" font-family="DejaVu Sans Mono,monospace" font-size="30" font-weight="bold" fill="#ffd070">${t}</text></svg>`), ring = [], jobs = [];
for (let n = 0; n < N; n += 1) {
  const ly = way(n); T.hold(ly); if (TURN > 0) T.g.visit.yaw += yawOf(n); T.step(); listed = null; alone = null; T.draw(); const seen = T.shown(); fs.writeSync(fd, seen); const row = { n, ly, pace: n > 0 ? (way(n - 1) - ly) * 60 : 0, ...flicker(seen) };
  if (listed !== null) { if (was !== null) Object.assign(row, follow(was, listed)); ring.push(alone); if (ring.length > 12) ring.shift(); } was = listed;
  if (n % 60 === 30 && listed !== null) { const F = T.K.at('starfieldplus/sun-now').livedBy(T.g).f * law.STEPS, per = 60 * (row.life = F - (told[n - 1]?.at ?? F)); let young = 0; for (const a of listed) { const s = law.sunAt(tables, a.name); if (s !== null && (F - s.born < per || s.dies - F < per)) young += 1; } row.turned = young; }
  if (listed !== null && n % 60 === 29) row.at = T.K.at('starfieldplus/sun-now').livedBy(T.g).f * law.STEPS;
  told.push(row);
  if (ALSO.includes(n)) jobs.push(sharp(T.shown(), { raw: { width: W, height: H, channels: 4 } }).resize(W * 2, H * 2, { kernel: 'nearest' }).png().toFile(path.join(OUT, `${name}-at-${n}.png`)));
  if (n % 60 === 30) { const still = T.shown(), k = String((n - 30) / 60 + 1).padStart(2, '0'), say = ly >= 100 ? Math.round(ly).toLocaleString('en-US') : ly.toFixed(1), frame = async () => { const big = await sharp(still, { raw: { width: W, height: H, channels: 4 } }).resize(W * 2, H0, { kernel: 'nearest' }).png().toBuffer(); await sharp({ create: { width: W * 2, height: H0 + 44, channels: 3, background: '#000' } }).composite([{ input: box(`${name.toUpperCase()}  SUN AHEAD ${say} LIGHT-YEARS`), left: 0, top: 0 }, { input: big, left: 0, top: 44 }]).png().toFile(path.join(OUT, `${name}-still-${k}.png`)); }; jobs.push(frame());
    if (ring.length === 12) { const sum = Buffer.alloc(W * H * 3); ring.forEach((p, t) => { const q = t / 11, c = [60 + 195 * q, 90 + 130 * q, 255 - 215 * q]; for (let i = 0; i < p.length; i += 1) { const v = p[i]; if (v === 0) continue; const l = Math.max(v & 255, (v >>> 8) & 255, (v >>> 16) & 255) / 255; for (let b = 0; b < 3; b += 1) sum[i * 3 + b] = Math.max(sum[i * 3 + b], Math.min(255, c[b] * (0.35 + 0.65 * l))); } }); jobs.push(sharp(sum, { raw: { width: W, height: H, channels: 3 } }).resize(W * 2, H0, { kernel: 'nearest' }).png().toFile(path.join(OUT, `${name}-ways-${k}.png`))); } }
}
fs.closeSync(fd);
void Promise.all(jobs).then(async () => {
  fs.writeFileSync(path.join(OUT, `${name}.json`), JSON.stringify(told));
  { let d = 0; for (let n = 1; n < N; n += 1) d = Math.max(d, Math.abs(told[n].light - told[n - 1].light)); console.log(`FLICKER ${name}: flashes ${told.reduce((s, r) => s + r.flash, 0)}, leaps ${told.reduce((s, r) => s + r.leap, 0)}, by seconds ${Array.from({ length: SECS }, (_, k) => told.slice(k * 60, k * 60 + 60).reduce((s, r) => s + r.flash, 0)).join(' ')}; greatest step of the mean light ${d.toFixed(2)} of 255`); }
  console.log(`LOOK ${name}: second | ly, ly a second | suns | step in the middle, dots a picture | quicker than a dot a picture, in 100 | taken for a neighbour, in 100 | hops a picture, degrees aside | light-years off: those that move, those that hardly do | lit or went out within a second`);
  for (let k = 0; k < SECS; k += 1) { const l = told.slice(k * 60, k * 60 + 60).filter((r) => r.asked > 0), mean = (f) => (l.length ? l.reduce((s, r) => s + f(r), 0) / l.length : 0), r = told[k * 60 + 30]; console.log(`ROW ${k + 0.5} | ${r.ly.toFixed(0)}, ${r.pace.toFixed(0)} | ${Math.round(mean((v) => v.many))} | ${mean((v) => v.speed).toFixed(2)} | ${mean((v) => (100 * v.quick) / v.asked).toFixed(1)} | ${mean((v) => (100 * v.wrong) / v.asked).toFixed(1)} | ${Math.round(mean((v) => v.hops))}, ${mean((v) => v.aside).toFixed(0)} | ${Math.round(r.movers ?? 0)}, ${Math.round(r.slow ?? 0)} | ${r.turned ?? '-'}`); }
  const bar = path.join(OUT, `${name}-bar.png`); fs.writeFileSync(bar, await sharp(box((rest.find((r) => r.startsWith('say=')) ?? `say=${name}`).slice(4).replace(/_/g, ' ').toUpperCase())).png().toBuffer());
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', '60', '-i', raw, '-loop', '1', '-r', '60', '-i', bar, '-filter_complex', `[0]scale=${W * 2}:${H * 2}:flags=neighbor,format=yuv444p[a];[1]format=yuv444p[b];[b][a]vstack=2:shortest=1,format=yuv420p`, '-frames:v', String(N), '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-maxrate', '17M', '-bufsize', '20M', '-movflags', '+faststart', path.join(OUT, `${name}.mp4`)], { stdio: 'inherit' }); if (!is('keep')) fs.rmSync(raw);
});
