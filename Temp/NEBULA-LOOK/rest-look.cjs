/*
 * THE PAGE AT REST, WITH ITS STARS (near lane, round 6): one cloud, four stops on the way in, the wheel let go. Rows: today's page after 5.4 s; the new page after 1.4 s; the new page after 5.4 s; the truth (the gas alone: it never has stars).
 *   node Temp/NEBULA-LOOK/rest-look.cjs <out folder> galaxy=2 at=0.6,0.52,0.46,0.43
 * Told: stars (single cells well over their neighbours) where the truth is black, today's page and the new one; and how sharp each is (mean step from one cell to the next, where the truth has gas).
 */
const fs = require('node:fs'), path = require('node:path'), v8 = require('node:v8'), { execFileSync } = require('node:child_process');
const { ride, truthOf } = require('../nebula-near/ride.cjs'), { png } = require('../NEBULAE/png.cjs');
const [out, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((a) => a.split('='))), [W, H] = [600, 323], g = opt.galaxy ?? '0', want = (opt.at ?? '0.6,0.52,0.46,0.43').split(',').map(Number);
const file = (q) => path.join(out, `rest-${g}-${q}.v8`), light = (q) => 0.3 * (q & 255) + 0.59 * ((q >>> 8) & 255) + 0.11 * ((q >>> 16) & 255);
fs.mkdirSync(out, { recursive: true });
if (opt.one !== undefined) {
  const got = [];
  ride({ told: '0', galaxy: g, stop: 0.01, past: 999, rolls: 40, thin: 5, size: `${W}x${H}`, met: opt.one === 'new' ? 'near,inside' : '' }, (p, i) => {
    if (got.length >= want.length || i.off > want[got.length]) return;
    const take = () => Uint32Array.from(p.px, (q) => (((q & 0xffffff) === 0 ? p.env.ground : q) | 0xff000000) >>> 0), first = take();
    for (let k = 0; k < 240; k += 1) p.frame();
    const last = take();
    got.push({ off: i.off, now: p.info(i.n).off, first, last, truth: opt.one === 'new' ? truthOf(p) : null, ground: p.env.ground });
    console.log(`${opt.one} ${i.n}: ${i.off.toFixed(3)}, after four seconds ${got.at(-1).now.toFixed(3)}`);
  });
  fs.writeFileSync(file(opt.one), v8.serialize(got));
  process.exit(0);
}
for (const one of ['today', 'new']) execFileSync(process.execPath, [__filename, ...process.argv.slice(2), `one=${one}`], { stdio: 'inherit' });
const [today, now] = ['today', 'new'].map((q) => v8.deserialize(fs.readFileSync(file(q)))), n = Math.min(today.length, now.length);
function told(px, truth) {
  let [stars, black, step, gas] = [0, 0, 0, 0];
  for (let y = 3; y < H - 3; y += 1) for (let x = 3; x < W - 3; x += 1) {
    const at = y * W + x;
    let t = 0;
    for (let b = -3; b <= 3; b += 3) for (let a = -3; a <= 3; a += 3) t = Math.max(t, light(truth[at + b * W + a]));
    if (t < 14) { black += 1; let m = 0; for (const o of [-1, 1, -W, W, -W - 1, -W + 1, W - 1, W + 1]) m += light(px[at + o]) / 8; if (light(px[at]) - m > 25) stars += 1; }
    else if (light(truth[at]) > 20) { gas += 1; step += Math.abs(light(px[at]) - light(px[at + 1])); }
  }
  return `stars ${stars} in ${((100 * black) / W / H).toFixed(0)}% black, step ${(step / Math.max(1, gas)).toFixed(2)}`;
}
for (let k = 0; k < n; k += 1) console.log(`REST cloud ${g} at ${now[k].off.toFixed(2)} (today ${today[k].off.toFixed(2)}): today ${told(today[k].last, now[k].truth)} | new 1.4 s ${told(now[k].first, now[k].truth)} | new 5.4 s ${told(now[k].last, now[k].truth)} | truth ${told(now[k].truth, now[k].truth)}`);
png(path.join(out, `rest-${g}.png`), [...today.slice(0, n).map((q) => q.last), ...now.slice(0, n).map((q) => q.first), ...now.slice(0, n).map((q) => q.last), ...now.slice(0, n).map((q) => q.truth)], n, W, H, 1, now[0].ground);
for (const q of ['today', 'new']) fs.unlinkSync(file(q));
