// The five heights over one river: node Temp/round-ground/five.cjs [--only 400000,4000] [--name x]      into out/
const path = require('node:path'), W = require('./world.cjs'), { stage } = require('./stage.cjs'), { hour, behind } = require('./hour.cjs'), { png } = require('../world-ladder/lib.cjs');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; }, D = Math.PI / 180;
/** Height, how far down one looks, how far back one stands: as the bench's journey.cjs has them. */
const VIEWS = { 400000: [-58, true], 40000: [-48, true], 4000: [-33, true], 160: [-20, false], 1.7: [-5, false] };
const eyeOf = (C, q, up, w = 600, h = 323) => { const [pitch, back] = VIEWS[up]; return C.eyeAt(q.at, q.height, up, q.yaw, pitch * D, 74, w, h, back ? up / Math.tan(-pitch * D) : 0); };
module.exports = { VIEWS, eyeOf };
if (require.main === module) (async () => { const C = W.code(), q = W.river(), H = hour(q.at, { yaw: q.yaw, az: +opt('az', 215), high: +opt('high', 34) }), S = await stage({ look: H.look, knobs: JSON.parse(opt('knobs', '{}')) });
  for (const up of opt('only', '400000,40000,4000,160,1.7').split(',').map(Number)) { const t = Date.now(), eye = eyeOf(C, q, up), sky = behind(eye, q.at, H), r = await S.picture(eye, { whole: true, sky }), c = await S.picture(eye, { count: true }); let looks = 0; for (let k = 0; k < c.px.length; k += 3) looks += c.px[k]; png(path.join(W.OUT, `${opt('name', 'five')}-${up}.png`), r.px, 600, 323); console.log(up, JSON.stringify(r.told), 'looks', looks, Date.now() - t, 'ms'); if (S.wrong.length) { console.log(S.wrong.slice(0, 5).join('\n')); break; } }
  await S.close(); })();
