/*
 * THROUGH THE DARK, six stills of the road past the whole, from what the site draws already (nothing of it is on a page).
 *   node Temp/THROUGH/stills.cjs --whole <674.whole> --out <dir>
 * 1, 2: THE WHOLE (`whole-paint.ts`) as it is at 24:00, and a half as wide, as it was at 9:49.
 * 3, 4: the sky of the opening (`opening-inside.ts`, from the place of the centre) as it stands round a black ball: each cell's light followed back past the ball (the plain law for a ball
 *       that does not turn), one and a half of its half-widths from its middle, and eight.
 * 5, 6: the same map and one galaxy of it, and then with ONE number more in what its galaxies are made from: the number of the last galaxy its centre takes.
 * And in figures: what of the two is the same.
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), { execFile, execFileSync } = require('node:child_process');
const { bench, png } = require('../OPENING-INSIDE/bench.cjs');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const out = opt('out', path.join(__dirname, 'out')), [W, H, N] = [600, 323, 674];
fs.mkdirSync(out, { recursive: true });
const items = [], facts = {};
const keep = (name, label, px, ground = 0) => { const file = path.join(out, `${name}.png`); png(file, px, W, H, 3, ground); items.push(`${label}=${file}`); };
const part = (name, act) => { const t = performance.now(); try { act(); } catch (error) { facts[`${name} FAILED`] = String(error.stack).slice(0, 900); process.exitCode = 1; } console.log(name, ((performance.now() - t) / 1000).toFixed(1), 's'); };

/* ---- 1 and 2 */
part('whole', () => {
  const { site } = require('../TRUE-WEB/kit.cjs');
  const [P, D, V, R, CO] = ['whole-points', 'whole-paint', 'whole-view', 'rails', 'cosmology'].map(site);
  const raw = zlib.gunzipSync(fs.readFileSync(opt('whole')));
  const table = P.readTable(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
  const body = P.strew(table), far = V.farOf(W, H);
  for (const [name, minute, lit, left, label] of [['1-the-whole', 24, 0.99, 0.68, '1  THE WHOLE, 24:00'], ['2-half-as-wide', 9.82, 0, 1, '2  9:49, HALF AS WIDE']]) {
    const px = new Uint32Array(W * H), wide = CO.widthAt(minute / 60) / CO.WIDTH.widest;
    D.laidOn(D.newPicture(), px, W, H, { body, grown: 2 * R.movesAt(table.n, minute / 60), eye: V.eyeOf({ x: 0, y: 0, per: W }, { k: far, turn: 0, tip: 0 }, H, undefined, wide), layer: V.layerAt(far), light: 1, lit, left, maps: 0, sheet: null, ground: [3, 7, 5], still: true });
    facts[name] = { minute, wide: +wide.toFixed(3) };
    keep(name, label, px);
  }
});

/* ---- 3 and 4 */
const b = bench({ w: W, h: H, N, minutes: 60, theme: false });
const centreOf = (cycle) => { const D = b.lib('cyclical/drawing-in.ts'), h = D.heaviestOf(cycle), t = 0.5; b.Rails.holeInto(cycle, h, t); return { h, x: ((b.Rails.HOLE.x % 1) + 1) % 1, y: ((b.Rails.HOLE.y % 0.5) + 0.5) % 0.5 }; };
/** Where light that comes to an eye `r` half-widths from the ball's middle, at the angle `psi` from that middle, has come from: how far round the ball (radians, from the eye's own side); null: out of nothing, black. */
function cameFrom(r, psi) {
  const s = Math.sin(psi);
  if (s < 1e-6) return psi < 1 ? null : 0;
  let u = 1 / r, v = (u * Math.cos(psi) * Math.sqrt(1 - 1 / r)) / s, turn = 0;
  const pull = (x) => 1.5 * x * x - x, d = 0.002;
  for (; turn < 40; turn += d) {
    const [a1, b1] = [v, pull(u)], [a2, b2] = [v + (d / 2) * b1, pull(u + (d / 2) * a1)], [a3, b3] = [v + (d / 2) * b2, pull(u + (d / 2) * a2)], [a4, b4] = [v + d * b3, pull(u + d * a3)];
    const next = u + (d / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
    if (next >= 1) return null;
    if (next <= 0) return turn + (d * u) / (u - next);
    u = next;
    v += (d / 6) * (b1 + 2 * b2 + 2 * b3 + b4);
  }
  return null;
}
part('ball', () => {
  b.clock.now = b.moment(N, 0.0028);
  const state = b.E.init(b.env, b.values);
  b.E.step(state, b.values, b.env);
  const { cycle } = state.cosmos, at = centreOf(cycle);
  facts.centre = { hole: at.h, x: +at.x.toFixed(4), y: +at.y.toFixed(4), holes: cycle.holes.length };
  b.D.pourOf(cycle, Infinity);
  // (The share of black, found by the same law the picture is drawn by, against the plain formula.)
  facts.black = Object.fromEntries([1.05, 1.5, 3, 8].map((r) => { let [lo, hi] = [0, Math.PI]; for (let k = 0; k < 40; k += 1) { const mid = (lo + hi) / 2; if (cameFrom(r, mid) === null) lo = mid; else hi = mid; } const s = Math.min(1, ((1.5 * Math.sqrt(3)) / r) * Math.sqrt(1 - 1 / r)), plain = r < 1.5 ? Math.PI - Math.asin(s) : Math.asin(s); return [r, { drawn: +((1 - Math.cos(lo)) / 2).toFixed(4), formula: +((1 - Math.cos(plain)) / 2).toFixed(4) }]; }));
  const S = 768, faces = [[[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]]];
  for (const [name, r, f, side, label] of [['3-half-black', 1.5, 0.008, true, '3  0:29, HALF BLACK'], ['4-the-ball', 8, 0.0036, false, '4  0:13, THE BALL']]) {
    // (The sky all round, as six pictures; straight ahead is where the ball is, and the opening comes out of there.)
    const six = faces.map(([F, R, U]) => { const sky = new Uint32Array(S * S); if (!b.I.openingSky(sky, S, S, { focal: S / 2, fx: F[0], fy: F[1], fz: F[2], rx: R[0], ry: R[1], rz: R[2], ux: U[0], uy: U[1], uz: U[2] }, cycle, f, at.x, at.y, b.palette, 0, 0, false, { x: 0, y: 0, z: 1 })) throw Error('no opening then'); return sky; });
    // (The left and the front face as the site makes them: whether a seam is the opening's own or comes of the six.)
    if (!side) { png(path.join(out, 'sky-left.png'), six[3], S, S, 1, 0); png(path.join(out, 'sky-front.png'), six[0], S, S, 1, 0); }
    const px = new Uint32Array(W * H), rows = 4096, table = Float64Array.from({ length: rows + 1 }, (_, i) => cameFrom(r, (Math.PI * i) / rows) ?? NaN), focal = H / 2 / Math.tan((25 * Math.PI) / 180);
    let dark = 0;
    for (let y = 0, i = 0; y < H; y += 1) for (let x = 0; x < W; x += 1, i += 1) {
      const a = (x + 0.5 - W / 2) / focal, c = (H / 2 - y - 0.5) / focal, l = Math.hypot(a, c, 1);
      // (To the side: the ball's middle is a quarter round to the left.)
      const [dx, dy, dz] = side ? [1 / l, c / l, -a / l] : [a / l, c / l, 1 / l];
      const psi = Math.acos(Math.max(-1, Math.min(1, dz))), turn = table[Math.round((psi / Math.PI) * rows)], flat = Math.hypot(dx, dy) || 1;
      if (Number.isNaN(turn)) { px[i] = 0xff000000; dark += 1; continue; }
      const d = [(Math.sin(turn) * dx) / flat, (Math.sin(turn) * dy) / flat, -Math.cos(turn)];
      let best = 0, most = -2;
      faces.forEach(([F], k) => { const v = d[0] * F[0] + d[1] * F[1] + d[2] * F[2]; if (v > most) { most = v; best = k; } });
      const [, R, U] = faces[best], sx = Math.min(S - 1, Math.max(0, Math.floor(S / 2 + ((d[0] * R[0] + d[1] * R[1] + d[2] * R[2]) / most) * (S / 2)))), sy = Math.min(S - 1, Math.max(0, Math.floor(S / 2 - ((d[0] * U[0] + d[1] * U[1] + d[2] * U[2]) / most) * (S / 2))));
      px[i] = six[best][sy * S + sx] || 0xff000000;
    }
    facts[name] = { halfWidths: r, second: Math.round(f * 3600), blackOfPicture: +(dark / px.length).toFixed(3) };
    keep(name, label, px);
  }
});

/* ---- 5 and 6 */
part('lines', () => {
  const minute = 0.4;
  const lineOf = (bb) => {
    const look = (act) => { bb.clock.now = bb.moment(N, minute); const state = bb.E.init(bb.env, bb.values); bb.E.step(state, bb.values, bb.env); if (act) act(state); return state; };
    return { look, state: look() };
  };
  const one = lineOf(b), { cycle } = one.state.cosmos, lives = b.Rails.patchRailsOf(cycle), at = centreOf(cycle);
  const G = b.lib('cyclical/galaxies.ts'), [cols] = G.PATCHES;
  // The last thing the centre takes: the cause.
  const own = [];
  for (let i = 0; i < lives.swallow.length; i += 1) if (lives.owner[i] === at.h && Number.isFinite(lives.swallow[i])) own.push(i);
  own.sort((a, c) => lives.swallow[c] - lives.swallow[a] || a - c);
  const last = own[0], cause = G.patchSeed(0, N, last % cols, Math.floor(last / cols));
  const clock = (f) => `${Math.floor(f * 60)}:${String(Math.floor((f * 3600) % 60)).padStart(2, '0')}`;
  facts.cause = { patch: last, takenAt: clock(lives.swallow[last]), before: clock(lives.swallow[own[1]]), atTheSameMoment: own.filter((i) => lives.swallow[i] === lives.swallow[last]).length, ofTheCentres: own.length, number: cause };
  const was = 'const seed = hash(CYCLICAL_SEED, 12, u, n, c, r);';
  const bb = bench({ w: W, h: H, N, minutes: 60, theme: false, plant: ['cyclical/galaxies.ts', was, `const seed = hash(hash(CYCLICAL_SEED, 12, u, n, c, r), ${cause});`] });
  const two = lineOf(bb), other = two.state.cosmos.cycle, GG = bb.lib('cyclical/galaxies.ts');
  const unlike = (a, c) => { let n = 0; for (let i = 0; i < a.length; i += 1) if (!Object.is(a[i], c[i])) n += 1; return n; };
  facts.same = Object.fromEntries([['web', cycle.ripples, other.ripples], ['galaxies start x', cycle.matter.qx, other.matter.qx], ['light at', cycle.ignite, other.ignite], ['taken at', cycle.swallow, other.swallow], ['goo', cycle.goo.qx, other.goo.qx]].map(([k, p, q]) => [k, `${unlike(p, q)} of ${p.length} unlike`]));
  let others = 0;
  for (let i = 0; i < lives.swallow.length; i += 1) if (G.patchSeed(0, N, i % cols, Math.floor(i / cols)) !== GG.patchSeed(0, N, i % cols, Math.floor(i / cols))) others += 1;
  facts.galaxies = `${others} of ${lives.swallow.length} are made from another number`;
  const maps = [[b, one.state], [bb, two.state]].map(([x, s]) => { x.step(s, 30); return x.draw(s); });
  facts.map = `${unlike(maps[0], maps[1])} of ${maps[0].length} cells of the map unlike`;
  keep('5-the-same-web', '5  THE SAME WEB', maps[1], 0xff000000);
  // (And by THE ONE CENTRE's law, which is behind a switch: there the last island is another.)
  b.lib('cyclical/ending-switch.ts').ONE_CENTRE.on = true;
  const late = b.Rails.makeCycle(0, N), latest = b.Rails.patchRailsOf(late), swallow = Array.from(latest.swallow), end = swallow.reduce((m, v) => (Number.isFinite(v) && v > m ? v : m), 0);
  facts.causeByTheOneCentre = { takenAt: clock(end), atTheSameMoment: swallow.filter((v) => v === end).length, patch: swallow.indexOf(end) };
});

/* One galaxy of cycle 420 (the bench of its suns), in our line and in the other: a process each, side by side. */
const pair = [0, 1].map((line) => new Promise((done) => execFile(process.execPath, [path.join(__dirname, 'galaxy.cjs'), String(line), out], { encoding: 'utf8' }, (error, said, err) => done(error ? { failed: String(err).slice(-900) } : JSON.parse(said.trim().split('\n').pop())))));
void Promise.all(pair).then((two) => {
  facts.galaxy = two;
  const halves = [0, 1].map((line) => { const file = path.join(out, `line-${line}.raw`); return fs.existsSync(file) ? new Uint32Array(new Uint8Array(fs.readFileSync(file)).buffer) : null; });
  if (halves.some((h) => h === null)) process.exitCode = 1;
  else {
    const px = new Uint32Array(W * H);
    // (The middle half of each, side by side.)
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) px[y * W + x] = x === W / 2 ? 0xffffffff : halves[x < W / 2 ? 0 : 1][y * W + (x < W / 2 ? x + W / 4 : x - W / 4)];
    keep('6-other-suns', '6  OUR LINE | THE OTHER', px, 0xff000000);
  }
  for (const line of [0, 1]) fs.rmSync(path.join(out, `line-${line}.raw`), { force: true });
fs.writeFileSync(path.join(out, 'facts.json'), JSON.stringify(facts, null, 1));
  console.log(JSON.stringify(facts, null, 1));
  execFileSync('python3', [path.join(__dirname, '..', 'OPENING-INSIDE', 'sheet.py'), path.join(out, 'sheet.png'), '2', '900', ...items], { stdio: 'inherit' });
});
