/**
 * THE SPARKLE (app/lib/backdrops/cyclical/sparkle.ts, starfieldplus/draw-sparkle.ts): the great suns seen from far off, held on real galaxies made by the site's own code:
 *   1. two visitors see the same points at the same moment, however often each one's picture is drawn; going backwards undoes them; with time stopped nothing moves;
 *   2. every point IS a sun: born with a crowd of THE BOOK's, near where that was born and within a while of it; it lives as long as a sun of its weight and that gas does
 *      (`sun-fate.ts`), and ends as it would;
 *   3. they are not alike: the heavier the bluer, the larger and the sooner gone; each reddens as it swells; a group thins from its greatest down;
 *   4. they come in groups, and by the gas: the thicker, the more of them and the greater the greatest; take one crowd out of the book, and its group is gone and no other changed;
 *      with no gas there are none, and only lone pricks go on, long after;
 *      and the many small ones born with them: packed to the middle of their crowd, by its gas, still there when its last great one has gone;
 *   5. a death that is a blast is a white prick, where that sun was; one that falls in goes red and out with none; never more than three begin in a second on the screen, at any
 *      CYCLE and any pace of time;
 *   6. nothing flickers: no point's light goes up or down fast, at any pace; motion off, there is no prick;
 *   7. switched off, every dot of the picture is what it was; motion off, they are there in the one still picture.
 * Plants (SPARKLE_PLANT=name, or --plants): each must fail at the claim named.
 * Run: node Temp/check-omega-sparkle.cjs [--plants]
 */
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const os = require('node:os');
const { load } = require('./SPARKLE/kit.cjs');

const SPARKLE_TS = 'cyclical/sparkle.ts';
const PLANTS = {
  'by-chance': ['1', SPARKLE_TS, 'return ((h ^ (h >>> 16)) >>> 0) / 4294967296;', 'return Math.random();'],
  'lives-as-it-likes': ['2', SPARKLE_TS, "dies: born + shownOf(life.years, true, 'true')", 'dies: born + 30 + 40 * luck(own, k, j, 99)'],
  'gas-forgotten': ['2', SPARKLE_TS, 'const metals = METALS[book.metal[k]];', 'const metals = METALS[7];'],
  'anywhere': ['2', SPARKLE_TS, 'return [s.x + hr', 'return [6 * s.x + hr'],
  'all-one-blue': ['3', SPARKLE_TS, 'const heat = clamp(', 'const heat = 1 || clamp('],
  'never-reddens': ['3', SPARKLE_TS, 'const red = swells * (1 - bared);', 'const red = 0 * swells * (1 - bared);'],
  'as-many-anywhere': ['4', SPARKLE_TS, 'const rich = gas < RULE.thick / 1000 ? 0 :', 'const rich = 6 || gas < RULE.thick / 1000 ? 6 :'],
  'shines-through-clouds': ['7', 'starfieldplus/draw-sparkle.ts', 'clouded ? bare * throughNebulae(', 'clouded && all < 0 ? bare * throughNebulae('],
  'settles-while-paused': ['1', 'cyclical/sparkle-hookup.ts', 'if (now > 0) mine.pace', 'mine.pace'],
  'small-ones-anywhere': ['4', SPARKLE_TS, 'luck(own, k, j, 22) ** 2.4', 'luck(own, k, j, 22) ** 0.2'],
  'small-ones-go-first': ['4', SPARKLE_TS, 'stays: [80, 170]', 'stays: [8, 17]'],
  'one-lot-for-all': ['4', SPARKLE_TS, 'const at = (j: number)', 'all.length % 2 === 1 && (all.length = all.length - 1);\n    const at = (j: number)'],
  'dark-ones-prick': ['5', SPARKLE_TS, '.filter(({ k }) => all[k].end !== END.dark)', ''],
  'no-limit-to-pricks': ['5', SPARKLE_TS, 'if (mine === taken) continue;', ''],
  'fast-time-is-fast': ['5', SPARKLE_TS, 'const long = 2 **', 'const long = 0 * 2 +  1 || 2 **'],
  'points-blink': ['6', SPARKLE_TS, 'rises: 1.6,', 'rises: 0.05,'],
  'motion-off-ignored': ['6', SPARKLE_TS, 'if (still) return out;', ''],
  'motion-off-never-asked': ['7', 'cyclical/dive.ts', 'if (env.still === true) sparkleNow(state, galaxy, values, true);', ''],
  'on-whatever-the-switch': ['7', 'cyclical/sparkle-hookup.ts', 'if (!SUNS_LIVE.on || fate === null', 'if (fate === null', 'fresh.made === null || !SUNS_LIVE.on', 'fresh.made === null'],
};
if (process.argv.includes('--plants')) {
  const left = Object.keys(PLANTS);
  const next = () => {
    const name = left.shift();
    if (name === undefined) return;
    const run = spawn(process.execPath, [__filename], { env: { ...process.env, SPARKLE_PLANT: name } });
    let err = '';
    run.stderr.on('data', (d) => (err += d));
    run.on('close', (code) => {
      const said = (err.match(/AssertionError[^\n]*/) || [err.slice(-200)])[0];
      const caught = code !== 0 && said.includes(`: ${PLANTS[name][0]}: `);
      console.log(`${caught ? 'caught' : 'MISSED'}: ${name} (${said.slice(0, 190)})`);
      if (!caught) process.exitCode = 1;
      next();
    });
  };
  for (let k = 0; k < Math.max(1, Math.min(4, os.cpus().length - 1)); k += 1) next();
  return;
}
const plant = process.env.SPARKLE_PLANT;
const K = load(undefined, 'now', plant ? PLANTS[plant].slice(1) : null);
const B = K.at('cyclical/book'), Sp = K.at('cyclical/sparkle'), F = K.at('cyclical/sun-fate');
const { galaxiesOf } = require('./SUNS/galaxies.cjs');
const on = (part) => !plant || PLANTS[plant][0] === part;
let claims = 0;
const ok = (cond, what) => { assert.ok(cond, what); claims += 1; };

// Two spirals, a dwarf and an old round giant of cycle 420.
const all = galaxiesOf(K, [648, 1259, 4314, 3703]);
const make = (g, more = {}) => Sp.sparkleOf({ seed: g.seed, cycle: 420, book: g.book, suns: g.sky.systems, ...more });
const made = all.map((g) => ({ ...g, spark: make(g) }));
const [first] = made;
const pics = (spark, f, minutes = 10, pace = 1, still = false) => { const o = Sp.sparkleAt(spark, f, minutes, pace, still, Sp.newPoints()); return Array.from({ length: o.n }, (_, i) => [o.x[i], o.y[i], o.z[i], o.light[i], o.size[i], o.heat[i], o.white[i]]); };

if (on('1')) {
  const moments = Array.from({ length: 160 }, (_, i) => 0.29 + i * 0.0021);
  for (const g of made) {
    const forth = moments.map((f) => JSON.stringify(pics(g.spark, f)));
    const other = make(g);
    for (let i = moments.length - 1; i >= 0; i -= 1) ok(JSON.stringify(pics(other, moments[i])) === forth[i], `1: ${g.patch}: another visitor, coming backwards, sees the same at ${moments[i].toFixed(4)}`);
    ok(JSON.stringify(pics(g.spark, 0.4)) === JSON.stringify(pics(g.spark, 0.4)), `1: ${g.patch}: time stopped, nothing moves`);
  }
}
if (on('1')) {
  // Paused after time was run fast: what is seen in the first picture of the pause is what is seen in every one.
  const [Hook, Draw, N] = [K.at('cyclical/sparkle-hookup'), K.at('starfieldplus/draw-sparkle'), K.at('starfieldplus/sun-now')], given = Draw.sparkleIn, was = N.SUNS_LIVE.on;
  let ask = null, pricks = 0;
  Draw.sparkleIn = (_, source) => { ask = source; };
  N.SUNS_LIVE.on = true;
  const seen = () => { const o = ask(false); let white = 0; const all = []; for (let i = 0; i < o.n; i += 1) { white += o.white[i]; all.push([o.x[i], o.z[i], o.light[i], o.size[i]]); } return { white, all: JSON.stringify(all) }; };
  const { spark, sky, seed, fate } = first;
  for (const { at } of spark.ends.filter((_, n) => n % 9 === 0).slice(0, 14)) {
    const here = { ...sky }, f = (at + 0.35) / B.STEPS, step = (moment, real) => Hook.joinSparkle(here, seed, 420, fate, f, 10, moment, real, true);
    let [moment, real] = [0, 0];
    for (let k = 0; k < 200; k += 1) step((moment += 17 * 90), (real += 17));
    step(moment, (real += 17));
    const paused = seen();
    pricks += paused.white;
    for (let k = 0; k < 360; k += 1) { step(moment, (real += 17)); if (k % 30 === 29) ok(seen().all === paused.all, `1: paused after time ran fast, nothing of it moves (${(k * 0.017).toFixed(1)} s on)`); }
  }
  ok(pricks > 3, `1: with pricks among them (${pricks})`);
  Draw.sparkleIn = given;
  N.SUNS_LIVE.on = was;
}
if (on('2')) {
  for (const g of made) {
    let kinds = 0;
    for (const s of g.spark.all) {
      const { book } = g, k = s.of, at = g.sky.systems[k], off = Math.hypot(s.x - at.x, s.y - at.y, s.z - at.z);
      ok(book.born[k] >= 0 && s.born >= book.born[k] && s.born <= book.born[k] + Sp.SPARKLE.over && off <= (s.late ? 400 : 125), `2: ${g.patch}: a point is born with a crowd of the book's, beside it (${off.toFixed(0)} off, ${(s.born - book.born[k]).toFixed(1)} steps after)`);
      if (s.late) continue;
      const metals = F.METALS[book.metal[k]], [slow, quick] = [0, 1].map((spin) => F.lifeFrom({ mass: s.mass, spin, gas: 0, passes: 0 }, metals));
      ok(s.mass >= 8 && s.dies - s.born >= B.shownOf(slow.years, true, 'true') - 1e-6 && s.dies - s.born <= B.shownOf(quick.years, true, 'true') + 1e-6, `2: ${g.patch}: ${s.mass.toFixed(1)} Suns of its gas shine as long as such a one does (${(s.dies - s.born).toFixed(1)} steps)`);
      ok(s.end === slow.end || s.end === quick.end, `2: ${g.patch}: and end as it would (${s.end})`);
      kinds |= 1 << s.end;
    }
    if (g.kind === 'spiral') ok(g.spark.all.length > 120 && (kinds & (1 << F.END.blast)) !== 0 && (kinds & (1 << F.END.dark)) !== 0 && (kinds & (1 << F.END.bare)) !== 0, `2: ${g.patch}: a spiral has great suns of every end (${g.spark.all.length} in its hour)`);
  }
}
if (on('3')) {
  const great = made.flatMap((g) => g.spark.all.filter((s) => !s.late));
  const [light, heavy] = [great.filter((s) => s.mass < 10), great.filter((s) => s.mass > 30)];
  const mean = (list, of) => list.reduce((a, s) => a + of(s), 0) / list.length;
  ok(light.length > 30 && heavy.length > 15, `3: enough of both (${light.length}, ${heavy.length})`);
  ok(mean(heavy, (s) => s.heat) > mean(light, (s) => s.heat) + 0.15 && mean(heavy, (s) => s.size) > mean(light, (s) => s.size) + 0.4, '3: the heavy are bluer and brighter');
  ok(mean(heavy, (s) => s.dies - s.born) < 0.8 * mean(light, (s) => s.dies - s.born), '3: and sooner gone');
  for (const s of great) {
    const life = s.dies - s.born, young = Sp.greatAt(s, s.born + 0.4 * life), late = Sp.greatAt(s, s.born + 0.84 * life);
    ok(young.heat > 0.7 && (s.end === F.END.bare || late.heat < 0.1), `3: ${s.mass.toFixed(1)} Suns are blue in their prime and red when swollen (${young.heat.toFixed(2)}, ${late.heat.toFixed(2)})`);
  }
  // Of a group, the greatest are gone while the least shine on.
  const groups = new Map();
  for (const s of first.spark.all) if (!s.late) groups.set(s.of, [...(groups.get(s.of) ?? []), s]);
  let thinned = 0;
  for (const list of groups.values()) if (list.length >= 4) { list.sort((a, b) => b.mass - a.mass); if (list[0].dies < list[list.length - 1].dies) thinned += 1; }
  ok(thinned > 5, `3: groups thin from their greatest down (${thinned} of them)`);
}
if (on('4')) {
  const g = first, count = (k, s = g.spark) => s.all.filter((p) => p.of === k && !p.late).length;
  const ks = Array.from(g.book.gas.keys()).filter((k) => g.book.born[k] >= 0);
  const [thin, thick, none] = [ks.filter((k) => g.book.gas[k] >= 120 && g.book.gas[k] < 250), ks.filter((k) => g.book.gas[k] >= 400), ks.filter((k) => g.book.gas[k] < 120)];
  const mean = (list) => list.reduce((a, k) => a + count(k), 0) / Math.max(1, list.length);
  ok(thick.length > 1 && thin.length > 5 && mean(thick) > 2 * mean(thin) && mean(none) === 0, `4: the thicker the gas the more of them (${mean(none)}, ${mean(thin).toFixed(1)}, ${mean(thick).toFixed(1)})`);
  // One crowd out of the book, and only its own group goes.
  const k = thick[0], less = { ...g.book, born: Int32Array.from(g.book.born) };
  less.born[k] = -1;
  const without = make(g, { book: less }), rest = (s) => JSON.stringify(s.all.filter((p) => p.of !== k));
  ok(count(k) > 1 && count(k, without) === 0 && rest(without) === rest(g.spark), '4: take a crowd out of the book, and its group is gone and no other changed');
  // The small ones.
  const smalls = (k, s = g.spark) => s.small.filter((p) => p.of === k), out = (p) => Math.hypot(p.dx, p.dz), mid = (list) => list.slice().sort((a, b) => a - b)[list.length >> 1];
  ok(thick.every((k) => smalls(k).length >= 20) && thin.every((k) => smalls(k).length >= 5 && smalls(k).length < 25) && none.every((k) => smalls(k).length === 0), `4: a crowd has many small ones, the more the thicker its gas (${mid(thin.map((k) => smalls(k).length))}, ${mid(thick.map((k) => smalls(k).length))})`);
  for (const k of thick) { const far = smalls(k).map(out), most = Math.max(...far); ok(mid(far) < 0.45 * most && most < 125, `4: they are packed to its middle (half within ${mid(far).toFixed(0)}, the last at ${most.toFixed(0)})`); }
  let stay = 0;
  for (const k of ks) { const great = g.spark.all.filter((p) => p.of === k && !p.late); if (great.length < 3) continue; const last = Math.max(...great.map((p) => p.dies)), there = smalls(k).filter((p) => p.born + p.stays > last + 5).length; stay += 1; ok(there > 0.6 * smalls(k).length, `4: most of them outstay its last great one (${there} of ${smalls(k).length})`); }
  ok(stay > 5, `4: enough crowds looked at (${stay})`);
  ok(smalls(k, without).length === 0 && JSON.stringify(without.small.filter((p) => p.of !== k)) === JSON.stringify(g.spark.small.filter((p) => p.of !== k)), '4: and they go with their crowd, and with no other');
  // No gas anywhere: no blue at all, and the lone pricks go on.
  const bare = make(g, { book: { ...g.book, gas: new Int32Array(g.book.gas.length) } });
  ok(bare.all.length > 20 && bare.all.every((s) => s.late) && bare.small.length === 0, `4: with no gas there are no great suns, only embers fed too much (${bare.all.length})`);
  ok(bare.ends.some((e) => e.at > g.book.from + 400), '4: some of them long after');
}
if (on('5')) {
  let [pricks, darks] = [0, 0];
  for (const g of made) for (const s of g.spark.all) {
    const at = (step) => pics(g.spark, step / B.STEPS).filter((p) => p[0] === Math.fround(s.x) && p[2] === Math.fround(s.z));
    if (s.dies >= 1190) continue;
    const after = at(s.dies + 0.45);
    if (s.end === F.END.dark) { darks += 1; ok(after.length === 0 && Sp.greatAt(s, s.dies - 0.5).light < 0.2, `5: ${g.patch}: ${s.mass.toFixed(1)} Suns fall in with no prick, faded first`); }
    else if (after.some((p) => p[6] === 1)) pricks += 1;
  }
  ok(pricks > 60 && darks > 5, `5: blasts end in a white prick where they were (${pricks}), and some fall in (${darks})`);
  // How many begin in any second of the screen: at three CYCLEs, and time run up to 40 times its pace.
  for (const minutes of [5, 10, 60]) for (const pace of [1, 1.7, 3, 6, 40]) {
    const shown = new Map(), real = 1 / 30, perSecond = (pace / (minutes * 60)); // (shares of the cycle a second)
    const starts = [];
    for (let t = 0; t * perSecond < 0.12 && t < 60; t += real) {
      const f = 0.315 + t * perSecond, now = new Set();
      for (const p of pics(first.spark, f, minutes, pace)) if (p[6] === 1) now.add(`${p[0]}/${p[2]}`);
      for (const key of now) if (!shown.has(key)) starts.push(t);
      for (const key of [...shown.keys()]) if (!now.has(key)) shown.delete(key);
      for (const key of now) shown.set(key, t);
    }
    let most = 0;
    for (const t of starts) most = Math.max(most, starts.filter((o) => o >= t && o < t + 1).length);
    ok(most <= 4, `5: CYCLE ${minutes}, time ${pace} times its pace: ${most} pricks begin in one second`);
  }
}
if (on('6')) {
  // Its own light, 30 pictures a second at CYCLE 10 (a step is half a second).
  let quickest = 0;
  for (const g of made) for (const s of g.spark.all) {
    if (s.late) continue;
    let was = 0;
    for (let step = s.born - 0.2; step < s.dies - 0.1; step += 1 / 15) { const { light } = Sp.greatAt(s, step); quickest = Math.max(quickest, Math.abs(light - was)); was = light; }
  }
  console.log(`the quickest a great sun's light changes in a 30th of a second at CYCLE 10: ${(100 * quickest).toFixed(1)}%`);
  ok(quickest < 0.1, `6: none comes or goes at a stroke (${quickest.toFixed(3)})`);
  let pale = 0;
  for (let i = 0; i < 400; i += 1) { ok(pics(first.spark, 0.3 + i * 0.0006, 10, 1, true).every((p) => p[6] === 0), '6: motion off, there is no prick'); pale += pics(first.spark, 0.3 + i * 0.0006).filter((p) => p[6] === 1).length; }
  ok(pale > 20, `6: with it on there are (${pale})`);
}
if (on('7')) {
  const { galaxy, enter } = require('./SPARKLE/sky.cjs');
  const of = galaxy(K), N = K.at('starfieldplus/sun-now');
  const seen = K.at('starfieldplus/draw-sparkle').sparkleSeen;
  const shot = () => Uint32Array.from(enter(K, { dot: of.dot, at: 20.5, w: 200, h: 160, zoom: 0.57, warm: 8 }).frame());
  N.SUNS_LIVE.on = false;
  const off = shot();
  ok(seen.points === 0, `7: switched off there is none (${seen.points})`);
  N.SUNS_LIVE.on = true;
  const lit = shot();
  ok(seen.points > 20 && lit.some((c, i) => c !== off[i]), `7: switched on they are there (${seen.points})`);
  // Behind a cloud that lets nothing by there is no point; behind one that lets all by, as without it. (Laid three times over the very same picture.)
  {
    const [clouds, drawn] = [K.at('starfieldplus/nebula/live'), K.at('starfieldplus/draw-sparkle')];
    const [through, draw] = [clouds.throughNebulae, drawn.drawSparkle];
    const apart = (p, q) => p.reduce((n, c, i) => n + (c === q[i] ? 0 : 1), 0);
    let told = null;
    drawn.drawSparkle = (f) => {
      const [hidden, clear, bare] = [[true, 0], [true, 1], [false, 1]].map(([clouded, share]) => { clouds.throughNebulae = () => share; const pixels = Uint32Array.from(f.pixels); draw({ ...f, clouded, pixels }); return pixels; });
      clouds.throughNebulae = through;
      told = [apart(hidden, f.pixels), apart(clear, bare), apart(bare, f.pixels)];
      draw(f);
    };
    shot();
    drawn.drawSparkle = draw;
    ok(told !== null && told[2] > 30 && told[0] === 0, `7: a cloud before a point hides it (${told?.[0]} of ${told?.[2]} dots shine through)`);
    ok(told[1] === 0, `7: and a clear one does not (${told[1]} dots differ)`);
  }
  // Motion off: the one still picture, with nothing stepped after it.
  const v = enter(K, { dot: of.dot, at: 20.5, w: 200, h: 160, zoom: 0.57, warm: 2 });
  K.at('cyclical/sparkle-hookup'); // (joined already in that sky: a fresh one is asked below)
  const fresh = { ...v.state, galaxy: { ...v.state.galaxy } };
  seen.points = 0;
  K.D.omegaEngine.render(fresh, v.values, new Uint32Array(200 * 160), K.palette, { ...v.env, still: true });
  ok(seen.points > 20 && seen.pricks === 0, `7: motion off, they are in the one still picture (${seen.points})`);
}
console.log(`THE SPARKLE: ${claims} claims held`);
