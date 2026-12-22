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
//           its lit one at least 1.14 of it
//   CLOUD   a cloud has a lit side, a body and a shaded side (side by side in it, clearly apart), and lets more ground through from low down than from orbit
//   SHADOW  a cloud's shadow falls on the sea as on the land, and is still there close in (1.05)
//   KEEPS   one colour all the way down: the ground's mean colour just over and just under where the close look comes in (0.045 radii) is the same (5 of 255)
//   GROUND  no world moved: the same seed's heights, coasts and big rivers with the switch off and on
//   WHITE   the build's short colours are read (#fff, #000)
// Run: npm run checks -- --names check-terrain-readable.cjs   (or: node Temp/check-terrain-readable.cjs; --plants runs every plant, four at a time)
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { load, fly, TERRAIN, text } = require('./terrain-readable/lib.cjs');
const { measure, keep, far } = require('./terrain-readable/flicker.cjs');

const G = 'globe.ts';
const PLANTS = [
  { n: 1, red: 'STEADY', what: 'the ground picks by a dither tied to the screen', at: [[G, 'const DITH = read ? FLAT : BAYER4;', 'const DITH = BAYER4;'], [G, 'const dithered = !read && (', 'const dithered = (']] },
  { n: 2, red: 'STEADY', what: "a kind's edge waits for the picture's samples", at: [[G, 'const biome = read ? KINDS[((y - ys) << 3) | (x - xs)] : sBiome[s];', 'const biome = sBiome[s];'], [G, 'read ? (edges ? KINDS[((y - ys) << 3) | (x - xs)] : u0)', 'read ? sUnder[fu > 0.5 ? (fw > 0.5 ? s11 : s10) : fw > 0.5 ? s01 : s00]']] },
  { n: 3, red: 'MOVES', what: 'the samples farther apart while the view moves', at: [[G, 'disc > BIG_SCREEN && (read || (ts.rest?.fast ?? 0) > 0)', 'disc > BIG_SCREEN && (ts.rest?.fast ?? 0) > 0']] },
  { n: 4, red: 'FLOW', what: 'the weather jumps ten times a second', at: [[G, 'const flowing = read && now.weather !== null ?', 'const flowing = false && now.weather !== null ?']] },
  { n: 5, red: 'INKS', what: 'every kind its own colour', at: [[G, 'pal = fourInks(w, pal,', 'fourInks(w, pal,']] },
  { n: 6, red: 'STEPS', what: 'the tones left as close as they were', at: [['read.ts', 'out[k + 2] = shade(base, 0.86);', 'out[k + 2] = base;']] },
  { n: 7, red: 'CLOUD', what: 'a cloud is one flat colour', at: [['read.ts', 'export const CLOUD_FORM = 0.035;', 'export const CLOUD_FORM = 9;']] },
  { n: 8, red: 'SHADOW', what: 'no shadow of a cloud', at: [[G, 'else if (h > 0 && mu > 0) dim(', 'else if (h > 9) dim(']] },
  { n: 9, red: 'KEEPS', what: "the close ground drops its world's own colour", at: [[G, 'if (read && sHued[s] > 0.5) sUnder[s] = biomeUnder(sUnder[s]);', '']] },
  { n: 10, red: 'GROUND', what: 'the switch moves the hills', at: [['planet.ts', 'if (world.eight) scaleEight(world);', 'if (world.eight && !world.read) scaleEight(world);']] },
];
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
  for (const p of PLANTS) for (const [file, from] of p.at) if (!text(path.join(TERRAIN, file)).includes(from)) claim('AIMED', false, `plant ${p.n}: its text is gone from ${file}: ${from.slice(0, 60)}`);
  if (failed === 0) claim('AIMED', true, `${PLANTS.length} plants, each text in its file`);
  const L = load({ plants: PLANTS.find((p) => p.n === PLANT)?.at ?? [] });
  const lum = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);

  if (wants('STEADY')) {
    for (const [kind, nth, drag, down] of [['temperate', 0, 1.6, 18], ['ice', 1, 1.6, 14], ['airless', 0, 0.9, 9]]) {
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
        const sea = b % 27 <= (kind === 'ice' ? 3 : 2) ? 1 : 0;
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
      if (b === 255 || b % 27 <= 3 || b % 27 === L.G_BIOME.LAVA) continue;
      const t = [1, 2, 3].map((n) => lum(pal[b * 5 + n]));
      dark = Math.max(dark, t[0] / t[1]);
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
  if (wants('CLOUD') || wants('SHADOW')) {
    const views = [2.2, 1.3, 1.05].map((away) => ({ away, ...pair({ kind: 'temperate', nth: 0, away }) }));
    const through = [];
    const shade = { land: 0, sea: 0 };
    const near = { land: 0, sea: 0 };
    let inside = 0;
    let sides = 0;
    for (const { away, a, b } of views) {
      let gone = 0;
      let over = 0;
      const { at, cloud, biome, mu } = a.p;
      for (let i = 0; i < b.length; i += 1) {
        const [x, y] = [i % 480, (i / 480) | 0];
        if (x % at.SN !== 0 || y % at.SN !== 0) continue;
        const s = (y / at.SN) * at.GW + x / at.SN;
        if (biome[s] === 255 || Number.isNaN(a.k.P[i * 3]) || mu[s] < 0.1) continue;
        const d = lum(a.px[i]) - lum(b[i]);
        if (cloud[s] > 0.05) {
          over += 1;
          gone += far(a.px[i], b[i]);
          // (A cell and the next one a sample on, both well inside: is it another side of the cloud?)
          if (away === 2.2 && cloud[s + 1] > 0.05 && x + at.SN < 480 && biome[s + 1] !== 255) {
            inside += 1;
            if (Math.abs(lum(a.px[i]) - lum(a.px[i + at.SN])) > 12) sides += 1;
          }
        } else if (cloud[s] < -0.02 && d < -4) (away === 1.05 ? near : shade)[biome[s] % 27 <= 3 ? 'sea' : 'land'] += 1;
      }
      through.push(gone / Math.max(1, over));
    }
    if (wants('CLOUD')) {
      const share = sides / Math.max(1, inside);
      claim('CLOUD', share >= 0.25 && through[2] < through[0] * 0.85, `${(100 * share).toFixed(1)}% of the steps inside a cloud go from one side of it to another; low down clouds change the ground under them ${(through[2] / through[0]).toFixed(2)} as much as from orbit`);
    }
    if (wants('SHADOW')) claim('SHADOW', shade.land > 60 && shade.sea > 60 && near.land > 60 && near.sea > 60, `samples in a cloud's shadow: from afar ${shade.land} of land and ${shade.sea} of sea, close in ${near.land} and ${near.sea}`);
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
