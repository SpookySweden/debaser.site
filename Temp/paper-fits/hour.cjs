// THE HOUR: what any light makes of the ground's day inks: suns high and low, one or several and of unlike heat, the sky after they are gone, a moon, the stars.
// No second evening is made up here. How a low sun reddens (through), how strong it is (sunlightAt), how strong its shadows (shadowBy), when the land goes over to what light is left (duskLand, duskSea)
// and what that light is (darkFrame's sum) are SECOND SUNS' own (sunair.ts, nightlight.ts), called as they stand; the light's own colour by its heat is light.cjs.
const LIGHT = require('./light.cjs'); const { lin, un, Y } = LIGHT; const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const L3 = (c) => [lin(c[0]), lin(c[1]), lin(c[2])], RGB = (c) => [un(c[0]), un(c[1]), un(c[2])], px = (c) => (255 << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0, of = (p) => [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
/** The sun's light as an ink: its colour by its heat, its strongest part whole. */
const inkOfHeat = (heat) => { const l = LIGHT.lightOf(heat), m = Math.max(...l); return RGB(l.map((v) => v / m)); };
/** One heat for what lives and for water under several suns: by the light each gives. */
const heatOfAll = (suns) => { let a = 0, b = 0; for (const s of suns) { a += s.lit * s.heat; b += s.lit; } return a / b; };
/** All land's middle colour: what is dark by its own stuff differs less by such light. */
const LIKE = [122, 124, 98];
/**
 * `air` sunair.ts, `night` nightlight.ts; `suns` [{ heat, dir, lit }]; `depth` the air's; `sky` the colour of the whole sky's light on level ground (as darkFrame is handed it), `lamp` the night's strongest light or null.
 */
function makeHour({ air, night, suns, depth, sky, lamp }) {
  const all = heatOfAll(suns), mixed = LIGHT.lightOf(all); const each = suns.map((s) => ({ ...s, ink: inkOfHeat(s.heat), by: LIGHT.lightOf(s.heat).map((v, i) => v / mixed[i]) })); const memo = new Map(); const out = { ink: 0, strength: 0, red: 0 };
  /** What each sun gives a place where it stands `mu` high: how much of its light (0 to 1), the colour it lends the day's ink, how strong its shadows are. */
  function at(n, mu) { const k = Math.round(clamp(mu, -0.3, 1) * 250), id = n * 1000 + k; let o = memo.get(id); if (o !== undefined) return o; const s = each[n], up = k / 250; air.sunlightAt({ ink: px(s.ink), lit: s.lit, depth, plain: false }, up, out); /* (SUNS: a day ink is already as the ground has it at noon, one air overhead; so the light is reddened by the air there is more than that. `through` gives a hue; how much light there is is `strength`.) */ const more = Math.max(0, 1 / (Math.max(0, up) + 0.025) - 1), c = L3(of(air.through(px(s.ink), more, depth))), own = L3(s.ink); const high = 0.6 + 0.4 * smooth(up / 0.42); /* (`through` keeps the strongest of the three colours whole, so a blue sun's light would stay twice as strong as a yellow one's: all give what ours gives at that height.) */ const hue = c.map((v, i) => v / own[i]), w0 = L3([255, 252, 248]), w1 = L3(of(air.through(px([255, 252, 248]), more, depth))), much = Y(w1.map((v, i) => v / w0[i])) / Y(hue); o = { strength: out.strength, tint: hue.map((v, i) => v * much * s.by[i] * high), shadow: night.shadowBy(up), gone: night.duskLand(up), goneSea: night.duskSea(up) }; memo.set(id, o); return o; }
  /** The light that is left, in red, green and blue (0 to 1): the whole sky's, the stars', and `moon` (0 to 1) of the night's strongest. The eye opens in the dark, place by place: what has half of a day's light is as it is, what has less is lifted, a tenth of it to nearly a quarter. So a moon's shadows are strong and one still sees the ground in them. By a night without a moon a third more. */
  const left = (moon) => { const o = [0, 1, 2].map((i) => (sky[i] / 255) * 1.2 + night.STARLIGHT[i] + (lamp === null ? 0 : (lamp.ink[i] / 255) * lamp.strength * 0.9 * moon)); return o; };
  const luma = (l) => 0.3 * l[0] + 0.59 * l[1] + 0.11 * l[2], none = lamp === null || lamp.strength < 0.02; const EYE = none ? 1.33 : 1; const LEFT = Array.from({ length: 21 }, (_, n) => { const l = left(n / 20), k = clamp((0.5 / Math.max(0.02, luma(l))) ** 0.55, 1, 2) * (luma(l) < 0.5 ? EYE : 1); return l.map((v) => v * k); }), eye = luma(LEFT[0]);
  /** A day ink (level ground's, 0 to 255) in the light that is left. */
  function dark(ink, moon) { const l = LEFT[Math.round(clamp(moon, 0, 1) * 20)]; const white = L3(ink).map((v, i) => v / mixed[i]), b = RGB(white); const own = b.map((v, i) => v + (LIKE[i] - v) * 0.22), grey = 0.3 * own[0] + 0.59 * own[1] + 0.11 * own[2]; const dull = night.dullBy(0.3 * l[0] + 0.59 * l[1] + 0.11 * l[2]) * 0.75; return own.map((v, i) => clamp((v + (grey - v) * dull) * l[i], 0, 255)); }
  /**
   * A place's colour. `level` its day ink on level ground, `lit` its day ink as each sun's side and shadow make it (one a sun), `mus` how high each sun stands there, `moon` how much of the moon it has, `mirror` the sky's colour a water shows there (or null).
   */
  function ink(level, lit, mus, moon, mirror, slant, grass) {
    let sum = 0, gone = 1; const day = [0, 0, 0]; const parts = each.map((_, n) => at(n, mus[n])); for (const p of parts) sum += p.strength; const lev = L3(level);
    for (const [n, p] of parts.entries()) { if (p.strength <= 0) continue; const q = p.strength / sum, c = L3(lit[n]); for (let i = 0; i < 3; i += 1) day[i] += q * (lev[i] + (c[i] - lev[i]) * p.shadow) * p.tint[i]; const g = mirror === null ? p.gone : p.goneSea; gone *= 1 - q * (1 - g) * clamp(sum * 1.4, 0, 1); }
    const d = RGB(day); if (gone <= 0.004) return d; let n = dark(level, moon);
    if (mirror !== null) { const shows = 0.5 + 0.45 * (1 - slant) ** 2; n = n.map((v, i) => v * (1 - shows) + mirror[i] * 0.92 * shows); /* (WATER HOLDS THE LAST LIGHT: in the dark it is 1.5 over open grass, never lost in it; a moon's own silver in it.) */ const land = Y(L3(dark(grass, lamp === null ? 0 : 0.6))), want = (land + 0.05) * 1.55 - 0.05, c = L3(n); if (Y(c) < want) { const sil = lamp === null ? 0 : 0.6 * Math.min(1, lamp.strength), hue = LIGHT.setY(c.map((v, i) => v + 0.004), want), si = LIGHT.setY(L3([168, 192, 240]), want); n = RGB(hue.map((v, i) => v + (si[i] - v) * sil)); } }
    return d.map((v, i) => v + (n[i] - v) * gone);
  }
  return { ink, dark, at, heat: all, eye };
}
module.exports = { makeHour, inkOfHeat, heatOfAll, LIKE };
