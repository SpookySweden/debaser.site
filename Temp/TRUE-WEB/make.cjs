/* THE TABLE'S MAKER: where everything that began on the map stands through the hour, by gravity alone (no squeeze). One file a cycle, the same for everybody.
   A table is the map's own SHEET of matter, 256 by 128 pieces of it: for each, how far it has gone at eight moments (x, y, and how high: whole numbers, 65,536 to a map's width). Whatever begins
   between four pieces goes between them: a galaxy, a hole, a grain of the unseen alike. Nobody's place is dealt.
   node --max-old-space-size=6000 Temp/TRUE-WEB/make.cjs --n 676[,677] --out <dir> [--check 1: galaxies by the sheet against the run's own dots] */
'use strict';
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), crypto = require('node:crypto'), K = require('./kit.cjs'), { site, web, opt, at, say } = K;
web('web-same').installSame(Math);
const R = site('rails'), RI = web('web-ripples'), Z = web('web-zoom'), C = web('web-cloth'), N = 256, GW = 256, GH = 128; Z.FALL.tame = 0;
const MINUTES = [2, 5, 8, 12, 17, 24, 36, 58], near = (d, s) => d - s * Math.round(d / s), room = Z.newRoom(1024);
/** Eight moments in one run; its steps are the same whatever is asked. */
function make(n) {
  const rip = RI.makeRipples(R.makeCycle(0, n)), law = Z.lawOf(rip.at[2], rip.amp, (k) => R.hash(R.CYCLICAL_SEED, 53, 0, n, k), room), grow = MINUTES.map(C.movesAt), gs = [0.06 * grow[0]], ends = [];
  for (const g of grow) { const from = gs[gs.length - 1], parts = Math.max(1, Math.ceil(Math.log(g / from) / 0.09)); for (let i = 1; i <= parts; i++) gs.push(i === parts ? g : from * (g / from) ** (i / parts)); ends.push(gs.length); }
  const sheet = new Int16Array(8 * GW * GH * 3); let run = null;
  ends.forEach((e, k) => { const list = gs.slice(0, e); run = run === null ? Z.wholeRun(law, list, N, [N, N / 2, N / 2], list[list.length - 1]) : Z.further(law, run, null, list, false); run.low.length = 0;
    // (The layer of matter that began at depth 0: one of the run's own, half a piece off it.)
    for (let y = 0, o = k * GW * GH * 3; y < GH; y++) for (let x = 0; x < GW; x++, o += 3) { const w = [x, y, N / 4], p = w.map((v) => v >> 1), j = (((p[2] * (N / 4) + p[1]) * (N / 2) + p[0]) * 8 + (w[2] & 1) * 4 + (w[1] & 1) * 2 + (w[0] & 1)) * 4; [[(x + 0.5) / N, 1], [(y + 0.5) / N, 0.5], [0.5 / N, 0.5]].forEach(([q, s], c) => { sheet[o + c] = Math.round(near(run.on[j + c] + run.middle[c] - q, s) * 65536); }); } });
  return { sheet, grow, steps: gs.length - 1 };
}
/** The file: a head of 64 bytes ("TMAP", version, cycle, sizes, the eight growths), then every moment as what it differs from the one before, low bytes first and high bytes after (so it packs small). */
function pack(n, { sheet, grow }) { const size = GW * GH * 3, out = Buffer.alloc(64 + sheet.length * 2); out.write('TMAP', 0, 'latin1'); out.writeUInt32LE(1, 4); out.writeUInt32LE(n, 8); out.writeUInt16LE(GW, 12); out.writeUInt16LE(GH, 14); out.writeUInt16LE(8, 16); grow.forEach((g, i) => out.writeFloatLE(g, 20 + i * 4));
  for (let c = 0, o = 64; c < 3; c++) for (let k = 0; k < 8; k++) for (let i = c; i < size; i += 3, o++) { const v = k ? sheet[k * size + i] - sheet[(k - 1) * size + i] : sheet[i], x = (v << 16) >> 16, z = ((x << 1) ^ (x >> 31)) & 65535; out[o] = z & 255; out[o + sheet.length] = z >> 8; } return out; }
module.exports = { make, pack, MINUTES };
if (require.main === module) for (const n of String(opt('n', '676')).split(',').map(Number)) { const t = performance.now(), made = make(n), file = pack(n, made), packed = zlib.brotliCompressSync(file), dir = opt('out', path.join(__dirname, 'tables')); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, `${n}.tmap`), file);
  let most = 0; for (const v of made.sheet) most = Math.max(most, Math.abs(v)); say(JSON.stringify({ n, seconds: +((performance.now() - t) / 1000).toFixed(1), steps: made.steps, kB: Math.round(file.length / 1000), packedKB: Math.round(packed.length / 1000), farthest: +(most / 65536).toFixed(3), mark: crypto.createHash('sha256').update(file).digest('hex').slice(0, 16) })); }
