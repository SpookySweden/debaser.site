/* THE WHOLE MAP, one moment, at two sizes of dots, each as large as it stands on the screen: for somebody to choose by eye. The site's own engine, DETAIL HIGH, CYCLE 10, near-black.
 *   node Temp/map-at-rest/still.cjs <universe> <minute> [--screen 1800x969] [--grids 600x323,480x259]      writes Temp/shots/map-<cells>.png and Temp/shots/map-pair.png (the same part of both, side by side, dot for dot) */
'use strict';
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), L = require('../THE-VIEW/load.cjs');
const args = process.argv.slice(2), opt = (n, or) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : or), [N, M] = args.slice(0, 2).map(Number), [SW, SH] = opt('screen', '1800x969').split('x').map(Number), OUT = path.join(L.REPO, 'Temp/shots');
const table = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k += 1) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }), crc = (b) => { let c = 0xffffffff; for (const v of b) c = table[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function png(file, w, h, at) { const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0, o = 0; y < h; y += 1) { o += 1; for (let x = 0; x < w; x += 1, o += 3) { const p = at(x, y); raw[o] = p & 255; raw[o + 1] = (p >>> 8) & 255; raw[o + 2] = (p >>> 16) & 255; } } const part = (type, data) => { const b = Buffer.concat([Buffer.from(type), data]), n = Buffer.alloc(4), c = Buffer.alloc(4); n.writeUInt32BE(data.length); c.writeUInt32BE(crc(b)); return Buffer.concat([n, b, c]); }; const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, 2, 0, 0, 0], 8); fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, file), Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', zlib.deflateSync(raw)), part('IEND', Buffer.alloc(0))])); console.log(`${file}: ${w} x ${h}`); }
const made = opt('grids', '600x323,480x259').split(',').map((grid) => {
  const [w, h] = grid.split('x').map(Number), own = L.engine(), env = { w, h, pointer: null, solids: [], random: L.random(7), ground: own.lib('theme.ts').themeGround('signal', true) }, values = own.values({ minutes: 10 }), px = new Uint32Array(w * h), { V, clock, moment, palette } = own;
  clock.now = moment(N, (M - 0.3) / 60, 10); const state = V.surveyEngine.init(env, values);
  // (Some pictures first: what comes up after a start is there, and the last is of the very same moment in both.)
  for (let q = 0; q <= 180; q += 1) { clock.now = moment(N, (M - 0.3 + q / 600) / 60, 10); V.surveyEngine.step(state, values, env); px.fill(0); V.surveyEngine.render(state, values, px, palette, env); }
  const ground = env.ground || 0xff0a0806, on = (x, y) => px[Math.min(h - 1, Math.floor((y * h) / SH)) * w + Math.min(w - 1, Math.floor((x * w) / SW))] || ground;
  png(`map-${grid}.png`, SW, SH, on); return on;
});
const HALF = Math.floor(SW / 2) - 6, left = Math.floor(SW / 4);
png('map-pair.png', SW, SH, (x, y) => (x < HALF ? made[0](left + x, y) : x >= SW - HALF ? made[1](left + x - (SW - HALF), y) : 0xff606060));
