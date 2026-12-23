/* THE AIR of a whole world. Amounts are whole numbers: grams of a gas over every square metre. Six belts from the equator to the pole each keep their own
   warmth. Only + - * / and square roots, curves from tables, so every browser works out the same air. Figures and sources: PLANET-HAND/AIR-FIGURES.md. */
function makeAir(world) {
  const BELTS = 6, SIGMA = 5.670374e-8;
  // A curve that grows by the same share each degree, made by multiplying: no exp, which may differ in its last digit between browsers.
  const A = { n2: 0, o2: 0, co2: 0, ch4: 0, sulphur: 0, capCo2: 0, sun: 1361, pull: 9.81, turn: 1, water: 1, ground: 0.2, warmth: new Float64Array(BELTS).fill(288), ...world };
  const root = Math.sqrt, root4 = (v) => root(root(v));
  /** How hard vapour presses over ice or water at a warmth, in pascal: Clausius and Clapeyron, walked in steps of a degree. */
  const table = (from, at, slope, tMin, tMax) => {
    const t = new Float64Array(tMax - tMin + 1);
    const step = (T, dir) => { const x = (slope * dir) / (T * (T + dir)); return 1 + x + (x * x) / 2 + (x * x * x) / 6 + (x * x * x * x) / 24; };
    t[from - tMin] = at; for (let T = from; T < tMax; T += 1) t[T + 1 - tMin] = t[T - tMin] * step(T, 1); for (let T = from; T > tMin; T -= 1) t[T - 1 - tMin] = t[T - tMin] * step(T, -1);
    return (T) => { const c = T < tMin ? tMin : T > tMax - 1 ? tMax - 1 : T; const i = Math.floor(c), f = c - i; return t[i - tMin] * (1 - f) + t[Math.min(tMax - tMin, i + 1 - tMin)] * f; };
  };
  const wetAt = table(273, 611, 5417, 100, 800), dryIceAt = table(195, 101325, 3131, 60, 400);
  const vapour = table(288, 1, 2160, 100, 800); // how thick the water's own blanket is, 1 at 288 K: grows 2.6% a degree
  A.wetAt = wetAt; A.dryIceAt = dryIceAt;
  A.press = () => ((A.n2 + A.o2 + A.co2 + A.ch4) / 1000) * A.pull; // pascal: weight of the air on a square metre
  const bar = (g) => ((g / 1000) * A.pull) / 1e5;
  const LN = []; { let v = 1; for (let k = 0; k < 40; k += 1) { LN.push(v); v *= 2; } }
  const ln = (v) => { let k = 0; while (v >= 2) { v /= 2; k += 1; } const y = (v - 1) / (v + 1), z = y * y; return k * 0.6931471805599453 + 2 * y * (1 + z / 3 + (z * z) / 5 + (z * z * z) / 7 + (z * z * z * z) / 9); };
  /** The blanket of a belt at a warmth: how many times over the ground's heat is caught on its way out. */
  A.blanket = (T) => {
    const c = bar(A.co2), m = bar(A.ch4), p = A.press() / 1e5;
    const q = c * root(c); // c to the 3/2; its square root is c to the 3/4
    const seen = A.water > 0.1 && p > 0.006 ? 0.7 * vapour(T) * Math.min(1, root(p)) * (T < 250 ? 0.6 : 1) : 0;
    return 5.1 * root(q) + 0.045 * root(p) * ln(1 + c / 1e-5) + 3.2 * root(m) + seen;
  };
  /** How much light a belt throws back. */
  A.white = (T) => {
    const p = A.press() / 1e5, wet = A.water > 0.1 && p > 0.006;
    let a = wet ? 0.29 : A.ground;
    if (wet) { const iced = T > 271 ? 0 : T < 259 ? 1 : (271 - T) / 12; a += (0.6 - a) * iced; }
    const s = A.sulphur; if (s > 0) a += (0.78 - a) * (s / (s + 120));
    return a;
  };
  /** One round: light in, heat out, air carrying warmth from belt to belt. Belts are of equal ground, x = sine of latitude. */
  A.round = (dt) => {
    const T = A.warmth, p = A.press() / 1e5, next = new Float64Array(BELTS);
    const D = 0.62 * p / (A.turn * A.turn); // thick air and a slow world share warmth
    for (let b = 0; b < BELTS; b += 1) {
      const x = (b + 0.5) / BELTS, light = (A.sun / 4) * (1 - 0.482 * (1.5 * x * x - 0.5));
      const t = T[b], out = (SIGMA * t * t * t * t) / (1 + 0.75 * A.blanket(t));
      let share = 0;
      if (b > 0) { const e = b / BELTS; share += D * (1 - e * e) * (T[b - 1] - t) * BELTS * BELTS; }
      if (b < BELTS - 1) { const e = (b + 1) / BELTS; share += D * (1 - e * e) * (T[b + 1] - t) * BELTS * BELTS; }
      // Sharing may not overshoot: thick air is taken as "nearly all at once".
      const most = 60; share = share > most ? most : share < -most ? -most : share;
      next[b] = t + (dt * (light * (1 - A.white(t)) - out + share)) / (1 + 0.02 * D * 72);
      if (next[b] < 30) next[b] = 30;
    }
    A.warmth = next;
    // What the coldest belt cannot hold as gas lies down as ice, and comes back when it warms.
    const cold = next[BELTS - 1], can = dryIceAt(cold), has = (A.co2 / 1000) * A.pull;
    if (has > can) { const g = Math.floor((((has - can) / A.pull) * 1000) / 16); A.co2 -= g; A.capCo2 += g; }
    else if (A.capCo2 > 0) { const g = Math.min(A.capCo2, Math.ceil((((can - has) / A.pull) * 1000) / 64)); A.capCo2 -= g; A.co2 += g; }
  };
  A.settle = (rounds = 3000, dt = 0.06) => { for (let k = 0; k < rounds; k += 1) A.round(dt); return A; };
  A.mean = () => A.warmth.reduce((a, b) => a + b, 0) / BELTS;
  /** At what warmth water boils under this air (K), or 0 where it cannot be a liquid at all. */
  A.boils = () => { const p = A.press(); if (p < 611) return 0; let a = 273, b = 647; while (b - a > 0.05) { const m = (a + b) / 2; if (wetAt(m) < p) a = m; else b = m; } return a; };
  const mol = () => A.n2 / 28 + A.o2 / 32 + A.co2 / 44 + A.ch4 / 16;
  A.share = (k) => { const m = mol(); return m ? A[k] / { n2: 28, o2: 32, co2: 44, ch4: 16 }[k] / m : 0; };
  /** Pressure of one gas alone (kPa): what lungs and leaves feel. */
  A.part = (k) => (A.share(k) * A.press()) / 1000;
  A.fire = () => { const s = A.share('o2'), k = A.part('o2'); if (s < 0.155 || k < 5) return 0; return s > 0.35 ? 3 : (s - 0.155) / 0.055; }; // 1 on our own Earth
  A.breathe = () => { const o = A.part('o2'), c = A.part('co2'), p = A.press() / 1000; return p < 6.3 ? 'NO: BLOOD WOULD BOIL' : c > 7 ? 'NO: TOO MUCH CARBON DIOXIDE' : o < 12 ? 'NO: TOO LITTLE OXYGEN' : o > 50 ? 'NO: SO MUCH OXYGEN IT BURNS THE LUNGS' : c > 0.6 ? 'NOT FOR LONG: STALE AIR' : 'YES'; };
  /** How well green can live on this air, 0 to 1: it eats carbon dioxide, and needs some weight of air. */
  A.feeds = () => { const c = A.share('co2') * 1e6 * Math.min(1, A.press() / 1e5); return A.press() < 700 ? 0 : c < 60 ? 0 : Math.min(1.3, (c - 60) / 300); };
  return A;
}
const AIRS = {
  EARTH: { n2: 7800000, o2: 2390000, co2: 6600, ch4: 11, sun: 1361, pull: 9.81, turn: 1, water: 1 },
  VENUS: { n2: 23000000, o2: 0, co2: 1015000000, ch4: 0, sulphur: 3000, sun: 2601, pull: 8.87, turn: 0.2, water: 0, ground: 0.15 },
  MARS: { n2: 3000, o2: 200, co2: 167000, ch4: 0, sun: 586, pull: 3.73, turn: 1, water: 0.02, ground: 0.25 },
  TITAN: { n2: 105000000, o2: 0, co2: 0, ch4: 3600000, sun: 14.8, pull: 1.35, turn: 0.25, water: 0, ground: 0.27 },
};
if (typeof module !== 'undefined') module.exports = { makeAir, AIRS };
