// SECOND SUNS 4: what AIR does to a sun, and what that sun does to the land (Luke, 2026-12-12: "imagine tattoine with two suns"; docs/lanes/second-suns/BRIEF-4.md). Files it reads
// and plants on (named in full so checks:changed picks it up): app/lib/backdrops/starfieldplus/terrain/sunair.ts, globe.ts, two.ts. The bench is Temp/terrain-readable/lib.cjs.
//   AIMED   every plant's target text is still in its file
//   CORE    by day a sun is white-hot, over many more cells than its disc
//   LIFT    its glow by day is narrow: lighter close round it, and the open sky as it is with no glow in it (SECOND SUNS 7; until then it lifted the whole sky, and noon went lilac)
//   RED     the lower it stands the redder and the larger its glow, and low down it lies flat along the horizon; high up it is round
//   LAYERS  layers of haze cut across a low sun's glow, none across a high one's
//   FIRE    a cloud by a low sun takes its fire
//   BOTH    a white sun high and a red one low in one sky: each in its own colour round it, and both where they cross
//   THREE   of three suns each has its own glow where it stands, none between two of them
//   CLOUDED a cloud seen from over it does not take the light of the slopes under it
//   DIM     a dimmer sun has less of a glow, and is still too bright to look at
//   THIN    thin air: a small hard sun in a dark sky; deep air: a great soft one
//   NONE    a world with no air, and any world from orbit, is the same picture to the bit as before there was any of this
//   CLEAR   few clear steps: from picture to picture of an evening hardly a cell of the sky goes back to what it was a moment ago
//   EVEN    a sun goes behind the edge of the world with no flash and no step
//   LAND    a low sun's own colour on the slopes that face it, not on those turned away, and none of it from a high one
//   NUMBERS what is handed to a ground: the way to each sun, how bright it is, how red, and its colour at any height
//   NET     (SECOND SUNS 6) the glow read from the net is the glow worked out at every place of it: hardly a cell of an evening's sky is another, and none by much
//   STANDS  ...and the net stands while the view and the suns do: nothing is worked out again; as soon as one moves it is, and no picture shows what was kept from before
//   KEPT    a view at rest keeps the world's turn it was begun with, whatever is written after where that turn was read from (the list of bodies drawn: another's comes there as one
//           more is in view). Until 2026-12-23 the ground was another place's for some pictures, and the sky another hour's.
// Run: npm run checks -- --names check-terrain-sun-air.cjs   (or: node Temp/check-terrain-sun-air.cjs; --plants runs every plant, four at a time)
const path = require('node:path');
const { spawn } = require('node:child_process');
const { load, fly, TERRAIN, text } = require('./terrain-readable/lib.cjs');

const [A, G] = ['sunair.ts', 'globe.ts'];
const PLANTS = [
  { n: 1, red: 'CORE', what: 'no core', at: [[A, 'const core = 0.98 * smooth(', 'const core = 0 * smooth(']] },
  { n: 2, red: 'CORE', what: "a core as small as the disc", at: [[A, 'between(0.007 + 0.011 * soft, 0.008 + 0.007 * soft)', '0.0025']] },
  { n: 3, red: 'LIFT', what: 'the whole sky lifted by day', at: [[A, 'lift: grown(0, ', 'lift: grown(0.04 + 0.26 * soft, ']] },
  { n: 4, red: 'RED', what: 'its light never reddens', at: [[A, 'Math.exp(-TAKEN[i] * mass * depth)', '1']] },
  { n: 5, red: 'RED', what: 'round on the horizon too', at: [[A, 'if (g.low > 0) {', 'if (false) {']] },
  { n: 6, red: 'LAYERS', what: 'no layers', at: [[A, 'const cut = g.low > 0 ? 1 - 0.62 *', 'const cut = g.low > 0 ? 1 - 0 *']] },
  { n: 7, red: 'FIRE', what: 'the clouds as they were', at: [[A, '= 8 * (0.45 + 0.55 * g.low)', '= 0 * (0.45 + 0.55 * g.low)']] },
  { n: 8, red: 'BOTH', what: 'the second in the first one’s colours', at: [[A, 'over(ink, GLOWS[n].ramp[p], k / sum)', 'over(ink, GLOWS[0].ramp[p], k / sum)']] },
  { n: 9, red: 'BOTH', what: 'one glow only', at: [[A, 'for (const s of f.suns) {', 'for (const s of f.suns.slice(0, 1)) {']] },
  { n: 10, red: 'DIM', what: 'a dim one glows as a bright one', at: [[A, 'f.within * s.lit * (over', 'f.within * (over']] },
  { n: 11, red: 'THIN', what: 'every air the same', at: [[A, 'const soft = Math.min(1, smooth((f.depth - 0.25) / 0.65) + (f.dusty ? 0.3 : 0));', 'const soft = 0.8;']] },
  { n: 12, red: 'NONE', what: 'the land warm with no air to redden it', at: [[G, 'if (covered && EVENING.on) {\n    airSuns.push', 'if (true) {\n    airSuns.push'], [G, 'within: covered ? skyS : 0', 'within: 1']] },
  { n: 13, red: 'CLEAR', what: 'its steps picked anew every picture', at: [[A, 'const off = offs[d];', 'const off = 0.5 + (((BAYER4[d] * 7919 + GLOWS[0].x * 1e6) % 1) - 0.47) * SOFT;'], [A, 'const key = (a + offs[d]) | 0;', 'const key = (a + 0.5 + (((BAYER4[d] * 7919 + GLOWS[0].x * 1e6) % 1) - 0.47) * SOFT) | 0;']] },
  { n: 14, red: 'EVEN', what: 'its glow goes with its disc', at: [[A, '(over >= 0 ? 1 : over <= -GONE ? 0 : (1 + over / GONE) ** 2)', '(over >= 0 ? 1 : 0)']] },
  { n: 15, red: 'LAND', what: 'every slope alike', at: [[A, 'const lean = d < -0.22 ? 0 : d < 0.22 ? 0.34 : d < 0.55 ? 0.67 : 1;', 'const lean = 0.34;']] },
  { n: 16, red: 'LAND', what: 'warm at noon', at: [[A, '(1 - smooth(up / 0.4)) * smooth((up + 0.01) / 0.1)', '1'], [A, 'up <= -0.01 || up >= 0.4', 'false'], [A, 'SUNS.some((s) => s.red > 0)', 'SUNS.length > 0']] },
  { n: 18, red: 'LAND', what: 'the second sun gives the land nothing', at: [[G, 'for (let m = 0; m < lowOnes; m += 1) {\n          const k', 'for (let m = 0; m < 1; m += 1) {\n          const k']] },
  { n: 19, red: 'THREE', what: 'the glow where the ground’s one second light comes from', at: [[G, 'second.suns?.map((o) => ({ ...o, lit: eyeOf(o.lit) }))', 'undefined']] },
  { n: 20, red: 'CLOUDED', what: 'the hills’ light on the clouds over them', at: [[G, 'if (!cloudHere(s00, (1 - fu) * (1 - fv), fu * (1 - fv), (1 - fu) * fv, fu * fv, x, y)) pixels', 'pixels']] },
  { n: 21, red: 'KEPT', what: 'the turn read again from where it was', at: [['rest.ts', '...(v.frame === undefined ? {} : { frame: Float64Array.from(v.frame) }), ', '']] },
  { n: 22, red: 'NET', what: 'a net far too wide', at: [[G, 'const NET_WIDE = 4;', 'const NET_WIDE = 32;']] },
  { n: 23, red: 'STANDS', what: 'the net never made anew', at: [[A, '  return same;\n}', '  return true;\n}']] },
  { n: 24, red: 'STANDS', what: 'colours kept from another hour', at: [[A, '      LAID.fill(0);\n      shadeless();\n', '']] },
  { n: 25, red: 'STANDS', what: 'the clouds’ fire kept from another hour', at: [[A, '      FIRED.fill(0);\n', '']] },
  { n: 26, red: 'STANDS', what: 'worked out anew every picture', at: [[G, 'if (!airStands || net.some(', 'if (true || net.some(']] },
  { n: 27, red: 'STANDS', what: 'a kept sky never made anew', at: [[G, '      NET_NO += 1;\n', '']] },
  { n: 17, red: 'NUMBERS', what: 'the second sun not handed over', at: [[G, 'airSuns.length < MOST_SUNS && s.lit > 0', 'false']] },
];
const PLANT = Number(process.env.AIR_PLANT ?? 0);

if (process.argv.includes('--plants')) {
  (async () => {
    let [bad, next] = [0, 0];
    const one = (p) => new Promise((done) => {
      const c = spawn(process.execPath, [__filename], { env: { ...process.env, AIR_PLANT: String(p.n), AIR_ONLY: p.red } });
      let out = '';
      c.stdout.on('data', (d) => (out += d));
      c.stderr.on('data', (d) => (out += d));
      c.on('close', () => {
        const red = out.split('\n').filter((l) => l.startsWith('FAIL'));
        const ok = red.some((l) => l.startsWith(`FAIL ${p.red}`));
        if (!ok) bad += 1;
        console.log(`PLANT ${p.n} (${p.what}): ${ok ? 'red as wanted' : 'NOT RED'}\n    ${(red[0] ?? out.trim().split('\n').pop() ?? '').slice(0, 260)}`);
        done();
      });
    });
    await Promise.all(Array.from({ length: 4 }, async () => { while (next < PLANTS.length) await one(PLANTS[next++]); }));
    console.log(bad === 0 ? 'check-terrain-sun-air --plants: every plant turned its claim red' : `${bad} plant(s) did not`);
    process.exit(bad === 0 ? 0 : 1);
  })();
} else {
  const only = process.env.AIR_ONLY;
  let failed = 0;
  const claim = (name, ok, said) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(7)} ${said}`); if (!ok) failed += 1; };
  const wants = (name) => only === undefined || only === name;
  for (const p of PLANTS) for (const [file, from] of p.at) if (!text(path.join(TERRAIN, file)).includes(from)) claim('AIMED', false, `plant ${p.n}: its text is gone from ${file}: ${from.slice(0, 60)}`);
  if (failed === 0) claim('AIMED', true, `${PLANTS.length} plants, each text in its file`);
  const L = load({ plants: PLANTS.find((p) => p.n === PLANT)?.at ?? [] });
  const [RED, WHITE] = [L.E.pixel(255, 90, 60), L.E.pixel(255, 250, 240)];
  const lum = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
  /** How much more red than blue. */
  const warm = (c) => ((c & 255) - ((c >>> 16) & 255)) / (1 + (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255));
  const mean = (list) => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);
  const [W, H] = [320, 180];
  /** The way to a sun `high` (its sine) over the place, `round` degrees to the right of ahead. */
  const way = ({ g, t, right }, [high, round]) => {
    const [c, s] = [Math.cos((round * Math.PI) / 180), Math.sin((round * Math.PI) / 180)];
    return g.map((v, i) => v * high + (t[i] * c + right[i] * s) * Math.sqrt(1 - high * high));
  };
  /** A picture: the first sun at `a`, a second at `b` or none (`two`: its light and ink), white both unless said. */
  const shot = (conf, a, b = null, two = {}, from = L) => {
    let out = null;
    let where = null;
    const was = from.T.SKYCOVER.depth;
    from.T.SKYCOVER.depth = conf.depth ?? 0.85;
    fly(from, { kind: 'temperate', path: 'still', away: 1.006, frames: 1, W, H, clouds: false, sunInk: WHITE, ...conf, suns: (n, at) => {
      where = at;
      const first = way(at, a);
      if (b === null) return { first };
      const [x, y, z] = way(at, b);
      const { at: others, ...rest } = two;
      return { first, second: { x, y, z, lit1: 1, lit2: 1, ink: RED, ...rest, ...(others === undefined ? {} : { suns: others(at) }) } };
    } }, (f) => {
      const { GW, SN, k, cx, cy, r } = f.probe.PROBE_AT;
      const [biome, hit, CE] = [f.probe.sBiome, f.probe.sHit, f.probe.CE];
      const sky = new Uint8Array(W * H);
      const cover = new Float32Array(W * H);
      for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const s = Math.floor(y / SN) * GW + Math.floor(x / SN); cover[y * W + x] = Math.min(...[s, s + 1, s + GW, s + GW + 1].map((n) => f.probe.sCloud[n])); }
      for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const s = Math.floor(y / SN) * GW + Math.floor(x / SN); if ([s, s + 1, s + GW, s + GW + 1].every((n) => biome[n] === 255 && hit[n] === 1)) sky[y * W + x] = 1; }
      // (Where a way is on the screen: the bench's world does not turn, so its frame is the camera's own.)
      const at = (d) => { const by = (o) => d[0] * CE[o] + d[1] * CE[o + 1] + d[2] * CE[o + 2]; return { x: cx + (by(3) / by(9) / k) * r, y: cy + (by(6) / by(9) / k) * r }; };
      const [Q0, Q1, Q2, kinds] = [f.probe.sQx.slice(), f.probe.sQy.slice(), f.probe.sQz.slice(), biome.slice()];
      const at0 = (i) => Math.floor(Math.floor(i / W) / SN) * GW + Math.floor((i % W) / SN);
      out = { q: (s) => [Q0[s], Q1[s], Q2[s]], at0, land: (i) => kinds[at0(i)] !== 255 && kinds[at0(i)] % 27 > 3, px: f.px.slice(), sky, cover, at, where, light: from.Air === undefined ? [] : from.Air.SUNLIGHT.map((s) => ({ ...s })) };
    });
    from.T.SKYCOVER.depth = was;
    return out;
  };
  const sunAt = (s, a) => s.at(way(s.where, a));
  /** The sky's cells from `r0` to `r1` cells off (x, y): f of each. */
  const ring = (s, { x, y }, r0, r1, f, pick = () => true) => { const v = []; for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) { const d = Math.hypot(i + 0.5 - x, j + 0.5 - y); if (d >= r0 && d < r1 && s.sky[j * W + i] === 1 && pick(i - x, j - y)) v.push(f(s.px[j * W + i])); } return v; };
  const skyOf = (s, f) => { const v = []; s.sky.forEach((on, i) => { if (on === 1) v.push(f(s.px[i])); }); return v; };
  const UP = { user: 0.5 };

  if (wants('CORE') || wants('LIFT')) {
    const s = shot(UP, [0.5, 0]);
    const p = sunAt(s, [0.5, 0]);
    const hot = ring(s, p, 0, 20, (c) => (Math.min(c & 255, (c >>> 8) & 255, (c >>> 16) & 255) > 225 ? 1 : 0)).reduce((a, b) => a + b, 0);
    if (wants('CORE')) claim('CORE', hot >= 12 && hot < 400 && mean(ring(s, p, 0, 1.5, lum)) > 235, `${hot} cells white-hot (12 to 400) round a disc of one, its middle ${mean(ring(s, p, 0, 1.5, lum)).toFixed(0)} of 255`);
    // (Beside the same sky with no sun given to the air: with the sun behind you instead, a lift of all of it alike was not seen.)
    const away = shot(UP, [0.5, 0], null, {}, load({ plants: [[G, 'airFrame({ suns: airSuns', 'airFrame({ suns: []']] }));
    const more = (r0, r1) => mean(ring(s, p, r0, r1, lum)) - mean(ring(away, p, r0, r1, lum));
    const [near, mid, far] = [more(5, 12), more(20, 30), more(100, 140)];
    if (wants('LIFT')) claim('LIFT', near > mid + 8 && mid < 12 && Math.abs(far) < 0.01, `with the sun in it the sky is ${near.toFixed(0)} lighter near it, ${mid.toFixed(1)} and ${far.toFixed(2)} farther out, than the same sky with no glow in it`);
  }
  if (wants('RED')) {
    const at = [[0.5, UP], [0.1, {}], [-0.02, {}], [-0.09, {}]].map(([h, conf]) => { const s = shot(conf, [h, 0]); return { s, p: sunAt(s, [h, 0]) }; });
    const reds = at.map(({ s, p }) => mean(ring(s, p, 14, 40, warm)));
    // How much farther along the horizon than up its glow goes to the same light.
    const flat = ({ s, p }) => { const side = mean(ring(s, p, 24, 34, lum, (x, y) => Math.abs(y) < 8)); const up = mean(ring(s, p, 24, 34, lum, (x, y) => Math.abs(x) < 8 && y < 0)); return side - up; };
    const own = (h, conf) => { const lit = shot(conf, [h, 0]); const none = shot(conf, [h, 150]); const v = []; lit.sky.forEach((on, i) => { if (on === 1) v.push(lum(lit.px[i]) - lum(none.px[i]) > 25 ? 1 : 0); }); return mean(v); };
    const [low, high] = [own(-0.02, {}), own(0.5, UP)];
    claim('RED', reds[1] > reds[0] + 0.05 && reds[2] > reds[1] + 0.03 && reds[3] > reds[2] + 0.005 && flat(at[2]) > 20 && Math.abs(flat(at[0])) < 8 && low > high, `red over blue near it ${reds.map((x) => x.toFixed(2)).join(', ')} as it goes down; sideways brighter than upward by ${flat(at[2]).toFixed(0)} low down, ${flat(at[0]).toFixed(0)} high up; ${(100 * low).toFixed(0)}% of the sky in its glow low down, ${(100 * high).toFixed(0)}% high up`);
  }
  if (wants('LAYERS')) {
    // The same picture with no layers: where they cut, how much, and that what they cut lies flat.
    const plain = load({ plants: [...(PLANTS.find((p) => p.n === PLANT)?.at ?? []), [A, 'const cut = g.low > 0 ?', 'const cut = false ?']] });
    const cut = (h, conf) => {
      const [x, y] = [shot(conf, [h, 0]), shot(conf, [h, 0], null, {}, plain)];
      const dark = Uint8Array.from(x.px, (c, i) => (x.sky[i] === 1 && lum(y.px[i]) - lum(c) > 5 ? 1 : 0));
      const runs = (step, across) => { let [n, sum] = [0, 0]; for (let a = 0; a < across; a += 1) { let run = 0; for (let b = 0; b <= dark.length / across; b += 1) { const i = step === 1 ? a * W + b : b * W + a; if (b < dark.length / across && dark[i] === 1) run += 1; else { if (run > 1) { n += 1; sum += run; } run = 0; } } } return sum / Math.max(1, n); };
      return { share: mean(Array.from(dark).filter((_, i) => x.sky[i] === 1)), wide: runs(1, H), tall: runs(W, W) };
    };
    const [low, high] = [cut(-0.05, {}), cut(0.5, UP)];
    claim('LAYERS', low.share > 0.06 && low.share < 0.6 && low.wide > 1.8 * low.tall && high.share < 0.01, `they darken ${(100 * low.share).toFixed(0)}% of a low sun's sky, in streaks ${low.wide.toFixed(1)} cells long and ${low.tall.toFixed(1)} high (their dithered edges counted); ${(100 * high.share).toFixed(1)}% of a high one's`);
  }
  if (wants('FIRE')) {
    const conf = { kind: 'ocean', clouds: true };
    const by = (a) => shot(conf, a);
    const [there, off, clear] = [by([-0.03, 0]), by([-0.03, 150]), shot({ kind: 'ocean' }, [-0.03, 0])];
    const p = sunAt(there, [-0.03, 0]);
    // (A cloud: a cell of sky that is another colour without them.)
    const v = []; const w = [];
    there.sky.forEach((on, i) => { if (on === 1 && there.px[i] !== clear.px[i] && Math.hypot((i % W) - p.x, Math.floor(i / W) - p.y) < 70 && Math.hypot((i % W) - p.x, Math.floor(i / W) - p.y) > 14) { v.push(there.px[i]); w.push(off.px[i]); } });
    const [a, b] = [mean(v.map((c) => c & 255)), mean(w.map((c) => c & 255))];
    claim('FIRE', v.length > 200 && a > b + 30 && mean(v.map(warm)) > mean(w.map(warm)) + 0.012, `${v.length} cells of cloud: red ${a.toFixed(0)} of 255 beside a low sun, ${b.toFixed(0)} with the sun behind you; red over blue ${mean(v.map(warm)).toFixed(2)} and ${mean(w.map(warm)).toFixed(2)}`);
  }
  if (wants('BOTH')) {
    const [a, b] = [[0.24, -22], [-0.03, 22]];
    const [both, one] = [shot({ user: 0.15 }, a, b), shot({ user: 0.15 }, a)];
    // (What the glows add: against the same two suns with no evening, for the old sky is red round a low red sun by itself.)
    const wasOn = L.Air.EVENING.on; L.Air.EVENING.on = false; const none = shot({ user: 0.15 }, a, b); L.Air.EVENING.on = wasOn;
    const [p, q] = [sunAt(both, a), sunAt(both, b)];
    const added = (at) => [0, 8, 16].map((s) => mean(ring(both, at, 3, 12, (c) => (c >>> s) & 255)) - mean(ring(none, at, 3, 12, (c) => (c >>> s) & 255)));
    const [byWhite, byRed] = [added(p), added(q)], tilt = ([r, , bl]) => r - bl;
    const [white, red, was] = [mean(ring(both, p, 0, 9, warm)), mean(ring(both, q, 3, 12, warm)), mean(ring(one, q, 3, 12, warm))];
    const mid = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
    const cross = [mean(ring(both, mid, 0, 12, warm)), mean(ring(one, mid, 0, 12, warm))];
    // (Measured: the red one's glow is redder than the white one's by 78 of 255; by 30 in the first one's colours, by -20 with one glow only.)
    claim('BOTH', tilt(byRed) - tilt(byWhite) > 55 && byRed[0] > 20 && red > white + 0.12 && red > was + 0.1 && cross[0] > cross[1] + 0.03 && cross[0] < red - 0.03, `red over blue ${white.toFixed(2)} round the white one, ${red.toFixed(2)} round the red one (${was.toFixed(2)} there without it), ${cross[0].toFixed(2)} between them (${cross[1].toFixed(2)}); the glows add ${byWhite.map((v) => v.toFixed(0)).join('/')} round the white one, ${byRed.map((v) => v.toFixed(0)).join('/')} round the red one (its red over its blue ${(tilt(byRed) - tilt(byWhite)).toFixed(0)} more)`);
  }
  if (wants('THREE')) {
    const [b, c] = [[0.02, -28], [0.02, 28]];
    let suns = null;
    const s = shot({}, [-0.5, 180], [0.02, 0], { ink: RED, lit2: 0.9, at: (at) => (suns = [b, c].map((x) => { const [X, Y, Z] = way(at, x); return { x: X, y: Y, z: Z, ink: RED, lit: 0.9 }; })) });
    const mid = (a) => mean(ring(s, sunAt(s, a), 0, 4, lum));
    const [left, right, between] = [mid(b), mid(c), mid([0.02, 0])];
    claim('THREE', suns !== null && left > between + 25 && right > between + 25, `light ${left.toFixed(0)} and ${right.toFixed(0)} where the two others stand, ${between.toFixed(0)} between them`);
  }
  if (wants('CLOUDED')) {
    // From over its clouds, still in its air: where cloud lies whole over the land, what a low sun adds.
    const conf = { kind: 'ocean', clouds: true, away: 1.045 };
    const cold = load({ plants: [...(PLANTS.find((p) => p.n === PLANT)?.at ?? []), [G, '&& evenings();', '&& false;']] });
    const [x, y] = [shot(conf, [0.08, 70]), shot(conf, [0.08, 70], null, {}, cold)];
    const v = []; let land = 0;
    x.px.forEach((c, i) => { if (x.sky[i] === 1) return; if (x.cover[i] > 0.3) v.push(Math.abs(lum(c) - lum(y.px[i])) > 1 ? 1 : 0); else if (c !== y.px[i]) land += 1; });
    claim('CLOUDED', v.length > 300 && land > 300 && mean(v) < 0.02, `of ${v.length} cells of thick cloud ${(100 * mean(v)).toFixed(1)}% are changed by a low sun's light on the land, and ${land} cells of land are`);
  }
  if (wants('DIM')) {
    const [a, b] = [[-0.5, 180], [0.1, 0]];
    const at = (lit2) => { const s = lit2 === 0 ? shot({}, a) : shot({}, a, b, { lit2, ink: WHITE }); const p = sunAt(s, b); return { mid: mean(ring(s, p, 0, 1.2, lum)), wide: mean(ring(s, p, 25, 60, lum)) }; };
    const none = at(0);
    const [full, dim] = [at(1), at(0.12)];
    claim('DIM', dim.wide - none.wide < 0.7 * (full.wide - none.wide) && dim.wide > none.wide + 5 && dim.mid > 215, `one 0.12 as bright lifts the sky round it by ${(dim.wide - none.wide).toFixed(0)}, a whole one by ${(full.wide - none.wide).toFixed(0)}; its middle is ${dim.mid.toFixed(0)} of 255`);
  }
  if (wants('THIN')) {
    const at = (depth) => { const s = shot({ ...UP, depth }, [0.5, 0]); const p = sunAt(s, [0.5, 0]); return { sky: mean(ring(s, p, 60, 110, lum)), hot: ring(s, p, 0, 25, (c) => (lum(c) > 200 ? 1 : 0)).reduce((x, y) => x + y, 0), mid: mean(ring(s, p, 0, 1.2, lum)) }; };
    const [thin, deep] = [at(0.3), at(1)];
    claim('THIN', thin.sky < 0.6 * deep.sky && thin.hot * 3 < deep.hot && thin.mid > 215, `thin air: a sky of ${thin.sky.toFixed(0)} and ${thin.hot} bright cells, its middle ${thin.mid.toFixed(0)}; deep air: ${deep.sky.toFixed(0)} and ${deep.hot}`);
  }
  if (wants('NONE')) {
    // (Against the same ground with no sun given to the air.)
    const B = load({ plants: [[G, 'airFrame({ suns: airSuns', 'airFrame({ suns: []']] });
    const same = (conf, a, b) => { const [x, y] = [shot(conf, a, b), shot(conf, a, b, {}, B)]; let n = 0; x.px.forEach((c, i) => { if (c !== y.px[i]) n += 1; }); return n; };
    const off = [same({ kind: 'airless' }, [0.5, 0]), same({ kind: 'airless' }, [0.05, 0]), same({ kind: 'airless' }, [0.05, 30], [0.3, -30]), same({ away: 2.2 }, [0.05, 60]), same({ away: 1.12, clouds: true }, [0.05, 60], [0.3, -30])];
    claim('NONE', off.every((n) => n === 0), `cells that changed: no air by day, low sun, two suns ${off.slice(0, 3).join(', ')}; with air from orbit and from just over it ${off.slice(3).join(', ')}`);
  }
  if (wants('CLEAR') || wants('EVEN')) {
    const frames = 90;
    const [back, lights] = [[], []];
    const was = [];
    fly(L, { kind: 'ocean', path: 'still', away: 1.006, frames, W, H, clouds: false, sunInk: WHITE, suns: (n, at) => ({ first: way(at, [-0.03 - (0.12 * Math.max(0, n)) / frames, 0]) }) }, (f) => {
      const px = f.px.slice(0, 50 * W);
      lights.push(mean(Array.from(px, lum)));
      if (was.length === 2) { let n = 0; for (let i = 0; i < px.length; i += 1) if (px[i] === was[0][i] && px[i] !== was[1][i]) n += 1; back.push(n / px.length); }
      was.push(px);
      if (was.length > 2) was.shift();
    });
    // (A view at rest is worked out over four pictures.)
    const step = Math.max(...lights.slice(4).map((x, i) => Math.abs(x - lights[i])));
    if (wants('CLEAR')) {
      const s = shot({}, [0.05, 0]);
      // Flat: a cell the same as the next one but three (the dither's own width).
      claim('CLEAR', Math.max(...back) < 0.008 && new Set(skyOf(s, (c) => c)).size < 900, `at most ${(100 * Math.max(...back)).toFixed(2)}% of the sky goes back to what it was a picture ago (0.8); ${new Set(skyOf(s, (c) => c)).size} colours in a low sun's sky`);
    }
    if (wants('EVEN')) claim('EVEN', step < 5 && lights.at(-1) < lights[0], `an evening in ${frames} pictures: the sky's light goes from ${lights[0].toFixed(0)} to ${lights.at(-1).toFixed(0)}, ${step.toFixed(2)} of 255 at most in four of them (5)`);
  }
  if (wants('LAND')) {
    // Low over hills, the sun to the right: what it adds to the slopes that face it, and to those turned from it.
    const land = { kind: 'temperate', away: 1.012 };
    const cold = load({ plants: [...(PLANTS.find((p) => p.n === PLANT)?.at ?? []), [G, 'const evening = read && ', 'const evening = false && ']] });
    // (`other`: it is the second sun, the first well down.)
    const by = (high, other = false) => {
      const at = (round, from) => (other ? shot(land, [-0.6, 180], [high, round], { ink: WHITE }, from) : shot(land, [high, round], null, {}, from));
      const [x, y] = [at(70, L), at(70, cold)];
      // (Which way a slope leans: by the world's own heights, a step toward the sun and a step from it.)
      const w = require('./terrain-readable/lib.cjs').worldOf(L, 'temperate', 0).w;
      const sun = way(x.where, [high, 70]);
      const lean = new Map();
      const leanOf = (s) => { if (!lean.has(s)) { const q = x.q(s); const k = q[0] * sun[0] + q[1] * sun[1] + q[2] * sun[2]; const d = sun.map((v, n) => v - k * q[n]); const l = Math.hypot(...d); const h = (o) => { const r = q.map((v, n) => v + (d[n] / l) * o); const m = Math.hypot(...r); return L.T.sample(w, ...r.map((v) => v / m), 0.004, false); }; lean.set(s, (h(-0.003) - h(0.003)) / 0.006); } return lean.get(s); };
      const [face, back] = [[], []];
      // (Not snow, nor sea: what is bright already gets no brighter.)
      x.px.forEach((c, i) => { if (x.sky[i] === 1 || i < 80 * W || i % 3 !== 0 || lum(y.px[i]) > 150 || !x.land(i)) return; const r = (100 * (lum(c) - lum(y.px[i]))) / (lum(y.px[i]) + 1); const d = leanOf(x.at0(i)); if (d > 3) face.push(r); else if (d < -3) back.push(r); });
      return { face: mean(face), back: mean(back), n: Math.min(face.length, back.length) };
    };
    if (process.env.AIR_SAY) { for (const h of [0.15]) console.log(by(h)); }
    const [low, high, second] = [by(0.15), by(0.6), by(0.15, true)];
    claim('LAND', low.n > 200 && low.face > 20 && low.face > 2 * low.back && Math.abs(high.face) < 0.5 && second.face > 20 && second.face > 2 * second.back, `a slope that faces a low sun is ${low.face.toFixed(0)}% lighter for it, one turned away ${low.back.toFixed(0)}%; by a high sun ${high.face.toFixed(1)}%; by the second sun alone ${second.face.toFixed(0)}% and ${second.back.toFixed(0)}%`);
  }
  if (wants('KEPT')) {
    // One view, still, sixteen pictures; after the tenth another body's turn is where its own was, and its own is somewhere else.
    const run = (moves) => {
      const list = new Float64Array(18);
      const own = [1, 0, 0, 0, 1, 0, 0, 0, 1];
      const other = [0, 0, 1, 0, 1, 0, -1, 0, 0];
      list.set(own, 0);
      const out = [];
      fly(L, { kind: 'temperate', path: 'still', away: 1.006, frames: 16, W, H, clouds: false, sunInk: WHITE, turned: (n) => { const at = moves && n >= 10 ? 9 : 0; list.set(own, at); list.set(other, 9 - at); return list.subarray(at, at + 9); }, suns: (n, at) => ({ first: way(at, [0.1, 20]) }) }, (f) => out.push(f.px.slice()));
      return out;
    };
    const [still, moved] = [run(false), run(true)];
    const off = still.map((px, k) => { let n = 0; for (let i = 0; i < px.length; i += 1) if (px[i] !== moved[k][i]) n += 1; return n; });
    claim('KEPT', Math.max(...off) === 0, `one still view, its turn kept in another place from the eleventh picture: at most ${Math.max(...off)} of ${W * H} cells are another colour`);
  }
  if (wants('NET')) {
    const every = load({ plants: [[G, 'const NET_WIDE = 4;', 'const NET_WIDE = 1;']] });
    const said = []; let ok = true;
    for (const [a, b] of [[[0.4, 0], [0.12, 25]], [[0.12, -20], [0, 15]], [[-0.02, 0], [-0.06, 20]], [[-0.1, 0], null]]) {
      const [x, y] = [shot({ clouds: true }, a, b), shot({ clouds: true }, a, b, {}, every)];
      let [n, most] = [0, 0];
      x.px.forEach((c, i) => { if (c === y.px[i]) return; n += 1; most = Math.max(most, Math.abs(lum(c) - lum(y.px[i]))); });
      ok &&= n < 0.02 * W * H && most < 40;
      said.push(`${((100 * n) / (W * H)).toFixed(2)}% by ${most.toFixed(0)}`);
    }
    claim('NET', ok, `cells of a sky other than with every place worked out, and the most their light is off, from two suns up to one long set: ${said.join('; ')} (2%, 40)`);
  }
  if (wants('STANDS')) {
    const count = [A, '    if (out[at] === out[at]) continue;\n', '    if (out[at] === out[at]) continue;\n    (globalThis as unknown as { NET_ASKED: number }).NET_ASKED += 1;\n'];
    const plant = PLANTS.find((p) => p.n === PLANT)?.at ?? [];
    const [own, anew] = [load({ plants: [count, ...plant] }), load({ plants: [[G, 'if (!airStands || net.some(', 'if (true || net.some('], [A, 'if (!same) {', 'if (true) {'], [A, 'if (inksMoved()) {', 'if (inksMoved() || true) {']] })];
    // (The suns stand for sixteen pictures, go down for sixteen, stand again. And `round`: one high sun goes round sideways meanwhile: the sky under its glow stays as it was.)
    const run = (from, round = false) => { const [out, asked] = [[], []]; globalThis.NET_ASKED = 0; fly(from, { kind: 'ocean', path: 'still', away: 1.006, frames: 48, W, H, clouds: true, sunInk: WHITE, user: round ? 0.5 : 0, suns: (n, at) => { const k = Math.min(16, Math.max(0, n - 16)); const [x, y, z] = way(at, [0.05 - k * 0.008, 25]); return round ? { first: way(at, [0.5, k * 0.5]) } : { first: way(at, [0.2 - k * 0.012, -15]), second: { x, y, z, lit1: 1, lit2: 1, ink: RED } }; } }, (f) => { out.push(f.px.slice()); asked.push(globalThis.NET_ASKED); globalThis.NET_ASKED = 0; }); return { out, asked }; };
    const [x, y, u, v] = [run(own), run(anew), run(own, true), run(anew, true)];
    const off = [...x.out, ...u.out].map((px, k) => { let n = 0; const other = k < 48 ? y.out[k] : v.out[k - 48]; px.forEach((c, i) => { if (c !== other[i]) n += 1; }); return n; });
    const [still, moving] = [x.asked.slice(8, 16), x.asked.slice(17, 32)].map((v) => Math.max(...v));
    claim('STANDS', Math.max(...off) === 0 && still === 0 && moving > 100, `places worked out in a picture: ${still} while the suns stand, up to ${moving} as they go down; cells other than with all of it made anew each time: ${Math.max(...off)} at most in 96 pictures`);
  }
  if (wants('NUMBERS')) {
    const [a, b] = [[0.4, -30], [-0.05, 20]];
    const s = shot({}, a, b, { lit2: 0.3 });
    const right = s.light.length === 2 && [a, b].every((x, i) => { const d = way(s.where, x); return Math.hypot(d[0] - s.light[i].x, d[1] - s.light[i].y, d[2] - s.light[i].z) < 1e-6; });
    const out = [1, 0.3, 0.1, 0].map((up) => { const o = { ink: 0, strength: 0, red: 0 }; if (s.light[0] !== undefined) L.Air.sunlightAt(s.light[0], up, o); return o; });
    const night = { ink: 0, strength: 1, red: 0 };
    if (s.light[0] !== undefined) L.Air.sunlightAt(s.light[0], -0.1, night);
    const reddens = out.every((o, i) => i === 0 || (o.red >= out[i - 1].red && warm(o.ink) > warm(out[i - 1].ink)));
    claim('NUMBERS', right && s.light[1].red > 0.9 && s.light[0].red < 0.2 && s.light[1].lit < s.light[0].lit && reddens && night.strength === 0, `${s.light.length} suns handed over${right ? ', each the way it is' : ''}: red ${s.light.map((x) => x.red.toFixed(2)).join(' and ')}, bright ${s.light.map((x) => x.lit.toFixed(2)).join(' and ')}; the first one's colour from overhead to the horizon, red over blue ${out.map((o) => warm(o.ink).toFixed(2)).join(', ')}; set, ${night.strength}`);
  }
  console.log(failed === 0 ? 'check-terrain-sun-air: ok' : `check-terrain-sun-air: ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
}
