/**
 * SUNS LIVE AND DIE, what needs no drawing (app/lib/backdrops/starfieldplus/sun-now.ts, cyclical/book.ts, cyclical/book-held.ts), on real galaxies:
 *   1. dealt is dealt: a sun in the long middle of its life is today's to the last bit; reading it writes nothing; and which heat a sun was
 *      dealt changes nothing in the book: neither when it is born, nor how great its crowd was, nor how it ends;
 *   2. it reads the book and nothing else: born later in the book, its place is dark till then; its death taken out, its ember and shell are gone;
 *   3. the same for everyone: in any order, backwards, and with one object used again and again;
 *   4. each lives its states in their order, at the book's own moments, and grows only older;
 *   5. what it was born with says how it ends: the small ones never change, the middling leave a dim ember that is never blank, the great ones flash and
 *      are gone, and so does an ember its partner fed; a sun like ours swells to where Earth goes round;
 *   6. nothing is done at a stroke but the flash;
 *   7. one book for both: the sparkle and the suns are handed the very same one, written once however they take turns;
 *   8. joined to a sky: a sun the book has put out is marked as the galaxy's age marks one, and given back as time goes back; what a hand did is let be;
 *      another cycle's book, or none, and the last one's dead are forgotten.
 * Plants (SUNS_PLANT=name, or --plants): each must fail at the claim named.
 * Run: node Temp/check-omega-suns-live.cjs [--plants]
 */
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const os = require('node:os');
const { load } = require('./SPARKLE/kit.cjs');
const NOW = 'starfieldplus/sun-now.ts';
const BOOK = 'cyclical/book.ts';
const PLANTS = {
  'every-sun-a-little-different': ['1', NOW, "if (left >= swells) return set(out, 'shining', age, 1, 0,", "if (left >= swells) return set(out, 'shining', age, 1 + 0.01 * age, 0,"],
  'heat-moves-a-birth': ['1', BOOK, 'ready[k] = whole((gas[k] + 80)', 'ready[k] = whole((gas[k] + 80) * (0.5 + s.heat)'],
  'reddens-with-its-galaxy': ['1', NOW, 'smooth((f - book.born[k] / STEPS) / SUN_NOW.ages)', 'smooth((f - book.from / STEPS) / SUN_NOW.ages)'],
  'dies-by-the-old-draw': ['2', NOW, "  const life = book.dies[k] - born;\n  const left = book.dies[k] - at;", "  const life = 40 + ((k * 7919) % 400);\n  const left = born + life - at;"],
  'there-from-the-start': ['2', NOW, "if (born < 0 || !(at >= born)) return", "if (born < 0) return"],
  'its-own-memory': ['3', NOW, "    const age = (at - born) / life;\n", "    const age = Math.max(out.age, (at - born) / life);\n"],
  'swells-after-its-end': ['4', NOW, 'const left = book.dies[k] - at;', 'const left = book.dies[k] + 9 - at;'],
  'small-ones-die-too': ['5', NOW, 'if (book.mass[k] < LATE.least * 1000)', 'if (book.mass[k] < 0)'],
  'a-blank-ember': ['5', NOW, 'cold: 0.4,', 'cold: 0,'],
  'no-late-end': ['5', NOW, 'late < NEVER && at >= late ? late : -1', '-1'],
  'gone-at-a-stroke': ['6', NOW, 'sheds: 4,', 'sheds: 0.001,'],
  'lit-at-a-stroke': ['6', NOW, 'rises: 2,', 'rises: 0.001,'],
  'marks-nobody-as-aged': ['8', 'cyclical/suns-hookup.ts', 'sky.agedDwarf[k] = now === WHOLE ? 0 : 1;', ''],
  'undoes-a-hand': ['8', 'cyclical/suns-hookup.ts', 'if (how[k] !== WHOLE && sky.agedDwarf[k] !== 1) continue;', ''],
  'keeps-the-last-cycle': ['8', 'cyclical/suns-hookup.ts', '    livesNoMore(sky);\n    mine =', '    mine ='],
  'sparkle-writes-its-own': ['7', 'cyclical/sparkle-hookup.ts', 'yield* readingBook(sky, seed, fate)', "yield* writing(bookInput(sky.systems, field, seed, fate))", "import { readingBook } from './book-held';", "import { bookInput } from './book-held';\nimport { writing } from './book';"],
  'two-books': ['7', 'cyclical/book-held.ts', '    HELD.set(sky.systems, held);\n', ''],
};
if (process.argv.includes('--plants')) {
  const left = Object.keys(PLANTS);
  const next = () => {
    const name = left.shift();
    if (name === undefined) return;
    const run = spawn(process.execPath, [__filename], { env: { ...process.env, SUNS_PLANT: name } });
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
const plant = process.env.SUNS_PLANT;
const K = load(undefined, 'now', plant ? PLANTS[plant].slice(1) : null);
const B = K.at('cyclical/book');
const N = K.at('starfieldplus/sun-now');
const H = K.at('cyclical/book-held');
const { galaxiesOf } = require('./SUNS/galaxies.cjs');
let claims = 0;
const ok = (cond, what) => { assert.ok(cond, what); claims += 1; };
const on = (part) => !plant || PLANTS[plant][0] === part;
const all = galaxiesOf(K, [648, 37, 1259, 3703, 5536, 4314, 6147, 11677, 1783]);
const told = (book) => JSON.stringify([book.lines, ...[book.born, book.dies, book.mass, book.gas, book.late].map((a) => Array.from(a))]);
const at = (book, k, step) => ({ ...N.sunNow(book, k, step / B.STEPS) });

if (on('1')) {
  let middles = 0;
  for (const { patch, input, book } of all) {
    const before = told(book);
    input.suns.forEach((_, k) => {
      const [born, dies] = [book.born[k], book.dies[k]];
      if (born < 0) return;
      const swells = N.swellsFor(dies - born);
      if (dies - swells - born < 3) return;
      for (const u of [0, 0.3, 0.7, 0.999]) {
        const step = born + 2 + u * (dies - swells - born - 2);
        if (step < born + 2 || step > 1200) continue;
        const s = at(book, k, step);
        ok(s.state === 'shining' && s.size === 1 && s.red === 0 && s.light === 1 && s.reached === 1 && s.shell === -1 && s.flash === 0, `1: ${patch}: sun ${k} in its long middle is as it was dealt (${JSON.stringify(s)})`);
        middles += 1;
      }
    });
    ok(told(book) === before, `1: ${patch}: reading it writes nothing in the book`);
    const cooler = B.bookOf({ ...input, suns: input.suns.map((s, k) => ({ ...s, heat: ((k * 0.618) % 1) })), gas: (s) => input.gas(s) });
    ok(told(cooler) === before, `1: ${patch}: the heat a sun was dealt changes nothing in the book`);
  }
  // Born late, a sun is as blue as the first ones were at its age: its own years redden it, not its galaxy's.
  const { book } = all[0];
  const by = book.born.reduce((l, b, k) => (book.mass[k] < 500 ? [...l, [b, k]] : l), []).sort((a, b) => a[0] - b[0]);
  const [first, late] = [by[0], by[by.length - 1]];
  ok(late[0] - first[0] > 200 && [30, 90, 200].every((on) => Math.abs(at(book, first[1], first[0] + on).old - at(book, late[1], late[0] + on).old) < 1e-9), '1: a sun reddens with its own years');
  ok(N.heatNow(at(book, first[1], first[0] + 1), 0.9, 0.75) > 0.89 && Math.abs(N.heatNow(at(book, first[1], first[0] + 260), 0.9, 0.75) - 0.225) < 0.01, '1: from the heat it was dealt to a quarter of it, as old suns are drawn today');
  ok(middles > 3000, `1: enough suns looked at (${middles})`);
}
if (on('2')) {
  const { input, book } = all[0];
  const k = input.suns.findIndex((_, i) => book.born[i] > 0 && book.dies[i] < book.until - 60 && book.mass[i] < 8000);
  const [born, dies] = [book.born[k], book.dies[k]];
  ok(at(book, k, born - 1).state === 'unborn' && at(book, k, born + 1).light > 0 && at(book, k, dies + 1).state === 'ember' && at(book, k, dies + 1).shell >= 0, `2: sun ${k} is born, dies, and leaves an ember and a shell when the book says`);
  const later = { ...book, born: Int32Array.from(book.born), dies: Int32Array.from(book.dies) };
  later.born[k] = born + 200;
  later.dies[k] = dies + 200;
  for (let step = born - 5; step < born + 200; step += 5) ok(at(later, k, step).state === 'unborn' && at(later, k, step).light === 0, `2: born later in the book, its place is dark at step ${step}`);
  ok(at(later, k, born + 201).light > 0, '2: and lights then');
  const undying = { ...book, dies: Int32Array.from(book.dies), late: Int32Array.from(book.late) };
  undying.dies[k] = B.NEVER;
  for (let step = dies; step < 1200; step += 20) { const s = at(undying, k, step); ok(s.state === 'shining' && s.shell === -1 && s.size === 1, `2: its death taken out of the book, there is no ember and no shell at step ${step}`); }
  ok(at(book, 99999, 600).state === 'unborn', '2: a place the book does not know is not born');
}
if (on('3')) {
  for (const { patch, input, book } of all.slice(0, 3)) {
    const one = N.newSunNow();
    const steps = Array.from({ length: 90 }, (_, i) => book.from - 10 + i * 11.7);
    const forth = steps.map((step) => input.suns.map((_, k) => JSON.stringify(N.sunNow(book, k, step / B.STEPS, one))).join());
    for (let i = steps.length - 1; i >= 0; i -= 1) ok(input.suns.map((_, k) => input.suns.length - 1 - k).map((k) => JSON.stringify(N.sunNow(book, k, steps[i] / B.STEPS, one))).reverse().join() === forth[i], `3: ${patch}: the same backwards and in any order at step ${steps[i].toFixed(1)}`);
  }
}
const ORDER = ['unborn', 'shining', 'swelling', 'ember', 'gone'];
if (on('4')) {
  const lived = new Set();
  for (const { patch, input, book } of all) input.suns.forEach((_, k) => {
    if (book.born[k] < 0) return;
    let [last, age, reached, old] = [0, 0, 1, 0];
    const seen = new Set();
    for (let step = book.born[k] - 3; step <= 1200; step += Math.max(0.5, Math.min(12, Math.abs(book.dies[k] - step) / 6))) {
      const s = at(book, k, step);
      const o = ORDER.indexOf(s.state);
      ok(s.old >= old - 1e-12 && s.old <= 1, `4: ${patch}: sun ${k} grows no younger`);
      old = s.old;
      ok(o >= last && s.age >= age - 1e-12 && s.age <= 1 && s.reached >= reached - 1e-9, `4: ${patch}: sun ${k} only goes on in its life (${ORDER[last]} to ${s.state} at step ${step.toFixed(1)})`);
      [last, age, reached] = [o, s.age, s.reached];
      ok((s.state === 'unborn') === (step < book.born[k]) && (s.state === 'ember' || s.state === 'gone') === (book.mass[k] >= 500 && step >= book.dies[k]), `4: ${patch}: sun ${k} (${book.mass[k] / 1000}) is ${s.state} at step ${step.toFixed(1)}: born ${book.born[k]}, dies ${book.dies[k]}`);
      seen.add(s.state);
    }
    lived.add([...seen].join(' '));
  });
  ok(lived.has('unborn shining swelling ember') && lived.has('unborn shining swelling gone') && lived.has('unborn shining'), `4: the lives there are: ${[...lived].join(' | ')}`);
}
if (on('5')) {
  let [small, middling, great, fed] = [0, 0, 0, 0];
  for (const { patch, input, book } of all) input.suns.forEach((_, k) => {
    if (book.born[k] < 0) return;
    const end = at(book, k, 1200);
    if (book.mass[k] < 500) { ok(end.state === 'shining' && end.size === 1 && end.red === 0, `5: ${patch}: small sun ${k} (${book.mass[k] / 1000}) is still alight when the cycle ends`); small += 1; return; }
    if (book.dies[k] >= 1190) return;
    const [d, l] = [book.dies[k], book.late[k]];
    if (book.mass[k] >= 8000) { great += 1; ok(at(book, k, d - 0.01).size > 100 && at(book, k, d - 0.01).red === 1 && at(book, k, d + 0.001).flash > 0.99 && at(book, k, d + 2).flash === 0 && end.state === 'gone', `5: ${patch}: great sun ${k} swells, flashes and is gone`); return; }
    if (l < 1190) { fed += 1; ok(at(book, k, l - 0.01).state === 'ember' && at(book, k, l + 0.001).state === 'gone' && at(book, k, l + 0.001).flash > 0.99, `5: ${patch}: the ember of ${k}, fed by its partner, blows up at last`); return; }
    middling += 1;
    ok(end.state === 'ember' && end.light >= 0.35 && end.light <= 1 && end.size > 0.2 && end.size < 0.5, `5: ${patch}: middling sun ${k} ends as a small dim ember (${end.light.toFixed(2)})`);
    ok(at(book, k, d + 1).shell >= 0 && at(book, k, d + 61).shell === -1, `5: ${patch}: its shell stands three minutes`);
  });
  ok(small > 1500 && middling > 150 && great > 10 && fed >= 3, `5: enough of each: ${small} small, ${middling} middling, ${great} great, ${fed} fed`);
  ok(N.giantOf(B.lifeOf(1, 'true')) === 200, '5: a sun like ours swells to about where Earth goes round, 200 times its size');
}
if (on('6')) {
  let [grow, light, red] = [0, 0, 0];
  for (const { input, book } of all) input.suns.forEach((_, k) => {
    if (book.born[k] < 0) return;
    // Every 60th of a second at CYCLE 10, round its birth and its end: a step is half a second there.
    for (const round of [book.born[k], book.dies[k]]) {
      let was = null;
      for (let step = round - 24; step < Math.min(1200, round + 8); step += 1 / 30) {
        const s = at(book, k, step);
        if (was !== null && was.state !== 'gone' && s.state !== 'gone') {
          if (was.state !== 'unborn') grow = Math.max(grow, Math.abs(Math.log(s.size / was.size)));
          light = Math.max(light, Math.abs(s.light - was.light));
          red = Math.max(red, Math.abs(s.red - was.red));
        }
        was = s;
      }
    }
  });
  console.log(`the quickest anything changes in a 60th of a second at CYCLE 10: size by ${(100 * (Math.exp(grow) - 1)).toFixed(1)}%, light by ${(100 * light).toFixed(1)}%, colour by ${(100 * red).toFixed(1)}%`);
  ok(grow < 0.1, `6: no sun grows or shrinks at a stroke (${grow.toFixed(3)})`);
  ok(light < 0.04 && red < 0.2, `6: nor lights or reddens at one (${light.toFixed(3)}, ${red.toFixed(3)})`);
}
if (on('7')) {
  // A sky nobody has asked about yet, that counts how often its gas is read: once for each sun is one writing.
  const { sky: was, seed, fate } = all[0];
  let reads = 0;
  const field = { ...was.portrait.field, at: (...a) => { reads += 1; return was.portrait.field.at(...a); } };
  const sky = { systems: [...was.systems], portrait: { ...was.portrait, field } };
  const { making } = K.at('cyclical/sparkle-hookup');
  const [sparkle, suns] = [making(sky, seed, 420, fate), H.readingBook(sky, seed, fate)];
  let mine = null;
  for (let turn = 0; mine === null; turn += 1) {
    if (turn % 3 !== 1) sparkle['next']();
    if (reads > sky.systems.length) break;
    const step = suns['next']();
    if (step.done) mine = step.value;
  }
  ok(mine !== null && reads === sky.systems.length, `7: taking turns, the sparkle and the suns have one book written (${reads} readings of the gas for ${sky.systems.length} suns)`);
  const again = H.readingBook(sky, seed, fate)['next']();
  ok(again.done && again.value === mine, '7: who asks again is handed the very same book');
  ok(told(mine) === told(B.bookOf(H.bookInput(was.systems, was.portrait.field, seed, fate))), "7: and it is the rule's");
}
if (on('8')) {
  const { sky: was, seed, fate, book } = all[0];
  const { joinSuns } = K.at('cyclical/suns-hookup');
  const { DWARF, GONE, WHOLE } = K.at('starfieldplus/powers');
  const sky = { ...was, sb: { how: new Uint8Array(400) }, agedDwarf: new Uint8Array(400) };
  const joined = (step, how = fate) => joinSuns(sky, seed, how, step / B.STEPS, true);
  joined(700);
  ok(N.sunHere(sky, 0) === null && sky.agedDwarf.every((v) => v === 0), '8: switched off, no sun is touched');
  N.SUNS_LIVE.on = true;
  // One destroyed and one put out by a hand, before and after the book would have.
  const dead = [...book.dies.keys()].filter((k) => book.born[k] >= 0 && book.mass[k] >= 500 && book.dies[k] < 690);
  const [byHand, other] = [dead[0], [...book.dies.keys()].find((k) => book.mass[k] < 500 && book.born[k] >= 0 && book.born[k] < 600)];
  sky.sb.how[byHand] = GONE;
  sky.sb.how[other] = DWARF;
  joined(700);
  let [embers, gone] = [0, 0];
  for (const k of dead) {
    if (k === byHand) continue;
    const want = at(book, k, 700).state === 'gone' ? GONE : DWARF;
    ok(sky.sb.how[k] === want && sky.agedDwarf[k] === 1 && N.sunHere(sky, k) !== null, `8: sun ${k}, put out by the book, is marked so, and as nobody's hand`);
    if (want === GONE) gone += 1;
    else embers += 1;
  }
  ok(embers > 20 && gone > 0, `8: enough of them (${embers} embers, ${gone} gone)`);
  ok(sky.sb.how[byHand] === GONE && sky.agedDwarf[byHand] === 0 && N.sunHere(sky, byHand) === null && sky.sb.how[other] === DWARF && sky.agedDwarf[other] === 0, '8: what a hand did is let be');
  joined(book.from - 5);
  ok(dead.every((k) => k === byHand || (sky.sb.how[k] === WHOLE && sky.agedDwarf[k] === 0)), '8: going back in time gives them back');
  joined(700);
  joinSuns(sky, seed, { ...fate, tau: fate.tau * 1.5 }, 700 / B.STEPS);
  ok(N.sunHere(sky, dead[1]) === null, '8: another life for the galaxy, and the last one is not read while its book is written');
  joined(700);
  joined(700, { ...fate, ignite: Infinity });
  ok(N.sunHere(sky, dead[1]) === null, '8: a galaxy that never lights has no book');
  N.SUNS_LIVE.on = false;
}
console.log(`SUNS LIVE AND DIE: ${claims} claims held`);
