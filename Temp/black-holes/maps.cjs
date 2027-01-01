// The whole map at some minutes, today above and new below. node Temp/black-holes/maps.cjs <out> <universe> <minute> [...]
'use strict';
const { page, png, w, h } = require('./kit.cjs');
const [out, N, ...minutes] = process.argv.slice(2);
const pages = [false, true].map((on) => page(on, Number(N), Number(minutes[0]) - 0.02));
for (const M of minutes.map(Number)) {
  const sheet = new Uint32Array(w * (h * 2 + 4)).fill(0xff505050);
  pages.forEach((one, n) => {
    for (let k = 12; k >= 0; k -= 1) one.go(M - k / 1800, null);
    for (let i = 0; i < w * h; i += 1) sheet[n * w * (h + 4) + i] = one.px[i] || one.ground;
  });
  png(`${out}/map-${N}-${M}.png`, sheet, w, h * 2 + 4, 2);
}
