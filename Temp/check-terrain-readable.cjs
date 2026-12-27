// TERRAIN READABLE (Luke, 2026-12-22: "its really buggy and messy looking especially in motion, and with the shadows and clouds, the terrain itself is also not
// readable yet"; docs/lanes/terrain-readable/). Files it reads and plants on (named in full so checks:changed picks it up): app/lib/backdrops/engine.ts,
// app/lib/backdrops/starfieldplus/terrain/read.ts, globe.ts, tiles.ts, finish.ts, planet.ts. The bench is Temp/terrain-readable/lib.cjs and flicker.cjs.
//   AIMED   every plant's target text is still in its file
//   STEADY  the ground stays put: of its cells, those that change colour from one picture to the next though the same ground is under them, dragged slowly
//           low over the land and coming down from orbit, on a temperate, an ice and an airless world (limits by each number below; main at 416c272: 2 to 6% and 15 to 40%)
//   MOVES   setting off and stopping draw nothing anew: no picture as a move begins changes more than 10% of the ground (the wider samples of a fast move alone: 24%)
//   FLOW    between two of the climate's steps the clouds go evenly: seen from close, no picture's clouds go more than a tenth farther than the middle one's
//   INKS    at most four land colours (all ice one of them) and two of water in view (a colour that covers 3% of the land or the water; its tones are one colour)
//   STEPS   a face to the sun, level ground and a face from it are clearly apart: each land colour's shaded tone at most 0.72 of the level one's lightness,
//           its lit one at least 1.14 of it (snow and ice aside, whose lit side is held under white for his eyes: check-terrain-snow.cjs)
//   CLOUD   the clouds look as they did (Luke: "the clouds actually look okay"): of the cells their cover makes cloud, 95% or more are the same pixel with the switch on as off
//   SNOW    sunlit snow and ice near the ground stay under white (0.82 of its light), and no land's brightest tone is over 0.9 there: never a screen of near-white
//   SHADOW  a cloud's shadow falls on the sea as on the land, and is still there close in (1.05), where main had lost nearly all of it
//   NOON    with the sun nearly overhead (0.95) the hills are still there: most of the land but its snow in the middle tone, its steep faces in the shaded one (4% of it from higher up), none under that
//   LOW     a cloud's shadow stays on the ground under the cloud deck (1.012), where there was none at all
//   BANDS   the bands of a steep face come in evenly: where one scale of them ends the one twice as fine begins, at 500 places
//           and as the ground is drawn: a steep sample gone over to the next scale changes no more than the rest
//   SPIN    SPIN or AXIS edited, a world's inks are chosen anew: those of a world made so
//   NIGHT   no shadow of a cloud with the sun under the horizon
//   CLOCK   the clouds and their shadows go by the air's own clock: it stopped, none moves; run back, they go back
//   STANDS  weather changed while the clock stands comes in at once
//   SPARED  what the ground leaves out or looks up for speed can't be seen: 3% of the cells at most are clearly another colour than worked out the long way, none left bare
//   LINE    along the line into night a cell has the colour it would have worked out by itself, by starlight and with life's lights under the warm band
//   DUSK    the warm band along the line into night is on the ground: with the sun on the horizon it changes a good many cells
//   SEAM    no stripe where two of the ground map's six faces meet, close up: the cells along the edge as light as those beside it (6 of 255)
//   KEEPS   one colour all the way down: the ground's mean colour just over and just under where the close look comes in (0.045 radii) is the same (5 of 255)
//   GROUND  no world moved: the same seed's heights, coasts and big rivers with the switch off and on
//   WHITE   the build's short colours are read (#fff, #000)
// Run: npm run checks -- --names check-terrain-readable.cjs   (or: node Temp/check-terrain-readable.cjs; --plants runs every plant, four at a time)
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { load: loaded, fly, TERRAIN, text } = require('./terrain-readable/lib.cjs');
// (Off for visitors since 2026-12-23: this is the check of what it is when on, in every copy it loads, those it is compared with too.)
const load = (how) => { const one = loaded(how); one.FIN.READ.on = true; one.LIFE.GROWN.on = process.env.GROWN === '1'; one.LIFE.GROWN.thirst.on = process.env.THIRST === '1'; return one; };
// (GROWN=1: the same claims with WHO LIVES WHERE's switch on, terrain/grown/life.ts; THIRST=1 with it: thirst.ts's too.)
const { measure, keep, far } = require('./terrain-readable/flicker.cjs');

const G = 'globe.ts';
const SPARED_MOST = 0.03;
const PLANTS = [
  { n: 1, red: 'STEADY', what: 'the ground picks by a dither tied to the screen', at: [[G, 'const DITH = read ? FLAT : BAYER4;', 'const DITH = BAYER4;'], [G, 'dotsFrame(one, read);', 'dotsFrame(one, false);'], [G, 'const dithered = !read && (', 'const dithered = (']] },
  { n: 2, red: 'STEADY', what: "a kind's edge waits for the picture's samples", at: [[G, 'const biome = read ? KINDS[((y - ys) << 3) | (x - xs)] : sBiome[s];', 'const biome = sBiome[s];'], [G, 'const under = edges ? KINDS[inRow | (x - xs)] : u0;', 'const under = sUnder[(x - xs) * perSN > 0.5 ? (fv > 0.5 ? s11 : s10) : fv > 0.5 ? s01 : s00];']] },
  { n: 3, red: 'MOVES', what: 'the samples farther apart while the view moves', at: [[G, 'disc > BIG_SCREEN && (read || (ts.rest?.fast ?? 0) > 0)', 'disc > BIG_SCREEN && (ts.rest?.fast ?? 0) > 0']] },
  { n: 4, red: 'FLOW', what: 'the weather jumps ten times a second', at: [[G, 'const flowing = read && now.weather !== null &&', 'const flowing = false && now.weather !== null &&']] },
  { n: 5, red: 'INKS', what: 'every kind its own colour', at: [[G, 'fourInks(w, huedPaletteOf(w, v.palette, inks, near), hueOf(w), kindsOn(w), v.palette, v.palette.white ?? pixel(255, 255, 255))', 'huedPaletteOf(w, v.palette, inks, near)']] },
  { n: 6, red: 'STEPS', what: 'the tones left as close as they were', at: [['read.ts', 'out[k + 2] = shade(base, 0.86);', 'out[k + 2] = base;']] },
  { n: 7, red: 'CLOUD', what: "a cloud is drawn in another colour", at: [[G, 'if (mu > CLOUD_LIT) return cloudLit;', 'if (mu > CLOUD_LIT) return cloudShade;']] },
  { n: 8, red: 'SHADOW', what: 'no shadow of a cloud', at: [['read.ts', 'export const SHADOW = 0.36;', 'export const SHADOW = 0;']] },
  { n: 9, red: 'KEEPS', what: "the close ground drops its world's own colour", at: [[G, 'if (read && sHued[s] > 0.5) sUnder[s] = biomeUnder(sUnder[s]);', '']] },
  { n: 11, red: 'SNOW', what: 'snow lightened toward white like any other ground', at: [['read.ts', 'if (COLD_ALL.has(kind)) continue;', '']] },
  { n: 12, red: 'DUSK', what: 'no warm band', at: [[G, 'blend(c, dusk, 0.32 * (1 - Math.abs(mu) / DUSK_HALF) * duskK);', 'c;']] },
  { n: 13, red: 'SEAM', what: 'the grain laid across the edge of a face', at: [[G, 'const joined = !read || joins(s00, GW);', 'const joined = true;']] },
  { n: 14, red: 'NOON', what: 'the tone goes by the height of the sun', at: [[G, 'read && mu > LEVEL_SUN ?', 'read && mu > 9 ?']] },
  { n: 15, red: 'NOON', what: 'near-black faces by day', at: [[G, 'if (tv < least) tv = least;', '']] },
  { n: 16, red: 'LOW', what: 'no shadow under the deck', at: [[G, 'const cast = read && cloudy ? v.weather : null;', 'const cast = read && cloudy ? weather : null;']] },
  { n: 17, red: 'BANDS', what: 'the bands double in one step', at: [[G, 'cliffStrata(u, v, steep) * (1 - part) + cliffStrata(u * 2, v * 2, steep) * part', 'cliffStrata(u, v, steep)']] },
  { n: 18, red: 'BANDS', what: 'the ground is drawn with the bands that double, whatever strataBetween does', at: [[G, '(read ? strataBetween(u0, v0, steep, gf)', '(read ? cliffStrata(u0, v0, steep)']] },
  { n: 19, red: 'SPIN', what: 'the inks stay when SPIN or AXIS is edited', at: [[G, ':${w.locked}:${w.spin}:${w.axis}`;', ':${w.locked}`;']] },
  { n: 20, red: 'NIGHT', what: 'shadows with the sun under the horizon', at: [[G, 'if (mu < SHADOW_NONE) return -1;', ''], [G, 'if (!clouded && m00 <= 0 && m10 <= 0 && m01 <= 0 && m11 <= 0) continue;', ''], [G, 'shade > SHADOW_FROM && mu > 0)', 'shade > SHADOW_FROM)'], [G, 'mu < SHADOW_LOW ? 256 -', 'mu < -9 ? 256 -']] },
  { n: 21, red: 'STANDS', what: 'weather changed while the clock stands never comes in', at: [[G, ' || (stands && !sameWeather(f.to, g))', '']] },
  { n: 26, red: 'CLOCK', what: "the clouds drift on the screen's clock", at: [[G, 'const drift = (v.airClock ?? v.clock) * 0.004;', 'const drift = v.clock * 0.004;']] },
  { n: 27, red: 'CLOCK', what: "between two steps of the weather they go by the screen's clock", at: [[G, 'flowOf(seen, now.weather, now.airClock ?? now.clock)', 'flowOf(seen, now.weather, now.clock)']] },
  { n: 28, red: 'CLOCK', what: 'time run back is taken for time gone by', at: [[G, 'const gone = f === undefined ? 0 : Math.abs(air - f.air);', 'const gone = f === undefined ? 0 : air < f.air ? 9 : air - f.air;']] },
  { n: 29, red: 'STANDS', what: "a standing clock's trembling is taken for time", at: [[G, 'const stands = gone < 1e-9;', 'const stands = gone === 0;']] },
  { n: 24, red: 'LINE', what: "the line's colours kept by the wrong tone", at: [[G, 'const tone = (star - 0.05) | 0;', 'const tone = star | 0;']] },
  { n: 25, red: 'LINE', what: "life's lights laid over the warm band", at: [[G, 'if (manmade && mu < 0) {\n              // (Life', 'if (manmade && mu < 0) {\n              if (mu < NIGHT_FROM) c = nightOn(c, biome, star, mu);\n              if (dusky && mu > -DUSK_HALF) c = duskOn(c, mu);\n              if (lfp < 0) lfp = lightFp(s00, GW);\n              c = lightsOn(c, biome, s00, fu, fv, lfp);\n            } else if (manmade && mu < 0) {\n              // (Life']] },
  { n: 22, red: 'SPARED', what: 'ground left out that no cloud covers', at: [[G, 'BAYER[(x & 3) + by] + 1e-6) over |= bit;', 'BAYER[(x & 3) + by] - 0.3) over |= bit;']] },
  { n: 23, red: 'SPARED', what: 'kinds taken for alike that are not', at: [[G, 'if (same) LIKE[b] = a;', 'LIKE[b] = a;']] },
  { n: 10, red: 'GROUND', what: 'the switch moves the hills', at: [['planet.ts', 'if (world.eight) scaleEight(world);', 'if (world.eight && !world.read) scaleEight(world);']] },
];
/** Everything the ground leaves out or looks up for speed, done the long way: what SPARED holds the picture to. */
const LONG = [
  [G, 'const FINE_LEAST = 0.25;', 'const FINE_LEAST = 99;'], [G, 'const FINE_LEAST_HIGH = 0.16;', 'const FINE_LEAST_HIGH = 99;'], [G, 'if (same) LIKE[b] = a;', ''], [G, 'if (same) LIKE_DARK[b] = a;', ''],
  [G, 'if (hidden && SN <= 4 && (', 'if (hidden && SN <= 0 && ('], [G, 'const CLUMP_NEAR = 0.11;', 'const CLUMP_NEAR = 99;'], [G, 'const DUSK_STEPS = 4000;', 'const DUSK_STEPS = 1e9;'],
  [G, 'const cloudNear = (g: Weather, detail: Float32Array, x: number, y: number, z: number, sunLon: number, drift: number, whole: boolean): number =>\n  cloudOver(g, detail, angleOf(y, Math.sqrt(x * x + z * z)), angleOf(z, x),', 'const cloudNear = (g: Weather, detail: Float32Array, x: number, y: number, z: number, sunLon: number, drift: number, whole: boolean): number =>\n  cloudOver(g, detail, Math.asin(y), Math.atan2(z, x),'],
];
/** The line into night with every cell worked out by itself, its lights under the warm band. */
const EACH = [[G, 'if (manmade && mu < 0) {\n              // (Life', 'if (mu < DAY_LEAST) {\n              // (Life'], [G, 'c = lightsOn(c, biome, s00, fu, fv, lfp);\n              if (dusky', 'if (mu < 0) c = lightsOn(c, biome, s00, fu, fv, lfp);\n              if (dusky']];
const PLANT = Number(process.env.READABLE_PLANT ?? 0);

if (process.argv.includes('--plants')) {
  (async () => {
    let bad = 0;
    let next = 0;
    const one = (p) => new Promise((done) => {
      const c = spawn(process.execPath, [__filename], { env: { ...process.env, READABLE_PLANT: String(p.n), READABLE_ONLY: p.red } });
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
    console.log(bad === 0 ? 'check-terrain-readable --plants: every plant turned its claim red' : `${bad} plant(s) did not`);
    process.exit(bad === 0 ? 0 : 1);
  })();
} else {
  const only = process.env.READABLE_ONLY;
  let failed = 0;
  const claim = (name, ok, said) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(7)} ${said}`); if (!ok) failed += 1; };
  const wants = (name) => only === undefined || only === name;
  for (const p of [...PLANTS, { n: 'LONG', at: [...LONG, ...EACH] }]) for (const [file, from] of p.at) if (!text(path.join(TERRAIN, file)).includes(from)) claim('AIMED', false, `plant ${p.n}: its text is gone from ${file}: ${from.slice(0, 60)}`);
  if (failed === 0) claim('AIMED', true, `${PLANTS.length} plants, each text in its file`);
  const L = load({ plants: PLANTS.find((p) => p.n === PLANT)?.at ?? [] });
  const lum = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);

  /** The steepest places of a world, each seen from a little way off (lib.cjs `over`). */
  const steepPlaces = (one, kind, most) => {
    const { w } = require('./terrain-readable/lib.cjs').worldOf(one, kind, 0);
    const pts = one.T.fibonacci(4000);
    const found = [];
    for (let n = 0; n < 4000; n += 1) {
      const p = [pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2]];
      if (Math.abs(p[1]) > 0.8) continue;
      const l = Math.hypot(p[0], p[2]);
      const e = [p[2] / l, 0, -p[0] / l];
      const at = (d) => { const q = p.map((v, i) => v + e[i] * d); const m = Math.hypot(...q); return one.T.sample(w, ...q.map((v) => v / m), 0.0005, false); };
      const rise = at(0.002) - at(-0.002);
      // (Facing it: from its lower side.)
      const t = e.map((v) => (rise > 0 ? v : -v));
      const g = p.map((v, i) => v - t[i] * 0.01);
      const m = Math.hypot(...g);
      found.push({ rise: Math.abs(rise), g: g.map((v) => v / m), t });
    }
    return found.sort((a, b) => b.rise - a.rise).slice(0, most);
  };
  if (wants('STEADY')) {
    for (const [kind, nth, drag, down] of [['temperate', 0, 1.6, 25], ['ice', 1, 1.6, 18], ['airless', 0, 1, 11]]) {
      const a = measure(L, { kind, nth, path: 'drag', away: 1.012, frames: 10, skip: 40 });
      const b = measure(L, { kind, nth, path: 'down', away: 1.006, frames: 90 });
      claim('STEADY', a.change <= drag && b.change <= down, `${kind}: dragged low ${a.change}% of the ground changes a picture (${drag} at most), coming down (twice as fast as the films) ${b.change}% (${down})`);
    }
    const e = measure(L, { kind: 'ice', nth: 1, path: 'drag', away: 1.3, frames: 8, skip: 40, pace: 2, clouds: false });
    claim('STEADY', e.change <= 3.4, `the edges between kinds, dragged from higher up over the ice world with no clouds: ${e.change}% (3.4 at most; read off the picture's samples about 5)`);
  }
  if (wants('MOVES')) {
    const m = measure(L, { kind: 'temperate', path: 'down', away: 1.006, frames: 180, upto: 10 });
    claim('MOVES', m.worst <= 10, `setting off from orbit, the worst picture of the first 10 changes ${m.worst}% of the ground`);
  }
  if (wants('FLOW')) {
    // How far the clouds go, by how much the cloud over the samples changes.
    let was = null;
    const went = [];
    fly(L, { kind: 'temperate', path: 'still', away: 1.3, frames: 32, W: 240, H: 135 }, (f) => {
      const n = f.probe.PROBE_AT.GW * Math.floor(135 / f.probe.PROBE_AT.SN);
      const now = f.probe.sCloud.slice(0, n);
      f.ts.rest = undefined;
      if (was !== null) { let d = 0; for (let i = 0; i < n; i += 1) d += Math.abs(now[i] - was[i]); went.push(d / n); }
      was = now;
    });
    const steps = went.slice(8);
    const mid = [...steps].sort((a, b) => a - b)[steps.length >> 1];
    const most = Math.max(...steps);
    claim('FLOW', most <= mid * 1.1, `the clouds' longest step is ${(most / mid).toFixed(2)} times the middle one`);
  }
  const palettes = [];
  if (wants('INKS') || wants('STEPS')) {
    for (const [kind, nth] of [['temperate', 0], ['temperate', 1], ['ice', 0], ['ice', 1], ['ocean', 0], ['desert', 0], ['volcanic', 0], ['airless', 0]]) {
      for (const away of [2.2, 1.06]) fly(L, { kind, nth, path: 'still', away, frames: 1, clouds: false }, (f) => palettes.push({ kind, nth, away, pal: [...f.ts.seen.values()][0].pal, biome: f.probe.sBiome.slice(0, f.probe.PROBE_AT.GW * Math.floor(f.H / f.probe.PROBE_AT.SN)) }));
    }
  }
  if (wants('INKS')) {
    let worst = '';
    let ok = true;
    let most = [0, 0];
    for (const { kind, nth, away, pal, biome } of palettes) {
      const seen = [new Map(), new Map()];
      const all = [0, 0];
      for (const b of biome) {
        if (b === 255) continue;
        // (Sea ice counts with the land's white but on an ice world, where it is the sea.)
        const sea = b % L.T.BIOMES <= (kind === 'ice' ? 3 : 2) ? 1 : 0;
        all[sea] += 1;
        const ink = pal[b * 5 + 2];
        seen[sea].set(ink, (seen[sea].get(ink) ?? 0) + 1);
      }
      const n = seen.map((m, k) => [...m.values()].filter((c) => c > 0.03 * all[k]).length);
      most = most.map((v, k) => Math.max(v, n[k]));
      if (n[0] > 4 || n[1] > 2) { ok = false; worst += ` ${kind}:${nth} at ${away}: ${n[0]} land, ${n[1]} water;`; }
    }
    claim('INKS', ok, ok ? `at most ${most[0]} land colours and ${most[1]} of water in view on 8 worlds, from orbit and low` : worst);
  }
  if (wants('STEPS')) {
    let dark = 0;
    let lit = 9;
    for (const { pal, biome } of palettes) for (const b of new Set(biome)) {
      if (b === 255 || b % L.T.BIOMES <= 3 || b % L.T.BIOMES === L.G_BIOME.LAVA) continue;
      const t = [1, 2, 3].map((n) => lum(pal[b * 5 + n]));
      dark = Math.max(dark, t[0] / t[1]);
      // (Snow and ice: their lit side is held under white, check-terrain-snow.cjs.)
      if ([L.G_BIOME.SNOW, L.G_BIOME.ICE, L.G_BIOME.SEA_ICE].includes(b % L.T.BIOMES)) continue;
      lit = Math.min(lit, t[2] / t[1]);
    }
    claim('STEPS', dark <= 0.72 && lit >= 1.14, `a shaded face at most ${dark.toFixed(2)} of level ground's lightness, a lit one at least ${lit.toFixed(2)}`);
  }
  /** A view with its clouds and without: how much each cell was changed by them. */
  const pair = (conf) => {
    let a = null;
    let b = null;
    fly(L, { ...conf, path: 'still', frames: 1 }, (f) => { a = { px: f.px.slice(), k: keep(f), p: { cloud: f.probe.sCloud.slice(), shade: f.probe.sShade?.slice(), biome: f.probe.sBiome.slice(), mu: f.probe.sMu.slice(), at: { ...f.probe.PROBE_AT } } }; });
    fly(L, { ...conf, path: 'still', frames: 1, clouds: false }, (f) => { b = f.px.slice(); });
    return { a, b };
  };
  if (wants('CLOUD')) {
    // (384 x 216, DOT SIZE 5, where the samples stand as far apart either way.)
    const said = [];
    let ok = true;
    for (const [kind, nth, away] of [['temperate', 0, 2.2], ['temperate', 0, 1.3], ['temperate', 0, 1.06], ['temperate', 1, 1.06], ['ice', 1, 1.05], ['ocean', 0, 1.2]]) {
      const drawn = [false, true].map((on) => {
        let got = null;
        L.FIN.READ.on = on;
        fly(L, { kind, nth, away, path: 'still', frames: 1, W: 384, H: 216 }, (f) => { got = { px: f.px.slice(), cloud: f.probe.sCloud.slice(), biome: f.probe.sBiome.slice(), at: { ...f.probe.PROBE_AT } }; });
        return got;
      });
      L.FIN.READ.on = true;
      const [a, b] = drawn;
      let cloud = 0;
      let same = 0;
      const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
      const { SN, GW } = a.at;
      if (SN !== b.at.SN) ok = false;
      for (let i = 0; i < a.px.length; i += 1) {
        // (A cell of cloud, by the cover over the four samples round it.)
        const [x, y] = [i % 384, (i / 384) | 0];
        const s = ((y / SN) | 0) * GW + ((x / SN) | 0);
        if ([s, s + 1, s + GW, s + GW + 1].some((k) => a.biome[k] === 255)) continue;
        const [u, v] = [(x % SN) / SN, (y % SN) / SN];
        const cover = (a.cloud[s] * (1 - u) + a.cloud[s + 1] * u) * (1 - v) + (a.cloud[s + GW] * (1 - u) + a.cloud[s + GW + 1] * u) * v;
        if (cover * 4.5 <= (bayer[(x & 3) + ((y & 3) << 2)] + 0.5) / 16) continue;
        cloud += 1;
        if (far(a.px[i], b.px[i]) < 4) same += 1;
      }
      const share = same / Math.max(1, cloud);
      if (!(share >= 0.95 && cloud > 500)) ok = false;
      said.push(`${kind} ${away}: ${(100 * share).toFixed(1)}% of ${cloud}`);
    }
    claim('CLOUD', ok, `cloud cells the same as before: ${said.join(', ')}`);
  }
  if (wants('SNOW')) {
    let snow = 0;
    let any = 0;
    for (const [kind, nth] of [['temperate', 0], ['temperate', 1], ['ice', 0], ['ice', 1], ['desert', 0], ['desert', 1], ['ocean', 0]]) fly(L, { kind, nth, path: 'still', away: 1.012, frames: 1, clouds: false }, (f) => {
      const pal = [...f.ts.seen.values()][0].pal;
      const B = L.G_BIOME;
      for (let b = 4; b < L.T.BIOMES; b += 1) for (const h of [0, L.T.BIOMES]) for (let t = 2; t < 5; t += 1) {
        const v = lum(pal[(b + h) * 5 + t]) / 255;
        if (b === B.SNOW || b === B.ICE) snow = Math.max(snow, v);
        else if (b !== B.LAVA && b !== B.MIRROR) any = Math.max(any, v);
      }
    });
    claim('SNOW', snow <= 0.82 && any <= 0.9, `the brightest snow or ice near the ground has ${snow.toFixed(2)} of white's light (0.82 at most), any other land ${any.toFixed(2)} (0.9)`);
  }
  if (wants('SHADOW')) {
    const shade = { land: 0, sea: 0 };
    const near = { land: 0, sea: 0 };
    for (const away of [2.2, 1.3, 1.05]) {
      const { a, b } = pair({ kind: 'temperate', nth: 0, away });
      const { at, cloud, biome, mu } = a.p;
      for (let i = 0; i < b.length; i += 1) {
        const [x, y] = [i % 480, (i / 480) | 0];
        if (x % at.SN !== 0 || y % at.SN !== 0) continue;
        const s = (y / at.SN) * at.GW + x / at.SN;
        if (biome[s] === 255 || Number.isNaN(a.k.P[i * 3]) || mu[s] < 0.1) continue;
        if (cloud[s] < -0.02 && lum(a.px[i]) - lum(b[i]) < -4) (away === 1.05 ? near : shade)[biome[s] % L.T.BIOMES <= 3 ? 'sea' : 'land'] += 1;
      }
    }
    claim('SHADOW', shade.land > 60 && shade.sea > 60 && near.land > 60 && near.sea > 60, `samples in a cloud's shadow: from afar ${shade.land} of land and ${shade.sea} of sea, close in ${near.land} and ${near.sea}`);
  }
  // (With ONE LIGHT off, terrain/one-light.ts: under it hills are faint by a high sun from space, on purpose, as in what it is modelled on. No check says how much of a hill it must leave.)
  const ONE = L.get('one-light.ts').ONE_LIGHT;
  if (wants('NOON')) {
    ONE.on = false;
    let ok = true;
    const said = [];
    for (const [kind, nth, away] of [['temperate', 0, 1.012], ['ice', 1, 1.012], ['ice', 1, 1.3]]) fly(L, { kind, nth, away, path: 'still', frames: 1, clouds: false, sunHigh: 0.95 }, (f) => {
      const { sTv, sBiome, sMu, PROBE_AT } = f.probe;
      const n = [0, 0, 0, 0, 0];
      let all = 0;
      for (let s = 0; s < PROBE_AT.GW * Math.floor(f.H / PROBE_AT.SN); s += 1) if (sBiome[s] !== 255 && sBiome[s] % L.T.BIOMES > 3 && ![L.G_BIOME.SNOW, L.G_BIOME.ICE].includes(sBiome[s] % L.T.BIOMES) && sMu[s] > 0.7) { all += 1; n[Math.min(4, Math.max(0, Math.floor(sTv[s])))] += 1; }
      const [dark, shaded, level] = n.map((v) => v / all);
      if (!(dark === 0 && shaded >= (away > 1.1 ? 0.04 : 0) && level >= 0.6)) ok = false;
      said.push(`${kind} ${away}: ${(100 * shaded).toFixed(0)}% shaded, ${(100 * level).toFixed(0)}% level, ${(100 * dark).toFixed(1)}% near-black`);
    });
    claim('NOON', ok, `the land but its snow, under a high sun: ${said.join('; ')}`);
    ONE.on = true;
  }
  if (wants('LOW')) {
    let under = 0;
    let all = 0;
    const { a, b } = pair({ kind: 'temperate', nth: 0, away: 1.012 });
    for (let i = 0; i < b.length; i += 1) if (!Number.isNaN(a.k.P[i * 3])) { all += 1; if (lum(a.px[i]) - lum(b[i]) < -4) under += 1; }
    claim('LOW', under > 400, `under the clouds ${under} of ${all} cells of ground stand in a shadow`);
  }
  if (wants('BANDS')) {
    let worst = 0;
    for (let n = 0; n < 500; n += 1) worst = Math.max(worst, Math.abs(L.G.strataBetween(n * 0.37, n * 1.13, 1.6, 0.999999) - L.G.strataBetween(n * 0.74, n * 2.26, 1.6, 0)));
    claim('BANDS', worst < 0.001, `from one scale of a face's bands to the next the shade moves by ${worst.toFixed(4)} at most`);
  }
  if (wants('BANDS')) {
    // (As it is drawn: the same view twice, its bands a hair finer the second time and nothing else changed. A steep sample whose bands have gone over to the next scale between the two changes no more than the rest.)
    const [coarse, fine] = [0.98, 1.02].map((by) => load({ plants: [...(PLANTS.find((p) => p.n === PLANT)?.at ?? []), [G, 'const GRAIN_PER = 1 / ROCK_CELLS / 2;', `const GRAIN_PER = ${by} / ROCK_CELLS / 2;`], [G, 'const g0 = 1 << lg;\n          const gf', 'const g0 = 1 << lg;\n          SCALES[s] = g0;\n          const gf'], [G, 'let warming = false;', 'export const SCALES = new Float64Array(20000);\nlet warming = false;']] }));
    const over = [0, 0];
    const rest = [0, 0];
    // (Bands are on the steepest faces only: the view is put in front of the steepest places of two worlds that have many.)
    for (const kind of ['airless', 'metal']) for (const front of steepPlaces(L, kind, 4)) {
      const [a, b] = [coarse, fine].map((one) => { let got = null; fly(one, { kind, nth: 0, away: 1.006, path: 'still', frames: 1, clouds: false, sunHigh: 0.3, over: front }, (f) => { got = { tv: f.probe.sTv.slice(), biome: f.probe.sBiome.slice(), g: one.G.SCALES.slice(), n: f.probe.PROBE_AT.GW * Math.floor(f.H / f.probe.PROBE_AT.SN), steep: f.probe.sSteep.slice() }; }); return got; });
      for (let s = 0; s < a.n; s += 1) {
        // (Steep enough for bands, 1.2, which take up to a half off it.)
        if (a.biome[s] === 255 || b.biome[s] === 255 || a.steep[s] < 1 || b.steep[s] < 1) continue;
        const into = a.g[s] === b.g[s] ? rest : over;
        into[0] += Math.abs(a.tv[s] - b.tv[s]);
        into[1] += 1;
      }
    }
    const [o, r] = [over[0] / over[1], rest[0] / rest[1]];
    claim('BANDS', over[1] >= 20 && o <= r + 0.02, `drawn: ${over[1]} samples of steep ground gone over to the next scale changed by ${o.toFixed(3)} of a tone, the other ${rest[1]} by ${r.toFixed(3)}`);
  }
  if (wants('SPIN')) {
    // (A turning edited: its kinds of ground move, so the inks are chosen anew, as for a world made that way.)
    const said = [];
    let ok = true;
    let told = 0;
    for (const [kind, nth] of [['temperate', 0], ['temperate', 1], ['temperate', 2], ['ocean', 0], ['ice', 1], ['desert', 0]]) for (const to of [{ axis: 1.4 }, { axis: 0, spin: 9 }]) {
      const pal = (turn) => { const got = []; fly(L, { kind, nth, away: 2.2, path: 'still', frames: 2, clouds: false, W: 96, H: 54, turn }, (f) => got.push(Uint32Array.from([...f.ts.seen.values()][0].pal).join())); return got; };
      const edited = pal([1, to]);
      const fresh = pal([0, to]);
      if (edited[0] !== fresh[1]) told += 1;
      if (edited[1] !== fresh[1]) { ok = false; said.push(`${kind}:${nth} ${JSON.stringify(to)}`); }
    }
    claim('SPIN', ok && told > 0, ok ? `after an edit of SPIN or AXIS every world has the inks of one made so (${told} of 12 edits change them)` : `the old inks stay: ${said.join(', ')}`);
  }
  if (wants('NIGHT')) {
    let off = 0;
    let all = 0;
    for (const away of [1.3, 1.05, 1.012]) {
      const { a, b } = pair({ kind: 'temperate', nth: 0, away, sunHigh: away > 1.2 ? -0.75 : -0.4 });
      const { at, cloud, mu } = a.p;
      for (let i = 0; i < b.length; i += 1) {
        const [x, y] = [i % 480, (i / 480) | 0];
        const s = ((y / at.SN) | 0) * at.GW + ((x / at.SN) | 0);
        const q = [s, s + 1, s + at.GW, s + at.GW + 1];
        if (Number.isNaN(a.k.P[i * 3]) || q.some((k) => mu[k] >= 0 || (away > 1.02 && cloud[k] > 0))) continue;
        all += 1;
        if (a.px[i] !== b[i]) off += 1;
      }
    }
    claim('NIGHT', off === 0 && all > 20000, `with the sun under the horizon ${off} of ${all} cells of clear ground are changed by the clouds`);
  }
  if (wants('CLOCK')) {
    // (The air's own clock beside the screen's, which always runs: on for a while, stopped between two steps of the weather, then run back. The weather goes by it too, ten steps a second, as the climate's does.)
    const tick = (air) => Math.floor((air - 1000) * 10 + 1e-6);
    const airs = (n) => 1000.5 + 0.02 * (n < 0 ? 0 : n < 61 ? n : n < 72 ? 61 : 61 - (n - 72));
    let first = null;
    const sky = (g, n) => { first ??= { ...g, cloud: g.cloud.slice(), storm: g.storm.slice() }; return { ...first, cloud: first.cloud.map((c) => Math.min(1, c * (0.7 + 0.03 * tick(airs(n))))) }; };
    const seen = [];
    fly(L, { kind: 'temperate', path: 'still', away: 1.3, frames: 138, W: 160, H: 90, sky, airs }, (f) => { const n = f.probe.PROBE_AT.GW * Math.floor(90 / f.probe.PROBE_AT.SN); seen.push([f.probe.sCloud.slice(0, n), f.probe.sShade.slice(0, n)]); f.ts.rest = undefined; });
    const apart = (a, b) => [0, 1].map((k) => { let d = 0; for (let i = 0; i < seen[a][k].length; i += 1) d += Math.abs(seen[a][k][i] - seen[b][k][i]); return d / seen[a][k].length; });
    const ran = apart(8, 61);
    const stood = [62, 64, 71].map((n) => Math.max(...apart(61, n)));
    // (Picture 125 has the clock of picture 8; the weather is a step behind its clock, either way.)
    const back = apart(8, 125);
    // (And evenly on the way back.)
    const went = [];
    for (let n = 86; n < 136; n += 1) went.push(apart(n, n + 1)[0]);
    const mid = [...went].sort((a, b) => a - b)[went.length >> 1];
    const even = Math.max(...went) / mid;
    claim('CLOCK', Math.min(...ran) > 1e-3 && Math.max(...stood) === 0 && back[0] < ran[0] * 0.25 && back[1] < ran[1] * 0.25 && even < 1.3, `the air's clock running, clouds and shadows move by ${ran.map((v) => v.toFixed(4)).join(' and ')}; stopped, by ${Math.max(...stood)}; run back, they are ${back.map((v) => v.toFixed(5)).join(' and ')} from where they were, the longest step ${even.toFixed(1)} times the middle one`);
  }
  if (wants('STANDS')) {
    const seen = [];
    const full = (g, n) => (n < 1 ? { ...g, cloud: g.cloud.map(() => 0.1) } : { ...g, cloud: g.cloud.map(() => 0.9) });
    fly(L, { kind: 'temperate', path: 'still', away: 1.3, frames: 2, speed: 0, W: 240, H: 135, sky: full, airs: (n) => (n < 1 ? 1030 : 1030 + 2.3e-13) }, (f) => { let n = 0; for (let i = 0; i < 2000; i += 1) if (f.probe.sCloud[i] > 0) n += 1; seen.push(n); });
    claim('STANDS', seen[1] > seen[0] + 200, `the clock standing, weather changed from little cloud to much is drawn at once: ${seen[0]} samples of cloud, then ${seen[1]}`);
  }
  if (wants('LINE')) {
    // (By ONE LIGHT, terrain/one-light.ts, and by the light before it: from higher up only that one has the warm band.)
    const each = load({ plants: EACH });
    let off = 0;
    let lit = 0;
    for (const light of [true, false]) for (const lights of [false, true]) for (const [nth, away] of [[0, 1.012], [0, 1.04], [1, 1.012], [0, 1.4], [1, 1.4], [2, 1.4]]) {
      const [a, b, bare] = [[L, lights], [each, lights], [each, false]].map(([one, on]) => { let got = null; one.get('one-light.ts').ONE_LIGHT.on = light; fly(one, { kind: 'temperate', nth, away, sunHigh: -0.02, path: 'still', frames: 1, clouds: false, lights: on }, (f) => { got = f.px.slice(); }); return got; });
      for (let i = 0; i < a.length; i += 1) { if (far(a[i], b[i]) > 1.5) off += 1; if (b[i] !== bare[i]) lit += 1; }
    }
    // (20 of 1.5 million: since SECOND SUNS 4 a cell one off by rounding may fall to the next of the even light's small steps, 4 of 255. It was 5.)
    claim('LINE', off <= 20 && lit > 100, `along the line into night, ${off} cells of twenty-four pictures another colour than each worked out by itself (20 at most, by both lights; ${lit} cells of life's lights in them)`);
    ONE.on = true;
  }
  if (wants('SPARED')) {
    // (What is left out or looked up for speed: the picture against the same one worked out the long way.)
    const long = load({ plants: LONG });
    const said = [];
    let ok = true;
    for (const [kind, nth, away, sunHigh] of [['temperate', 0, 2.2, 0.62], ['temperate', 0, 1.5, 0.05], ['ocean', 0, 1.5, 0.62], ['ice', 1, 1.5, 0.62], ['temperate', 0, 1.04, 0.62], ['ice', 1, 1.02, 0.62], ['temperate', 0, 1.012, 0.62]]) {
      const [a, b] = [L, long].map((one) => { let got = null; fly(one, { kind, nth, away, sunHigh, path: 'drag', frames: 1, skip: 30, pace: 2 }, (f) => { got = f.px.slice(); }); return got; });
      let off = 0;
      let on = 0;
      let bare = 0;
      for (let i = 0; i < a.length; i += 1) { if (b[i] !== 0) { on += 1; if (a[i] === 0) bare += 1; } if (far(a[i], b[i]) > 8) off += 1; }
      const share = off / on;
      if (!(share <= SPARED_MOST && bare === 0)) ok = false;
      said.push(`${kind} ${away} ${(100 * share).toFixed(1)}%${bare > 0 ? ` (${bare} BARE)` : ''}`);
    }
    claim('SPARED', ok, `cells clearly another colour than worked out the long way (${100 * SPARED_MOST}% at most): ${said.join(', ')}`);
  }
  if (wants('DUSK')) {
    const without = load({ plants: PLANTS.find((p) => p.n === 12).at });
    const [a, b] = [L, without].map((one) => { let got = null; fly(one, { kind: 'temperate', nth: 0, path: 'still', away: 1.4, frames: 1, clouds: false, sunHigh: 0.01 }, (f) => { got = f.px.slice(); }); return got; });
    let warm = 0;
    for (let i = 0; i < a.length; i += 1) if (far(a[i], b[i]) > 0 && (a[i] & 255) >= (b[i] & 255)) warm += 1;
    claim('DUSK', warm > 1500, `${warm} cells of ground warmed by it`);
  }
  if (wants('SEAM')) {
    const l = Math.hypot(1, 0.2, 1);
    let off = 0;
    fly(L, { kind: 'desert', nth: 0, away: 1.02, path: 'still', frames: 1, clouds: false, over: { g: [1 / l, 0.2 / l, 1 / l], t: [0, 1, 0] } }, (f) => {
      const [edge, by] = [[0, 0], [0, 0]];
      for (let y = 120; y < 262; y += 1) {
        // (The edge: where the ground's x and z are the same.)
        let at = -1;
        const { SN, GW } = f.probe.PROBE_AT;
        for (let gi = 0; gi < GW - 1; gi += 1) {
          const s = ((y / SN) | 0) * GW + gi;
          if ((f.probe.sQx[s] > f.probe.sQz[s]) !== (f.probe.sQx[s + 1] > f.probe.sQz[s + 1])) at = gi * SN;
        }
        if (at < 40 || at > 440) continue;
        for (let x = at - 14; x < at + 18; x += 1) { const into = x >= at && x < at + SN ? edge : by; into[0] += lum(f.px[y * f.W + x]); into[1] += 1; }
      }
      off = Math.abs(edge[0] / edge[1] - by[0] / by[1]);
    });
    claim('SEAM', off < 6, `the cells along the edge differ by ${off.toFixed(1)} of 255 from those beside it`);
  }
  if (wants('KEEPS')) {
    const mean = (away, nth, step = 0) => {
      const t = [0, 0, 0];
      let n = 0;
      fly(L, { kind: nth === 0 ? 'temperate' : 'ice', nth, step, path: 'still', away, frames: 1, clouds: false }, (f) => {
        const k = keep(f);
        for (let i = 0; i < f.px.length; i += 1) if (!Number.isNaN(k.P[i * 3])) { n += 1; t[0] += f.px[i] & 255; t[1] += (f.px[i] >>> 8) & 255; t[2] += (f.px[i] >>> 16) & 255; }
      });
      return t.map((v) => v / n);
    };
    const off = [0, 1].map((nth) => { const [a, b] = [mean(1.0462, nth), mean(1.0438, nth)]; return Math.max(...a.map((v, k) => Math.abs(v - b[k]))); });
    const step = [0, 1].map((nth) => { const [a, b, c] = [0, 1, 2].map((n) => mean(1.01, nth, n)); return Math.max(...a.map((v, k) => Math.max(Math.abs(v - b[k]), Math.abs(v - c[k])))); });
    claim('KEEPS', Math.max(...step) <= 12, `stepped down for a slow machine, the ground's mean colour at 1.01 moves by ${step.map((v) => v.toFixed(1)).join(' and ')} of 255 (12 at most)`);
    claim('KEEPS', Math.max(...off) <= 5, `the ground's mean colour moves by ${off.map((v) => v.toFixed(1)).join(' and ')} of 255 where the close look comes in, on two worlds`);
  }
  if (wants('GROUND')) {
    const said = [];
    let ok = true;
    for (const kind of ['temperate', 'ice', 'desert']) {
      const got = [false, true].map((on) => {
        L.FIN.READ.on = on;
        const { w } = require('./terrain-readable/lib.cjs').worldOf(L, kind, 0);
        const net = L.T.makeRivers(w);
        L.T.bakeRiversSome(net, Infinity);
        const pts = L.T.fibonacci(4000);
        const h = [];
        for (let n = 0; n < 4000; n += 1) h.push(L.T.sample(w, pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2], 0.004, false));
        return { h, flow: Array.from(net.flow) };
      });
      L.FIN.READ.on = true;
      const same = got[0].h.every((v, n) => v === got[1].h[n]) && got[0].flow.every((v, n) => v === got[1].flow[n]);
      if (!same) ok = false;
      said.push(`${kind} ${same ? 'the same to the bit' : 'MOVED'}`);
    }
    claim('GROUND', ok, `4000 heights and every river cell: ${said.join(', ')}`);
  }
  if (wants('WHITE')) claim('WHITE', L.E.pixelFromHex('#fff') === L.E.pixel(255, 255, 255) && L.E.pixelFromHex('#000') === L.E.pixel(0, 0, 0) && L.E.pixelFromHex('#1d3') === L.E.pixel(0x11, 0xdd, 0x33) && L.E.pixelFromHex('#ffff') === null, '#fff, #000 and #1d3 are read, #ffff is not a colour');
  console.log(failed === 0 ? 'check-terrain-readable: all claims held' : `${failed} claim(s) failed`);
  process.exit(failed === 0 ? 0 : 1);
}
