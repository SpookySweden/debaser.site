// SECOND SUNS 4: the light that is left when a world's suns are down (Luke, 2026-12-23: "i think i still see some strong shadows after the sun is set tho, if those exist they should come
// from moonlight"; docs/lanes/second-suns/FEEDBACK-4.md). Files it reads and plants on (named in full so checks:changed picks it up): app/lib/backdrops/starfieldplus/terrain/nightlight.ts,
// globe.ts, app/lib/backdrops/starfieldplus/draw-bodies.ts. The bench is Temp/terrain-readable/lib.cjs; WHERE stands in the real galaxy (Temp/SECOND-SUNS/stage.cjs).
//   AIMED   every plant's target text is still in its file
//   SHADOW  a cloud's shadow is as strong as the light it blocks: fainter and fainter as the sun sinks, none once it is down
//   SOFT    after that the light is the whole sky's: slopes differ by a hair, and what is dark by its own stuff by much less than by day
//   GENTLE  by a low sun a gentle slope is level ground: no wide patch goes dark at once
//   SEA     the sea is the sky's mirror: toward the glow it has its light and colour, away from it the dark sky's; and it comes to it evenly, never at once
//   MOON    a full moon lights the slopes that face it, cool; a new one next to nothing; one under the horizon nothing at all, to the bit
//   THROWS  a moon throws the clouds' shadows, longer the lower it stands; with no moon nothing does
//   STRONG  of two moons the brighter one's light counts
//   CROSS   two moons changing places as the brighter, on two sides of the sky: the light goes over evenly, and no shadow flips
//   ENTER   coming down into the air at dusk nothing flashes
//   HANDED  every light in that sky is handed on to other grounds, the strongest first
//   STARS   with no moon the land is dark, nearly flat, and its great shapes can just be read
//   NIGHT   one whole night, the sun going down, a moon coming up and over: from picture to picture no step, on the ground or in the sky
//   WHERE   in the galaxy itself: the light comes from where the moon is drawn, and by its phase
// Run: npm run checks -- --names check-terrain-night-light.cjs   (or: node Temp/check-terrain-night-light.cjs; --plants runs every plant, four at a time)
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { load, fly, TERRAIN, text } = require('./terrain-readable/lib.cjs');

const [N, G, B] = ['nightlight.ts', 'globe.ts', '../draw-bodies.ts'];
const PLANTS = [
  { n: 1, red: 'SHADOW', what: "a cloud's shadow kept after sunset", at: [[N, 'shadowBy = (mu: number): number => smooth(mu / 0.24)', 'shadowBy = (_: number): number => 1'], [G, 'cover <= 0 && shade > SHADOW_FROM && mu > 0', 'cover <= 0 && shade > SHADOW_FROM'], [G, 'if (!clouded && m00 <= 0 && m10 <= 0 && m01 <= 0 && m11 <= 0) continue;', ''], [N, 'smooth((0.2 - mu) / 0.26)', '0 * mu']] },
  { n: 2, red: 'SOFT', what: 'the dusk lights its slopes as a sun does', at: [[N, '(0.94 + 0.12 * (h / HAIRS))', '(0.3 + 1.4 * (h / HAIRS))']] },
  { n: 3, red: 'GENTLE', what: 'every slope in its own tone, however gentle', at: [[N, 'const GENTLE = 0.85;', 'const GENTLE = 0.05;']] },
  { n: 4, red: 'SEA', what: 'the sea keeps its own colour', at: [[N, 'smooth((0.3 - mu) / 0.32)', '0 * mu']] },
  { n: 5, red: 'SEA', what: 'it mirrors the sky behind you', at: [[G, 'rx * ax + ry * ay + rz * az) / (Math.PI * 2)) * SKY_ROUND;', 'rx * ax + ry * ay + rz * az) / (Math.PI * 2) + 0.5) * SKY_ROUND;']] },
  { n: 6, red: 'MOON', what: 'a moon under the horizon that still lights', at: [[N, 'smooth((mu + 0.01) / 0.14)', '1 + 0 * mu'], [G, 'moonUp <= -0.02 || moonOn <= 0 ? 0 :', '']] },
  { n: 7, red: 'MOON', what: 'a new moon that lights like a full one', at: [[N, 'Math.max(0, full) ** 1.8', '1 + 0 * full']] },
  { n: 8, red: 'MOON', what: 'its light falls on every slope alike', at: [[G, 'moonOn = moonOn + ((nx * moonX', 'moonOn = moonOn + 0 * ((nx * moonX']] },
  { n: 9, red: 'THROWS', what: 'no shadows by a moon', at: [[G, '1 - 2.2 * Math.max(0, sunward(cast', '1 - 0 * Math.max(0, sunward(cast']] },
  { n: 16, red: 'THROWS', what: 'as long under a high moon as under a low one', at: [[N, 'Math.min(2.4, 0.32 / Math.max(0.1, mu))', '1 + 0 * mu']] },
  { n: 10, red: 'STRONG', what: 'the first of them counts', at: [[G, 'o.strength > moon.strength)', 'false)']] },
  { n: 17, red: 'CROSS', what: 'the brighter one takes all at once', at: [[N, 'smooth((first - next) / 0.2)', '1 + 0 * (first - next)']] },
  { n: 18, red: 'ENTER', what: "the sea's day tone on at the top of the air", at: [[G, '(mu > 0.12 ? 1 : skyS); //', '1; //']] },
  { n: 19, red: 'HANDED', what: 'as they come', at: [[N, 'LIGHTS_THERE.sort((a, b) => b.strength - a.strength);', '']] },
  { n: 11, red: 'STARS', what: 'no starlight', at: [[N, 'const STARLIGHT = [0.1, 0.115, 0.145];', 'const STARLIGHT = [0, 0, 0];']] },
  { n: 12, red: 'NIGHT', what: 'a moon switched on as it rises', at: [[N, 'smooth((mu + 0.01) / 0.14)', '(mu > 0 ? 1 : 0)']] },
  { n: 13, red: 'NIGHT', what: 'the dusk comes at once', at: [[N, 'smooth((0.2 - mu) / 0.26)', '(mu < 0.02 ? 1 : 0)'], [N, 'smooth((0.3 - mu) / 0.32)', '(mu < 0.02 ? 1 : 0)']] },
  { n: 14, red: 'WHERE', what: 'the light from the other side of the sky', at: [[B, 'lights.push({ x: (x * face.rx + y * face.ry + z * face.rz) / far,', 'lights.push({ x: -(x * face.rx + y * face.ry + z * face.rz) / far,']] },
  { n: 15, red: 'WHERE', what: 'full when it is new', at: [[B, 'const full = (1 + (at.x', 'const full = (1 - (at.x']] },
];
const PLANT = Number(process.env.NIGHT_PLANT ?? 0);

if (process.argv.includes('--plants')) {
  (async () => {
    let [bad, next] = [0, 0];
    const one = (p) => new Promise((done) => {
      const c = spawn(process.execPath, [__filename], { env: { ...process.env, NIGHT_PLANT: String(p.n), NIGHT_ONLY: p.red } });
      let out = '';
      c.stdout.on('data', (d) => (out += d));
      c.stderr.on('data', (d) => (out += d));
      c.on('close', () => {
        const red = out.split('\n').filter((l) => l.startsWith('FAIL'));
        const ok = red.some((l) => l.startsWith(`FAIL ${p.red}`));
        if (!ok) bad += 1;
        console.log(`PLANT ${p.n} (${p.what}): ${ok ? 'red as wanted' : 'NOT RED'}\n    ${(red[0] ?? out.trim().split('\n').slice(-2).join(' / ')).slice(0, 300)}`);
        done();
      });
    });
    await Promise.all(Array.from({ length: 4 }, async () => { while (next < PLANTS.length) await one(PLANTS[next++]); }));
    console.log(bad === 0 ? 'check-terrain-night-light --plants: every plant turned its claim red' : `${bad} plant(s) did not`);
    process.exit(bad === 0 ? 0 : 1);
  })();
} else {
  const only = process.env.NIGHT_ONLY;
  let failed = 0;
  const claim = (name, ok, said) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(7)} ${said}`); if (!ok) failed += 1; };
  const wants = (name) => only === undefined || only === name;
  for (const p of PLANTS) for (const [file, from] of p.at) if (!text(path.join(TERRAIN, file)).includes(from)) claim('AIMED', false, `plant ${p.n}: its text is gone from ${file}: ${from.slice(0, 60)}`);
  if (failed === 0) claim('AIMED', true, `${PLANTS.length} plants, each text in its file`);
  const planted = (PLANTS.find((p) => p.n === PLANT)?.at ?? []).filter(([f]) => f !== B);
  const L = load({ plants: planted });
  const NL = require('./terrain-bake2/loader.cjs');
  void NL;
  const [WHITE, COOL] = [L.E.pixel(255, 250, 240), L.E.pixel(170, 195, 240)];
  const lum = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
  const warm = (c) => ((c & 255) - ((c >>> 16) & 255)) / (12 + (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255));
  const mean = (list) => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);
  const spread = (list) => { const m = mean(list); return Math.sqrt(mean(list.map((x) => (x - m) ** 2))); };
  const [W, H] = [320, 180];
  const way = ({ g, t, right }, [high, round]) => {
    const [c, s] = [Math.cos((round * Math.PI) / 180), Math.sin((round * Math.PI) / 180)];
    return g.map((v, i) => v * high + (t[i] * c + right[i] * s) * Math.sqrt(1 - high * high));
  };
  /** A picture with its sun at `a` and night lights `moons` ([[high, round], strength, ink]). */
  const shot = (conf, a, moons = [], from = L) => {
    let out = null;
    const was = from.T.SKYCOVER.depth;
    from.T.SKYCOVER.depth = 0.85;
    fly(from, { kind: 'temperate', path: 'still', away: 1.006, frames: 1, W, H, clouds: false, sunInk: WHITE, ...conf, suns: (n, at) => ({ first: way(at, a), nights: moons.map(([b, strength, ink = COOL]) => { const [x, y, z] = way(at, b); return { x, y, z, ink, strength }; }) }) }, (f) => {
      const { GW, SN } = f.probe.PROBE_AT;
      const cell = (y, x) => Math.floor(y / SN) * GW + Math.floor(x / SN);
      const [ground, kind, shade, mu] = [new Uint8Array(W * H), new Uint8Array(W * H), new Float32Array(W * H), new Float32Array(W * H)];
      for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
        const s = cell(y, x);
        const four = [s, s + 1, s + GW, s + GW + 1];
        if (!four.every((k) => f.probe.sBiome[k] !== 255 && f.probe.sHit[k] === 1)) continue;
        const i = y * W + x;
        ground[i] = 1;
        mu[i] = f.probe.sMu[s];
        // (A whole block of one kind of ground; else 255.)
        kind[i] = four.every((k) => f.probe.sBiome[k] === f.probe.sBiome[s]) ? f.probe.sBiome[s] % 27 : 255;
        shade[i] = f.probe.sShade === undefined ? 0 : Math.min(...four.map((k) => f.probe.sShade[k]));
      }
      out = { px: f.px.slice(), ground, kind, shade, mu };
    });
    from.T.SKYCOVER.depth = was;
    return out;
  };
  const isSea = (k) => k < 3;
  const land = (s, f) => { const v = []; for (let i = 0; i < s.px.length; i += 1) if (s.ground[i] === 1 && s.kind[i] !== 255 && s.kind[i] > 3) v.push(f(s.px[i], i)); return v; };
  /** The most common kinds of land in a picture, and of each its cells' light. */
  const byKind = (s) => { const m = new Map(); land(s, (c, i) => { const k = s.kind[i]; if (!m.has(k)) m.set(k, []); m.get(k).push(lum(c)); }); return [...m.values()].filter((v) => v.length > 300); };
  const FAR = [-0.6, 180];

  if (wants('SHADOW')) {
    const conf = { kind: 'ocean', clouds: true, away: 1.02 };
    const none = load({ plants: [...planted, [G, 'if (cast !== null) cloudRow(bj);', 'if (false) cloudRow(bj);']] });
    const dark = (high) => { const [x, y] = [shot(conf, [high, 60]), shot(conf, [high, 60], [], none)]; let most = 0; const v = []; x.px.forEach((c, i) => { if (x.ground[i] !== 1 || lum(y.px[i]) < 3 || (high < 0 && x.mu[i] > 0)) return; const d = 1 - lum(c) / lum(y.px[i]); if (d > 0.02 && lum(c) < lum(y.px[i]) - 1.5) { v.push(d); most = Math.max(most, d); } }); return { n: v.length, by: mean(v), most }; };
    const all = [0.5, 0.18, 0.08, 0.03, -0.03, -0.12].map(dark);
    claim('SHADOW', all[0].n > 1000 && all[0].by > 0.15 && all[1].by < all[0].by && all[2].by < 0.75 * all[1].by && all[3].by < 0.08 && all[4].n + all[5].n === 0, `a shadow takes ${all.map((x) => (100 * x.by).toFixed(0)).join(', ')}% of the ground's light as its sun sinks from half way up to the horizon and under it; ${all[4].n + all[5].n} cells darkened once it is down`);
  }
  if (wants('SOFT')) {
    const conf = { away: 1.012 };
    const rel = (high) => { const v = byKind(shot(conf, [high, 60])); return mean(v.map((x) => spread(x) / (mean(x) + 1))); };
    const apart = (high) => { const v = byKind(shot(conf, [high, 60])).map(mean); return spread(v) / mean(v); };
    const [day, dusk, dayKinds, duskKinds] = [rel(0.35), rel(-0.06), apart(0.6), apart(-0.06)];
    claim('SOFT', day > 0.1 && dusk < 0.07 && duskKinds < 0.8 * dayKinds && duskKinds > 0.05, `one kind of land differs by ${(100 * day).toFixed(0)}% from slope to slope by day, ${(100 * dusk).toFixed(1)}% in the dusk; the kinds among themselves by ${(100 * dayKinds).toFixed(0)}% and ${(100 * duskKinds).toFixed(0)}%`);
  }
  if (wants('GENTLE')) {
    // Tones handed out by the law itself: every slope within some 7 degrees of level is level ground, one twice as steep is not.
    const Ni = L.Night;
    const level = 1.8;
    const by = (d) => Math.floor(Ni.toneBy(level, level + d)) - Math.floor(level);
    const at = [-1.4, -0.7, -0.3, 0, 0.3, 0.7, 1.4].map(by);
    // ...and on a plain: from one picture to the next of a sinking sun, how much of the land changes by a tone at once.
    let was = null; let most = 0;
    fly(L, { kind: 'temperate', path: 'still', away: 1.006, frames: 120, W, H, clouds: false, sunInk: WHITE, suns: (n, q) => ({ first: way(q, [0.42 - (0.34 * Math.max(0, n)) / 120, 40]) }) }, (f) => { if (f.n % 4 !== 0) return; if (was !== null) { let k = 0; let all = 0; for (let i = 80 * W; i < f.px.length; i += 1) { all += 1; if (Math.abs(lum(f.px[i]) - lum(was[i])) > 14) k += 1; } most = Math.max(most, k / all); } was = f.px.slice(); });
    claim('GENTLE', at.join() === '-1,0,0,0,0,0,1' && most < 0.1, `slopes from -1.4 to 1.4 tones off level are drawn ${at.join(', ')} tones off it; at most ${(100 * most).toFixed(1)}% of the ground changes by a tone in four pictures of a sinking sun (10)`);
  }
  if (wants('SEA')) {
    const w = require('./terrain-readable/lib.cjs').worldOf(L, 'ocean', 0).w;
    const pts = L.T.fibonacci(3000);
    let over = null;
    for (let n = 0; n < 3000 && over === null; n += 1) {
      const g = [pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2]];
      if (Math.abs(g[1]) > 0.5) continue;
      const l = Math.hypot(g[0], g[2]);
      const t = [g[2] / l, 0, -g[0] / l];
      const deep = (d, s) => { const r = [g[1] * t[2] - g[2] * t[1], g[2] * t[0] - g[0] * t[2], g[0] * t[1] - g[1] * t[0]]; const q = g.map((v, i) => v + t[i] * d + r[i] * s); const m = Math.hypot(...q); return L.T.sample(w, ...q.map((v) => v / m), 0.01, false); };
      if ([0, 0.03, 0.06, 0.1, 0.15].every((d) => [-0.06, 0, 0.06].every((s) => deep(d, s) < -0.02))) over = { g, t };
    }
    const conf = { kind: 'ocean', over };
    const cells = (s, f) => { const v = []; for (let y = 66; y < 100; y += 1) for (let x = 60; x < 260; x += 1) { const i = y * W + x; if (s.ground[i] === 1 && isSea(s.kind[i])) v.push(f(s.px[i])); } return v; };
    const [to, off] = [shot(conf, [-0.06, 0]), shot(conf, [-0.06, 180])];
    // (Its colour by the horizon, where it mirrors the sky right over it: farther down its waves turn to the higher sky, which is bluer since that is lit by a sun already down, `overhead.ts`.)
    const strip = (s, rows, ground) => { const v = []; for (let y = rows[0]; y < rows[1]; y += 1) for (let x = 60; x < 260; x += 1) { const i = y * W + x; if ((s.ground[i] === 1) === ground) v.push(warm(s.px[i])); } return mean(v); };
    const [a, b, c, d, mirrored] = [mean(cells(to, lum)), mean(cells(off, lum)), strip(to, [62, 74], true), strip(off, [62, 74], true), strip(to, [46, 58], false)];
    // Evenly: the sea's own mean light, the sun going down.
    const run = []; fly(L, { path: 'still', away: 1.006, frames: 160, W, H, clouds: false, sunInk: WHITE, ...conf, suns: (n, q) => ({ first: way(q, [0.45 - (0.6 * Math.max(0, n)) / 160, 100]) }) }, (f) => { if (f.n % 4 === 0) { let sum = 0; for (let i = 90 * W; i < f.px.length; i += 1) sum += lum(f.px[i]); run.push(sum / (f.px.length - 90 * W)); } });
    const step = Math.max(...run.slice(1).map((x, i) => Math.abs(x - run[i])));
    claim('SEA', a > 1.6 * b && c > d + 0.05 && c > 0.5 * mirrored && step < 9, `after sunset its light is ${a.toFixed(0)} toward the glow and ${b.toFixed(0)} away from it, red over blue ${c.toFixed(2)} and ${d.toFixed(2)} (the sky it mirrors ${mirrored.toFixed(2)}); from day to dusk (${run[0].toFixed(0)} to ${run.at(-1).toFixed(0)}) at most ${step.toFixed(1)} in four pictures (9)`);
  }
  if (wants('MOON') || wants('STARS')) {
    const conf = { away: 1.012 };
    const none = shot(conf, FAR);
    if (wants('MOON')) {
      const [full, left, under] = [shot(conf, FAR, [[[0.45, 70], 1]]), shot(conf, FAR, [[[0.45, -110], 1]]), shot(conf, FAR, [[[-0.2, 70], 1]])];
      const [m, l] = [mean(land(full, lum)), mean(land(none, lum))];
      const [face, back] = [[], []];
      land(full, (c, i) => { const d = lum(c) - lum(left.px[i]); if (d > 6) face.push(lum(c)); else if (d < -6) back.push(lum(c)); });
      const off = under.px.reduce((n, c, i) => n + (c === none.px[i] ? 0 : 1), 0);
      const by = [0, 0.1, 0.5, 1].map((x) => L.Night.moonlight(0.006, x));
      claim('MOON', m > 1.8 * l && mean(land(full, warm)) < mean(land(none, warm)) + 0.05 && face.length > 200 && mean(face) > 1.25 * mean(back) && off === 0 && by[0] === 0 && by[1] < 0.03 && by[2] < 0.35 && by[3] === 1, `the land is ${m.toFixed(0)} light by a full one, ${l.toFixed(0)} by none; a slope to it ${mean(face).toFixed(0)}, one from it ${mean(back).toFixed(0)}; under the horizon it changes ${off} cells; new, a tenth, half and full it gives ${by.map((x) => x.toFixed(2)).join(', ')}`);
    }
    if (wants('STARS')) {
      const kinds = byKind(none);
      const flat = mean(kinds.map((v) => spread(v) / (mean(v) + 1)));
      const l = land(none, lum);
      claim('STARS', mean(l) > 8 && mean(l) < 45 && flat < 0.12 && spread(kinds.map(mean)) > 1, `with no moon the land's light is ${mean(l).toFixed(0)} of 255, one kind of it flat to ${(100 * flat).toFixed(1)}%, the kinds ${spread(kinds.map(mean)).toFixed(1)} apart`);
    }
  }
  if (wants('THROWS')) {
    const conf = { kind: 'ocean', clouds: true, away: 1.02 };
    const flat = load({ plants: [...planted, [G, '1 - 2.2 * Math.max(0, sunward(cast', '1 - 0 * Math.max(0, sunward(cast']].filter(([, a], i, all) => all.findIndex(([, b]) => a === b) === i) });
    const thrown = (high) => { const m = [[[high, 60], 1]]; const [x, y] = [shot(conf, FAR, m), shot(conf, FAR, m, flat)]; return Uint8Array.from(x.px, (c, i) => (x.ground[i] === 1 && lum(c) < lum(y.px[i]) - 3 ? 1 : 0)); };
    const [a, b] = [thrown(0.7), thrown(0.25)];
    const n = (v) => v.reduce((x, y) => x + y, 0);
    let same = 0; a.forEach((x, i) => { if (x === 1 && b[i] === 1) same += 1; });
    const [x, y] = [shot(conf, FAR), shot(conf, FAR, [], flat)];
    const none = x.px.reduce((k, c, i) => k + (c === y.px[i] ? 0 : 1), 0);
    claim('THROWS', n(a) > 400 && n(b) > 200 && n(a) + n(b) - 2 * same > 0.4 * n(b) && L.Night.thrownBy(0.25) > 2 * L.Night.thrownBy(0.7) && none === 0, `${n(a)} cells in a high moon's shadows, ${n(b)} in a low one's thrown ${(L.Night.thrownBy(0.25) / L.Night.thrownBy(0.7)).toFixed(1)} times as far, ${same} of them the same; ${none} with no moon`);
  }
  if (wants('STRONG')) {
    const conf = { away: 1.012 };
    const [a, b] = [[[0.5, 70], 0.3], [[0.5, -110], 0.9]];
    const [both, one] = [shot(conf, FAR, [a, b]), shot(conf, FAR, [b])];
    const off = both.px.reduce((k, c, i) => k + (c === one.px[i] ? 0 : 1), 0);
    claim('STRONG', off === 0, `a dim moon and a bright one: ${off} cells other than by the bright one alone`);
  }
  if (wants('CROSS')) {
    let [was, most] = [null, 0];
    fly(L, { kind: 'temperate', path: 'still', away: 1.012, frames: 160, W, H, clouds: false, sunInk: WHITE, suns: (n, q) => { const k = Math.max(0, n) / 160; return { first: way(q, FAR), nights: [[[0.45, 70], 0.9 - 0.5 * k], [[0.45, -110], 0.4 + 0.5 * k]].map(([b, strength]) => { const [x, y, z] = way(q, b); return { x, y, z, ink: COOL, strength }; }) }; } }, (f) => { if (f.n % 4 !== 0) return; if (was !== null) { let k = 0; for (let i = 80 * W; i < f.px.length; i += 1) k += Math.abs(lum(f.px[i]) - lum(was[i])); most = Math.max(most, k / (100 * W)); } was = f.px.slice(); });
    claim('CROSS', most < 5, `two moons change places as the brighter: at most ${most.toFixed(1)} of 255 a cell in four pictures (5)`);
  }
  if (wants('ENTER')) {
    const [a, b] = [1.0995, 1.094].map((away) => shot({ kind: 'ocean', away }, [0.05, 40]));
    const at = (s) => { const v = []; for (let i = 0; i < s.px.length; i += 1) if (s.ground[i] === 1 && isSea(s.kind[i])) v.push(lum(s.px[i])); return v; };
    const [x, y] = [mean(at(shot({ kind: 'ocean', away: 1.1005 }, [0.05, 40]))), mean(at(a))];
    claim('ENTER', at(b).length > 1000 && Math.abs(x - y) < 2, `the dusk sea's light just over the air ${x.toFixed(1)}, just in it ${y.toFixed(1)}, a little lower ${mean(at(b)).toFixed(1)}`);
  }
  if (wants('HANDED')) {
    shot({}, [-0.3, 150], [[[0.4, 20], 0.3], [[0.6, -60], 0.9], [[-0.4, 0], 1]]);
    const night = L.Night.LIGHTS_THERE.map((l) => ({ ...l }));
    shot({}, [0.4, 150], [[[0.4, 20], 0.3], [[0.6, -60], 0.9]]);
    const day = L.Night.LIGHTS_THERE.map((l) => ({ ...l }));
    const falls = (v) => v.every((l, i) => i === 0 || l.strength <= v[i - 1].strength);
    claim('HANDED', night.length === 2 && falls(night) && day.length === 3 && falls(day) && day[0].strength > 0.5 && night[0].strength < 0.2, `by night ${night.map((l) => l.strength.toFixed(3)).join(', ')} (a third moon is down), by day ${day.map((l) => l.strength.toFixed(3)).join(', ')}`);
  }
  if (wants('NIGHT')) {
    const frames = 320;
    const run = []; let was = null; let most = [0, 0];
    fly(L, { kind: 'temperate', path: 'still', away: 1.006, frames, W, H, clouds: false, sunInk: WHITE, suns: (n, q) => { const k = Math.max(0, n) / frames; const [x, y, z] = way(q, [-0.35 + 1.0 * k, 50]); return { first: way(q, [0.3 - 1.0 * k, -30]), nights: [{ x, y, z, ink: COOL, strength: 0.95 }] }; } }, (f) => {
      if (f.n % 4 !== 0) return;
      const now = [0, 0];
      for (let i = 0; i < f.px.length; i += 1) { if (i >= 48 * W && i < 80 * W) continue; now[i < 48 * W ? 0 : 1] += lum(f.px[i]); }
      const v = [now[0] / (48 * W), now[1] / (100 * W)];
      if (was !== null) most = most.map((m, k) => Math.max(m, Math.abs(v[k] - was[k])));
      run.push(v);
      was = v;
    });
    const ground = run.map((v) => v[1]);
    if (process.env.NIGHT_SAY) console.log(run.map((v, i) => `${(0.3 - (4 * i) / frames).toFixed(2)}:${v[1].toFixed(0)}/${v[0].toFixed(0)}`).join(' '));
    const least = Math.min(...ground);
    // (The dusk is the steep part; once it is over, only the moon changes anything.)
    const after = ground.slice(1).reduce((m, x, i) => (0.3 - (4 * (i + 1)) / frames < -0.06 ? Math.max(m, Math.abs(x - ground[i])) : m), 0);
    claim('NIGHT', most[0] < 12 && most[1] < 12 && after < 5.5 && ground.at(-1) > least + 4, `a night of ${frames} pictures: the ground from ${ground[0].toFixed(0)} by day to ${least.toFixed(0)} at its darkest and ${ground.at(-1).toFixed(0)} under a high moon; the most in four pictures ${most[1].toFixed(1)} (12), ${after.toFixed(1)} as the moon comes up (5.5), the sky's ${most[0].toFixed(1)} (12)`);
  }
  if (wants('WHERE')) {
    const T = require('./SECOND-SUNS/stage.cjs');
    const out = path.join(__dirname, 'out-night-light', String(PLANT));
    T.build(out);
    const js = path.join(out, 'backdrops', 'starfieldplus', 'draw-bodies.js');
    for (const [f, a, b] of (PLANTS.find((p) => p.n === PLANT)?.at ?? []).filter(([f]) => f === B)) { void f; const t = fs.readFileSync(js, 'utf8'); if (!t.includes(a)) throw new Error('the plant is not in the built file'); fs.writeFileSync(js, t.replace(a, b)); }
    const M = T.open(out);
    const at = (f) => require(`${out}/backdrops/starfieldplus/${f}.js`);
    const [S, NI] = [at('draw-lists').scratch, at('draw-bodies')];
    // PHOQUO PHOGAL's second world (galaxy 104 of cycle 200's web): a great moon and two suns. From far out, where it and its moon are both in the picture: the light it is handed against the discs drawn.
    const g = M.into(200, 0.3, 104, 320, 180, { detail: 'high' });
    const { galaxy, state, env, v } = g;
    const [K, P] = [73, 1];
    const system = galaxy.systems[K];
    M.SP.goTo(galaxy, K, v, P);
    let [near, seen, phase, tried] = [0, 0, [], 0];
    const px = new Uint32Array(320 * 180);
    const inks = T.inks(M.E);
    for (let n = 0; n < 1500 && seen < 60; n += 1) {
      M.D.omegaEngine.step(state, v, env);
      if (galaxy.visit === null || galaxy.visit.arrive < 1 || n % 5 !== 0) continue;
      M.D.omegaEngine.render(state, v, px, inks, env);
      const cam = galaxy.camera;
      let [w, m] = [-1, -1];
      for (let i = 0; i < 40; i += 1) { if (S.system[i] !== K) continue; if (S.kind[i] === 1 && (S.which[i] - 1) % 16 === P && w < 0) w = i; if (S.kind[i] === 2 && m < 0) m = i; }
      if (w < 0 || m < 0) continue;
      tried += 1;
      const size = S.rad[w] * S.depth[w] / cam.focal / system.planets[P].radius;
      const lights = NI.nightLightsOf(galaxy, K, P, size, () => 0xffffffff, {}, cam);
      if (lights.length === 0) continue;
      // The way from the world to its moon, off the two discs (both kinds of place: across the screen and in depth).
      const to = (i) => [((S.sx[i] - 160) * S.depth[i]) / cam.focal, ((S.sy[i] - 90) * S.depth[i]) / cam.focal, S.depth[i]];
      const [a, b] = [to(w), to(m)];
      const d = b.map((x, i) => x - a[i]);
      const l = Math.hypot(...d);
      // (How much of its lit side is turned to the world: by the light the moon is drawn with.)
      const full = (1 + (S.lx[m] * -d[0] + S.ly[m] * -d[1] + S.lz[m] * -d[2]) / l) / 2;
      const wide = S.rad[m] / cam.focal * S.depth[m] / l;
      const best = Math.max(...lights.map((o) => (o.x * d[0] + o.y * d[1] + o.z * d[2]) / l));
      const its = lights.find((o) => (o.x * d[0] + o.y * d[1] + o.z * d[2]) / l === best);
      seen += 1;
      if (best > 0.995) near += 1;
      if (best > 0.995) phase.push([full, its.strength / Math.min(1, wide / 0.0055), wide]);
    }
    if (process.env.NIGHT_SAY) console.log(phase.map(([f, s]) => `${f.toFixed(2)}:${s.toFixed(2)}`).join(' '));
    const bright = phase.filter(([f]) => f > 0.8).map(([, s]) => s);
    const thin = phase.filter(([f]) => f < 0.3).map(([, s]) => s);
    claim('WHERE', seen >= 20 && near >= 0.95 * seen && bright.length > 0 && thin.length > 0 && phase.every(([f, s]) => Math.abs(s - f ** 1.8) < 0.06), `${seen} looks at a world and its moon: the light comes from where the moon is drawn in ${near}; of what a disc so wide could give, full or nearly it gives ${bright.length > 0 ? mean(bright).toFixed(2) : '-'}, thin ${thin.length > 0 ? mean(thin).toFixed(2) : '-'} (${tried} pictures had both)`);
  }
  console.log(failed === 0 ? 'check-terrain-night-light: ok' : `check-terrain-night-light: ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
}
