/**
 * THE SPARKLE (app/lib/backdrops/cyclical/sparkle.ts, starfieldplus/draw-sparkle.ts), held on real galaxies made by the site's own code:
 *   1. two visitors see the same points at the same moment, however often each one's picture is drawn; going backwards undoes them; with time
 *      stopped nothing moves;
 *   2. the blue follows the births: none before the first suns, thick while they are made, thinner as the gas goes, none at the end;
 *   3. take the gas away and the blue stops, and the late pricks go on, anywhere in the disc and not on the arms;
 *   4. points come where the gas is pushed: take one crowd's push out of the book and it goes quiet beside it;
 *   5. never more than three pricks begin in a second on the screen, at any CYCLE and any pace of time; and how many there are follows the births;
 *   6. nothing flickers: no point's light goes up or down fast, at any pace; motion off, all is steady and there is no prick;
 *   7. switched off, every dot of the picture is what it was; on, no point stands on a sun you can go to, and none of those is dimmed; a cloud
 *      before a point hides it, as it hides a sun (NEBULAE).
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
  'by-what-you-saw': ['1', SPARKLE_TS, 'luck(s.seed, mine, deal, 13)', 'luck(s.seed, mine + s.slots.size, deal, 13)'],
  'blue-without-births': ['2', SPARKLE_TS, 's.blue[Math.max(0, Math.min(STEPS, step))] ?? 0', '2'],
  'blue-without-gas': ['3', SPARKLE_TS, 'if (still <= 0) return -1;', 'if (still <= 0) return pick(s.old, v);', 'inGas[book.born[k]] += Math.min(1, book.gas[k] / SPARKLE.crowdGas);', 'inGas[book.born[k]] += 1;'],
  'late-ones-need-gas': ['3', SPARKLE_TS, 'const all = young + s.late[step];', 'const all = young + (gassed ? s.late[step] : 0);'],
  'push-ignored': ['4', SPARKLE_TS, 'let want = u * all - still;', 'let want = -1;'],
  'no-limit-to-pricks': ['5', SPARKLE_TS, 'seat: 700,', 'seat: 200,'],
  'fast-time-is-fast': ['5', SPARKLE_TS, 'const over = Math.log2(Math.max(1, Math.abs(pace) / SPARKLE.calmTo)) || 0;', 'const over = 0;'],
  'points-blink': ['6', SPARKLE_TS, 'swell: 1600,', 'swell: 40,'],
  'pricks-dealt-anew-at-a-stroke': ['6', SPARKLE_TS, 'if (part <= turn) pricksOf(', 'if (part <= 0) pricksOf(', 'Math.min(smooth((part - turn) / 0.36), smooth((1 + TURN.later - part) / 0.4))', '1'],
  'motion-off-never-made': ['7', 'cyclical/sparkle-hookup.ts', 'while (whole || CARE.now() < until)', 'while (CARE.now() < until && whole === null)'],
  'motion-off-never-asked': ['7', 'cyclical/dive.ts', 'if (env.still === true) sparkleNow(state, galaxy, values, true);', ''],
  'motion-off-ignored': ['6', SPARKLE_TS, 'if (still) {', 'if (still && s.crowds === null) {'],
  'shines-through-clouds': ['7', 'starfieldplus/draw-sparkle.ts', 'clouded ? light * throughNebulae(', 'clouded && all < 0 ? light * throughNebulae('],
  'points-on-suns': ['7', SPARKLE_TS, 'clear: 22,', 'clear: 0,'],
};
if (process.argv.includes('--plants')) {
  const left = Object.keys(PLANTS);
  let bad = 0;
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
      if (!caught) bad = process.exitCode = 1;
      next();
    });
  };
  for (let k = 0; k < Math.max(1, Math.min(4, os.cpus().length - 1)); k += 1) next();
  return;
}
const plant = process.env.SPARKLE_PLANT;
const K = load(undefined, 'now', plant ? PLANTS[plant].slice(1) : null);
const B = K.at('cyclical/book');
const Sp = K.at(SPARKLE_TS.slice(0, -3));
const { fieldFor } = K.at('cyclical/field');
const { RADIUS } = K.at('cyclical/layout');
const { buildGalaxy } = K.at('cyclical/structure');
/** (With a fault planted only the part that should catch it is run.) */
const on = (part) => !plant || PLANTS[plant][0] === part;
let claims = 0;
const ok = (cond, what) => { assert.ok(cond, what); claims += 1; };

// Two spirals and an old round giant of cycle 420, as THE BOOK's own check has them.
const cycle = K.R.makeCycle(0, 420, { detail: 'low' });
const rails = K.R.patchRailsOf(cycle);
const places = K.P.placesOf(cycle);
function galaxyOf(patch) {
  const kind = K.P.KIND_IDS[places.kind[patch]];
  const seed = K.R.hash(1205, 12, 0, 420, patch % 190, Math.floor(patch / 190));
  const { systems, portrait } = buildGalaxy(seed, { kind, heart: K.P.heartOf(kind, seed) });
  const field = fieldFor(kind, seed, RADIUS[kind], 'young');
  const from = rails.ignite[patch];
  const until = Math.min(rails.swallow[patch], 0.85);
  const input = { seed, suns: systems, gas: (s) => field.at(s.x, s.y, s.z).gas, from, tau: 0.045, until, lives: 'true' };
  const with_ = (book, at = (x, y, z) => field.at(x, y, z)) => ({ seed, cycle: 420, book, suns: systems, faint: portrait.grains, at });
  const book = B.bookOf(input);
  return { patch, kind, field, from, until, input, book, with_, make: () => Sp.sparkleOf(with_(book)) };
}
const spirals = [648, 1259].map(galaxyOf);
const giant = galaxyOf(3703);
const told = (p) => Array.from({ length: p.n }, (_, i) => [p.x[i], p.y[i], p.z[i], p.light[i], p.white[i]].join(' ')).sort().join('|');
const sees = (s, f, minutes = 10, pace = 1, still = false) => Sp.sparkleAt(s, f, minutes, pace, still, Sp.newPoints());
const count = (s, f, over = 0.05) => { const p = sees(s, f); let n = 0; for (let i = 0; i < p.n; i += 1) if (p.light[i] > over && p.white[i] === 0) n += 1; return n; };

// ---- 1. the same for everyone ----
for (const g of on('1') ? spirals : []) {
  const [one, two, back] = [g.make(), Sp.sparkleOf(g.with_(g.book)), g.make()];
  const start = g.from + 0.02;
  const secs = (t) => start + t / 600;
  const kept = new Map();
  for (let t = 0; t < 40 * 60; t += 1) { const p = sees(one, secs(t / 60)); if (t % 240 === 0) kept.set(t, told(p)); }
  let some = 0;
  for (const [t, was] of kept) { ok(told(sees(two, secs(t / 60))) === was, `1: ${g.patch}: someone who draws every fourth second sees the same at ${t / 60} s`); some += was.length; }
  ok(some > 1000, `1: ${g.patch}: there was something to see`);
  for (const t of [...kept.keys()].reverse()) ok(told(sees(back, secs(t / 60))) === kept.get(t), `1: ${g.patch}: the same going backwards`);
  ok(told(sees(one, secs(3))) === told(sees(one, secs(3), 10, 0)), `1: ${g.patch}: with time stopped it holds still`);
  ok(told(sees(one, secs(3))) !== told(sees(Sp.sparkleOf({ ...g.with_(g.book), cycle: 421 }), secs(3))), `1: ${g.patch}: another cycle, other points`);
}

// ---- 2. it follows the births ----
for (const g of on('2') ? spirals : []) {
  const s = g.make();
  const mean = (f) => { let sum = 0; for (let k = 0; k < 60; k += 1) sum += count(s, f + (k * 0.012) / 60, 0.2); return sum / 60; };
  const [before, young, middle, old] = [mean(g.from - 0.03), mean(g.from + 0.03), mean(g.from + 0.12), mean(g.until - 0.015)];
  console.log(`${g.patch}: blue points at once before the first suns ${before.toFixed(1)}, young ${young.toFixed(1)}, middle-aged ${middle.toFixed(1)}, old ${old.toFixed(1)}`);
  ok(before === 0, `2: ${g.patch}: none before its first suns (${before})`);
  ok(young > 25 && young <= 150, `2: ${g.patch}: many while it is young (${young})`);
  ok(middle > 1 && middle < young * 0.6, `2: ${g.patch}: fewer in middle age (${middle} of ${young})`);
  ok(old < young * 0.05, `2: ${g.patch}: next to none when old (${old})`);
  ok(sees(s, 1.2).n === 0 && sees(s, -0.1).n === 0 && sees(s, Number.NaN).n === 0, `2: ${g.patch}: none outside the cycle`);
}

// ---- 3. gas ----
if (on('3')) {
  const g = spirals[0];
  const dry = Sp.sparkleOf(g.with_(B.bookOf({ ...g.input, gas: () => 0 }), (x, y, z) => ({ gas: 0, arm: g.field.at(x, y, z).arm })));
  let [blues, whites] = [0, 0];
  const arms = [];
  for (let k = 0; k < 6000; k += 1) {
    const p = sees(dry, g.from + 0.01 + (k * 0.2) / 600 / 5);
    for (let i = 0; i < p.n; i += 1) if (p.white[i] > 0) { whites += 1; arms.push(g.field.at(p.x[i], p.y[i], p.z[i]).arm); } else blues += 1;
  }
  ok(blues === 0, `3: with no gas there is no blue (${blues})`);
  ok(whites > 20, `3: with no gas the late pricks go on (${whites})`);
  const wet = g.make();
  const gasAt = (list) => list.reduce((a, i) => a + g.field.at(wet.x[i], wet.y[i], wet.z[i]).arm, 0) / list.length;
  const step = Math.ceil((g.from + 0.05) * 1200);
  const blue = gasAt(Array.from({ length: 800 }, (_, i) => Sp.placeAt(wet, step, (i + 0.5) / 800, ((i * 0.618) % 1))));
  const late = arms.reduce((a, b) => a + b, 0) / arms.length;
  ok(blue > 0.5 && late < blue * 0.75, `3: the blue is on the arms and the late ones aren't (${blue.toFixed(2)} and ${late.toFixed(2)})`);
}

// ---- 4. the push ----
for (const g of on('4') ? spirals : []) {
  const fronts = g.book.lines.map((l, i) => [l, i]).filter(([l]) => l.what === 'FRONT').sort((a, b) => g.book.gas[b[0].place] - g.book.gas[a[0].place]);
  const [line, at] = fronts[0];
  const without = { ...g.book, lines: g.book.lines.filter((_, i) => i !== at) };
  const sun = g.input.suns[line.place];
  const beside = (s) => { let n = 0; for (let i = 0; i < 4000; i += 1) { const j = Sp.placeAt(s, line.at + 2, (i + 0.5) / 4000, (i * 0.618034) % 1); if (Math.hypot(s.x[j] - sun.x, s.y[j] - sun.y, s.z[j] - sun.z) < B.RULE.reach * 0.7) n += 1; } return n / 4000; };
  const [pushed, quiet] = [beside(g.make()), beside(Sp.sparkleOf(g.with_(without)))];
  ok(pushed > quiet * 1.25, `4: ${g.patch}: beside a crowd that pushes there are more points (${(pushed * 100).toFixed(1)}% of all; without its push ${(quiet * 100).toFixed(1)}%)`);
}

// ---- 5. pricks ----
if (on('5')) {
  const g = spirals[0];
  let most = 0;
  let seen = 0;
  for (const minutes of [1, 10, 60, 240]) for (const pace of [1, 1.4, 1.6, 3, 50, 1000]) {
    const s = g.make();
    const begun = new Map();
    // Twenty seconds on the screen, just after it lights, 20 pictures a second.
    for (let k = 0; k < 400; k += 1) {
      const f = g.from + 0.004 + (k * 0.05 * pace) / (minutes * 60);
      if (f > g.until) break;
      const p = sees(s, f, minutes, pace);
      for (let i = 0; i < p.n; i += 1) if (p.white[i] > 0 && !begun.has(`${p.x[i]} ${p.y[i]} ${Math.floor(k / 30)}`) && !begun.has(`${p.x[i]} ${p.y[i]} ${Math.floor(k / 30) - 1}`)) begun.set(`${p.x[i]} ${p.y[i]} ${Math.floor(k / 30)}`, k * 0.05);
    }
    const times = [...begun.values()].sort((a, b) => a - b);
    seen += times.length;
    for (let i = 0; i < times.length; i += 1) most = Math.max(most, times.filter((t) => t >= times[i] && t < times[i] + 0.95).length);
    ok(most <= 3, `5: CYCLE ${minutes}, time ${pace} times as fast: ${most} pricks began in one second`);
  }
  ok(seen > 40, `5: there were pricks (${seen})`);
  for (const { patch, book, make } of [...spirals, giant]) {
    const s = make();
    const born = book.lines.filter((l) => l.what === 'BORN').length * Sp.SPARKLE.standsFor;
    const [young, late] = [s.born, s.late].map((a) => a.reduce((x, y) => x + y, 0));
    ok(Math.abs((young * Sp.SPARKLE.standsFor) / born - 1) < 0.05, `5: ${patch}: as many as are born (${young * Sp.SPARKLE.standsFor} of ${born})`);
    ok(late / born > 0.0005 && late / born <= 0.0011, `5: ${patch}: the late ones are what is left of 1.1 in 1,000 by the end (${((late / born) * 1000).toFixed(2)})`);
  }
}

// ---- 6. calm ----
// (0: from three hundred times as fast back to its own pace, as after the time strip is let go.)
for (const speed of on('6') ? [1, 1.7, 7, 300, 0] : []) {
  const g = spirals[0];
  const s = g.make();
  let was = null;
  let [blue, white, begun, seen] = [0, 0, [], new Set()];
  let f = g.from + 0.01;
  let pace = speed === 0 ? 300 : speed;
  for (let k = 0; k < 1200; k += 1) {
    if (speed === 0) pace = Math.max(1, pace * 0.985);
    f += (speed === 0 ? 1 : pace) / 60 / 600;
    if (f > g.until) break;
    const p = sees(s, f, 10, pace);
    const now = [new Map(), new Map()];
    for (let i = 0; i < p.n; i += 1) { const key = `${p.x[i]} ${p.y[i]}`; const of = now[p.white[i] > 0 ? 1 : 0]; of.set(key, (of.get(key) ?? 0) + p.light[i]); }
    for (const key of now[1].keys()) if (!seen.has(key)) begun.push(k / 60);
    seen = new Set(now[1].keys());
    if (was !== null) {
      for (const kind of [0, 1]) for (const key of new Set([...now[kind].keys(), ...was[kind].keys()])) {
        const step = Math.abs((now[kind].get(key) ?? 0) - (was[kind].get(key) ?? 0));
        if (kind === 0) blue = Math.max(blue, step);
        else white = Math.max(white, step);
      }
    }
    was = now;
  }
  const most = Math.max(0, ...begun.map((at) => begun.filter((t) => t >= at && t < at + 0.95).length));
  const said = speed === 0 ? 'coming back from fast time' : `time ${speed} times as fast`;
  ok(blue < 0.1, `6: ${said}: no blue point changes by more than a tenth of its light a picture, coming or going (${blue.toFixed(3)})`);
  ok(white < 0.4, `6: ${said}: a prick never cuts in or out (${white.toFixed(3)})`);
  ok(most <= 3, `6: ${said}: ${most} pricks began in one second`);
}
if (on('6')) {
  const g = spirals[0];
  const s = g.make();
  const f = g.from + 0.03;
  const [a, b] = [sees(s, f, 10, 1, true), sees(s, f + 0.0004, 10, 1, true)];
  ok(a.n > 10 && !Array.from(a.white.slice(0, a.n)).some((v) => v > 0), `6: motion off: points and no prick (${a.n})`);
  const places = (p) => new Set(Array.from({ length: p.n }, (_, i) => `${p.x[i]} ${p.y[i]}`));
  const [pa, pb] = [places(a), places(b)];
  ok([...pa].filter((p) => !pb.has(p)).length <= 1, '6: motion off: the same points a quarter of a second later');
}

// ---- 7. the picture ----
if (on('7')) {
  const { galaxy, enter } = require('./SPARKLE/sky.cjs');
  const [w, h] = [200, 160];
  const see = (Kit, dot) => { const v = enter(Kit, { dot, at: 20.5, w, h, zoom: 0.5, warm: 6 }); let p; for (let k = 0; k < 4; k += 1) p = v.frame(); return { p: Uint32Array.from(p), v }; };
  // (The third there is: with enough bright suns in the picture to compare, 82. The first has 31 since ONE LIFE: Temp/red-glow/sparkle-suns.cjs.)
  const { dot } = galaxy(K, 2);
  const lights = see(K, dot);
  const lit = K.at('starfieldplus/draw-sparkle').sparkleSeen.points;
  Sp.SPARKLE.on = false;
  const off = see(K, dot);
  const none = K.at('starfieldplus/draw-sparkle').sparkleSeen.points;
  Sp.SPARKLE.on = true;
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
    see(K, dot);
    drawn.drawSparkle = draw;
    ok(told !== null && told[2] > 30 && told[0] === 0, `7: a cloud before a point hides it (${told?.[0]} of ${told?.[2]} dots shine through)`);
    ok(told[1] === 0, `7: and a clear one does not (${told[1]} dots differ)`);
  }
  const U = K.at('starfieldplus/universe');
  const camera = K.at('starfieldplus/sim').galaxyCameraOf(lights.v.g);
  let [changed, dimmed] = [0, 0];
  for (let i = 0; i < w * h; i += 1) if (lights.p[i] !== off.p[i]) changed += 1;
  ok(lit > 10 && changed > 30, `7: the sparkle is in the picture (${lit} points, ${changed} dots of it)`);
  ok(none === 0, '7: switched off, none is drawn');
  // Every sun you can go to that is seen in the picture without it is the same dot in the picture with it.
  // (Far off, a point may shine in front of one, as any brighter sun does: seldom, and it never takes light from it.)
  let [suns, darker] = [0, 0];
  const o = { sx: 0, sy: 0, depth: 0 };
  for (const s of lights.v.g.systems) {
    U.project(camera, s.x, s.y, s.z, w, h, o);
    const i = Math.floor(o.sy) * w + Math.floor(o.sx);
    if (o.depth < 1 || o.sx < 0 || o.sx >= w || o.sy < 0 || o.sy >= h) continue;
    const light = (p) => (p & 255) + ((p >>> 8) & 255) + ((p >>> 16) & 255);
    if (light(off.p[i]) < 420) continue;
    suns += 1;
    if (lights.p[i] !== off.p[i]) dimmed += 1;
    if (light(lights.p[i]) < light(off.p[i])) darker += 1;
  }
  ok(suns > 50 && dimmed <= suns * 0.03 && darker === 0, `7: the suns you can go to are as they were (${dimmed} of ${suns} behind a point, ${darker} darker)`);
  console.log(`suns behind a point: ${dimmed} of ${suns}`);
  const s = spirals[0].make();
  const picks = Array.from({ length: 1000 }, (_, i) => Sp.placeAt(s, 400, (i + 0.5) / 1000, (i * 0.618) % 1));
  ok(picks.every((i) => spirals[0].input.suns.every((sun) => Math.hypot(sun.x - s.x[i], sun.y - s.y[i], sun.z - s.z[i]) >= 21.9)), '7: no point stands on a sun you can go to');
  ok(s.crowds.length > 5 && s.crowds.every((c) => spirals[0].input.suns.every((sun) => Math.hypot(sun.x - c.x, sun.y - c.y, sun.z - c.z) >= 21.9)), '7: nor does a crowd');
  // Motion off there may be no step after you go in: the first picture has it all the same.
  const { v } = see(K, dot);
  const fresh = { ...v.g };
  v.state.galaxy = fresh;
  v.env.still = true;
  K.D.omegaEngine.render(v.state, v.values, new Uint32Array(w * h), K.palette, v.env);
  ok(K.at('starfieldplus/draw-sparkle').sparkleSeen.points > 10, `7: motion off, the first picture has it (${K.at('starfieldplus/draw-sparkle').sparkleSeen.points})`);
}
console.log(`THE SPARKLE: ${claims} claims held`);
