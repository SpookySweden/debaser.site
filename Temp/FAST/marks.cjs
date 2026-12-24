/* The same for everybody? One mark each for the fabric, the galaxy and the fall, over their raw numbers: node Temp/FAST/marks.cjs <web|gas|fall> */
'use strict';
// Every file loaded from here on has its `a ** b` turned into Math.pow, as the helper's build must do: or neither the shaking nor the cure could reach it.
{ const Module = require('node:module'), path = require('node:path'), root = path.join(__dirname, '..', '..'), ts = require(require.resolve('typescript', { paths: [root, path.join(root, '..', '..', '..')] })), was = Module._extensions['.js'], T = { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2015 };
  Module._extensions['.cjs'] = (m, file) => { if (!file.startsWith(path.join(root, 'Temp'))) return was(m, file); let t = require('node:fs').readFileSync(file, 'utf8'); if (file.endsWith('load.cjs')) t = t.replace('ScriptTarget.ES2020', 'ScriptTarget.ES2015'); m._compile(ts.transpileModule(t, { compilerOptions: { ...T, allowJs: true } }).outputText, file); }; }
// --shaken <n>: as if in another browser: the last digit of every sine, cosine, logarithm, power, arc, tanh and length is off by chance.
if (process.argv.includes('--shaken')) { let s = Number(process.argv[process.argv.indexOf('--shaken') + 1]) || 1; const off = () => { s = (s * 48271) % 2147483647; return 1 + ((s % 3) - 1) * 2.22e-16; }; for (const f of ['sin', 'cos', 'tan', 'exp', 'log', 'log2', 'pow', 'atan', 'atan2', 'asin', 'acos', 'tanh', 'hypot', 'cbrt']) { const was = Math[f]; Math[f] = (...a) => was(...a) * off(); } }
// --same: this thread brings its own sines (`same.cjs`), on top of whatever the browser has.
if (process.argv.includes('--same')) require('./same.cjs').install();
const crypto = require('node:crypto'), os = require('node:os'), what = process.argv[2], mark = (...a) => { const h = crypto.createHash('sha1'); for (const v of a) h.update(Buffer.from(v.buffer, v.byteOffset, v.byteLength)); return h.digest('hex').slice(0, 12); };
const say = (m) => console.log(`MARK ${what}${process.argv.includes('--same') ? ' SAME' : ''}${process.argv.includes('--shaken') ? ' shaken' : ''} ${m} (${process.platform} ${process.arch}, node ${process.version}, ${os.cpus()[0].model.trim()})`), B = require('../WHOLE/fabric.cjs');
if (what === 'gas') { const m = require('./gasfast.cjs').makeFast(require('../GALAXY/who.cjs').who(456, 5974)); say(`${m.digest} maps ${mark(m.gas, m.blue, m.spark, m.mid)}`); }
if (what === 'web') {
  const { gatherAtOnce } = require('./hull.cjs'), NX = 1024, NY = 512, c = B.R.makeCycle(0, 456), { re, im } = B.finerRipples(c, NX, NY, { more: 2.2, from: 25 });
  const first = mark(re, im); for (let y = 0; y < NY; y += 1) { const ky = 4 * Math.PI * (y < NY / 2 ? y : y - NY); for (let x = 0; x < NX; x += 1) { const kx = 2 * Math.PI * (x < NX / 2 ? x : x - NX), i = y * NX + x, k2 = kx * kx + ky * ky, q = k2 === 0 ? 0 : 1 / k2; re[i] *= q; im[i] *= q; } } B.fft(re, im, NX, NY, true);
  const by = 0.15 * B.R.AMP.base * c.constants.gravity * NX * NX, g = gatherAtOnce(Float64Array.from(re, (v) => v * by), NX, NY, { R: 64, keep: 0.12 }); say(`ripples ${first} places ${mark(g.dx, g.dy)}`);
}
if (what === 'fall') { const { gatherFast } = require('./fallfast.cjs'), p = 4261, place = { x: ((p % 190) + 0.5) / 190, y: ((Math.floor(p / 190) + 0.5) / 95) * 0.5 }; gatherFast(B.R.makeCycle(0, 456), { place, NX: 1024, M: 256, deep: 5, share: 4, steps: 32, when: [0.2 * B.C.growthAt(27 / 60)], stick: 4, hairs: { more: 1.8, from: 25 } }, (_, l) => say(mark(...l.flatMap((q) => [q.x, q.y])))); }
