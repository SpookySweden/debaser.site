// LAND LOOKS: THE COUNTRY, tried until one picture is right. The target's own drawer (Temp/one-land/draw2.cjs) with three things changed for the trial: how tall the land stands, how light the woods are, how many rivers.
//   node Temp/land-looks/country.cjs '<{"name":{"at":[x,y],"yaw":80,"up":9000,"pitch":-13,"tall":3, ...}}>' [--place town] [--run k2] [--ss 2]      into Temp/one-land/out/posts/
// The record must stand (Temp/one-land/go.cjs makes it).
const fs = require('node:fs'), path = require('node:path'), ONE = path.join(__dirname, '..', 'one-land'), args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; }, D = Math.PI / 180, R = 6371000, OUT = path.join(ONE, 'out', 'posts');
// (The drawer's workers load it by its own file, so the trial's inks are put into a copy beside it.)
const INKS = JSON.parse(opt('inks', '{"BROAD":[66,116,62],"NEEDLE":[42,92,76],"BROADFAR":[66,116,62],"NEEDLEFAR":[42,92,76]}')), COPY = path.join(ONE, 'draw-country.cjs'); let text = fs.readFileSync(path.join(ONE, 'draw2.cjs'), 'utf8');
for (const [k, c] of Object.entries(INKS)) { const r = new RegExp(`\\b${k}: \\[[^\\]]*\\]`); if (!r.test(text)) throw new Error(`no ink called ${k}`); text = text.replace(r, `${k}: [${c.join(', ')}]`); }
// THE LONG-SHADOW PAPER (the bar for this view): shade is an ink of its own, the ground's half gone over to a deep blue; a face to the sun goes warm; what lies there is read `calm` times as broad, so the picture falls into few large pieces.
const CALM = Number(opt('calm', 3.5)), once = (a, b) => { if (text.split(a).length !== 2) throw new Error(`not once in the drawer: ${a.slice(0, 60)}`); text = text.replace(a, () => b); };
once('out.r = ink[0] * mul[0] * nk; out.g = ink[1] * mul[1] * nk; out.b = ink[2] * mul[2] * (0.14 + 0.86 * smooth(-0.03, 0.1, day));', 'const tone = wet ? (over ? [0.66, 0.68, 0.8].map((m, c) => ink[c] * m) : ink) : li === 0 ? [46, 50, 86].map((m, c) => 0.5 * m + 0.31 * ink[c]) : li === 2 ? [255, 214, 160].map((m, c) => 0.2 * m + 0.96 * ink[c]) : ink; out.r = tone[0]; out.g = tone[1]; out.b = tone[2];');
once('Math.max(mpx * 0.9, 1.6)); let best = 0, lead = -1;', `Math.max(mpx * ${CALM}, 1.6)); let best = 0, lead = -1;`); once('(fray(X, Y, w, Math.max(mpx * 2.5, 1), 500 + t * 13) - 0.5) * 0.3', `(fray(X, Y, w * 2, Math.max(mpx * 5, 1), 500 + t * 13) - 0.5) * 0.24`);
// CALM GROUND, SMALL WOODS: the ground's kind is read broad, a wood by itself and fine: it lies on the ground as a speck, and by it one sees how large the land is.
if (args.includes('--specks')) once('if (v > lead) { lead = v; best = t; } } return kindOf[best]; }', 'if (v > lead) { lead = v; best = t; } } const ground = kindOf[best]; if (ground === K.BROAD || ground === K.NEEDLE) return ground; land.shares(x, y, z, Math.max(mpx * 0.8, 1.6)); let wood = 0, most = 0, which = ground; for (let t = 0; t < S.length; t += 1) if (kindOf[t] === K.BROAD || kindOf[t] === K.NEEDLE) { wood += S[t]; if (S[t] > most) { most = S[t]; which = kindOf[t]; } } return wood > 0.5 ? which : ground; }');
fs.writeFileSync(COPY, text);
const PLAN = require('../one-land/plan.cjs'), { view, placeOf } = require('../one-land/posts2.cjs'), { draw } = require(COPY), W = require('../round-ground/world.cjs'), { png } = require('../world-ladder/lib.cjs');
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const dir = path.join(__dirname, '..', 'paper-fits', 'out', opt('place', 'town')), land = PLAN.open(dir), C = W.code(), q = placeOf(land); q.sun = opt('sun', '28,10').split(',').map(Number);
  for (const [name, S] of Object.entries(JSON.parse(args[0]))) {
    // THE PRINT HAND (three lights, no law of air): the paper map's own, carried down to the country. The land stands `tall` times its height, and the sun as much higher that every shadow falls where it truly falls.
    const T = S.tall ?? 3.5, high = Math.atan(T * Math.tan(q.sun[1] * D)) / D, t = Date.now(), v = view(C, land, { ...q, yaw: S.yaw * D, sun: [q.sun[0], high] }, 'country', { peak: false, back: 0, up: S.up, pitch: S.pitch, wide: S.wide ?? 74, shift: S.at, v: { law: null, way: 'print', riverLeast: 90, tidy: args.includes('--specks') ? 7 : 60, broad: 6, veil: 0, shadows: true, shelf: 260, ...(S.v ?? {}) } });
    // HOW TALL: the land so many times its height, the eye as far over it as before.
    { const E = v.eye.at, l = Math.hypot(...E), u = E.map((c) => c / l), g = Math.max(0, land.height(u[0], u[1], u[2], 100)); v.eye = { ...v.eye, tall: T, at: u.map((c) => c * (R + g * T + S.up)) }; }
    const P0 = v.eye, w = P0.w, h = P0.h, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((c) => (c + 0.5) / 16), unit = (a) => { const l = Math.hypot(...a); return a.map((c) => c / l); }, up = unit(P0.at), far = S.clear ?? 130000;
    const P = await draw({ ...v, ss: Number(opt('ss', 2)) }, dir, 4);
    // AIR: far land paler and bluer, evenly, never in dots; the SKY from pale at the rim to deep over one, in steps with a dither.
    const hE = Math.hypot(...P0.at) - R, dip = Math.acos(R / (R + Math.max(1, hE))); for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const k = (y * w + x) * 3, a = (x + 0.5 - w / 2) * P0.cell, b = (y + 0.5 - h / 2) * P0.cell, d = unit([0, 1, 2].map((c) => P0.ahead[c] + a * P0.right[c] + b * P0.down[c])), e = Math.asin(d.reduce((s, c, i) => s + c * up[i], 0)) + dip;
      if (P.Ks[y * w + x] < 0) { const s = Math.min(1, Math.max(0, e / 0.5)) ** 0.62, n = Math.min(1, Math.floor(s * 12 + B[(y & 3) * 4 + (x & 3)]) / 12), lo = [186, 206, 234], hi = [62, 82, 136]; for (let c = 0; c < 3; c += 1) P.px[k + c] = lo[c] + (hi[c] - lo[c]) * n; }
      else { const m = 0.82 * (1 - Math.exp(-((P.Ds[y * w + x] / far) ** 1.35))), A = [168, 192, 226]; for (let c = 0; c < 3; c += 1) P.px[k + c] = P.px[k + c] + (A[c] - P.px[k + c]) * m; } }
    png(path.join(OUT, `${opt('run', 'k2')}-${name}.png`), P.px, v.eye.w, v.eye.h); console.log(name, 'tall', v.eye.tall, 'the eye', Math.round(Math.hypot(...v.eye.at) - R), 'm', Date.now() - t, 'ms');
  } process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
