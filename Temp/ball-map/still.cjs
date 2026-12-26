// Stills of the ball and the map: node Temp/ball-map/still.cjs [ball,map,...] [--was] [--name x]   into Temp/ball-map/out/<name>-<view>.png. `--was`: the same eyes with the line's own drawing (no node is map).
// PLANT='paper.ts|||from|||to&&&...' puts a change in, in memory. Views: eyes.cjs; `far`: the ball from its other side.
const fs = require('node:fs'), path = require('node:path'), W = require('../round-ground/world.cjs'), { need } = require('../round-ground/need.cjs'), { stage } = require('../round-ground/stage.cjs'), { hour, behind } = require('../round-ground/hour.cjs'), { png } = require('../world-ladder/lib.cjs'), E = require('./eyes.cjs');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const WAS = [['round.ts', 'return n.l <= COUNTRY.levels && (n.l < 2 || far * eye.cell >= COUNTRY.to) && (this.choice.skinOf(n)?.map ?? -1) >= 0 && (!COUNTRY_ON || far * eye.cell >= COUNTRY.from || this.told_[this.choice.skinOf(n)?.map ?? 0] === 1);', 'void n; void far; void eye; return false;'], ['round.ts', 'if (S.paper !== undefined && S.l < 2) {', 'if (false) {'], ['round.ts', 'if (S.paper === undefined || S.l > 1) {', 'if (true) {']];
const planted = () => (process.env.PLANT ? process.env.PLANT.split('&&&').map((p) => p.split('|||')) : []);
async function stills(names, { was = false, name = was ? 'was' : 'now', plants = [], say = console.log } = {}) {
  const C = W.code(), q = W.river(), all = E.all(C, q), t = Date.now(), list = await need(C, names.map((n) => all[n])), H = hour(q.at, { yaw: q.yaw, az: 330, high: 38 }), S = await stage({ look: H.look, plants: [...plants, ...(was ? WAS : [])] }), out = {};
  await S.all(list); for (const n of names) { const r = await S.picture(all[n], { whole: true, sky: behind(all[n], E.at(q, n), H) }); out[n] = r.px; png(path.join(OUT, `${name}-${n}.png`), r.px, 600, 323); say(name, n, JSON.stringify(r.told.levels), 'faces', r.told.faces, Date.now() - t, 'ms', r.told.error || ''); }
  if (S.wrong.length) console.log(S.wrong.slice(0, 4).join('\n')); await S.close(); return out;
}
module.exports = { stills, OUT, WAS, planted };
if (require.main === module) { const a = process.argv.slice(2), k = a.indexOf('--name'); stills((a[0]?.startsWith('--') ? null : a[0]?.split(',')) ?? Object.keys(E.UPS), { was: a.includes('--was'), name: k < 0 ? undefined : a[k + 1], plants: planted() }).then(() => process.exit(0), (e) => { console.error(e); process.exit(1); }); }
