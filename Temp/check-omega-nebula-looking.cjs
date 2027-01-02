/*
 * A NEBULA LOOKED AT BY THE KERNEL (starfieldplus/nebula/looking.ts, `nebula-near/looking.c`), beside what `march.ts` works out line by line itself:
 *   1 the kernel's own text in whole-length numbers: every number of every slab of every line to the sixth digit, in star-birth clouds from outside, at the rim and within, dark ones with the galaxy's light, with a guest beside a sun of their own, small and far off, veils a sun is thrown back by, one knot of an air, an open sky
 *   2 the page's, in numbers half as long: the same lines, told apart by nobody      3 whole pictures (in depths, flat, the fine fire, two clouds in one): dot by dot      4 an air and how bright it is round each place
 *   5 a page that meets no cloud by the law is as it was, by lines; with no WebAssembly all is      6 what it doesn't know (a dying sun's shell, a blast's sheet) is left to the plain code      7 more blocks than it has room for, lit anew in between
 * Run: node Temp/check-omega-nebula-looking.cjs [--plants] (each planted fault must be caught; those in the kernel's text need clang, as GitHub's Linux has)
 */
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { execFile, execFileSync } = require('node:child_process'), { loader, ROOT } = require('./nebula-body/world.cjs');
const LOOKING = 'nebula/looking.ts', KEPT = 'nebula/kept.ts', MARCH = 'nebula/march.ts', C = path.join(ROOT, 'Temp', 'nebula-near', 'looking.c');
const PLANTS = {
  order: [LOOKING, 'L.thrown, L.faces,', 'L.faces, L.thrown,'],
  own: [LOOKING, 'Number(on[n])], at', '1], at'],
  stale: [LOOKING, 'if (mine.word !== word) {', "if (mine.word === '') {"],
  first: [LOOKING, 'how.to), long, aside, slabs', 'how.to), long, 0, slabs'],
  eaters: [LOOKING, 'eatersOf(v).forEach((l, n)', 'eatersOf(v).slice(1).forEach((l, n)'],
  rich: [LOOKING, 's.hot = s.rich = 0;', ''],
  guests: [LOOKING, 'if (v.lent != null) put', 'if (v.lent === undefined) put'],
  shells: [LOOKING, "(v.kind === 'birth' || v.kind === 'dark' || v.kind === 'reflection') && v.lamps", 'v.lamps'],
  today: [KEPT, '(hows !== undefined || LOOKS.today) && ', ''],
  second: [KEPT, "lines.told(b + 1, nth, its);", 'lines.told(0, nth, its);'],
  between: [KEPT, "    all();\n    yield;\n  }\n  for (let j = 1", "    yield;\n  }\n  for (let j = 1"],
  short_: [LOOKING, 'room.used <= ROOM', 'room.used < 0'],
  'C heart': ['c', '(over > 0 ? over : 0)', 'over'],
  'C eaten': ['c', 'for (int k = 0; k < 3; k++) finger[k] = pick(cross, eaten[k], finger[k]);', ''],
  'C skin': ['c', 'here[0] = pick(cross, before_[0], here[0]);', ''],
  'C stride': ['c', 't - ds + brief * K(0.3)', 't + brief * K(0.3)'],
  'C bumps': ['c', 'faces = (faces + round) / (all4(1) + round);', ''],
  'C rim': ['c', 'min4(most, S(share) * pick(m, deepest, one))', 'most'],
  'C shade': ['c', 'turned = walled - grainAt(x - finger[0] * b', 'turned = walled - grainAt(x + finger[0] * b'],
  'C onward': ['c', 'falls *= ONWARD;', ''],
};
const DOUBLE = path.join(ROOT, 'Temp', 'nebula-near', 'looking-double.wasm.txt');
if (process.argv.includes('--plants')) {
  const names = Object.keys(PLANTS), jobs = Math.max(2, Math.min(4, os.cpus().length));
  let [missed, out] = [0, names.length];
  const next = () => {
    const name = names.shift();
    if (name === undefined) return;
    execFile(process.execPath, [__filename, '--plant', name], { encoding: 'utf8' }, (error, said) => { const red = error !== null && /^RED/m.test(said); if (!red) missed += 1; console.log(`${red ? 'caught' : 'MISSED'} ${name}: ${(said.match(/^RED.*/m) ?? [said.slice(-200)])[0].slice(0, 170)}`); out -= 1; if (out === 0) process.exit(missed ? 1 : 0); next(); });
  };
  for (let k = 0; k < jobs; k += 1) next();
} else {
const at = process.argv.indexOf('--plant'), plant = at < 0 ? null : PLANTS[process.argv[at + 1]];
if (plant === undefined) throw new Error('no such plant');
let double = DOUBLE;
if (plant !== null && plant[0] === 'c') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'looking-')), text = fs.readFileSync(C, 'utf8'), clang = fs.readdirSync('/usr/bin').filter((f) => /^clang-\d+$/.test(f)).sort().pop();
  if (!text.includes(plant[1])) throw new Error(`"${plant[1]}" is not in the kernel's text`);
  fs.writeFileSync(path.join(dir, 'l.c'), text.replace(plant[1], () => plant[2]));
  execFileSync(`/usr/bin/${clang}`, ['--target=wasm32', '-O2', '-msimd128', '-ffp-contract=off', '-fno-math-errno', '-nostdlib', '-ffreestanding', '-mbulk-memory', '-mnontrapping-fptoint', '-DDOUBLES', '-Wno-psabi', '-c', path.join(dir, 'l.c'), '-o', path.join(dir, 'l.o')]);
  execFileSync(`/usr/bin/wasm-ld-${clang.split('-')[1]}`, ['--no-entry', '--export-memory', '--strip-all', path.join(dir, 'l.o'), '-o', path.join(dir, 'l.wasm')]);
  double = path.join(dir, 'l.txt');
  fs.writeFileSync(double, fs.readFileSync(path.join(dir, 'l.wasm')).toString('base64'));
}
const swaps = plant === null || plant[0] === 'c' ? [] : [plant], whole = [[LOOKING, 'atob(LOOKING)', `atob(require('node:fs').readFileSync(${JSON.stringify(double)}, 'utf8').replace(/\\n/g, ''))`]];
const [L, D] = [loader(ROOT, swaps), loader(ROOT, [...whole, ...swaps])], of = (n) => L.of(`starfieldplus/nebula/${n}.ts`), its = (n) => D.of(`starfieldplus/nebula/${n}.ts`), P = require('./nebula-near/places.json');
const V = of('volume'), M = of('march'), K = of('kept'), Q = of('looking'), MK = of('makers'), A = of('air');
let seed = 77;
const luck = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296, between = (a, b) => a + luck() * (b - a), unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
function test(name, f) { const from = Date.now(); try { console.log(`ok   ${name}: ${f()} (${((Date.now() - from) / 1000).toFixed(1)} s)`); } catch (e) { console.log(`RED  ${name}: ${e.message.split('\n')[0]}`); process.exitCode = 1; } }

// The blocks: a star-birth cloud of the galaxy's, and the other kinds from the same gas, made small.
const making = P.bright.making, block = (kind, side = 48, more = {}) => V.finish(MK.makeNebula({ ...making, kind, side, ...more }));
const lit = (v, age, on, guests) => { V.finish(V.lightVolume(v, age, (k) => on[k], guests)); return v; };
const galaxy = [0.45, 0.1, -0.25, 6800, 0.9], birth = lit(block('birth', 96), P.bright.age, P.bright.on), ones = birth.lamps.map(() => true);
// (With one sun alone nothing told of each of several would be seen: here four, two of them hot, the third put out.)
const suns = [...making.lamps, { x: -0.42, y: 0.12, z: 0.3, heat: 0.95, power: 1.1 }, { x: 0.1, y: -0.3, z: 0.4, heat: 0.6, power: 1.5 }, { x: -0.2, y: 0.35, z: -0.4, heat: 0.4, power: 0.5 }], some_ = suns.map((_, k) => k !== 2);
const dark = Object.assign(block('dark'), { sky: galaxy }); lit(dark, 0.3, ones);
const twice = Object.assign(block('dark'), { sky: galaxy }); lit(twice, 0.3, ones, [{ x: 0.3, y: 0.2, z: -0.4, heat: 1.6, power: 0.7 }]);
const veil = lit(block('reflection'), 0.2, ones), born = lit(Object.assign(block('birth', 48, { lamps: suns }), { sky: galaxy }), 0.35, some_);
assert.ok(born.strong.length > 1, 'only one of them eats at its walls');
const near = { near: true, inside: true, dark: true, cell: 1 / 280 };
const SCENES = [
  ['a star-birth cloud from afar', birth, ones, 2.2, undefined], ['...met, before its rim', birth, P.bright.on, 1.4, near], ['...at its rim', birth, P.bright.on, 0.9, near], ['...within', birth, P.bright.on, 0.35, near], ['...by the galaxy\'s light too, one sun out', born, some_, 0.5, near], ['...the same from afar', born, some_, 1.7, undefined],
  ['a dark one from afar', dark, ones, 3.4, undefined], ['...met', dark, ones, 1.3, near], ['...within', dark, ones, 0.4, near], ['...with a guest', twice, ones, 0.8, near], ['a veil', veil, ones, 1.6, undefined], ['an open sky', birth, P.bright.on, 0.4, { ...near, open: 0 }],
];
/** Some lines through a scene, told both ways by one build. */
function both(of_, [, v, on, off, law], many, how_) {
  const [M_, K_, Q_] = [of_('march'), of_('kept'), of_('looking')], how = how_ ?? K_.metAt(law, v.kind, off, 0.008), lines = new Float64Array(many * 6), [a, b] = [M_.newTold(), M_.newTold()], all = [];
  for (let n = 0; n < many; n += 1) {
    // (As a picture's lie: toward it from outside, every way from within.)
    const from = unit([between(-1, 1), between(-0.5, 0.5), between(-1, 1)]).map((q) => q * off), to = [between(-0.7, 0.7), between(-0.7, 0.7), between(-0.7, 0.7)];
    lines.set(how_ === undefined ? [...from, ...unit(to.map((q, k) => q - from[k]))] : [...to, 1, 0, 0], n * 6);
  }
  const aside = how_ === undefined ? 0 : 0.5, looked = Q_.lookedMany(v, on, lines, many, aside, 1, how, null);
  assert.ok(looked !== null, 'not looked along by the kernel');
  for (let n = 0; n < many; n += 1) {
    // (A slab a dying sun's cloud has filled before: rich.)
    for (const s of b.slab) s.rich = s.hot = 1;
    M_.look(v, on, ...lines.subarray(n * 6, n * 6 + 6), aside, a, 1, how);
    const thin = [...M_.thinly];
    Q_.tell(looked, n, b);
    all.push({ a: read(a, thin), b: read(b, [...M_.thinly]), n, slabs: a.n });
  }
  return all;
}
const NAMES = ['dust', 'glow', 'hard', 'lit', 'by', 'hot', 'rich', 'at', 'own', 'stays', 'rest', 'warm'];
const read = (t, thin) => ({ n: t.n, thin, slabs: Array.from({ length: t.n }, (_, q) => [...NAMES.slice(0, 7).map((k) => t.slab[q][k]), ...NAMES.slice(7).map((k) => t[k][q])]) });
const apart = (p, q) => Math.abs(p - q) / (1e-3 + Math.abs(p));
/** By how much the two differ at the most, and in what. */
function other({ a, b }) {
  if (a.n !== b.n) return [Infinity, `${b.n} slabs and not ${a.n}`];
  let most = [Math.max(apart(a.thin[0], b.thin[0]), apart(a.thin[1], b.thin[1])), 'thin'];
  a.slabs.forEach((s, q) => s.forEach((v, k) => { const d = apart(v, b.slabs[q][k]); if (!(d <= most[0])) most = [d, `${NAMES[k]} of slab ${q}: ${b.slabs[q][k]} and not ${v}`]; }));
  return most;
}
const KNOT = { near: 1, inside: 1, pixel: 0.02, cell: 0.02, to: 0.02, whole: true };
const MANY = 128, shots = (of_, times, f) => { for (const s of [...SCENES, ['a knot of an air', birth, P.bright.on, 0, null, KNOT]]) { const all = []; for (let t = 0; t < times; t += 1) all.push(...both(of_, s, MANY, s[5])); f(s[0], all); } };
test('1 the same sums, to the sixth digit', () => {
  let [lines, slabs] = [0, 0];
  shots(its, 4, (name, all) => {
    const l = all.map(other).sort((p, q) => q[0] - p[0]), many = all.reduce((s, q) => s + q.slabs, 0);
    // (A line whose step ends by a hair before a limit in one and behind it in the other goes another way from there on: one in a hundred may.)
    assert.ok(l[Math.floor(l.length / 100)][0] < 1e-6, `${name}: ${l.filter((q) => !(q[0] < 1e-6)).length} of ${l.length} lines are others: ${l[Math.floor(l.length / 100)][1]}`);
    assert.ok(l[0][0] < 0.02, `${name}: ${l[0][1]}`);
    assert.ok(many > (name.includes('knot') ? 100 : 500), `${name}: only ${many} slabs`);
    lines += l.length; slabs += many;
  });
  return `${lines} lines, ${slabs} slabs`;
});
test('2 in numbers half as long', () => {
  let [worst, where] = [0, ''];
  shots(of, 4, (name, all) => {
    // (By what is seen of a line: its light and what gets through it.)
    const seen = ({ slabs }) => { let [light, left] = [0, 1]; for (let q = slabs.length - 1; q >= 0; q -= 1) { const [dust, glow, , lit_] = slabs[q], by = Math.exp(-0.92 * dust); light = light * by + glow + 0.0016 * lit_ * Math.min(1, dust); left *= by; } return [light, left]; };
    const d = all.map(({ a, b }) => { const [p, q] = [seen(a), seen(b)]; return Math.max(Math.abs(p[0] - q[0]) / (0.05 + p[0]), Math.abs(p[1] - q[1])); }).sort((p, q) => q - p);
    assert.ok(d.every(Number.isFinite), `${name}: no number`);
    const few = d[Math.floor(d.length / 100)];
    if (few > worst) [worst, where] = [few, name];
    assert.ok(few < 0.01 && d[Math.floor(d.length / 2)] < 1e-4, `${name}: one line in a hundred is ${(100 * few).toFixed(2)}% other (1 allowed), the middle one ${(100 * d[Math.floor(d.length / 2)]).toFixed(3)}%`);
  });
  return `one line in a hundred by ${(100 * worst).toFixed(2)}% at the most (${where})`;
});
const inks = (() => { const E = L.of('engine.ts'), dyes = require('./NEBULAE/png.cjs').dyes(), palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixel(...dyes(n).map((q) => Math.round(q * 255)))])); return { eye: L.of('seeing/layers.ts').eyeOf('natural', palette), ground: E.pixel(3, 7, 5), expose: 1 }; })();
const frameAt = (e, w, h, wide = 1.6) => { const [nx, ny, nz] = unit(e.map((q) => -q)), flat = Math.hypot(nx, nz), [rx, rz] = [nz / flat, -nx / flat], [ux, uy, uz] = [ny * rz, nz * rx - nx * rz, -ny * rx], high = (wide * h) / w; return { nx, ny, nz, rx, ry: 0, rz, ux, uy, uz, plane: Math.max(0.6, Math.hypot(...e)), left: -wide / 2, low: -high / 2, wide, high, w, h }; };
const two = (make) => [true, false].map((kernel) => { Q.LOOKS.kernel = kernel; Q.LOOKS.last = ''; const t = make(); const last = Q.LOOKS.last; Q.LOOKS.kernel = true; return { t: Array.isArray(t) ? t : [t], last }; });
/** How many of the dots of two pictures are others by more than 3 of 255 in any ink or in what they hide. */
function dots([p, q]) { let [n, all, lights] = [0, 0, 0]; p.t.forEach((t, k) => { const o = q.t[k]; for (let i = 0; i < t.under.length; i += 1) { const d = [0, 8, 16].map((s) => Math.abs(((t.under[i] >>> s) & 255) - ((o.under[i] >>> s) & 255))); all += 1; if (o.under[i] !== 0) lights += 1; if (Math.max(...d, Math.abs((t.over[i] >>> 24) - (o.over[i] >>> 24))) > 3) n += 1; } }); return [n / all, lights]; }
const eye = P.bright.eye, here = [eye.x, eye.y, eye.z], seenOf = (v, on, e, size = 1) => ({ v, on, x: e[0], y: e[1], z: e[2], size });
test('3 whole pictures, dot by dot', () => {
  const said = [], me = [0.62, 0.2, 0.75];
  for (const [name, make] of Object.entries({
    'in depths, within': () => V.finish(K.paintDeep(seenOf(birth, P.bright.on, here), frameAt(here, 96, 52), inks, 1, near)),
    'in depths, before it': () => V.finish(K.paintDeep(seenOf(birth, P.bright.on, me.map((q) => q * 1.4)), frameAt(me, 96, 52), inks, 1, near)),
    'another in it': () => V.finish(K.paintDeep(seenOf(birth, P.bright.on, me), frameAt(me, 72, 40), inks, 1, near, [seenOf(dark, ones, [0.3, -0.2, 0.9], 0.8)])),
    'a small one': () => V.finish(K.paintDeep(seenOf(birth, P.bright.on, here), frameAt(here, 16, 10, 1.1), inks, 1, near)),
    'its fine fire': () => V.finish(K.paintDeep(seenOf(birth, P.bright.on, here), frameAt(here, 40, 22), inks, 1, near, [], { k: 3, at: Uint32Array.from({ length: 160 }, (_, n) => n * 5) })),
    'flat': () => V.finish(K.paint([seenOf(dark, ones, me.map((q) => q * 1.2)), seenOf(birth, P.bright.on, me)], frameAt(me, 72, 40), inks, 1, near)),
  })) {
    const pair = two(make), [n, lights] = dots(pair);
    assert.deepEqual(pair.map((q) => q.last), ['kernel', ''], `${name}: not the one way and the other`);
    assert.ok(lights > (name === 'a small one' ? 60 : 500), `${name}: next to nothing in it`);
    assert.ok(n < 0.004, `${name}: ${(100 * n).toFixed(2)} dots in 100 are others (0.4 allowed)`);
    said.push((100 * n).toFixed(2));
  }
  // (One that lies behind the eye adds nothing: so it is itself that is looked at, and not the first once more.)
  const [alone, beside] = [[], [seenOf(dark, ones, [0.05, 0.05, 0.05].map((q, k) => q + 3 * me[k] * -1), 0.8)]].map((others) => V.finish(K.paintDeep(seenOf(birth, P.bright.on, me), frameAt(me, 48, 26), inks, 1, near, others)));
  assert.equal(dots([{ t: alone }, { t: beside }])[0], 0, 'one behind the eye is seen');
  return `${said.join(', ')} dots in 100 are others by more than 3 of 255`;
});
test('4 an air, and how bright it is round', () => {
  const airs = two(() => { const { cells, by } = V.finish(A.airing(birth, P.bright.on, K.eyeWithin(inks.eye), 24, 1)); return [cells, by]; }), [[c1, b1], [c2, b2]] = airs.map((q) => q.t);
  let [n, all] = [0, 0];
  for (let o = 0; o < c1.length; o += 1) { const [p, q] = [(c1[o] * b1[o % 5]) / b2[o % 5], c2[o]]; if (q === 0 && p === 0) continue; all += 1; if (Math.abs(p - q) > 300) n += 1; }
  assert.ok(all > 5000 && n / all < 0.004, `${n} of ${all} numbers of its knots are others`);
  const brights = [true, false].map((kernel) => { Q.LOOKS.kernel = kernel; const v = { ...birth }; const b = M.brightRound(v, P.bright.on); Q.LOOKS.kernel = true; return b; });
  assert.ok(brights[1].some((q) => q > 0.5) && brights[0].every((q, k) => Math.abs(q - brights[1][k]) < 0.004 * (1 + brights[1][k])), 'how bright it is round a place is another');
  return `${all} numbers`;
});
test('5 today\'s page, and none at all, by lines', () => {
  const f = K.outside(1.9, 0.5, 1.4, 48), today = () => V.finish(K.paint([seenOf(birth, ones, [1.9, 0.5, 1.4])], f, inks, 1)), [p, q] = two(today);
  assert.deepEqual([p.last, q.last], ['', ''], 'a page that meets no cloud by the law had the kernel');
  assert.deepEqual(p.t[0].under, q.t[0].under);
  Q.LOOKS.today = true;
  const pair = two(today); Q.LOOKS.today = false;
  assert.equal(pair[0].last, 'kernel', 'with `today` on it must have it');
  assert.ok(dots(pair)[0] < 0.004, `today's cloud: ${(100 * dots(pair)[0]).toFixed(2)} dots in 100 are others`);
  const own = globalThis.WebAssembly;
  globalThis.WebAssembly = undefined;
  try {
    const bare = loader(ROOT, swaps), k = bare.of('starfieldplus/nebula/kept.ts'), t = bare.of('starfieldplus/nebula/volume.ts').finish(k.paintDeep(seenOf(birth, P.bright.on, here), frameAt(here, 40, 22), inks, 1, near));
    Q.LOOKS.kernel = false;
    const plain = V.finish(K.paintDeep(seenOf(birth, P.bright.on, here), frameAt(here, 40, 22), inks, 1, near)); Q.LOOKS.kernel = true;
    t.forEach((q_, n) => assert.deepEqual(q_.under, plain[n].under));
  } finally { globalThis.WebAssembly = own; }
  return 'cell for cell';
});
test('6 a shell and a blast are left to the plain code', () => {
  for (const kind of ['planetary', 'remnant']) {
    const v = lit(block(kind), 0.4, ones), [p, q] = two(() => V.finish(K.paint([seenOf(v, ones, [1.1, 0.4, 0.8])], frameAt([1.1, 0.4, 0.8], 40, 24), inks, 1, near)));
    assert.deepEqual(p.t[0].under, q.t[0].under, `${kind}: another picture`);
    assert.equal(p.last === 'kernel', false, `${kind}: looked at by the kernel`);
  }
  return 'both';
});
test('7 many blocks, and lit anew', () => {
  const own = [0, 1].map((n) => block('birth', 96, { seed: making.seed + n })), some = Array.from({ length: 14 }, (_, n) => lit(structuredClone(own[n % 2]), 0.2 + 0.03 * n, ones)), how = K.metAt(near, 'birth', 0.5, 0.01), line = new Float64Array([0.4, 0.1, -0.3, ...unit([-0.5, 0.05, 0.4])]), [a, b] = [M.newTold(), M.newTold()];
  let kernels = 0;
  for (let n = 0; n < 40; n += 1) {
    const v = some[(n * 5) % 14];
    if (n % 7 === 3) lit(v, 0.15 + 0.02 * n, ones.map((_, k) => k !== n % 3));
    const on = ones, looked = Q.lookedMany(v, on, line, 1, 0, 1, how, null);
    if (looked === null) continue;
    kernels += 1;
    M.look(v, on, ...line, 0, a, 1, how); Q.tell(looked, 0, b);
    const [d, what] = other({ a: read(a, [0, 0]), b: read(b, [0, 0]) });
    assert.ok(d < 0.05, `look ${n}: ${what}`);
  }
  // (And one that is there already.)
  for (const age of [0.2, 0.45]) { const v = lit(some[0], age, ones); Q.tell(Q.lookedMany(v, ones, line, 1, 0, 1, how, null), 0, b); M.look(v, ones, ...line, 0, a, 1, how); const [d, what] = other({ a: read(a, [0, 0]), b: read(b, [0, 0]) }); assert.ok(d < 0.05, `lit anew: ${what}`); }
  assert.ok(kernels > 36, `only ${kernels} of 40 by the kernel`);
  assert.ok(Q.roomMade() < 6, `its memory was begun anew ${Q.roomMade()} times`);
  return `${kernels} looks, begun anew ${Q.roomMade()} times`;
});
}
