// DUNES, COMBED BY THE WORLD'S OWN WIND (GROWN.dunes, off for visitors; docs/lanes/dunes/). Files it reads and plants on (named in full so checks:changed picks it up):
// app/lib/backdrops/starfieldplus/terrain/grown/dunes.ts, dunes.ts, biome.ts, tiles.ts, globe.ts, palette.ts, grown/life.ts. The bench is Temp/dunes/lib.cjs.
//   AIMED   every plant's target text is still in its file
//   OFF     switched off nothing of this is there: every tile's sand is today's `dunesAt`, and none of its kinds of ground
//   ELSE    switched on, not a sample changes where `sandOf` is 0
//   SAME    the dunes' wind is the climate's: `biome.ts`'s own row by row, on every world, and on one whose turning was edited
//   STEEP   in every belt by itself, and round an eye's noon, the steep side lies down that wind at 95 places of 100
//   HORNS   a horned dune's horns point down it, and no sand stands alone smaller than a third of the largest
//   JOINT   no step: over a belt's edge, where longitude closes, round an eye; neither in height nor in what lies there
//   AGAIN   what check-starfield-terrain.cjs asks of today's dunes (DUNES, TRANSVERSE), asked of these with its own limits
//   SLOPE   the slope is the height's own (99 of 100, against small differences)
//   TILES   the same dune from every tile, whatever was baked before it, and from every fineness once it is whole
//   LAND    ONE LAND AT EVERY HEIGHT: what lies there keeps its share from orbit to the ground, what is seen from high up is there below, and nothing comes at once
//   SPECKS  from above, from 0.1 to 0.01 radians wide, no speck of sand under 8 cells
//   DRAWN   as the ground is drawn, low over the dunes: a third or less of today's small dark crumbs, and no rock wall on sand
//   BARE    bare ground is a little darker than sand, and never as dark as a shade on it
//   WATER   no dune stands in a lake or a river
// Run: npm run checks -- --names check-terrain-dunes.cjs   (or: node Temp/check-terrain-dunes.cjs [--only STEEP,HORNS]; --plants runs every plant, four at a time)
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const B = require('./dunes/lib.cjs');
const D = 'grown/dunes.ts';
const PLANTS = [
  { n: 1, red: 'OFF', what: 'the switch is not asked', at: [['planet.ts', 'dunes: GROWN.dunes,', 'dunes: true,']] },
  { n: 2, red: 'ELSE', what: 'the bare ground runs on where no sand can lie', at: [['tiles.ts', 'if (sand > 0) {', 'if (sand >= 0) {'], [D, 'const inside = smooth(0, COUNTRY, sand);', 'const inside = 1;']] },
  { n: 3, red: 'SAME', what: 'one belt more', at: [[D, '  const belts = beltsOf(w.spin);\n  const t = (Math.abs(lat) * 2 * belts) / Math.PI;\n  const edge = Math.floor(t + 0.5);\n  WIND[0]', '  const belts = beltsOf(w.spin) + 1;\n  const t = (Math.abs(lat) * 2 * belts) / Math.PI;\n  const edge = Math.floor(t + 0.5);\n  WIND[0]']] },
  { n: 4, red: 'STEEP', what: "today's one side for all", at: [[D, 'const a = 0.5 + 0.25 * WIND[2];', 'const a = 0.75;']] },
  { n: 5, red: 'HORNS', what: 'the curve turned round', at: [[D, '- HORNS * q * q', '+ HORNS * q * q']] },
  { n: 6, red: 'HORNS', what: 'crumbs of dunes', at: [[D, 'const LEAST = 0.26;', 'const LEAST = 0.05;']] },
  { n: 7, red: 'JOINT', what: 'the rows not closed round an eye', at: [[D, 'const j = eyed ? ((row % EYE_ROWS) + EYE_ROWS) % EYE_ROWS : row + 800;', 'const j = eyed ? row + 3000 : row + 800;']] },
  { n: 8, red: 'JOINT', what: 'one wind ends and the next begins', at: [[D, 'WIND[2] = was + (next - was) * smooth(-PASSING, PASSING, t - edge);', 'WIND[2] = t < edge ? was : next;']] },
  { n: 9, red: 'SLOPE', what: 'the bend left out of the slope', at: [[D, 'const gx = BEND * fb * GRAD[0];', 'const gx = 0;']] },
  { n: 10, red: 'TILES', what: "a world's cells taken for another's", at: [[D, '    keys.fill(0);\n', '']] },
  { n: 11, red: 'LAND', what: 'the dunes come at once', at: [[D, 'const near = Math.min(1, Math.max(0, (TINT_AT - fp / size) / (TINT_AT - WHOLE_AT)));', 'const near = fp / size < 0.3 ? 1 : 0;']] },
  { n: 12, red: 'LAND', what: 'no tint from high up', at: [[D, 'mean * (1 - seen) + cover * seen', 'cover * seen']] },
  { n: 13, red: 'SPECKS', what: 'dunes drawn from any height', at: [[D, 'const near = Math.min(1, Math.max(0, (TINT_AT - fp / size) / (TINT_AT - WHOLE_AT)));', 'const near = 1;'], [D, 'if (fp < TINT_AT * most) {', 'if (fp < 9) {']] },
  { n: 14, red: 'DRAWN', what: 'grain on the sand', at: [['globe.ts', '(COMBED[biome] === 1 ? 0 : soft)', 'soft * 3']] },
  { n: 15, red: 'DRAWN', what: 'rock on its steep sides', at: [['globe.ts', 'if (LOOSE_SAND[biome] === 1) steep = -9;', '']] },
  { n: 16, red: 'BARE', what: 'bare ground as dark as a shade', at: [['palette.ts', "[BIOME.BARE]: ['sepia-paper', 'sepia-ink', 0.3, 'deep-red', 0.14]", "[BIOME.BARE]: ['sepia-ink', 'nigrosine', 0.5, 'deep-red', 0.14]"]] },
  { n: 18, red: 'AGAIN', what: 'the crests along the wind', at: [[D, 'const at = f * u + bend;', 'const at = f * v + bend;']] },
  { n: 17, red: 'WATER', what: 'dunes stand in the water', at: [['tiles.ts', '  t.height[k] -= DUNE[0] * gone;', '']] },
];
const PROBE = [D, 'const MINE = new Float64Array(12);', 'export const probe = () => ({ cells, standing, CELLS, EYE_ROWS });\nconst MINE = new Float64Array(12);'];

if (process.argv.includes('--plants')) {
  (async () => {
    let bad = 0, next = 0;
    const one = (p) => new Promise((done) => {
      const c = spawn(process.execPath, [__filename, '--only', p.red], { env: { ...process.env, DUNES_PLANT: String(p.n) } });
      let out = '';
      c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d));
      c.on('close', () => { const red = out.split('\n').filter((l) => l.startsWith(`FAIL ${p.red}`)); if (red.length === 0) bad += 1; console.log(`PLANT ${p.n} (${p.what}): ${red.length > 0 ? 'red as wanted' : 'NOT RED'}\n    ${(red[0] ?? out.trim().split('\n').pop() ?? '').slice(0, 230)}`); done(); });
    });
    await Promise.all(Array.from({ length: 4 }, async () => { while (next < PLANTS.length) await one(PLANTS[next++]); }));
    console.log(bad === 0 ? 'check-terrain-dunes --plants: every plant turned its claim red' : `${bad} plant(s) did not`);
    process.exit(bad === 0 ? 0 : 1);
  })();
} else {
  const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : null;
  const wants = (name) => only === null || only.includes(name);
  let failed = 0;
  const claim = (name, ok, said) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(6)} ${said}`); if (!ok) failed += 1; };
  for (const p of PLANTS) for (const [file, from] of p.at) if (!B.text(path.join(B.TERRAIN, file)).includes(from)) claim('AIMED', false, `plant ${p.n}: its text is gone from ${file}: ${from.slice(0, 60)}`);
  if (failed === 0) claim('AIMED', true, `${PLANTS.length} plants, each text in its file`);
  const L = B.load({ plants: [...(PLANTS.find((p) => p.n === Number(process.env.DUNES_PLANT ?? 0))?.at ?? []), PROBE] });
  const { N, T, TL, LIFE } = L;
  const K = T.BIOME;
  const DUNE = L.D.DUNE;
  const NEW = new Set([K.BARE, K.THIN_SAND, K.HALF_SAND, K.SALT_SAND, K.LOOSE_SAND]);
  /** How much of the ground a kind says is sand. */
  const share = (b) => (b === K.LOOSE_SAND || b === K.DUNES || b === K.HOT_DESERT ? 1 : b === K.HALF_SAND ? 2 / 3 : b === K.THIN_SAND ? 1 / 3 : b === K.SALT_SAND ? 0.5 : 0);
  const made = new Map();
  const worlds = (kind, n) => { const key = `${kind}${n}${LIFE.GROWN.dunes}`; if (!made.has(key)) made.set(key, B.worldsOf(L, kind, n)); return made.get(key); };
  /** Places deep in the country of sand, a few to a world, spread over it. */
  const deep = (w, most, dir = 0) => { const out = []; for (const q of B.spread(L, 3000)) { if (out.length >= most) break; if (Math.abs(q[1]) > 0.85 || (dir > 0 && Math.abs(B.windWay(L, w, q).dir) < dir) || B.sandAt(L, w, q) < 0.8) continue; out.push(q); } return out; };
  const at = (w, q, fp, sand = 1) => { N.combedAt(w, q[0], q[1], q[2], fp, sand); return DUNE[0]; };
  const tileAt = (w, q, level) => { T.faceOf(...q); const n = 1 << level; return TL.makeTile(T.FA[0], level, Math.min(n - 1, Math.floor(((T.FA[1] + 1) / 2) * n)), Math.min(n - 1, Math.floor(((T.FA[2] + 1) / 2) * n)), null, w.eight); };
  const netOf = (w) => { const net = L.R.makeRivers(w); L.R.bakeRiversSome(net, Infinity); return net; };
  const P = new Float64Array(3);
  const placeIn = (t, k) => { const i = k % 17, j = (k - i) / 17; const a = t.a0 + (i / 16) * t.side, b = t.b0 + (j / 16) * t.side; T.facePoint(t.face, a, b, P); return { q: [...P], fp: T.footprintAt(t.level, a, b) }; };

  if (wants('OFF') || wants('ELSE')) {
    LIFE.GROWN.dunes = false; const off = [worlds('desert', 2), worlds('eye', 1), worlds('temperate', 2)].flat(); LIFE.GROWN.dunes = true; const on = [worlds('desert', 2), worlds('eye', 1), worlds('temperate', 2)].flat();
    let samples = 0, kinds = 0, wrong = 0, sandy = 0, bare = 0, moved = 0, changed = 0;
    off.forEach((w, n) => { const spots = [...B.spread(L, 700)].slice(0, 26); for (const [m, q] of spots.entries()) for (const level of [2, 6, 9, 11].slice(m % 2, (m % 2) + 3)) {
      const a = tileAt(w, q, level), b = tileAt(on[n], q, level); TL.bakeTile(w, a, 0, null); TL.bakeTile(on[n], b, 0, null);
      for (let k = 0; k < 289; k += 1) { samples += 1; if (NEW.has(a.biome[k])) kinds += 1; const { q: p, fp } = placeIn(a, k); const h = T.sample(w, ...p, fp, true); T.climateAt(w, ...p, h); const sand = L.D.sandOf(w, h, a.biomeSlope[k]); if (sand > 0) { sandy += 1; L.D.dunesAt(w, ...p, fp, sand); if (Math.abs(a.height[k] - Math.fround(h + DUNE[0])) > 1e-6) wrong += 1; if (b.height[k] !== a.height[k] || b.biome[k] !== a.biome[k]) changed += 1; } else { bare += 1; if (a.height[k] !== b.height[k] || a.biome[k] !== b.biome[k] || a.slope[k * 3] !== b.slope[k * 3] || a.slope[k * 3 + 1] !== b.slope[k * 3 + 1] || a.raw[k * 3] !== b.raw[k * 3]) moved += 1; } } } });
    if (wants('OFF')) claim('OFF', kinds === 0 && wrong === 0 && sandy > 2000, `switched off: ${kinds} of ${samples} samples have a kind of ground of this law's, ${wrong} of ${sandy} sandy ones another height than today's dunes give`);
    if (wants('ELSE')) claim('ELSE', moved === 0 && bare > 5000 && changed > sandy * 0.3, `switched on: ${moved} of ${bare} samples without sand changed (${changed} of ${sandy} with sand did)`);
  }
  if (wants('SAME')) {
    let rows = 0, other = 0, edges = 0; const all = [...worlds('desert', 6), ...worlds('temperate', 8), ...worlds('ocean', 3), ...worlds('ice', 4)]; const counts = new Set();
    for (const one of all) for (const w of [one, { ...one, spin: one.spin * 5 + 0.05 }]) { const wind = T.meansOf(w).wind; counts.add(L.BI.beltsOf(w.spin)); for (let j = 0; j < T.MEAN_LAT; j += 1) { const lat = (-90 + ((j + 0.5) * 180) / T.MEAN_LAT) * Math.PI / 180; N.windAt(w, Math.cos(lat) * 0.6, Math.sin(lat), Math.cos(lat) * 0.8); if (Math.abs(N.WIND[2]) < 1e-6) { edges += 1; continue; } rows += 1; if (Math.sign(N.WIND[2]) !== wind[j]) other += 1; } }
    claim('SAME', other === 0 && counts.size >= 3 && edges < rows * 0.05, `${other} of ${rows} rows of ${all.length * 2} worlds (${[...counts].sort().join(', ')} belts) have another wind than the climate's (${edges} lie on an edge)`);
  }
  if (wants('STEEP')) {
    const by = new Map();
    for (const w of [...worlds('desert', 12), ...worlds('eye', 6)]) for (const q of deep(w, w.kind === 'eye' ? 25 : 60, 0.95)) {
      const W = B.windWay(L, w, q); const belt = w.kind === 'eye' ? 'an eye' : `belt ${Math.floor((Math.abs(Math.asin(q[1])) * 2 * L.BI.beltsOf(w.spin)) / Math.PI) + 1} ${W.dir < 0 ? 'west' : 'east'}`;
      // (Along the climate's wind: where falls are shorter and steeper than rises, their cubes win.)
      let cube = 0, was = null; for (let i = -350; i < 350; i += 1) { const h = at(w, B.step(q, W.along, i * 4e-5), 1e-6); if (was !== null) cube += (h - was) ** 3; was = h; }
      const s = by.get(belt) ?? [0, 0]; if (cube < 0) s[0] += 1; else if (cube > 0) s[1] += 1; by.set(belt, s);
    }
    const told = [...by].filter(([, s]) => s[0] + s[1] >= 20).sort();
    claim('STEEP', told.length >= 4 && told.every(([, s]) => s[0] >= 0.95 * (s[0] + s[1])), `steep side down the wind: ${told.map(([b, s]) => `${b} ${s[0]} of ${s[0] + s[1]}`).join('; ')} (95 in 100 in each)`);
  }
  if (wants('HORNS')) {
    let right = 0, wrong = 0, least = 9, most = 0; const X = N.probe();
    for (const w of [...worlds('desert', 6), ...worlds('eye', 4)]) { const eyed = w.kind === 'eye'; const wide = eyed ? B.TAU / X.EYE_ROWS : B.TAU / X.CELLS;
      const had = new Set(); for (const q of deep(w, eyed ? 60 : 90, 0.99)) { at(w, q, 1e-6); N.windAt(w, ...q); const [u, v] = N.WIND; const W = B.windWay(L, w, q);
        for (let k = 0; k < 81; k += 1) { const s = X.standing(w, Math.floor(u / (B.TAU / X.CELLS)) + (k % 9) - 4, Math.floor(v / wide) + ((k / 9) | 0) - 4, eyed); const c = [...X.cells.subarray(s, s + 10)]; if (c[9] < 0.97 || had.has(c[0] + c[1])) continue; had.add(c[0] + c[1]);
          const size = c[2]; const unit = Math.min((B.TAU / X.CELLS) * c[6], wide * c[7]); least = Math.min(least, size / unit); most = Math.max(most, size / unit);
          // Its middle, then where the ground is highest along the wind through the middle and out by both sides.
          let turn = (c[0] - u); turn -= B.TAU * Math.round(turn / B.TAU); let over = c[1] - v; over -= B.TAU * Math.round(over / B.TAU); const mid = B.step(B.step(q, W.along, turn * c[6] * Math.sign(W.dir)), W.across, over * c[7]);
          // (`at` takes the place to be all sand: only where it is.)
          if (B.sandAt(L, w, mid) < 0.97) continue;
          // (Only those that stand alone: against a ridge the highest ground is the ridge's.)
          const under = (a, b) => { at(w, B.step(B.step(mid, W.across, b * size), W.along, a * size), 1e-6); return N.COVER[0] > 0.45; }; if (under(-2, 0) || under(2, 0) || under(0, 1.4) || under(0, -1.4) || under(-1, 1.2) || under(-1, -1.2)) continue;
          const top = (side) => { let best = -1, where = 0; for (let i = -24; i <= 52; i += 1) { const h = at(w, B.step(B.step(mid, W.across, side * size), W.along, (i / 40) * size), 1e-6); if (h > best) { best = h; where = i / 40; } } return where; };
          const m = top(0), a = top(0.75), b = top(-0.75); if ((a + b) / 2 > m + 0.25) right += 1; else { wrong += 1; if (process.env.WHY && wrong < 14) console.log(w.kind, m, a, b, c.map((v) => +v.toFixed(3)).join(' '), u.toFixed(3), v.toFixed(3)); } } } }
    // (Where ridges or another dune stand in it the highest ground is theirs: a few.)
    claim('HORNS', right + wrong > 100 && right >= 0.95 * (right + wrong), `the horns of ${right} of ${right + wrong} horned dunes standing alone point down the climate's wind (95 in 100)`);
    claim('HORNS', least >= most / 3, `the smallest is ${(least / most).toFixed(2)} of the largest (a third at least)`);
  }
  if (wants('JOINT')) {
    const { hash32 } = T; const roll = (k, n) => hash32(5, k, n) / 4294967296; const worst = {}; let steepest = 0;
    for (const w of [...worlds('desert', 4), ...worlds('eye', 3)]) { const eyed = w.kind === 'eye'; const belts = L.BI.beltsOf(w.spin);
      const lines = { open: (k) => { const la = 1.2 * roll(k, 2) - 0.6, lo = B.TAU * roll(k, 1); return eyed ? (d) => { const th = 0.6 + 0.5 * roll(k, 2) + d; return [-Math.cos(th), Math.sin(th) * Math.cos(lo), Math.sin(th) * Math.sin(lo)]; } : (d) => [Math.cos(la) * Math.cos(lo + d), Math.sin(la), Math.cos(la) * Math.sin(lo + d)]; },
        closing: (k) => { const la = eyed ? 0.55 + 0.6 * roll(k, 2) : 1.6 * roll(k, 2) - 0.8; return eyed ? (d) => [-Math.cos(la), Math.sin(la) * Math.cos(d + Math.PI * (k & 2)), Math.sin(la) * Math.sin(d + Math.PI * (k & 2))].map((v, i) => (i === 0 ? v : (k & 1) === 0 ? v : -v)) : (d) => [-Math.cos(la) * Math.cos(d), Math.sin(la), Math.cos(la) * Math.sin(d)]; } };
      if (!eyed && belts > 1) lines.edge = (k) => { const e = (1 + Math.floor(roll(k, 3) * Math.min(belts - 1, 2))) * (Math.PI / 2 / belts), lo = B.TAU * roll(k, 1), side = k & 1 ? 1 : -1; const far = [0, 1 / 6, -1 / 6][k % 3] * (Math.PI / 2 / belts); return (d) => [Math.cos(e + far + d) * Math.cos(lo), side * Math.sin(e + far + d), Math.cos(e + far + d) * Math.sin(lo)]; };
      for (const [name, line] of Object.entries(lines)) for (let k = 0; k < 9000; k += 1) { const q = line(k); const h0 = at(w, q(-1e-7), 1e-6), c0 = N.COVER[0], h1 = at(w, q(1e-7), 1e-6), c1 = N.COVER[0]; const o = (worst[name] ??= [0, 0]); o[0] = Math.max(o[0], Math.abs(h1 - h0)); o[1] = Math.max(o[1], Math.abs(c1 - c0)); } }
    steepest = worst.open;
    for (const name of ['closing', 'edge']) claim('JOINT', worst[name][0] <= Math.max(6e-5, steepest[0] * 1.5) && worst[name][1] <= 0.03, `${name === 'edge' ? "over belts' edges" : 'where longitude closes and round an eye'}: between two points 0.0000002 radians apart at most ${worst[name][0].toExponential(1)} in height (in open sand ${steepest[0].toExponential(1)}), ${worst[name][1].toFixed(3)} in what lies there`);
  }
  if (wants('AGAIN')) {
    const desert = worlds('desert', 3); let polar = 0; for (let n = 0; n < 64; n += 1) { const a = (n / 64) * B.TAU, y = n % 2 === 0 ? 0.975 : -0.975, c = Math.sqrt(1 - y * y); if (at(desert[0], [c * Math.cos(a), y, c * Math.sin(a)], 1e-6) !== 0) polar += 1; }
    let tallest = 0, orbit = 0, step = 0, along = 0, across = 0; const slips = [];
    for (const w of desert) for (const q of deep(w, 16, 0.95)) { const W = B.windWay(L, w, q); const cos = Math.hypot(q[0], q[2]); const span = (8 * Math.PI * cos) / T.DRAA_F; let lo = 9, hi = -9, up = 0, down = 0;
      for (let i = 0; i <= 200; i += 1) { const p = B.step(q, W.along, (i / 200 - 0.5) * span); const h = at(w, p, 1e-6); lo = Math.min(lo, h); hi = Math.max(hi, h); const st = span / 800; along += Math.abs(at(w, B.step(p, W.along, st), 1e-6) - at(w, B.step(p, W.along, -st), 1e-6)); across += Math.abs(at(w, B.step(p, W.across, st), 1e-6) - at(w, B.step(p, W.across, -st), 1e-6)); at(w, p, 2e-4 * cos); const g = DUNE[1] * W.along[0] + DUNE[2] * W.along[1] + DUNE[3] * W.along[2]; up = Math.max(up, g); down = Math.max(down, -g); }
      tallest = Math.max(tallest, hi - lo); if (hi - lo > T.DRAA_TALL * 0.5) slips.push(down / up); orbit = Math.max(orbit, at(w, q, 0.01)); let was = 0; for (let fp = 2e-3; fp > 1e-6; fp *= 0.95) { const h = at(w, q, fp); step = Math.max(step, Math.abs(h - was)); was = h; } }
    slips.sort((a, b) => a - b); const slip = slips[slips.length >> 1] ?? 0;
    claim('AGAIN', polar === 0 && tallest >= T.DRAA_TALL * 0.5 && orbit === 0 && step <= (T.DRAA_TALL + T.DUNE_TALL) * 0.15, `past 76 degrees of latitude ${polar} of 64 places have dunes; close in they rise ${tallest.toFixed(3)} (${T.DRAA_TALL * 0.5}), from orbit ${orbit}; coming down the worst step is ${step.toFixed(4)} (0.018)`);
    claim('AGAIN', along >= across * 1.4 && slips.length >= 12 && slip >= 2, `along the wind they rise and fall ${(along / across).toFixed(2)} times as much as across it (1.4), the steep side ${slip.toFixed(2)} times the gentle one (2)`);
  }
  if (wants('SLOPE')) {
    let good = 0, all = 0; for (const w of [...worlds('desert', 4), ...worlds('eye', 3)]) for (const s of deep(w, 40)) for (let k = 0; k < 40; k += 1) { const q = B.step(s, B.windWay(L, w, s).along, k * 3.1e-4); at(w, q, 1e-6); const g = [DUNE[1], DUNE[2], DUNE[3]], m = Math.hypot(...g); const W = B.windWay(L, w, q); for (const e of [W.along, W.across]) { const fd = (at(w, B.step(q, e, 2e-8), 1e-6) - at(w, B.step(q, e, -2e-8), 1e-6)) / 4e-8; all += 1; if (Math.abs(fd - (g[0] * e[0] + g[1] * e[1] + g[2] * e[2])) <= 0.03 * m + 1e-2) good += 1; } }
    claim('SLOPE', all > 5000 && good >= all * 0.99, `the slope is the height's own at ${good} of ${all} (99 in 100)`);
  }
  if (wants('TILES')) {
    let same = 0, other = 0, edge = 0, torn = 0, whole = 0, moved = 0; const w = worlds('desert', 1)[0], e = worlds('eye', 1)[0];
    for (const one of [w, e]) { const tiles = deep(one, 14).flatMap((q) => [9, 11].map((l) => tileAt(one, q, l))); for (const t of tiles) TL.bakeTile(one, t, 0, null); const beside = worlds(one.kind, 2)[1]; const print = tiles.map((t) => [t.height.slice(), t.biome.slice()]);
      // (In another order, and another world's ground there baked between: its cells must not be taken for this one's.)
      for (const n of [...tiles.keys()].reverse()) { TL.bakeTile(beside, tiles[n], 0, null); TL.bakeTile(one, tiles[n], 0, null); for (let k = 0; k < 289; k += 1) if (tiles[n].height[k] === print[n][0][k] && tiles[n].biome[k] === print[n][1][k]) same += 1; else other += 1; }
      for (const t of tiles) { if (t.i + 1 >= 1 << t.level) continue; const r = TL.makeTile(t.face, t.level, t.i + 1, t.j, null, one.eight); TL.bakeTile(one, r, 0, null); for (let j = 0; j < 17; j += 1) { edge += 1; if (t.height[j * 17 + 16] !== r.height[j * 17] || t.biome[j * 17 + 16] !== r.biome[j * 17]) torn += 1; } }
      for (const q of deep(one, 60)) for (let k = 0; k < 30; k += 1) { const p = B.step(q, B.windWay(L, one, q).along, k * 2e-4); const a = at(one, p, 1e-6), b = at(one, p, 3e-5); whole += 1; if (a !== b) moved += 1; } }
    claim('TILES', other === 0 && torn === 0 && moved === 0 && same > 5000, `${other} of ${same + other} samples other when baked in another order, ${torn} of ${edge} on an edge two tiles share, ${moved} of ${whole} places other from a finer look`);
  }
  if (wants('LAND')) {
    // The share of sand in the same ground, by the kinds a tile holds, from far out (0.06 radians a sample; 0.01 at 2.2 radii) down.
    const fps = [6e-2, 2e-2, 1e-2, 5e-3, 2.5e-3, 1.2e-3, 6e-4, 3e-4, 1.5e-4, 7e-5, 3e-5]; const spots = [...worlds('desert', 5), ...worlds('eye', 2)].flatMap((w) => deep(w, 30, 0.9).map((q) => ({ w, q, W: B.windWay(L, w, q) })));
    const ground = (s, a, r) => B.fine(s.q.map((v, i) => v + r * (s.W.along[i] * Math.cos(a) + s.W.across[i] * Math.sin(a)))); const kindOf = (w, q, fp) => { N.combedAt(w, ...q, fp, 1); return N.groundUnder(w, K.HOT_DESERT, 1, 1); };
    const rows = fps.map((fp) => { let c = 0, n = 0; for (const s of spots) for (let k = 0; k < 80; k += 1) { c += share(kindOf(s.w, ground(s, k * 2.4, 0.02 * Math.sqrt(k / 80)), fp)); n += 1; } return c / n; });
    claim('LAND', Math.max(...rows) - Math.min(...rows) <= 0.12 && Math.max(...rows.slice(2)) - Math.min(...rows.slice(2)) <= 0.06, `the share of sand in the same ground from orbit down: ${rows.map((v) => v.toFixed(2)).join(' ')} (0.06 apart at most from 2.2 radii down, 0.12 from farther off)`);
    // What is seen from high up is there below: a place's own tint against the mean of the ground under its sample.
    let off = 0, m = 0; for (const s of spots.filter((_, k) => k % 2 === 0)) for (const fp of [4e-3, 1.5e-3]) for (let k = 0; k < 8; k += 1) { const q = ground(s, k * 2.4, 0.015 * Math.sqrt(k / 8)); at(s.w, q, fp); const high = N.COVER[0]; let low = 0; for (let j = 0; j < 40; j += 1) { at(s.w, ground({ q, W: s.W }, j * 2.4, fp * Math.sqrt(j / 40)), 3e-5); low += N.COVER[0] / 40; } off += Math.abs(high - low); m += 1; }
    claim('LAND', off / m <= 0.14, `a place seen from high up differs from the mean of its own ground close to by ${(off / m).toFixed(3)} of 1 (0.14 at most)`);
    let jump = 0, cover = 0; for (const s of spots) for (let k = 0; k < 10; k += 1) { const q = ground(s, k * 2.4, 0.004 * Math.sqrt(k)); let h0 = null, c0 = 0; for (let fp = 2e-2; fp > 1e-5; fp *= 0.96) { const h = at(s.w, q, fp); if (h0 !== null) { jump = Math.max(jump, Math.abs(h - h0)); cover = Math.max(cover, Math.abs(N.COVER[0] - c0)); } h0 = h; c0 = N.COVER[0]; } }
    claim('LAND', jump <= 0.012 && cover <= 0.25, `coming down 4 in 100 at a time no place rises by more than ${jump.toFixed(4)} (0.012) or changes by more than ${cover.toFixed(3)} of what lies there (0.25: less than one of the three steps of its tint)`);
  }
  if (wants('SPECKS')) {
    const W = 400, H = 240; let specks = 0, pictures = 0, grains = 0;
    for (const w of [...worlds('desert', 4), ...worlds('eye', 2)]) for (const q of deep(w, 2, 0.9)) for (const wide of [0.1, 0.05, 0.025, 0.01]) { pictures += 1; const V = B.windWay(L, w, q); const fp = wide / W; const map = new Uint8Array(W * H); for (let i = 0; i < W * H; i += 1) { const p = B.fine(q.map((v, n) => v + V.along[n] * ((i % W) - W / 2) * fp + V.across[n] * (((i / W) | 0) - H / 2) * fp)); N.combedAt(w, ...p, fp, 1); map[i] = N.groundUnder(w, K.HOT_DESERT, 1, 1) === K.LOOSE_SAND ? 1 : 0; }
      const seen = new Uint8Array(W * H); for (let i = 0; i < W * H; i += 1) { if (map[i] === 0 || seen[i] === 1) continue; const todo = [i]; seen[i] = 1; let edge = false; for (let n = 0; n < todo.length; n += 1) { const x = todo[n] % W, y = (todo[n] / W) | 0; if (x === 0 || y === 0 || x === W - 1 || y === H - 1) edge = true; for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) { if (x + dx < 0 || y + dy < 0 || x + dx >= W || y + dy >= H) continue; const o = (y + dy) * W + x + dx; if (map[o] === 1 && seen[o] === 0) { seen[o] = 1; todo.push(o); } } } grains += 1; if (!edge && todo.length < 8) { specks += 1; if (process.env.WHY) { const p = B.fine(q.map((v, n) => v + V.along[n] * ((i % W) - W / 2) * fp + V.across[n] * (((i / W) | 0) - H / 2) * fp)); N.combedAt(w, ...p, fp, 1); console.log(w.kind, "wide", wide, "cells", todo.length, "cover", N.COVER[0].toFixed(2), "height", DUNE[0].toFixed(4)); } } } }
    claim('SPECKS', grains > 100 && specks <= pictures * 0.1, `${specks} specks of sand under 8 cells in ${pictures} pictures from 0.1 to 0.01 radians wide (${grains} pieces of sand)`);
  }
  if (wants('DRAWN')) {
    const places = [['desert', 4, [-0.45065, -0.2705, -0.85073], [0.81392, -0.38942, -0.43115]], ['desert', 8, [0.2121, 0.33417, -0.91834], [0.12012, -0.99237, 0.02774]], ['eye', 3, [-0.67267, -0.44217, 0.5933], [-0.92106, -0.31224, -0.2327]]]; const crumbs = [0, 0]; let walls = 0, sand = 0;
    for (const [n, on] of [[0, false], [1, true]]) { LIFE.GROWN.dunes = on; for (const [kind, nth, g, t] of places) for (const away of [1.005, 1.0012]) B.fly(L, { kind, nth, path: 'still', frames: 1, W: 480, H: 270, away, over: { g, t }, sunHigh: 0.5, clouds: false }, (f) => { const lum = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255); const { W, H, px } = f;
      // (A crumb: up to six cells touching, all clearly darker than every cell round them. Under the skyline only.)
      const seen = new Uint8Array(W * H); for (let i = (H >> 1) * W; i < W * H; i += 1) { if (seen[i] === 1) continue; const own = lum(px[i]); const todo = [i]; seen[i] = 1; let least = 999; for (let k = 0; k < todo.length && todo.length < 400; k += 1) { const x = todo[k] % W, y = (todo[k] / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (x + dx < 0 || x + dx >= W || y + dy < (H >> 1) || y + dy >= H) continue; const o = (y + dy) * W + x + dx; if (Math.abs(lum(px[o]) - own) < 8) { if (seen[o] === 0) { seen[o] = 1; todo.push(o); } } else least = Math.min(least, lum(px[o])); } } if (todo.length <= 6 && least > own + 14 && least < 999) crumbs[n] += 1; }
      if (on) { const p = f.probe; for (let s = 0; s < p.sHit.length; s += 1) { if (p.sHit[s] !== 1 || p.sBiome[s] === 255 || s >= p.PROBE_AT.GW * 90) continue; T.faceOf(p.sQx[s], p.sQy[s], p.sQz[s]); const tile = TL.finest(f.ts.seen.values().next().value.tiles, T.FA[0], T.FA[1], T.FA[2], 14, 0); const i = Math.round(((T.FA[1] - tile.a0) / tile.side) * 16), j = Math.round(((T.FA[2] - tile.b0) / tile.side) * 16); if (tile.biome[j * 17 + i] !== K.LOOSE_SAND) continue; sand += 1; if (p.sBiome[s] % T.BIOMES !== K.LOOSE_SAND && ![K.HALF_SAND, K.THIN_SAND, K.BARE, K.SALT_SAND, K.SALT].includes(p.sBiome[s] % T.BIOMES)) walls += 1; } } }); }
    claim('DRAWN', crumbs[0] > 100 && crumbs[1] * 3 <= crumbs[0], `small dark crumbs in six pictures low over sand: ${crumbs[1]}, today ${crumbs[0]} (a third at most)`);
    claim('DRAWN', sand > 1000 && walls <= sand * 0.002, `rock drawn on ${walls} of ${sand} samples of loose sand`);
  }
  if (wants('BARE')) {
    const lum = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255); const palette = B.paletteOf(L); let least = 9, most = 0, near = 9; const steps = [];
    for (const w of [...worlds('desert', 8), ...worlds('eye', 4), ...worlds('temperate', 2)]) for (const ink of [0xff88aacc, 0xff4466dd, 0xff66cc88]) { const pal = T.huedPaletteOf(w, palette, { world: ink, sun: 0xffaaddff }, true); for (const half of [0, T.BIOMES]) { const of = (b, n) => lum(pal[(b + half) * T.TONES + n]); const part = of(K.BARE, 2) / of(K.LOOSE_SAND, 2); least = Math.min(least, part); most = Math.max(most, part); near = Math.min(near, of(K.BARE, 2) / of(K.LOOSE_SAND, 1)); steps.push(of(K.BARE, 2) < of(K.THIN_SAND, 2) && of(K.THIN_SAND, 2) < of(K.HALF_SAND, 2) && of(K.HALF_SAND, 2) < of(K.LOOSE_SAND, 2)); } }
    claim('BARE', least >= 0.7 && most <= 0.95 && near >= 1.25 && steps.every(Boolean), `bare ground has ${least.toFixed(2)} to ${most.toFixed(2)} of the sand's light (0.7 to 0.95), at least ${near.toFixed(2)} times a shaded side's (1.25), the two tints even steps between`);
  }
  if (wants('WATER')) {
    let water = 0, high = 0, lake = 0; const ro = L.R.makeRiverOut();
    for (const w of worlds('desert', 4)) { const net = netOf(w); for (const q of B.spread(L, 9000)) { if (Math.abs(q[1]) > 0.8) continue; L.R.riverAt(net, ...q, 1e-3, ro); if (ro.lake < 0.5 && ro.river < 0.5) continue; if (B.sandAt(L, w, q) < 0.9) continue; if (water > 60 * 289) break; const t = tileAt(w, q, 10); TL.bakeTile(w, t, 0, net); for (let k = 0; k < 289; k += 1) { const { q: p, fp } = placeIn(t, k); L.R.riverAt(net, ...p, fp, ro); if (ro.lake < 0.5 && ro.river < 0.9) continue; const h = T.sample(w, ...p, fp, true); T.climateAt(w, ...p, h); if (L.D.sandOf(w, h, t.biomeSlope[k]) <= 0) continue; water += 1; if (ro.lake > 0.5) lake += 1; const land = Math.fround(h) - ro.carve; if (t.height[k] > Math.max(land, ro.lake > 0.5 ? ro.level : -9) + 0.002) high += 1; } } }
    claim('WATER', water > 200 && high <= water * 0.01, `a dune stands in the water at ${high} of ${water} samples of lakes (${lake}) and rivers in sand`);
  }
  console.log(failed === 0 ? 'check-terrain-dunes: ok' : `check-terrain-dunes: ${failed} claim(s) failed`);
  process.exit(failed === 0 ? 0 : 1);
}
