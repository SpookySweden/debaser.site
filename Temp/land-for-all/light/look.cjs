// Stills under chosen lights: node look.cjs [--name n] [--lights 60,32,red] [--views space,bank]      into ../out/<name>-<light>-<view>.png
const B = require('./bench.cjs'), opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const up = (high, morning) => B.sunAt(B.when(high, morning));
/** The nine. A moon stands in no night here but in `moon`: starlight alone must do. */
const LIGHTS = { 15: () => B.hourOf(up(15)), '-12': () => B.hourOf(up(-12)), 3: () => B.hourOf(up(3)), am3: () => B.hourOf(up(3, true)), ...Object.fromEntries([60, 32, 11, 4, 0, -4, -30].map((h) => [String(h), () => B.hourOf(up(h))])), red: () => B.hourOf(up(32), { heat: 0.05 }), two: () => B.hourOf(up(32), { two: { way: up(6, true), heat: 0.08, ink: B.ENGINE.pixel(255, 150, 90), lit: 0.75 } }),
  moon: () => B.hourOf(up(-30), { nights: [{ way: up(40, true), ink: B.ENGINE.pixel(178, 198, 238), strength: 0.8 }] }), 8: () => B.hourOf(up(8)), 6: () => B.hourOf(up(6)), 2: () => B.hourOf(up(2)), 1: () => B.hourOf(up(1)), '-8': () => B.hourOf(up(-8)), am4: () => B.hourOf(up(4, true)), am1: () => B.hourOf(up(1, true)), twoset: () => B.hourOf(up(-12), { two: { way: up(14, true), heat: 0.08, ink: B.ENGINE.pixel(255, 150, 90), lit: 0.75 } }) };
module.exports = { LIGHTS };
if (require.main === module) (async () => {
  const name = opt('name', 'now'), lights = opt('lights', '60,32,11,4,0,-4,-30,red,two').split(','), views = opt('views', Object.keys(B.HEIGHTS).join()).split(','), t0 = Date.now(); let S = null;
  for (const l of lights) { const H = LIGHTS[l](), first = B.lookAt(H, B.eyeOf(1.7)); if (S === null) S = await B.open({ look: first }); await S.look(first); await S.page.evaluate(() => round.lost());
    for (const v of views) { const eye = B.eyeOf(B.HEIGHTS[v] ?? +v); await S.look(B.lookAt(H, eye)); const r = await S.picture(eye, { whole: true, sky: B.skyOf(H, eye) }); let sum = 0; for (let k = 0; k < r.px.length; k += 3) sum += 0.3 * r.px[k] + 0.59 * r.px[k + 1] + 0.11 * r.px[k + 2]; B.png(`${B.OUT}/${name}-${l}-${v}.png`, r.px, 600, 323); console.log(l, v, 'mean', ((3 * sum) / r.px.length).toFixed(1), ((Date.now() - t0) / 1000).toFixed(0), 's', S.wrong.slice(0, 2).join(' ')); if (S.wrong.length) process.exit(1); } }
  await S.close(); process.exit(0); })().catch((e) => { console.error(e); process.exit(1); });
