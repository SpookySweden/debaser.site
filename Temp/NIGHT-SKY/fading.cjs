// Near-black cells while a galaxy's far stars fade in and out (just after its age moves on), away from its hole.   node Temp/NIGHT-SKY/fading.cjs [picture.png]
const fs = require('node:fs'), path = require('node:path'), M = require('node:module');
const PAGE = (process.env.PAGE ?? '48,20,4').split(',').map(Number);
const at = path.join(__dirname, 'fading-pictures.cjs');
const src = fs.readFileSync(path.join(__dirname, 'pictures.cjs'), 'utf8').replace('const GROUND = rgb(', `const GROUND = E.pixel(${PAGE.join(', ')}); const GROUND_WAS = rgb(`);
const m = new M(at); m.filename = at; m.paths = M._nodeModulePaths(__dirname); m._compile(src, at);
const P = m.exports, C = P.L.of('cyclical/cycle.ts'), S = P.L.of('cyclical/sim.ts');
const p = P.into({ kind: 'spiral', hour: 32, nth: Number(process.env.NTH ?? 0) });
for (let k = 0; k < Number(process.env.ROLLS ?? 6); k += 1) { p.act('wheel-in'); p.skip(12); }
p.skip(40); P.shot(p, true, 40);
S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * 3_600_000 + Math.round((42 / 60) * 600_000);
let [most, kept, then] = [-1, null, 0];
for (let n = 0; n < 16; n += 1) {
  p.skip(4);
  const px = P.shot(p, true, 4);
  // (A hole is a disc: a near-black cell with fewer than three more round it is a speck or a streak.)
  const dark = (i) => { const c = px[i] ?? 0; return c !== 0 && (c & 255) < 8 && ((c >>> 8) & 255) < 8 && ((c >>> 16) & 255) < 8 && Math.max(...PAGE) > 8; };
  let count = 0;
  for (let i = 0; i < px.length; i += 1) if (dark(i) && dark(i - 1) + dark(i + 1) + dark(i - P.W) + dark(i + P.W) < 3) count += 1;
  if (count > most) [most, kept, then] = [count, px.slice(), n];
}
console.log(`page ${PAGE}: near-black specks and streaks, at the most ${most} (step ${then})`);
if (process.argv[2]) P.png(process.argv[2], [kept], 1, 2);
