/*
 * HOW LONG THE HELPER TAKES FOR ONE NEAR SHELL: the piece on the screen, a dot for every four cells, only the first `to` of each line; beside a rough and a good sky as today's page has them, on the same computer, one after the other.
 *   node Temp/nebula-near/near-shell.cjs [to=0.3] [w=150] [h=81]
 */
const { ROOT, loader, cloudOf, inksOf, norm } = require('./cloud.cjs'), opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const L = loader(ROOT, []), R = L.of('starfieldplus/nebula/march.ts'), KP = L.of('starfieldplus/nebula/kept.ts'), V = L.of('starfieldplus/nebula/volume.ts'), { v, on } = cloudOf(L), inks = inksOf(L), out = R.newTold(), to = Number(opt.to ?? 0.3), [w, h] = [Number(opt.w ?? 150), Number(opt.h ?? 81)], focal = 0.9 * 323 / 4;
const mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1], ms = (f) => { const t = process.hrtime.bigint(); f(); return Number(process.hrtime.bigint() - t) / 1e6; };
const shell = (eye, at, inside, far) => { const f = norm(at.map((q, k) => q - eye[k])), r = norm([f[2], 0, -f[0]]), u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]], how = { near: 1, inside, pixel: 1 / focal, cell: 1 / (focal * 4), to: far }; for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const [a, b] = [(i + 0.5 - w / 2) / focal, (j + 0.5 - h / 2) / focal], q = 1 / Math.sqrt(1 + a * a + b * b); R.look(v, on, ...eye, (f[0] + r[0] * a + u[0] * b) * q, (f[1] + r[1] * a + u[1] * b) * q, (f[2] + r[2] * a + u[2] * b) * q, 0, out, 1, how); } };
const PLACES = [[[0.1, 0.08, 0.1], [-0.2, 0, -0.25]], [[0.22, 0.05, 0.15], [-0.15, -0.05, -0.2]], [[-0.08, 0, -0.1], [-0.35, 0.04, -0.6]], [[-0.3, 0.05, 0.2], [0, 0, 0]], [[0, 0.3, 0.1], [0, 0, -0.2]]];
for (let k = 0; k < 3; k += 1) shell(...PLACES[0], 1, to);
const near = PLACES.map((p) => mid(Array.from({ length: 5 }, () => ms(() => shell(...p, 1, to)))));
console.log(`one near shell, ${w} x ${h} dots, the first ${to} of each line: ${near.map((q) => q.toFixed(0)).join(', ')} ms at five places, middling ${mid(near).toFixed(0)}`);
const [x, y, z] = PLACES[0][0], sky = (dots) => ms(() => { for (const f of KP.within(() => dots)) V.finish(KP.paint([{ v, on, x, y, z }], f, inks)); });
console.log(`today's sky from the first place: rough (63 dots a tile) ${sky(63).toFixed(0)} ms, good (150) ${sky(150).toFixed(0)} ms`);
