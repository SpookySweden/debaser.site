// The bench of the ground's shadows: the land and the things of Temp/round-ground (fall.cjs and things.cjs make them once), the drawer as it stands (ROUND) and as it was before this lane (BASE), on one page, drawn by software. `run(f, ...args)` calls one of page.js' functions there.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), W = require('../round-ground/world.cjs'), F = require('../round-ground/fall.cjs'), { need } = require('../round-ground/need.cjs'), { hour, behind, frameAt } = require('../round-ground/hour.cjs'), { lookText } = require('../round-ground/build.cjs'), { bundle, BASE } = require('./build.cjs');
const OUT = path.join(__dirname, 'out'), D = Math.PI / 180; fs.mkdirSync(OUT, { recursive: true });
const C = W.code(), q = W.river();
/** The four places one looks from. Up the river as in docs/lanes/ground-shadows/up-the-river.png; the bank, looked at from close by and across; and from above. */
const VIEWS = {
  river: { say: 'up the river', up: 1.7, turn: -180, pitch: -5 }, bank: { say: 'the bank', up: 1.7, turn: -8, pitch: -13 },
  over: { say: 'from 17 m', up: 17, turn: 0, pitch: -24 }, high: { say: 'from 120 m', up: 120, turn: 0, pitch: -30 },
};
const eyeOf = (v, dx = 0) => { const o = typeof v === 'string' ? VIEWS[v] : v; return C.eyeAt(q.at, q.height, o.up, q.yaw - (o.turn ?? 0) * D + dx, o.pitch * D, 74, 600, 323, 0); };
const SUNS = [60, 32, 12, 4], AZ = 330, HEAT = 0.4;
const sunAt = (high, az = AZ, v = 'river') => hour(q.at, { yaw: q.yaw - (VIEWS[v]?.turn ?? 0) * D, az, high, heat: HEAT, thick: 0.8 });
/** Which squares these eyes ask for: made once, kept as a list. */
async function squares() {
  const f = path.join(OUT, 'squares.json'), key = JSON.stringify(VIEWS); if (fs.existsSync(f)) { const j = JSON.parse(fs.readFileSync(f)); if (j.key === key) return j.all; }
  const eyes = []; for (const v of Object.keys(VIEWS)) for (const a of [-20, -10, 0, 10, 20]) eyes.push(eyeOf(v, a * D)); const all = await need(C, eyes, { say: console.log }); fs.writeFileSync(f, JSON.stringify({ key, all })); return all; }
/** THE LAND'S OWN HEIGHTS round the place, in its level frame (the ball's bend taken off): three nets, 1.5 m, 12 m and 96 m a step, N a side. Kept in out/far.bin. */
const FAR = { N: 1024, steps: [1.5, 12, 96], levels: [8, 6, 4] };
async function heights() {
  const f = path.join(OUT, 'far.bin'); if (fs.existsSync(f)) return; const [e, n, u] = frameAt(q.at), R = 6371000, { N } = FAR, out = [];
  for (let k = 0; k < 3; k += 1) {
    const step = FAR.steps[k], l = FAR.levels[k], t = 4 ** l, A = new Float32Array(N * N), at = (x, y) => { const p = [0, 1, 2].map((c) => u[c] + (x * e[c] + y * n[c]) / R), g = Math.hypot(...p); return p.map((v) => v / g); };
    const place = (x, y) => { const p = at(x, y); let fc = 0, top = -1; C.FACES.forEach((F2, m) => { const d = C.dot(p, F2.slice(0, 3)); if (d > top) { top = d; fc = m; } }); const F2 = C.FACES[fc], a = ((C.dot(p, F2.slice(3, 6)) / top + 1) / 2) * t, b = ((C.dot(p, F2.slice(6, 9)) / top + 1) / 2) * t, i = Math.floor(a), j = Math.floor(b); return [C.nameOf(l, fc, i, j), (a - i) * 128 + 4, (b - j) * 128 + 4]; };
    // (Where METRE has no piece yet, the next coarser square will do: only the middle is asked finely.)
    const names = new Set(), P = []; for (let y = 0; y < N; y += 16) for (let x = 0; x < N; x += 16) { const X = (x + 0.5 - N / 2) * step, Y = (y + 0.5 - N / 2) * step; if (k === 0 && Math.hypot(X, Y) > 420) continue; names.add(place(X, Y)[0]); } const made = await W.many([...names]); console.log(`heights ${step} m: ${names.size} squares, ${made} made`); void P;
    const had = new Map(), get = (name) => { let s = had.get(name); if (s === undefined) { s = W.read(name); had.set(name, s); } return s; };
    for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) { const X = (x + 0.5 - N / 2) * step, Y = (y + 0.5 - N / 2) * step, [name, uu, vv] = place(X, Y), S = get(name); if (S === null) { A[y * N + x] = NaN; continue; } const c = uu | 0, r = vv | 0, s = uu - c, w = vv - r, o = r * 136 + c; A[y * N + x] = (S.h[o] * (1 - s) + S.h[o + 1] * s) * (1 - w) + (S.h[o + 136] * (1 - s) + S.h[o + 137] * s) * w - (X * X + Y * Y) / (2 * R); }
    out.push(A);
  }
  // (The finest net's rim from the one round it.)
  for (let k = 0; k < 2; k += 1) { const A = out[k], B = out[k + 1], r = FAR.steps[k] / FAR.steps[k + 1]; for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) if (Number.isNaN(A[y * N + x])) { const u2 = (x + 0.5 - N / 2) * r + N / 2 - 0.5, v2 = (y + 0.5 - N / 2) * r + N / 2 - 0.5, c = u2 | 0, d = v2 | 0, s = u2 - c, w = v2 - d, o = d * N + c; A[y * N + x] = (B[o] * (1 - s) + B[o + 1] * s) * (1 - w) + (B[o + N] * (1 - s) + B[o + N + 1] * s) * w; } }
  if (out.some((A) => A.some(Number.isNaN))) throw new Error('a hole in the heights'); fs.writeFileSync(f, Buffer.concat(out.map((A) => Buffer.from(A.buffer)))); W.rest();
}
async function ready() { const all = await squares(); await heights(); if (!fs.existsSync(path.join(W.OUT, 'things.bin'))) require('node:child_process').execFileSync(process.execPath, [path.join(__dirname, '../round-ground/things.cjs')], { stdio: 'inherit' }); W.rest(); return all; }
/** `plants`: into the drawer as it stands; `base`: into the one before (the truth wants some). */
/** `more`: further scripts for the page; `list`: other squares than these four eyes' to begin with; `from`: the drawer as it stood at a commit. */
async function stage({ plants = [], base = [], proof = false, w = 600, h = 323, more = [], list = null, from = null } = {}) {
  list ??= await ready(); const { chromium } = require('../round-ground/player.cjs'), html = `<!doctype html><meta charset="utf-8"><canvas id="c" width="${w}" height="${h}"></canvas><script src="/code.js"></script>`;
  const code = `${bundle({ name: 'ROUND', from, plants })}\n${bundle({ name: 'BASE', from: BASE, plants: base })}\nconst PLACE = ${JSON.stringify(q)}, FARS = ${JSON.stringify(FAR)};\n${fs.readFileSync(path.join(__dirname, 'page.js'), 'utf8')}\n${fs.readFileSync(path.join(__dirname, 'truth.js'), 'utf8')}\n${proof ? fs.readFileSync(path.join(__dirname, 'prove.js'), 'utf8') : ''}\n${more.map((f) => fs.readFileSync(f, 'utf8')).join('\n')}`;
  const send = (a, f) => { if (!fs.existsSync(f)) { a.statusCode = 404; a.end(); } else fs.createReadStream(f).pipe(a); };
  const server = http.createServer(async (r, a) => { const u = r.url; if (u === '/') { a.setHeader('content-type', 'text/html'); a.end(html); } else if (u === '/code.js') { a.setHeader('content-type', 'text/javascript'); a.end(code); } else if (u === '/make') { let t = ''; r.on('data', (d) => { t += d; }); r.on('end', async () => { try { await W.many(JSON.parse(t)); a.end('ok'); } catch (e) { a.statusCode = 500; a.end(String(e)); } }); } else if (u.startsWith('/things')) send(a, path.join(W.OUT, u.slice(1))); else if (u.startsWith('/l/')) send(a, W.layOf(u.slice(3))); else if (u.startsWith('/s/')) send(a, W.fileOf(u.slice(3))); else if (u === '/far') send(a, path.join(OUT, 'far.bin')); else { a.statusCode = 404; a.end(); } });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage(), wrong = []; page.setDefaultTimeout(0);
  page.on('pageerror', (e) => wrong.push(String(e).slice(0, 900))); page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/ReadPixels|favicon|404/.test(m.text())) wrong.push(m.text().slice(0, 900)); else if (process.env.SAY) console.log(m.text()); });
  await page.goto(`http://127.0.0.1:${server.address().port}/`); if (wrong.length) throw new Error(wrong[0]); await page.evaluate((l) => begin(l), list);
  const run = async (f, ...a) => { const r = await page.evaluate(([n, args]) => window[n](...args), [f, a]); if (wrong.length) throw new Error(wrong[0]); return r; };
  /** Cells out of a page's answer: RGB, the top row first. */
  const cells = (t) => { const b = Buffer.from(t, 'base64'), out = new Uint8Array(w * h * 3); for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) for (let c = 0; c < 3; c += 1) out[(y * w + x) * 3 + c] = b[((h - 1 - y) * w + x) * 4 + c]; return out; };
  return { page, wrong, run, cells, async close() { await browser.close(); server.close(); W.rest(); } };
}
/** A look and its sky for the page. */
const lookFor = (H) => JSON.parse(lookText(H.look)), skyFor = (eye, H) => Buffer.from(behind(eye, q.at, H).buffer).toString('base64');
module.exports = { stage, ready, VIEWS, SUNS, AZ, eyeOf, sunAt, lookFor, skyFor, OUT, C, q, D };
