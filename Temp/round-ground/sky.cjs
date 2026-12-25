// (A copy of the bench's Temp/valley/sky.cjs, with the sun's heat and the air's thickness handed in.) The site's own sky and evening, as they are: its air (atmosphere.ts), its suns' glows (sunair.ts), its dither; the few lines that lay them together are globe.ts' own (`skyInk`, `skyCell`).
const path = require('node:path');
const { makeLoader, ROOT, TERRAIN } = require('../terrain-bake2/loader.cjs');
const get = makeLoader({}), A = get(path.join(TERRAIN, 'atmosphere.ts')), S = get(path.join(TERRAIN, 'sunair.ts')), E = get(path.join(ROOT, 'app', 'lib', 'backdrops', 'engine.ts')), D = get(path.join(TERRAIN, 'dither.ts')), themes = get(path.join(ROOT, 'app', 'lib', 'ui', 'themes.ts'));
const palette = {};
for (const [name, hex] of Object.entries(themes.DYES)) { const n = name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`); if (E.DYES.includes(n)) palette[n] = E.pixelFromHex(hex); }
const { mix, pixel } = E, STEPS = 14, /* (the site has 5: at the foot of the sky that was a coarse pattern of two inks) */ DEPTH = 0.85, W2 = get(path.join(TERRAIN, 'sun-hue.ts')), PURE = palette.white ?? pixel(255, 255, 255), black = pixel(0, 0, 0);
const lum = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
const asBright = (c, like) => { const k = lum(like) / Math.max(1, lum(c)); return pixel(...[0, 8, 16].map((s) => Math.min(255, Math.round(((c >>> s) & 255) * k)))); };
const O = get(path.join(TERRAIN, 'overhead.ts')); let HIGH = null; const NOW = new Float64Array(4), highNow = (mu) => { HIGH ??= O.highAirOf(DEPTH, 1); O.highAt(HIGH, mu, NOW); return NOW; };
/** globe.ts' highInk: overhead by how much sun still reaches the air up there. */
const highInk = (air, mu) => { const bin = (a, m) => a[Math.max(0, Math.min(A.AIR_BINS - 1, ((m - A.AIR_LOW) / (1 - A.AIR_LOW)) * (A.AIR_BINS - 1) | 0))], topOf = (m) => mix(bin(air.colour, m), air.night, 0.2); if (mu >= O.HIGH_FROM) return topOf(mu); highNow(mu); const day = topOf(O.HIGH_FROM), full = bin(air.light, O.HIGH_FROM), left = full * NOW[0], much = Math.min(1, ((left / (left + 0.08)) * (full + 0.08)) / full), deep = Math.min(1, Math.max(0, (mu + 0.208) / 0.07)), night = deep >= 1 ? topOf(-0.4) : mix(topOf(mu), topOf(-0.4), deep), part = (n) => Math.min(255, Math.round(((night >>> (8 * n)) & 255) * (1 - much) + ((day >>> (8 * n)) & 255) * NOW[1 + n] * much)); return pixel(part(0), part(1), part(2)); };
/** The sky over the valley with its sun toward `sun` (a unit way, z up), seen by `cam` (its right, down and ahead, and half a picture's height as a slope). */
/** `high`: the sky straight overhead as the site has it since 25 December (overhead.ts, and globe.ts' own highInk and highLit): it stays blue as a sun goes down. Left out, the sky is the one all older pictures have. */
module.exports = function sky(sun, cam, heat = 0.4, THICK = 0.8, high = false) {
  const white = W2.whiteUnder(PURE, heat);
  const ink = W2.inLight(pixel(255, 244, 226), heat), air = A.makeAir(palette, pixel(112, 158, 66), ink, THICK, 0.02, 'temperate', heat), mu = sun[2];
  const bin = (a, m) => a[Math.max(0, Math.min(A.AIR_BINS - 1, ((m - A.AIR_LOW) / (1 - A.AIR_LOW)) * (A.AIR_BINS - 1) | 0))], colour = bin(air.colour, mu), own = air.sky[A.airBin(mu)];
  const strong = 0.25 + 0.75 * DEPTH, topInk = high ? highInk(air, mu) : mix(colour, air.night, 0.2), plain = mix(mix(colour, own, 0.6), white, 0.4), lowInk = mix(plain, asBright(own, plain), 0.4 * Math.min(1, Math.max(0, mu * 4)));
  const day = Math.max(bin(air.light, mu), mu >= 0 ? 0.5 : 0), more = high && mu < O.HIGH_FROM ? (1 - 0.06 - 0.14 * DEPTH) * 0.55 * Math.max(0, Math.max(bin(air.light, O.HIGH_FROM), 0.5) * highNow(mu)[0] - day) : 0, lift = 0.06 + 0.14 * DEPTH, lit = lift + (1 - lift) * day, pale = 0.4 * bin(air.light, mu), twilight = THICK * Math.max(0, 1 - Math.abs(mu) / 0.3), dusk = air.dusk;
  S.EVENING.on = true;
  S.airFrame({ suns: [{ x: sun[0], y: sun[1], z: sun[2], ink, lit: 1 }], up: [0, 0, 1], pole: [0, 1, 0], dip: 0, cam: [0, 0, 0, ...cam.right, ...cam.down, ...cam.ahead], camK: cam.half, depth: DEPTH, dusty: false, within: 1, seed: 1, sky: air.sky[A.AIR_BINS - 1], dusk: air.dusk, white, plain: false, unseen: false });
  /** The sky toward a unit way, its cell's dither, and (where a sun's core may be) the place on the screen in half heights. */
  const at = (x, y, z, dither, u = NaN, v = NaN) => {
    const a = z < 0 ? 0 : z, low = (1 - a) * (1 - a) * (1 - a), sd = x * sun[0] + y * sun[1] + z * sun[2], toSun = sd > 0 ? sd * sd * low : 0;
    const k = strong * (more * (1 - low) + lit * (0.55 + 0.45 * low) + pale * low + twilight * toSun * 1.2), f = Math.min(STEPS, Math.floor(k * STEPS + dither));
    if (f <= 0) return black;
    let c = mix(topInk, lowInk, low); const warm = Math.min(1, twilight * toSun * 1.6);
    if (warm > 0.02) c = mix(c, dusk, warm);
    if (f < STEPS) c = mix(black, c, f / STEPS);
    let g = S.glowAt(0, x, y, Math.max(z, 0)); if (u === u && S.glows() > 0) g = 1 - (1 - g) * (1 - S.coreAt(u, v, 0));
    S.HERE[0] = g; return S.lit(c, dither);
  };
  const there = { ink: 0, strength: 0, red: 0 }; S.sunlightAt(S.SUNLIGHT[0], mu, there);
  /** The same as numbers, for a card to draw it by (page/): the plain sky's own, the glow toward a way, the glow's inks a step each (what is laid over the sky, which fades by step / STEPS), and the core. */
  const parts = () => {
    const slope = (S.glows() > 0 ? 1 : 0), mid = slope ? [ [cam.right, cam.down, cam.ahead].map((v) => v[0] * sun[0] + v[1] * sun[1] + v[2] * sun[2]) ][0] : [0, 0, -1], su = mid[0] / mid[2] / cam.half, sv = mid[1] / mid[2] / cam.half, seen = slope && mid[2] > 0.05, peak = seen ? S.coreAt(su, sv, 0) : 0, off = 0.004 / cam.half, by = peak > 0 ? Math.log(peak / Math.max(1e-9, S.coreAt(su + off, sv, 0))) / (0.004 * 0.004) : 0;
    const ramp = []; for (let p = 0; p <= S.STEPS; p += 1) { S.HERE[0] = p / S.STEPS; const c = slope ? S.lit(black, 0.47) : 0; ramp.push(c & 255, (c >>> 8) & 255, (c >>> 16) & 255, 255); }
    return { strong, lit, pale, twilight, topInk, lowInk, dusk, steps: STEPS, glowSteps: S.STEPS, ramp, peak, by, glow: (x, y, z) => (slope ? S.glowAt(0, x, y, z) : 0) };
  };
  return { at, parts, sunInk: [0, 8, 16].map((s) => ((there.ink >>> s) & 255) / 255), sunK: there.strength, low: lowInk, top: topInk, day, screenBayer: D.screenBayer };
};
