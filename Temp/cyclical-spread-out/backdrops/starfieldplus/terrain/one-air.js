"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.airForCard = exports.VEIL_FOR_CARD = void 0;
exports.airOf = airOf;
exports.veil = veil;
exports.veilInk = veilInk;
const CLEAN = [0.00753, 0.01147, 0.02286];
const EARTH = 6371, PER_KELVIN = 0.02927, MILD = 288;
/** `World.thick` at which the air is as dense as ours (chosen: what the valley's sky is drawn with). */
const LIKE_OURS = 0.8;
/** The low layer: how much it scatters out of a kilometre at the zero height, and how fast it thins (chosen, but for the 1.2). Fine damp is a little bluish, dust takes the blue. */
const DAMP = [0.044, 0.05, 0.062], DAMP_HIGH = 1.2, DUST = [0.05, 0.056, 0.066], DUST_HIGH = 3;
function airOf(w) {
    const warm = w.warm ?? MILD, weight = w.weight ?? 1, dense = (Math.max(0, w.thick) / LIKE_OURS) * (MILD / warm), wet = w.wet ?? 1, dust = w.dust ?? 0, held = Math.min(1, dense);
    const low = [0, 1, 2].map((c) => held * (DAMP[c] * wet + DUST[c] * dust));
    const part = wet + dust > 0 ? dust / (wet + dust) : 0;
    return { none: !(w.thick > 0), clean: CLEAN.map((v) => v * dense), high: (PER_KELVIN * warm) / weight, low, lowHigh: DAMP_HIGH + (DUST_HIGH - DAMP_HIGH) * part, bend: 1 / (2 * (w.radius ?? EARTH)) };
}
/**
 * How many kilometres of the ground's own air lie along a way, one layer of it. Along the way the height is a parabola (the world bends away under a straight line), so the sum is the difference of two values of
 * E(x) = exp(x x) erfc(x), at the way's two ends; E by Ren and MacKenzie's short form (Atmospheric Science Letters 8, 2007, 70), never 1 in 100 off.
 */
function along(m, bottom, top, far, bend, high) {
    const E = (x) => { const q = m.keep(m.mul(m.n(1.7724538509), x)); return m.div(m.n(2.7889), m.add(m.mul(m.n(1.7889), q), m.root(m.add(m.mul(q, q), m.n(7.77796321))))); };
    const slope = m.sub(m.div(m.sub(top, bottom), far), m.mul(far, bend)), k = m.keep(m.root(m.div(bend, high)));
    const x0 = m.keep(m.div(m.mul(slope, m.n(0.5)), m.mul(high, k))), x1 = m.add(x0, m.mul(far, k)), a = m.keep(m.size(x0));
    const low = m.keep(m.exp(m.div(m.sub(m.n(0), bottom), high))), up = m.exp(m.div(m.sub(m.n(0), top), high)), near = m.keep(m.mul(low, E(a)));
    // (Where the way dips under both its ends, over the horizon, the lowest place on it counts twice.)
    const from = m.under(x0, m.sub(m.mul(m.mul(m.n(2), low), m.exp(m.least(m.mul(a, a), m.n(40)))), near), near);
    return m.most(m.n(0), m.div(m.mul(m.n(0.8862269255), m.sub(from, m.mul(up, E(x1)))), k));
}
function sums(m, from, to, way, bend, clean, low) {
    const far = m.keep(m.most(way, m.n(1e-5))), bottom = m.keep(m.least(from, to)), top = m.keep(m.most(from, to));
    const a = m.keep(along(m, bottom, top, far, bend, clean.high)), b = m.keep(along(m, bottom, top, far, bend, low.high));
    const share = (c) => m.sub(m.n(1), m.exp(m.sub(m.n(0), m.add(m.mul(a, clean.of[c]), m.mul(b, low.of[c])))));
    return [share(0), share(1), share(2)];
}
const NUMBERS = {
    n: (v) => v, add: (a, b) => a + b, sub: (a, b) => a - b, mul: (a, b) => a * b, div: (a, b) => a / b, root: Math.sqrt, exp: Math.exp, least: (a, b) => (a < b ? a : b), most: (a, b) => (a > b ? a : b), size: Math.abs, under: (a, yes, no) => (a < 0 ? yes : no), keep: (a) => a,
};
/** The veil: a share for each of red, green and blue (0 nothing, 1 all sky). `from`, `to`: the heights at both ends; `way`: how far apart, in km. */
function veil(air, from, to, way, out) {
    if (air.none || way <= 0) {
        out[0] = out[1] = out[2] = 0;
        return;
    }
    const s = sums(NUMBERS, from, to, way, air.bend, { of: air.clean, high: air.high }, { of: air.low, high: air.lowHigh });
    out[0] = s[0];
    out[1] = s[1];
    out[2] = s[2];
}
/** The same sums for the card: `vec3 oneVeil(float from, float to, float way)` and its three uniforms, which `airForCard` fills. */
exports.VEIL_FOR_CARD = (() => {
    const lines = [], two = (op) => (a, b) => `(${a} ${op} ${b})`;
    const words = {
        n: (v) => { const s = String(v); return /[.e]/.test(s) ? s : `${s}.0`; }, add: two('+'), sub: two('-'), mul: two('*'), div: two('/'), root: (a) => `sqrt(${a})`, exp: (a) => `exp(${a})`, least: (a, b) => `min(${a}, ${b})`, most: (a, b) => `max(${a}, ${b})`, size: (a) => `abs(${a})`,
        under: (a, yes, no) => `(${a} < 0.0 ? ${yes} : ${no})`, keep: (a) => { lines.push(`  float k${lines.length} = ${a};`); return `k${lines.length - 1}`; },
    };
    const s = sums(words, 'from', 'to', 'way', 'uAirBend.x', { of: ['uAirClean.x', 'uAirClean.y', 'uAirClean.z'], high: 'uAirClean.w' }, { of: ['uAirLow.x', 'uAirLow.y', 'uAirLow.z'], high: 'uAirLow.w' });
    return `uniform highp vec4 uAirClean, uAirLow; uniform highp vec2 uAirBend; // (x: half of one over the radius; y: 1 where there is air)\nvec3 oneVeil(highp float from, highp float to, highp float way) {\n  if (uAirBend.y < 0.5 || way <= 0.0) return vec3(0.0);\n${lines.join('\n').replace(/ {2}float/g, '  highp float')}\n  return vec3(${s.join(', ')});\n}\n`;
})();
const airForCard = (air) => ({ uAirClean: [...air.clean, air.high], uAirLow: [...air.low, air.lowHigh], uAirBend: [air.bend, air.none ? 0 : 1] });
exports.airForCard = airForCard;
/** WITH WHAT: the site's own sky low down in the way's direction (`there`); a way that goes steeply down has no direction, so it goes over to the mean of the sky all round (`round`). `across`: how level the way is, 0 to 1. */
function veilInk(there, round, across, out) {
    const k = across * across;
    for (let c = 0; c < 3; c += 1)
        out[c] = round[c] + (there[c] - round[c]) * k;
}
