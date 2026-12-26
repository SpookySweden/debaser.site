// Stills of the country: ROUND_WORLD=temperate:2 node Temp/country/still.cjs '{"five":{"up":5200,"turn":0}}' [--name x] [--sun 278,11]     into Temp/country/out/<name>-<place>-<view>.png
// PLANT='file|||from|||to&&&...': a change put in, in memory. The land each eye needs is made first (kept, so once).
const fs = require('node:fs'), path = require('node:path'), W = require('../round-ground/world.cjs'), { need } = require('../round-ground/need.cjs'), { stage } = require('../round-ground/stage.cjs'), { hour, behind } = require('../round-ground/hour.cjs'), { png } = require('../world-ladder/lib.cjs'), E = require('./eyes.cjs');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const planted = () => (process.env.PLANT ? process.env.PLANT.split('&&&').map((p) => p.split('|||')) : []);
async function stills(views, { name = 'now', sun, plants = [], things = false, say = console.log } = {}) {
  await require('../land-record/ball.cjs').ready(W); const C = W.code(), q = E.spot(), t = Date.now(), H = hour(q.at, { yaw: q.yaw, ...(sun ?? q.sun) }), eyes = Object.fromEntries(Object.entries(views).map(([k, v]) => [k, E.eyeOf(C, v)])), list = await need(C, Object.values(eyes), { say }), S = await stage({ look: H.look, plants }), out = {};
  await S.all(list); if (things) await S.things(); say(list.length, 'squares there', Date.now() - t, 'ms');
  for (const [k, eye] of Object.entries(eyes)) { const sky = behind(eye, q.at, H); let r = await S.picture(eye, { whole: true, sky }); if (things) { for (let n = 0; n < 60; n += 1) await S.picture(eye, { sky, blind: true }); r = await S.picture(eye, { sky }); } /* (near things and their shadows come in over some fifty pictures) */ out[k] = { ...r, eye }; png(path.join(OUT, `${name}-${q.key}-${k}.png`), r.px, eye.w, eye.h); say(name, q.key, k, JSON.stringify(r.told.levels), 'faces', r.told.faces, Date.now() - t, 'ms', r.told.error || ''); }
  if (S.wrong.length) say(S.wrong.slice(0, 4).join('\n').slice(0, 3000)); await S.close(); return out;
}
module.exports = { stills, planted, OUT };
if (require.main === module) { const a = process.argv.slice(2), opt = (n) => { const i = a.indexOf(`--${n}`); return i < 0 ? undefined : a[i + 1]; }, s = opt('sun')?.split(',').map(Number); stills(JSON.parse(a[0]), { name: opt('name'), sun: s && { az: s[0], high: s[1] }, plants: planted(), things: a.includes('--things') }).then(() => process.exit(0), (e) => { console.error(e); process.exit(1); }); }
