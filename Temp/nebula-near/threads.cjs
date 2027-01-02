/*
 * WHERE ARE THE FINE THREADS, and what tells it beforehand? A picture made ahead at some rolls of `ride.cjs`, dot by dot, beside the truth's fine edges (`row.cjs`): of those, the share that lies in the first 5, 10 and 20 in 100 of the screen's dots by each guess.
 *   node Temp/nebula-near/threads.cjs [roll=30,32,34] [dots=230]      (the truths of `row.cjs truth` have to be there)
 */
const { ride } = require('./ride.cjs'), fs = require('node:fs'), path = require('node:path'), { ROOT } = require('./cloud.cjs'), { spawn } = require('node:child_process');
const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))), rolls = (opt.roll ?? '30,32,34').split(','), dots = Number(opt.dots ?? 230), [W, H] = [600, 323], DIR = opt.truths;
if (rolls.length > 1) for (const r of rolls) spawn(process.execPath, [__filename, ...process.argv.slice(2).filter((a) => !a.startsWith('roll=')), `roll=${r}`], { stdio: 'inherit' });
else ride({ told: '0', blind: '1' }, (p, i) => {
  if (i.n !== Number(rolls[0])) return;
  const { L, it } = p, of = (n) => L.of(`starfieldplus/nebula/${n}.ts`), [V, K, MK, R] = [of('volume'), of('kept'), of('makers'), of('march')], eye = p.eyeAt(), f = eye.focal, S = L.of('seeing/layers.ts');
  const v = V.finish(MK.makeNebula({ ...it.making, side: 96 })); V.finish(V.lightVolume(v, it.ageAt(p.hour()), (k) => it.on[k]));
  const inks = p.inks ?? { eye: S.eyeOf('natural', p.palette), ground: p.env.ground & 0xffffff, expose: 1 }, fr = K.front(eye, W / 2 / f, H / 2 / f, 1, Math.round(dots / 1.42)), c = { v, on: it.on, x: eye.x, y: eye.y, z: eye.z };
  const law = { near: true, inside: true, cell: 1 / f }, tiles = V.finish(K.paintDeep(c, fr, inks, 1, law)), b = fs.readFileSync(path.join(DIR, `${i.n}.px`)), px = new Uint32Array(b.buffer, b.byteOffset, W * H), n = fr.w * fr.h, edges = new Float64Array(n);
  for (let y = 0; y < H; y += 1) for (let x = 0; x + 2 < W; x += 1) if (Math.abs((px[y * W + x] & 255) - (px[y * W + x + 2] & 255)) > 40) edges[Math.min(fr.h - 1, Math.floor(((H - 1 - y + 0.5) / H) * fr.h)) * fr.w + Math.min(fr.w - 1, Math.floor(((x + 1.5) / W) * fr.w))] += 1;
  // (The three laid one on the other.)
  const whole = (at, by) => { let s = 0; for (const t of tiles) s = s * (1 - (t.over[at] >>> 24) / 255) + ((t.under[at] >>> by) & 255); return s; }, red = Float64Array.from({ length: n }, (_, k) => whole(k, 0)), at = (x, y) => red[Math.max(0, Math.min(fr.h - 1, y)) * fr.w + Math.max(0, Math.min(fr.w - 1, x))];
  const slope = red.map((_, k) => { const [x, y] = [k % fr.w, Math.floor(k / fr.w)]; return Math.max(Math.abs(at(x + 1, y) - at(x - 1, y)), Math.abs(at(x, y + 1) - at(x, y - 1))); }), rough = red.map((q, k) => { const [x, y] = [k % fr.w, Math.floor(k / fr.w)]; let [s, m] = [0, 0]; for (let q2 = -1; q2 <= 1; q2 += 1) for (let r2 = -1; r2 <= 1; r2 += 1) { const z = at(x + q2, y + r2); s += z; m += z * z; } return Math.sqrt(Math.max(0, m / 9 - (s / 9) ** 2)); });
  // (Two fine looks in each.)
  const off = Math.hypot(eye.x, eye.y, eye.z), how = { near: R.nearAt(off), inside: R.insideAt(off), pixel: 1 / f, cell: 1 / f, to: Infinity }, out = R.newTold(), seen = S.newSeen(), shows = (l) => Math.min(1, Math.max(0, Math.log(1 + 2 * l) / Math.log(13)));
  const one = (x, y) => { const a = fr.left + (x / fr.w) * fr.wide, q = fr.low + (y / fr.h) * fr.high, u = 1 / Math.sqrt(1 + a * a + q * q); R.look(v, it.on, eye.x, eye.y, eye.z, (eye.fx + eye.rx * a + eye.ux * q) * u, (eye.fy + eye.ry * a + eye.uy * q) * u, (eye.fz + eye.rz * a + eye.uz * q) * u, 0, out, 1, how); let r = 0; for (let k = out.n - 1; k >= 0; k -= 1) { S.see(out.slab[k], inks.eye, seen); r = r * seen.passR + seen.r; } return shows(r) * 255; };
  const probe = opt.probe === '0' ? null : red.map((_, k) => { const [x, y] = [k % fr.w, Math.floor(k / fr.w)], [a, q, z] = [one(x + 0.25, y + 0.3), one(x + 0.75, y + 0.55), one(x + 0.4, y + 0.8)]; return Math.max(a, q, z) - Math.min(a, q, z); });
  const all = edges.reduce((a, q) => a + q, 0), first = (score) => { const o = Array.from(score, (q, k) => [q, k]).sort((a, q) => q[0] - a[0]); return [0.05, 0.1, 0.2].map((s) => `${((100 * o.slice(0, Math.round(n * s)).reduce((a, [, k]) => a + edges[k], 0)) / all).toFixed(0)}`).join(' / '); };
  console.log(`${i.off.toFixed(2)} off, ${fr.w} dots over the screen: in the first 5 / 10 / 20 in 100 of them lie of the edges: at best ${first(edges)}; by red ${first(red)}; slope ${first(slope)}; roughness ${first(rough)}; roughness x red ${first(rough.map((q, k) => q * Math.sqrt(red[k])))}${probe ? `; three fine looks ${first(probe)}; those and roughness ${first(probe.map((q, k) => q + 2 * rough[k]))}` : ''}`);
  process.exit(0);
});
