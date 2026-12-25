// LAND LOOKS: THE COUNTRY, tried until one picture is right. The target's own drawer (Temp/one-land/draw2.cjs) with three things changed for the trial: how tall the land stands, how light the woods are, how many rivers.
//   node Temp/land-looks/country.cjs '<{"name":{"at":[x,y],"yaw":80,"up":9000,"pitch":-13,"tall":3, ...}}>' [--place town] [--run k2] [--ss 2]      into Temp/one-land/out/posts/
// The record must stand (Temp/one-land/go.cjs makes it).
const fs = require('node:fs'), path = require('node:path'), ONE = path.join(__dirname, '..', 'one-land'), args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; }, D = Math.PI / 180, R = 6371000, OUT = path.join(ONE, 'out', 'posts');
// (The drawer's workers load it by its own file, so the trial's inks are put into a copy beside it.)
const INKS = JSON.parse(opt('inks', '{"BROAD":[66,116,62],"NEEDLE":[42,92,76],"BROADFAR":[66,116,62],"NEEDLEFAR":[42,92,76]}')), COPY = path.join(ONE, 'draw-country.cjs'); let text = fs.readFileSync(path.join(ONE, 'draw2.cjs'), 'utf8');
for (const [k, c] of Object.entries(INKS)) { const r = new RegExp(`\\b${k}: \\[[^\\]]*\\]`); if (!r.test(text)) throw new Error(`no ink called ${k}`); text = text.replace(r, `${k}: [${c.join(', ')}]`); } fs.writeFileSync(COPY, text);
const PLAN = require('../one-land/plan.cjs'), { view, placeOf } = require('../one-land/posts2.cjs'), { draw } = require(COPY), W = require('../round-ground/world.cjs'), { png } = require('../world-ladder/lib.cjs');
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const dir = path.join(__dirname, '..', 'paper-fits', 'out', opt('place', 'town')), land = PLAN.open(dir), C = W.code(), q = placeOf(land); q.sun = opt('sun', '28,10').split(',').map(Number);
  for (const [name, S] of Object.entries(JSON.parse(args[0]))) {
    const t = Date.now(), v = view(C, land, { ...q, yaw: S.yaw * D }, 'country', { peak: false, back: 0, up: S.up, pitch: S.pitch, shift: S.at, v: { riverLeast: 60, levelTo: 0.05, steeper: 1, ...(S.v ?? {}) } });
    // HOW TALL: the land so many times its height, the eye as far over it as before.
    if (S.tall) { const E = v.eye.at, l = Math.hypot(...E), u = E.map((c) => c / l), g = Math.max(0, land.height(u[0], u[1], u[2], 100)); v.eye = { ...v.eye, tall: S.tall, at: u.map((c) => c * (R + g * S.tall + S.up)) }; }
    const P = await draw({ ...v, ss: Number(opt('ss', 2)) }, dir, 4); png(path.join(OUT, `${opt('run', 'k2')}-${name}.png`), P.px, v.eye.w, v.eye.h); console.log(name, 'tall', v.eye.tall, 'the eye', Math.round(Math.hypot(...v.eye.at) - R), 'm', Date.now() - t, 'ms');
  } process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
