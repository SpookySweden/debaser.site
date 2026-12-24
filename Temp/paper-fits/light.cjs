// EVERYTHING ONE SEES IS LIT BY THAT SUN (Luke, 2026-12-24, on the sheet of four suns: "wouldnt the sun change the colour of the sky and water more?").
// One law from one number, the sun's heat (0 to 1), which the site already turns into kelvin (edit-model.ts, kelvinOf). All colours here are shares of light (linear), red, green, blue.
//   1 LIGHT   what the sun sends: a glowing body of its warmth, measured against ours (heat 0.4, 5790 K, is 1, 1, 1). Under 3900 K the star's own gases take a share of green and blue.
//   2 SKY     that light, scattered by the air: blue five times as readily as red. Today's sky times what this makes of it against ours; so under our sun it is today's to the bit.
//   3 EYE     the eye gets used to a light: it takes away a third of the tint, of everything alike. Two thirds stay.
// Worked out: LIGHT and SKY's hue. Chosen by eye: how much the gases take, the wider spread of warmth (STRETCH), how bright (BRIGHT), how pale the sky's lower edge is.
//   node Temp/paper-fits/light.cjs   the table
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; const un = (v) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)));
const Y = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; const clamp = (v) => Math.min(1, Math.max(0, v)); const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const OURS = 0.4, kelvin = (heat) => 3200 * 4.4 ** heat, K0 = kelvin(OURS); const WAVE = [0.61, 0.55, 0.465], VIOLET = 0.42; const STRETCH = 1.05;
/** Three colours of a sun's light against ours, green held at one before its gases take their share. */
function raw(heat) {
  const K = K0 * (kelvin(heat) / K0) ** STRETCH, d = 14388 * (1 / K - 1 / K0); const of = (w) => Math.exp(-d / w), g = of(WAVE[1]); const gas = 1 - smooth(3900, 3150, kelvin(heat)); const takeG = 0.6 + 0.4 * gas, takeB = 0.72 + 0.28 * gas;
  return { light: [of(WAVE[0]) / g, takeG, (of(WAVE[2]) / g) * takeB], violet: of(VIOLET) / g };
}
const third = (l) => l.map((v) => v ** (1 / 3));
/** The light on the ground as the eye has it: multiply a thing's own colour by it. A white thing keeps its lightness. */
function lightOf(heat) { const l = raw(heat).light.map((v) => v ** (2 / 3)), y = Y(l); return l.map((v) => v / y); }
const AIR = [0.661, 1, 1.957]; // (How readily the air scatters each: one over the wave's length to the fourth.)
/** The sky's own hue under a sun; `thick` the world's air (0 to 1, World.thick). */
function scattered(heat, thick = 0.5) { const { light, violet } = raw(heat), eye = third(light), depth = 0.35 * (0.5 + thick); const s = light.map((l, i) => l * (1 - Math.exp(-depth * AIR[i]))); s[0] += 0.1 * (violet - 1) * (violet > 1 ? 1 : 0); const m = Math.max(...s); return s.map((v, i) => (v / m) ** 1.65 / eye[i]); }
/** How bright: a cool sun that warms as much as ours gives far less light one can see. */
const brightOf = (heat) => (heat < OURS ? 0.72 + 0.28 * smooth(-0.05, 0.13, heat) : 1 + 0.12 * smooth(OURS, 1, heat));
/** What today's day sky is multiplied by, overhead: [red, green, blue]. */
function skyTimes(heat, thick) { const a = scattered(heat, thick), b = scattered(OURS, thick); const t = a.map((v, i) => v / b[i]); return t; }
const setY = (c, y) => { const k = y / Math.max(1e-6, Y(c)); let v = c.map((z) => z * k); const m = Math.max(...v); if (m > 1) { const f = (m - 1) / (m - y); v = v.map((z) => z + (y - z) * f); } return v; };
/** Today's sky colour (linear) under another sun; `low` 0 overhead to 1 at the horizon, where the haze is pale in the sun's own light. */
function skyUnder(base, heat, low = 0, thick = 0.5) { const t = skyTimes(heat, thick), y = Y(base) * brightOf(heat) * (heat < OURS ? 1 - 0.3 * (1 - low) * (1 - smooth(0, 0.3, heat)) : 1); /* (A sky with less blue in it is a paler one: its lightness goes half by the light it has, half by its strongest colour staying as strong.) */ const raw3 = base.map((v, i) => v * t[i]), a = setY(raw3, y), strong = Math.max(...base) / Math.max(...a); const c = setY(raw3, y * Math.max(1, strong) ** 0.55); const far = smooth(0, 0.3, Math.abs(heat - OURS)); const white = setY(raw(heat).light, Y(c)); return c.map((v, i) => v + (white[i] - v) * (heat < OURS ? 0.6 : 0.3) * low * far); }
/**
 * FOR THE SITE'S SKY: a world's own day air (0 to 255, as makeAir has it before the world's own colour goes in) under a sun of `heat`. Its hue goes over to the table's by how far the sun is from ours;
 * its lightness goes with the table's. (Multiplying it by the table's factors left a strong blue lavender under a red sun: tried.)
 */
function dayAir(ink, heat) { const own = ink.map(lin), k = 1 - Math.exp(-(((heat - OURS) / 0.15) ** 2)), to = skyUnder(TODAY.top, heat, 0.45), was = skyUnder(TODAY.top, OURS, 0.45); const y = Y(own) * (Y(to) / Y(was)), hue = setY(to, y), kept = setY(own, y); return rgb(kept.map((v, i) => v + (hue[i] - v) * k)); }
/** Today's day sky over a mild world, overhead and at the horizon, as the bench has it: what the table is worked out on. */
const TODAY = { top: [88, 115, 175].map(lin), low: [135, 170, 235].map(lin) };
/** The hue of water: the sky it mirrors and what its own depth sends back of the light (little red): one part in five of that under the reddest sun, where hardly any blue goes in, three in five from 0.16 to 0.45, and back to one in five by 0.7, where the sky itself is all blue and violet. */
function waterHue(heat) { const cool = 1 - smooth(0, 0.16, heat), s = skyUnder(TODAY.top, heat, 0.35 + 0.4 * cool), m = Math.max(...s), l = lightOf(heat); const own = [0.1, 0.5, 1].map((v, i) => v * l[i]), n = Math.max(...own); const deep = 0.2 + 0.4 * (1 - cool) * (1 - smooth(0.45, 0.7, heat)); return s.map((v, i) => (1 - deep) * (v / m) + deep * (own[i] / n)); }
const rgb = (c) => c.map(un); const tint = (ink, heat) => { const l = lightOf(heat), c = ink.map((v, i) => lin(v) * l[i]); return rgb(setY(c, Math.min(0.86, Y(c)))); };
module.exports = { dayAir, kelvin, raw, lightOf, skyTimes, skyUnder, waterHue, brightOf, setY, tint, TODAY, lin, un, rgb, Y, OURS, smooth };
if (require.main === module) for (const h of [0, 0.03, 0.05, 0.1, 0.13, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]) console.log(String(h).padEnd(5), Math.round(kelvin(h)) + ' K', 'light', lightOf(h).map((v) => v.toFixed(2)).join(' '), '| sky x', skyTimes(h).map((v) => v.toFixed(2)).join(' '), '| top', rgb(skyUnder(TODAY.top, h, 0)).join(','), 'low', rgb(skyUnder(TODAY.low, h, 1)).join(','), '| water hue', rgb(setY(waterHue(h), 0.12)).join(','), '| snow', tint([206, 214, 230], h).join(','), 'sand', tint([226, 203, 157], h).join(','), 'rock', tint([86, 82, 92], h).join(','), 'soil', tint([146, 98, 72], h).join(','));
