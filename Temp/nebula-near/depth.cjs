/*
 * BEFORE YOU, KEPT IN DEPTHS, by the engine's own hands (`kept.ts` `paintDeep`, `lay`): the stack against the one picture it was looked at as; then after a move aside, beside the truth (looked at anew from there) and beside the same kept as ONE.
 *   node Temp/nebula-near/depth.cjs [off=1.3] [move=0.1] [dots=480]      pictures: Temp/shots/near/depth-<off>.png (stack at rest, one at rest, truth | stack moved, one moved, truth moved)
 */
const { ROOT, loader, cloudOf, inksOf, norm, OUT } = require('./cloud.cjs'), { png } = require('../NEBULAE/png.cjs'), path = require('node:path'), fs = require('node:fs');
const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const off = Number(opt.off ?? 1.3), move = Number(opt.move ?? 0.1), dots = Number(opt.dots ?? 480), [W, H] = [600, 323], focal = 0.9 * H;
const L = loader(ROOT, []), K = L.of('starfieldplus/nebula/kept.ts'), V = L.of('starfieldplus/nebula/volume.ts'), { v, on } = cloudOf(L), inks = inksOf(L), law = { near: true, inside: false };
const at = norm([0, 0.62, 0.78]).map((q) => q * off), camera = (e, f) => { const r = norm([f[2], 0, -f[0]]), u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]]; return { x: e[0], y: e[1], z: e[2], fx: f[0], fy: f[1], fz: f[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], focal }; };
const time = (f) => { const t = process.hrtime.bigint(), r = f(); return [r, Number(process.hrtime.bigint() - t) / 1e6]; };
const seen = (e, x) => ({ v, on, x: e[0], y: e[1], z: e[2] });
const frame = K.outside(...at, dots);
const [today, t0] = time(() => V.finish(K.paint([seen(at)], frame, inks))), [one, t1] = time(() => V.finish(K.paint([seen(at)], frame, inks, 1, law))), [deep, t2] = time(() => V.finish(K.paintDeep(seen(at), frame, inks, 1, law)));
const how = { light: 1, hides: 1, scattered: true, ground: inks.ground, big: 0, full: false };
const laid = (tiles, c, from = at) => { const sheet = new Int32Array(W * H); K.lay(sheet, W, H, c, tiles, ...from, 0, 256, 0, 1, how); return Uint32Array.from(sheet, (q) => ((q & 0xffffff) === 0 ? 0 : (0xff000000 | (q & 0xffffff)) >>> 0)); };
const light = (px) => { const B = 3, o = []; for (let j = 0; j + B <= H; j += B) for (let i = 0; i + B <= W; i += B) { let s = 0; for (let y = 0; y < B; y += 1) for (let x = 0; x < B; x += 1) { const q = px[(j + y) * W + i + x]; s += (q & 255) + ((q >>> 8) & 255) + ((q >>> 16) & 255); } o.push(s / 27); } return o; };
const apart = (a, b) => { const [p, q] = [light(a), light(b)]; let [d, s] = [0, 0]; p.forEach((x, k) => { d += Math.abs(x - q[k]); s += q[k]; }); return `${((100 * d) / s).toFixed(1)}%`; };
const c0 = camera(at, norm(at.map((q) => -q))), side = [c0.rx, c0.ry, c0.rz], to = at.map((q, k) => q + side[k] * move), c1 = camera(to, norm(at.map((q) => -q)));
const truth = V.finish(K.paint([seen(to)], K.outside(...to, dots), inks, 1, law));
const still = [laid(deep, c0), laid([one], c0)], moved = [laid(deep, c1), laid([one], c1), laid([truth], c1, to)];
const lays = (tiles) => { const l = Array.from({ length: 40 }, () => time(() => laid(tiles, c1))[1]).sort((a, b) => a - b); return l[20].toFixed(1); };
console.log(`OFF ${off}, ${dots} dots: painted ${t0.toFixed(0)} ms as today, ${t1.toFixed(0)} with the law, ${t2.toFixed(0)} in depths; laid ${lays([one])} ms as one, ${lays(deep)} in depths`);
console.log(`  at rest the stack is ${apart(still[0], still[1])} other than the one picture; after a move of ${move} it is ${apart(moved[0], moved[2])} other than the truth, kept as one ${apart(moved[1], moved[2])}`);
fs.mkdirSync(OUT, { recursive: true });
png(path.join(OUT, `depth-${off}.png`), [...still, laid([today], c0), ...moved], 3, W, H, 2, inks.ground);
