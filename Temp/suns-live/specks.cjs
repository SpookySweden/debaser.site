/**
 * HOW MANY STARS AN EYE HAS IN A SKY, today beside new: dots that stand out of what is round them (by 16, 32 and 64 of 255 over the mean of their eight neighbours, and none of those brighter), glows, haze and the sun ahead (60 dots round it) left out.
 *   node Temp/suns-live/specks.cjs <young | middle | old> [light-years, 1000,100,20]
 */
const { spawnSync } = require('node:child_process'), { stand, W, H } = require('../every-speck/kit.cjs'), [which = 'old', list = '1000,100,20', only] = process.argv.slice(2), ways = list.split(',').map(Number);
if (only === undefined) { const said = ['today', 'new'].map((w) => JSON.parse(spawnSync(process.execPath, [__filename, which, list, w], { encoding: 'utf8', maxBuffer: 1 << 26 }).stdout.match(/SAID (.*)/)[1])); let less = 0;
  ways.forEach((ly, k) => { const [a, b] = said.map((s) => s[k]); if (b.n[0] < a.n[0] || b.light < a.light) less += 1; console.log(`${b.n[0] < a.n[0] || b.light < a.light ? 'RED' : 'green'} ${which} at ${ly} light-years: stars that stand out by 16, 32, 64: today ${a.n.join(', ')}, new ${b.n.join(', ')}; their light together ${a.light}, ${b.light}; the whole picture's mean ${a.mean}, ${b.mean}`); }); process.exit(less === 0 ? 0 : 1); }
const T = stand(which, { on: only === 'new' }), out = []; for (const ly of ways) { T.off(ly); const b = T.shown(), v = new Float32Array(W * H); let mean = 0; for (let i = 0; i < v.length; i += 1) { v[i] = 0.3 * b[i * 4] + 0.5 * b[i * 4 + 1] + 0.2 * b[i * 4 + 2]; mean += v[i]; }
  const n = [0, 0, 0]; let light = 0; for (let y = 1; y < H - 1; y += 1) for (let x = 1; x < W - 1; x += 1) { if (Math.hypot(x - W / 2, y - H / 2) < 60) continue; const i = y * W + x; let s = 0, top = 0; for (let q = -1; q <= 1; q += 1) for (let p = -1; p <= 1; p += 1) if (p || q) { const u = v[i + q * W + p]; s += u; if (u > top) top = u; } const d = v[i] - s / 8; if (v[i] < top || d < 16) continue; n[0] += 1; light += d; if (d >= 32) n[1] += 1; if (d >= 64) n[2] += 1; }
  out.push({ n, light: Math.round(light), mean: (mean / v.length).toFixed(2) }); }
console.log(`SAID ${JSON.stringify(out)}`);
