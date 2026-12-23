/**
 * THE BOOK (app/lib/backdrops/cyclical/book.ts; docs/lanes/omega-book/BRIEF.md): a galaxy's births and deaths, each with its cause,
 * held on ten galaxies of cycle 420 (five spirals, two old round giants, three dwarfs), made by the site's own code, with both laws of life:
 *   1. the same book twice; the same in slices of any size with other books written in between; the same with every sum and every
 *      place, gas and mass off by 1 in 10^13 (as another browser's can be); what it is given is never written;
 *   2. every `because` is an earlier line and no later in time, and every chain followed back ends at a birth with none; a birth's is a
 *      push from within reach, a FRONT's, BLAST's or SHELL's its own sun's birth;
 *   3. the births by each step are the budget's, no more and no less; no place is born twice; nothing outside the book's steps;
 *   4. how long a sun lives and how it ends is what happened to it (`sun-fate.ts` lifeFrom: its mass, gas, spin, partner, what fell in, what passed), and the book tells it so;
 *      `birthMass` never falls as the dealt mass rises, and of 100,000 dealt masses 0.6 to 0.8 in 100 are over 8;
 *   5. a great sun is shown longer than it truly shines, the longer the longer it truly does (1.5 to 3.8 minutes of 60), and every other sun its true length;
 *   6. in the spirals a quarter to half of the births have a cause, in the giants (next to no gas) under 1 in 10: ranges to notice a break by;
 *   7. `livesOf` tells the same births and deaths, in shares of the cycle; a galaxy that never lights has an empty book.
 *   8. every birth tells how great its crowd was, and that is the gas there;
 *   9. the late kind: only a middling sun with a close, heavy enough partner; after its own shell, and because of it; a pair a hair too light never;
 *      the closer the sooner; about 2 in 1,000 of a crowd in life's own mix, 0.04 to 40 billion years after both have swollen.
 *  10. gas: the first suns are of the cleanest, later ones of what the dead gave back, more near them; a galaxy that keeps none of it makes clean suns only; and the same sun of clean
 *      and of dusty gas has two lengths of life.
 * Plants (BOOK_PLANT=name, or --plants): each must fail, at the claim it is about.
 * Run: node Temp/check-omega-book.cjs [--plants]
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');
const ts = require('typescript');

const OUT = path.join(__dirname, '..', 'app', 'lib', 'backdrops');
const BOOK_TS = path.join(OUT, 'cyclical/book.ts');
/** Each: the claim it must fail at, then the edits (from, to), each to every place it stands. */
const PLANTS = {
  'no-door': [1, ['(Number.isFinite(v) ? Math.round(v + EDGE) : 0)', 'v'], ['new Int32Array(n);', 'new Float64Array(n);'], ['Math.floor((how * left[i]) / reach2)', '(how * left[i]) / reach2'], ['Math.floor((pushed[k] * (RULE.fade - 1)) / RULE.fade)', '(pushed[k] * (RULE.fade - 1)) / RULE.fade'], ['Math.floor((RULE.light * gas[k]) / 1000)', '(RULE.light * gas[k]) / 1000']],
  'edge-on-the-half': [1, ['EDGE = 0.00123457', 'EDGE = 0']],
  'steps-off-the-door': [1, ['lit * STEPS - EDGE', 'lit * STEPS']],
  'power-past-the-door': [1, ['dx * dx + dy * dy + dz * dz', 'dx ** 2 + dy ** 2 + dz ** 2']],
  'cause-after-effect': [2, ['pushed[best] > RULE.cause ? pusher[best] : -1', 'pushed[best] > RULE.cause ? lines.length + 1 : -1']],
  'budget-ignored': [3, ['count < made[s - first]', 'count < Math.min(n, made[s - first] + 3)']],
  'end-by-lot': [4, ['if (end[k] === END.dark) write', 'if (draw(k, seed + 99) < 0.1) write']],
  'life-of-another': [4, ['dies[best] = s + lifeBy[at];', 'dies[best] = s + lifeBy[at] + (best % 9 === 0 ? 1 : 0);']],
  'partner-forgotten': [4, ['second, near, spin:', 'second: undefined, near: undefined, spin:']],
  'great-ones-a-moment': [5, ['great ? whole(SHOWN.long', 'false ? whole(SHOWN.long']],
  'great-ones-all-alike': [5, ['** SHOWN.root', '** 0']],
  'all-shown-long': [5, ['great ? whole(SHOWN.long', 'true ? whole(SHOWN.long']],
  'gas-stays-clean': [10, ['while (m < kinds - 1 && has >= ASH.from[m + 1]) m += 1;', '']],
  'dusty-from-the-first': [10, ['* count) / n);', '* n) / n);']],
  'keeps-what-it-lost': [10, ['const kept = whole(Math.max(0, Math.min(1, keeps)) * 1000);', 'const kept = 1000;']],
  'ash-nowhere-near': [10, ['ash[next[i]] += Math.floor((held * left[i]) / reach2);', 'ash[next[i]] += 0;']],
  'crowd-by-heat': [8, ['{ crowd: gas[best] }', '{ crowd: whole(suns[best].heat * 1000) }']],
  'fed-whatever-it-weighs': [9, ['emberOf(first) + second - emberOf(second) >= LATE.most', 'true']],
  'late-before-its-shell': [2, ['waitBy[at] = Math.min(NEVER, Math.max(', 'waitBy[at] = Math.min(NEVER, 0 * Math.max(']],
  'widest-first': [9, ['Math.max(0, Math.min(1, near))', '(1 - Math.max(0, Math.min(1, near)))']],
  'late-by-itself': [2, ['shell[k], { late: true }', 'birth[k], { late: true }']],
  'nothing-pushes': [6, ['pushed[next[i]] += Math.floor((how * left[i]) / reach2);', '']],
  'death-hidden': [7, ['book.dies[k] < STEPS ? book.dies[k] / STEPS : Infinity', 'book.dies[k] < STEPS / 2 ? book.dies[k] / STEPS : Infinity']],
};
const plant = process.env.BOOK_PLANT;

if (process.argv.includes('--plants')) {
  const run = (name) => new Promise((done) => execFile(process.execPath, [__filename], { env: { ...process.env, BOOK_PLANT: name } }, (error, stdout, stderr) => done({ failed: error !== null, stdout, stderr })));
  (async () => {
    // The good one and the plants, four at a time.
    const names = ['', ...Object.keys(PLANTS)];
    const ran = new Map();
    const queue = [...names];
    await Promise.all(Array.from({ length: 4 }, async () => {
      while (queue.length > 0) {
        const name = queue.shift();
        ran.set(name, await run(name));
      }
    }));
    let bad = 0;
    for (const name of names) {
      const { failed, stdout, stderr } = ran.get(name);
      if (name === '') {
        process.stdout.write(stdout + stderr);
        if (failed) bad += 1;
        continue;
      }
      const said = (stderr.match(/AssertionError[^\n]*/) || [''])[0];
      const caught = failed && said.includes(`: ${PLANTS[name][0]}: `);
      console.log(`${caught ? 'caught' : 'MISSED'}: ${name} (${said.slice(0, 170) || 'no claim failed'})`);
      if (!caught) bad += 1;
    }
    process.exit(bad === 0 ? 0 : 1);
  })();
  return;
}

function resolveTs(from, spec) {
  const base = path.resolve(path.dirname(from), spec);
  for (const f of [base + '.ts', path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f;
  throw new Error(`cannot resolve ${spec} from ${from}`);
}
/** The module, with its own `Math` when one is handed in (the nudged sums: `**` compiles to Math.pow at this target). */
function loader(maths = Math) {
  const cache = new Map();
  return function loadTs(file) {
    if (cache.has(file)) return cache.get(file).exports;
    let code = fs.readFileSync(file, 'utf8');
    if (plant && file === BOOK_TS) {
      for (const [from, to] of PLANTS[plant].slice(1)) {
        assert.ok(code.includes(from), `plant text found: ${plant}: ${from}`);
        code = code.replaceAll(from, to);
      }
    }
    const js = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2015 } }).outputText;
    const mod = { exports: {} };
    cache.set(file, mod);
    new Function('module', 'exports', 'require', 'Math', js)(mod, mod.exports, (spec) => (spec.startsWith('.') ? loadTs(resolveTs(file, spec)) : require(spec)), maths);
    return mod.exports;
  };
}
const load = loader();
const B = load(BOOK_TS);
const F = load(path.join(OUT, 'cyclical/sun-fate.ts'));
const whole = (v) => Math.round(v + B.EDGE);
/** What a sun handed to the book comes to, born of gas with these metals, worked out beside it. */
const lifeOf = (input, k, metal) => { const s = input.suns[k], mass = whole(B.birthMass(s.mass) * 1000) / 1000; return F.lifeFrom({ mass, second: s.pair === undefined ? undefined : whole(B.birthMass(s.mass) * s.pair.share * 1000) / 1000, near: s.pair === undefined ? undefined : whole(s.pair.near * 1000) / 1000, spin: whole((s.spin ?? 0) * 1000) / 1000, gas: whole(input.gas(s) * 1000) / 1000, passes: whole((s.passes ?? 0) * 1e6) / 1e6 }, F.METALS[metal]); };
const R = load(path.join(OUT, 'cyclical/rails.ts'));
const P = load(path.join(OUT, 'cyclical/places.ts'));
const { buildGalaxy } = load(path.join(OUT, 'cyclical/structure.ts'));
const { fieldFor } = load(path.join(OUT, 'cyclical/field.ts'));
const { RADIUS } = load(path.join(OUT, 'cyclical/layout.ts'));
const { seeded } = load(path.join(OUT, 'starfieldplus/universe.ts'));

const CYCLE = 420;
const PATCHES = [648, 37, 1259, 1870, 4925, 3703, 5536, 3092, 4314, 6147];
const cycle = R.makeCycle(0, CYCLE, { detail: 'low' });
const rails = R.patchRailsOf(cycle);
const places = P.placesOf(cycle);
function galaxyOf(patch) {
  const kind = P.KIND_IDS[places.kind[patch]];
  const seed = R.hash(1205, 12, 0, CYCLE, patch % 190, Math.floor(patch / 190));
  const { systems } = buildGalaxy(seed, { kind, heart: P.heartOf(kind, seed) });
  const field = fieldFor(kind, seed, RADIUS[kind], 'young');
  const random = seeded(R.hash(1205, 77, CYCLE, patch));
  const tau = P.PLACE_IDS[places.place[patch]] === 'void' ? 0.12 + 0.08 * random() : 0.035 + 0.025 * random();
  const suns = systems.map((s) => Object.freeze({ x: s.x, y: s.y, z: s.z, mass: s.mass, heat: s.heat, spin: F.spinOf(s.planets.length, s.companions?.some((c) => c.role === 'wide') === true), passes: F.passesAt(Math.hypot(s.x, s.y, s.z), RADIUS[kind]), ...(B.pairOf(s) === undefined ? {} : { pair: Object.freeze(B.pairOf(s)) }) }));
  return { patch, kind, input: Object.freeze({ seed, suns: Object.freeze(suns), gas: (s) => field.at(s.x, s.y, s.z).gas, from: rails.ignite[patch], tau, until: Math.min(rails.swallow[patch], 0.85), keeps: { spiral: 0.8, dwarf: 0.4, giant: 0.95 }[kind] }) };
}
const galaxies = PATCHES.map(galaxyOf);
const cases = galaxies.flatMap((g) => ['root', 'true'].map((lives) => ({ ...g, lives, input: { ...g.input, lives }, book: B.bookOf({ ...g.input, lives }) })));

let claims = 0;
const ok = (cond, what) => {
  assert.ok(cond, what);
  claims += 1;
};
const told = (book) => JSON.stringify([book.lines, book.from, book.until, ...[book.born, book.dies, book.mass, book.gas, book.late, book.end, book.metal, book.years, book.marks].map((a) => Array.from(a))]);
const count = (book, what) => book.lines.filter((l) => l.what === what).length;
ok(galaxies.map((g) => g.kind[0]).join('') === 'sssssggddd', `0: the ten galaxies are the kinds they were (${galaxies.map((g) => g.kind)})`);

// ---- 1. the same book ----
{
  const kept = cases.map((c) => told(c.book));
  cases.forEach((c, i) => ok(told(B.bookOf(c.input)) === kept[i], `1: ${c.patch} ${c.lives}: the same book twice`));
  // All twenty at once, each going on by its own number of steps at each turn.
  for (const size of [1, 7, 400]) {
    const runs = cases.map((c) => ({ run: B.writing(c.input), book: null, pauses: 0 }));
    for (let going = true; going; ) {
      going = false;
      runs.forEach((r, i) => {
        for (let k = 0; k < size + (i % 3) && r.book === null; k += 1) {
          const step = r.run['next']();
          if (step.done) r.book = step.value;
          else r.pauses += 1;
        }
        going ||= r.book === null;
      });
    }
    runs.forEach((r, i) => ok(r.pauses > 100 && told(r.book) === kept[i], `1: ${cases[i].patch} ${cases[i].lives}: the same in slices of ${size}`));
  }
  // Every sum the book asks of the machine that two browsers may answer differently, and all it is given, off by 1 in 10^13.
  const random = seeded(1222);
  let asked = 0; // the machine's own sums only, so this fails if the nudged Math no longer reaches the book
  const off = (v) => v * (1 + (random() - 0.5) * 2e-13);
  const sum = (v) => {
    asked += 1;
    return off(v);
  };
  const maths = Object.create(Math, { exp: { value: (v) => sum(Math.exp(v)) }, pow: { value: (a, b) => sum(Math.pow(a, b)) } });
  for (let turn = 0; turn < 12; turn += 1) {
    const nudged = loader(maths)(BOOK_TS);
    cases.forEach((c, i) => {
      const suns = c.input.suns.map((s) => ({ x: off(s.x), y: off(s.y), z: off(s.z), mass: off(s.mass), heat: off(s.heat), spin: off(s.spin), passes: off(s.passes), was: s, ...(s.pair === undefined ? {} : { pair: { share: off(s.pair.share), near: off(s.pair.near) } }) }));
      const book = nudged.bookOf({ ...c.input, suns, gas: (s) => off(c.input.gas(s.was)), tau: off(c.input.tau), from: off(c.input.from), until: off(c.input.until) });
      ok(told(book) === kept[i], `1: ${c.patch} ${c.lives}: the same with every sum off by 1 in 10^13 (turn ${turn})`);
    });
  }
  // Heights that stand exactly on a half, as some suns' do (236.5): off by the same hair, still the same book.
  const half = { ...cases[0].input, suns: cases[0].input.suns.map((s) => ({ ...s, y: Math.floor(s.y) + 0.5 })), gas: (s) => cases[0].input.gas(cases[0].input.suns[s.k ?? 0]) };
  half.suns.forEach((s, k) => (s.k = k));
  const plain = told(B.bookOf(half));
  for (let turn = 0; turn < 12; turn += 1) ok(told(B.bookOf({ ...half, suns: half.suns.map((s) => ({ ...s, y: off(s.y) })) })) === plain, `1: the same where heights stand on a half (turn ${turn})`);
  // A galaxy that lights and ends exactly on a step.
  const stepped = { ...cases[0].input, from: 220 / B.STEPS, until: 500 / B.STEPS };
  for (let turn = 0; turn < 12; turn += 1) ok(told(B.bookOf({ ...stepped, from: off(stepped.from), until: off(stepped.until) })) === told(B.bookOf(stepped)), `1: the same where it lights and ends on a step (turn ${turn})`);
  // Suns on a lattice: every distance is whole and most pushes come out on the edge of a whole number, where a sum a hair short falls to the one below.
  const lattice = { ...cases[1].input, gas: (s) => 0.2 + 0.6 * (((s.k * 7919) % 97) / 97), suns: cases[1].input.suns.map((s, k) => ({ ...s, k, x: 210 * (k % 8), y: 0, z: 210 * Math.floor(k / 8) })) };
  const laid = told(B.bookOf(lattice));
  for (let turn = 0; turn < 12; turn += 1) ok(told(loader(maths)(BOOK_TS).bookOf({ ...lattice, suns: lattice.suns.map((s) => ({ ...s, x: off(s.x), z: off(s.z) })) })) === laid, `1: the same where every distance is whole (turn ${turn})`);
  // A sun that has only come by is no partner (`wander-play.ts` asCompanion): the book is the same whoever is passing.
  ok(B.pairOf({ mass: 1, radius: 1, companions: [{ role: 'close', mass: 0.8, radius: 0.9, apart: 3, shows: 0.4 }] }) === undefined && B.pairOf({ mass: 1, radius: 1, companions: [{ role: 'close', mass: 0.8, radius: 0.9, apart: 3 }] }) !== undefined, '1: one that has only come by is not in the book');
  ok(asked > 12 * 20 * 1000, `1: the sums were nudged (${asked})`);
}

// ---- 2. causes ----
for (const { patch, lives, input, book } of cases) {
  const { lines } = book;
  const at = (k) => [input.suns[k].x, input.suns[k].y, input.suns[k].z].map((v) => Math.round(v + B.EDGE));
  lines.forEach((l, i) => {
    const say = `2: ${patch} ${lives}: line ${i} (${l.what} at ${l.at})`;
    ok(Number.isInteger(l.because) && l.because >= -1 && l.because < i, `${say}: its cause is an earlier line (${l.because})`);
    ok(i === 0 || lines[i - 1].at <= l.at, `${say}: the lines are in order`);
    if (l.because < 0) return ok(l.what === 'BORN', `${say}: only a birth can have no cause`);
    const why = lines[l.because];
    ok(why.at <= l.at, `${say}: its cause is no later`);
    if (l.what !== 'BORN') return ok(why.what === (l.late ? 'SHELL' : 'BORN') && why.place === l.place, `${say}: its cause is its own sun's ${l.late ? 'shell' : 'birth'}`);
    const [a, b] = [at(l.place), at(why.place)];
    ok((why.what === 'FRONT' || why.what === 'BLAST') && why.place !== l.place && Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < B.RULE.reach, `${say}: its cause is a push from within reach`);
    ok(why.what !== 'FRONT' || book.gas[why.place] >= B.RULE.thick, `${say}: only thick gas sends a front`);
  });
  for (let i = 0; i < lines.length; i += 1) {
    let k = i;
    for (let steps = 0; lines[k].because >= 0; steps += 1) {
      assert.ok(steps < lines.length, `2: ${patch} ${lives}: the chain from line ${i} ends`);
      k = lines[k].because;
    }
    ok(lines[k].what === 'BORN', `2: ${patch} ${lives}: the chain from line ${i} starts with a birth of its own`);
  }
}

// ---- 3. the budget ----
for (const { patch, lives, input, book } of cases) {
  const n = input.suns.length;
  const [from, until] = [Math.ceil(input.from * B.STEPS - B.EDGE), Math.floor(input.until * B.STEPS + B.EDGE)];
  ok(book.from === from && book.until === until && until > from, `3: ${patch} ${lives}: the book's steps are the galaxy's`);
  const per = Array.from({ length: until - from }, (_, i) => BigInt(Math.round(B.EDGE + 1e6 * Math.exp(-((from + i) / B.STEPS - input.from) / (1.5 * input.tau)))));
  const all = per.reduce((t, v) => t + v, 0n);
  const births = book.lines.filter((l) => l.what === 'BORN');
  let sum = 0n;
  per.forEach((v, i) => {
    sum += v;
    const want = Number((BigInt(n) * (all + 9n * sum)) / (10n * all));
    const by = births.filter((l) => l.at <= from + i).length;
    ok(by === want, `3: ${patch} ${lives}: ${by} born by step ${from + i}, the gas makes ${want}`);
  });
  ok(births.length === n && new Set(births.map((l) => l.place)).size === n, `3: ${patch} ${lives}: every place is born once`);
  ok(book.lines.every((l) => l.at >= from && l.at < until), `3: ${patch} ${lives}: nothing before the first sun, nothing after the end`);
}

// ---- 4. ends ----
{
  for (const { patch, lives, input, book } of cases) {
    input.suns.forEach((s, k) => {
      const ends = book.lines.filter((l) => l.place === k && !l.late && (l.what === 'BLAST' || l.what === 'SHELL' || l.what === 'DARK'));
      const mine = lifeOf(input, k, book.metal[k]);
      const say = `4: ${patch} ${lives}: sun ${k} (${mine.mass.toFixed(2)})`;
      ok(ends.length === (book.dies[k] < book.until ? 1 : 0), `${say} ends once, if in the book's time`);
      ok(book.end[k] === mine.end && book.mass[k] === whole(mine.mass * 1000) && book.years[k] === whole(mine.years / 1000), `${say} lives and ends by what happened to it (${book.end[k]}, ${mine.end}; ${book.years[k]} thousand years, ${whole(mine.years / 1000)})`);
      ok(book.marks[k] === (mine.merged ? 1 : 0) + (mine.taken === 'partner' ? 2 : mine.taken === 'passing' ? 4 : 0), `${say} says who took its skin`);
      ok(book.dies[k] - book.born[k] === (mine.end === F.END.outlives ? 1e6 : B.shownOf(mine.years, mine.mass >= 8, lives)), `${say} shines as long as that`);
      if (ends.length === 0) return;
      ok(ends[0].at === book.dies[k] && ends[0].what === (mine.end === F.END.dark ? 'DARK' : mine.mass >= 8 ? 'BLAST' : 'SHELL'), `${say} ends as that says (${ends[0].what})`);
      ok(mine.mass >= 0.5, `${say} is small and still alight`);
    });
  }
  let last = 0;
  let heavy = 0;
  for (let i = 0; i < 100000; i += 1) {
    const mass = B.birthMass(0.6 + 2.6 * ((i + 0.5) / 100000) ** 2);
    assert.ok(mass >= last, `4: the birth mass never falls as the dealt mass rises (${i})`);
    last = mass;
    if (mass >= 8) heavy += 1;
  }
  ok(heavy >= 600 && heavy <= 800, `4: ${heavy} of 100,000 are over 8`);
  ok(Math.abs(B.birthMass(0.6) - 0.1) < 1e-9 && last > 75 && last <= 100, `4: birth masses run from 0.1 to near 100 (${last.toFixed(1)})`);
  // What is known of real suns, to a tenth or two: ours 9 to 10.5 thousand million years, of the first gas well under 7; 15 Suns 11 to 16 million; half a Sun past the cycle's 100 thousand million.
  const y = (m, z) => F.yearsOf(m, z) / 1e6;
  ok(y(1, 0.015) > 8800 && y(1, 0.015) < 10500 && y(1, 0.0004) > 5000 && y(1, 0.0004) < 7000 && y(15, 0.015) > 11 && y(15, 0.015) < 16 && y(0.5, 0.015) > 95000 && y(60, 0.015) > 3 && y(60, 0.015) < 4.5, `4: suns last as long as real ones (${[y(1, 0.015), y(1, 0.0004), y(15, 0.015), y(0.5, 0.015), y(60, 0.015)].map((v) => v.toFixed(0))} million years)`);
  const life = (b, z = 0.015) => F.lifeFrom({ mass: 1, spin: 0, gas: 0, passes: 0, ...b }, z);
  ok(life({ mass: 20, spin: 1 }).years > 1.2 * life({ mass: 20 }).years && life({ mass: 1, spin: 1 }).years === life({}).years, '4: a great sun that kept its spin lasts longer; a small one is braked, and it makes no difference');
  ok(life({ mass: 20, gas: 1 }).years < life({ mass: 20 }).years && life({ mass: 20, gas: 1 }).mass > 20, '4: one that goes on drinking is heavier for it, and gone sooner');
  const one = life({ mass: 2, second: 1.5, near: 0.05 }), two = life({ mass: 2, second: 1.5, near: 0.5 });
  ok(one.merged && one.mass > 3.3 && one.years < 0.5 * life({ mass: 2 }).years && !two.merged && two.taken === 'partner' && two.end === F.END.bared, '4: two that touch become one, with the life of the heavier; two a little apart, and the first loses its skin');
  ok(life({ mass: 1, passes: 1 }).taken === 'passing' && life({ mass: 1, passes: 0.001 }).taken === '' && life({ mass: 20, passes: 1 }).taken === '', '4: near the heart a sun that is long swollen has its skin torn off by one that passes; one that is soon over has not');
  ok([[0.4, 0], [0.7, 1], [1, 2], [12, 4], [23, 6], [26, 4], [50, 5]].every(([mass, end]) => life({ mass }).end === end) && life({ mass: 23, spin: 1 }).end === F.END.blast && life({ mass: 50 }, 0.0001).end === F.END.dark && life({ mass: 33 }, 0.0001).end === F.END.blast, '4: each weight has its end, and spin and gas bend it');

}

// ---- 5. a great sun is shown ----
{
  let held = 0;
  const great = [];
  for (const { patch, lives, input, book } of cases) {
    input.suns.forEach((s, k) => {
      const shone = (book.dies[k] - book.born[k]) / B.STEPS, truly = (book.years[k] * 1000) / 1e11;
      if (book.end[k] === F.END.outlives) return;
      if (book.mass[k] >= 8000) {
        ok(shone * 60 >= 1.5 && shone * 60 <= 3.8 && shone > truly, `5: ${patch} ${lives}: great sun ${k} is shown long enough to be seen (${(shone * 60).toFixed(2)} minutes)`);
        for (const o of great) ok(o.years === book.years[k] || (o.years < book.years[k]) === (o.shone < shone) || o.shone === shone, `5: ${patch} ${lives}: and the longer it truly shines the longer (${o.years}, ${book.years[k]})`);
        great.push({ years: book.years[k], shone });
        held += 1;
      } else if (lives === 'true') ok(Math.abs(shone - truly) <= 0.51 / B.STEPS || (shone * B.STEPS === 1 && truly < shone), `5: ${patch} ${lives}: sun ${k}, burning as ${book.mass[k] / 1000}, has its true length`);
    });
  }
  ok(new Set(great.map((o) => o.shone)).size > 5, `5: they are not all shown as long (${new Set(great.map((o) => o.shone)).size} lengths)`);
  ok(held > 10, `5: enough great suns looked at (${held})`);
}

// ---- 6. how many are set off by a neighbour ----
for (const { patch, kind, lives, book } of cases) {
  const births = book.lines.filter((l) => l.what === 'BORN');
  const share = births.filter((l) => l.because >= 0).length / births.length;
  if (kind === 'spiral') ok(share >= 0.25 && share <= 0.5, `6: ${patch} ${lives}: a quarter to half of a spiral's births have a cause (${share.toFixed(2)})`);
  if (kind === 'giant') ok(share < 0.1, `6: ${patch} ${lives}: under 1 in 10 of a giant's births has a cause (${share.toFixed(2)})`);
  console.log(`${patch} ${kind} ${lives}: ${count(book, 'BLAST')} blasts, ${count(book, 'SHELL')} shells, ${count(book, 'FRONT')} fronts, ${(100 * share).toFixed(0)}% set off by a neighbour, ${book.lines.length} lines`);
}

// ---- 7. the lives ----
{
  for (const { patch, lives, input, book } of cases) {
    const told7 = B.livesOf(book);
    ok(told7.from === book.from / B.STEPS && told7.to >= told7.from && told7.to < input.until, `7: ${patch} ${lives}: from its first suns to its last`);
    input.suns.forEach((_, k) => {
      const all = told7.of(k);
      const end = book.dies[k] < B.STEPS ? book.dies[k] / B.STEPS : Infinity;
      ok(all.length === 1 && all[0].born === book.born[k] / B.STEPS && all[0].dies === end && all[0].dies > all[0].born, `7: ${patch} ${lives}: sun ${k}'s one life is the book's`);
    });
    ok(told7.of(input.suns.length).length === 0, `7: ${patch} ${lives}: no life where there is no sun`);
  }
  const { input } = galaxies[0];
  for (const odd of [{ from: Infinity }, { from: NaN }, { until: input.from }, { until: NaN }, { from: 0.9, until: 0.5 }]) {
    const book = B.bookOf({ ...input, ...odd });
    ok(book.lines.length === 0 && !Number.isNaN(book.from) && book.until >= book.from && B.livesOf(book).of(0).length === 0, `7: a galaxy that never lights has an empty book (${JSON.stringify(odd)})`);
  }
  ok(B.bookOf({ ...input, suns: [] }).lines.length === 0, '7: a galaxy with no suns has an empty book');
  ok(count(B.bookOf({ ...input, until: Infinity }), 'BORN') === input.suns.length, '7: a book with no end stops with the cycle');
  ok(count(B.bookOf({ ...input, tau: 0 }), 'BORN') === input.suns.length, '7: gas used at once still makes every sun');
}
// ---- 8. crowds ----
for (const { patch, lives, input, book } of cases) for (const l of book.lines) ok(l.what === 'BORN' ? l.crowd === book.gas[l.place] && Math.abs(l.crowd - input.gas(input.suns[l.place]) * 1000) <= 1 : l.crowd === undefined, `8: ${patch} ${lives}: the birth at ${l.place} tells how great its crowd was (${l.crowd})`);
ok(cases.some(({ book }) => book.lines.some((l) => l.crowd >= B.GREAT_CROWD)) && cases.filter(({ kind }) => kind === 'giant').every(({ book }) => book.lines.every((l) => !(l.crowd >= B.GREAT_CROWD))), '8: there are great crowds in spirals and none in the giants, which have no gas');

// ---- 9. the late kind ----
{
  // One galaxy, each of its suns given in turn a partner by hand.
  const { input } = galaxies[0];
  const dealtFor = (want) => { let [lo, hi] = [0.6, 3.2]; for (let i = 0; i < 60; i += 1) { const mid = (lo + hi) / 2; if (B.birthMass(mid) < want) lo = mid; else hi = mid; } return hi; };
  const with_ = (first, second, near) => { const suns = input.suns.map((s, k) => (k === 0 ? { ...s, mass: dealtFor(first), pair: { share: second / first, near } } : { ...s, pair: undefined })); const book = B.bookOf({ ...input, suns, lives: 'true', until: 1 }); return { book, late: book.lines.filter((l) => l.late) }; };
  const one = with_(3, 2, 0.2);
  ok(one.late.length === 1 && one.late[0].what === 'BLAST' && one.late[0].place === 0, '9: 3 and 2 Suns, close: one late blast');
  const why = one.book.lines[one.late[0].because];
  ok(why.what === 'SHELL' && why.place === 0 && why.at < one.late[0].at && why.at === one.book.dies[0], '9: after its own shell, and because of it');
  ok(one.late[0].at === one.book.late[0] && one.late[0].at > one.book.born[0] + B.shownOf(F.yearsOf(2, F.METALS[one.book.metal[0]]), false, 'true'), '9: after both have swollen');
  // An ember of 0.721 and a partner of m gives m x 0.891 - 0.394: 1.4 Suns from m = 1.2043.
  ok(with_(3, 1.21, 0.2).late.length === 1 && with_(3, 1.199, 0.2).late.length === 0, '9: a pair a hair too light never blows');
  ok(with_(8.2, 5, 0.2).late.length === 0 && with_(0.45, 0.4, 0).late.length === 0, '9: nor does one whose first is great, or small');
  const at = [0.15, 0.3, 0.5, 0.75].map((near) => { const w = with_(3, 2, near); return w.late[0].at - w.book.born[0]; });
  ok(at.every((v, i) => i === 0 || v > at[i - 1]), `9: the closer the pair the sooner (${at})`);
  // The same law over a crowd in life's own mix, one sun in 17 with a close partner.
  let [fed, heavy, least, most] = [0, 0, Infinity, 0];
  const N = 200000;
  for (let i = 0; i < N; i += 1) {
    const mass = B.birthMass(0.6 + 2.6 * ((i + 0.5) / N) ** 2);
    if (mass >= 8) heavy += 1;
    const wait = B.lateWait(mass, mass * (0.35 + 0.55 * ((i * 0.6180339887) % 1)), (i * 0.7548776662) % 1);
    if (wait === null) continue;
    fed += 1;
    [least, most] = [Math.min(least, wait), Math.max(most, wait)];
  }
  const per = (1000 * fed * (1 / 24 + 1 / 60)) / N;
  ok(per > 1.2 && per < 3, `9: ${per.toFixed(2)} late ones to 1,000 born, beside ${((1000 * heavy) / N).toFixed(1)} heavy ones`);
  ok(least > 0.00039 && least < 0.0005 && most > 0.35 && most <= 0.4001, `9: they wait from ${(least * 100).toFixed(2)} to ${(most * 100).toFixed(1)} billion years`);
  const real = cases.reduce((sum, { book }) => sum + book.lines.filter((l) => l.late).length, 0);
  console.log(`late blasts in the ten galaxies, both laws of life together: ${real}; to 1,000 born: ${per.toFixed(2)} late, ${((1000 * heavy) / N).toFixed(1)} heavy`);
}
// ---- 10. gas ----
for (const { patch, kind, lives, input, book } of cases) {
  const births = book.lines.filter((l) => l.what === 'BORN'), first = births.filter((l) => l.at === book.from), tenth = Math.floor(births.length / 10);
  const mean = (list) => list.reduce((sum, l) => sum + book.metal[l.place], 0) / list.length;
  ok(first.slice(0, 3).every((l) => book.metal[l.place] <= 1), `10: ${patch} ${lives}: its very first suns are of the cleanest gas (${first.slice(0, 3).map((l) => book.metal[l.place])})`);
  ok(mean(births.slice(-tenth)) > mean(births.slice(0, tenth)) + 1.5, `10: ${patch} ${lives}: its last are of dustier (${mean(births.slice(0, tenth)).toFixed(1)}, ${mean(births.slice(-tenth)).toFixed(1)})`);
  ok(B.bookOf({ ...input, keeps: 0 }).metal.every((m) => m === 0), `10: ${patch} ${lives}: keeping nothing its dead give back, it makes clean suns only`);
  if (kind === 'dwarf') ok(mean(births) < Math.min(...cases.filter((c) => c.kind === 'spiral' && c.lives === lives).map((c) => c.book.metal.reduce((a, b) => a + b, 0) / c.book.metal.length)), `10: ${patch} ${lives}: a dwarf loses most of it, and is cleaner than any spiral`);
}
{
  // Near the dead the gas is dustier than by its galaxy's age alone; and the gas it had is in how long a sun lives.
  let [more, apart] = [0, 0];
  for (const { input, book, lives } of cases) if (lives === 'true') book.lines.forEach((l, i) => {
    if (l.what !== 'BORN') return;
    const before = book.lines.slice(0, i).filter((o) => o.what === 'BORN' && o.at < l.at).length;
    const alone = Math.floor((1300 * input.keeps * (before + 40)) / input.suns.length);
    let m = 0;
    while (m < 7 && alone >= B.ASH.from[m + 1]) m += 1;
    if (book.metal[l.place] > m) more += 1;
    const [clean, dusty] = [lifeOf(input, l.place, 0), lifeOf(input, l.place, 6)];
    if (clean.mass < 2 && clean.end !== 0) { apart += 1; ok(clean.years < 0.8 * dusty.years, `10: sun ${l.place} of clean gas is spent sooner (${(clean.years / 1e9).toFixed(1)}, ${(dusty.years / 1e9).toFixed(1)})`); }
  });
  ok(more > 60 && apart > 200, `10: enough of each (${more} born near the dead, ${apart} lives both ways)`);
}
console.log(`THE BOOK: ${claims} claims held`);
