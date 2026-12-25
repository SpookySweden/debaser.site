// LAND LOOKS: the bank by round-ground's own near drawer, on the target's land and under the target's sun.
//   node Temp/round-ground/things.cjs && node Temp/land-looks/bank.cjs [--name b1] [--eyes 1.7:0:-5,1.7:40:-5,24:0:-14] [--left 60] [--high 15] [--heat 0.4]      into Temp/one-land/out/posts/
// An eye: metres up : degrees to the left of up the river : degrees down.
const fs = require('node:fs'), path = require('node:path'), Module = require('node:module');
// (GitHub's computers have Chrome but not the `playwright` package: the core of it does the same.)
const old = Module._load;
Module._load = function load(name, ...rest) {
  if (name !== 'playwright') return old.call(this, name, ...rest);
  try { return old.call(this, name, ...rest); } catch { const core = old.call(this, 'playwright-core', ...rest); return { chromium: { launch: (o) => core.chromium.launch({ ...o, channel: 'chrome' }) } }; }
};
const W = require('../round-ground/world.cjs'), { need } = require('../round-ground/need.cjs'), { stage } = require('../round-ground/stage.cjs'), { hour, behind } = require('../round-ground/hour.cjs'), { png } = require('../world-ladder/lib.cjs');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; }, D = Math.PI / 180, OUT = path.join(__dirname, '..', 'one-land', 'out', 'posts');
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1), 's', ...a), C = W.code(), q = W.river();
  const eyes = opt('eyes', '1.7:0:-5,1.7:45:-5,1.7:-45:-5,24:0:-12').split(',').map((s) => { const [up, turn, pitch] = s.split(':').map(Number); return { up, turn, eye: C.eyeAt(q.at, q.height, up, q.yaw + turn * D, pitch * D, 74, 600, 323, 0) }; });
  const H = hour(q.at, { yaw: q.yaw, az: 90 - q.yaw / D - Number(opt('left', 60)), high: Number(opt('high', 15)), heat: Number(opt('heat', 0.4)), thick: Number(opt('thick', 0.8)) });
  const list = await need(C, eyes.map((e) => e.eye), { say }); say(list.length, 'squares');
  const S = await stage({ look: H.look }); await S.all(list); await S.things(); say('the stage stands');
  for (const { up, turn, eye } of eyes) { const r = await S.picture(eye, { whole: true, sky: behind(eye, q.at, H) }), f = `${opt('name', 'b1')}-bank-${up}-${turn}.png`; png(path.join(OUT, f), r.px, 600, 323); say(f, 'error', r.told.error, S.wrong.slice(0, 2).join(' | ')); }
  await S.close();
})().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
