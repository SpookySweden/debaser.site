// The posts over one place, each in its own way of drawing, one sun: node Temp/one-land/posts.cjs <post,...|all> [--ss 2] [--place place.json] [--name a] [--set '{"country":{"facet":7}}']      into Temp/one-land/out/posts/
const fs = require('node:fs'), path = require('node:path'), W = require('../round-ground/world.cjs'), { need } = require('../round-ground/need.cjs'), { draw } = require('./draw.cjs'), { png } = require('../world-ladder/lib.cjs'), { wayOf, frameAt } = require('../round-ground/hour.cjs');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; }, OUT = path.join(__dirname, 'out', 'posts'), D = Math.PI / 180; fs.mkdirSync(OUT, { recursive: true });
/** Height over the ground, how far down one looks, whether one stands back so that the place is in the middle; and the way of drawing. */
const POSTS = {
  ball: { up: 1.45 * 6371000, pitch: -80, back: false, v: { way: 'ball', woods: false, shadows: false, steeper: 1.6, broad: 4, riverLeast: 40, dark: 0.66, light: 1.16, shelf: 420 } },
  map: { up: 1100000, pitch: -52, back: true, v: { way: 'map', woods: false, shadows: false, steeper: 1.3, broad: 3, riverLeast: 26, lines: 1000, dark: 0.68, light: 1.16, shelf: 320 } },
  air: { up: 220000, pitch: -33, back: true, v: { way: 'map', woods: false, shadows: true, steeper: 1.15, broad: 3, riverLeast: 26, lines: 500, shelf: 260 } },
  country: { up: 16000, pitch: -24, back: true, v: { way: 'country', woods: true, sheet: 22, shadows: true, facet: 9, steps: 6, riverLeast: 26, banks: 1.2, sheets: 7 } },
  weather: { up: 4200, pitch: -20, back: true, v: { way: 'country', woods: true, crowns: 5, shadows: true, facet: 8, steps: 6, riverLeast: 26, banks: 1.4, sheets: 7 } },
  valley: { up: 420, pitch: -13, back: true, v: { way: 'valley', woods: true, crowns: 6, shadows: true, broad: 2.5, steps: 7, riverLeast: 26, banks: 2, sheets: 9 } },
  crowns: { up: 45, pitch: -9, back: false, v: { way: 'valley', woods: true, crowns: 6, shadows: true, broad: 2.5, steps: 8, riverLeast: 26, banks: 3, sheets: 9 } },
};
const SUN = { left: +opt('left', 72), high: +opt('high', 24) };
function view(C, q, name, more = {}) { const p = { ...POSTS[name], ...(more.up ? { up: more.up } : {}), ...(more.pitch ? { pitch: more.pitch } : {}) }, pitch = p.pitch * D, eye = C.eyeAt(q.at, q.height, p.up, q.yaw + (more.turn ?? 0) * D, pitch, more.wide ?? 74, 600, 323, p.back ? p.up / Math.tan(-pitch) : 0), [e, n, u] = frameAt(q.at), w = wayOf(90 - q.yaw / D - SUN.left, SUN.high), sun = [0, 1, 2].map((c) => w[0] * e[c] + w[1] * n[c] + w[2] * u[c]); return { ...p.v, ...more, eye, sun, sunUp: Math.sin(SUN.high * D), name }; }
module.exports = { POSTS, view, SUN };
if (require.main === module) (async () => {
  const C = W.code(), place = opt('place', null), q = place ? JSON.parse(fs.readFileSync(place)) : W.river(), names = args[0] === 'all' ? Object.keys(POSTS) : args[0].split(','), more = JSON.parse(opt('set', '{}')), views = names.map((n) => view(C, q, n, more[n] ?? {})), t = Date.now();
  const list = await need(C, views.map((v) => v.eye), { say: console.log }); W.rest(); console.log(list.length, 'squares', Date.now() - t, 'ms');
  for (const [k, v] of views.entries()) { const t1 = Date.now(), P = await draw({ ...v, ss: +opt('ss', 2) }, W.KEPT); png(path.join(OUT, `${opt('name', 'a')}-${names[k]}.png`), P.px, 600, 323); console.log(names[k], Date.now() - t1, 'ms'); } process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
