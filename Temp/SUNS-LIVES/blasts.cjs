/** A blast's torn shell alone, a row for each way of tearing it: young to old, then small. node Temp/SUNS-LIVES/blasts.cjs <out.png> */
const sharp = require('sharp'), { load } = require('../SPARKLE/kit.cjs');
const [W, H, PX] = [240, 240, 2], OUT = "const out = shape * (1 + ragged * (0.5 * big + 0.55 * rough) + form.uneven * (form.kind === 'torn' ? 0.34 : 0.16) * lop);";
const HOLES = 'const holes = gaps <= 0 ? 1 : smooth(gaps - 0.17, gaps + 0.1, many(x * 1.25 + 31 + o, y * 1.25 + o, z * 1.25, 3) + form.uneven * 0.2 * lop);';
// (`a`: whole sides farther out or in, the same for every skin; `b`: fingers; `g`: how much more of it is missing.)
const tear = (a, b, g) => [OUT, `const s0 = (form.seed % 97) * 0.7; const torn1 = form.kind === 'torn' ? ${a} * (many(x * 1.9 + s0, y * 1.9 + 4, z * 1.9, 3) - 0.5) * 2 + ${b} * (1 - Math.abs(2 * many(x * 2.7 + s0 + 9, y * 2.7, z * 2.7 + 2, 3) - 1)) ** 5 : 0;\n    const out = shape * (1 + ragged * (0.5 * big + 0.55 * rough) + torn1 + form.uneven * (form.kind === 'torn' ? 0.34 : 0.16) * lop);`, HOLES, HOLES.replace('gaps - 0.17, gaps + 0.1', `gaps + (form.kind === 'torn' ? ${g} : 0) - (form.kind === 'torn' ? 0.1 : 0.17), gaps + (form.kind === 'torn' ? ${g} : 0) + (form.kind === 'torn' ? 0.06 : 0.1)`)];
const THIN = ['leaf(3, 0.84, 0.12, 0.85, 0, [236, 52, 66], [255, 140, 70], 0.34, 0.8, 4.6, 0.42 + 0.08 * u)', 'leaf(3, 0.86, 0.07, 1.05, 0, [236, 52, 66], [255, 140, 70], 0.34, 1, 4.2, 0.42 + 0.08 * u)', 'leaf(4, 0.62, 0.2, 0.42, 0, [150, 26, 58], [255, 110, 60], 0.5, 0.85, 5.5, 0.48)', 'leaf(4, 0.66, 0.12, 0.4, 0, [150, 26, 58], [255, 110, 60], 0.5, 1, 4.6, 0.5)'];
const ROWS = [['as it is', []], ['sides', tear(0.4, 0, 0)], ['sides, thin', [...tear(0.45, 0.12, 0.03), ...THIN]], ['fingers, thin', [...tear(0.4, 0.34, 0.03), ...THIN]], ['fingers, more missing', [...tear(0.55, 0.4, 0.08), ...THIN]]];
const f = (() => { const yaw = 0.6, p = -0.45, d = [Math.sin(yaw) * Math.cos(p), Math.sin(p), Math.cos(yaw) * Math.cos(p)], r = [Math.cos(yaw), 0, -Math.sin(yaw)], u = [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]]; return { fx: d[0], fy: d[1], fz: d[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2] }; })();
(async () => {
  const tiles = [], shots = [[11, 0.15, 60, 0.55], [11, 0.35, 78, 0.1], [11, 0.6, 88, 0], [11, 0.85, 92, 0], [4711, 0.45, 84, 0], [90210, 0.45, 84, 0], [11, 0.5, 30, 0], [11, 0.5, 12, 0]];
  ROWS.forEach(([name, edits], row) => {
    const K = load(undefined, 'now', null, edits.length ? [['starfieldplus/shellnear.ts', ...edits]] : [], ['engine', 'starfieldplus/giant', 'starfieldplus/shellnear']), S = K.at('starfieldplus/shellnear');
    shots.forEach(([seed, age, r, hot], n) => {
      const p = new Uint32Array(W * H).fill(K.ground); S.shellsMayBeMade(1);
      S.drawShell(p, W, H, W / 2, H / 2, r, 50 + n, 0, { seed, kind: 'torn', axis: [0, 1, 0], waist: 0, uneven: 0.55 + 0.45 * ((seed >>> 5) % 97) / 97 }, { lit: 1, age }, 1, f, K.ground, hot, true);
      const b = Buffer.alloc(W * H * 3); for (let i = 0; i < p.length; i += 1) { b[i * 3] = p[i] & 255; b[i * 3 + 1] = (p[i] >>> 8) & 255; b[i * 3 + 2] = (p[i] >>> 16) & 255; }
      tiles.push(sharp(b, { raw: { width: W, height: H, channels: 3 } }).resize(W * PX, H * PX, { kernel: 'nearest' }).png().toBuffer().then((input) => ({ input, left: n * (W * PX + 4), top: row * (H * PX + 4) })));
    });
    console.log(row, name);
  });
  await sharp({ create: { width: shots.length * (W * PX + 4), height: ROWS.length * (H * PX + 4), channels: 3, background: '#888' } }).composite(await Promise.all(tiles)).png().toFile(process.argv[2]);
})();
