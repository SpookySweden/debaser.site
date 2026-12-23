/**
 * SUNS LIVE AND DIE, what needs no drawing (app/lib/backdrops/starfieldplus/sun-now.ts, cyclical/book.ts, cyclical/book-held.ts), on real galaxies:
 *   1. dealt is dealt: a sun in the long middle of its life is today's to the last bit; reading it writes nothing; and which heat a sun was
 *      dealt changes nothing in the book: neither when it is born, nor how great its crowd was, nor how it ends;
 *   2. it reads the book and nothing else: born later in the book, its place is dark till then; its death taken out, its ember and shell are gone;
 *   3. the same for everyone: in any order, backwards, and with one object used again and again;
 *   4. each lives its states in their order, at the book's own moments, and grows only older;
 *   5. each end is its own story, and the book's (`sun-fate.ts` END): the small ones never change; one like ours swells, draws back, swells again, pulses, lets a puff go at each
 *      pulse, and its bare heart lights what it let go of from the inside; one that fades has hardly a shell; one stripped never swells far; a great one swells past where Mars goes
 *      round and flashes; one of the greatest is laid bare, blue-hot, first; one that falls in goes with no flash; and an ember its partner fed flashes long after;
 *   6. nothing is done at a stroke but the flash;
 *   7. one book for both: the sparkle and the suns are handed the very same one, written once however they take turns;
 *   8. joined to a sky: a sun the book has put out is marked as the galaxy's age marks one, and given back as time goes back; what a hand did is let be;
 *      another cycle's book, or none, and the last one's dead are forgotten.
 *      a sun somebody's hand puts out, throws into a hole or takes apart AFTER the book has marked it is that hand's from then on; and all are the book's again once cleared;
 *   9. what is round it answers: a blast lights the worlds of the suns near it, the nearer the more, and it passes; a world is scorched as the skin comes nearer; what the skin has
 *      reached is swallowed for good; a sun that ended by itself is nobody's push (SECOND SUNS), and a scene kept is kept without it.
 *  10. a sun is born of something: its clump falls together before it lights (never in a galaxy still dark), and its dust is cleared soon after; and in its quiet life its face is fine,
 *      restless and dark at its rim, with no bands; the heavy ones' is smooth.
 *  11. a dying sun's shells, made a little a picture: with time standing, however you turned round one, once you stop it is as it is seen from there; after a jump in time what is shown
 *      is that time's at once; and no picture makes the whole of one.
 *  12. paused is paused: from the first picture its clock stands in, a quiet sun and a swollen one are the same picture to the last cell; and one come to while paused still gets its skin.
 * Plants (SUNS_PLANT=name, or --plants): each must fail at the claim named.
 * Run: node Temp/check-omega-suns-live.cjs [--plants]
 */
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const os = require('node:os');
const { load } = require('./SPARKLE/kit.cjs');
const NOW = 'starfieldplus/sun-now.ts';
const BOOK = 'cyclical/book.ts';
const ENDS = 'starfieldplus/draw-ends.ts';
const QUIET = 'starfieldplus/quiet.ts';
const SHELL = 'starfieldplus/shellnear.ts';
const GIANT = 'starfieldplus/giant.ts';
const PLANTS = {
  'every-sun-a-little-different': ['1', NOW, 'if (left >= swells) return out;', 'if (left >= swells) return Object.assign(out, { size: 1 + 0.01 * out.age });'],
  'heat-moves-a-birth': ['1', BOOK, 'ready[k] = whole((gas[k] + 80)', 'ready[k] = whole((gas[k] + 80) * (0.5 + s.heat)'],
  'grey-suns': ['1', NOW, 'smooth((weight - 0.5) / 0.4))', '0)'],
  'reddens-with-its-galaxy': ['1', NOW, 'smooth((f - born / STEPS) / SUN_NOW.ages)', 'smooth((f - book.from / STEPS) / SUN_NOW.ages)'],
  'dies-by-the-old-draw': ['2', NOW, 'const dies = book.dies[k];', 'const dies = born + 40 + ((k * 7919) % 400);'],
  'there-from-the-start': ['2', NOW, 'if (!(at >= born)) {', 'if (at < -9) {'],
  'its-own-memory': ['3', NOW, 'out.red = out.bare = out.old', 'out.red = out.old'],
  'swells-after-its-end': ['4', NOW, 'const left = dies - at;', 'const left = dies + 9 - at;'],
  'small-ones-die-too': ['4', NOW, 'if (end === END.outlives) return out;', '', 'const dies = book.dies[k];', 'const dies = Math.min(book.dies[k], born + 500);'],
  'a-blank-ember': ['5', NOW, 'cold: 0.4,', 'cold: 0,'],
  'no-late-end': ['5', NOW, 'late < NEVER && at >= late ? late : -1', '-1'],
  'one-story-for-all': ['5', NOW, 'const end = (book.end[k] ?? END.outlives) as End;', 'const end = (book.end[k] === END.outlives ? END.outlives : book.mass[k] >= 8000 ? END.blast : END.fades) as End;'],
  'never-draws-back': ['5', NOW, '[0.35, 0.5], [0.5, 0.52], [0.72, 0.93]', '[0.35, 0.78], [0.5, 0.82], [0.72, 0.93]'],
  'lit-from-outside': ['5', NOW, 'since, stands, end === END.fades ? 0.4 : 1, lit);', 'since, stands, end === END.fades ? 0.4 : 1, 1 - lit);'],
  'dark-ones-flash': ['5', NOW, 'end === END.blast || end === END.bare ? dies', 'great ? dies'],
  'gone-at-a-stroke': ['6', NOW, 'sheds: 5,', 'sheds: 0.001,'],
  'lit-at-a-stroke': ['6', NOW, 'rises: 2,', 'rises: 0.001,'],
  'marks-nobody-as-aged': ['8', 'cyclical/suns-hookup.ts', '    sky.agedDwarf[k] = now === WHOLE ? 0 : 1;\n  }', '  }'],
  'undoes-a-hand': ['8', 'cyclical/suns-hookup.ts', 'if (wrote[k] === HAND) continue;', ''],
  'forgets-a-later-hand': ['8', 'cyclical/suns-hookup.ts', '      wrote[k] = HAND;\n      sky.agedDwarf[k] = 0;', ''],
  'keeps-the-last-cycle': ['8', 'cyclical/suns-hookup.ts', '    livesNoMore(sky);\n    // (And those', '    // (And those'],
  'sparkle-writes-its-own': ['7', 'cyclical/sparkle-hookup.ts', 'yield* readingBook(sky, seed, fate)', 'yield* writing(bookInput(sky.systems, sky.portrait!.field as never, seed, fate))', "import { readingBook } from './book-held';", "import { bookInput } from './book-held';\nimport { writing } from './book';"],
  'two-books': ['7', 'cyclical/book-held.ts', '    HELD.set(sky.systems, held);\n', ''],
  'a-blast-seen-everywhere': ['9', ENDS, 'Math.min(1, near ** 2) *', '1 *'],
  'a-blast-for-ever': ['9', ENDS, 'Math.exp(-since / 9)', '1'],
  'lit-by-its-first-death': ['9', ENDS, 'book.end[j] === END.bare ? book.dies[j] : book.late[j];', 'book.end[j] === END.bare || book.dies[j] < 1200 ? book.dies[j] : book.late[j];'],
  'a-cool-skin': ['9', ENDS, 'smooth(0.28, 0.95, reach / Math.max(1e-6, away))', '0'],
  'gives-back-what-it-swallowed': ['9', NOW, 'out.reached = giant ** most;', 'out.reached = giant ** g;'],
  'lights-out-of-nothing': ['10', NOW, 'gathers: 14,', 'gathers: 0.001,'],
  'born-in-the-dark-ages': ['10', NOW, ' * smooth((at - book.from) / 2)', ''],
  'never-clears': ['10', NOW, 'Math.min(SUN_NOW.clears, 0.25 * life)', '900'],
  'a-striped-planet': ['10', QUIET, 'let v = 0.5;', 'let v = 0.5 + 0.5 * Math.sin(y * 14);', 'v = 0.5 + (clamp(v) - 0.5) * look.grain;', 'v = 0.5 + 0.5 * Math.sin(y * 14);'],
  'a-painted-face': ['10', QUIET, 'const beat = clock / lasts;', 'const beat = 3;'],
  'a-flat-plate': ['10', QUIET, '0.13 + 0.87 *', '1 + 0 *'],
  'an-old-side-of-it': ['11', SHELL, ' || of.made !== view.made', ''],
  'as-it-was-then': ['11', SHELL, 'if (much > 0.6 || (lit > 0.35 &&', 'if (much > 9 || (lit > 9 &&'],
  'all-at-once': ['11', SHELL, 'skins: 15, view: 24, sum: 14', 'skins: 900, view: 900, sum: 900'],
  'boils-on-while-paused': ['12', GIANT, ' || (skin.made > 1 && skin.beat === clock)', ''],
  'grain-goes-on-while-paused': ['12', QUIET, ' || (skin.made > 1 && skin.beat === clock)', ''],
  'an-end-is-a-push': ['9', 'cyclical/fated-live.ts', '(sky.sb.how[k] === DWARF || SUNS_LIVE.on)', '(sky.sb.how[k] === DWARF)'],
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
N.SUNS_LIVE.on = false; // (each part turns it on for itself)
const { END, yearsOf } = K.at('cyclical/sun-fate');
const { galaxiesOf } = require('./SUNS/galaxies.cjs');
let claims = 0;
const ok = (cond, what) => { assert.ok(cond, what); claims += 1; };
const on = (part) => !plant || PLANTS[plant][0] === part;
const all = galaxiesOf(K, [648, 37, 1259, 3703, 5536, 4314, 6147, 11677, 1783]);
const told = (book) => JSON.stringify([book.lines, ...[book.born, book.dies, book.mass, book.gas, book.late, book.end, book.metal, book.years, book.marks].map((a) => Array.from(a))]);
/** All there is to say of a sun (what lies in its list past the shells it has is an older answer's, and nobody reads it). */
const said = (s) => JSON.stringify({ ...s, puff: s.puff.slice(0, s.puffs) });
const at = (book, k, step) => ({ ...N.sunNow(book, k, step / B.STEPS) });

if (on('1')) {
  let middles = 0;
  for (const { patch, input, book } of all) {
    const before = told(book);
    input.suns.forEach((_, k) => {
      const [born, dies] = [book.born[k], book.dies[k]];
      if (born < 0) return;
      const swells = N.swellsFor(dies - born, book.mass[k] >= 8000);
      if (dies - swells - born < 3) return;
      for (const u of [0, 0.3, 0.7, 0.999]) {
        const step = born + 2 + u * (dies - swells - born - 2);
        if (step < born + 2 || step > 1200) continue;
        const s = at(book, k, step);
        ok(s.state === 'shining' && s.size === 1 && s.red === 0 && s.light === 1 && s.reached === 1 && s.shell === -1 && s.flash === 0 && s.puffs === 0 && s.bare === 0 && s.beat === 1 && s.dust === 0, `1: ${patch}: sun ${k} in its long middle is as it was dealt (${JSON.stringify(s)})`);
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
  const fresh = N.heatNow({ ...at(book, first[1], first[0] + 1), clears: 0 }, 0.9, 0.75);
  ok(fresh > 0.25 && Math.abs(N.heatNow(at(book, first[1], first[0] + 260), 0.9, 0.75) - 0.25 * fresh) < 0.01, '1: from its own heat to a quarter of it, as old suns are drawn today');
  const prime = at(book, first[1], first[0] + 3);
  const by_ = (weight, dealt) => N.heatNow({ ...prime, weight, old: 0, clears: 0 }, dealt, 0);
  ok([0, 0.4, 0.7, 1].every((h) => by_(1, h) > 0.28 && by_(1, h) < 0.38 && by_(1.2, h) < 0.4), '1: a sun of our own Sun\'s weight is a warm white, whatever heat it was dealt');
  ok([0, 0.5, 1].every((h) => by_(0.75, h) < by_(1, h) && by_(2, h) > 0.5 && by_(5, h) > 0.8 && by_(20, h) === 1), '1: the lighter are gold to orange, two Suns white, five and up blue');
  ok([0.1, 0.3, 0.5].every((m) => by_(m, 1) < 0.35 && by_(m, 1) > by_(m, 0) + 0.2), '1: the small ones differ, and none is whiter than ours');
  ok(middles > 3000, `1: enough suns looked at (${middles})`);
}
if (on('2')) {
  const { input, book } = all[0];
  const k = input.suns.findIndex((_, i) => book.born[i] > 0 && book.dies[i] < book.until - 60 && book.end[i] === END.ring);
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
    const forth = steps.map((step) => input.suns.map((_, k) => said(N.sunNow(book, k, step / B.STEPS, one))).join());
    for (let i = steps.length - 1; i >= 0; i -= 1) ok(input.suns.map((_, k) => input.suns.length - 1 - k).map((k) => said(N.sunNow(book, k, steps[i] / B.STEPS, one))).reverse().join() === forth[i], `3: ${patch}: the same backwards and in any order at step ${steps[i].toFixed(1)}`);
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
      ok((s.state === 'unborn') === (step < book.born[k]) && (book.end[k] === END.dark && step >= book.dies[k] && step < book.dies[k] + N.SUN_NOW.sheds) || (s.state === 'ember' || s.state === 'gone') === (book.end[k] !== END.outlives && step >= book.dies[k]), `4: ${patch}: sun ${k} (${book.mass[k] / 1000}) is ${s.state} at step ${step.toFixed(1)}: born ${book.born[k]}, dies ${book.dies[k]}`);
      seen.add(s.state);
    }
    lived.add([...seen].join(' '));
  });
  ok(lived.has('unborn shining swelling ember') && lived.has('unborn shining swelling gone') && lived.has('unborn shining'), `4: the lives there are: ${[...lived].join(' | ')}`);
}
if (on('5')) {
  const seen = Object.fromEntries(Object.keys(END).map((e) => [e, 0]));
  let fed = 0;
  for (const { patch, input, book } of all) input.suns.forEach((_, k) => {
    if (book.born[k] < 0) return;
    const [e, d, l, b] = [book.end[k], book.dies[k], book.late[k], book.born[k]];
    const last = at(book, k, 1200);
    const say = `5: ${patch}: sun ${k} (${(book.mass[k] / 1000).toFixed(2)})`;
    if (e === END.outlives) { ok(last.state === 'shining' && last.size === 1 && last.red === 0, `${say} is still alight when the cycle ends`); seen.outlives += 1; return; }
    if (d >= 1190 - 60) return;
    const great = book.mass[k] >= 8000, swells = N.swellsFor(d - b, great), full = N.giantOf(d - b, great), when = (u) => at(book, k, d - swells * (1 - u));
    if (e === END.blast || e === END.bare || e === END.dark) {
      ok(full > 300 && when(0.8).great, `${say} swells past where Mars goes round (${full.toFixed(0)} times)`);
      if (e === END.dark) ok(at(book, k, d + 1).flash === 0 && at(book, k, d + 1).size < when(0.95).size && at(book, k, d + 6).state === 'gone' && at(book, k, d + 2).light < 0.7, `${say} falls in, with no flash`);
      else ok(at(book, k, d + 0.001).flash > 0.99 && at(book, k, d + 3).flash === 0 && last.state === 'gone' && at(book, k, d + 1).fresh > 0.9 && at(book, k, d + 12).fresh === 0, `${say} flashes and is gone`);
      if (e === END.bare) ok(when(0.35).red > 0.9 && when(0.35).bare === 0 && when(0.7).bare === 1 && when(0.7).size < 0.05 * when(0.4).size && when(0.7).puffs === 1 && N.heatNow(when(0.7), 0.3, 0.75) > 0.95, `${say} throws its skin off first, and its heart is blue-hot`);
      if (e === END.blast) ok(when(0.9).size > 0.5 * full && when(0.9).red === 1 && when(0.9).bare === 0, `${say} is swollen and red till it goes`);
      seen[Object.keys(END).find((n) => END[n] === e)] += 1;
      return;
    }
    if (l < d + 2) return; // (Fed so soon that nothing else is seen of its end.)
    if (l < 1190) { fed += 1; ok(at(book, k, l - 0.01).state === 'ember' && at(book, k, l + 0.001).state === 'gone' && at(book, k, l + 0.001).flash > 0.99, `${say}: its ember, fed by its partner, blows up at last`); return; }
    ok(last.state === 'ember' && last.light >= 0.35 && last.light <= 1 && last.size > 0.2 && last.size < 0.5, `${say} ends as a small dim ember (${last.light.toFixed(2)})`);
    ok(at(book, k, d + 1).shell >= 0 && at(book, k, d + 61).shell === -1, `${say}: its shell stands three minutes`);
    const main = (s) => s.puff[s.puffs - 1];
    ok(main(at(book, k, d + 4)).lit < main(at(book, k, d + 14)).lit && main(at(book, k, d + 14)).lit < main(at(book, k, d + 30)).lit, `${say}: its heart's light goes out through it, from the inside`);
    ok(at(book, k, d + 12).bare === 1 && N.heatNow(at(book, k, d + 12), 0.3, 0.75) > 0.9, `${say}: its bare heart is the hottest thing there is`);
    if (e === END.fades) ok(main(at(book, k, d + 30)).much < 0.5 && main(at(book, k, d + 30)).lit < 0.3, `${say} has hardly a shell, hardly lit`);
    if (e === END.bared && full > 100) ok(when(0.65).reached <= full ** 0.57 && when(0.65).size > 1.5 * 1, `${say}, stripped, never swells far`);
    // (One that lives a minute has no time to grow so far.)
    if (e === END.ring && full > 100) {
      ok(when(0.27).size > 3 * when(0.4).size && when(0.72).size > 3 * when(0.4).size, `${say} swells, draws back, and swells again`);
      ok(when(0.768).size < when(0.725).size && when(0.768).beat > 1.1 && when(0.725).beat < 1.02, `${say} pulses: drawn together it is brighter`);
      ok(when(0.8).puffs === 0 && when(0.9).puffs === 1 && when(0.98).puffs === 2 && at(book, k, d + 2).puffs === 3 && at(book, k, d + 2).puff[0].run > at(book, k, d + 2).puff[2].run, `${say} lets a puff go at each pulse, the first the farthest out`);
    }
    seen[Object.keys(END).find((n) => END[n] === e)] += 1;
  });
  ok(seen.outlives > 1500 && seen.ring > 100 && seen.fades > 20 && seen.bared > 5 && seen.blast > 5 && fed >= 1, `5: enough of each: ${JSON.stringify(seen)}, ${fed} fed`);
  // The rare ones, by hand: one sun of a real galaxy given their weight.
  const { input } = all[0];
  const of = (mass, end, metal) => { const book = B.bookOf(input), k = book.born.findIndex((b) => b === book.from); Object.assign(book, { end: Uint8Array.from(book.end), mass: Int32Array.from(book.mass), dies: Int32Array.from(book.dies), late: new Int32Array(book.late.length).fill(B.NEVER) }); [book.end[k], book.mass[k], book.dies[k]] = [end, mass * 1000, book.born[k] + B.shownOf(yearsOf(mass, metal), true, 'true')]; return (step) => at(book, k, book.dies[k] + step); };
  const dark = of(50, END.dark, 0.0001), bare = of(60, END.bare, 0.02);
  ok([0, 0.5, 1, 2, 4, 8].every((s) => dark(s).flash === 0) && dark(-1).size > 100 && dark(1).size < dark(-1).size && dark(6).state === 'gone' && dark(6).puffs >= 1, '5: 50 Suns of clean gas fall in, with a faint red breath and no flash');
  ok(bare(-2).bare === 1 && bare(-2).size < 10 && bare(-13).red > 0.5 && bare(0.01).flash > 0.9, '5: 60 Suns of dusty gas are laid bare, then blow up');
  ok(N.giantOf(B.shownOf(yearsOf(1, 0.015), false, 'true')) === 200, '5: a sun like ours swells to about where Earth goes round, 200 times its size');
}
if (on('6')) {
  let [grow, light, red] = [0, 0, 0];
  for (const { input, book } of all) input.suns.forEach((_, k) => {
    if (book.born[k] < 0) return;
    // Every 60th of a second at CYCLE 10, round its birth and its end: a step is half a second there.
    for (const round of [book.born[k], book.dies[k], book.dies[k] - 20]) {
      let was = null;
      for (let step = round - 24; step < Math.min(1200, round + 8); step += 1 / 30) {
        const s = at(book, k, step);
        if (was !== null && was.state !== 'gone' && s.state !== 'gone') {
          if (was.state !== 'unborn') grow = Math.max(grow, Math.abs(Math.log((s.size + 1) / (was.size + 1))));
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
  const dead = [...book.dies.keys()].filter((k) => book.born[k] >= 0 && book.end[k] !== END.outlives && book.dies[k] < 690);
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
  // A hand later on: an ember thrown into a hole stays gone; one taken in the hand and given back is the book's again; CLEAR gives them all back, and the book marks them at once.
  const [thrown, held] = [dead.find((k) => k !== byHand && at(book, k, 700).state === 'ember'), dead.filter((k) => k !== byHand && at(book, k, 700).state === 'ember')[1]];
  sky.sb.how[thrown] = GONE;
  sky.sb.how[held] = GONE;
  joined(701);
  joined(702);
  ok(sky.sb.how[thrown] === GONE && sky.agedDwarf[thrown] === 0 && N.sunHere(sky, thrown) === null, '8: an ember a hand threw into a hole does not come back');
  Object.assign(sky.sb.how, { [held]: DWARF });
  sky.agedDwarf[held] = 1;
  joined(702);
  ok(N.sunHere(sky, held) !== null && sky.sb.how[held] === DWARF, '8: one taken up and given back is as the book has it');
  sky.sb.how.fill(WHOLE);
  sky.agedDwarf.fill(0);
  joined(702);
  ok(sky.sb.how[thrown] === DWARF && sky.agedDwarf[thrown] === 1, '8: cleared, all are the book\'s again, at the same step');
  sky.sb.how[byHand] = GONE;
  joinSuns(sky, seed, { ...fate, tau: fate.tau * 1.5 }, 700 / B.STEPS);
  ok(N.sunHere(sky, dead[1]) === null, '8: another life for the galaxy, and the last one is not read while its book is written');
  joined(700);
  joined(700, { ...fate, ignite: Infinity });
  ok(N.sunHere(sky, dead[1]) === null, '8: a galaxy that never lights has no book');
  N.SUNS_LIVE.on = false;
}
if (on('9')) {
  const { sky: was, book } = all[0];
  const GONE1 = 1;
  const D = K.at('starfieldplus/draw-ends'), { livesIn } = N;
  N.SUNS_LIVE.on = true;
  const j = was.systems.findIndex((_, k) => (book.end[k] === END.blast || book.end[k] === END.bare) && book.dies[k] < 1100);
  ok(j >= 0, '9: there is a blast in it');
  // Four empty places near it and far, in a sky with nothing else that ends.
  const only = { ...book, dies: Int32Array.from(book.dies, (d, k) => (k === j ? d : B.NEVER)), late: new Int32Array(book.late.length).fill(B.NEVER) };
  const s = was.systems[j], others = was.systems.map((_, k) => k).filter((k) => k !== j).slice(0, 4), far = [150, 300, 600, 2000];
  const systems = was.systems.map((q, k) => (others.includes(k) ? { ...q, x: s.x + far[others.indexOf(k)], y: s.y, z: s.z } : q));
  const sky = { systems, sb: { how: new Uint8Array(400) }, agedDwarf: new Uint8Array(400) };
  const lit = (k, step) => { livesIn(sky, only, (book.dies[j] + step) / B.STEPS); return D.blastOn(sky, k); };
  const on1 = others.map((k) => lit(k, 0.5));
  ok(on1[0] > 0.8 && on1[1] < 0.6 * on1[0] && on1[2] < 0.3 * on1[0] && on1[3] === 0, `9: a blast lights the worlds of the suns round it, the nearer the more (${on1.map((v) => v.toFixed(2))})`);
  ok(lit(others[0], -1) === 0 && lit(others[0], 9) < 0.5 && lit(others[0], 30) === 0 && lit(others[0], 9) > 0, '9: none before it, and it passes');
  { // (A fed ember's blast, long after its first death: it lights from its own moment. And what a hand did is no blast of the book's.)
    const q = was.systems.findIndex((_, i) => book.end[i] === END.ring), fedBook = { ...only, dies: Int32Array.from(only.dies, () => B.NEVER), late: Int32Array.from(only.late) };
    [fedBook.dies[q], fedBook.late[q]] = [500, 900];
    const near = systems.map((o, i) => (i === others[0] && i !== q ? { ...o, x: was.systems[q].x + 150, y: was.systems[q].y, z: was.systems[q].z } : o)), seer = others[0] === q ? others[1] : others[0];
    const sky2 = { ...sky, systems: near }, look = (step) => { livesIn(sky2, fedBook, step / B.STEPS); return D.blastOn(sky2, seer); };
    ok(look(501) === 0 && look(899) === 0 && look(900.5) > 0.5, '9: a fed ember lights them from its own blast, not from its first death');
    sky2.sb.how[q] = GONE1;
    ok(look(900.5) === 0, '9: one a hand has done away with lights nothing');
    sky2.sb.how[q] = 0;
    // A world its sun's skin has reached is no more, nor any once it has blown up.
    livesIn(sky2, only, (book.dies[j] - 0.2) / B.STEPS);
    const full = 52, reach = D.swallowsTo(systems[j], N.sunNow(only, j, (book.dies[j] - 0.2) / B.STEPS), full), two = { ...sky2, systems: near.map((o, i) => (i === j ? { ...o, planets: [{ a: reach * 0.9 }, { a: reach * 1.2 }] } : o)) };
    livesIn(two, only, (book.dies[j] - 0.2) / B.STEPS);
    ok(D.worldEnded(two, j, 0, full) && !D.worldEnded(two, j, 1, full), '9: a world its skin has reached is no more, the next one is');
    livesIn(two, only, (book.dies[j] + 1) / B.STEPS);
    ok(D.worldEnded(two, j, 1, full), '9: and none is once it has blown up');
  }
  ok(D.scorched(1, 5) === 0 && D.scorched(3, 5) > 0.2 && D.scorched(4.9, 5) > 0.95, '9: a world is scorched as the skin comes near');
  // (What a ring's first swelling reached stays swallowed while it draws back.)
  const k = book.end.findIndex((e, i) => e === END.ring && book.dies[i] < 1100 && book.dies[i] - book.born[i] > 60), swells = N.swellsFor(book.dies[k] - book.born[k]);
  const [out, back] = [0.27, 0.45].map((u) => at(book, k, book.dies[k] - swells * (1 - u)));
  ok(back.size < 0.4 * out.size && back.reached >= out.reached * 0.999, '9: what its skin has reached is swallowed for good');
  // SECOND SUNS: one that ended by itself, burnt out or blown up, is nobody's push.
  const F = K.at('cyclical/fated-live'), { DWARF, GONE } = K.at('starfieldplus/powers');
  ok(F.untouched !== undefined && [[0, false, true], [DWARF, true, true], [GONE, true, true], [DWARF, false, false], [GONE, false, false]].every(([how, aged, want]) => F.untouched({ systems, sb: { how: Uint8Array.of(how) }, time: () => 0, aged: () => aged }, 0) === want), '9: a sun that ended by itself is nobody\'s push; one a hand put out or blew up is');
  N.SUNS_LIVE.on = false;
}
if (on('10')) {
  let [seen, early] = [0, 0];
  for (const { book } of all) book.born.forEach((born, k) => {
    if (born < 0 || book.dies[k] - born < 50) return;
    if (born - 16 > book.from) {
      const g = [15, 10, 6, 3, 0.01].map((t) => at(book, k, born - t));
      ok(g[0].gathers === 0 && g.every((s, i) => s.state === 'unborn' && s.light === 0 && (i === 0 || s.gathers > g[i - 1].gathers)) && g[4].gathers > 0.99, `10: sun ${k}'s clump falls together before it lights (${g.map((s) => s.gathers.toFixed(2)).join(' ')})`);
      seen += 1;
    } else if (born > book.from) { ok(at(book, k, book.from - 0.5).gathers === 0, `10: sun ${k}: nothing gathers in a galaxy still dark`); early += 1; }
    const c = [0.01, 4, 8, 13].map((t) => at(book, k, born + t).clears);
    ok(c[0] > 0.99 && c[1] < c[0] && c[2] < c[1] && c[3] === 0, `10: sun ${k} clears its dust away (${c.map((v) => v.toFixed(2)).join(' ')})`);
  });
  ok(seen > 200 && early > 5, `10: enough births looked at (${seen}, ${early})`);
  // Its face, drawn: a ball of 60 cells on a dark ground, in greys.
  const Q = K.at('starfieldplus/quiet'), [W, R] = [128, 60];
  const inks = Uint32Array.from({ length: Q.TONES }, (_, n) => (0xff000000 | (n * 20 + 10) * 0x010101) >>> 0);
  const face = (weight, clock, seed = 5) => { const px = new Uint32Array(W * W); Q.drawQuiet(px, W, W, W / 2, W / 2, R, 8, { ...Q.quietLook(seed, weight), often: 0 }, inks, clock, 1, true); return Float64Array.from(px, (c) => c & 255); };
  const fresh = (weight, clock) => face(weight, clock, 1000 + Math.round(clock * 10) * 7); // (a skin of its own for each)
  const mean = (px, want) => { let [sum, n] = [0, 0]; for (let y = 0; y < W; y += 1) for (let x = 0; x < W; x += 1) if (want((x + 0.5 - W / 2) / R, (y + 0.5 - W / 2) / R)) { sum += px[y * W + x]; n += 1; } return sum / n; };
  for (const clock of [40, 333]) {
    const px = fresh(1, clock), middle = mean(px, (u, v) => u * u + v * v < 0.1), rim = mean(px, (u, v) => u * u + v * v > 0.9 && u * u + v * v < 0.98);
    ok(rim < 0.6 * middle && rim > 0.1 * middle, `10: its rim is darker than its middle, and still shines (${rim.toFixed(0)} against ${middle.toFixed(0)})`);
    // (Bands are strips alike along their length: what is left of each strip, once its fine grain is averaged out.)
    const strips = Array.from({ length: 12 }, (_, n) => mean(px, (u, v) => Math.abs(u) < 0.4 && v >= -0.42 + n * 0.07 && v < -0.35 + n * 0.07));
    const bow = strips.map((s, n) => (n === 0 || n === 11 ? 0 : Math.abs(s - (strips[n - 1] + strips[n + 1]) / 2)));
    ok(Math.max(...bow) < 0.07 * middle, `10: no bands (${(Math.max(...bow) / middle).toFixed(3)})`);
    let edges = 0, cells = 0;
    for (let y = 44; y < 84; y += 1) for (let x = 44; x < 84; x += 1) { cells += 1; if (Math.abs(px[y * W + x] - px[y * W + x + 4]) >= 20) edges += 1; }
    ok(edges > 0.25 * cells, `10: its face is finely grained (${(edges / cells).toFixed(2)} of it differs four cells on)`);
  }
  // Restless: the same sun a dozen seconds on; the same moment, the same face. (Two suns of one number: the kept skins are cleared by five others between.)
  const clear = () => { for (let k = 0; k < 7; k += 1) face(1, 1, 9000 + k); };
  const [one] = [face(1, 100)]; clear();
  const two = face(1, 100); clear();
  const later = face(1, 100 + (2 * Math.PI) / 0.004); // (once round: turned just as it was)
  ok(one.every((c, i) => c === two[i]), '10: the same moment, the same face');
  const moved = mean(Float64Array.from(one, (c, i) => (Math.abs(c - later[i]) >= 20 ? 1 : 0)), (u, v) => u * u + v * v < 0.4);
  ok(moved > 0.3, `10: and once round its grain is another (${moved.toFixed(2)})`);
  const heavy = face(8, 100, 77), great = mean(heavy.map((c, i) => (Math.abs(c - (heavy[i + 4] ?? 0)) >= 20 ? 1 : 0)), (u, v) => u * u + v * v < 0.2);
  ok(great < 0.2 && Q.quietLook(1, 8).often === 0 && Q.quietLook(1, 0.3).often > Q.quietLook(1, 1).often, `10: a heavy one is smooth and has no spots (${great.toFixed(2)}); the light ones have the most`);
}
if (on('11')) {
  const Sh = K.at('starfieldplus/shellnear'), [W, H2] = [200, 160], GROUND = 0xff241418;
  const ways = (a) => ({ rx: Math.cos(a), ry: 0, rz: -Math.sin(a), ux: -0.36 * Math.sin(a), uy: 0.933, uz: -0.36 * Math.cos(a), fx: Math.sin(a) * 0.933, fy: 0.36, fz: Math.cos(a) * 0.933 });
  const form = { seed: 91, kind: 'ring', axis: [0.3, 0.9, 0.316], waist: 0.5, uneven: 0.4 }, outs = [{ wide: 60, lit: 0.9, age: 0.4, much: 0.9 }, { wide: 38, lit: 0.6, age: 0.2, much: 0.5 }];
  const pic = (id, a, list = outs, still = false) => { const px = new Uint32Array(W * H2).fill(GROUND); Sh.shellsMayBeMade(); Sh.drawShells(px, W, H2, 100, 80, 1, id, id, form, list, ways(a), GROUND, 0, still); return px; };
  const apart = (p, q) => p.reduce((n, c, i) => n + (c === q[i] ? 0 : 1), 0) / p.reduce((n, c) => n + (c === GROUND ? 0 : 1), 1);
  let worst = 0;
  for (let k = 0; k < 90; k += 1) pic(1, 0);
  let a = 0;
  for (let turn = 10; turn < 76; turn += 1) { // (Every stop there can be: the two makings go by beats of their own, and only some stops fall between them.)
    for (let k = 0; k < turn; k += 1) pic(1, (a += 0.031 + 0.004 * (turn % 5)));
    for (let k = 0; k < 72; k += 1) pic(1, a); // (Little over a second: a view, and the plate made from it, dissolved in.)
    worst = Math.max(worst, apart(pic(1, a), pic(2, a, outs, true)));
  }
  ok(worst < 0.04, `11: with time standing it is seen from where you stand, however you turned (at most ${(100 * worst).toFixed(1)}% of its cells another)`);
  // A jump in time: from dust in the red of the old sun to all of it lit.
  const [dim, lit] = [[{ ...outs[0], lit: 0.02 }, { ...outs[1], lit: 0 }], outs];
  for (let k = 0; k < 90; k += 1) pic(3, 1, dim);
  const at1 = pic(3, 1, lit), whole = pic(4, 1, lit, true), was = pic(4, 1, dim, true);
  const blue = (px) => px.reduce((n, c) => n + (((c >>> 16) & 255) > (c & 255) + 20 ? 1 : 0), 0);
  ok(blue(whole) > 500 && blue(was) < 0.1 * blue(whole) && blue(at1) > 0.7 * blue(whole), `11: after a jump in time it is that time's in the very next picture (${blue(at1)} blue cells of ${blue(whole)}, ${blue(was)} before)`);
  // No picture makes the whole of one: the full one is there only after some dozens.
  let took = 0;
  while (took < 400 && !Sh.shellMade(5)) { Sh.shellsMayBeMade(); Sh.shellSoon(5, form, ways(0)); took += 1; }
  ok(took > 24 && took < 120, `11: one is made over many pictures, ahead of its time (${took})`);
}
if (on('12')) {
  const [Q, G] = [K.at('starfieldplus/quiet'), K.at('starfieldplus/giant')], W = 160, inks = Uint32Array.from({ length: 12 }, (_, n) => (0xff000000 | (n * 20 + 10) * 0x010101) >>> 0);
  const draws = {
    'a quiet sun': (seed, clock) => { const px = new Uint32Array(W * W); Q.drawQuiet(px, W, W, W / 2, W / 2, 60, 8, { ...Q.quietLook(seed, 1), often: 1 }, inks, clock, 1); return px; },
    'a swollen one': (seed, clock) => { const px = new Uint32Array(W * W); G.drawGiant(px, W, W, W / 2, W / 2, 60, { seed, cells: 20, uneven: 0.2, dust: 0, toward: 0, drawn: 0 }, inks, clock, clock * 0.02, 1); return px; },
  };
  const apart = (p, q) => p.reduce((n, c, i) => n + (c === q[i] ? 0 : 1), 0);
  for (const [say, draw] of Object.entries(draws)) for (const ran of [97, 110, 123]) {
    let clock = 50;
    for (let k = 0; k < ran; k += 1) draw(300 + ran, (clock += 1 / 60));
    const paused = draw(300 + ran, clock);
    let most = 0;
    for (let k = 0; k < 100; k += 1) most = Math.max(most, apart(paused, draw(300 + ran, clock)));
    ok(most === 0, `12: ${say}, paused, stands from the first picture (${most} cells change)`);
    let next = 0;
    for (let k = 0; k < 60; k += 1) next = apart(paused, draw(300 + ran, (clock += 1 / 60)));
    ok(next > 100, `12: ${say} goes on when time does (${next})`);
    const come = draw(900 + ran, 80);
    let after = come;
    for (let k = 0; k < 120; k += 1) after = draw(900 + ran, 80);
    ok(apart(come, after) > 100, `12: ${say} come to while paused still gets its skin (${apart(come, after)})`);
  }
}
console.log(`SUNS LIVE AND DIE: ${claims} claims held`);
