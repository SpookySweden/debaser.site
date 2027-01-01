// A SECOND SUN IN THE SKY OF VISITORS' GROUND (READ off), 2026-12-25. Till then a second sun lit neither the sky nor the land there: the first one's setting was night with the other still up.
// Files it reads and plants on: app/lib/backdrops/starfieldplus/terrain/globe.ts, two.ts. (The same on the new ground: check-terrain-two-suns.cjs.)
//   OFF     with `SECOND_SKY` off none of it is there: a second sun changes no cell, and an evening's sky is still in its old steps
//   LIVE    the first sun down and a second one up is day in the sky and on the land, brighter toward it and in its colour
//   ONE     a second sun with no light is one sun's picture, cell for cell
//   ADDED   two suns' sky is in no colour darker than either one's alone, and brighter than the brighter one's; a dim one beside a bright one adds little
//   PATH    its path of light on the sea is by its own height and in its own colour, whether the first is up or down
//   SINKS   as the brighter sun goes down beside the other, the land's brightness goes down with it evenly, over degrees, and by one sun alone not at all
//   RINGS   no flat band round a low sun: going out from it, the light falls off all the way, not in steps with level pieces between
//   SHADOW  in a cloud's shadow (the new ground's only: visitors' has none, asked for here with READ on) the light left is the other sun's: redder under a red second sun; under one sun, or two as bright, nobody's
// Run: npm run checks -- --names check-terrain-second-sky.cjs   (or: node Temp/check-terrain-second-sky.cjs; --plants runs every plant, four at a time)
'use strict';
const { spawn } = require('node:child_process');
const { load, fly } = require('./terrain-readable/lib.cjs');
const [G, T] = ['globe.ts', 'two.ts'];
const PLANTS = [
  { n: 1, red: 'LIVE', what: 'the second sun only on the new ground, as it was', at: [[G, '(read || SECOND_SKY.on) && v.second', 'read && v.second']] },
  { n: 2, red: 'ONE', what: 'a sun with no light is taken for one', at: [[G, 'v.second !== undefined && twoLit(v.second)', 'v.second !== undefined']] },
  { n: 3, red: 'ADDED', what: "the stronger one's light alone", at: [[T, 'Math.min(Math.max(1, e1, e2), added(e1, e2))', 'Math.max(e1, e2)']] },
  { n: 4, red: 'ADDED', what: 'added as numbers, not as light', at: [[T, 'const LIGHT_POWER = 2.2;', 'const LIGHT_POWER = 1;']] },
  { n: 5, red: 'ADDED', what: "the two's colours painted over one another", at: [[T, 'added(u, v) / by', 'added(u, v) / (a + b)']] },
  { n: 10, red: 'ADDED', what: 'full day cuts off what one sun alone had', at: [[T, 'Math.min(Math.max(1, e1, e2), added(e1, e2))', 'Math.min(1, added(e1, e2))']] },
  { n: 6, red: 'PATH', what: "the second's path in the first one's colour", at: [[G, '    [paths2[0], paths2[1], paths2[2]] = ', '    void ']] },
  { n: 7, red: 'PATH', what: "the second's path by the first one's height", at: [[G, '(Math.max(0, mu2 - dip) + 0.025)', '(Math.max(0, mu1 - dip) + 0.025)'], [G, 'Math.max(0, (mu2 - dip) / 0.42)', 'Math.max(0, (mu1 - dip) / 0.42)']] },
  { n: 15, red: 'OFF', what: 'the second sun there whatever its switch says', at: [[G, '(read || SECOND_SKY.on) && v.second', 'v.second']] },
  { n: 16, red: 'OFF', what: 'the glow whole dithered whatever its switch says', at: [['sunair.ts', 'const now = on ? SOFT.all : SOFT.was;', 'const now = SOFT.all;']] },
  { n: 14, red: 'SINKS', what: 'its brightness gone in a third of a degree', at: [[T, '(c1 > 1 - c2 ? c1 : 1 - c2)', '(d1 > 1 - c2 ? d1 : 1 - c2)']] },
  { n: 11, red: 'RINGS', what: 'a part of each step flat, as it was', at: [['sunair.ts', 'all: 1 }', 'all: 0.6 }']] },
  { n: 12, red: 'PATH', what: 'far out in the haze the path is the first one’s', at: [[G, '((farHaze > 0 ? 1 - sPart[s] : 1) - sLevel[s]) * 0.15', '(1 - sLevel[s]) * 0.15']] },
  { n: 13, red: 'SHADOW', what: 'its colour gone from the shadow close to the ground', at: [[G, '    if (cast === null) return sSide[s];', '    if (cast === null || weather === null) return sSide[s];']] },
  { n: 8, red: 'SHADOW', what: 'a shadow only darkens', at: [[G, 'return shade > SHADOW_FROM && sMu[s] > 0 ?', 'return shade > 99 ?']] },
  { n: 9, red: 'SHADOW', what: "the shadow takes the dimmer one's light", at: [[T, 'const [a, b] = lit1 >= lit2 ? [(1 - side) * left, side]', 'const [a, b] = lit1 < lit2 ? [(1 - side) * left, side]']] },
];
const PLANT = Number(process.env.SKY_PLANT ?? 0);
if (process.argv.includes('--plants')) {
  (async () => {
    let [bad, next] = [0, 0];
    const one = (p) => new Promise((done) => {
      const c = spawn(process.execPath, [__filename], { env: { ...process.env, SKY_PLANT: String(p.n), SKY_ONLY: p.red } });
      let out = '';
      c.stdout.on('data', (d) => (out += d));
      c.stderr.on('data', (d) => (out += d));
      c.on('close', () => {
        const red = out.split('\n').filter((l) => l.startsWith(`FAIL ${p.red}`));
        if (red.length === 0) bad += 1;
        console.log(`PLANT ${p.n} (${p.what}): ${red.length > 0 ? 'red as wanted' : 'NOT RED'}\n    ${(red[0] ?? out.trim().split('\n').pop() ?? '').slice(0, 260)}`);
        done();
      });
    });
    await Promise.all(Array.from({ length: 4 }, async () => { while (next < PLANTS.length) await one(PLANTS[next++]); }));
    console.log(bad === 0 ? 'check-terrain-second-sky --plants: every plant turned its claim red' : `${bad} plant(s) did not`);
    process.exit(bad === 0 ? 0 : 1);
  })();
} else {
  let failed = 0;
  const claim = (name, ok, said) => { if (!ok) failed += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}  ${said}`); };
  const wants = (name) => process.env.SKY_ONLY === undefined || process.env.SKY_ONLY === name;
  const L = load({ plants: PLANT === 0 ? [] : PLANTS.find((p) => p.n === PLANT).at });
  L.FIN.READ.on = false;
  L.Air.SECOND_SKY.on = true;
  L.T.SKYCOVER.depth = 0.7;
  const [W, H, rad] = [256, 150, Math.PI / 180];
  const [WHITE, RED] = [{ ink: L.E.pixel(255, 244, 214), heat: 0.5 }, { ink: L.E.pixel(255, 142, 84), heat: 0.1 }];
  /** A picture: the first sun `[up, az]` in degrees and what it is, the second likewise with its light. */
  let seen = null;
  const shot = (first, second, more = {}) => {
    const way = (at, [up, az]) => at.g.map((v, i) => v * Math.sin(up * rad) + (at.t[i] * Math.cos(az * rad) + at.right[i] * Math.sin(az * rad)) * Math.cos(up * rad));
    let px = null;
    const suns = (_n, at) => { const f = { first: way(at, first.at) }; if (second === null) return f; const [x, y, z] = way(at, second.at); return { ...f, second: { x, y, z, lit1: second.lit1 ?? 1, lit2: second.lit, ink: second.of.ink, heats: [first.of.heat, second.of.heat] } }; };
    fly(L, { kind: 'temperate', path: 'still', away: 1.004, frames: 12, W, H, clouds: false, user: 0.3, sunInk: first.of.ink, suns, ...more }, (at) => { px = at.px.slice(); const q = at.probe; seen = { GW: q.PROBE_AT.GW, SN: q.PROBE_AT.SN, hit: Uint8Array.from(q.sHit), biome: Uint8Array.from(q.sBiome) }; });
    return px;
  };
  const mean = (px, x0, x1, y0, y1) => { const s = [0, 0, 0]; let n = 0; for (let y = Math.floor(y0 * H); y < y1 * H; y += 1) for (let x = Math.floor(x0 * W); x < x1 * W; x += 1) { for (let k = 0; k < 3; k += 1) s[k] += (px[y * W + x] >>> (8 * k)) & 255; n += 1; } return s.map((v) => v / n); };
  const lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2], say = (c) => c.map((v) => v.toFixed(0)).join('/');
  const [high, left, right, land] = [[0, 1, 0, 0.2], [0, 0.4, 0.35, 0.5], [0.6, 1, 0.35, 0.5], [0, 1, 0.8, 1]];
  const at = (px, r) => mean(px, ...r);
  if (wants('OFF')) {
    const count = (p, q) => { let n = 0; for (let i = 0; i < W * H; i += 1) if (p[i] !== q[i]) n += 1; return n; }, first = { at: [5, -26], of: WHITE }, second = { at: [14, 30], of: RED, lit: 0.6 };
    const on = [shot(first, null), shot(first, second)];
    L.Air.SECOND_SKY.on = false;
    const off = [shot(first, null), shot(first, second)], old = load({ plants: [[G, '(read || SECOND_SKY.on) && v.second', 'read && v.second'], [G, '!EVENING.on || !SECOND_SKY.on)', '!EVENING.on || EVENING.on)'], ['sunair.ts', 'softBy(SECOND_SKY.on);', '']] });
    old.FIN.READ.on = false; old.T.SKYCOVER.depth = 0.7;
    const now = L.T, kept = L.Air; L.T = old.T; L.Air = old.Air;
    const was = shot(first, null);
    L.T = now; L.Air = kept; L.Air.SECOND_SKY.on = true;
    claim('OFF', count(off[0], off[1]) === 0 && count(off[0], was) === 0 && count(on[0], on[1]) > 5000 && count(on[0], off[0]) > 1000, `switched off a second sun changes ${count(off[0], off[1])} cells (0), and one sun's evening is ${count(off[0], was)} cells off the one with all of it taken out (0); switched on ${count(on[0], on[1])} and ${count(on[0], off[0])}`);
  }
  if (wants('LIVE')) {
    const one = shot({ at: [-7, -26], of: WHITE }, null), two = shot({ at: [-7, -26], of: WHITE }, { at: [7, 30], of: RED, lit: 0.5 });
    const [a, b, g1, g2, l, r] = [at(one, high), at(two, high), at(one, land), at(two, land), at(two, left), at(two, right)];
    claim('LIVE', lum(b) > 2.5 * lum(a) && r[0] - r[2] > 40 && lum(r) > lum(l) + 10 && Math.abs(lum(g2) - lum(g1)) + Math.abs(g2[0] - g1[0]) > 8, `the first down, a red one 7 degrees up: overhead ${say(a)} by one sun, ${say(b)} by two; low toward it ${say(r)}, away from it ${say(l)}; the land ${say(g1)} and ${say(g2)}`);
  }
  if (wants('ONE')) {
    let off = 0;
    for (const up of [30, 3, -20]) { const [a, b] = [shot({ at: [up, -26], of: WHITE }, null), shot({ at: [up, -26], of: WHITE }, { at: [20, 30], of: RED, lit: 0.0005 })]; for (let i = 0; i < W * H; i += 1) if (a[i] !== b[i]) off += 1; }
    claim('ONE', off === 0, `a second sun with no light changes ${off} cells of three pictures (0)`);
  }
  if (wants('ADDED')) {
    const { bothStrong: s, bothInk } = L.Two, near = (a, b) => Math.abs(a - b) < 0.02;
    const ink = bothInk(L.E.pixel(200, 100, 50), 1.4, L.E.pixel(200, 100, 50), 1.1);
    claim('ADDED', near(s(0.5, 0.5), 0.685) && near(s(0.8, 0.2), 0.817) && s(1.3, 0.001) >= 1.3 && s(1.3, 0.001) < 1.301 && s(0.9, 0.9) === 1 && [0, 8, 16].every((k, i) => Math.abs(((ink >>> k) & 255) - [200, 100, 50][i]) <= 1), `two half lights are ${s(0.5, 0.5).toFixed(3)} to the eye (0.685), 0.8 and 0.2 ${s(0.8, 0.2).toFixed(3)} (0.817), 1.3 and a hair ${s(1.3, 0.001).toFixed(3)}; two of one colour ${[0, 8, 16].map((k) => (ink >>> k) & 255).join('/')} (200/100/50)`);
    const [A, B] = [{ at: [30, -26], of: WHITE }, { at: [44, 30], of: RED, lit: 0.5 }];
    const [first, his, both, faint] = [shot(A, null), shot({ at: [-60, -26], of: WHITE }, B), shot(A, B), shot(A, { ...B, lit: 0.004 })];
    for (const [name, r] of [['overhead', high], ['low', left]]) {
      const [a, b, c, d] = [first, his, both, faint].map((p) => at(p, r));
      claim('ADDED', c.every((v, k) => v > Math.max(a[k], b[k]) - 1.5) && lum(c) > lum(a) + 5 && lum(c) < 0.9 * (lum(a) + lum(b)) && Math.abs(lum(d) - lum(a)) < 0.35 * (lum(c) - lum(a)) + 1, `${name}: the first alone ${say(a)}, the second alone ${say(b)}, both ${say(c)}, the first and a faint one ${say(d)}`);
    }
  }
  if (wants('PATH')) {
    // (The light on the water under it: the brightest cells there.)
    const path = (px, from = 0.68, to = 1, W = 256, H = 150) => { const c = []; for (let y = Math.floor(from * H); y < to * H; y += 1) for (let x = Math.floor(0.72 * W); x < 0.9 * W; x += 1) { const p = [0, 8, 16].map((k) => (px[y * W + x] >>> k) & 255); c.push(p); } return c.sort((a, b) => lum(b) - lum(a)).slice(0, 25).reduce((s, p) => s.map((v, k) => v + p[k] / 25), [0, 0, 0]); };
    const low = { at: [4, 30], of: RED, lit: 0.5 };
    const [a, b] = [{ at: [-7, -26], of: RED }, { at: [18, 30], of: WHITE, lit: 0.5 }], over = shot(a, b);
    // (Over an ocean, from its horizon down, at his window's size: the reddest any band of the path is, four rows each, by the cells that stand out of the water beside them.)
    const w = require('./terrain-readable/lib.cjs').worldOf(L, 'ocean', 0).w, pts = L.T.fibonacci(3000);
    let open = null;
    for (let n = 0; n < 3000 && open === null; n += 1) {
      const g = [pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2]], l = Math.hypot(g[0], g[2]), t = [g[2] / l, 0, -g[0] / l], r = [g[1] * t[2] - g[2] * t[1], g[2] * t[0] - g[0] * t[2], g[0] * t[1] - g[1] * t[0]];
      const deep = (d, e) => { const q = g.map((v, i) => v + t[i] * d + r[i] * e), m = Math.hypot(...q); return L.T.sample(w, ...q.map((v) => v / m), 0.01, false) < -0.02; };
      if (Math.abs(g[1]) < 0.5 && [0, 0.03, 0.06, 0.1, 0.15].every((d) => [-0.06, 0, 0.06].every((e) => deep(d, e)))) open = { g, t };
    }
    L.T.SKYCOVER.depth = 0.85;
    const sea = shot(a, b, { W: 600, H: 323, kind: 'ocean', over: open, away: 1.006, user: 0.1 }), { GW, SN, hit, biome } = seen;
    L.T.SKYCOVER.depth = 0.7;
    const water = (x, y) => { const k = Math.floor(y / SN) * GW + Math.floor(x / SN); return [k, k + 1, k + GW, k + GW + 1].every((q) => biome[q] !== 255 && hit[q] === 1); };
    let far = [0, 0, 0], bands = 0;
    for (let y0 = 0; y0 < 315; y0 += 4) {
      const lit = [];
      for (let y = y0; y < y0 + 4; y += 1) for (let x = 320; x < 596; x += 1) {
        if (!water(x, y)) continue;
        const at = (i) => [0, 8, 16].map((k) => (sea[y * 600 + i] >>> k) & 255), p = at(x); if (lum(p) > Math.max(lum(at(x - 4)), lum(at(x + 4))) + 14) lit.push(p); }
      if (lit.length < 12) continue;
      bands += 1;
      const m = [0, 1, 2].map((k) => lit.reduce((q, p) => q + p[k], 0) / lit.length);
      if (process.env.SKY_SAY) console.log('band', y0, lit.length, say(m));
      if (bands === 1 || m[0] - m[1] > far[0] - far[1]) far = m;
    }
    const [down, up, white] = [path(shot({ at: [-7, -26], of: WHITE }, low)), path(shot({ at: [30, -100], of: WHITE }, low)), path(over)];
    claim('PATH', down[0] - down[2] > 45 && up[0] - up[2] > 25 && white[0] - white[2] < 40 && bands > 5 && far[0] - far[1] < 10, `a red sun 4 degrees up lays ${say(down)} with the first down, ${say(up)} with it up; a white one at 18 degrees over a red one gone down ${say(white)}, and over an ocean, where it is reddest of ${bands} bands, ${say(far)}`);
  }
  if (wants('SINKS')) {
    const id = [1, 0, 0, 0, 1, 0, 0, 0, 1], light = (up, lit2) => { const s = Math.sin(up * rad); L.Two.twoFrame(id, [Math.sqrt(1 - s * s), s, 0], { x: 0, y: 0.34, z: Math.sqrt(1 - 0.34 ** 2), lit1: 1, lit2, ink: RED.ink }, WHITE.ink, true); L.Two.levelLit(0, 1, 0); return L.Two.LIT.light; };
    let [step, alone] = [0, 0];
    for (let up = 20; up > -8; up -= 0.1) { step = Math.max(step, Math.abs(light(up, 0.75) - light(up - 0.1, 0.75))); alone = Math.max(alone, Math.abs(1 - light(up, 1e-9))); }
    claim('SINKS', step < 0.006 && Math.abs(light(20, 0.75) - 1) < 1e-6 && Math.abs(light(-8, 0.75) - 0.75) < 1e-6 && alone < 1e-6, `from 1 to ${light(-8, 0.75).toFixed(2)}, a tenth of a degree at a time by ${step.toFixed(4)} at most (0.006); beside a sun with no light by ${alone.toFixed(4)} (0)`);
  }
  if (wants('RINGS')) {
    // (Alone in the sky, 7 degrees up: along a level line out from it, pieces four cells square, where the light still falls off: how many are in one tone of the glow, the sky's own two apart.)
    // (At his window's size: smaller, a step is as narrow as the dots.)
    const [W, H] = [600, 323], px = shot({ at: [7, 0], of: WHITE }, null, { W, H });
    let [cx, cy, top] = [0, 0, 0];
    for (let y = 2; y < 0.5 * H; y += 1) for (let x = 2; x < W - 2; x += 1) { let l = 0; for (let j = -2; j <= 2; j += 1) for (let i = -2; i <= 2; i += 1) l += lum([0, 8, 16].map((k) => (px[(y + j) * W + x + i] >>> k) & 255)); if (l > top) [cx, cy, top] = [x, y, l]; }
    // (A piece's light, the dots evened out: four cells by four, wherever they begin. How even its fall is: the most and the least of it over every four cells, against sixteen about them.)
    const piece = (x, y) => { let l = 0; for (let j = 0; j < 4; j += 1) for (let i = 0; i < 4; i += 1) l += lum([0, 8, 16].map((k) => (px[(y + j) * W + x + i] >>> k) & 255)) / 16; return l; };
    let [level, all] = [0, 0];
    for (const side of [1, -1]) for (let y = cy - 14; y <= cy + 6; y += 4) for (let d = 30; d < 180; d += 1) {
      const p = (n) => piece(cx + side * (d + n), y), slope = (p(-6) - p(10)) / 4;
      if (slope < 2) continue;
      all += 1; if (p(0) - p(4) < 0.4 * slope) level += 1;
    }
    claim('RINGS', all > 200 && level < 0.12 * all, `out from a sun at ${cx},${cy}: the light stands still over ${level} of ${all} pieces of its fall (${((100 * level) / all).toFixed(1)}%, under 12)`);
  }
  if (wants('SHADOW')) {
    const id = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    const share = (lit1, lit2, side) => { L.Two.twoFrame(id, [0, 1, 0], { x: 1, y: 0, z: 0, lit1, lit2, ink: RED.ink }, WHITE.ink, true); return L.Two.shadedSide(side, 1); };
    const [more, less, none, even] = [share(1, 0.6, 0.4), share(0.6, 1, 0.4), share(1, 0.6, 0), share(1, 1, 0.4)];
    claim('SHADOW', more > 0.6 && less < 0.2 && none === 0 && Math.abs(even - 0.4) < 1e-6, `the second's share of the light, 0.4 in the open: ${more.toFixed(2)} in the brighter first's shadow, ${less.toFixed(2)} in its own; ${none} where it has none, ${even.toFixed(2)} by two as bright`);
    // In the picture, from higher up: the cells a cloud's shadow is on against the same ground under a clear sky.
    const from = { away: 1.05, user: 0, kind: 'ocean' }, A = { at: [30, 60], of: WHITE }, B = { at: [30, -60], of: RED, lit: 0.6 };
    const hue = (second, from) => {
      const [clear, cloudy] = [shot(A, second, from), shot(A, second, { ...from, clouds: true })], sum = [0, 0, 0, 0];
      let n = 0;
      for (let i = 0; i < W * H; i += 1) {
        const [p, q] = [clear[i], cloudy[i]].map((c) => [0, 8, 16].map((k) => (c >>> k) & 255));
        const k = lum(q) / Math.max(1, lum(p));
        if (lum(p) < 20 || k > 0.85 || k < 0.45) continue;
        n += 1; sum[0] += p[0]; sum[1] += p[2]; sum[2] += q[0]; sum[3] += q[2];
      }
      return { n, by: (sum[2] / sum[3]) / (sum[0] / sum[1]) };
    };
    L.FIN.READ.on = true;
    const stood = { ...from, away: 1.012 };
    const [one, two, one2, two2] = [hue(null, from), hue(B, from), hue(null, stood), hue(B, stood)];
    L.FIN.READ.on = false;
    claim('SHADOW', one.n > 150 && two.n > 150 && two.by > one.by + 0.04 && one2.n > 100 && two2.n > 100 && two2.by > one2.by + 0.03, `red against blue in the clouds' shadows, over the same in the open: ${one.by.toFixed(3)} by one sun (${one.n} cells), ${two.by.toFixed(3)} by two (${two.n}); close to the ground ${one2.by.toFixed(3)} (${one2.n}) and ${two2.by.toFixed(3)} (${two2.n})`);
  }
  console.log(failed === 0 ? 'check-terrain-second-sky: ok' : `check-terrain-second-sky: ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
}
