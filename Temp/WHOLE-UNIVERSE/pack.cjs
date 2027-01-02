/* THE WHOLE, its file for the page: of the run's dots one of every eight, those that began in the ball, each with how far it has gone at four moments (2,048 to a map width), and how hot it is in the end.
   Each number is written as what it differs from its neighbours (and each moment as what it differs from the one before), low bytes first, so that it packs small. node Temp/WHOLE-UNIVERSE/pack.cjs --in dir --n 674 --out file */
'use strict';
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const dir = opt('in', path.join(__dirname, 'out')), n = opt('n', '674'), meta = JSON.parse(fs.readFileSync(path.join(dir, `${n}.json`), 'utf8')), L = meta.p, D = meta.side / L, KEEP = [1, 3, 5, 7], UNIT = +opt('unit', 2048);
const own = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.length), sheets = KEEP.map((k) => new Int16Array(own(fs.readFileSync(path.join(dir, `${n}-${k}.sheet`))))), hot = new Float32Array(own(fs.readFileSync(path.join(dir, `${n}-5.hot`))));
/** The ball: a dot is in it if it, or a piece of cloth it is a corner of, began within REACH of the middle. (`whole-body.ts` has the same law.) */
const REACH = 1.0, inBall = (x, y, z) => Math.hypot((x + 0.25) * D - 1, (y + 0.25) * D - 1, (z + 0.25) * D - 1) < REACH + D;
const at = (x, y, z) => (((z + L) % L) * L + ((y + L) % L)) * L + ((x + L) % L), e = (v) => Math.round((v * UNIT) / 65536);
// LAID ONTO THE MAP (TAMED): near the map's own sheet matter goes where the map's table has it, all but the last few cells. What is between the two runs is smooth; it is added in full at the sheet and dies away before and behind it, and beside it.
if (fs.existsSync(path.join(__dirname, '../../public/truemap', `${n}.tmap`)) && opt('laid', '1') === '1') { const { all: offs, nx, ny } = require('./beside.cjs').offs(dir, n), soft = (t) => { t = Math.max(0, Math.min(1, t)); return 1 - t * t * (3 - 2 * t); };
  KEEP.forEach((k, j) => { const s = sheets[j], { smooth } = offs[k]; for (let z = 0; z < L; z++) for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) { const X = (x + 0.25) * D - 1, Y = (y + 0.25) * D - 1, Z = (z + 0.25) * D - 1, w = soft(Math.abs(Z) / 0.3) * soft((Math.max(Math.abs(X) - 0.5, 0)) / 0.2) * soft((Math.max(Math.abs(Y) - 0.25, 0)) / 0.2); if (w <= 0) continue; const i = ((z * L + y) * L + x) * 3, u = (((y - (L * 3) / 8) % ny + ny) % ny) * nx + (((x - L / 4) % nx + nx) % nx); s[i] += Math.round(smooth[0][u] * w * 65536); s[i + 1] += Math.round(smooth[1][u] * w * 65536); } }); }
let count = 0; for (let z = 0; z < L; z++) for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) if (inBall(x, y, z)) count++;
const all = count * (KEEP.length * 3 + 1), low = Buffer.alloc(all), high = Buffer.alloc(all); let o = 0; const put = (v) => { const z = ((v << 1) ^ (v >> 31)) & 65535; low[o] = z & 255; high[o++] = z >> 8; };
const sizes = [];
for (let k = 0; k < KEEP.length; k++) for (let c = 0; c < 3; c++) { const s = sheets[k], b = k ? sheets[k - 1] : null, v = (x, y, z) => (x < 0 || y < 0 || z < 0 || !inBall(x, y, z) ? 0 : e(s[at(x, y, z) * 3 + c]) - (b ? e(b[at(x, y, z) * 3 + c]) : 0)), from = o;
  // (Guessed from the three before it along each way: the mean of what each says.)
  for (let z = 0; z < L; z++) for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) if (inBall(x, y, z)) put(v(x, y, z) - Math.round((v(x - 1, y, z) + v(x, y - 1, z) + v(x, y, z - 1)) / 3));
  sizes.push(Math.round((zlib.gzipSync(low.subarray(from, o)).length + zlib.gzipSync(high.subarray(from, o)).length) / 1000)); }
const from = o, heat = (v) => Math.max(0, Math.min(15, Math.round((Math.log2(v + 1e-9) + 13) * 1.25)));
let was = 0; for (let z = 0; z < L; z++) for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) if (inBall(x, y, z)) { const h = heat(hot[at(x, y, z)]); put(h - was); was = h; }
sizes.push(Math.round(zlib.gzipSync(low.subarray(from, o)).length / 1000));
const head = Buffer.alloc(64); head.write('WHOL', 0, 'latin1'); head.writeUInt32LE(1, 4); head.writeUInt32LE(+n, 8); head.writeUInt16LE(L, 12); head.writeUInt16LE(KEEP.length, 14); head.writeUInt32LE(count, 16); head.writeUInt16LE(UNIT, 20); KEEP.forEach((k, i) => head.writeFloatLE(meta.grow[k], 24 + i * 4));
const file = zlib.gzipSync(Buffer.concat([head, low, high]), { level: 9 }), out = opt('out', path.join(dir, `${n}.whole`)); fs.writeFileSync(out, file);
console.log(`${out}: ${Math.round(file.length / 1000)} kB, ${count} dots; each part, kB: ${sizes.join(' ')}`);
