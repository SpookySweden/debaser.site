/*
 * THE LAW ON OTHERS: clouds it was not chosen on. Above today's, below the law, from the same place: other star-birth clouds at other ages, and (only here: the engine leaves them as they are) a dark cloud, a dying sun's shell and a blast with the law forced on them.
 *   node Temp/nebula-near/kinds.cjs births|others|within        picture: Temp/shots/near/kinds-<which>.png
 */
const path = require('node:path'), fs = require('node:fs'), { ROOT, loader, inksOf, norm, OUT } = require('./cloud.cjs'), { png } = require('../NEBULAE/png.cjs');
const which = process.argv[2] ?? 'births', K = 'starfieldplus/nebula/kept.ts', L = loader(ROOT, [[K, "kind !== 'birth' ? AFAR", "kind === ('' as string) ? AFAR"]]), KP = L.of(K), V = L.of('starfieldplus/nebula/volume.ts'), M = L.of('starfieldplus/nebula/makers.ts'), inks = inksOf(L), [W, H] = [420, 226], focal = 0.9 * H;
const lamp = (x, y, z, heat, power = 1) => ({ x, y, z, heat, power }), birth = (seed, age) => ({ kind: 'birth', seed, age, along: seed * 0.7, long: 1.3, thick: 0.6, lamps: [lamp(0.12, 0.2, 0, 0.95), lamp(-0.4, 0, 0.3, 0.8)] });
const SETS = { births: [birth(3, 0.12), birth(8, 0.4), birth(21, 0.7)], within: [birth(3, 0.12), birth(8, 0.4), birth(21, 0.7)], others: [{ kind: 'dark', seed: 9, age: 0.3, along: 2, long: 1.3, thick: 0.6, lamps: [], sky: [0.3, 0.2, 0.9, 6000, 0.0004] }, { kind: 'planetary', seed: 5, age: 0.45, along: 1, lamps: [lamp(0, 0, 0, 1)], waist: 0.4, axis: [0.3, 0.9, 0.2] }, { kind: 'remnant', seed: 7, age: 0.4, along: 1, lamps: [lamp(0, 0, 0, 1)] }] };
const rows = [[], []];
for (const { age, ...m } of SETS[which]) {
  const v = V.finish(M.makeNebula({ side: 96, ...m, ...(m.axis ? { axis: norm(m.axis) } : {}) })), on = m.lamps.map(() => true); V.finish(V.lightVolume(v, age, () => true));
  const eye = which === 'within' ? [0.1, 0.05, 0.35] : norm([0.2, 0.35, 0.9]).map((q) => q * 1.25), f = norm(eye.map((q) => -q)), r = norm([f[2], 0, -f[0]]), u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
  [undefined, { near: true, inside: true }].forEach((law, row) => { const t0 = Date.now(), t = V.finish(KP.paint([{ v, on, x: eye[0], y: eye[1], z: eye[2] }], { nx: f[0], ny: f[1], nz: f[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], plane: 1, left: -W / 2 / focal, low: -H / 2 / focal, wide: W / focal, high: H / focal, w: W, h: H }, inks, 1, law)), px = new Uint32Array(W * H);
    for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) { const k = j * W + i, ink = ((i * 7 + j * 13) % 16) * 16 < (t.under[k] >>> 24) ? t.over[k] & 0xffffff : t.under[k] & 0xffffff; px[(H - 1 - j) * W + i] = ink === 0 ? inks.ground : (0xff000000 | ink) >>> 0; }
    rows[row].push(px); console.log(`${m.kind} ${m.seed} age ${age} ${law ? 'law' : 'today'}: ${Date.now() - t0} ms`); });
}
fs.mkdirSync(OUT, { recursive: true });
png(path.join(OUT, `kinds-${which}.png`), rows.flat(), 3, W, H, 1, inks.ground);
