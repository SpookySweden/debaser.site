// THE ONE FILM: from orbit to standing height over one place, the land read from its settled maps (maps.cjs) and nothing else.
//   node Temp/paper-fits/film.cjs --seconds 20 --fps 30 --part 0 --of 60 --out dir [--only 0,30,60] [--low 1.004] [--sun 0.5] [--walls 1] [--ss 2] [--dump]
// Each part flies the same way and draws its own pictures. That any two parts agree is part of the proof.
const fs = require('node:fs'); const path = require('node:path');
const args = process.argv.slice(2); const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; }; const has = (n) => args.includes('--' + n);
const { spawnSync, spawn } = require('node:child_process');
if (has('four')) { // (Four at once on one computer.)
  const part = Number(opt('part', 0)), of = Number(opt('of', 1)); const rest = args.filter((a, i) => a !== '--four' && a !== '--part' && a !== '--of' && args[i - 1] !== '--part' && args[i - 1] !== '--of'); let bad = 0, left = 4;
  for (let k = 0; k < 4; k += 1) spawn(process.execPath, ['--max-old-space-size=3600', __filename, ...rest, '--part', String(part * 4 + k), '--of', String(of * 4)], { stdio: 'inherit' }).on('close', (c) => { if (c !== 0) bad = 1; if (--left === 0) process.exit(bad); });
} else main().catch((e) => { console.error(e); process.exit(1); });

async function main() {
  const { load, worldOf, paletteOf } = require('../terrain-readable/lib.cjs'); const { smooth, clamp } = require('../living-ground/grid.cjs');
  const { terrain, spotOf } = require('../living-ground/round-world.cjs'); const { chain, landOf } = require('./land.cjs'); const { makeMaps, K, isWet, TALL, THICK, cellOf, CORE, M, G } = require('./maps.cjs'); const { INKS, BEDS, lit, mix, light, at: inkAt } = require('./inks.cjs');
  const FPS = Number(opt('fps', 30)), SECONDS = Number(opt('seconds', 20)), N = Math.round(FPS * SECONDS), PART = Number(opt('part', 0)), OF = Number(opt('of', 1)), LOW = Number(opt('low', 1.004)), SUN = Number(opt('sun', 0.5)), SS = Number(opt('ss', 2)), OUT = path.resolve(opt('out', 'Temp/paper-fits/out'));
  const only = opt('only', null); const mine = only !== null ? only.split(',').map(Number).filter((_, k) => k % OF === PART) : Array.from({ length: N }, (_, n) => n).filter((n) => Math.floor((n / N) * OF) === PART);
  // (A clip with one picture before it and one after: what the meter needs.)
  const W = 480, H = 270; fs.mkdirSync(OUT, { recursive: true }); const t0 = Date.now(); const say = (...a) => console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`, `[${PART}]`, ...a);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }; const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const own = terrain(); const w0 = own.worldOf(); const R = chain()(own, w0); const land = landOf(R, own, w0);
  // The spot: the river's own bed below high ground, as fit.cjs has it.
  let spot = (() => { const c = spotOf(R); let q = [R.world.at[c * 3], R.world.at[c * 3 + 1], R.world.at[c * 3 + 2]]; let water = R.world.area[c]; for (let l = 1; l <= 2; l += 1) { const p = R.pieceOf(l, q); const [x0, y0] = R.inPiece(p, q); let best = -1, top = Infinity; const r = 16; for (let y = Math.max(1, Math.round(y0) - r); y <= Math.min(R.N - 2, Math.round(y0) + r); y += 1) for (let x = Math.max(1, Math.round(x0) - r); x <= Math.min(R.N - 2, Math.round(x0) + r); x += 1) { const i = y * R.N + x, d = (x - x0) ** 2 + (y - y0) ** 2; if (p.area[i] > water * 0.5 && p.h[i] > 0 && d < top) { top = d; best = i; } } if (best >= 0) { q = R.point(p.f, p.a0 + ((best % R.N) - R.PAD) / R.CORE * p.side, p.b0 + (((best / R.N) | 0) - R.PAD) / R.CORE * p.side); water = p.area[best]; } } return q; })();
  const el = Math.hypot(spot[2], spot[0]); const E = [spot[2] / el, 0, -spot[0] / el], U = [spot[1] * E[2], spot[2] * E[0] - spot[0] * E[2], -spot[1] * E[0]];
  let ahead = E, top = -1; for (let k = 0; k < 24; k += 1) { const a = (k * Math.PI) / 12; const d = E.map((e, i) => e * Math.cos(a) + U[i] * Math.sin(a)); let s = 0; for (const r of [0.04, 0.07, 0.1]) s += R.worldAt(R.world.h, norm(spot.map((v, i) => v + d[i] * r))); if (s > top) { top = s; ahead = d; } }
  const g = norm(spot.map((v, i) => v - ahead[i] * Number(opt('back', 0.02)))); const kd = dot(ahead, g); const t = norm(ahead.map((v, i) => v - kd * g[i])); const right = cross(t, g);
  const flat0 = Math.sqrt(1 - SUN * SUN); const sun = norm(g.map((v, i) => v * SUN + (-right[i] * 0.8 - t[i] * 0.6) * flat0));
  const formOn = opt('form', '1') !== '0'; const maps = makeMaps(own, land, sun, { walls: Number(opt('walls', 1)), form: opt('form', '1') !== '0', chart: opt('chart', '1') !== '0' });

  /* ---- the site's own sky: its world made all sea, so that nothing but the sky is worked out */
  const L = load({ bare: true, plants: [['tiles.ts', '      const h = sample(w, P[0], P[1], P[2], fp, true);\n      const k = sj * TILE + si;', '      sample(w, P[0], P[1], P[2], 0.5, true);\n      const h = -0.3;\n      const k = sj * TILE + si;']] });
  L.FIN.READ.on = true; L.PAPER.on = false;
  const HEAT = opt('heat', null) === null ? null : Number(opt('heat', null)); require('./suns.cjs').shineOn(HEAT ?? 0.4);
  // (With --heat: one of the site's own mild worlds whose sun is nearest to that, so that the sky over it is the true one.)
  const found = (() => { if (HEAT === null) return worldOf(L, 'temperate', 11); let best = null, off = 9; for (let n = 0; n < 60; n += 1) { let c; try { c = worldOf(L, 'temperate', n); } catch { break; } if (!c || !c.w) break; const d = Math.abs(L.systems[c.system].heat - HEAT); if (d < off) { off = d; best = c; } } return best; })(); const { w: world, system, planet, body } = found; say('sun of heat', L.systems[system].heat.toFixed(3), 'world of system', system); const palette = paletteOf(L); const focal = Math.max(W, H) * 0.55, fov = Math.atan(H / 2 / focal);
  const cam = L.T.makeCamera(...g, ...t, 2.2, 0.003); cam.idle = -1e9; const ts = Object.assign(L.T.makeTerrainState(), { riversAtOnce: true }); const basis = { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 };
  const pick = (list, at) => palette[list[Math.min(list.length - 1, Math.floor(at * list.length))]] ?? 0xffffffff; let clock = 1000; const px = new Uint32Array(W * H);
  const view = () => { L.T.cameraBasis(cam, basis); return { cx: W / 2, cy: H / 2, r: H / 2, away: Infinity, lx: sun[0], ly: sun[1], lz: sun[2], spin: 0, tilt: 0, frame: [1, 0, 0, 0, 1, 0, 0, 0, 1], colour: pick(L.dyes.PLANET_DYES, L.systems[system].planets[planet].tone % 1), sun: pick(L.dyes.SUN_HEAT, L.systems[system].heat), airHeight: body.air, palette, clock, manmade: false, fovHalf: fov, camera: { ...basis }, bakeMs: 1e6, now: () => 0, crispStep: 0, weather: null }; };
  for (let n = 0; n < 60; n += 1) L.T.cameraStep(cam, 1 / 60, fov);
  // The way: a breath in orbit, down as one falls (each second the same share of the height), a slow walk forward near the ground.
  const ease = (x) => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); }; const from = Math.log(2.2 - 1), to = Math.log(LOW - 1);
  // (Slowest in the middle, where a country turns into a place: there the eye has to keep hold of one river and one hill.)
  const pace = []; { let s = 0; for (let k = 0; k <= 400; k += 1) { const x = k / 400; s += ease(x / 0.12) * ease((1 - x) / 0.14) * (1 - 0.5 * Math.exp(-(((x - 0.55) / 0.2) ** 2))) + 1e-4; pace.push(s); } } const way = (f) => { const x = clamp((f - 1) / (SECONDS * 0.74 - 1), 0, 1) * 400, i = Math.min(399, Math.floor(x)); return ((pace[i] + (pace[i + 1] - pace[i]) * (x - i)) - pace[0]) / (pace[400] - pace[0]); };
  /* (THE RIVER ONE LANDS BY STAYS IN THE PICTURE: where it would slip under the lower edge one flies back a little, as a hand on the mouse would; and on toward it again as it rises.) */ const spotAt = (p) => { const y = Math.max(0, land.h(spot, 1e-3)), X = spot.map((c, i) => c * (1 + y * TALL) - [p.px, p.py, p.pz][i]); const z = X[0] * p.fx + X[1] * p.fy + X[2] * p.fz; return ((X[0] * p.dx + X[1] * p.dy + X[2] * p.dz) / z / Math.tan(fov)) * (H / 2) + H / 2; }; let hand = 0;
  const poses = []; for (let n = 0; n < N; n += 1) { const f = n / FPS; for (let k = 0; k < 60 / FPS; k += 1) { if (f > 1 && f < SECONDS * 0.7) { const at1 = spotAt(L.T.cameraBasis(cam, { ...basis })); const out1 = Math.exp(cam.lhAim), want = at1 > 188 ? -(at1 - 188) / 270 : at1 < 150 && out1 < 0.05 ? ((150 - at1) / 270) * 2.5 : 0; hand += (clamp(want * 0.12, -0.03, 0.014) - hand) * 0.08; if (Math.abs(hand) > 1e-6) L.T.cameraPan(cam, 0, hand); } cam.lhAim = from + (to - from) * way(f); if (f > SECONDS * 0.7) L.T.cameraPan(cam, 0, 0.0016 * ease((f - SECONDS * 0.7) / 3)); L.T.cameraStep(cam, 1 / 60, fov); cam.idle = -1e9; } poses.push({ ...L.T.cameraBasis(cam, { ...basis }) }); }
  // Where the place one lands by is seen, all the way down: the river's own bed at the spot (for whoever follows it by eye, and to prove it is one place).
  const seenAt = (p, q3) => { const y = Math.max(0, land.h(q3, 1e-3)), X = q3.map((c, i) => c * (1 + y * TALL) - [p.px, p.py, p.pz][i]); const z = X[0] * p.fx + X[1] * p.fy + X[2] * p.fz, k = Math.tan(fov); return [Math.round(((X[0] * p.rx + X[1] * p.ry + X[2] * p.rz) / z / k) * (H / 2) + W / 2), Math.round(((X[0] * p.dx + X[1] * p.dy + X[2] * p.dz) / z / k) * (H / 2) + H / 2)]; };
  if (PART === 0) fs.writeFileSync(path.join(OUT, 'follow.json'), JSON.stringify(poses.map((p, n) => ({ n, high: +(Math.hypot(p.px, p.py, p.pz) - 1).toFixed(5), spot: seenAt(p, spot) }))));
  if (has('flight')) { console.log(poses.map((p, n) => (n % 30 === 0 ? `${n} ${(Math.hypot(p.px, p.py, p.pz) - 1).toFixed(4)} ${spotAt(p).toFixed(0)}` : null)).filter(Boolean).join('\n')); return; }
  say('flown', N, 'pictures', JSON.stringify(poses.filter((_, n) => n % Math.round(N / 8) === 0).map((p) => +(Math.hypot(p.px, p.py, p.pz)).toFixed(4))));

  /* ---- reading the maps */
  const FACES = [[1, 0, 0, 0, 0, -1, 0, 1, 0], [-1, 0, 0, 0, 0, 1, 0, 1, 0], [0, 1, 0, 1, 0, 0, 0, 0, -1], [0, -1, 0, 1, 0, 0, 0, 0, 1], [0, 0, 1, 1, 0, 0, 0, 1, 0], [0, 0, -1, -1, 0, 0, 0, 1, 0]];
  const cur = []; const tileOf = (n, f, X, Y) => { const i = Math.floor(X / CORE), j = Math.floor(Y / CORE); let c = cur[n]; if (c === undefined || c.f !== f || c.i !== i || c.j !== j) c = cur[n] = maps.done(n, f, i, j); return c; };
  /** One map at one place: its top (smooth between samples, but sheer where the land is), the sample it stands on. */
  const say1 = () => ({ p: 0,  t: null, w: new Float64Array(4), c4: new Int32Array(4),  chart: 0,  stuff: 0,  inWall: 0,  form: 2, hollow: 0, fall: 0, patch: 0, line: 0, near: 0, z: 0, kind: 0, light: 1, made: 4, face: 1, base: 0, roof: 0, sheer: false });
  function read(o, n, f, a, b) {
    const s = 2 ** n, x = (a + 1) * s - 0.5, y = (b + 1) * s - 0.5; const N2 = 2 * s; const X = clamp(Math.floor(x), 0, N2 - 1), Y = clamp(Math.floor(y), 0, N2 - 1), u = clamp(x - X, 0, 1), v = clamp(y - Y, 0, 1);
    const t = tileOf(n, f, X, Y); const c = (Y - t.j * CORE + M) * G + X - t.i * CORE + M; const T = t.top; const z0 = T[c], z1 = T[c + 1], z2 = T[c + G], z3 = T[c + G + 1]; const lo = Math.min(z0, z1, z2, z3), hi = Math.max(z0, z1, z2, z3); const near = c + (u > 0.5 ? 1 : 0) + (v > 0.5 ? G : 0);
    o.p = (t.plain[c] * (1 - u) + t.plain[c + 1] * u) * (1 - v) + (t.plain[c + G] * (1 - u) + t.plain[c + G + 1] * u) * v; o.t = t; o.w[0] = (1 - u) * (1 - v); o.w[1] = u * (1 - v); o.w[2] = (1 - u) * v; o.w[3] = u * v; o.c4[0] = c; o.c4[1] = c + 1; o.c4[2] = c + G; o.c4[3] = c + G + 1;
    o.sheer = (hi - lo) * TALL > 1.1 * cellOf(n); const mid = (hi + lo) / 2; o.z = o.sheer ? ((T[c] > mid ? 1 - u : 0) * (1 - v) + (T[c + 1] > mid ? u : 0) * (1 - v) + (T[c + G] > mid ? 1 - u : 0) * v + (T[c + G + 1] > mid ? u : 0) * v > 0.5 ? hi : lo) : (z0 * (1 - u) + z1 * u) * (1 - v) + (z2 * (1 - u) + z3 * u) * v;
    // (What lies there: of the four about it, the one with most by nearness.)
    let best = near; const A = t.kind, Li = t.light; const code = (k) => A[k] * 4 + Li[k]; const cs = [code(c), code(c + 1), code(c + G), code(c + G + 1)], ws = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v]; if (cs[0] !== cs[1] || cs[0] !== cs[2] || cs[0] !== cs[3]) { let m = -1; for (let p = 0; p < 4; p += 1) { let q = 0; for (let r = 0; r < 4; r += 1) if (cs[r] === cs[p]) q += ws[r]; if (q > m) { m = q; best = c + (p & 1) + (p >> 1) * G; } } }
    o.kind = A[best]; o.stuff = A[near]; o.light = Li[best]; o.form = t.form[near]; o.hollow = t.hollow[near]; o.fall = t.fall[near]; o.patch = t.patch[near]; o.line = t.line[near]; o.near = t.near; o.chart = t.chart; let w4 = near; for (const k of [c, c + 1, c + G, c + G + 1]) if (t.wRoof[k] - t.wBase[k] > t.wRoof[w4] - t.wBase[w4] + 0.004) w4 = k; o.made = t.wMade[w4]; o.face = t.wFace[w4]; o.base = t.wBase[w4]; o.roof = t.wRoof[w4];
  }
  /**
   * ONE INK, NEVER TWO PICTURES (PAPER STEADY's law 3): both maps vote with what stands at their samples about the place, each vote as heavy as the sample is near and as its map has say there;
   * the ink with most has the cell. So a border goes the little way from where one map has it to where the other does, and nothing is ever seen twice.
   */
  const VC = new Float64Array(8), VW = new Float64Array(8), VT = new Array(8), VK = new Int32Array(8);
  const own8 = (t, k) => ((((((t.kind[k] * 3 + t.light[k]) * 5 + t.form[k]) * 4 + t.hollow[k]) * 2 + t.fall[k]) * 3 + t.patch[k]) * 4 + t.line[k]);
  const last = say1();
  function vote(mm) {
    let n = 0; for (const [o, by] of [[A1, 1 - mm], [B1, mm]]) { if (by <= 0) continue; for (let q = 0; q < 4; q += 1) { const w = by * o.w[q]; if (w <= 0) continue; VC[n] = own8(o.t, o.c4[q]); VW[n] = w; VT[n] = o.t; VK[n] = o.c4[q]; n += 1; } }
    let best = 0, top = -1; for (let i = 0; i < n; i += 1) { let s = 0; for (let j = 0; j < n; j += 1) if (VC[j] === VC[i]) s += VW[j]; if (s > top + 1e-9) { top = s; best = i; } }
    const t = VT[best], k = VK[best]; last.kind = t.kind[k]; last.stuff = last.kind; last.light = t.light[k]; last.form = t.form[k]; last.hollow = t.hollow[k]; last.fall = t.fall[k]; last.patch = t.patch[k]; last.line = t.line[k];
    // (How much a place is near ground, or an open map, goes evenly with the maps too.)
    last.near = A1.near * (1 - mm) + B1.near * mm; last.chart = A1.chart * (1 - mm) + B1.chart * mm; if (mm <= 0) { last.near = A1.near; last.chart = A1.chart; } else if (mm >= 1) { last.near = B1.near; last.chart = B1.chart; } return last;
  }
  const A1 = say1(), B1 = say1();
  /* (A world of near-black leaves stays near black on its map and near the ground: neither lifts it.) */ const BRIGHT = smooth(0.06, 0.2, light(INKS.GRASS));
  const CLASS = Object.keys(K); const memo = new Map(); const rgbOf = (c) => (c[0] | (c[1] << 8) | (c[2] << 16)) >>> 0;
  /** The ink of a flat place, or of a wall at a height of it. */
  function inkOf(o, wall, zz, muStep) {

    let key, make;
    const dark = Math.max(0, Math.min(8, Math.round(8 * smooth(0.05, -0.12, muStep))));
    if (!wall) {
      const nr = Math.round(o.near * 16), ch = Math.round(o.chart * 16); key = nr === 0 ? (o.kind * 17 + ch) * 16 + o.light * 4 + o.line : 131072 + (((((o.kind * 5 + o.form) * 4 + o.hollow) * 2 + o.fall) * 3 + o.patch) * 3 + o.light) * 17 + nr;
      make = () => { const how = { sun: muStep, night: dark / 8, wet: isWet(o.kind) }; const far = () => { let c = lit(INKS[CLASS[o.kind]], o.light, how); if (ch > 0 && !isWet(o.kind) && dark === 0) { const flat = lit(INKS[CLASS[o.kind]], 1, how); const was = c, h2 = mix(c, flat, 0.45); c = mix(was, mix(inkAt(h2, light(h2) * 1.1 + 0.02 * BRIGHT), [236, 226, 204], 0.02 + 0.08 * BRIGHT), ch / 16); } return o.line === 0 ? c : mix(c, inkAt(c, o.line === 3 ? Math.min(0.8, (light(c) + 0.05) * 1.7 - 0.05) : (light(c) + 0.05) / (o.line === 2 ? 2.3 : 1.75) - 0.05), Math.max(ch, 1) / 16); }; if (nr === 0) return far();
        // Near: what grows there only tints the ground (half its difference in light, two thirds of its colour); how the ground lies sets the light.
        const wet = isWet(o.kind); let c = INKS[CLASS[o.kind]]; if (!wet) { const y = light(c); c = inkAt(mix(c, [128, 136, 96], 0.07 * BRIGHT), y < 0.1 && BRIGHT < 1 ? y * (1 - BRIGHT) * 0.9 + BRIGHT * 0.2 * (y / 0.2) ** 0.76 : 0.2 * (y / 0.2) ** 0.76); } const step = (wet || BRIGHT >= 1 ? [0.42, 0.66, 1, 1.36, 1.75] : [0.5, 0.74, 0.92, 1 + 0.12 + 0.24 * BRIGHT, 1.3 + 0.45 * BRIGHT])[o.form] * [1, 0.8, 0.62, 1.16][wet ? 0 : o.hollow] * (o.fall && !wet ? 0.84 : 1) * [1, 1.09, 0.92][wet ? 0 : o.patch];
        let y = (light(c) + 0.05) * step - 0.05; if (!wet && BRIGHT < 1 && light(c) < 0.1) { const v = light(c); c = inkAt(mix(c, [c[0] * 0.5 + 40, c[0] * 0.5 + 34, c[0] * 0.5 + 44], 0.35 * (1 - BRIGHT)), v); } let near = inkAt(c, Math.max(0.006, light(c) * 0.42, Math.min(0.82, y))); if (step < 0.75) near = mix(near, [38, 40, 92], 0.16); if (dark > 0 || muStep < 0.3) near = lit(near, 1, how); return nr === 16 ? near : mix(far(), near, nr / 16); };
    }
    else {
      const thin = o.roof - o.base < 0.03 || o.made === 4; const u = thin ? 0 : clamp((o.p0 + (zz - o.p0) / Math.max(0.05, o.st) - o.base) / (o.roof - o.base), 0, 1); /* (As high up the wall as it would be if all of it stood.) */ const part = thin ? 0 : u > 0.86 ? 3 : u > 0.5 ? 2 : u > 0.2 ? 1 : 0; const l = o.face >= 2 ? 2 : o.face === 1 || thin ? 1 : 0; const made = thin ? 7 : o.made === 4 || o.made === 2 ? 1 : o.made; key = 65536 * 8 + (((o.stuff * 8 + made) * 4 + part) * 4 + l);
      make = () => { let c = INKS[CLASS[isWet(o.stuff) ? 0 : o.stuff]]; if (thin) c = inkAt(c, Math.max(light(c) * 0.62, 0.022)); /* (The edge of a wood: darker than the wood, never a black band.) */ else if (made === 3) c = part === 3 ? [236, 240, 248] : mix(INKS.ICE, [70, 104, 168], [0.8, 0.5, 0.2][part]); else if (made === 1) c = part === 3 ? c.map((z) => z * 0.9) : mix(INKS.SOIL, [58, 40, 38], part === 2 ? 0.35 : part === 1 ? 0.5 : 0.65); /* (Earth: darker than the grass, never paler.) */ else c = part === 3 ? [138, 126, 122] : part === 2 ? [116, 102, 104] : part === 1 ? [94, 82, 88] : [76, 66, 76] /* (Rock's own ink, a little paler at the lip: a pale pink patch on a green slope looked like a house.) */; return lit(c.map(Math.round), l, { sun: muStep, night: dark / 8 }); };
    }
    const id = (key * 64 + Math.round((clamp(muStep, -0.2, 0.36) + 0.2) * 60)) ; let c = memo.get(id); if (c === undefined) { c = make(); memo.set(id, c); } return c;
  }

  /* ---- one picture */
  function draw(p, sky) {
    const C = [p.px, p.py, p.pz], F = [p.fx, p.fy, p.fz], Rr = [p.rx, p.ry, p.rz], D = [p.dx, p.dy, p.dz], k = Math.tan(fov), r = H / 2; const w = W * SS, h = H * SS; const DD = new Float32Array(w * h).fill(1e9), KK = new Uint8Array(w * h).fill(255), R3 = new Float32Array(w * h * 3).fill(NaN), PP = new Float32Array(W * H * 3).fill(NaN);
    // (The sky's lowest colour, for the air between: the mean of its rows just over the horizon.)
    const hz = [0, 0, 0]; let nn = 0; for (let x = 0; x < W; x += 1) { let y = 0; while (y < H && sky.free[y * W + x]) y += 1; for (let q = Math.max(0, y - 9); q < y - 1; q += 1) { const c = sky.px[q * W + x]; hz[0] += c & 255; hz[1] += (c >>> 8) & 255; hz[2] += (c >>> 16) & 255; nn += 1; } } for (let i = 0; i < 3; i += 1) hz[i] /= Math.max(1, nn);
    const out = Math.hypot(...C) - 1; const skyline = Math.sqrt((1 + out) ** 2 - 1), airy = 1 - smooth(0.08, 0.5, out), nearView = formOn ? 1 - smooth(0.01, 0.03, out) : 0;
    const q = [0, 0, 0];
    for (let x = 0; x < w; x += 1) {
      const u = (((x + 0.5) / SS - W / 2) / r) * k; const ax = [F[0] + u * Rr[0], F[1] + u * Rr[1], F[2] + u * Rr[2]], al = Math.hypot(...ax), e = ax.map((z) => z / al); const n3 = cross(e, D), s = dot(n3, C); if (s * s >= 1 - 1e-9) continue; const rho = Math.sqrt(1 - s * s), m = Math.sqrt(dot(C, C) - s * s); const I = C.map((z, i) => (z - s * n3[i]) / m), J = cross(n3, I); const ka = (al / k) * r * SS, y0 = (H / 2) * SS - 0.5;
      const at = (tau, z, sg) => { const cc = Math.cos(tau) * rho, ss = Math.sin(tau) * rho * sg, up = 1 + z * TALL; const X = up * (s * n3[0] + cc * I[0] + ss * J[0]) - C[0], Y = up * (s * n3[1] + cc * I[1] + ss * J[1]) - C[1], Z = up * (s * n3[2] + cc * I[2] + ss * J[2]) - C[2]; const a = X * e[0] + Y * e[1] + Z * e[2], b = X * D[0] + Y * D[1] + Z * D[2]; return a > 1e-9 ? (b / a) * ka + y0 : b > 0 ? 1e9 : -1e9; };
      const thT = Math.acos(Math.min(1, rho / m)), most = 1.35 * TALL, end = Math.min(Math.PI, thT + Math.acos(rho / Math.sqrt((1 + most) ** 2 - s * s))); const nadir = at(0, 0, 1);
      for (let side = 0; side < 2; side += 1) {
        const sg = side === 0 ? 1 : -1; const far = at(1e-4 * (m - rho), 0, sg) < nadir ? -1 : 1; if (nadir > 1e8 && far > 0) continue; if (far < 0 ? nadir < -60 : nadir > h + 60) continue; let tau = 0; const edge = far < 0 ? h + 2 : -3;
        if (far < 0 ? nadir > edge : nadir < edge) { let lo = 0, hi = thT; for (let i = 0; i < 22; i += 1) { const mid = (lo + hi) / 2, yy = at(mid, 1.35, sg); if (far < 0 ? yy > edge : yy < edge) lo = mid; else hi = mid; } tau = lo; if (at(thT, 1.35, sg) > edge && far < 0) continue; }
        let row = far < 0 ? Math.min(h - 1, Math.floor(at(tau, -0.1, sg))) : Math.max(0, Math.ceil(at(tau, -0.1, sg))); if (nadir > -1 && nadir < h + 1 && tau === 0) row = far < 0 ? Math.floor(nadir) : Math.floor(nadir) + 1; let LT = null, held = 0, was = -1, wasP = NaN, rise = 0, fine = 1, went = 1e-7, seen = far < 0 ? 1e9 : -1e9;
        for (let guard = 0; guard < 24000 && tau < end; guard += 1) {
          if (far < 0 ? row < 0 : row >= h) break; const cc = Math.cos(tau) * rho, ss = Math.sin(tau) * rho * sg; for (let i = 0; i < 3; i += 1) q[i] = s * n3[i] + cc * I[i] + ss * J[i];
          const dx = q[0] - C[0], dy = q[1] - C[1], dz = q[2] - C[2], dist = Math.sqrt(dx * dx + dy * dy + dz * dz), facing = -(dx * q[0] + dy * q[1] + dz * q[2]) / dist, wide = (dist * k) / r, long = wide / Math.max(0.05, facing);
          const bx = Math.abs(q[0]), by = Math.abs(q[1]), bz = Math.abs(q[2]); const f = bx >= by && bx >= bz ? (q[0] >= 0 ? 0 : 1) : by >= bz ? (q[1] >= 0 ? 2 : 3) : q[2] >= 0 ? 4 : 5; const fc = FACES[f], qn = q[0] * fc[0] + q[1] * fc[1] + q[2] * fc[2]; const a = (q[0] * fc[3] + q[1] * fc[4] + q[2] * fc[5]) / qn, b = (q[0] * fc[6] + q[1] * fc[7] + q[2] * fc[8]) / qn;
          // WHICH MAP: by how much ground a cell covers there, and nothing else. (A hillside that faces one isn't flat to the eye: its own rise, read calmly along the way, counts; or far cliffs hang like striped curtains.)
          const l = clamp(Math.log2(0.8 / wide) + 0.35 - clamp(0.6 * (-Math.log2(Math.max(0.05, Math.min(1, facing + clamp(rise, 0, 1.5) * 0.8))) - 1), 0, 2.4), 6, 17); const n = Math.floor(l), mm = smooth(0.15, 0.85, l - n);
          if (mm < 1) read(A1, n, f, a, b); if (mm > 0) read(B1, n + 1, f, a, b); // (HOW MUCH OF ITS WALLS STANDS: by how tall a great step is in the picture there, none at two and a half cells, whole at five; never by how flat the land is seen: PAPER STEADY.)
          const stands = smooth(2.5, 5, (0.3 * TALL) / wide); const z0 = mm <= 0 ? A1.z : mm >= 1 ? B1.z : A1.z * (1 - mm) + B1.z * mm, p0 = mm <= 0 ? A1.p : mm >= 1 ? B1.p : A1.p * (1 - mm) + B1.p * mm; const z = p0 + (z0 - p0) * stands;
          const y = at(tau, z, sg); /* (One reading never paints a column of the picture: where the next would, the way is gone again in shorter steps. Far cliffs flashed in upright strips without this.) */ if (was >= 0 && fine > 0.05 && Math.abs(y - seen) > SS * 1.2 && (far < 0 ? y < seen && seen < 1e8 : y > seen && seen > -1e8)) { tau -= went / rho; fine *= 0.4; went = Math.max(1e-7, Math.min(long * 0.45, wide * 5) * fine); tau += went / rho; continue; }
          { const g1 = Number.isNaN(wasP) ? 0 : ((p0 - wasP) * TALL) / went; rise += (g1 - rise) * Math.min(0.5, 0.15 * (went / Math.max(1e-7, wide))); wasP = p0; }
          const lipOf = (first) => { for (const o of [first, first === A1 ? (mm > 0 ? B1 : A1) : mm < 1 ? A1 : B1]) { let b = -1; for (let e = 0; e < 4; e += 1) { const c = o.c4[e]; if (!isWet(o.t.kind[c]) && (b < 0 || o.t.top[c] > o.t.top[b])) b = c; } if (b >= 0) { LT = o.t; return b; } } return -1; };
          const early = was >= 0 && far < 0 && y < seen && (z - was) * TALL > wide * 0.5 && lipOf(mm < 1 ? A1 : B1) < 0; // (Water at a step's foot, the bank a hair farther on: that one says what the step is.)
          if (early) { was = Math.min(was, z); fine = Math.max(0.1, fine * 0.5); went = Math.max(1e-7, Math.min(long * 0.45, wide * 5) * fine); tau += went / rho; if (++held < 12) continue; } held = 0;
          if (far < 0 ? y < seen : y > seen) {
            const mu = q[0] * sun[0] + q[1] * sun[1] + q[2] * sun[2]; const step = went; A1.p0 = B1.p0 = p0; A1.st = B1.st = stands; const own1 = Math.max(mm < 1 ? A1.roof - A1.base : 0, mm > 0 ? B1.roof - B1.base : 0) * stands; const steep = was >= 0 && own1 >= 0.5 * (z - was) && (z - was) * TALL > 1.3 * Math.max(step, wide * 0.5) && facing < 0.995; const yFoot = steep ? at(tau, was, sg) : 0;
            const way = dist / skyline; const part = airy * (Math.min(0.42, 0.5 * Math.max(0, way - 0.25) ** 1.2) * (1 - nearView) + nearView * Math.min(0.5, 0.58 * Math.max(0, way - 0.12) ** 1.05));
            /* (A bank with grass over it is ground, and light alone shows it; only rock, bare earth and a wood's edge have a side of their own.) */ const Wo = mm <= 0 ? A1 : mm >= 1 ? B1 : B1.roof - B1.base > 0.03 ? B1 : A1; let lipT = null; const lip = lipOf(Wo) ; /* (What a step up is made of is said by its lip, for the whole edge: by the nearest sample it was water here and wood there, and the bank had teeth.) */ if (steep && lip >= 0) Wo.stuff = LT.kind[lip]; lipT = LT; const grassed = (Wo.roof - Wo.base < 0.03 || Wo.made === 4) && THICK[Wo.stuff] < 0.03; let one = null; const give = (rw) => { if (rw < 0 || rw >= h) return; const wall = steep && !grassed && (far < 0 ? rw < yFoot : rw > yFoot); const zz = wall ? clamp(was + (z - was) * ((yFoot - rw) / Math.max(1e-6, yFoot - y)), Math.min(was, z), Math.max(was, z)) : z; let c0; if (wall && mm > 0 && mm < 1) c0 = inkOf(B1.roof - B1.base > 0.03 ? B1 : A1, true, zz, mu); /* (The finer map says what a wall is, as soon as it knows.) */ else if (wall) c0 = inkOf(mm <= 0 ? A1 : B1, true, zz, mu); else { if (one === null) { one = vote(mm); if (isWet(one.kind) && lip >= 0 && was >= 0 && (z - was) * TALL > wide * 0.5) { const T = lipT; one.kind = one.stuff = T.kind[lip]; one.light = T.light[lip]; one.form = T.form[lip]; one.hollow = T.hollow[lip]; one.fall = T.fall[lip]; one.patch = T.patch[lip]; one.line = 0; } } c0 = inkOf(one, false, zz, mu); }
              const o = (rw * w + x) * 3; for (let i = 0; i < 3; i += 1) R3[o + i] = c0[i] + (hz[i] - c0[i]) * part;
              DD[rw * w + x] = dist; KK[rw * w + x] = (mm < 0.5 ? A1 : B1).kind;
              if (x % SS === 0 && rw % SS === 0) { const pp = (((rw / SS) | 0) * W + ((x / SS) | 0)) * 3, up = 1 + zz * TALL; PP[pp] = q[0] * up; PP[pp + 1] = q[1] * up; PP[pp + 2] = q[2] * up; } };
            if (far < 0) while (row >= 0 && row >= y) { give(row); row -= 1; } else while (row < h && row <= y) { give(row); row += 1; }
            seen = y;
          }
          was = z; fine = Math.min(1, fine * 1.7); went = Math.max(1e-7, Math.min(long * 0.45, wide * 5) * fine); tau += went / rho; if (tau > thT && tau - went / rho < thT) tau = thT + 1e-9;
        }
      }
    }
    // WHAT STANDS BEFORE WHAT: the last two cells of the NEARER hill are darker, so that the line moves with that hill; as strong as the ratio of the two ways asks, none at 1.15, whole at 1.5 (PAPER STEADY).
    if (nearView > 0) { const was = Float32Array.from(DD), reach = SS * 3; for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const c = y * w + x, d = was[c]; if (d > 1e8) continue; let front = 0; for (let k2 = 1; k2 <= SS * 2; k2 += 1) { for (const e of [y - k2 >= 0 ? c - k2 * w : -1, x + k2 < w ? c + k2 : -1, x - k2 >= 0 ? c - k2 : -1]) { if (e < 0 || was[e] > 1e8) continue; const jump = was[e] / d; if (jump > front) front = jump; } } if (front <= 1.3) continue; const by = nearView * Math.min(1, (front - 1.3) / 0.6) * 0.4; for (let i = 0; i < 3; i += 1) R3[c * 3 + i] = R3[c * 3 + i] * (1 - by) + [22, 22, 54][i] * by * 0.55; } }
    // Two by two to a cell: the ink that most of the four have (their mean only where all differ), so that an edge stays an edge.
    const img = new Uint32Array(W * H); const S2 = SS * SS, cs = new Array(S2);
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
      let have = 0; for (let j = 0; j < SS; j += 1) for (let i = 0; i < SS; i += 1) { const o = ((y * SS + j) * w + x * SS + i) * 3; if (!Number.isNaN(R3[o])) cs[have++] = o; } const c = y * W + x;
      if (have * 2 < S2) { img[c] = sky.free[c] ? sky.px[c] : 0; PP[c * 3] = NaN; continue; }
      let best = 0, m = -1; for (let i = 0; i < have; i += 1) { let q2 = 0; for (let j = 0; j < have; j += 1) if (Math.abs(R3[cs[i]] - R3[cs[j]]) + Math.abs(R3[cs[i] + 1] - R3[cs[j] + 1]) + Math.abs(R3[cs[i] + 2] - R3[cs[j] + 2]) < 14) q2 += 1; if (q2 > m) { m = q2; best = cs[i]; } }
      img[c] = (255 << 24 | Math.round(R3[best + 2]) << 16 | Math.round(R3[best + 1]) << 8 | Math.round(R3[best])) >>> 0;
    }
    // (Sky where the site's own sea would show over our horizon by a cell: the cell above.)
    for (let x = 0; x < W; x += 1) for (let y = 1; y < H; y += 1) if (img[y * W + x] === 0) img[y * W + x] = img[(y - 4 >= 0 ? y - 4 : y - 1) * W + x] || 0xff000000;
    const DC = new Float32Array(W * H), KC = new Uint8Array(W * H); for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const c = (y * SS) * w + x * SS; DC[y * W + x] = DD[c]; KC[y * W + x] = KK[c]; }
    return { img, PP, DC, KC };
  }

  const sharp = require('sharp'); const { rgb } = require('../terrain-readable/film.cjs'); const jobs = []; const rows = []; const kept = []; const { compare, drawn, walked } = require('./meter.cjs');
  // The sky, once warmed: every picture asks the site for its own.
  Object.assign(cam, {}); const skyOf = (p) => { Object.assign(basis, p); px.fill(0); const v = view(); v.camera = { ...p }; L.T.terrainDraw(ts, world, px, W, H, v); const free = new Uint8Array(W * H), k = Math.tan(fov); for (let i = 0; i < W * H; i += 1) { const u = (((i % W) + 0.5 - W / 2) / (H / 2)) * k, y = ((((i / W) | 0) + 0.5 - H / 2) / (H / 2)) * k; const d = [p.fx + u * p.rx + y * p.dx, p.fy + u * p.ry + y * p.dy, p.fz + u * p.rz + y * p.dz], l = Math.hypot(...d), b = (p.px * d[0] + p.py * d[1] + p.pz * d[2]) / l; free[i] = b * b - (p.px ** 2 + p.py ** 2 + p.pz ** 2 - 1) < 0 || b > 0 ? 1 : 0; } const o = px.slice(); for (let i = 0; i < o.length; i += 1) if (o[i] === 0) o[i] = 0xff000000; return { px: o, free }; };
  for (let n = 0; n < 24; n += 1) { clock += 0.5; skyOf(poses[mine[0] ?? 0]); } clock = 1030;
  const judge = only === null && !has('no-meter');
  const todo = judge && mine.length > 0 ? [...(mine[0] > 0 ? [mine[0] - 2, mine[0] - 1].filter((n) => n >= 0) : []), ...mine] : mine;
  for (const n of todo) {
    clock = 1030 + n / FPS; const p = poses[n]; const sky = skyOf(p); const { img, PP, DC, KC } = draw(p, sky); if (only !== null) { const { judge: see } = require('./judge.cjs'); const missed = new Uint8Array(W * H); const said = see({ img, P: PP, D: DC, kind: KC, W, H, C: [p.px, p.py, p.pz], sun, TALL, missed });
      // (Which edges of form this picture doesn't show: red, one thing before another; yellow, a bend in the ground; the picture itself dimmed behind.)
      { const o = Uint32Array.from(img); for (let i = 0; i < o.length; i += 1) { const c = o[i] || 0xff000000; o[i] = missed[i] === 1 ? 0xff3030ff : missed[i] === 2 ? 0xff30e0ff : (255 << 24 | (((c >>> 16) & 255) >> 1) << 16 | (((c >>> 8) & 255) >> 1) << 8 | (c & 255) >> 1) >>> 0; } jobs.push(sharp(rgb(o, W, H, 2), { raw: { width: W * 2, height: H * 2, channels: 3 } }).png().toFile(path.join(OUT, 'missed-' + opt('name', 'x') + '-' + n + '.png'))); } console.log('JUDGE', n, opt('name', ''), JSON.stringify(said));
      if (has('quiz')) {
        // (The points are chosen once, on the ground as the first way draws it, and handed to the others by a file: --points.)
        const Q = require('./quiz.cjs'); const file = opt('points', null); const q = file !== null && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8'))[n] : Q.quiz({ D: DC, P: PP, kind: KC, W, H, seed: 77 + n });
        fs.writeFileSync(path.join(OUT, 'truth-' + opt('name', 'x') + '-' + n + '.json'), JSON.stringify(q)); jobs.push(Q.draw(img, q, W, H, path.join(OUT, 'quiz-' + opt('name', 'x') + '-' + n + '.png'), rgb));
      }
      if (has('prove')) {
        // The judge's own proof: pictures of this same ground whose marks are known beforehand.
        const paintBy = (fn) => { const o = Uint32Array.from(img); for (let i = 0; i < o.length; i += 1) if (DC[i] < 1e8 && !Number.isNaN(PP[i * 3])) { const v = Math.max(3, Math.min(250, Math.round(fn(i)))); o[i] = (255 << 24 | v << 16 | v << 8 | v) >>> 0; } return o; };
        const lean = (i) => { const a = i + 2, b = i - 2, c = i + 2 * W, d = i - 2 * W; if (!(DC[a] < 1e8 && DC[b] < 1e8 && DC[c] < 1e8 && DC[d] < 1e8)) return 0.5; const u = [0, 1, 2].map((k) => PP[a * 3 + k] - PP[b * 3 + k]), v = [0, 1, 2].map((k) => PP[c * 3 + k] - PP[d * 3 + k]); let m = cross(u, v); const l = Math.hypot(...m) || 1; m = m.map((z) => z / l); const s = Math.sign(m[0] * PP[i * 3] + m[1] * PP[i * 3 + 1] + m[2] * PP[i * 3 + 2]) || 1; return Math.max(0, dot(m, sun) * s); };
        let far = 0; for (let i = 0; i < DC.length; i += 1) if (DC[i] < 1e8 && DC[i] > far) far = DC[i];
        const tests = { 'one ink all over': () => 120, 'plants only': (i) => 40 + KC[i] * 22, 'single dots at random': (i) => ((Math.imul(i, 2654435761) >>> 9) & 1 ? 60 : 180), 'the true light, paler far off': (i) => (Number.isNaN(PP[i * 3]) ? 100 : 40 + 150 * lean(i) * (1 - 0.35 * DC[i] / far) + 90 * (DC[i] / far)), 'the true light turned about': (i) => 190 - 150 * lean(i) };
        for (const [name, fn] of Object.entries(tests)) console.log('PROOF', n, name, JSON.stringify(see({ img: paintBy(fn), P: PP, D: DC, kind: KC, W, H, C: [p.px, p.py, p.pz], sun, TALL })));
      } fs.writeFileSync(path.join(OUT, `judge-${opt('name', 'x')}-${n}.json`), JSON.stringify(said)); } const own1 = mine.includes(n);
    if (own1) jobs.push(sharp(rgb(img, W, H, has('big') ? 4 : 2), { raw: { width: W * (has('big') ? 4 : 2), height: H * (has('big') ? 4 : 2), channels: 3 } }).png({ compressionLevel: 9 }).toFile(path.join(OUT, `${only !== null ? opt('name', 'x') + '-' : 'f'}${String(n).padStart(4, '0')}.png`)));
    if (judge) {
      const f = { n, px: img, P: PP, C: Float64Array.from([p.px, p.py, p.pz, p.rx, p.ry, p.rz, p.dx, p.dy, p.dz, p.fx, p.fy, p.fz]), at: { k: Math.tan(fov), r: H / 2, cx: W / 2, cy: H / 2 }, W, H }; kept.push(f); if (kept.length > 16) kept.shift();
      if (kept.length >= 3) { const [a, b, c] = kept.slice(-3); if (mine.includes(b.n) || mine.includes(c.n)) rows.push({ n: b.n, high: +(Math.hypot(b.C[0], b.C[1], b.C[2]) - 1).toFixed(5), ...compare(a, b, c, has('where') && b.n % 7 === 0 ? (globalThis.MASK = new Uint8Array(W * H)) : null), ...drawn(b) }); }
      if (has('where') && kept.length >= 3 && kept[kept.length - 2].n % 7 === 0 && globalThis.MASK) { const b = kept[kept.length - 2], o = Uint32Array.from(b.px); for (let i = 0; i < o.length; i += 1) { const c = o[i] || 0xff000000; o[i] = MASK[i] === 2 ? 0xff30e0ff : MASK[i] === 1 ? 0xff3030ff : (255 << 24 | (((c >>> 16) & 255) >> 1) << 16 | (((c >>> 8) & 255) >> 1) << 8 | (c & 255) >> 1) >>> 0; } jobs.push(sharp(rgb(o, W, H, 2), { raw: { width: W * 2, height: H * 2, channels: 3 } }).png().toFile(path.join(OUT, 'where-' + String(b.n).padStart(4, '0') + '.png'))); globalThis.MASK = null; }
      if (kept.length >= 12 && n % 3 === 0) { const up = (g) => Math.hypot(g.C[0], g.C[1], g.C[2]) - 1; let back = 1; while (back < 15 && back + 1 < kept.length && Math.abs(Math.log2(up(kept[kept.length - 1 - back]) / up(f))) < 0.33) back += 1; rows.push({ n, high: +up(f).toFixed(5), ...walked(kept[kept.length - 1 - back], f) }); } // (PAPER STEADY's measure at 8a5b3c09: not over so long that honest new detail counts as walking.)
    }
    if (n % 10 === 0 || only !== null) say('picture', n, 'maps', JSON.stringify(maps.count), 'pieces', R.count());
  }
  await Promise.all(jobs); if (judge) fs.writeFileSync(path.join(OUT, `rows-${String(PART).padStart(3, '0')}.json`), JSON.stringify(rows)); say('done');
}
