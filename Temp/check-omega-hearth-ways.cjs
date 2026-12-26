/**
 * HEARTH's nine ways of seeing (docs/lanes/hearth-ways/BRIEF.md).
 *   1 main's four are what they were, cell for cell, on everything that isn't a galaxy seen whole: the map, among the arms, the way out up to HEARTH; with HEARTH off everywhere, and
 *     then one of the five asked for is plain NATURAL; NATURAL with HEARTH on is step 1's own (against HEARTH as it was joined on main, its hand-over mended; `--base <commit>`)
 *   2 each way is a reading of the maps: with the gas gone HAPPENING is black, with the old suns gone HEAT has no heart, LEFT goes from blue to red with the gas; and no two ways are alike
 *   3 only the light changes: the camera, the suns and the galaxy are where they were, whichever way is on; and one way goes over into the next with no dot leaping, in about half a second
 *   4 rolled in and out, each of the five and GASES and HEAT go over to today's view with no cut
 *   5 the same for everybody: no built-in sine, exponential or power in what colours them, and the same bytes with all of those shaken
 *   6 the keys: I goes round the five, V home to the four; the words say what one sees, and say so where there is nothing; a ring is drawn in WHAT IS SEALED alone
 *   7 every way of seeing is practised beforehand while one rests in a galaxy, all the keys have; no picture is another for it, and what a click asks for (the list drawn last) stays
 *     (how quick a first press is then: Temp/hearth/lens-first.cjs)
 * Run: node Temp/check-omega-hearth-ways.cjs [--only 1,3]     --plants (each planted fault must be caught)
 */
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), { spawn } = require('node:child_process'), { createHash } = require('node:crypto');
const { NINE, see, met, near, side, dotOf, into, ROOT } = require('./hearth/ways-kit.cjs'), { loader } = require('./no-hitch/kit.cjs'), { dye } = require('./hearth/look.cjs');
const argv = process.argv.slice(2), opt = (n, or) => { const i = argv.indexOf(n); return i < 0 ? or : argv[i + 1]; };
const WAYS = 'starfieldplus/hearth-ways.ts', LIVE = 'starfieldplus/hearth-live.ts', BASE = opt('--base', '9f0a1733a'), FIVE = NINE.slice(4);
/** name: [file, what is there, what is put there, the claim that must catch it, its part] */
const PLANTS = {
  tint: ['seeing/layers.ts', "gases: { hydrogen: 'daffodil+tangerine'", "gases: { hydrogen: 'daffodil+rose'", '1', 'gases'],
  offbutfive: ['seeing/looking.ts', '(HEARTH.on && isLens(values?.layer)', '(isLens(values?.layer)', '1', 'natural'],
  nogas: [WAYS, '(gas / (gas + 0.25)) *', '1 *', '2'],
  heart: [WAYS, 'const h = light[i] * (spark ? gas : much);', 'const h = light[i];', '2'],
  moves: ['starfieldplus/hearth-lens.ts', '  const k = Math.round(256 * by);', '  state.camera.x += 1e-3;\n  const k = Math.round(256 * by);', '3', 'moves'],
  atonce: ['seeing/passage.ts', 'FADES = { seconds: 0.5,', 'FADES = { seconds: 0.02,', '3', 'fades'],
  early: ['seeing/passage.ts', '  if (waits && seconds - p.asked < FADES.waits) p.began = seconds;', '', '3', 'early'],
  cut: [LIVE, 'over([0, 0.3], wave) * outsideNow(kind, camera, unitOf(kind, radius));', '(outsideNow(kind, camera, unitOf(kind, radius)) > 0.5 ? 1 : 0);', '4', 'hot'],
  builtin: [WAYS, 'a[i] = expOf(-i / 64)', 'a[i] = Math.exp(-i / 64)', '5'],
  power: [WAYS, 'const f = bright(1.05 * dust * Math.sqrt(dust)) * 1.02;', 'const f = bright(1.05 * dust ** 1.5) * 1.02;', '5'],
  rings: [LIVE, "  if (ask.way === 'sealed') drawSealed(", "  if (ask.way !== 'goo') drawSealed(", '6'],
  stuck: ['seeing/switch.ts', '% LENSES.length];', '% 4];', '6'],
  forgot: [LIVE, "'happening', 'goo', 'sealed', 'hot'];", "'happening', 'sealed', 'hot'];", '7'],
  unlisted: ['seeing/weigh.ts', '    [drawnBy.is, drawnLast.is] = [by, many];\n', '', '7'],
  painted: ['starfieldplus/ways-ahead.ts', '  if (!rests || visit?.terrain ||', '  if (rests) state.camera.focal *= 1.001;\n  if (!rests || visit?.terrain ||', '7'],
  restless: ['starfieldplus/ways-ahead.ts', 'if (!rests || visit', 'if (rests || visit', '7'],
};
const only = opt('--only', null)?.split(','), plant = opt('--plant', null), plants = plant ? [PLANTS[plant].slice(0, 3)] : [], part = opt('--part', null);
/** (Nor the marks of suns not yet born, on neither side: a cross for each in the code before, one cell that comes and goes in this, 2026-12-25, `check-omega-one-shell.cjs`.) */
const UNBORN = (old) => ['starfieldplus/draw-systems.ts', ...(old ? ['for (let c = 0; c < CLUMP_X.length; c += 1) farCell(', 'if (starless) for (let c = 0; c < CLUMP_X.length; c += 1) farCell('] : ['if (glows > 0.02) farCell(', 'if (glows > 9) farCell('])];
/** (Nor the limits on the web's grains that the code before had, 2026-12-25, `check-cyclical-uv1a.cjs`: lifted there; and here every grain pattern made for the picture that asks.) */
const GRAINS = (old) => (old ? ['cyclical/sim.ts', ' cells: 60_000,', ' cells: 1e12,', 'most: 64, keep: 8', 'most: 1e9, keep: 8', 'gliding: c.moving === true', 'gliding: false'] : ['cyclical/stamps.ts', '  made: 2500,', '  made: 1e12,']);
/** (Nor the one sum of a galaxy's light and each giant's and dwarf's own shape, 2026-12-25, `check-omega-one-light.cjs`: off here.) */
// (SAME FOR ALL off, as it was drawn then: the twinkle began with each visit.)
const SAME = ['starfieldplus/same-for-all.ts', 'on: true as boolean', 'on: false as boolean'];
/** (Nor what SAME FOR ALL changed on the map, 2026-12-25, `check-same-for-all.cjs`: the dark matter left out on both sides, and here the map's zoom and a feeding hole's ring as they were.) */
const DARK_OUT = ['cyclical/darkmatter.ts', "DREW.vaults = 0;\n  if (DARK.look === 'goo') return;", 'DREW.vaults = 0;\n  if (rails.f >= 0) return;'];
const MAP = [DARK_OUT, ['cyclical/sim.ts', 'export const RESTS = { on: true };', 'export const RESTS = { on: false };'], ['cyclical/hole-look.ts', 'const t = SAME_FOR_ALL.on ? bucket * BUCKET : now;', 'const t = now;']];
const ONE_LIGHT = ['cyclical/one-light.ts', '  on: true as boolean,', '  on: false as boolean,'];
const hash = (a) => createHash('sha1').update(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)).digest('hex').slice(0, 16), steps = (it) => { let s; do s = it.next(); while (!s.done); return s.value; };
const wholeOf = (me) => { const g = me.state.galaxy, H = me.L(LIVE), W = me.L('starfieldplus/whereabouts.ts'); return g === null || g.outer.p <= 0 ? 0 : H.outsideNow(g.portrait.field.kind, W.galaxyCameraOf(g), me.L('cyclical/hearth-map.ts').unitOf(g.portrait.field.kind, g.portrait.radius)); };
/** One spiral's maps, and a way's dress and heart of any maps. */
const pure = (L) => {
  const [H, W, G] = ['starfieldplus/hearth.ts', WAYS, 'cyclical/hearth-gas.ts'].map(L), inks = W.wayInks(dye), full = { gas: 1, young: 1 };
  return { H, W, inks, gas: (seed) => steps(G.gasSteps(seed)), dressed: (way, map, left = full) => W.dressIn(way, map, H.SIDE, 1.6, inks, left, way === 'left' ? W.middleOf(W.heartOf(map)) : null).rgb, heart: (way, map, left = full) => W.heartIn(way, 'spiral', inks, W.heartOf(map), left.gas) };
};
const lightOf = (rgb) => { let s = 0; for (let i = 0; i < rgb.length; i += 4) s += rgb[i] + rgb[i + 1] + rgb[i + 2]; return s / (rgb.length / 4); };
const without = (map, k) => { const m = Float32Array.from(map); for (let i = k; i < m.length; i += 5) m[i] = 0; return m; };

const test = {
  1() {
    // (The clouds fade in by the machine's own clock: here it ticks the same for both.)
    let tick = 0; const own = performance.now; performance.now = () => (tick += 0.01);
    const film = (root, way, hearth, p) => {
      tick = 1000; const me = side(root, { hearth, plants: p, before: (L) => { try { L('cyclical/glow.ts').GLOW.on = false; } catch { /* code from before it */ } } }), g = [], keep = () => { const px = me.draw(); g.push([hearth ? wholeOf(me) : 0, hash(px)]); };
      // (Not the far sparks of dead suns: they were made smaller after it, 2026-12-25, `check-omega-one-shell.cjs`; on neither side.)
      me.L('starfieldplus/draw-ends.ts').GLIDE.on = false;
      // (Asked for as the page does: the settings' own reader lets no `layer` by.)
      see(me, way); for (let k = 0; k < 4; k += 1) { me.step(); keep(); }
      into(me, dotOf(me, 'spiral', 1)); keep();
      for (let k = 0; k < 14; k += 1) { me.act('wheel-in'); for (let j = 0; j < 6; j += 1) me.step(); if (k % 3 === 2) keep(); }
      for (let k = 0; k < 8; k += 1) { me.act('wheel-out'); for (let j = 0; j < 6; j += 1) me.step(); if (k % 2) keep(); }
      return g;
    };
    const way = part ?? 'natural', said = []; let seen = 0;
    for (const hearth of [false, true]) {
      const [a, b] = [film(BASE, way, hearth, [UNBORN(true), GRAINS(true), DARK_OUT]), film(ROOT, way, hearth, [...plants, UNBORN(false), GRAINS(false), ONE_LIGHT, SAME, ...MAP])]; assert.equal(a.length, b.length);
      a.forEach(([whole, x], k) => { if (hearth && whole > 0 && way !== 'natural' && (way !== 'weight' || (k >= 4 && k <= 6))) return; // (WEIGHT is as it was from outside too, but for the 0.7 seconds as one comes in from the map: pictures 4 to 6.)
        seen += 1; assert.equal(b[k][1], x, `${way}, HEARTH ${hearth ? 'on' : 'off'}: picture ${k} of ${a.length} is not the one before this lane`); });
      if (!hearth && way === 'natural') { const five = film(ROOT, 'hot', false, [...plants, UNBORN(false), GRAINS(false), ONE_LIGHT, SAME, ...MAP]); assert.deepEqual(five, a, 'HEARTH off, one of the five asked for is not plain NATURAL'); seen += five.length; }
    }
    performance.now = own; assert.ok(seen > 16); return `${way} ${seen} pictures, cell for cell${said.join('')}`;
  },
  2() {
    const { W, dressed, heart, gas } = pure(loader(ROOT, plants)), map = gas(1870288055), dry = without(map, 4), said = [];
    const fire = lightOf(dressed('happening', map)), none = lightOf(dressed('happening', dry)); assert.ok(fire > 8, `HAPPENING is dark anyway: ${fire}`); assert.ok(none < 0.2, `with no gas HAPPENING still burns (${none.toFixed(1)} of ${fire.toFixed(1)})`); said.push(`HAPPENING ${fire.toFixed(0)} to ${none.toFixed(0)}`);
    assert.equal(heart('happening', map, { gas: 0, young: 1 }), null, 'with no gas the great hole still glows in HAPPENING');
    const bare = without(without(map, 0), 1), [lit, out] = [heart('heat', map), heart('heat', bare)].map((h) => Math.max(...h.a)); assert.ok(lit > 150 && out < 1, `with no old suns HEAT keeps its heart (${out.toFixed(0)} of ${lit.toFixed(0)})`); said.push(`HEAT's heart ${lit.toFixed(0)} to ${out.toFixed(0)}`);
    const bluer = (rgb) => { let n = 0, all = 0; for (let i = 0; i < rgb.length; i += 4) if (rgb[i] + rgb[i + 2] > 60) { all += 1; if (rgb[i + 2] > rgb[i]) n += 1; } return n / all; }, full = bluer(dressed('left', map)), spent = bluer(dressed('left', map, { gas: 0, young: 0 })); assert.ok(full > 0.25 && spent < 0.01, `LEFT: ${full.toFixed(2)} of it blue with gas, ${spent.toFixed(2)} without`); said.push(`LEFT ${(full * 100).toFixed(0)} in 100 blue to ${(spent * 100).toFixed(0)}`);
    // Each follows its own part of the maps: what is taken changes it, and the oxygen lies elsewhere than the sulphur.
    for (const [way, k] of [['gases', 3], ['gases', 4], ['heat', 4], ['hot', 4], ['hot', 3], ['goo', 4], ['sealed', 4]]) assert.ok(Math.abs(lightOf(dressed(way, without(map, k))) - lightOf(dressed(way, map))) > 0.02, `${way} does not read map ${k}`);
    const cold = dressed('hot', without(without(map, 3), 2)); let [r, b] = [0, 0]; for (let i = 0; i < cold.length; i += 4) { r += cold[i]; b += cold[i + 2]; } assert.ok(b > 1.7 * r, 'gas with nothing born in it is not blue in HOW HOT');
    void W; const looks = ['gases', 'heat', ...FIVE].map((way) => dressed(way, map)); looks.forEach((a, i) => looks.forEach((c, j) => { if (i < j) assert.ok(a.some((v, k) => Math.abs(v - c[k]) > 12), `${i} and ${j} are one`); }));
    return said.join(', ');
  },
  3() {
    const me = met('spiral', undefined, { plants });
    if (part === 'moves') {
      const other = met('spiral', undefined, { plants }), W = me.L('starfieldplus/whereabouts.ts'); let n = 0;
      for (const e of [me, other]) for (let k = 0; k < 4; k += 1) { e.act('wheel-in'); for (let j = 0; j < 20; j += 1) e.step(); }
      for (const way of FIVE) { see(me, way); for (let k = 0; k < 30; k += 1) { for (const e of [me, other]) { e.step(); e.draw(); } n += 1; } const [a, b] = [me, other].map((e) => ({ ...W.galaxyCameraOf(e.g) })); assert.deepEqual(a, b, `${way} moves the view`); assert.deepEqual(me.g.systems.map((s) => [s.x, s.y, s.z]), other.g.systems.map((s) => [s.x, s.y, s.z])); }
      return `${n} pictures, the view and its suns the same`;
    }
    const F = me.L('seeing/passage.ts').FADES, said = []; let most = 0, worst = '';
    if (part === 'early') { let bad = 0; for (const way of ['left', 'heat', 'sealed', 'gases']) { const was = Uint32Array.from(me.draw()); see(me, way); me.step(); const px = me.draw(), waits = me.L(LIVE).hearthSeen.waits; let n = 0; for (let i = 0; i < px.length; i += 1) if ((px[i] || me.ground) !== (was[i] || me.ground)) n += 1; assert.ok(waits, `${way}: there at once, nothing was waited for`); for (let k = 0; k < 3; k += 1) { me.step(); me.draw(); } let far = 0; for (let i = 0; i < px.length; i += 1) for (const s of [0, 8, 16]) far = Math.max(far, Math.abs(((me.px[i] || me.ground) >>> s & 255) - ((was[i] || me.ground) >>> s & 255))); bad = Math.max(bad, far, n > px.length * 0.02 ? 255 : 0); for (let k = 0; k < 60; k += 1) { me.step(); me.draw(); } } assert.ok(bad <= 2, `the old picture does not stand while the new way is made (${bad})`); return `four ways: while a new one is made the picture stands (${bad} of 255 at most)`; }
    for (const way of [...NINE.slice(1), 'natural']) {
      let last = Uint32Array.from(me.draw()); const moved = []; see(me, way);
      for (let k = 0; k < 60; k += 1) {
        // (The clock alone goes on: what twinkles and drifts by itself is not the passage's doing.)
        me.now += 1000 / 60; const px = me.draw(); let [far, sum] = [0, 0]; for (let i = 0; i < px.length; i += 1) for (const s of [0, 8, 16]) { const d = Math.abs(((px[i] || me.ground) >>> s & 255) - ((last[i] || me.ground) >>> s & 255)); sum += d; if (d > far) far = d; }
        moved.push(sum); if (far > most) [most, worst] = [far, `${way}, picture ${k}`]; last = Uint32Array.from(px);
      }
      // (Till it changes no more than a twentieth of the most it did: a far sun twinkles on.)
      const top = Math.max(...moved), took = moved.reduce((at, v, k) => (v > top / 20 ? k + 1 : at), 0); said.push(took); assert.ok(took / 60 <= F.seconds + 0.2 && took / 60 >= 0.35, `${way} takes ${(took / 60).toFixed(2)} s`);
    }
    assert.ok(most <= 32, `a dot leaps by ${most} of 255 between two pictures (${worst})`);
    return `the greatest leap ${most} of 255; ${(Math.min(...said) / 60).toFixed(2)} to ${(Math.max(...said) / 60).toFixed(2)} s`;
  },
  4() {
    const said = [], ways = part.split(',');
    const me = met('spiral', undefined, { plants, away: null }), g = me.g;
    // (The clouds fade by the machine's own clock: here a sixtieth of a second to a picture, as on the page. By the real one they came in jumps on a crowded machine, and the claim was red over nothing, 2026-12-25.)
    const own = performance.now, from = me.now, began = own.call(performance); performance.now = () => began + me.now - from;
    try { for (const way of ways) {
    for (let k = 0; k < 40 && g.outer.p < 0.62; k += 1) { me.act('wheel-out'); for (let j = 0; j < 8; j += 1) me.step(); } see(me, way); for (let j = 0; j < 120; j += 1) { me.step(); me.draw(); }
    // How much the light of the whole picture changes in one picture, against all it has. (From a tenth on: before that it is today's own view that changes.)
    const light = (px) => { let s = 0; for (const p of px) s += 0.3 * (p & 255) + 0.5 * ((p >>> 8) & 255) + 0.2 * ((p >>> 16) & 255); return (s / px.length / 255) * 100; };
    let [was, most, both] = [light(me.draw()), 0, 0]; let where = 0; let [low, high] = [was, was];
    for (const [act, till] of [['wheel-in', () => g.outer.p > 0.12], ['wheel-out', () => g.outer.p < 0.62]]) for (let k = 0; k < 60 && till(); k += 1) { me.act(act); for (let j = 0; j < 9; j += 1) { me.step(); const l = light(me.draw()); [low, high] = [Math.min(low, l), Math.max(high, l)]; const d = Math.abs(l - was), whole = wholeOf(me); if (whole > 0 && whole < 1) both += 1; if (whole > 0.1 && d > most) [most, where] = [d, whole]; was = l; } }
    assert.ok(both > 20, `the hand-over was not met (${both})`); const share = most / (high - low); said.push(`${way} ${(100 * share).toFixed(0)}`); assert.ok(share <= 0.14, `${way}: in one picture the light goes ${(100 * share).toFixed(0)} in 100 of all the way it goes in and out (${where.toFixed(2)} whole)`);
    } } finally { performance.now = own; }
    return `in one picture, in 100 of all the light changes in and out: ${said.join(', ')}`;
  },
  5() {
    const bare = fs.readFileSync(path.join(ROOT, 'app/lib/backdrops', WAYS), 'utf8'), text = plants.reduce((t, [f, a, b]) => (f === WAYS ? t.replace(a, () => b) : t), bare).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, '');
    assert.ok(!/\*\*/.test(text), 'a power by the browser\'s own hand'); const used = [...new Set([...text.matchAll(/Math\.(\w+)/g)].map((m) => m[1]))].sort(); for (const k of used) assert.ok(['abs', 'ceil', 'floor', 'imul', 'max', 'min', 'round', 'sqrt'].includes(k), `Math.${k}: built in, and not the same in every browser`);
    const NAMES = ['exp', 'expm1', 'sin', 'cos', 'tan', 'tanh', 'log', 'log2', 'log10', 'log1p', 'atan2', 'atan', 'asin', 'acos', 'pow', 'hypot', 'asinh', 'cbrt'], map = pure(loader(ROOT)).gas(1870288055);
    const run = (by) => { const real = Object.fromEntries(NAMES.map((k) => [k, Math[k]])); if (by) for (const k of NAMES) Math[k] = (...a) => real[k](...a) * (1 + by); try { const p = pure(loader(ROOT, plants)); return ['gases', 'heat', ...FIVE].flatMap((way) => { const h = p.heart(way, map), out = [hash(p.dressed(way, map))]; if (h) out.push(hash(h.a)); if (way === 'goo') out.push(JSON.stringify(p.W.lumpsOf(4711)).length, hash(Float64Array.from(p.W.lumpsOf(4711).flatMap((l) => [l.x, l.y, l.z, l.r, l.much])))); return out; }); } finally { Object.assign(Math, real); } };
    const a = run(0); for (const by of [1e-4, -3e-5]) assert.deepEqual(run(by), a, `another browser would see other colours (shaken by ${by})`);
    return `${a.length} dresses, hearts and lumps, the same shaken; it asks Math for ${used.join(', ')} alone`;
  },
  6() {
    const L = loader(ROOT, plants), H = L('starfieldplus/hearth.ts').HEARTH, S = L('seeing/switch.ts'), go = (from, by, n) => { let at = { layer: from, colours: 'true' }; const out = []; for (let k = 0; k < n; k += 1) { at = { ...at, layer: S[by](at).id }; out.push(at.layer); } return out.join(); };
    H.on = false; assert.equal(S.allWays().length, 4); assert.equal(S.wayOf({ layer: 'left' }).id, 'natural'); H.on = true;
    assert.equal(go('gases', 'nextLens', 6), 'left,happening,goo,sealed,hot,left', 'I does not go round the five'); assert.equal(go('hot', 'nextWay', 4), 'natural,gases,heat,weight', 'V does not go home to the four'); assert.equal(go('natural', 'nextWay', 4), 'gases,heat,weight,natural');
    const words = (layer, ...m) => S.lineNow({ layer, colours: 'true' }, m.map(([id, value]) => ({ id, value }))), whole = [S.OUTSIDE_READING, 1], none = [S.NOTHING_READING, 1];
    assert.equal(words('left', whole), 'BLUE IS FULL, RED IS SPENT'); assert.match(words('sealed', whole), /WEIGHT, NOT SIZE/); assert.match(words('left'), /AS NATURAL/); for (const way of ['happening', 'sealed', 'gases']) assert.match(words(way, whole, none), /NOTHING|HARDLY/); assert.equal(new Set(S.allWays().map((w) => w.label)).size, 9);
    // A round one: nothing is being born, and it says so; and a ring in one way only.
    const me = met('giant', undefined, { plants }), read = () => new Map(me.O.omegaEngine.meters(me.state, me.v, me.env).map((m) => [m.id, m.value])), Li = me.L(LIVE), g = me.g, cam = me.L('starfieldplus/whereabouts.ts').galaxyCameraOf(g), dark = [];
    for (const way of FIVE) { see(me, way); for (let k = 0; k < 40; k += 1) { me.step(); me.draw(); } assert.equal(read().get(S.OUTSIDE_READING), 1); if (read().get(S.NOTHING_READING) === 1) dark.push(way); const at = [[{ x: 0, y: 0, z: 0, weight: 1, great: true }], []].map((holes) => { const px = new Uint32Array(me.px.length); Li.drawLens(g, g.portrait, cam, px, me.env.w, me.env.h, { wave: 1, palette: me.palette, still: true, ground: me.ground, age: 0.3, gas: 1, young: 1, way }, 1, holes, []); return hash(px); }); assert.equal(at[0] !== at[1], way === 'sealed', `${way}: a hole ${way === 'sealed' ? 'has no ring' : 'has a ring'}`); }
    assert.deepEqual(dark, ['happening']); return `nine names, I and V, and what a round one hasn't: ${dark.join()}`;
  },
  7() {
    // (The clouds' own clock, as in claim 1: it ticks the same for both.)
    let tick = 0; const own = performance.now; performance.now = () => (tick += 0.01);
    const film = (on) => {
      tick = 1000;
      const me = side(ROOT, { hearth: true, plants }), A = me.L('starfieldplus/ways-ahead.ts').WAYS_AHEAD, D = me.L('starfieldplus/draw-lists.ts'), g = []; A.on = on;
      const S = me.L('seeing/switch.ts'), H = me.L(LIVE); if (on) assert.deepEqual([...H.PRACTISED, 'natural', 'weight'].sort(), S.allWays().map((w) => w.id).sort(), 'a way of seeing is not practised');
      into(me, dotOf(me, 'spiral', 1)); let first = -1;
      for (let k = 0; k < 420; k += 1) { me.step(); if (on && k > 0) assert.ok(D.drawnBy.is === me.state.galaxy, 'the list a click asks for is another'); me.draw(); if (k % 6 === 0) g.push(hash(me.px)); if (first < 0 && A.done > 0) first = k; }
      const rested = A.pieces; if (on) { assert.ok(first >= 0, `not practised after 420 pictures (${rested} pieces)`); me.act('wheel-out'); let went = 0; for (let k = 0; k < 9; k += 1) { me.step(); went = Math.max(went, A.pieces - rested); me.draw(); } assert.equal(went, 0, 'practised again at once'); } else assert.equal(rested, 0);
      return { g, first, rested };
    };
    const [a, b] = [film(false), film(true)], n = a.g.findIndex((x, k) => x !== b.g[k]); performance.now = own; assert.equal(n, -1, `picture ${n} of ${a.g.length} is another for the practice`);
    return `eight ways practised in ${b.rested} pieces, by picture ${b.first}; ${a.g.length} pictures the same without it`;
  },
};
const JOBS = [['4', 'gases,heat,left,sealed'], ['4', 'happening,goo,hot'], ['3', 'fades'], ['1', 'natural'], ['1', 'weight'], ['1', 'gases'], ['1', 'heat'], ['3', 'moves'], ['3', 'early'], ['6'], ['5'], ['2'], ['7']];
const child = (args) => new Promise((done) => { const c = spawn(process.execPath, [__filename, ...args, '--base', BASE], { stdio: ['ignore', 'pipe', 'pipe'] }); let out = ''; c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d)); c.on('close', (code) => done([code, out])); });
async function all(jobs, each) { const line = [...jobs]; await Promise.all(Array.from({ length: Math.max(1, Math.min(4, require('node:os').cpus().length)) }, async () => { while (line.length) await each(line.shift()); })); }
const argsOf = ([k, p]) => ['--one', k, ...(p ? ['--part', p] : [])];
(async () => {
  if (argv.includes('--one')) { const k = opt('--one'); try { console.log(`ok ${k}: ${test[k]()}`); } catch (e) { console.log(`RED ${k}: ${e.message.split('\n')[0]}`); process.exit(1); } return; }
  let bad = 0;
  if (argv.includes('--plants')) await all(Object.keys(PLANTS), async (name) => { const [, , , claim, p] = PLANTS[name], [code, out] = await child([...argsOf([claim, p]), '--plant', name]), red = code !== 0 && out.includes(`RED ${claim}`) && !/plant/.test(out.split('\n')[0]); if (!red) bad += 1; console.log(`${red ? 'caught' : 'NOT CAUGHT'} ${name}: ${out.trim().split('\n')[0].slice(0, 200)}`); });
  else await all(JOBS.filter((j) => !only || only.includes(j[0])), async (job) => { const [code, out] = await child(argsOf(job)); if (code !== 0) bad += 1; console.log(out.trim()); });
  if (bad > 0) { console.log(`${bad} not as they should be`); process.exit(1); }
  console.log('PASS');
})();
