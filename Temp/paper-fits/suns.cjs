// PAPER FITS: WHAT LIVES HAS THE COLOUR ITS SUN GIVES IT (Luke, 2026-12-23, of leaves nearly black under a red sun: "is dark makes sense"; the law: LIVING GROUND's INKS.md).
// The ink goes by the KIND and the world's sun, made once for the world; never by which kind is commonest (a savanna would flip between two suns a hair apart).
// Three rules hold the table together, whatever the sun:
//   1 WOODS a clear step under grass, needle a step under broadleaf.
//   2 WATER last, always blue, where it stands farthest from every living ground: at least 1.6. (Where the gap between grass and woods is wide enough it lies in it; so the gap is made 1.6 twice over.)
//   3 What is NOT alive steps out of the way: rock is never as dark as what lives under a red sun, nor crust as pale as the grass of a hot one.
//   node Temp/paper-fits/suns.cjs   the table, measured under a hundred suns
const { INKS, SHADOW, at, light, ratio } = require('./inks.cjs'); const { waterFor } = require('./water.cjs');
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; const un = (v) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)));
const REDDEST = 0.05, STEP = 1.66, LIVING = ['GRASS', 'BROADLEAF', 'NEEDLE', 'MOSS', 'MARSH', 'STRAW'];
/** The sun's heat; how light grass is; and the hues: grass, broadleaf, needle, moss, marsh, dry grass (their lightness comes from the ladder). */
const SUNS = [
  [0.05, 0.054, [96, 57, 67], [75, 38, 54], [53, 40, 74], [92, 80, 90], [74, 50, 46], [102, 74, 62]], // near black, with a breath (no more) of wine and violet
  [0.12, 0.215, [146, 130, 40], [100, 82, 30], [66, 64, 40], [142, 132, 86], [112, 92, 26], [176, 134, 62]], // olive and bronze; rust lies between it and the red (woods as brown as the earth itself looked like bare earth)
  [0.2, 0.27, [134, 146, 54], [88, 98, 42], [50, 70, 52], [142, 138, 100], [104, 100, 38], [176, 152, 74]],
  [0.3, 0.285, [112, 158, 66], [50, 110, 52], [28, 70, 68], [140, 142, 112], [100, 108, 42], [172, 158, 80]], // ours, to 0.5: as he likes it
  [0.5, 0.285, [112, 158, 66], [50, 110, 52], [28, 70, 68], [140, 142, 112], [100, 108, 42], [172, 158, 80]],
  [0.75, 0.44, [178, 192, 82], [104, 132, 48], [54, 96, 70], [174, 172, 124], [140, 134, 46], [206, 186, 100]], // pale yellow-green
  [1, 0.5, [204, 200, 88], [130, 142, 52], [70, 104, 78], [188, 182, 134], [156, 142, 50], [214, 190, 104]],
];
const blend = (a, b, t) => a.map((v, i) => un(lin(v) + (lin(b[i]) - lin(v)) * t));
/** Fresh water's lightness: at least 1.6 from all that lives, and then as far from crust too as it can be. */
function freshFor(live, crust) { const r = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); let best = -1, top = 0; for (let y = 0.06; y <= 0.36; y += 0.0025) { const m = Math.min(...live.map((l) => r(y, l))); const q = m < 1.605 ? 0 : Math.min(m, r(y, crust)); if (q > top) { top = q; best = y; } } return best > 0 ? best : waterFor(live, 0.06, 0.36)[0]; }
/** Every ink of a world whose sun has this heat (0 the reddest, 1 the bluest). */
function under(heat) {
  const h = Math.min(1, Math.max(REDDEST, heat)); let n = 1; while (n < SUNS.length - 1 && h > SUNS[n][0]) n += 1; const A = SUNS[n - 1], B = SUNS[n], t = (h - A[0]) / (B[0] - A[0]);
  const y = A[1] + (B[1] - A[1]) * t, hue = (k) => blend(A[k], B[k], t); const o = { ...INKS };
  const woods = Math.max(0.02, (y + 0.05) / (STEP * STEP) - 0.05), needle = Math.max(0.004, (woods + 0.05) / 1.5 - 0.05);
  o.GRASS = at(hue(2), y); o.BROADLEAF = at(hue(3), woods); o.NEEDLE = at(hue(4), needle); o.MOSS = at(hue(5), y); o.MARSH = at(hue(6), woods); o.STRAW = at(hue(7), Math.max(y, Math.min(0.46, (y + 0.05) * 1.1 - 0.05)));
  const w = freshFor(LIVING.map((k) => light(o[k])), light(INKS.CRUST)); o.WATER = at(INKS.WATER, w);
  const off = (ink, from, by, up) => { const a = light(ink), g = light(from); return (Math.max(a, g) + 0.05) / (Math.min(a, g) + 0.05) >= by ? ink : at(ink, up ? (g + 0.05) * by - 0.05 : (g + 0.05) / by - 0.05); };
  if (h < 0.3) o.ROCK = off(INKS.ROCK, o.GRASS, 1.6, y < 0.16); if (y > 0.3) o.CRUST = at(INKS.CRUST, Math.min(light(INKS.CRUST), (y + 0.05) / 1.5 - 0.05));
  return o;
}
const LIGHT = require('./light.cjs'); const inkOf = (c, y) => LIGHT.rgb(LIGHT.setY(c, y)); const l3 = (c) => c.map(lin);
/** Near our own sun a colour is today's to the bit; away from it, wholly the law's. */
const ours = (heat) => Math.exp(-(((heat - LIGHT.OURS) / 0.15) ** 2)); const today = (made, atOurs, ink, heat) => { const k = ours(heat), a = l3(ink), n = (c) => { const m = Math.max(...c); return c.map((v) => v / m); }; const A = n(a), O = n(atOurs); return made.map((v, i) => v * (A[i] / O[i]) ** k); };
/**
 * EVERYTHING LIT BY THAT SUN (light.cjs). What lives keeps its ink by its sun (above: a leaf's colour as it is seen under it). What is not alive is its own colour times the light. Water is chosen last:
 * the hue of the sky it mirrors with a little of its own depth, and THE DARKEST lightness that stands 1.6 from everything living, never under 0.022.
 */
function lit4(heat) {
  const h = Math.min(1, Math.max(0, heat)), o = under(h), y = light(o.GRASS); for (const k of ['SOIL', 'SNOW', 'ICE', 'SAND', 'SALT']) o[k] = LIGHT.tint(INKS0[k], h); /* (Rock and crust step out of the way of what lives evenly, not at one sun: rock a little paler under the reddest, crust darker as hot grass grows pale.) */ const S1 = LIGHT.smooth; o.ROCK = at(LIGHT.tint(INKS0.ROCK, h), light(INKS0.ROCK) + 0.03 * (1 - S1(0.05, 0.11, h))); { const c = light(INKS0.CRUST), k = S1(0.5, 0.66, h); o.CRUST = at(LIGHT.tint(INKS0.CRUST, h), c + (Math.min(c, (y + 0.05) / 1.5 - 0.05) - c) * k); }
  // (In a coloured light hue says less, so lightness says more: sand a clear step under snow.)
  const most = (light(o.SNOW) + 0.05) / (1.08 + 0.2 * (1 - ours(h))) - 0.05; if (light(o.SAND) > most) o.SAND = at(o.SAND, most);
  const r = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); const live = LIVING.map((k) => light(o[k])); let w = -1; for (let v = 0.022; v <= 0.36; v += 0.001) if (live.every((l) => r(v, l) >= 1.63)) { w = v; break; } if (w < 0) w = freshFor(live, light(o.CRUST));
  const hue = (g) => LIGHT.waterHue(g).map((v) => v ** (1.25 + 0.75 * (1 - LIGHT.smooth(0, 0.16, g)))), W = hue(h), W0 = hue(LIGHT.OURS), dim = LIGHT.brightOf(h); const as = (k, v) => inkOf(today(W, W0, INKS0[k], h), v); o.WATER = as('WATER', w);
  /* (Under a red sun the open sea is plainly WINE: with its hue so near the land's own browns it read as land from orbit. Its lightness stays.) */ const wine = 1 - LIGHT.smooth(0.03, 0.13, h), deep = (k, v) => inkOf(today(W, W0, INKS0[k], h).map((c, i) => c * [1, 1 - 0.5 * wine, 1 - 0.08 * wine][i]), v); o.SEA = deep('SEA', light(INKS0.SEA) * dim ** 1.5); o.DEEP = deep('DEEP', light(INKS0.DEEP) * dim ** 1.5);
  const thin = (g) => { const s = LIGHT.tint(INKS0.SAND, g).map(lin), k = LIGHT.skyUnder(LIGHT.TODAY.low, g, 0.6), m = Math.max(...s), n = Math.max(...k); return s.map((v, i) => 0.35 * (v / m) * [0.5, 0.85, 1][i] + 0.65 * (k[i] / n)); }; o.SHALLOW = inkOf(today(thin(h), thin(LIGHT.OURS), INKS0.SHALLOW, h), light(INKS0.SHALLOW) * (h < LIGHT.OURS ? dim ** 1.6 : 1 - 0.14 * S1(0.48, 0.66, h)));
  // How much of the sky a water seen flat may take (0 to 0.5): as much as leaves it 1.5 from everything living.
  const low = LIGHT.skyUnder(LIGHT.TODAY.low, h, 1), wl = l3(o.WATER); let sheen = 0; for (let v = 0.02; v <= 0.5; v += 0.02) { const m = LIGHT.Y(wl.map((c, i) => c + (low[i] - c) * v)); if (live.every((l) => r(m, l) >= 1.5)) sheen = v; else break; } o.SHEEN = sheen;
  return o;
}
const INKS0 = JSON.parse(JSON.stringify(INKS));
/** Sets the one table all the drawing reads. `law`: all of it lit by that sun, not the leaves alone. */
const SHEEN = { most: 0 }; function shineOn(heat, law = false) { if (heat === null) return; const o = law ? lit4(heat) : under(heat); SHEEN.most = o.SHEEN || 0; delete o.SHEEN; Object.assign(INKS, o); if (law) { const sky = LIGHT.skyUnder(LIGHT.TODAY.top, heat, 0), k = ours(heat), to = (c, y) => { const a = LIGHT.rgb(LIGHT.setY(sky, y)); return a.map((v, i) => Math.round(v + (c[i] - v) * k)); }; SHADOW.of = to([30, 36, 84], 0.02); SHADOW.near = to([38, 40, 92], 0.026); } }
module.exports = { SHEEN, under, lit4, shineOn, LIVING, INKS0 };
if (require.main === module && process.argv.includes('--law')) {
  let worst = [9, ''], jumps = [], was = null, snow = [9, 0], shore = [9, 0]; for (let k = 0; k <= 200; k += 1) { const h = k / 200, o = lit4(h); for (const l of LIVING) { const r = ratio(o.WATER, o[l]); if (r < worst[0]) worst = [r, `${l} at ${h}`]; } for (const e of Object.keys(INKS0)) if (!['NEW', 'LAMP', 'PATH', 'FIELD', 'FIELD2', 'SALT', 'SNOW'].includes(e)) { const r = ratio(o.SNOW, o[e]) * (light(o[e]) > light(o.SNOW) ? -1 : 1); if (r < snow[0]) snow = [r, `${e} at ${h}`]; } for (const l of [...LIVING, 'SAND', 'SOIL', 'SEA']) { const r = ratio(o.SHALLOW, o[l]); if (r < shore[0]) shore = [r, `${l} at ${h}`]; } if (was) for (const e of Object.keys(INKS0)) { const d = Math.max(...o[e].map((v, i) => Math.abs(v - was[e][i]))); if (d > 14) jumps.push(`${e} ${was[e].join(',')} to ${o[e].join(',')} at ${h}`); } was = o; }
  console.log('fresh water against what lives, worst', worst, '| snow against the lightest else', snow, '| shallows against what they touch', shore, '| jumps between two suns 0.005 apart:', jumps); for (const h of [0, 0.03, 0.05, 0.1, 0.13, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]) { const o = lit4(h); console.log(h, 'sheen ' + o.SHEEN.toFixed(2), ['WATER', 'SEA', 'DEEP', 'SHALLOW', 'SNOW', 'ICE', 'SAND', 'CRUST', 'SOIL', 'ROCK'].map((k) => `${k} ${o[k].join(',')} ${light(o[k]).toFixed(3)}`).join(' | ')); }
  process.exit(0);
}
if (require.main === module) {
  let worst = [9, ''], wood = 9, ndl = 9; for (let k = 0; k <= 100; k += 1) { const o = under(k / 100); for (const l of LIVING) { const r = ratio(o.WATER, o[l]); if (r < worst[0]) worst = [r, `${l} at ${k / 100}`]; } wood = Math.min(wood, ratio(o.GRASS, o.BROADLEAF)); ndl = Math.min(ndl, ratio(o.BROADLEAF, o.NEEDLE)); }
  console.log('water against what lives, worst of 101 suns', worst[0].toFixed(2), worst[1], '| grass against broadleaf', wood.toFixed(2), '| broadleaf against needle', ndl.toFixed(2));
  for (const h of [0, 0.08, 0.12, 0.16, 0.2, 0.25, 0.4, 0.6, 0.75, 1]) { const o = under(h); console.log(String(h).padEnd(5), ['GRASS', 'STRAW', 'MOSS', 'MARSH', 'BROADLEAF', 'NEEDLE', 'WATER', 'ROCK', 'CRUST'].map((k) => `${k} ${o[k].join(',')} ${light(o[k]).toFixed(3)} w${ratio(o[k], o.WATER).toFixed(2)}`).join(' | ')); }
}
