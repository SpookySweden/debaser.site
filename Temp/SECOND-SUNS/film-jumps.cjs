/* Does a film jump? How much its sky and its land change from picture to picture; the worst ones, and a sheet of those with the picture before.
     node Temp/SECOND-SUNS/film-jumps.cjs <film.mp4> <sheet.png>      (needs ffmpeg) */
'use strict';
const { spawnSync } = require('node:child_process'), [film, sheet] = process.argv.slice(2), [W, H] = [150, 81], F = W * H * 3;
const b = spawnSync('ffmpeg', ['-loglevel', 'error', '-i', film, '-vf', `scale=${W}:${H}:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1e9 }).stdout, n = b.length / F, d = [];
for (let k = 1; k < n; k += 1) { let [sky, land] = [0, 0]; for (let i = 0; i < F; i += 1) { const v = Math.abs(b[k * F + i] - b[(k - 1) * F + i]); if (i < F * 0.45) sky += v; else land += v; } d.push([k, sky / (F * 0.45), land / (F * 0.55)]); }
const by = (j) => [...d].sort((x, y) => y[j] - x[j]), mid = (j) => by(j)[d.length >> 1][j].toFixed(2);
console.log(`JUMPS ${n} pictures; from one to the next, of 255: sky ${mid(1)}, land ${mid(2)} in the middle`);
for (const j of [1, 2]) console.log('JUMPS', j === 1 ? 'sky ' : 'land', by(j).slice(0, 10).map((x) => `${x[0]}: ${x[j].toFixed(1)}`).join('  '));
const worst = [...new Set([by(1)[0][0], by(1)[1][0], by(2)[0][0], by(2)[1][0]])].flatMap((k) => [k - 1, k]);
spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', film, '-vf', `select='${worst.map((k) => `eq(n\\,${k})`).join('+')}',scale=600:-1:flags=neighbor,tile=2x4`, '-fps_mode', 'passthrough', '-frames:v', '1', sheet]);
console.log('JUMPS sheet', worst.join(' '));
