// SECOND SUNS, from the ground (Luke, 2026-12-12: "imagine tattoine with two suns"; docs/lanes/second-suns/BRIEF-3.md): a rocky world lit by both its suns. Files it reads
// and plants on (named in full so checks:changed picks it up): app/lib/backdrops/starfieldplus/terrain/two.ts, globe.ts, rest.ts. The bench is Temp/terrain-readable/lib.cjs.
// (How a world gets its second sun, its moons and a giant's ring: Temp/check-omega-second-suns.cjs, 17 and 18.)
//   AIMED   every plant's target text is still in its file
//   ONE     a second sun with next to no light changes nothing: the ground, the sea and the sky are one sun's to a rounding (by day, at dusk, by night, from orbit)
//   HALVES  from orbit each sun lights its own side: where only the second reaches, dark with one sun, it is day; where only the first does, one sun's picture to the bit; where neither, night
//   OWN     the second's side is in its own colour: the same ground under a red one is redder than under a white one, and half as red where both reach
//   STARS   by their heats: of two suns the hotter's light is the bluer and the cooler's the redder, whichever is the first, and white under any two is never green nor purple; so are the clouds of a red and a yellow one
//   DIM     a dimmer second sun's day is dimmer, and still one the ground can be read in (its tones as far apart as by day)
//   SLOPES  low over the land, a slope to the one sun and a slope to the other are lit by each: more of the second's colour on the slopes that face it
//   SEA     two suns, two paths of light on the sea
//   SKY     the sky is the one's that is up: the first down and a red second up is a red day; both down is one sun's night to a shade
//   DISC    the second sun's disc is in the sky over the air's light; the ground covers it once it has set (its glow: Temp/check-terrain-sun-air.cjs)
//   SHADOW  the clouds' shadows are the brighter sun's, and go when that one sets though the other is up
//   EVEN    an evening and a sun that comes: from picture to picture the light goes evenly, with no step, and none as the two change places as the brighter
//   STEADY  the ground stays as still under two suns as under one (check-terrain-readable.cjs's own meter and limits)
//   REST    a view at rest is worked out anew when the second sun has moved or come
// Run: npm run checks -- --names check-terrain-two-suns.cjs   (or: node Temp/check-terrain-two-suns.cjs; --plants runs every plant, four at a time)
const path = require('node:path');
const { spawn } = require('node:child_process');
const { load: loaded, fly, paletteOf, TERRAIN, text } = require('./terrain-readable/lib.cjs');
// (The light of two suns is the readable ground's, off for visitors since 2026-12-23: this is the check of what it is when on.)
const load = (how) => { const one = loaded(how); one.FIN.READ.on = true; return one; };
const { measure } = require('./terrain-readable/flicker.cjs');

const [G, T] = ['globe.ts', 'two.ts'];
const PLANTS = [
  { n: 1, red: 'ONE', what: "the slopes' own light under two suns is not one sun's", at: [[T, '(lit - mu) * RELIEF_SHADE;', '(lit - mu) * RELIEF_SHADE * 0.8;']] },
  { n: 2, red: 'ONE', what: 'a sun with no light lifts the night', at: [[T, 'UNDER + ((mu - UNDER) * lit) / WHOLE_LIT', 'mu']] },
  { n: 3, red: 'HALVES', what: 'the ground goes by its first sun alone', at: [[T, 'return u1 > u2 ? u1 : u2;', 'return m1;']] },
  { n: 4, red: 'OWN', what: "the second's light in no colour", at: [[T, '(HUE[i] - 1) * groundTint', '(HUE[i] - 1) * 0']] },
  { n: 5, red: 'DIM', what: 'a dim sun as bright as the first', at: [[T, 'LIT.light = 1 - (d1 > d2 ? d1 : d2) + (g1 > g2 ? g1 : g2);', 'LIT.light = 1;']] },
  { n: 6, red: 'DIM', what: 'a dim sun lights its ground as dim as a disc far off', at: [[T, 'Math.max(0, lit) ** 0.35 * t', 'Math.max(0, lit) * t']] },
  { n: 7, red: 'SLOPES', what: 'every slope in the level ground’s colour', at: [[G, 'sSide[s] = LIT.side * bare;', 'sSide[s] = LIT.level * bare;']] },
  { n: 8, red: 'SEA', what: 'one path of light', at: [[G, 'if (gl2 > gl) {', 'if (false) {']] },
  { n: 9, red: 'SKY', what: "the sky goes by the first sun's colours alone", at: [[G, 'ofTwo = by2 / (', 'ofTwo = 0 * by2 / ('], [G, 'second.lit2 * (0.05 * twoSky + lightAt(air, mu2))];', '0];'], [G, 'const high2 = second.lit2 * (', 'const high2 = 0 * second.lit2 * (']] },
  { n: 10, red: 'SKY', what: "the sky's light goes with the first sun", at: [[G, 'const dayLit = second === undefined ? dayAt(mu1) : bothStrong(', 'const dayLit = second === undefined ? dayAt(mu1) : Math.min(']] },
  { n: 11, red: 'DISC', what: 'the sky goes over it', at: [[G, 'if (others === null) return;', 'return;']] },
  { n: 13, red: 'SHADOW', what: 'the shadows stay when their sun has set', at: [[G, 'return high * k <= 0 ? -1 : sunward(g, detail, qx, qy, qz, p[0], p[1], p[2], mu, sunLon, drift) * high * k;', 'return sunward(g, detail, qx, qy, qz, p[0], p[1], p[2], Math.max(mu, 0), sunLon, drift);']] },
  { n: 20, red: 'REST', what: 'samples taken by one sun drawn by two', at: [['rest.ts', ' || twoLit(s) !== twoLit(t)', '']] },
  { n: 18, red: 'SHADOW', what: "the first sun's shadows whichever is the brighter", at: [[T, 'lit1 >= lit2 ? [ax, ay, az] : [bx, by, bz]', '[ax, ay, az]']] },
  { n: 19, red: 'EVEN', what: 'each sun sets with a flash', at: [[G, 'mu >= 0 ? 0.5 :', 'mu >= 0 ? 0 :']] },
  { n: 14, red: 'EVEN', what: "a sun's colour is there at once", at: [[T, 'const t = (mu - NIGHT_TO) / 0.2;', 'const t = mu > 0 ? 1 : 0;']] },
  { n: 15, red: 'EVEN', what: 'the shadows jump as the two change places', at: [[T, 'Math.min(1, Math.abs(lit1 - lit2) / 0.005)', '1']] },
  { n: 16, red: 'STEADY', what: 'the colours picked by a dither tied to the screen', at: [[G, '((light * LIGHTS + 0.5) | 0)', 'Math.max(0, ((light * LIGHTS) | 0) - ((BAYER4[(i % width) + 5 * ((i / width) | 0) & 15] * 12) | 0))']] },
  { n: 17, red: 'REST', what: 'a view at rest keeps the light it had', at: [['rest.ts', 'sun > 0.06 || other > 0.06 || ', 'sun > 0.06 || ']] },
];
PLANTS.push(
  { n: 21, red: 'STARS', what: "the second's light by its dye over the first's: clouds green under a red and a yellow sun", at: [[T, 'if (s.heats === undefined) {', 'if (s.ink >= 0) {']] },
  { n: 23, red: 'STARS', what: 'the same, by the clouds alone', at: [[T, 'if (s.heats === undefined) {', 'if (s.ink >= 0) {']] },
  { n: 22, red: 'STARS', what: 'the hotter sun the redder', at: [[T, 'const [a, b] = [lightOf(s.heats[0]), lightOf(s.heats[1])];', 'const [b, a] = [lightOf(s.heats[0]), lightOf(s.heats[1])];']] },
);
const PLANT = Number(process.env.TWO_PLANT ?? 0);

if (process.argv.includes('--plants')) {
  (async () => {
    let bad = 0;
    let next = 0;
    const one = (p) => new Promise((done) => {
      const c = spawn(process.execPath, [__filename], { env: { ...process.env, TWO_PLANT: String(p.n), TWO_ONLY: p.red } });
      let out = '';
      c.stdout.on('data', (d) => (out += d));
      c.stderr.on('data', (d) => (out += d));
      c.on('close', () => {
        const red = out.split('\n').filter((l) => l.startsWith('FAIL'));
        const ok = red.some((l) => l.startsWith(`FAIL ${p.red}`));
        if (!ok) bad += 1;
        console.log(`PLANT ${p.n} (${p.what}): ${ok ? 'red as wanted' : 'NOT RED'}\n    ${(red[0] ?? out.trim().split('\n').pop() ?? '').slice(0, 220)}`);
        done();
      });
    });
    await Promise.all(Array.from({ length: 4 }, async () => { while (next < PLANTS.length) await one(PLANTS[next++]); }));
    console.log(bad === 0 ? 'check-terrain-two-suns --plants: every plant turned its claim red' : `${bad} plant(s) did not`);
    process.exit(bad === 0 ? 0 : 1);
  })();
} else {
  const only = process.env.TWO_ONLY;
  let failed = 0;
  const claim = (name, ok, said) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(7)} ${said}`); if (!ok) failed += 1; };
  const wants = (name) => only === undefined || only === name;
  for (const p of PLANTS) for (const [file, from] of p.at) if (!text(path.join(TERRAIN, file)).includes(from)) claim('AIMED', false, `plant ${p.n}: its text is gone from ${file}: ${from.slice(0, 60)}`);
  if (failed === 0) claim('AIMED', true, `${PLANTS.length} plants, each text in its file`);
  const L = load({ plants: PLANTS.find((p) => p.n === PLANT)?.at ?? [] });
  const RED = L.E.pixel(255, 90, 60);
  const WHITE = L.E.pixel(255, 250, 240);
  const lum = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
  const redness = (c) => (c & 255) / (1 + (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255));
  const mean = (list) => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);
  /** How many cells are another colour, by more than `by` of 255 in red, green or blue. */
  const differ = (a, b, by = 0) => { let n = 0; for (let i = 0; i < a.length; i += 1) if ([0, 8, 16].some((k) => Math.abs(((a[i] >>> k) & 255) - ((b[i] >>> k) & 255)) > by)) n += 1; return n; };
  /** The way to a sun `high` (its sine) over the place, `round` (degrees) to the right of ahead. */
  const way = ({ g, t, right }, [high, round]) => {
    const [c, s] = [Math.cos((round * Math.PI) / 180), Math.sin((round * Math.PI) / 180)];
    const flat = Math.sqrt(1 - high * high);
    return g.map((v, i) => v * high + (t[i] * c + right[i] * s) * flat);
  };
  const [W, H] = [320, 180];
  /** A picture of a world (with what its samples were): its first sun at `a`, its second at `b` ([high, round]) as `two` says; none: one sun. */
  const shot = (conf, a, b = null, two = {}, paint = null) => {
    let out = null;
    fly(L, { kind: 'temperate', path: 'still', away: 1.012, frames: 1, W, H, clouds: false, ...conf, suns: (n, at) => {
      if (paint !== null && n >= 0) paint(at.px);
      const first = way(at, a);
      if (b === null) return { first };
      const [x, y, z] = way(at, b);
      return { first, second: { x, y, z, lit1: 1, lit2: 1, ink: RED, ...two, ...(two.discs === undefined ? {} : { discs: two.discs.map((d) => ({ dx: x, dy: y, dz: z, ...d })) }) } };
    } }, (f) => { out = { px: f.px.slice(), hit: Uint8Array.from(f.probe.sHit), biome: Uint8Array.from(f.probe.sBiome), mu: Float32Array.from(f.probe.sMu), at: { ...f.probe.PROBE_AT }, shade: Float32Array.from(f.probe.sShade) }; });
    return out;
  };
  /** Which cells are ground (a whole block of it, from the samples round each). */
  const groundOf = (s) => {
    const { GW, SN } = s.at;
    const out = new Uint8Array(W * H);
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
      const k = Math.floor(y / SN) * GW + Math.floor(x / SN);
      if ([k, k + 1, k + GW, k + GW + 1].every((n) => s.biome[n] !== 255 && s.hit[n] === 1)) out[y * W + x] = 1;
    }
    return out;
  };
  const over = (s, cells, f) => { const list = []; for (let i = 0; i < cells.length; i += 1) if (cells[i]) list.push(f(s.px[i], i)); return list; };

  if (wants('ONE')) {
    const least = { lit2: 0.0021 };
    const views = [['by day', {}, [0.6, 40], [0.5, -60]], ['at dusk', {}, [0.03, 20], [0.5, -60]], ['by night', {}, [-0.4, 20], [0.7, -60]], ['from orbit', { away: 2.2 }, [0.1, 90], [0.1, -90]], ['with clouds', { clouds: true, kind: 'ocean' }, [0.4, 40], [0.3, -60]]];
    const off = views.map(([name, conf, a, b]) => [name, differ(shot(conf, a).px, shot(conf, a, b, least).px, 2)]);
    claim('ONE', off.every(([, n]) => n <= 60), `a second sun with next to no light: cells that changed of ${W * H}: ${off.map((o) => o.join(' ')).join(', ')} by more than 2 of 255 (60 at most: a thousandth, the edges of the mirrored sky's bands)`);
  }
  if (wants('HALVES') || wants('OWN') || wants('DIM')) {
    const orbit = { away: 2.2 };
    const [a, b] = [[0.1, 90], [0.1, -90]];
    const one = shot(orbit, a);
    const other = shot(orbit, b);
    const both = shot(orbit, a, b);
    const white = shot(orbit, a, b, { ink: WHITE });
    const ground = groundOf(one);
    const muAt = (s, i) => { const { GW, SN } = s.at; return s.mu[Math.floor(Math.floor(i / W) / SN) * GW + Math.floor((i % W) / SN)]; };
    const cells = (f) => Uint8Array.from(ground, (g, i) => (g && f(muAt(one, i), muAt(other, i)) ? 1 : 0));
    const [hers, his, none, shared] = [cells((x, y) => x < -0.15 && y > 0.25), cells((x, y) => y < -0.15 && x > 0.25), cells((x, y) => x < -0.06 && y < -0.06), cells((x, y) => x > 0.05 && y > 0.05)];
    const count = (c) => c.reduce((n, v) => n + v, 0);
    if (wants('HALVES')) {
      const [was, is] = [mean(over(one, hers, lum)), mean(over(both, hers, lum))];
      const same = over(both, his, (c, i) => (c === one.px[i] ? 1 : 0));
      const night = over(both, none, (c, i) => Math.abs(lum(c) - lum(one.px[i])));
      claim('HALVES', count(hers) > 1500 && count(his) > 1500 && is > 3 * was && mean(same) > 0.98 && (night.length === 0 || mean(night) < 2), `where only the second sun reaches ${was.toFixed(0)} of light became ${is.toFixed(0)}; where only the first does ${(100 * mean(same)).toFixed(1)}% of the cells are one sun's; where neither, ${mean(night).toFixed(1)} off its night`);
    }
    if (wants('OWN')) {
      const more = (c) => mean(over(both, c, redness)) - mean(over(white, c, redness));
      claim('OWN', more(hers) > 0.06 && more(shared) > 0.2 * more(hers) && more(shared) < 0.85 * more(hers) && Math.abs(more(his)) < 0.005, `under a red sun beside a white one its side is ${more(hers).toFixed(3)} redder, where both reach ${more(shared).toFixed(3)}, the first's own side ${more(his).toFixed(3)}`);
    }
    if (wants('DIM')) {
      const at = (lit2) => shot(orbit, a, b, { lit2, ink: WHITE });
      const [full, half, tenth] = [1, 0.4, 0.15].map((lit2) => over(at(lit2), hers, lum));
      const spread = (list) => { const m = mean(list); return Math.sqrt(mean(list.map((v) => (v - m) ** 2))) / m; };
      claim('DIM', mean(half) < 0.85 * mean(full) && mean(tenth) < 0.85 * mean(half) && mean(tenth) > 0.4 * mean(full) && spread(tenth) > 0.9 * spread(full), `its day ${mean(full).toFixed(0)}, ${mean(half).toFixed(0)}, ${mean(tenth).toFixed(0)} as it is 1, 0.4 and 0.15 as bright; the ground's tones as far apart (${spread(full).toFixed(2)}, ${spread(tenth).toFixed(2)})`);
    }
  }
  if (wants('STARS')) {
    const pal = L.dyes.SUN_HEAT.map((name) => paletteOf(L, true)[name]);
    const inkAt = (h) => pal[Math.min(pal.length - 1, Math.floor(h * pal.length))];
    const rgb = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
    // (How far green stands out of the way from red to blue: over both of them, or under both.)
    const off = ([r, g, b]) => Math.max(0, g - Math.max(r, b), Math.min(r, b) - g);
    let [wrong, most, pairs] = [0, 0, 0];
    for (let i = 0; i <= 20; i += 1) for (let j = 0; j <= 20; j += 1) if (i !== j) {
      const [h1, h2] = [i / 20, j / 20];
      L.Two.twoFrame([1, 0, 0, 0, 1, 0, 0, 0, 1], [0, 0, 1], { x: 0, y: 1, z: 0, lit1: 1, lit2: 1, ink: inkAt(h2), heats: [h1, h2] }, inkAt(h1), true);
      const [r, g, b] = rgb(L.Two.inTwo(L.E.pixel(180, 180, 180), 1));
      pairs += 1;
      if (h2 > h1 ? !(b > r) : !(r > b)) wrong += 1;
      most = Math.max(most, off([r, g, b]));
    }
    if (PLANT !== 23) claim('STARS', wrong === 0 && most <= 6, `white in the second's light, ${pairs} pairs of suns: ${wrong} where the hotter is not the bluer, green out of the way from red to blue by ${most} of 255 at most (6)`);
    // (Without the high air's own light, which has its own check, `check-terrain-overhead.cjs` CLOUDS: here it is asked of the two suns' light on them.)
    if (L.High !== undefined) L.High.HIGH_AIR.on = false;
    // The clouds themselves, against the same sky by the one sun: under a red one and a yellow none goes green, under a yellow one and a red none goes blue. (A rosy sky and a pale blue cloud run together to a little violet, and may.)
    const cast = [[0.03, 0.42, ([r, g, b]) => g - Math.max(r, b)], [0.42, 0.03, ([r, , b]) => b - r]].map(([h1, h2, by]) => {
      const conf = { kind: 'ocean', away: 1.006, clouds: true, sunInk: inkAt(h1) };
      const s = shot(conf, [0.09, -25], [0.37, 25], { ink: inkAt(h2), heats: [h1, h2] });
      const alone = shot(conf, [0.09, -25]);
      // (Two lights in one air are added since 2026-12-25: a colour the sky of either has when that sun is alone there may be in it; one that neither has may not. Against its light: the two's sky is the brighter.)
      const his = shot({ ...conf, sunInk: inkAt(h2) }, [0.37, 25]);
      const cast = (c) => by(rgb(c)) / (12 + 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255));
      const ground = groundOf(s);
      let [n, sky] = [0, 0];
      for (let i = 0; i < W * H; i += 1) if (!ground[i]) { sky += 1; if (by(rgb(s.px[i])) > 12 && cast(s.px[i]) > 0.04 + Math.max(0, cast(alone.px[i]), cast(his.px[i]))) n += 1; }
      return [n, sky];
    });
    claim('STARS', cast.every(([n, sky]) => sky > 5000 && n < 0.01 * sky), `cells of the sky and its clouds gone green under a red sun and a yellow one: ${cast[0].join(' of ')}; gone blue under a yellow one and a red: ${cast[1].join(' of ')} (under one in a hundred)`);
    if (L.High !== undefined) L.High.HIGH_AIR.on = true;
  }
  if (wants('SLOPES')) {
    // The suns either side of the way: a red second one on the left. A cell's own colour under it against a white one: how much of its light is the second's.
    const land = { kind: 'airless', away: 1.03 };
    const [a, b] = [[0.2, 90], [0.2, -90]];
    const both = shot(land, a, b);
    const white = shot(land, a, b, { ink: WHITE });
    const [left, right] = [shot(land, b), shot(land, a)];
    const ground = groundOf(both);
    // (Lit by the left one alone and not the right: a slope that faces left.)
    const to = (x, y) => Uint8Array.from(ground, (g, i) => (g && lum(x.px[i]) > 1.25 * lum(y.px[i]) ? 1 : 0));
    const more = (c) => mean(over(both, c, (v, i) => redness(v) - redness(white.px[i])));
    const [l, r] = [to(left, right), to(right, left)];
    claim('SLOPES', more(l) > 1.6 * more(r) && l.reduce((n, v) => n + v, 0) > 300, `a slope to the red sun is ${more(l).toFixed(3)} redder for it, one to the other ${more(r).toFixed(3)}`);
  }
  if (wants('SEA') || wants('DISC')) {
    // Over open sea: both suns ahead, 30 degrees either side.
    const w = require('./terrain-readable/lib.cjs').worldOf(L, 'ocean', 0).w;
    const pts = L.T.fibonacci(3000);
    let sea = null;
    for (let n = 0; n < 3000 && sea === null; n += 1) {
      const g = [pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2]];
      if (Math.abs(g[1]) > 0.5) continue;
      const l = Math.hypot(g[0], g[2]);
      const t = [g[2] / l, 0, -g[0] / l];
      const away = (d, s) => { const r = [g[1] * t[2] - g[2] * t[1], g[2] * t[0] - g[0] * t[2], g[0] * t[1] - g[1] * t[0]]; const q = g.map((v, i) => v + t[i] * d + r[i] * s); const m = Math.hypot(...q); return L.T.sample(w, ...q.map((v) => v / m), 0.01, false); };
      if ([0, 0.03, 0.06, 0.1, 0.15].every((d) => [-0.06, 0, 0.06].every((s) => away(d, s) < -0.02))) sea = { g, t };
    }
    const conf = { kind: 'ocean', over: sea, away: 1.01 };
    const [a, b] = [[0.12, -22], [0.12, 22]];
    if (wants('SEA')) {
      const [one, both] = [shot(conf, a), shot(conf, a, b)];
      const ground = groundOf(one);
      const dashes = (s, half) => over(s, ground, (c, i) => (i % W >= W / 2) === half && lum(c) > 110 ? 1 : 0).reduce((n, v) => n + v, 0);
      const [l1, r1, l2, r2] = [dashes(one, false), dashes(one, true), dashes(both, false), dashes(both, true)];
      claim('SEA', Math.max(l1, r1) > 40 && Math.min(l1, r1) < 5 && Math.min(l2, r2) > 0.4 * Math.max(l1, r1), `bright dashes left and right: ${l1} and ${r1} with one sun, ${l2} and ${r2} with two`);
    }
    if (wants('DISC')) {
      const [x, y] = [230, 30];
      const disc = (lit) => ({ x, y, r: 3, ink: RED, lit, shows: 1 });
      const paint = (px) => { for (let j = -3; j <= 3; j += 1) for (let i = -3; i <= 3; i += 1) if (i * i + j * j < 9) px[(y + j) * W + x + i] = RED; };
      const sky = shot(conf, a, b).px;
      const s = shot(conf, a, b, { discs: [disc(1)] }, paint).px;
      const set = (() => { const yy = 150; const p = (px) => { px[yy * W + x] = RED; }; const down = [-0.1, 22]; return differ(shot(conf, a, down, { discs: [{ ...disc(1), y: yy }] }, p).px, shot(conf, a, down, {}).px); })();
claim('DISC', lum(s[y * W + x]) > lum(sky[y * W + x]) + 30 && set === 0, `its middle ${lum(s[y * W + x]).toFixed(0)} against the sky's ${lum(sky[y * W + x]).toFixed(0)}; set, ${set} cells of it over the ground`);
    }
  }
  if (wants('SKY')) {
    // (The first one white, whatever that world's own is: the second's red has to show beside it.)
    const conf = { away: 1.006, sunInk: WHITE };
    const skyOf = (s) => { const g = groundOf(s); const v = []; for (let y = 0; y < 50; y += 1) for (let x = 0; x < W; x += 1) if (!g[y * W + x]) v.push(s.px[y * W + x]); return v; };
    const day = skyOf(shot(conf, [0.5, 60]));
    const his = skyOf(shot(conf, [-0.4, 60], [0.5, -60]));
    const both = skyOf(shot(conf, [0.5, 60], [0.5, -60]));
    const plain = skyOf(shot(conf, [-0.4, 60]));
    const down = skyOf(shot(conf, [-0.4, 60], [-0.4, -60]));
    const r = (v) => mean(v.filter((c) => lum(c) > 4).map(redness));
    const l = (v) => mean(v.map(lum));
    claim('SKY', l(his) > 0.7 * l(day) && r(his) > r(day) + 0.135 && r(both) > r(day) + 0.012 && r(both) < r(his) - 0.012 && Math.abs(l(down) - l(plain)) < 1.5 && l(plain) < 0.4 * l(day), `a red second sun up and the first down: light ${l(his).toFixed(0)} (the first's day ${l(day).toFixed(0)}), red ${r(his).toFixed(2)}; the first's ${r(day).toFixed(2)}, both ${r(both).toFixed(2)}; both down ${l(down).toFixed(1)} against one sun's night ${l(plain).toFixed(1)}`);
  }
  if (wants('SHADOW')) {
    const conf = { away: 1.05, clouds: true, kind: 'ocean' };
    const share = (s) => { const g = Array.from(s.biome, (b, k) => b !== 255 && s.hit[k] === 1); let [n, all] = [0, 0]; g.forEach((v, k) => { if (v) { all += 1; if (s.shade[k] > 0.05) n += 1; } }); return n / all; };
    const [a, b] = [[0.5, 60], [0.5, -60]];
    const one = share(shot(conf, a));
    const both = shot(conf, a, b, { lit2: 0.5 });
    const swapped = shot(conf, a, b, { lit1: 0.5 });
    const off = (x, y) => mean(Array.from(x.shade, (v, k) => (x.biome[k] === 255 ? 0 : Math.abs(Math.max(0, v) - Math.max(0, y.shade[k])))));
    const set = share(shot(conf, [-0.25, 60], b, { lit2: 0.5 }));
    claim('SHADOW', one > 0.03 && Math.abs(share(both) - one) < 0.005 && Math.abs(share(swapped) - one) < 0.1 && off(swapped, both) > 0.02 && set < 0.002, `shadow over ${(100 * one).toFixed(1)}% of the ground by one sun, ${(100 * share(both)).toFixed(1)}% with a dimmer second; the second the brighter, ${(100 * share(swapped)).toFixed(1)}% and elsewhere (${off(swapped, both).toFixed(3)} off); the brighter set, ${(100 * set).toFixed(1)}%`);
  }
  if (wants('EVEN')) {
    // Every picture's light and colour against the one before, the sky's and the whole's: the most either steps.
    const run = (conf, frames, suns) => {
      let was = null;
      const steps = [];
      let rose = -Infinity;
      fly(L, { kind: 'temperate', path: 'still', away: 1.02, frames, W, H, clouds: false, ...conf, suns: (n, at) => suns(Math.max(0, n) / (frames - 1), at) }, (f) => {
        // (A view at rest is worked out over four pictures: every fourth is asked.)
        if (f.n % 4 !== 0) return;
        const now = [0, 0, 0, 0, 0, 0];
        for (let i = 0; i < f.px.length; i += 1) { if (i >= 48 * W && i < f.px.length / 2) continue; const k = i < 48 * W ? 0 : 3; now[k] += f.px[i] & 255; now[k + 1] += (f.px[i] >>> 8) & 255; now[k + 2] += (f.px[i] >>> 16) & 255; }
        const v = now.map((x, k) => x / (k < 3 ? 48 * W : f.px.length / 2));
        // (How much the sky's light goes up, from one to the next: a sun going down never lights it.)
        if (was !== null) rose = Math.max(rose, 0.3 * (v[0] - was[0]) + 0.59 * (v[1] - was[1]) + 0.11 * (v[2] - was[2]));
        if (was !== null) steps.push([0, 3].map((k) => Math.max(...[0, 1, 2].map((c) => Math.abs(v[k + c] - was[k + c])))));
        if (process.env.TWO_SAY) console.log(f.n, steps.at(-1)?.map((x) => x.toFixed(1)).join('/'), v.map((x) => x.toFixed(1)).join(' '));
        was = v;
      });
      return { rose, sky: Math.max(...steps.map((x) => x[0])), ground: Math.max(...steps.map((x) => x[1])) };
    };
    const two = (at, b, more) => { const [x, y, z] = way(at, b); return { x, y, z, lit1: 1, lit2: 0.6, ink: RED, ...more }; };
    const evening = run({}, 200, (k, at) => ({ first: way(at, [0.3 - 0.6 * k, 20]), second: two(at, [0.45 - 0.75 * k, -20]) }));
    const comes = run({}, 160, (k, at) => ({ first: way(at, [-0.3, 60]), second: two(at, [0.5, -20], { lit2: 0.3 * k }) }));
    // One sun's own, for the measure: the sun that sets, the one that rises, and clouds with nothing changing but themselves.
    const sets = run({}, 200, (k, at) => ({ first: way(at, [0.45 - 0.75 * k, -20]) }));
    const calm = run({ clouds: true, away: 1.05 }, 80, (k, at) => ({ first: way(at, [0.4, 60]), second: two(at, [0.4, -60], { lit2: 0.9 }) }));
    const place = run({ clouds: true, away: 1.05 }, 80, (k, at) => ({ first: way(at, [0.4, 60]), second: two(at, [0.4, -60], { lit1: 1 - 0.03 * k, lit2: 0.97 + 0.03 * k }) }));
    // A red sun going up over level ground, alone and beside the first: how much of the light is its, and how bright it is, a thousandth of the way at a time.
    let [side, light] = [0, 0];
    for (const [first, lit2] of [[-0.5, 0.6], [0.4, 0.6], [0.4, 1]]) {
      const id = [1, 0, 0, 0, 1, 0, 0, 0, 1];
      const at = (high) => { L.Two.twoFrame(id, [Math.sqrt(1 - first * first), first, 0], { x: 0, y: high, z: Math.sqrt(1 - high * high), lit1: 1, lit2, ink: RED }, WHITE, true); L.Two.levelLit(0, 1, 0); return { ...L.Two.LIT }; };
      for (let h = -0.4; h < 0.9; h += 0.001) { const [a, b] = [at(h), at(h + 0.001)]; side = Math.max(side, Math.abs(a.side - b.side)); light = Math.max(light, Math.abs(a.light - b.light)); }
    }
    claim('EVEN', side < 0.02 && light < 0.01, `a sun going up, a thousandth of the way at a time: its share of the ground's light steps ${side.toFixed(4)} at most (0.02), the brightness ${light.toFixed(4)} (0.01)`);
    claim('EVEN', evening.sky < 27 && sets.sky < 27 && evening.rose < 4 && sets.rose < 4 && evening.ground < 1.25 * sets.ground && comes.sky < 40 && comes.ground < 40 && place.ground < calm.ground + 2.4, `the most the light steps in four pictures, of 255: the sky over an evening of two suns ${evening.sky.toFixed(1)} (one sun's ${sets.sky.toFixed(1)}; 27 for either), going up again by ${evening.rose.toFixed(1)} at most (one sun's ${sets.rose.toFixed(1)}; 4 for either), the ground ${evening.ground.toFixed(1)} (one sun's ${sets.ground.toFixed(1)}: the sea's own tones); a sun that comes by night ${comes.sky.toFixed(1)} and ${comes.ground.toFixed(1)} (40 for either); two changing places as the brighter, clouds over the land ${place.ground.toFixed(1)} (nothing changing ${calm.ground.toFixed(1)})`);
  }
  if (wants('STEADY')) {
    const suns = (n, at) => { const [x, y, z] = way(at, [0.35, 50]); return { first: way(at, [0.5, -70]), second: { x, y, z, lit1: 1, lit2: 0.6, ink: RED } }; };
    for (const [kind, nth, drag, down] of [['temperate', 0, 1.6, 25], ['ice', 1, 1.6, 18]]) {
      const a = measure(L, { kind, nth, path: 'drag', away: 1.012, frames: 10, skip: 40, suns });
      const b = measure(L, { kind, nth, path: 'down', away: 1.006, frames: 90, suns });
      claim('STEADY', a.change <= drag && b.change <= down, `${kind}: dragged low ${a.change}% of the ground changes a picture (${drag} at most), coming down ${b.change}% (${down})`);
    }
  }
  if (wants('REST')) {
    const R = require('./terrain-bake2/loader.cjs');
    const { apart } = R.makeLoader(PLANT === 17 || PLANT === 20 ? (() => { const fs = require('node:fs'); const os = require('node:os'); const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'two-')), 'rest.ts'); const [[, from, to]] = PLANTS.find((p) => p.n === PLANT).at; fs.writeFileSync(file, text(path.join(TERRAIN, 'rest.ts')).replace(from, to)); return { [path.join(TERRAIN, 'rest.ts')]: file }; })() : {})(path.join(TERRAIN, 'rest.ts'));
    const view = { cx: 1, cy: 1, r: 9, away: 2, lx: 1, ly: 0, lz: 0, spin: 0, tilt: 0, weather: null, manmade: false };
    const second = { x: 0, y: 1, z: 0, lit1: 1, lit2: 0.5, ink: RED };
    const [still, moved, come, gone] = [{ ...view, second }, { ...view, second: { ...second, x: 0.1 } }, { ...view, second: { ...second, lit2: 0.6 } }, view].map((v) => apart({ ...view, second }, v));
    const comes = apart({ ...view, second: { ...second, lit2: 0.0019 } }, { ...view, second: { ...second, lit2: 0.0021 } });
    claim('REST', comes === Infinity && still === 0 && moved === Infinity && come === Infinity && gone === Infinity && apart(view, { ...view }) === 0, `the same light: ${still}; its second sun moved, brighter, gone, its first light come: ${[moved, come, gone, comes].join(', ')}`);
  }
  console.log(failed === 0 ? 'check-terrain-two-suns: ok' : `check-terrain-two-suns: ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
}
