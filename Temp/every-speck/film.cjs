/**
 * THE WAY TO ONE SUN, twelve seconds at CYCLE 10, today above and new below: from 6,000 light-years to the sun's system, evenly by the roll. node Temp/every-speck/film.cjs [young | middle | old]
 * Into Temp/every-speck/out: the film, twelve of its pictures, and what was counted in every picture. Flashes and leaps as GALAXY SUNS counted them: squares of 8 dots; a flash goes up and back by over 4 in 100 within two pictures, a leap is over 8 in one.
 */
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp'), { execFileSync, spawn } = require('node:child_process'), { stand, W, H } = require('./kit.cjs');
const OUT = path.join(__dirname, 'out'), N = 720, EASE = 45, FROM = 6000, only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null, which = ['young', 'middle', 'old'].find((w) => process.argv.includes(w)) ?? 'middle', raw = (w) => path.join(OUT, `${w}.raw`);
const lum = (r, g, b) => 0.3 * r + 0.5 * g + 0.2 * b;
function counter() { const S = 8, cols = Math.floor(W / S), rows = Math.floor(H / S), n = cols * rows; let a = null, b = null; const each = []; return { each, add(L) { const c = new Float32Array(n); for (let y = 0; y < rows * S; y += 1) for (let x = 0; x < cols * S; x += 1) c[(y >> 3) * cols + (x >> 3)] += L[y * W + x] / 64 / 2.55; let f = 0, l = 0; if (a) for (let i = 0; i < n; i += 1) { const p = b[i] - a[i], q = c[i] - b[i]; if (Math.abs(p) > 4 && Math.abs(q) > 4 && p * q < 0) f += 1; else if (Math.abs(p) > 8) l += 1; } each.push([f, l]); a = b; b = c; } }; }
const lightOf = (q, L) => { for (let i = 0; i < L.length; i += 1) { const p = q[i]; L[i] = lum(p & 255, (p >>> 8) & 255, (p >>> 16) & 255); } return L; };
/** So many light-years off at picture `n`: the same share nearer every picture, slowly begun and slowly ended. */
function way(n, to) { const run = N - 1 - EASE, at = n < EASE ? (n * n) / (2 * EASE) : n < N - 1 - EASE ? n - EASE / 2 : run - (N - 1 - n) ** 2 / (2 * EASE); return FROM * (to / FROM) ** (at / run); }
function one(what) {
  const T = stand(which, { on: what === 'new' }), to = T.far(), L = new Float32Array(W * H), all = counter(), alone = counter(), truth = counter(), told = [], fd = fs.openSync(raw(what), 'w'), bare = new Uint32Array(W * H), sun = T.g.visit.system;
  let args = null; if (what === 'new') { const draw = T.A.drawCrowd; T.A.drawCrowd = (...a) => { args = a; draw(...a); }; T.crowd = draw; }
  T.off(FROM, 150); let was = new Map();
  for (let n = 0; n < N; n += 1) {
    const ly = way(n, to); T.hold(ly); T.step(); args = null; T.draw(); const b = T.shown(); fs.writeSync(fd, b); const q = new Uint32Array(b.buffer, b.byteOffset, W * H); let light = 0; lightOf(q, L); for (const v of L) light += v; all.add(L);
    const row = { n, ly: T.far(), light: light / (W * H), same: T.g.visit.system === sun };
    if (args !== null) {
      bare.fill(0); const list = [...args]; list[1] = bare; T.crowd(...list); alone.add(lightOf(bare, L)); const s = T.A.crowdSeen(), here = new Map(); L.fill(0);
      const pops = [0, 0], bins = [300, 1000, 3000, Infinity].map(() => ({ many: 0, moved: [], light: 0 })); row.many = s.many;
      for (let k = 0; k < s.many; k += 1) { const x = s.x[k], y = s.y[k], m = s.light[k], far = s.far[k], a = s.address[k], X = Math.floor(x - 0.5), Y = Math.floor(y - 0.5), u = x - 0.5 - X, v = y - 0.5 - Y; here.set(a, [x, y, m, far]);
        for (const [i, j, p] of [[0, 0, (1 - u) * (1 - v)], [1, 0, u * (1 - v)], [0, 1, (1 - u) * v], [1, 1, u * v]]) if (X + i >= 0 && Y + j >= 0 && X + i < W && Y + j < H) L[(Y + j) * W + X + i] = Math.min(255, L[(Y + j) * W + X + i] + 220 * Math.min(1, m) * p);
        const bin = bins.find((_, i) => far < [300, 1000, 3000, Infinity][i]), o = was.get(a); bin.many += 1; bin.light += m; if (o !== undefined) { bin.moved.push(Math.hypot(x - o[0], y - o[1])); if (Math.abs(m - o[2]) > 0.25 * Math.max(0.6, Math.min(m, o[2]))) pops[1] += 1; } else if (n > 0 && m > 0.15 && x > 16 && y > 16 && x < W - 16 && y < H - 16) pops[0] += 1; }
      let went = 0; for (const [a, o] of was) if (!here.has(a) && o[2] > 0.15 && o[0] > 16 && o[1] > 16 && o[0] < W - 16 && o[1] < H - 16) went += 1;
      truth.add(L); was = here; Object.assign(row, { came: pops[0], jumped: pops[1], went, bins: bins.map((v) => [v.many, v.moved.sort((p, r) => p - r)[v.moved.length >> 1] ?? 0, v.many ? v.light / v.many : 0]) });
    }
    told.push(row);
  }
  fs.closeSync(fd); fs.writeFileSync(path.join(OUT, `${what}.json`), JSON.stringify({ told, all: all.each, alone: alone.each, truth: truth.each }));
}
const words = (t, px = 32) => Buffer.from(`<svg width="${W * 2}" height="44"><rect width="100%" height="100%" fill="#2a2a2a"/><text x="10" y="33" font-family="DejaVu Sans Mono,monospace" font-size="${px}" font-weight="bold" fill="#ffd070">${t}</text></svg>`);
async function join() {
  for (const w of ['today', 'new']) await sharp(words(w.toUpperCase())).png().toFile(path.join(OUT, `bar-${w}.png`));
  const film = path.join(OUT, `every-speck-film-${which}.mp4`), input = (w) => ['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', '60', '-i', raw(w)], bar = (w) => ['-loop', '1', '-r', '60', '-i', path.join(OUT, `bar-${w}.png`)], big = `scale=${W * 2}:${H * 2}:flags=neighbor,format=yuv444p`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...input('today'), ...input('new'), ...bar('today'), ...bar('new'), '-filter_complex', `[0]${big}[a];[1]${big}[b];[2]format=yuv444p[c];[3]format=yuv444p[d];[c][a][d][b]vstack=4:shortest=1,format=yuv420p`, '-frames:v', String(N), '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-maxrate', '17M', '-bufsize', '20M', '-movflags', '+faststart', film], { stdio: 'inherit' });
  const [A, B] = ['today', 'new'].map((w) => JSON.parse(fs.readFileSync(path.join(OUT, `${w}.json`), 'utf8'))), fds = ['today', 'new'].map((w) => fs.openSync(raw(w), 'r')), at = (fd, n) => { const b = Buffer.alloc(W * H * 4); fs.readSync(fd, b, 0, b.length, n * b.length); return sharp(b, { raw: { width: W, height: H, channels: 4 } }).resize(W * 2, H * 2, { kernel: 'nearest' }).png().toBuffer(); };
  for (let k = 0; k < 12; k += 1) { const n = 30 + 60 * k, ly = B.told[n].ly, say = ly >= 100 ? Math.round(ly).toLocaleString('en-US') : ly.toFixed(1), [a, b] = await Promise.all(fds.map((fd) => at(fd, n))); await sharp({ create: { width: W * 2, height: H * 4 + 88, channels: 3, background: '#000' } }).composite([{ input: words(`TODAY  ${say} LIGHT-YEARS`), left: 0, top: 0 }, { input: a, left: 0, top: 44 }, { input: words(`NEW  ${say} LIGHT-YEARS`), left: 0, top: 44 + H * 2 }, { input: b, left: 0, top: 88 + H * 2 }]).png().toFile(path.join(OUT, `film-${which}-${String(k + 1).padStart(2, '0')}.png`)); }
  const sum = (l, k, f = 0, t = N) => l.slice(f, t).reduce((s, v) => s + v[k], 0), most = (l, k) => { const v = l.map((r) => r[k]), m = Math.max(...v); return `${m} at ${v.indexOf(m)}`; }, step = (t) => { let m = 0, w = 0; for (let n = 1; n < N; n += 1) { const d = Math.abs(t[n].light - t[n - 1].light); if (d > m) [m, w] = [d, n]; } return `${m.toFixed(2)} of 255 at picture ${w} (${t[w].ly.toFixed(0)} ly)`; };
  console.log(`FILM ${film} ${(fs.statSync(film).size / 1e6).toFixed(1)} MB; ends ${B.told[N - 1].ly.toFixed(2)} light-years off; the sun ahead is the same in every picture: ${[A, B].every((v) => v.told.every((r) => r.same))}`);
  for (const [w, v] of [['today', A], ['new', B]]) console.log(`COUNT ${w}: flashes ${sum(v.all, 0)} (most ${most(v.all, 0)}), leaps ${sum(v.all, 1)} (most ${most(v.all, 1)}); mean light, greatest step from picture to picture ${step(v.told)}`);
  console.log(`COUNT the crowd alone: flashes ${sum(B.alone, 0)}, leaps ${sum(B.alone, 1)} (most ${most(B.alone, 1)}) | its own list laid evenly: flashes ${sum(B.truth, 0)}, leaps ${sum(B.truth, 1)} (most ${most(B.truth, 1)})`);
  const R = B.told.filter((r) => r.came !== undefined); console.log(`COUNT of ${R.length} pictures with a crowd: came in at once ${R.reduce((s, r) => s + r.came, 0)} (most ${Math.max(...R.map((r) => r.came))}), went at once ${R.reduce((s, r) => s + r.went, 0)} (most ${Math.max(...R.map((r) => r.went))}), changed by a quarter in one picture ${R.reduce((s, r) => s + r.jumped, 0)}`);
  console.log('SECOND  ly | suns | dots a picture, and mean light: under 300 ly, to 1,000, to 3,000, farther | flashes/leaps today, new | mean light today, new');
  for (let k = 0; k < 12; k += 1) { const n = 30 + 60 * k, r = B.told[n]; console.log(`ROW ${k + 0.5} s  ${r.ly.toFixed(1)} | ${r.many ?? 0} | ${(r.bins ?? []).map((b) => `${b[0]}: ${b[1].toFixed(2)}, ${b[2].toFixed(2)}`).join(' ; ')} | ${sum(A.all, 0, n - 30, n + 30)}/${sum(A.all, 1, n - 30, n + 30)}, ${sum(B.all, 0, n - 30, n + 30)}/${sum(B.all, 1, n - 30, n + 30)} | ${A.told[n].light.toFixed(1)}, ${r.light.toFixed(1)}`); }
  for (const fd of fds) fs.closeSync(fd); for (const w of ['today', 'new']) { fs.rmSync(raw(w)); fs.rmSync(path.join(OUT, `bar-${w}.png`)); }
}
if (only !== null) one(only);
else { fs.mkdirSync(OUT, { recursive: true }); void Promise.all(['today', 'new'].map((w) => new Promise((done, no) => spawn(process.execPath, [__filename, which, '--only', w], { stdio: 'inherit' }).on('close', (c) => (c === 0 ? done() : no(new Error(`${w}: ${c}`))))))).then(join); }
