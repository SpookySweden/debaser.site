/* eslint-disable */
/*
 * A NEBULA LOOKED AT BY THE KERNEL (starfieldplus/nebula/looking.ts, `clouds-quick/looking.c`), beside what `march.ts` works out line by line itself:
 *   1 the kernel's own text in whole-length numbers: every number of every slab of every line to the sixth digit: star-birth clouds from outside, at the rim, within and by the star, dark ones from near and far, by a dead sun and with suns of their own, small ones, veils, several suns with one out
 *   2 the page's, in numbers half as long: the same lines, told apart by nobody      3 whole pictures, dot by dot: one cloud, several, the sky round you, a dead sun's light and its next hour; and the very same dots are looked at
 *   4 with the switch off, and with no WebAssembly, a picture is the plain code's cell for cell      5 what it doesn't know (a dying sun's shell, a blast's sheet) is left to the plain code, beside others too
 *   6 more blocks than it has room for, lit anew in between, and its memory stays small
 * Run: node Temp/check-omega-nebula-looking.cjs [--plants] (each planted fault must be caught; those in the kernel's text need clang, as GitHub's Linux has)
 */
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { execFile, execFileSync } = require('node:child_process'), { loader, ROOT } = require('./nebula-body/world.cjs');
const LOOKING = 'nebula/looking.ts', KEPT = 'nebula/kept.ts', C = path.join(ROOT, 'Temp', 'clouds-quick', 'looking.c');
const PLANTS = {
  order: [LOOKING, 'L.thrown, L.faces,', 'L.faces, L.thrown,'],
  own: [LOOKING, "${on.join()}/${v.lightings ?? 0}", "${v.age}"],
  stale: [LOOKING, 'if (mine.word !== word) {', "if (mine.word === '') {"],
  eaters: [LOOKING, 'eatersOf(v).forEach((l, n)', 'eatersOf(v).slice(1).forEach((l, n)'],
  rich: [LOOKING, 's.hot = s.rich = 0;', ''],
  guests: [LOOKING, 'if (v.lent != null) put', 'if (v.lent === undefined) put'],
  shells: [LOOKING, "(v.kind === 'birth' || v.kind === 'dark' || v.kind === 'reflection') && v.lamps", 'v.lamps'],
  off: [LOOKING, 'if (!LOOKS.today) return null;', ''],
  second: [KEPT, 'const its = this.looked[k];', 'const its = this.looked[0];'],
  between: [KEPT, "    all();\n    yield;\n  }\n}", "    yield;\n  }\n  all();\n}"],
  unread: [LOOKING, 'r.blocks = new WeakMap();\n}\n/** What', '}\n/** What'],
  room: [LOOKING, 'r.used + more <= ROOM', 'r.used + more <= 1e9'],
  'C across': ['c', 'fz = z - iz, one', 'fz = y - iy, one'],
  'C corner': ['c', '(j % SIDE)) * SIDE + (i % SIDE)', '(j % SIDE)) * SIDE + (i < SIDE ? i : SIDE - 1)'],
  'C skin': ['c', 'skinAt(q, g, D, &skin, before_);', 'V q0[3] = {x, y, z}; skinAt(q0, g, D, &skin, before_);'],
  'C light': ['c', 'here[0] = pick(cross, before_[0], here[0]);', ''],
  'C behind': ['c', 'closes(bits(cross), s);', 'closes(bits(in), s);'],
  'C depths': ['c', 'over > 0 ? over : 0', 'over'],
  'C far': ['c', 'LEANS[l] = small > 0 ?', 'LEANS[l] = small > 2 ?'],
  'C face': ['c', '(x < end) & (y < end)', '(y < end)'],
};
const DOUBLE = path.join(ROOT, 'Temp', 'clouds-quick', 'looking-double.wasm.txt');
const at = process.argv.indexOf('--plant');
if (process.argv.some((q) => q.startsWith('--plants'))) {
  // (Some of them alone: --plants=own,stale)
  const only = process.argv.find((q) => q.startsWith('--plants='))?.slice(9).split(','), names = Object.keys(PLANTS).filter((n) => only === undefined || only.includes(n)), jobs = Math.max(2, Math.min(4, os.cpus().length));
  let [missed, out] = [0, names.length];
  const next = () => {
    const name = names.shift();
    if (name === undefined) return;
    execFile(process.execPath, [__filename, '--plant', name], { encoding: 'utf8' }, (error, said, erred) => { const red = error !== null && /^RED/m.test(said); if (!red) missed += 1; console.log(`${red ? 'caught' : 'MISSED'} ${name}: ${(said.match(/^RED.*/m) ?? [(said + erred).slice(-300)])[0].slice(0, 190)}`); out -= 1; if (out === 0) { console.log(`${missed} missed`); process.exit(missed ? 1 : 0); } next(); });
  };
  for (let k = 0; k < jobs; k += 1) next();
} else main(at < 0 ? null : PLANTS[process.argv[at + 1]]);

/** The kernel's text with a fault in it, built both ways. */
function built([, was, is]) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'looking-')), text = fs.readFileSync(C, 'utf8'), clang = fs.readdirSync('/usr/bin').filter((f) => /^clang-\d+$/.test(f)).sort().pop();
  if (!text.includes(was)) throw new Error(`"${was}" is not in the kernel's text`);
  fs.writeFileSync(path.join(dir, 'l.c'), text.replace(was, () => is));
  return ['-DDOUBLES', '-DHALF'].map((how) => {
    execFileSync(`/usr/bin/${clang}`, ['--target=wasm32', '-O2', '-msimd128', '-ffp-contract=off', '-fno-math-errno', '-nostdlib', '-ffreestanding', '-mbulk-memory', '-mnontrapping-fptoint', how, '-Wno-psabi', '-c', path.join(dir, 'l.c'), '-o', path.join(dir, 'l.o')]);
    execFileSync(`/usr/bin/wasm-ld-${clang.split('-')[1]}`, ['--no-entry', '--export-memory', '--strip-all', path.join(dir, 'l.o'), '-o', path.join(dir, 'l.wasm')]);
    const to = path.join(dir, `l${how}.txt`);
    fs.writeFileSync(to, fs.readFileSync(path.join(dir, 'l.wasm')).toString('base64'));
    return to;
  });
}
function main(plant) {
  if (plant === undefined) throw new Error('no such plant');
  const inC = plant !== null && plant[0] === 'c', [double, half] = inC ? built(plant) : [DOUBLE, null], swaps = plant === null || inC ? [] : [plant];
  const by = (file) => [LOOKING, 'atob(LOOKING)', `atob(require('node:fs').readFileSync(${JSON.stringify(file)}, 'utf8').replace(/\\s/g, ''))`];
  const [L, D] = [loader(ROOT, half === null ? swaps : [by(half)]), loader(ROOT, [by(double), ...swaps])], of = (n) => L.of(`starfieldplus/nebula/${n}.ts`), its = (n) => D.of(`starfieldplus/nebula/${n}.ts`);
  const [V, M, K, Q, MK] = ['volume', 'march', 'kept', 'looking', 'makers'].map(of), DQ = its('looking');
  Q.LOOKS.today = DQ.LOOKS.today = true;
  let seed = 77;
  const luck = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296, between = (a, b) => a + luck() * (b - a), unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
  const test = (name, f) => { const from = Date.now(); try { console.log(`ok   ${name}: ${f()} (${((Date.now() - from) / 1000).toFixed(1)} s)`); } catch (e) { console.log(`RED  ${name}: ${e.message.split('\n')[0]}`); process.exitCode = 1; } };

  // The blocks: a star-birth cloud of the galaxy's, and the other kinds from the same gas, made small.
  const making = { kind: 'birth', seed: 2360775729, along: 0, long: 2.8, thick: 0.7539535226659528, dusty: 0.375, lamps: [{ x: 0.18533814294191164, y: 0.0383031498310883, z: -0.0496612057279695, heat: 1, power: 1.9423081378525753 }], sky: [-0.02627536687357092, 0.014721293649470555, 0.23385044573850444, 8322.175297828186, 0.9212365453591769] };
  const block = (kind, side = 48, more = {}) => V.finish(MK.makeNebula({ ...making, kind, side, ...more })), lit = (v, age, on, guests) => { V.finish(V.lightVolume(v, age, (k) => on[k], guests)); return v; };
  const four = [...making.lamps, { x: -0.42, y: 0.12, z: 0.3, heat: 0.95, power: 1.1 }, { x: 0.1, y: -0.3, z: 0.4, heat: 0.6, power: 1.5 }, { x: -0.2, y: 0.35, z: -0.4, heat: 0.4, power: 0.5 }], some = four.map((_, k) => k !== 2), one = [true];
  const birth = lit(block('birth', 96), 0.447, one), young = lit(block('birth'), 0.08, one), many = lit(block('birth', 48, { lamps: four }), 0.35, some), small = lit(block('birth', 32), 0.4, one);
  const guest = { x: 0.3, y: 0.2, z: -0.4, heat: 1.6, power: 0.35 }, dark = lit(block('dark'), 0.3, one), alone = lit(block('dark', 48, { lamps: [] }), 0.3, [], [guest]), twice = lit(block('dark'), 0.3, one, [guest]), veil = lit(block('reflection'), 0.2, one);
  assert.ok(many.strong.length > 1 && twice.lent != null && alone.guests.length === 1 && birth.sky !== undefined, 'the scenes are not what they are called');
  const SCENES = [
    ['a star-birth cloud from afar', birth, one, 2.2, 1], ['...before its rim', birth, one, 1.2, 1], ['...at its rim', birth, one, 0.95, 1], ['...within', birth, one, 0.4, 1], ['...by its star', birth, one, 0.12, 1], ['...in a rough look', birth, one, 1.7, 1.8], ['...young', young, one, 1.6, 1], ['...several suns, one out', many, some, 1.7, 1], ['...within it', many, some, 0.5, 1], ['...small, very far', small, one, 60, 1],
    ['a dark one', dark, one, 1.8, 1], ['...far off', dark, one, 4, 1], ['...within', dark, one, 0.4, 1], ['...by a dead sun', alone, [], 1.4, 1], ['...within it', alone, [], 0.5, 1], ['...and with a sun of its own', twice, one, 1.1, 1], ['a veil', veil, one, 1.6, 1], ['...within', veil, one, 0.5, 1],
  ];
  const NAMES = ['dust', 'glow', 'hard', 'lit', 'by', 'hot', 'rich', 'at', 'own', 'stays', 'rest', 'warm'];
  const read = (t) => Array.from({ length: t.n }, (_, q) => [...NAMES.slice(0, 7).map((k) => t.slab[q][k]), ...NAMES.slice(7).map((k) => t[k][q])]);
  /** Some lines through a scene, told both ways by one build. */
  function both(of_, [, v, on, off, long], n_) {
    const [M_, Q_] = [of_('march'), of_('looking')], lines = new Float64Array(n_ * 6), [a, b] = [M_.newTold(), M_.newTold()], all = [];
    for (let n = 0; n < n_; n += 1) { const from = unit([between(-1, 1), between(-0.5, 0.5), between(-1, 1)]).map((q) => q * off), to = [between(-0.7, 0.7), between(-0.7, 0.7), between(-0.7, 0.7)]; lines.set([...from, ...unit(to.map((q, k) => q - from[k]))], n * 6); }
    const looked = Q_.lookedMany(v, on, lines, n_, 0.5, long, null);
    assert.ok(looked !== null, 'not looked along by the kernel');
    for (let n = 0; n < n_; n += 1) {
      // (Slabs a dying sun's cloud has filled before: rich.)
      for (const s of b.slab) s.rich = s.hot = 1;
      M_.look(v, on, ...lines.subarray(n * 6, n * 6 + 6), 0.5, a, long);
      Q_.tell(looked, n, b);
      all.push({ a: read(a), b: read(b) });
    }
    return all;
  }
  /** By how much the two differ at the most, and in what. */
  function other({ a, b }) {
    if (a.length !== b.length) return [Infinity, `${b.length} slabs and not ${a.length}`];
    let most = [0, 'nothing'];
    a.forEach((s, q) => s.forEach((v, k) => { const w = b[q][k], d = Math.abs(v - w) / (1e-3 + Math.abs(v)); if (!(d <= most[0])) most = [d, `${NAMES[k]} of slab ${q}: ${w} and not ${v}`]; }));
    return most;
  }
  const shots = (of_, f) => { for (const s of SCENES) f(s[0], [0, 1, 2].flatMap(() => both(of_, s, 128))); };
  test('1 the same sums, to the sixth digit', () => {
    let [lines, slabs] = [0, 0];
    shots(its, (name, all) => {
      const l = all.map(other).sort((p, q) => q[0] - p[0]), n = all.reduce((s, q) => s + q.a.length, 0);
      // (A line whose step ends by a hair before a limit in one and behind it in the other goes another way from there on: one in a hundred may.)
      assert.ok(l[Math.floor(l.length / 100)][0] < 1e-6, `${name}: ${l.filter((q) => !(q[0] < 1e-6)).length} of ${l.length} lines are others: ${l[Math.floor(l.length / 100)][1]}`);
      assert.ok(n > 250, `${name}: only ${n} slabs`);
      lines += l.length; slabs += n;
    });
    return `${lines} lines through ${SCENES.length} scenes, ${slabs} slabs`;
  });
  test('2 in numbers half as long', () => {
    let [worst, where, middle] = [0, '', 0];
    shots(of, (name, all) => {
      // (By what is seen of a line: its light and what gets through it.)
      const seen = (slabs) => { let [light, left] = [0, 1]; for (let q = slabs.length - 1; q >= 0; q -= 1) { const [dust, glow, , l] = slabs[q], through = Math.exp(-0.92 * dust); light = light * through + glow + 0.0016 * l * Math.min(1, dust); left *= through; } return [light, left]; };
      const d = all.map(({ a, b }) => { const [p, q] = [seen(a), seen(b)]; return Math.max(Math.abs(p[0] - q[0]) / (0.05 + p[0]), Math.abs(p[1] - q[1])); }).sort((p, q) => q - p);
      assert.ok(d.every(Number.isFinite), `${name}: no number`);
      const few = d[Math.floor(d.length / 100)];
      if (few > worst) [worst, where] = [few, name];
      middle = Math.max(middle, d[Math.floor(d.length / 2)]);
      assert.ok(few < 0.01 && d[Math.floor(d.length / 2)] < 1e-4, `${name}: one line in a hundred is ${(100 * few).toFixed(2)}% other (1 allowed), the middle one ${(100 * d[Math.floor(d.length / 2)]).toFixed(3)}%`);
    });
    return `one line in a hundred by ${(100 * worst).toFixed(3)}% at the most (${where}), the middle one by ${(100 * middle).toFixed(4)}%`;
  });
  const inks = (() => { const E = L.of('engine.ts'), dyes = require('./NEBULAE/png.cjs').dyes(), palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixel(...dyes(n).map((q) => Math.round(q * 255)))])); return { eye: L.of('seeing/layers.ts').eyeOf('natural', palette), ground: E.pixel(3, 7, 5), expose: 1 }; })();
  const seenOf = (v, on, e, more = {}) => ({ v, on, x: e[0], y: e[1], z: e[2], ...more }), way = unit([1.9, 0.5, 1.4]);
  /** A picture with the kernel, and one without: and how many dots each looked at. */
  const two = (make) => [true, false].map((today) => { Q.LOOKS.today = today; Q.LOOKS.last = ''; const from = K.PAINTED.looked, t = [make()].flat(), last = Q.LOOKS.last; Q.LOOKS.today = true; return { t, last, looked: K.PAINTED.looked - from }; });
  /** How many dots of two pictures are others by more than 3 of 255 in any ink or in what they hide; how many there are to see; the greatest difference. */
  function dots([p, q]) {
    let [n, all, lights, most] = [0, 0, 0, 0];
    const over = (t, o) => { for (let i = 0; i < t.under.length; i += 1) { const d = Math.max(...[t.under, t.over].flatMap((_, w) => [0, 8, 16, 24].map((s) => { const [x, y] = w === 0 ? [t.under[i], o.under[i]] : [t.over[i], o.over[i]]; return w === 0 && s === 24 ? 0 : Math.abs(((x >>> s) & 255) - ((y >>> s) & 255)); }))); all += 1; if (o.under[i] !== 0 || o.over[i] !== 0) lights += 1; most = Math.max(most, d); if (d > 3) n += 1; } };
    p.t.forEach((t, k) => { const o = q.t[k]; over(t, o); if (o.later !== undefined) { over(t.later, o.later); } });
    return [n / all, lights, most];
  }
  test('3 whole pictures, dot by dot', () => {
    const said = [], at = (off) => way.map((q) => q * off), round = K.within(() => 14);
    for (const [name, make] of Object.entries({
      'from afar': () => V.finish(K.paint([seenOf(birth, one, at(2.4))], K.outside(...at(2.4), 72), inks)),
      'at its rim': () => V.finish(K.paint([seenOf(birth, one, at(1.15))], K.outside(...at(1.15), 72), inks)),
      'several suns': () => V.finish(K.paint([seenOf(many, some, at(1.7))], K.outside(...at(1.7), 60), inks)),
      'a dark one before a bright one': () => V.finish(K.paint([seenOf(birth, one, at(3)), seenOf(dark, one, at(1.6), { size: 0.8 })], K.outside(...at(1.6), 64), inks)),
      'a dead sun, and its next hour': () => V.finish(K.paint([seenOf(alone, [], at(1.5), { later: 0.6 })], K.outside(...at(1.5), 64), inks)),
      'the sky by the star': () => K.joined(round.slice(0, 54).map((f) => V.finish(K.paint([seenOf(veil, one, at(4)), seenOf(birth, one, at(0.15))], f, inks)))),
      // (Full to its lower edge: what lies between two dots is told only once both are there.)
      'a fine piece of the sky': () => [3, 20].map((n) => V.finish(K.paint([seenOf(birth, one, at(0.4))], K.within(() => 34)[n], inks))),
      // (...and so even that hardly any between two is looked at: those before them must not wait for a full batch.)
      'an even piece': () => [...Array(54).keys()].map((n) => V.finish(K.paint([seenOf(dark, one, at(0.8))], { ...K.within(() => 34)[n], left: 0, low: 0, wide: 0.05, high: 0.05 }, inks))),
      'a small one': () => V.finish(K.paint([seenOf(birth, one, at(2.2))], K.outside(...at(2.2), 16), inks)),
    })) {
      const pair = two(make), [n, lights, most] = dots(pair);
      assert.deepEqual(pair.map((q) => q.last), ['kernel', ''], `${name}: not the one way and the other`);
      assert.ok(Math.abs(pair[0].looked - pair[1].looked) <= pair[1].looked * 0.002, `${name}: ${pair[0].looked} dots looked at and not ${pair[1].looked}`);
      assert.ok(lights > (name === 'a small one' ? 60 : 400), `${name}: next to nothing in it`);
      assert.ok(n < 0.004, `${name}: ${(100 * n).toFixed(2)} dots in 100 are others (0.4 allowed), one by ${most} of 255`);
      said.push(`${name} ${(100 * n).toFixed(2)}`);
    }
    return `dots in 100 that are others by more than 3 of 255: ${said.join(', ')}`;
  });
  const cells = (t) => [t].flat().map((q) => [q.under, q.over, q.near]);
  test('4 off, and with no WebAssembly, by lines', () => {
    const make = (K_, V_) => V_.finish(K_.paint([seenOf(birth, one, way.map((q) => q * 1.6))], K_.outside(...way.map((q) => q * 1.6), 48), inks)), own = globalThis.WebAssembly;
    Q.LOOKS.today = false; Q.LOOKS.last = '';
    const off = make(K, V);
    assert.equal(Q.readyLooking(), false, 'with the switch off it is made ready');
    assert.equal(Q.LOOKS.last, '', 'with the switch off a line goes by the kernel');
    // (The plain code by itself, dot for dot as its loops have it.)
    const told = M.newTold(); M.look(birth, one, ...way.map((q) => q * 1.6), ...way.map((q) => -q), 0, told);
    assert.ok(told.n > 0);
    Q.LOOKS.today = true;
    globalThis.WebAssembly = undefined;
    try {
      const bare = loader(ROOT, swaps), k = bare.of('starfieldplus/nebula/kept.ts');
      bare.of('starfieldplus/nebula/looking.ts').LOOKS.today = true;
      assert.deepEqual(cells(make(k, bare.of('starfieldplus/nebula/volume.ts'))), cells(off), 'with no WebAssembly another picture');
      assert.equal(bare.of('starfieldplus/nebula/looking.ts').readyLooking(), false);
    } finally { globalThis.WebAssembly = own; }
    return 'cell for cell';
  });
  test('5 a shell and a blast are left to the plain code', () => {
    const said = [];
    for (const kind of ['planetary', 'remnant']) {
      const v = lit(block(kind), 0.4, one), e = way.map((q) => q * 1.5), pair = two(() => V.finish(K.paint([seenOf(v, one, e)], K.outside(...e, 40), inks)));
      assert.deepEqual(cells(pair[0].t), cells(pair[1].t), `${kind}: another picture`);
      assert.equal(pair[0].last, '', `${kind}: looked at by the kernel`);
      const beside = two(() => V.finish(K.paint([seenOf(birth, one, way.map((q) => q * 2.5)), seenOf(v, one, e)], K.outside(...e, 48), inks))), [n] = dots(beside);
      assert.ok(n < 0.004, `${kind}, before a bright one: ${(100 * n).toFixed(2)} dots in 100 are others`);
      said.push((100 * n).toFixed(2));
    }
    return `both cell for cell; before another cloud ${said.join(' and ')} dots in 100 are others`;
  });
  test('6 many blocks, and lit anew', () => {
    const own = [0, 1].map((n) => block('birth', 96, { seed: making.seed + n, lamps: four })), all = Array.from({ length: 7 }, (_, n) => lit(structuredClone(own[n % 2]), 0.2 + 0.03 * n, some)), line = new Float64Array([0.4, 0.1, -0.3, ...unit([-0.5, 0.05, 0.4])]), [a, b] = [M.newTold(), M.newTold()], ons = all.map(() => some);
    for (let n = 0; n < 40; n += 1) {
      const k = (n * 5) % 7, v = all[k];
      if (n % 5 === 3) lit(v, v.age, (ons[k] = four.map((_, q) => q !== n % 3)));
      Q.gathered(n % 4 === 0 ? [v, all[(k + 1) % 7]] : [v]);
      const looked = Q.lookedMany(v, ons[k], line, 1, 0, 1, null);
      assert.ok(looked !== null, `look ${n}: not by the kernel`);
      M.look(v, ons[k], ...line, 0, a); Q.tell(looked, 0, b);
      const [d, what] = other({ a: read(a), b: read(b) });
      assert.ok(d < 0.05, `look ${n}: ${what}`);
    }
    // (The same block again, still there, lit anew: with another sun out, and then at the same age by the same suns with a guest beside it.)
    const again = lit(structuredClone(dark), 0.3, one), relit = [['a sun out', lit(structuredClone(many), 0.35, some), [true, false, false, true], []], ['a guest', again, one, [guest]]];
    for (const [name, v, on, guests] of relit) {
      Q.gathered([v]);
      Q.lookedMany(v, name === 'a guest' ? one : some, line, 1, 0, 1, null);
      lit(v, v.age, on, guests);
      M.look(v, on, ...line, 0, a); Q.tell(Q.lookedMany(v, on, line, 1, 0, 1, null), 0, b);
      const [d, what] = other({ a: read(a), b: read(b) });
      assert.ok(d < 0.05, `lit anew, ${name}: ${what}`);
    }
    const mb = Q.held() / 1e6;
    assert.ok(mb < 20, `its memory grew to ${mb.toFixed(1)} million bytes`);
    return `40 looks at seven blocks; its memory ${mb.toFixed(1)} million bytes`;
  });
}
