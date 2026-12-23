/**
 * GAS IS SPENT (app/lib/backdrops/cyclical/purse.ts), held on ten real galaxies of cycle 420 (five spirals, two giants, three dwarfs: `Temp/GAS/kit.cjs`):
 *   1. a galaxy's purse is the whole, no more and no less, at every step of the cycle, and nothing in it is ever under nought;
 *   2. it keeps to the red glow's curve: no more has lit than was drawn together, what the meters say is left to burn is there to burn, and what has burnt
 *      out is never more than they say has burnt; and the web's own POTENTIAL of a galaxy with the same fate is there in its purse;
 *   3. every death gives back: its part of SUNS goes into an ember, ash and what is thrown clear, all of it; with no deaths there is no ash and no dust anywhere;
 *   4. dust comes with the first deaths, and over a minute, not at once;
 *   5. the map holds the gas the purse says, bubbles and all; and where the most suns were made the least is left;
 *   6. a crowd blows a hole round it within a minute, with more gas in its rim than there was, and it fills again;
 *   7. nothing jumps from one step to the next, at any place;
 *   8. the same forwards and backwards; before its first light all is gas; once a hole has it there is none to see; one that never lights stays gas.
 * `--plants`: each fault of the list is put in and must be caught, at the claim it is about.
 */
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { kit, PATCHES } = require('./GAS/kit.cjs');

const PURSE = 'cyclical/purse.ts';
const PLANTS = {
  'a-little-lost': [1, PURSE, 'out.suns = lit - embers - ash - lost;', 'out.suns = lit - embers - ash;'],
  'off-the-curve': [2, PURSE, 'Math.min(drawn * (1 - PURSE.heart), litBy(f * STEPS) * part)', 'litBy(f * STEPS) * part'],
  'burnt-out-at-once': [1, PURSE, 'at: book.dies[k], ember, ash: 1 - ember, lost: 0 }', 'at: book.born[k], ember, ash: 1 - ember, lost: 0 }', 'mass < LATE.least || book.dies[k] >= STEPS', 'mass < 0'],
  'gives-nothing-back': [3, PURSE, 'ember, ash: 1 - ember, lost: 0 }', 'ember, ash: 0, lost: 0 }'],
  'dust-with-no-deaths': [3, PURSE, 'if (!(p.ash > 0)) return 0;', 'if (!(p.ash > 0)) return p.suns;'],
  'dust-at-once': [4, PURSE, 'smooth((f * STEPS - end.at) / PURSE.dust)', '1'],
  'used-alike-everywhere': [5, PURSE, 'SPENT.even + used(x, z, s) / middling', '1'],
  'used-as-it-comes': [5, PURSE, 'const hard = hardAt(step) + (hardAt(step + 1) - hardAt(step)) * (s - step);', 'const hard = 1;'],
  'bubbles-that-eat': [6, PURSE, 'deep * (1 - q2) * Math.exp(-q2)', 'deep * Math.exp(-q2 / 3)'],
  'no-bubbles': [6, PURSE, 'for (const b of bubblesNear(x, z)) {', 'for (const b of bubblesNear(x, z).slice(0, 0)) {'],
  'never-filled': [6, PURSE, 'if (age <= 0 || age >= b.opens + SPENT.fills) continue;', 'if (age <= 0) continue;', ' * (1 - smooth((age - b.opens) / SPENT.fills))', ''],
  'by-a-hair': [6, PURSE, 'smooth((crowd - RULE.thick) / (RULE.thick / 4))', 'smooth((crowd - RULE.thick) / RULE.thick + 0.5)'],
  'open-at-once': [7, PURSE, 'const open = Math.sqrt(Math.min(1, age / b.opens));', 'const open = 1;'],
  'dry-before-it-is-taken': [5, PURSE, 'if (share <= 0 && s > 0) {', 'if (share < 0) {'],
  'odd-moments': [8, PURSE, 'const f = clamp(when); // (An odd', 'const f = when; // (An odd'],
  'taken-and-still-there': [8, PURSE, 'if (f >= fate.swallow) {', 'if (f > fate.swallow + 0.01) {'],
  'lit-that-never-lights': [8, PURSE, 'fate.ignite) / tau) : 0);', 'fate.ignite) / tau) : 1);'],
};
if (process.argv.includes('--plants')) {
  let bad = 0;
  for (const [name, [claim]] of Object.entries(PLANTS)) {
    const run = spawnSync(process.execPath, [__filename], { encoding: 'utf8', env: { ...process.env, PURSE_PLANT: name } });
    const said = (run.stderr.match(/AssertionError[^\n]*?: (\d+: [^\n]*)/) ?? [])[1] ?? '';
    const caught = run.status !== 0 && said.startsWith(`${claim}: `);
    if (!caught) bad += 1;
    console.log(`${caught ? 'caught' : 'MISSED'} ${name}: ${said.slice(0, 170) || run.stderr.slice(0, 300) || 'no claim failed'}`);
  }
  process.exit(bad === 0 ? 0 : 1);
}
const plant = PLANTS[process.env.PURSE_PLANT];
const K = kit(plant === undefined ? null : plant.slice(1));
const { G, F, B, R } = K;
const STEPS = B.STEPS;
const galaxies = PATCHES.map((patch) => K.galaxyOf(patch));
const KEYS = ['gas', 'ash', 'suns', 'embers', 'heart', 'lost'];
const sum = (p) => KEYS.reduce((n, k) => n + p[k], 0);
const name = (g) => `${g.kind} ${g.patch}`;
let passed = 0;
const claim = (what, fn) => { fn(); passed += 1; console.log(`  ok  ${what}`); };
assert.equal(galaxies.map((g) => g.kind[0]).join(''), 'sssssggddd', '0: the ten galaxies are the kinds they were');

claim('a purse is the whole at every step, and nothing in it is under nought', () => {
  for (const g of galaxies) for (let s = 0; s <= STEPS; s += 0.5) {
    const p = g.purse.at(s / STEPS);
    assert.ok(Math.abs(sum(p) - 1) < 1e-12, `1: ${name(g)}, minute ${(s / 20).toFixed(2)}: it adds up to ${(sum(p) * 100).toFixed(4)}%`);
    for (const k of KEYS) assert.ok(p[k] >= -1e-12, `1: ${name(g)}, minute ${(s / 20).toFixed(2)}: ${k} is ${p[k]}`);
  }
});
claim('it keeps to the red glow\'s curve, and what the web says a galaxy has left is in its purse', () => {
  for (const g of galaxies) for (let s = Math.ceil(g.fate.ignite * STEPS); s < Math.min(1, g.fate.swallow) * STEPS; s += 1) {
    const f = s / STEPS;
    const x = (Math.min(f, K.at('cyclical/cycle').STILL_FROM) - g.fate.ignite) / g.fate.tau;
    const p = g.purse.at(f);
    const left = F.leftAt(x);
    assert.ok(p.gas >= F.gasAt(x) - 1e-9, `2: ${name(g)}, minute ${(s / 20).toFixed(2)}: more has lit than was drawn together (${p.gas.toFixed(4)} of gas, ${F.gasAt(x).toFixed(4)} by the curve)`);
    // (Within one listed sun's part: since suns of clean gas are spent sooner, the first to go of a small galaxy's 144 goes a moment before the curve has it.)
    assert.ok(p.gas + p.suns >= left - 0.005 - 1 / g.book.born.length, `2: ${name(g)}, minute ${(s / 20).toFixed(2)}: ${(left * 100).toFixed(1)}% is left to burn, and only ${((p.gas + p.suns) * 100).toFixed(1)}% is there to burn it`);
    assert.ok(p.embers + p.ash + p.lost <= 1 - left + 0.005 + 1 / g.book.born.length, `2: ${name(g)}, minute ${(s / 20).toFixed(2)}: ${((p.embers + p.ash + p.lost) * 100).toFixed(1)}% is burnt out, of ${((1 - left) * 100).toFixed(1)}% burnt`);
  }
  // (Four of the web's own dots, each as a galaxy of its fate: what the rails, whence ENTROPY and POTENTIAL, say it has left.)
  const dots = [...K.cycle.ignite.keys()].filter((i) => K.cycle.ignite[i] < 0.4 && K.cycle.swallow[i] > K.cycle.ignite[i] + 0.2).filter((i, n, all) => n % Math.ceil(all.length / 4) === 0);
  assert.ok(dots.length >= 3, '2: dots to ask');
  for (const i of dots) {
    const g = K.galaxyOf(PATCHES[0], { fate: { ignite: K.cycle.ignite[i], tau: K.cycle.tau[i], swallow: K.cycle.swallow[i] } });
    for (let m = Math.ceil(g.fate.ignite * 60); m < Math.min(60, g.fate.swallow * 60 - 3); m += 1) {
      const says = R.stateAt(K.cycle, m / 60).potential[i];
      const p = g.purse.at(m / 60);
      assert.ok(p.gas + p.suns >= says - 0.01 && p.embers + p.ash + p.lost <= 1 - says + 0.01, `2: dot ${i}, minute ${m}: the web says ${(says * 100).toFixed(1)}% is left, its purse has ${((p.gas + p.suns) * 100).toFixed(1)}% that can burn and ${((p.embers + p.ash + p.lost) * 100).toFixed(1)}% burnt out`);
    }
  }
});
claim('every death gives back all of its part; with no deaths, no ash and no dust anywhere', () => {
  for (const g of galaxies) {
    const made = g.book.born.filter((b) => b >= 0).length;
    // (Its part: of all that is drawn together by the end of the story, one sun's.)
    const part = ((1 - F.gasAt((g.book.until / STEPS - g.fate.ignite) / g.fate.tau)) * (1 - G.PURSE.heart)) / made;
    const at = [...g.book.dies].map((d, k) => [d, k]).filter(([d, k]) => g.book.born[k] >= 0 && g.book.mass[k] >= 500 && d + 1 < Math.min(STEPS, g.fate.swallow * STEPS)); // (asked half a step after the last of them, and still before the hole has it)
    assert.ok(at.length > 5, `3: ${name(g)} has deaths (${at.length})`);
    let [embers, back] = [0, 0];
    const last = Math.max(...at.map(([d]) => d));
    for (const [, k] of at) {
      const mass = g.book.mass[k] / 1000;
      const ember = g.book.end[k] === 6 ? 1 : mass >= B.HEAVY || g.book.late[k] <= last ? 0 : Math.min(1, B.emberOf(mass) / mass);
      embers += ember * part;
      back += (1 - ember) * part;
    }
    const p = g.purse.at((last + 0.5) / STEPS);
    assert.ok(Math.abs(p.embers - embers) < 1e-9 && Math.abs(p.ash + p.lost - back) < 1e-9, `3: ${name(g)}: ${at.length} dead left ${(p.embers * 100).toFixed(3)}% in embers and gave back ${((p.ash + p.lost) * 100).toFixed(3)}%; by their masses ${(embers * 100).toFixed(3)}% and ${(back * 100).toFixed(3)}%`);
  }
  const none = K.galaxyOf(PATCHES[0], { mass: 0.65 });
  assert.ok(none.book.lines.some((l) => l.what === 'BORN') && !none.book.lines.some((l) => l.what === 'SHELL' || l.what === 'BLAST'), '3: a galaxy of small suns only: many born, none dead');
  for (let s = 0; s <= STEPS; s += 10) {
    const dust = Math.max(...none.suns.slice(0, 40).map((q) => none.spent.at(q.x, q.z, s / STEPS).dust));
    assert.ok(none.purse.at(s / STEPS).ash === 0 && dust === 0, `3: no sun has died, and at minute ${s / 20} there is dust (${dust})`);
  }
});
claim('dust comes with the first deaths, over a minute', () => {
  for (const g of galaxies) {
    const first = Math.min(...[...g.book.dies].filter((d, k) => g.book.born[k] >= 0 && g.book.mass[k] >= 500));
    if (!(first < Math.min(g.fate.swallow, 1) * STEPS - 40)) continue;
    assert.equal(g.purse.dusty((first - 0.5) / STEPS), 0, `4: ${name(g)}: none till a sun has died`);
    const second = [...g.book.dies].filter((d, k) => g.book.born[k] >= 0 && g.book.mass[k] >= 500 && d > first && d < first + 10).length;
    const [soon, later] = [g.purse.dusty((first + 2) / STEPS), g.purse.dusty((first + 20) / STEPS)];
    assert.ok(later > 0 && soon < 0.25 * later + 1e-9, `4: ${name(g)}: it is there at once (${soon.toFixed(4)} two steps after the first death, ${later.toFixed(4)} a minute after; ${second} more died in between)`);
  }
});
claim('a crowd blows a hole, its rim is thicker than it was, and it fills again', () => {
  // (In a galaxy they stand too thick to judge one: here twelve suns far apart, in gas alike everywhere, as thick as `gas`; the bubbles' part alone.)
  {
    const deep = (gas) => {
      const suns = [{ x: 0, y: 0, z: 0, mass: 0.7, heat: 0.4 }];
      const fate = { ignite: 0.3, tau: 0.05, swallow: Infinity };
      const book = B.bookOf({ seed: 5, suns, gas: () => gas, from: fate.ignite, tau: fate.tau, until: 0.85, lives: 'true' });
      const spent = G.spentOf(book, suns, G.purseOf(book, fate, 'spiral'), { radius: 3200, at: (x, y, z, o = {}) => Object.assign(o, { stars: 0, gas, dust: 0, young: 0, arm: 0 }) });
      return 1 - spent.blown(0, 0, (book.lines[0].at + B.RULE.delay) / STEPS);
    };
    for (let c = 110; c < 160; c += 1) assert.ok(deep((c + 1) / 1000) - deep(c / 1000) < 0.08, `6: a crowd of ${c} makes a hole ${deep(c / 1000).toFixed(2)} deep, one of ${c + 1} one ${deep((c + 1) / 1000).toFixed(2)} deep`);
  }
  for (const gas of [0.15, 0.3, 0.6]) {
    const suns = Array.from({ length: 12 }, (_, k) => ({ x: ((k % 4) - 1.5) * 1500, y: 0, z: (Math.floor(k / 4) - 1) * 1500, mass: 0.7 + k * 0.01, heat: 0.4 }));
    const young = { radius: 3200, at: (x, y, z, o = {}) => Object.assign(o, { stars: 0, gas: Math.hypot(x, z) < 3600 ? gas : 0, dust: 0, young: 0, arm: 0 }) };
    const fate = { ignite: 0.3, tau: 0.05, swallow: Infinity };
    const book = B.bookOf({ seed: 5, suns, gas: () => gas, from: fate.ignite, tau: fate.tau, until: 0.85, lives: 'true' });
    const spent = G.spentOf(book, suns, G.purseOf(book, fate, 'spiral'), young);
    for (const line of book.lines.filter((l) => l.what === 'BORN')) {
      const at = suns[line.place];
      const wide = G.SPENT.small + (G.SPENT.more * line.crowd) / 1000;
      const ring = (r, step) => [0, 1, 2, 3, 4, 5, 6, 7].reduce((n, a) => n + spent.blown(at.x + r * Math.cos((a * Math.PI) / 4), at.z + r * Math.sin((a * Math.PI) / 4), step / STEPS), 0) / 8;
      const against = (r, step) => ring(r, step) / ring(wide * 2.7, step);
      const [open, full] = [line.at + B.RULE.delay, line.at + B.RULE.delay + G.SPENT.fills + 1];
      const said = `6: a crowd born in gas of ${gas} at step ${line.at}`;
      assert.ok(against(0, line.at - 1) > 0.95, `${said}: there was a hole before it (${against(0, line.at - 1).toFixed(2)})`);
      assert.ok(against(0, open) < 0.45 && against(wide * 0.3, open) < 0.6, `${said}: a minute later its middle still holds ${against(0, open).toFixed(2)} of what is round it`);
      assert.ok(against(wide * 1.45, open) > 1.05, `${said}: its rim holds ${against(wide * 1.45, open).toFixed(3)} of what is farther out`);
      assert.ok(against(0, full) > 0.999, `${said}: it does not fill again (${against(0, open).toFixed(2)} open, ${against(0, full).toFixed(2)} after)`);
    }
  }
});
/** The map's places on a sheet finer than the purse's own. */
const sheet = (g, wide = 64) => {
  const out = [];
  for (let i = 0; i < wide; i += 1) for (let j = 0; j < wide; j += 1) {
    const [x, z] = [((i + 0.37) / wide) * 2 * g.spent.reach - g.spent.reach, ((j + 0.37) / wide) * 2 * g.spent.reach - g.spent.reach];
    const { gas } = g.young.at(x, 0, z);
    if (gas > 0) out.push({ x, z, gas });
  }
  return out;
};
claim('the map holds what the purse says, and the least is left where the most suns were made', () => {
  for (const g of galaxies) {
    const all = sheet(g);
    const whole = all.reduce((n, p) => n + p.gas, 0);
    for (const m of [0.5, 1.5, 3, 5, 8, 12]) {
      const f = g.fate.ignite + m / 60;
      if (f >= g.fate.swallow) continue;
      const now = all.reduce((n, p) => n + g.spent.cold(p.x, 0, p.z, f), 0) / whole;
      const said = g.purse.seen(f);
      assert.ok(Math.abs(now - said) < 0.035, `5: ${name(g)}, ${m} minutes on: the map holds ${(now * 100).toFixed(1)}% of its gas, the purse says ${(said * 100).toFixed(1)}%`);
    }
    // (And to the very moment a hole takes it: the last step is asked near its end.)
    if (g.fate.swallow < 1) for (const before of [0.9, 0.3, 0.02]) {
      const f = g.fate.swallow - before / STEPS;
      const now = all.reduce((n, p) => n + g.spent.cold(p.x, 0, p.z, f), 0) / whole;
      assert.ok(Math.abs(now - g.purse.seen(f)) < 0.035 && now > 0.5 * g.purse.seen(f), `5: ${name(g)}, ${before} of a step before it is taken: the map holds ${(now * 100).toFixed(1)}% of its gas, the purse says ${(g.purse.seen(f) * 100).toFixed(1)}%`);
    }
    const f = g.fate.ignite + 5 / 60;
    const crowded = all.map((p) => ({ ...p, n: g.suns.filter((s, k) => g.book.born[k] >= 0 && g.book.born[k] < f * STEPS && Math.hypot(s.x - p.x, s.z - p.z) < G.SPENT.reach).length, left: g.spent.at(p.x, p.z, f).gas })).sort((a, b) => a.n - b.n);
    const of = (list) => list.reduce((n, p) => n + p.left, 0) / list.length;
    const [few, many] = [of(crowded.slice(0, crowded.length >> 2)), of(crowded.slice(-(crowded.length >> 2)))];
    assert.ok(many < few * 0.8, `5: ${name(g)}: where the most suns were made ${(many * 100).toFixed(0)}% is left, where the fewest ${(few * 100).toFixed(0)}%`);
  }
});
// (A step is three seconds of a 60 minute cycle: some thirty pictures at CYCLE 10.)
claim('nothing jumps from one step to the next', () => {
  for (const g of galaxies) {
    const places = g.suns.filter((s, k) => k % 11 === 0).map((s) => [s.x, s.z]).concat(sheet(g, 7).map((p) => [p.x, p.z]));
    for (const [x, z] of places) {
      let was = null;
      for (let s = Math.floor(g.fate.ignite * STEPS) - 3; s < Math.min(0.85, g.fate.swallow) * STEPS - 1; s += 1) {
        const now = g.spent.at(x, z, s / STEPS);
        if (was !== null) assert.ok(Math.abs(now.gas - was[0]) < 0.4 && Math.abs(now.dust - was[1]) < 0.4, `7: ${name(g)}, minute ${(s / 20).toFixed(2)}: ${was[0].toFixed(3)} to ${now.gas.toFixed(3)} of the gas in one step, ${was[1].toFixed(3)} to ${now.dust.toFixed(3)} of the dust`);
        was = [now.gas, now.dust];
      }
    }
  }
});
claim('the same backwards; all gas before its first light; none to see once it is taken; one that never lights stays gas', () => {
  for (const g of galaxies.slice(0, 7)) {
    const steps = Array.from({ length: 60 }, (_, n) => n / 60);
    const [x, z] = [g.suns[30].x, g.suns[30].z];
    const tell = (f) => JSON.stringify([g.purse.at(f), g.spent.at(x, z, f), g.purse.dusty(f)]);
    const there = steps.map(tell);
    const back = steps.slice().reverse().map(tell).reverse();
    assert.deepEqual(back, there, `8: ${name(g)}: the same backwards`);
    assert.deepEqual(g.purse.at(g.fate.ignite - 0.01), G.newPurse(), `8: ${name(g)}: before its first light all is gas`);
    if (g.fate.swallow < 1) {
      const p = g.purse.at(g.fate.swallow);
      assert.ok(g.purse.seen(g.fate.swallow) === 0 && g.spent.cold(x, 0, z, g.fate.swallow) < 1e-9 && Math.abs(p.heart + p.lost - 1) < 1e-12, `8: ${name(g)}: once taken there is gas to see (${g.purse.seen(g.fate.swallow)})`);
    }
  }
  // Odd moments: the start, and the end.
  for (const g of galaxies) for (const [odd, as] of [[NaN, 0], [-1, 0], [Infinity, 1], [2, 1]]) assert.deepEqual([g.purse.at(odd), g.purse.dusty(odd), g.spent.at(100, 700, odd)], [g.purse.at(as), g.purse.dusty(as), g.spent.at(100, 700, as)], `8: ${name(g)}: the moment ${odd} is read as ${as}`);
  const dark = K.galaxyOf(PATCHES[1], { fate: { ignite: Infinity, swallow: Infinity } });
  for (const f of [0, 0.3, 0.84]) assert.ok(dark.purse.seen(f) === 1 && dark.purse.dusty(f) === 0 && dark.spent.at(100, 700, f).gas === 1, `8: one that never lights stays gas (minute ${f * 60})`);
});
console.log(`check-omega-purse: ${passed} claims hold`);
