/** A blast's torn shell alone, a row for each way of tearing it: young to old, other suns, then small down to a spark. node Temp/SUNS-LIVES/blasts.cjs <out.png> [rows.json: [[name, {TORN's numbers}], ...]] */
const sharp = require('sharp'), { load } = require('../SPARKLE/kit.cjs');
const [W, H, PX] = [240, 240, 2];
const ROWS = process.argv[3] ? JSON.parse(require('node:fs').readFileSync(process.argv[3], 'utf8')) : [['as it is', {}]];
const f = (() => { const yaw = 0.6, p = -0.45, d = [Math.sin(yaw) * Math.cos(p), Math.sin(p), Math.cos(yaw) * Math.cos(p)], r = [Math.cos(yaw), 0, -Math.sin(yaw)], u = [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]]; return { fx: d[0], fy: d[1], fz: d[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2] }; })();
(async () => {
  const tiles = [], shots = [[11, 0.12, 60, 0.55], [11, 0.4, 84, 0], [11, 0.7, 92, 0], [4711, 0.4, 84, 0], [90210, 0.4, 84, 0], [31337, 0.4, 84, 0], [11, 0.4, 30, 0], [11, 0.4, 10, 0]];
  const K = load(undefined, 'now', null, [], ['engine', 'starfieldplus/giant', 'starfieldplus/shellnear']), S = K.at('starfieldplus/shellnear'), was = { ...S.TORN };
  ROWS.forEach(([name, torn], row) => {
    Object.assign(S.TORN, was, torn);
    shots.forEach(([seed, age, r, hot], n) => {
      const p = new Uint32Array(W * H).fill(K.ground); S.shellsMayBeMade(1);
      // (Stars behind it, to see through it.)
      for (let q = 0; q < 160; q += 1) p[((q * 7919 + 13) % H) * W + ((q * 104729 + 7) % W)] = 0xffd8d0c8;
      S.drawShell(p, W, H, W / 2, H / 2, r, 50 + row * 20 + n, 0, { seed, kind: 'torn', axis: [0, 1, 0], waist: 0, uneven: 0.55 + 0.45 * ((seed >>> 5) % 97) / 97 }, { lit: 1, age }, 1, f, K.ground, hot, true);
      const b = Buffer.alloc(W * H * 3); for (let i = 0; i < p.length; i += 1) { b[i * 3] = p[i] & 255; b[i * 3 + 1] = (p[i] >>> 8) & 255; b[i * 3 + 2] = (p[i] >>> 16) & 255; }
      tiles.push(sharp(b, { raw: { width: W, height: H, channels: 3 } }).resize(W * PX, H * PX, { kernel: 'nearest' }).png().toBuffer().then((input) => ({ input, left: n * (W * PX + 4), top: row * (H * PX + 4) })));
    });
    console.log(`BLASTS row ${row}: ${name}`);
  });
  await sharp({ create: { width: shots.length * (W * PX + 4), height: ROWS.length * (H * PX + 4), channels: 3, background: '#888' } }).composite(await Promise.all(tiles)).png().toFile(process.argv[2]);
})();
