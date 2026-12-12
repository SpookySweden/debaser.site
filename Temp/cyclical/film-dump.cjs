// The dive meter, with chosen frames of the steady drive saved as pictures (4x, each its own PNG in Temp/cyclical/dump/).
// Run: node Temp/cyclical/film-dump.cjs 651,652,653 <meter args...>   (the meter's own args after the frame list)
const fs = require('fs');
const path = require('path');
const want = new Set(process.argv[2].split(',').map(Number));
process.argv.splice(2, 1);
const src = path.join(__dirname, '..', '..', 'scripts', 'omega-dive-film.cjs');
let s = fs.readFileSync(src, 'utf8').replace(/\r\n/g, '\n');
const a = "const REPO = path.join(__dirname, '..');";
const b = '    run.shots[rec.i] = run.screen.slice();';
if (s.split(a).length !== 2 || s.split(b).length !== 2) throw new Error('meter changed');
s = s.replace(a, () => `const REPO = ${JSON.stringify(path.join(__dirname, '..', '..'))};`);
s = s.replace(b, () => `${b}
    if (DUMP_WANT.has(rec.i) && run.scenario === 'steady') {
      const k = 4, w = run.env.w, h = run.env.h;
      const out = new Uint32Array(w * k * h * k);
      for (let y = 0; y < h * k; y += 1) for (let x = 0; x < w * k; x += 1) out[y * w * k + x] = (run.screen[Math.floor(y / k) * w + Math.floor(x / k)] & 0xffffff) | 0xff000000;
      fs.mkdirSync(path.join(REPO, 'Temp', 'cyclical', 'dump'), { recursive: true });
      fs.writeFileSync(path.join(REPO, 'Temp', 'cyclical', 'dump', 'f' + rec.i + '.png'), png(w * k, h * k, out));
    }`);
s = s.replace('main();', () => '');
global.DUMP_WANT = want;
const tmp = path.join(__dirname, 'film-dump-meter.cjs');
fs.writeFileSync(tmp, s.replace(/^#!.*\n/, '') + '\nmain();\n');
require(tmp);
