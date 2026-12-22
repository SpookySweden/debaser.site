/**
 * V4a THE BRIEF ONES (app/lib/backdrops/cyclical/fated.ts; SCALE-STRETCH.md section 22): the fated list's three new kinds,
 * PASS (a wanderer sun goes by), CAUGHT (one is held a while) and SPIKE (a big world's moon breaks into a swarm of moons),
 * held on galaxies this check makes from seeds:
 *   1. OFF (each kind has its own switch, `BRIEF`; SECOND SUNS, `check-omega-second-suns.cjs`, plays PASS and CAUGHT, `check-cyclical-spike-play.cjs` SPIKE): every list and its capped list are the ones fated.ts dealt before V4a
 *      (8085924e~1), to
 *      the bit, over 240 galaxies (three kinds, three stages, HOME, lit lives cut short);
 *   2. ON: the same seed and cycle give the same list to the bit; another cycle another; 2b. switched per kind (V4b turns
 *      PASS and CAUGHT on, V4c SPIKE): a kind off is never dealt, and the kinds on keep the very slots they have with all on;
 *   3. they take slots, never add: each galaxy has as many events as with them off;
 *   4. the floors and rates over 50 galaxies of each kind and HOME lit the whole cycle: the table's wanderers, caught ones and
 *      spikes exactly (a dwarf's one caught 1 cycle in 2, about); every brief one survives the clock's cap at 60 minutes, and
 *      none nearer another than BRIEF_APART; none outside the lit life;
 *   5. a wanderer never nearer than 1.5 outermost orbits, a caught one 3; a sinking end only where every world stands 2.4 partings out of
 *      the pair and the pair's suns clear of each other; the ends about 6 / 3 / 1 in 10;
 *   6. a spike: the galaxy's aimed one makes ten moons or more; the count only falls after the strike and ends 0 to 2 above
 *      where it began; the lumps the same for two readers; no ring dealt on a spiked world;
 *   7. the lengths (PASS 3 minutes, CAUGHT 8 to 20, SPIKE 6 to 15); `fatedState` touches no body for them (they have plays of their own); their words.
 * Plants (BRIEF_PLANT=name, or --plants): each must fail.
 * Run through `npm run checks -- --only check-omega-brief`.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync, execFileSync } = require('node:child_process');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'app', 'lib', 'backdrops');
const FATED_TS = path.join(OUT, 'cyclical/fated.ts');
const PLANTS = {
  'on-top-not-slots': ['        events.push(event);\n        continue;\n      }\n      // (None could', '        events.push(event);\n      }\n      // (None could'],
  // All off, yet dealt and not given back: the old lists change.
  'off-changes-list': ["BRIEF.spike ? briefSlots(base, count, weighed, stretches, BRIEF_PER_CYCLE[home ? 'home' : kind]) : new Map<number, BriefKind>();\n  for (const [slot, which] of brief) if (!BRIEF[which]) brief.delete(slot);\n", "BRIEF.spike || true ? briefSlots(base, count, weighed, stretches, BRIEF_PER_CYCLE[home ? 'home' : kind]) : new Map<number, BriefKind>();\n"],
  // A kind that is off still dealt.
  'off-kind-dealt': ['  for (const [slot, which] of brief) if (!BRIEF[which]) brief.delete(slot);\n', ''],
  'list-from-math-random': ['const random = seeded((base ^ 0xb81ef0) >>> 0);', 'const random = Math.random;'],
  'wanderer-through-worlds': ['export const PASS_WIDE: readonly [number, number] = [1.5, 2.5];', 'export const PASS_WIDE: readonly [number, number] = [0.5, 2.5];'],
  'caught-inside': ['export const CAUGHT_WIDE: readonly [number, number] = [3, 6];', 'export const CAUGHT_WIDE: readonly [number, number] = [1, 6];'],
  'pair-among-worlds': ['const pair = inner / PAIR_CLEAR;', 'const pair = inner;'],
  'lumps-never-end': ['const end = 0.1 + 0.85 * random();', 'const end = 1 + random();'],
  'spike-not-aimed': ['  if (aim) {\n    let most = 0;', '  if (false) {\n    let most = 0;'],
  'cap-drops-brief': ['for (const e of events) if (isBrief(e) && clear(e)) kept.push(e);\n  for (const e of events) if (!isBrief(e) && clear(e)) kept.push(e);', 'for (const e of events) if (clear(e)) kept.push(e);'],
  'state-plays-brief': ['    if (isBrief(e)) continue;\n', ''],
};
const plant = process.env.BRIEF_PLANT;

if (process.argv.includes('--plants')) {
  let bad = 0;
  for (const name of Object.keys(PLANTS)) {
    const run = spawnSync(process.execPath, [__filename], { env: { ...process.env, BRIEF_PLANT: name }, encoding: 'utf8' });
    const caught = run.status !== 0;
    console.log(`${caught ? 'caught' : 'MISSED'}: ${name}${caught ? ` (${(run.stderr.match(/AssertionError[^\n]*\n?[^\n]*/) || [''])[0].replace(/\s+/g, ' ').slice(0, 160)})` : ''}`);
    if (!caught) bad += 1;
  }
  process.exit(bad === 0 ? 0 : 1);
}

function resolveTs(from, spec) {
  const base = path.resolve(path.dirname(from), spec);
  for (const f of [base + '.ts', path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f;
  throw new Error(`cannot resolve ${spec} from ${from}`);
}
// Two module worlds: this tree's (with a plant, if asked), and one where fated.ts is the text before V4a.
function loader(swap) {
  const cache = new Map();
  const load = (file) => {
    if (cache.has(file)) return cache.get(file).exports;
    let code = swap !== undefined && file === FATED_TS ? swap : fs.readFileSync(file, 'utf8');
    if (swap === undefined && plant !== undefined && file === FATED_TS) {
      const edit = PLANTS[plant];
      code = code.replace(/\r\n/g, '\n');
      assert.ok(edit && code.includes(edit[0]), `plant text found: ${plant}`);
      code = code.replace(edit[0], edit[1]);
    }
    const js = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
    const mod = { exports: {} };
    cache.set(file, mod);
    const req = (spec) => (spec.startsWith('.') ? load(resolveTs(file, spec)) : require(spec));
    new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
    return mod.exports;
  };
  return load;
}
const load = loader();
const F = load(FATED_TS);
const U = load(path.join(OUT, 'starfieldplus/universe.ts'));
const mainText = execFileSync('git', ['show', '8085924e~1:app/lib/backdrops/cyclical/fated.ts'], { cwd: ROOT, encoding: 'utf8' });
// (ONE LIFE, 2026-12-22: crashes go on all a galaxy's life; the one law changed since, given to the old text too, so what is compared is V4a's.)
const lifeLong = mainText.replace(/\r\n/g, '\n').replace('ignite + fate.tau, Number.isNaN(fate.swallow) ? Infinity : fate.swallow);\n  const from = Math.max(0, ignite);', 'Number.isNaN(fate.swallow) ? Infinity : fate.swallow);\n  const from = Math.max(0, ignite);').replace('if (!(age >= 0) || age >= 1) return null;', 'if (!(age >= 0)) return null;');
assert.ok(!lifeLong.includes('age >= 1') && lifeLong.includes('Math.min(1, Number.isNaN('), 'the old text has the life-long law');
const OLD = mainText.includes('BRIEF') ? null : loader(lifeLong)(FATED_TS);
const SYSTEMS = { dwarf: 96, spiral: 224, giant: 320 };

let claims = 0;
const ok = (cond, what) => {
  assert.ok(cond, what);
  claims += 1;
};

const universes = [11, 12, 13, 14, 15].map((s) => U.makeUniverse(s));
const systemsOf = (i, kind) => universes[i % universes.length].slice(0, SYSTEMS[kind]);
const STAGE_FATE = { young: { ignite: 0, tau: 10, swallow: Infinity }, burning: { ignite: -3, tau: 10, swallow: Infinity }, fading: { ignite: -7, tau: 10, swallow: Infinity } };
const KINDS = ['dwarf', 'spiral', 'giant'];
const brief = (list) => list.filter((e) => F.isBrief(e));
const json = (x) => JSON.stringify(x);

// ---- 1. OFF: main's own lists, to the bit ----
Object.assign(F.BRIEF, { pass: false, caught: false, spike: false });
if (OLD === null) {
  throw new Error('check-omega-brief: the text before V4a already carries BRIEF');
} else {
  const random = U.seeded(4242);
  let n = 0;
  // (And against the old text as it stood, not a letter changed: HOME's lists, and those of galaxies taken inside their first burn time, where
  // the two laws are one. So comets, rings and falls are dealt as ever, and only how long the list runs has changed.)
  const AS_IT_STOOD = loader(mainText)(FATED_TS);
  const alike = { comet: 0, ring: 0, fall: 0 };
  for (let g = 0; g < 240; g += 1) {
    const kind = KINDS[g % 3];
    const home = g % 12 === 11;
    const fate = g < 90 ? STAGE_FATE[['young', 'burning', 'fading'][g % 3]] : { ignite: random() * 1.2 - 0.3, tau: 0.05 + random() * 1.5, swallow: random() < 0.4 ? random() * 1.2 : Infinity };
    const sys = systemsOf(g, kind);
    const mine = F.fatedOf(9000 + g * 31, g % 7, kind, sys, fate, home);
    const theirs = OLD.fatedOf(9000 + g * 31, g % 7, kind, sys, fate, home);
    assert.equal(json(mine), json(theirs), `1: galaxy ${g} (${kind}${home ? ', HOME' : ''}): the list as dealt before V4a`);
    if (home || Math.min(1, fate.swallow) <= fate.ignite + fate.tau) {
      assert.equal(json(mine), json(AS_IT_STOOD.fatedOf(9000 + g * 31, g % 7, kind, sys, fate, home)), `1: galaxy ${g} (${kind}${home ? ', HOME' : ''}): the list as the old text, untouched, deals it`);
      for (const e of mine) alike[e.kind] += 1;
    }
    for (const minutes of [10, 60]) assert.equal(json(F.cappedOf(mine, minutes)), json(OLD.cappedOf(theirs, minutes)), `1: galaxy ${g}: the capped list at ${minutes} minutes as main's`);
    n += mine.length;
  }
  ok(Object.values(alike).every((k) => k > 30), `1: comets, rings and falls all as the untouched old text has them (${JSON.stringify(alike)})`);
  ok(n > 1000, `1: OFF, 240 galaxies' lists (${n} events) and their capped lists are the ones before V4a, to the bit`);
}

// ---- 2. ON: the same seed, the same list ----
Object.assign(F.BRIEF, { pass: true, caught: true, spike: true });
{
  const a = F.fatedOf(777, 5, 'spiral', systemsOf(0, 'spiral'), STAGE_FATE.burning);
  const b = F.fatedOf(777, 5, 'spiral', U.makeUniverse(11).slice(0, 224), { ...STAGE_FATE.burning });
  ok(brief(a).length > 0 && json(a) === json(b), '2: ON, the same seed and cycle give the same list to the bit, brief ones and all');
  const c = F.fatedOf(777, 6, 'spiral', systemsOf(0, 'spiral'), STAGE_FATE.burning);
  ok(json(brief(a).map(({ id, ...r }) => r)) !== json(brief(c).map(({ id, ...r }) => r)), '2: another cycle, other brief ones');
  ok(a.every((e, i) => i === 0 || a[i - 1].at <= e.at) && new Set(a.map((e) => e.id)).size === a.length, '2: sorted, every id its own');
}

// ---- 2b. per kind: a kind on keeps its slots whatever else is on ----
{
  const slotOf = (e) => e.id.split('.').pop();
  const slots = (list, kinds) => list.filter((e) => kinds.includes(e.kind)).map(slotOf).sort().join(',');
  let n = 0;
  for (let g = 0; g < 60; g += 1) {
    const kind = KINDS[g % 3];
    const home = g % 12 === 11;
    const sys = systemsOf(g, kind);
    const deal = (on) => {
      Object.assign(F.BRIEF, on);
      return F.fatedOf(5000 + g * 17, g % 5, kind, sys, STAGE_FATE.burning, home);
    };
    const all = deal({ pass: true, caught: true, spike: true });
    const spikes = deal({ pass: false, caught: false, spike: true });
    const wanderers = deal({ pass: true, caught: true, spike: false });
    assert.ok(!spikes.some((e) => e.kind === 'pass' || e.kind === 'caught') && !wanderers.some((e) => e.kind === 'spike'), `2b: galaxy ${g}: a kind off is never dealt`);
    assert.equal(slots(spikes, ['spike']), slots(all, ['spike']), `2b: galaxy ${g}: SPIKE alone keeps its slots`);
    assert.equal(slots(wanderers, ['pass', 'caught']), slots(all, ['pass', 'caught']), `2b: galaxy ${g}: PASS and CAUGHT alone keep their slots`);
    assert.equal(spikes.length, all.length, `2b: galaxy ${g}: as many events either way`);
    n += brief(all).length;
  }
  Object.assign(F.BRIEF, { pass: true, caught: true, spike: true });
  ok(n > 100, `2b: per kind over 60 galaxies (${n} brief ones): off never dealt, on keeps its slots`);
}

// ---- 3 and 4. slots, floors, rates ----
const ends = { leaves: 0, stays: 0, sinks: 0 };
const caughtDwarf = [];
let survived = 0;
let lumpsChecked = 0;
let aimedTop = 0;
let galaxies = 0;
const allBrief = [];
for (const kind of [...KINDS, 'home']) {
  for (let g = 0; g < 50; g += 1) {
    const home = kind === 'home';
    const gk = home ? 'spiral' : kind;
    const sys = systemsOf(g, gk);
    const seed = 3000 + g * 7919;
    const n = g % 9;
    const fate = STAGE_FATE.burning;
    Object.assign(F.BRIEF, { pass: false, caught: false, spike: false });
    const off = F.fatedOf(seed, n, gk, sys, fate, home);
    Object.assign(F.BRIEF, { pass: true, caught: true, spike: true });
    const on = F.fatedOf(seed, n, gk, sys, fate, home);
    const b = brief(on);
    assert.equal(on.length, off.length, `3: ${kind} ${g}: ${on.length} events with the brief ones, ${off.length} without: they take slots`);
    const per = F.BRIEF_PER_CYCLE[kind];
    const count = (k) => b.filter((e) => e.kind === k).length;
    const wanderers = count('pass') + count('caught');
    assert.equal(wanderers, per.wanderers, `4: ${kind} ${g}: ${wanderers} wanderers, the table's ${per.wanderers}`);
    assert.equal(count('spike'), per.spikes, `4: ${kind} ${g}: ${count('spike')} spikes, the table's ${per.spikes}`);
    if (kind === 'dwarf') caughtDwarf.push(count('caught'));
    else assert.equal(count('caught'), per.caught, `4: ${kind} ${g}: ${count('caught')} caught, the table's ${per.caught}`);
    const capped = F.cappedOf(on, 60);
    assert.ok(b.every((e) => capped.includes(e)), `4: ${kind} ${g}: every brief one survives the clock's cap at 60 minutes`);
    survived += b.length;
    for (let i = 0; i < b.length; i += 1) for (let j = i + 1; j < b.length; j += 1) assert.ok(Math.abs(b[i].at - b[j].at) >= F.BRIEF_APART - 1e-12, `4: ${kind} ${g}: two brief ones ${Math.abs(b[i].at - b[j].at).toFixed(3)} apart`);
    // 6: the aimed spike makes ten moons or more; no ring after a spike on its world.
    const spikes = b.filter((e) => e.kind === 'spike');
    // The aimed one is the first dealt (the lowest slot, the id's last part): is its world the galaxy's most-mooned?
    const first = spikes.reduce((m, e) => (m === null || +e.id.split('.').pop() < +m.id.split('.').pop() ? e : m), null);
    const most = Math.max(...sys.flatMap((x) => x.planets.map((p) => p.moons.length)));
    if (first !== null && sys[first.system].planets[first.planet].moons.length === most) aimedTop += 1;
    galaxies += 1;
    assert.ok(spikes.some((e) => F.spikeMoons(e, sys[e.system].planets[e.planet].moons.length, 0) >= F.SPIKE_TEN), `6: ${kind} ${g}: a world of ten moons or more after its aimed spike`);
    for (const s of spikes) {
      assert.ok(!on.some((e) => e.kind === 'ring' && e.system === s.system && e.planet === s.planet && e.at > s.at), `6: ${kind} ${g}: no ring dealt on a spiked world after its spike`);
      const before = sys[s.system].planets[s.planet].moons.length;
      let prev = Infinity;
      for (let u = 0; u <= 1.0001; u += 0.05) {
        const m = F.spikeMoons(s, before, u);
        assert.ok(m <= prev, `6: ${kind} ${g}: the moon count only falls after the strike`);
        prev = m;
      }
      const end = F.spikeMoons(s, before, 1);
      assert.ok(end - before >= 0 && end - before <= 2, `6: ${kind} ${g}: a spike ends ${end - before} moons above where it began (0 to 2)`);
      assert.equal(F.spikeMoons(s, before, -0.1), before, `6: ${kind} ${g}: before its strike, as it was`);
      assert.equal(json(F.spikeLumps(s)), json(F.spikeLumps({ ...s })), `6: ${kind} ${g}: the same lumps for two readers`);
      const lumps = F.spikeLumps(s);
      assert.ok(lumps.length === s.lumps && lumps.every((l) => l.end > 0 && l.end <= 1) && lumps.filter((l) => l.how === 'stays').length === s.kept, `6: ${kind} ${g}: ${s.lumps} lumps, each ending inside the spike, ${s.kept} lasting`);
      assert.equal(lumps.some((l) => l.how === 'ring'), s.ringLeft === true, `6: ${kind} ${g}: a lump joins a ring exactly when one is left`);
      lumpsChecked += lumps.length;
    }
    for (const e of b) {
      if (e.kind === 'caught') ends[e.end] += 1;
      allBrief.push([e, sys]);
    }
  }
}
ok(true, '3: 200 galaxies, each with as many events as without the brief ones');
ok(true, `4: the table's wanderers, caught ones and spikes in each of 200 galaxies; all ${survived} brief ones survive the cap at 60 minutes, none nearer another than ${F.BRIEF_APART}`);
const dwarfShare = caughtDwarf.filter((c) => c === 1).length / caughtDwarf.length;
ok(dwarfShare > 0.3 && dwarfShare < 0.7 && caughtDwarf.every((c) => c <= 1), `4: a dwarf's one wanderer is caught about 1 cycle in 2 (${(100 * dwarfShare).toFixed(0)}%)`);
ok(aimedTop >= 0.9 * galaxies, `6: the first spike takes the galaxy's world with the most moons (${aimedTop} of ${galaxies} galaxies; else that world was ringed, fallen or struck just before)`);
ok(lumpsChecked > 0, `6: every spike's moons: ten or more for the aimed one, only falling, ending 0 to 2 above; ${lumpsChecked} lumps the same for two readers`);

// ---- 4. none outside the lit life ----
{
  const random = U.seeded(77);
  let seen = 0;
  for (let g = 0; g < 300; g += 1) {
    const fate = { ignite: random() * 1.2 - 0.3, tau: 0.05 + random() * 1.5, swallow: random() < 0.4 ? random() * 1.2 : Infinity };
    const list = brief(F.fatedOf(6000 + g, 3, 'spiral', systemsOf(g, 'spiral'), fate));
    const from = Math.max(0, fate.ignite);
    const to = Math.min(1, fate.swallow);
    for (const e of list) assert.ok(e.at >= from && e.at <= to, `4: a ${e.kind} at ${e.at.toFixed(3)} inside the lit life ${from.toFixed(3)} .. ${to.toFixed(3)}`);
    seen += list.length;
  }
  ok(seen > 100, `4: ${seen} brief ones over 300 lives cut short, none outside its lit life`);
}

// ---- 5. safety and ends ----
{
  let sinks = 0;
  for (const [e, sys] of allBrief) {
    const s = sys[e.system];
    if (e.kind === 'pass') assert.ok(e.wide >= 1.5 && e.end === 'leaves', `5: a PASS ${e.wide.toFixed(2)} outermost orbits off (1.5 or more), and it leaves`);
    if (e.kind === 'caught') {
      assert.ok(e.wide >= 3, `5: a CAUGHT one held ${e.wide.toFixed(2)} outermost orbits off (3 or more)`);
      if (e.end === 'sinks') {
        sinks += 1;
        assert.ok(e.pair >= F.PAIR_TOUCH * s.radius, `5: a sinking pair's suns ${(e.pair / s.radius).toFixed(2)} radii apart (${F.PAIR_TOUCH} or more)`);
        assert.ok(s.planets.every((p) => p.a >= F.PAIR_CLEAR * e.pair * (1 - 1e-9)), `5: every world of ${s.name} stands ${F.PAIR_CLEAR} partings out or more from its pair`);
      } else assert.equal(e.pair, undefined, '5: only a sinking end has a pair');
    }
  }
  const all = ends.leaves + ends.stays + ends.sinks;
  ok(true, '5: no wanderer nearer than 1.5 outermost orbits, no caught one nearer than 3; every sinking pair clear of its worlds and of itself');
  ok(Math.abs(ends.stays / all - 0.3) <= 0.12 && ends.leaves / all >= 0.5 && ends.sinks / all <= 0.15, `5: the caught ones' ends ${ends.leaves}/${ends.stays}/${ends.sinks} of ${all} (about 6 / 3 / 1 in 10; a sink not dealt leaves)`);
  // A sinking end is dealt somewhere, over more galaxies if the 200 had none.
  let more = sinks;
  for (let g = 0; more === 0 && g < 400; g += 1) more += brief(F.fatedOf(7000 + g, g % 5, 'giant', systemsOf(g, 'giant'), STAGE_FATE.burning)).filter((e) => e.end === 'sinks').length;
  ok(more > 0, `5: a caught sun sinks to a close pair somewhere (${more})`);
}

// ---- 7. lengths, the state, the words ----
{
  for (const [e] of allBrief) {
    if (e.kind === 'pass') assert.equal(e.minutes, F.PASS_MINUTES, '7: a PASS takes 3 minutes');
    if (e.kind === 'caught') assert.ok(e.minutes >= 8 && e.minutes <= 20, `7: a CAUGHT one ${e.minutes.toFixed(1)} minutes (8 to 20)`);
    if (e.kind === 'spike') assert.ok(e.minutes >= 6 && e.minutes <= 15 && e.fast, `7: a SPIKE ${e.minutes.toFixed(1)} minutes (6 to 15), a fast comet`);
  }
  ok(true, '7: PASS 3 minutes, CAUGHT 8 to 20, SPIKE 6 to 15');
  const sys = systemsOf(2, 'giant');
  const list = F.fatedOf(424242, 1, 'giant', sys, STAGE_FATE.burning);
  const plain = list.filter((e) => !F.isBrief(e));
  const flat = (st) => json({ bodies: [...st.bodies.entries()].map(([k, b]) => [k, b.event.id, b.gone, b.u, b.size]), rings: [...st.rings] });
  let same = true;
  for (let s = 0; s <= 1; s += 0.01) same = same && flat(F.fatedState(list, s, 60)) === flat(F.fatedState(plain, s, 60));
  ok(brief(list).length > 0 && same, '7: fatedState touches no body for the brief ones (wander-play.ts and spike-play.ts play them)');
  const words = brief(list).map((e) => F.whatWords(e, sys, false) + ' / ' + F.whatWords(e, sys, true));
  ok(words.every((w) => /SECOND SUN|MOON/.test(w) && !/COMET|FALL/.test(w)), `7: their own words (${words.slice(0, 3).join('; ')})`);
}

console.log(`check-omega-brief: ok (${claims} held)`);
