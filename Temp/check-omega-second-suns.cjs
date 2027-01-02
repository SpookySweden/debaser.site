/**
 * SECOND SUNS (docs/lanes/second-suns/BRIEF.md; app/lib/backdrops/cyclical/wander-play.ts and its lines in fated-live.ts, fated-hookup.ts
 * and crash-go.ts): a star that passes a system, and one that is caught for a while.
 *   1. the same place, light and size for two readers, after a reload and with the clock dragged back, to the last bit, whatever a
 *      galaxy's own TIME has done; and two readers in a whole galaxy of OMEGA's own (`--live`);
 *   2. never nearer than its dealt width, over 50 galaxies and more; a sinking one ends no nearer than its safe `pair`, and on the way
 *      in is never within 0.45 of a world's nearest distance of its orbit;
 *   3. it comes in from afar: no light at its first moment, a whole star no sooner than about a minute; no jump in its place, its
 *      light or its size from one picture to the next, through the whole of it, all three ends;
 *   4. all three ends: gone after LEAVES, there to the cycle's end after STAYS, on the pair's orbit after SINKS;
 *   5. a system born with two suns keeps them; the wanderer goes clear outside them, and one that would sink stays wide;
 *   6. a small, dim sun: red, smaller than its host, with less light than it;
 *   7. stopped: a PASS taken hold of goes its own way, outwards; a CAUGHT one let go outside its orbit leaves, let go on it goes back;
 *      stopped stays stopped after a reload and with the clock dragged back; the WELL pulls a PASS off its way;
 *   8. put back: after it, after `fatedRestore`, and where one was left on by somebody else, the systems are byte for byte as made;
 *      a system's `reach` never changes (the camera's arrival is framed by it);
 *   9. the lists of every other kind, with PASS and CAUGHT on and off;
 *  10. the words, and the mark: red and on the sun while it is there; the flight's key finds it, and nothing once it is gone;
 *  11. the picture (OMEGA's own, drawn): the second sun's cell brightens step by step and never switches on; with both off, no list has one
 *      and no system is written to;
 *  12. it pulls nothing: a system off its rails goes the very same way with one there as without.
 *  13. old age is nobody's hand: a sun that goes out by itself pushes no PASS off, and a caught one there can still be stopped; a NOVA's dead sun is not;
 *  14. a PASS let go of while time runs back goes on its way and fades, and does not vanish;
 *  15. drawn wherever it is in view: its first sun behind you, off the screen, burnt out (at its own size) or gone; and the sun a system was born with is
 *      never the one that is dimmed;
 *  16. a gas giant lit by both: the second side brightens from nothing as the sun swells, never in one step, over its whole half, in that sun's own colour, on the bands, on the clouds
 *      over them and low down among them; one sun, and every one of it is as it was.
 *  17. a system born with two suns that a third passes: the second light on its worlds goes over from the one to the other evenly (its way, its colour, its brightness), and
 *      with the next one less than half as bright it is the brightest one's to the bit; from the ground each is in the sky as itself (`othersSeen`);
 *  18. a moon of such a system is lit by both, as its planet is; a giant's ring is lit by the second where the first one's shadow falls, and dark where neither reaches.
 * (The ground, the sea, the clouds and the sky of a rocky world under two suns: Temp/check-terrain-two-suns.cjs.)
 * Plants (SUNS_PLANT=name, or --plants): each must fail.
 * Run through `npm run checks -- --names check-omega-second-suns.cjs`.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const ts = require('typescript');

const OUT = path.join(__dirname, '..', 'app', 'lib', 'backdrops');
const at = (f) => path.join(OUT, f);
const [WANDER, LIVE, HOOK, GO, DIVE] = ['cyclical/wander-play.ts', 'cyclical/fated-live.ts', 'cyclical/fated-hookup.ts', 'cyclical/crash-go.ts', 'cyclical/dive.ts'].map(at);
const [LISTS, SYSTEMS_TS, BODIES, CLOSE, GIANTS, MOONS] = ['draw-lists', 'draw-systems', 'draw-bodies', 'closeup', 'giants', 'draw-moons'].map((f) => at(`starfieldplus/${f}.ts`));
const PLANTS = {
  // One left on a system counts as a sun it was made with: the next reader's goes another way.
  'left-on-counts-as-made': [LIVE, 'system.companions?.filter((c) => !WANDERERS.has(c))', 'system.companions'],
  'through-the-worlds': [WANDER, 'const near = Math.max((e.wide ?? 0) * outer,', 'const near = Math.max(0.4 * outer,'],
  'sinks-through-them': [WANDER, 'export const SINK_OVER = (75 * Math.PI) / 180;', 'export const SINK_OVER = 0;'],
  'pair-too-near': [WANDER, 'put(w, k < 1 ? r : w.pair,', 'put(w, k < 1 ? r : w.pair * 0.8,'],
  'pair-by-a-stretched-orbit': [WANDER, 'inner < PAIR_NEAREST * (e.pair ?? 0)', 'false'],
  'switches-on': [WANDER, 'return [smooth(near / BRIGHTEN_S),', 'return [near > 0 ? 1 : 0,'],
  'disc-switches-on': [WANDER, 'smooth((near - BRIGHTEN_S) / SWELL_S)]', 'near > BRIGHTEN_S ? 1 : 0]'],
  'jumps-when-held': [WANDER, 'put(w, w.near, fell + rate * (t - FALL_S), 0, now);', 'put(w, w.near, rate * (t - FALL_S), 0, now);'],
  'from-math-random': [WANDER, 'const random = seeded(h >>> 0);', 'const random = Math.random;'],
  'moved-by-the-galaxys-time': [WANDER, 'm0: 0, n: 0 }, planets: []', 'm0: 0, n: 1 }, planets: []'],
  'restore-forgets': [LIVE, '  for (const one of live.wanderers.values()) takeOff(one);\n', ''],
  'restore-leaves-a-list': [LIVE, 'if (one.made === undefined) delete one.system.companions;', 'if (one.made === undefined) one.system.companions = [];'],
  'stopped-comes-back': [LIVE, 'one.now = live.stopped.has(e.id) ? null : wanderAt(one.w, t, kept);', 'one.now = wanderAt(one.w, t, kept);'],
  'stopped-after-a-reload': [LIVE, 'if (!(t > 0) || live.stopped.has(e.id)) continue;\n      const made', 'if (!(t > 0)) continue;\n      live.stopped.delete(e.id);\n      const made'],
  'let-go-inwards': [WANDER, 'const more = Math.max(outwards, w.near * LOOSE_SPEED) - outwards;', 'const more = 0;'],
  'nova-does-nothing': [LIVE, 'one.whole && !untouched(sky, e.system)', 'false'],
  'mark-lost-in-the-crowd': [LIVE, 'if (one.now !== null && !chosen.includes(one.w.event)) chosen.push(one.w.event);', ';'],
  'camera-fights-the-hand': [LIVE, 'const less = flight ? 1 : 0;', 'const less = 0;'],
  'mark-not-red-while-there': [HOOK, 'soon: on || m.left > 0', 'soon: m.left > 0'],
  'cannot-be-held': [LIVE, 'if (best === null) return sunPress(live, sky, x, y, camera, w, h);', 'if (best === null) return false;'],
  'well-does-nothing': [LIVE, 'if (d < WELL_REACH) letGo(', 'if (d < 0) letGo('],
  'dropped-by-the-cap-stays-on': [LIVE, '    takeOff(one);\n    live.wanderers.delete(id);', '    live.wanderers.delete(id);'],
  'among-the-other-suns': [WANDER, 'PAST_OTHERS * apart);', '0 * apart);'],
  'brighter-than-its-host': [WANDER, 'Math.min(between(random, WANDER_RED), system.heat)', '0.6'],
  'widens-the-visit': [LIVE, 'one.system.companions = one.suns = [', 'one.system.reach = one.w.near;\n    one.system.companions = one.suns = ['],
  'mark-on-the-first-sun': [LIVE, 'if (sun !== null) [target.x, target.y, target.z] = [sun.x, sun.y, sun.z];', ''],
  'off-the-top-of-the-picture': [GO, 'export const WANDER_VIEW = 0.3;', 'export const WANDER_VIEW = 0.6;'],
  'flight-loses-it': [GO, "if (key.startsWith(WANDER_KEY)) return WANDER_AT.of?.(sb, key.slice(WANDER_KEY.length)) ?? null;", ''],
  'dark-patch-on-a-tinted-desk': [HOOK, 'const under = pixels[py * w + px] || empty;', 'const under = pixels[py * w + px] || pixel(0, 0, 0);'],
  'old-age-pushes-it-off': [LIVE, 'one.whole && !untouched(sky, e.system)', 'one.whole && sky.sb.how[e.system] !== WHOLE'],
  'cannot-be-held-at-an-old-sun': [LIVE, 'one.kept.light < SEEN_FROM || !untouched(sky, k)', 'one.kept.light < SEEN_FROM || sky.sb.how[k] !== WHOLE'],
  'old-age-not-told': [HOOK, 'aged: (k) => galaxy.agedDwarf[k] === 1,', ''],
  'held-at-a-blown-sun': [LIVE, 'one.kept.light < SEEN_FROM || !untouched(sky, k)', 'one.kept.light < SEEN_FROM'],
  'vanishes-as-time-runs-back': [LIVE, 'const dt = Math.abs(s - last) * Math.max(1, minutes) * 60;', 'const dt = (s - last) * Math.max(1, minutes) * 60;\n    if (dt < 0 && one.loose !== null) one.loose.age = Infinity;'],
  'mark-gone-altogether': [LIVE, 'if (one.now !== null && !chosen.includes(one.w.event)) chosen.push(one.w.event);', 'if (one.now !== null && !chosen.includes(one.w.event)) chosen.push(one.w.event);\n  for (const one of live.wanderers.values()) if (one.now === null && chosen.includes(one.w.event)) chosen.splice(chosen.indexOf(one.w.event), 1);'],
  'gone-with-its-host-off-the-screen': [SYSTEMS_TS, 'depth > NEAR_PLANE && comer === 0 &&', 'depth > NEAR_PLANE &&'],
  'gone-with-its-host-behind': [SYSTEMS_TS, '-Math.max(system.reach * out, comer) * sunIn(state)', '-system.reach * out * sunIn(state)'],
  'gone-at-a-dead-sun': [SYSTEMS_TS, 'how === DWARF ? comersOf(system) : pair;', 'how === DWARF ? null : pair;'],
  'gone-with-a-lost-sun': [HOOK, 'const alone = galaxy.sb.how[k] === GONE && sun !== null;', 'const alone = false;'],
  'the-born-one-dimmed': [HOOK, ' || pairPick.c[i] !== one.suns.length - 1) continue;', ') continue;'],
  'close-side-in-one-step': [LISTS, 's.lit2[n] = litShare(best / most);', 's.lit2[n] = 0.4;'],
  'lit-in-the-first-suns-colour': [CLOSE, 'mix(night, mix(tone, two.ink, TWO_TINT), two.lit2)', 'mix(night, tone, two.lit2)'],
  'side-by-its-first-sun-only': [BODIES, 'const second = twoAt(n, (heat) =>', 'const second = undefined && twoAt(n, (heat) =>'],
  'clouds-dark-on-its-side': [CLOSE, 'if (two !== undefined && (day === 0 || two.lit2 > two.lit1)) {', 'if (false) {'],
  'dark-low-down': [GIANTS, 'const other = two !== undefined && ', 'const other = false && '],
  'second-side-changes-suns-in-one-step': [LISTS, 'const part = near / (1 + near);', 'const part = 0;'],
  'opposite-ones-put-each-other-out': [LISTS, 's.lit2[n] = litShare(best / most);', 's.lit2[n] = litShare(best / most) * (1 - part);'],
  'its-colour-changes-in-one-step': [LISTS, 's.part3[n] > 0 ? mix(', 'false ? mix('],
  'the-third-one-left-out-of-the-sky': [LISTS, 'if (c < 0 || c >= pair.length) continue;', 'if (c !== 0) continue;'],
  'moons-by-the-first-sun': [MOONS, 'twoLight(system, pair, MOON_FROM, orbitTime(state, k), drawn, camera);', ''],
  'ring-dark-in-the-firsts-shadow': [GIANTS, 'if (two === undefined) continue;', 'continue;'],
  'ring-lit-where-neither-reaches': [GIANTS, 'if (other < 0 && reach * reach - other * other < 1) continue;', ''],
  'left-out-by-the-dial': [DIVE, 'if (to >= 0 && to < galaxy.systems.length) [PIN_NOW[to], top] = [1, Math.max(top, to)];', ''],
  'comes-to-a-sun-not-born': [HOOK, 'live.all = rehost(dealt, galaxy.systems, (k, from, to) => shines(k, from) && shines(k, to),', 'live.all = rehost(dealt, galaxy.systems, () => true,'],
  'the-view-flips': [GO, 'go.stand += (far - go.stand) * STAND_EASE;', 'go.stand = far;'],
  'cell-switches-on': [HOOK, 'onPage(mix(behind(pixels, w, h, x, y, empty), ink, light), empty);', 'ink;'],
};
const plant = process.env.SUNS_PLANT;

if (process.argv.includes('--plants')) {
  (async () => {
    const names = Object.keys(PLANTS);
    let bad = 0;
    const one = async () => {
      for (let name = names.shift(); name !== undefined; name = names.shift()) {
        const run = spawn(process.execPath, [__filename], { env: { ...process.env, SUNS_PLANT: name } });
        let said = '';
        run.stderr.on('data', (d) => (said += d));
        const status = await new Promise((done) => run.on('close', done));
        const why = (said.match(/AssertionError[^\n]*/) || [''])[0];
        const caught = status !== 0 && why !== '' && !why.includes('plant text found');
        console.log(`${caught ? 'caught' : 'MISSED'}: ${name} (${why.slice(0, 190)})`);
        if (!caught) bad += 1;
      }
    };
    await Promise.all([one(), one(), one()]);
    process.exit(bad === 0 ? 0 : 1);
  })();
  return;
}

function resolveTs(from, spec) {
  const base = path.resolve(path.dirname(from), spec);
  for (const f of [base + '.ts', path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f;
  throw new Error(`cannot resolve ${spec} from ${from}`);
}
const cache = new Map();
function loadTs(file) {
  if (cache.has(file)) return cache.get(file).exports;
  let code = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  if (plant !== undefined && PLANTS[plant][0] === file) {
    const [, from, to] = PLANTS[plant];
    assert.ok(code.includes(from), `plant text found: ${plant}`);
    code = code.replace(from, () => to);
  }
  const js = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const req = (spec) => (spec.startsWith('.') ? loadTs(resolveTs(file, spec)) : require(spec));
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const U = loadTs(at('starfieldplus/universe.ts'));
const P = loadTs(at('starfieldplus/powers.ts'));
const V = loadTs(at('cyclical/variety.ts'));
const B = loadTs(at('starfieldplus/beacons.ts'));
const F = loadTs(at('cyclical/fated.ts'));
const W = loadTs(WANDER);
const L = loadTs(LIVE);
const GOES = loadTs(GO);

let claims = 0;
const ok = (cond, what) => {
  assert.ok(cond, what);
  claims += 1;
  console.log(`  ok   ${what}`);
};
const json = (x) => JSON.stringify(x);
const shipped = { ...F.BRIEF };
const BURNING = { ignite: -3, tau: 10, swallow: Infinity };
const SYSTEMS = { dwarf: 96, spiral: 224, giant: 320 };
const KINDS = ['dwarf', 'spiral', 'giant'];
/** Galaxy `g` as made: its systems (pairs and triples among them), and its list with every kind on. */
const galaxy = (g) => {
  const kind = KINDS[g % 3];
  const made = U.makeUniverse(1998 + g * 7).slice(0, SYSTEMS[kind]);
  const systems = V.dealVariety(made, { seed: 40 + g, count: made.length }).systems;
  return { kind, seed: 3000 + g * 7919, n: g % 9, systems };
};
const listOf = (g, on = true) => {
  Object.assign(F.BRIEF, { pass: on, caught: on, spike: true });
  const list = F.fatedOf(g.seed, g.n, g.kind, g.systems, BURNING);
  Object.assign(F.BRIEF, shipped);
  return list;
};
const store = () => {
  const kept = [];
  return { kept, load: (then) => then([...kept]), save: (codes) => kept.push(...codes) };
};
const MIN = 60;
const DT = 1 / 60;

// ---- The wanderers of 50 galaxies ----
const galaxies = Array.from({ length: 50 }, (_, g) => galaxy(g));
const all = [];
for (const g of galaxies) {
  g.list = listOf(g);
  for (const e of g.list) if (W.isWanderer(e)) all.push({ g, e, system: g.systems[e.system], w: W.wanderOf(e, g.systems[e.system], g.systems[e.system].companions) });
}
const ENDS = { leaves: 0, stays: 0, sinks: 0 };
for (const a of all) if (a.e.kind === 'caught') ENDS[a.w.end] += 1;
// (A sinking one is about one caught in ten: more galaxies until there are three.)
for (let g = 50; ENDS.sinks < 12 && g < 400; g += 1) {
  const more = galaxy(g);
  for (const e of listOf(more)) if (e.kind === 'caught' && e.end === 'sinks') {
    const w = W.wanderOf(e, more.systems[e.system], more.systems[e.system].companions);
    if (w.end === 'sinks') all.push({ g: more, e, system: more.systems[e.system], w }), (ENDS.sinks += 1);
  }
}
ok(all.length > 100 && ENDS.leaves > 0 && ENDS.stays > 0 && ENDS.sinks >= 3, `the second suns of 50 galaxies and more: ${all.filter((a) => a.e.kind === 'pass').length} that pass, ${ENDS.leaves} caught that leave, ${ENDS.stays} that stay, ${ENDS.sinks} that sink`);

/** Its place each `every` seconds from its moment to past its end. */
const lastOf = (w) => Math.min(W.wanderEnds(w), (w.event.minutes ?? 0) * 60 + 400);
const copy = (now) => (now === null ? null : { ...now });

// ---- 1. pure ----
{
  let same = true;
  for (const { e, system, w } of all) {
    const again = W.wanderOf(JSON.parse(json(e)), JSON.parse(json(system)), JSON.parse(json(system.companions ?? [])));
    for (let j = 0; j < 40; j += 1) {
      const t = (((j * 17) % 40) / 40) * lastOf(w) + 0.123;
      same = same && json(copy(W.wanderAt(w, t))) === json(copy(W.wanderAt(again, t)));
    }
  }
  ok(same, '1: two readers have the same sun at the same moment, to the last bit, in whatever order the moments are asked');
}

// ---- 2. never among the worlds ----
{
  let least = Infinity;
  let sunk = Infinity;
  for (const { e, system, w } of all) {
    const outer = Math.max(...system.planets.map((p) => p.a));
    const far = Math.max(...system.planets.map((p) => p.a * (1 + p.e)));
    const dealt = e.wide * outer;
    assert.ok(dealt > far, '2: the dealt width is past the farthest any world goes');
    for (let t = 0.5; t < lastOf(w); t += 1) {
      const now = W.wanderAt(w, t);
      if (now === null) continue;
      const d = Math.hypot(now.x, now.y, now.z);
      if (now.doing !== 'sinks' && now.doing !== 'pair') {
        least = Math.min(least, d / dealt);
        assert.ok(d >= dealt * (1 - 1e-9), `2: ${e.kind} ${e.id} is ${(d / outer).toFixed(3)} outermost orbits off, dealt ${e.wide.toFixed(3)}`);
        continue;
      }
      assert.ok(d >= e.pair * (1 - 1e-9), `2: a sinking one ${d.toFixed(4)} from its first sun, the list's safe pair ${e.pair.toFixed(4)}`);
      for (const p of system.planets) for (let m = 0; m < 24; m += 1) {
        const c = (m / 24) * Math.PI * 2;
        const x = p.a * (Math.cos(c) - p.e);
        const y = p.a * Math.sqrt(1 - p.e * p.e) * Math.sin(c);
        const gap = Math.hypot(p.px * x + p.qx * y - now.x, p.py * x + p.qy * y - now.y, p.pz * x + p.qz * y - now.z);
        sunk = Math.min(sunk, gap / (p.a * (1 - p.e)));
        assert.ok(gap > 0.45 * p.a * (1 - p.e), `2: a sinking one (${e.id}, ${now.doing}, ${(t - e.minutes * 60).toFixed(0)} s, ${(d / p.a).toFixed(2)} out, its orbit's e ${p.e.toFixed(2)}) comes within ${(gap / (p.a * (1 - p.e))).toFixed(2)} of a world's nearest distance of its orbit`);
      }
    }
  }
  ok(least >= 1 - 1e-9, `2: ${all.length} of them, never nearer than the dealt width (the nearest ${least.toFixed(4)} of it)`);
  ok(sunk > 0.45, `2: a sinking one goes over the worlds: never within ${sunk.toFixed(2)} of a world's nearest distance from its sun of its orbit, and ends at the safe pair`);
}

// ---- 3. no jump ----
{
  let [far, light, size] = [0, 0, 0];
  for (const { e, w } of all) {
    assert.equal(W.wanderAt(w, 0), null, '3: nothing at its moment');
    let was = null;
    const ends = lastOf(w);
    let whole = -1;
    for (let t = DT; t < ends + 1; t += DT * 3) {
      const now = copy(W.wanderAt(w, t));
      if (now === null) {
        assert.ok(was === null || was.light < 0.001, `3: ${e.kind} goes at light ${was?.light}`);
        was = null;
        continue;
      }
      if (was === null) assert.ok(now.light < 0.001 && now.radius === 0, `3: a sun that switches on: ${e.kind} is there at light ${now.light.toFixed(3)} in its first picture`);
      else {
        const step = Math.hypot(now.x - was.x, now.y - was.y, now.z - was.z);
        far = Math.max(far, step / w.near);
        light = Math.max(light, Math.abs(now.light - was.light));
        size = Math.max(size, Math.abs(now.radius - was.radius));
        assert.ok(step < 0.02 * w.near, `3: ${e.kind} ${e.id} jumps ${(step / w.near).toFixed(3)} of its orbit in a picture (${now.doing}, ${t.toFixed(1)} s)`);
        assert.ok(Math.abs(now.light - was.light) < 0.01 && Math.abs(now.radius - was.radius) < 0.02, `3: its light or size jumps (${t.toFixed(1)} s)`);
      }
      if (whole < 0 && now.light >= 0.98) whole = t;
      was = now;
    }
    assert.ok(whole > 45 && whole < 75, `3: a whole star after ${whole.toFixed(0)} s`);
  }
  ok(true, `3: it brightens over about a minute, and nothing jumps: at most ${(far * 100).toFixed(2)}% of its orbit, ${light.toFixed(4)} of its light and ${size.toFixed(4)} of its size in three steps`);
}

// ---- 4. the ends ----
{
  for (const { e, w } of all) {
    const held = e.minutes * 60;
    if (e.kind === 'pass') {
      assert.ok(W.wanderAt(w, 179) !== null && W.wanderAt(w, 180.1) === null, '4: a PASS is gone after its 3 minutes');
      continue;
    }
    assert.equal(W.wanderAt(w, held - 1).doing, 'held', '4: held to the end of its minutes');
    if (w.end === 'leaves') assert.ok(W.wanderAt(w, held + W.LEAVE_S + 1) === null, '4: LEAVES: gone');
    if (w.end === 'stays') assert.equal(W.wanderAt(w, 3 * 3600).doing, 'held', '4: STAYS: there to the end of the cycle');
    if (w.end === 'sinks') {
      const now = W.wanderAt(w, held + W.SINK_S + 60);
      assert.ok(now.doing === 'pair' && Math.abs(Math.hypot(now.x, now.y, now.z) - e.pair) < 1e-9 * e.pair, '4: SINKS: on the pair the list says');
    }
  }
  ok(true, '4: all three ends: gone, there to the end, and a close pair');
}

// ---- 5 and 6. with other suns; small and dim ----
{
  let born = 0;
  for (const { e, system, w } of all) {
    const others = system.companions ?? [];
    const apart = others.reduce((m, c) => Math.max(m, c.orbit.a * (1 + c.orbit.e)), 0);
    if (others.length > 0) {
      born += 1;
      assert.ok(w.near >= 1.5 * apart, `5: ${(w.near / apart).toFixed(2)} times as far out as the other sun goes`);
      assert.ok(w.end !== 'sinks', '5: no third sun sinks to a close pair');
    }
    const lights = (r, h) => B.lightOfSun(r, V.kelvinOf(h));
    assert.ok(w.radius <= 0.8 * system.radius + 1e-9 && w.radius <= 0.72 && lights(w.radius, w.heat) <= 0.65 * lights(system.radius, system.heat), `6: ${w.radius.toFixed(2)} across, light ${lights(w.radius, w.heat).toFixed(3)}`);
    assert.ok(Math.floor(w.heat * 6) === 0, '6: red, the coolest of the six colours');
    void e;
  }
  ok(born >= 5, `5: ${born} come to a system born with two suns or three: clear outside them, and none sinks there`);
  ok(true, '6: every one small (0.72 across at most, 0.8 of its host), dim (under two thirds of its host\'s light) and red');
}

// ---- A live galaxy of the check's own ----
const RANDOM = () => 0.5;
const cameraOn = () => {
  const c = U.newCamera ? U.newCamera() : { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, focal: 300, fx: 0, fy: 0, fz: 1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0 };
  return c;
};
/** The galaxy played for one reader: `one` event of it only, on systems of its own copy. */
function reader(g, e, kept = store(), systems = structuredClone(g.systems)) {
  const sb = P.newSandbox(systems.length);
  const r = { systems, sb, t: 0, kept, camera: cameraOn(), pointer: null };
  r.sky = { systems, sb, time: () => r.t };
  r.live = L.newFatedLive(g.seed, g.n, [e], systems, kept);
  r.at = (sec, dt = 0) => {
    r.t += dt;
    L.fatedStep(r.live, r.sky, e.at + sec / 3600, MIN, { near: () => true, pointer: r.pointer, camera: r.camera, w: 320, h: 180, random: RANDOM });
    return systems[e.system].companions?.at(-1);
  };
  r.off = () => (systems[e.system].companions ?? []).length === (g.systems[e.system].companions ?? []).length;
  r.place = () => {
    const c = systems[e.system].companions.at(-1);
    const out = { x: 0, y: 0, z: 0 };
    U.placeOnOrbit(c.orbit, r.t, out);
    return out;
  };
  return r;
}
const pick = (kind, end, others = false) => all.find((a) => a.e.kind === kind && a.w.end === end && (a.system.companions !== undefined) === others);
const [PASS, LEAVES, STAYS, SINKS] = [pick('pass', 'leaves'), pick('caught', 'leaves'), pick('caught', 'stays'), pick('caught', 'sinks')];

// ---- 1b. two readers live, one with a fast TIME, one come late, one dragged back ----
for (const [name, { g, e }] of Object.entries({ PASS, LEAVES, SINKS })) {
  const [a, b, c] = [reader(g, e), reader(g, e), reader(g, e)];
  const end = name === 'PASS' ? 170 : e.minutes * 60 + 60;
  for (let t = -5; t < end; t += 1) a.at(t, 1 / 60);
  const mine = a.at(end, 1 / 60);
  b.t = 12345.6;
  const theirs = b.at(end, 40);
  for (const t of [end + 5, 30, end - 3, 80, end]) c.at(t, 3);
  const dragged = c.systems[e.system].companions.at(-1);
  assert.ok(json(mine) === json(theirs) && json(mine) === json(dragged), `1: ${name}: watched from the start, come late with another TIME, and dragged back: the same sun`);
  assert.ok(json(a.place()) === json(b.place()), `1: ${name}: and it is drawn at the same place`);
}
ok(true, '1: played live: a reader from the start, one come late on another TIME and one who dragged the clock have it in the same place, to the last bit');

// ---- 7. stopped ----
/** The camera square on to the wanderer's plane, `far` out; and the cell a place of the system falls on. */
function lookAt(r, a, far) {
  const s = r.systems[a.e.system];
  const { p, q } = a.w;
  const n = { x: p.y * q.z - p.z * q.y, y: p.z * q.x - p.x * q.z, z: p.x * q.y - p.y * q.x };
  Object.assign(r.camera, { x: s.x - n.x * far, y: s.y - n.y * far, z: s.z - n.z * far, yaw: Math.atan2(n.x, n.z), pitch: Math.asin(Math.max(-1, Math.min(1, n.y))) });
  U.aimCamera(r.camera);
  return (v) => {
    const at2 = { sx: 0, sy: 0, depth: 0 };
    U.project(r.camera, s.x + v.x, s.y + v.y, s.z + v.z, 320, 180, at2);
    return { x: at2.sx, y: at2.sy };
  };
}
const dist = (v) => Math.hypot(v.x, v.y, v.z);
function hold(a, from, out, steps, kept) {
  const r = reader(a.g, a.e, kept);
  for (let t = from - 1; t < from; t += DT) r.at(t, DT);
  const see = lookAt(r, a, a.w.near * 6);
  const place = r.place();
  const cell = see(place);
  const took = L.fatedPress(r.live, r.sky, cell.x, cell.y, r.camera, 320, 180);
  const to = see({ x: place.x * out, y: place.y * out, z: place.z * out });
  r.pointer = { ...to, down: true };
  let t = from;
  let least = Infinity;
  for (let j = 0; j < steps; j += 1) {
    r.at((t += DT), DT);
    least = Math.min(least, dist(r.place()) / a.w.near);
  }
  const heldAt = dist(r.place()) / a.w.near;
  r.pointer = { ...to, down: false };
  let was = r.place();
  let jump = 0;
  for (let j = 0; j < 240; j += 1) {
    r.at((t += DT), DT);
    if (r.off()) break;
    const now = r.place();
    least = Math.min(least, dist(now) / a.w.near);
    jump = Math.max(jump, Math.hypot(now.x - was.x, now.y - was.y, now.z - was.z) / a.w.near);
    was = now;
  }
  return { r, t, took, heldAt, least, jump, after: r.off() ? NaN : dist(r.place()) / a.w.near };
}
{
  // A CAUGHT one pulled out and let go: it leaves, and is gone for good.
  const kept = store();
  const h = hold(LEAVES, 300, 2, 120, kept);
  assert.ok(h.took, '7: a press on a caught sun takes hold of it');
  assert.ok(h.heldAt > 1.5, `7: held out at ${h.heldAt.toFixed(2)} of its orbit, after the hand`);
  assert.ok(h.r.live.stopped.has(LEAVES.e.id) && kept.kept.length === 1 && h.after > h.heldAt, `7: let go outside its orbit it leaves (${h.after.toFixed(2)} and going)`);
  assert.ok(h.least >= 1 - 1e-9 && h.jump < 0.03, `7: never inside its orbit (${h.least.toFixed(3)}), no jump as it is let go (${h.jump.toFixed(3)})`);
  let nearest = Infinity;
  for (let t = h.t; t < h.t + 100; t += 0.5) if (h.r.at(t, 0) !== undefined && !h.r.off()) nearest = Math.min(nearest, dist(h.r.place()) / LEAVES.w.near);
  assert.ok(h.r.off() && nearest >= 1, '7: and it is gone soon after, and never came in');
  h.r.at(300, 0);
  assert.ok(h.r.off(), '7: with the clock dragged back to before it was let go, it is still stopped');
  const again = reader(LEAVES.g, LEAVES.e, kept);
  for (const t of [30, 300, 500]) {
    again.at(t);
    assert.ok(again.off(), '7: and after a reload it never comes');
  }
  // (The reader's store answers a moment after the galaxy is come into: one already in the sky then is taken off.)
  let answer = () => {};
  const slow = reader(LEAVES.g, LEAVES.e, { load: (then) => (answer = () => then([...kept.kept])), save: () => {} });
  slow.at(300);
  assert.ok(!slow.off(), '7: there until the store has answered');
  answer();
  slow.at(301);
  assert.ok(slow.off(), '7: and gone once it has: a stopped one does not come back');
  // Let go on its orbit: it goes back, and is not stopped.
  const back = hold(LEAVES, 300, 1.03, 60);
  const plain = reader(LEAVES.g, LEAVES.e);
  plain.at(back.t);
  assert.ok(!back.r.live.stopped.has(LEAVES.e.id) && json(back.r.place()) === json(plain.place()), '7: let go on its orbit it is back on it, not stopped, to the bit');
  const inwards = hold(LEAVES, 300, 0.2, 60);
  assert.ok(inwards.least >= 1 - 1e-6 && !inwards.r.live.stopped.has(LEAVES.e.id), '7: pushed inwards it stays on its orbit: nobody can put it among the worlds');
  ok(true, `7: a CAUGHT sun taken hold of follows the hand out (to ${h.heldAt.toFixed(2)} orbits), let go there it leaves for good; let go on its orbit it goes back; it cannot be pushed in`);
}
{
  const kept = store();
  const h = hold(PASS, 80, 1.2, 40, kept);
  assert.ok(h.took && h.r.live.stopped.has(PASS.e.id) && kept.kept.length === 1, '7: a PASS taken hold of is stopped');
  assert.ok(h.least >= 1 - 1e-9 && h.jump < 0.03, `7: and goes its own way outside the worlds (${h.least.toFixed(3)}, ${h.jump.toFixed(3)})`);
  const again = reader(PASS.g, PASS.e, kept);
  again.at(100);
  assert.ok(again.off(), '7: a PASS stays stopped after a reload');
  // The WELL near it.
  const w = reader(PASS.g, PASS.e);
  w.at(70);
  const [s, p] = [w.systems[PASS.e.system], w.place()];
  w.sb.well = { x: s.x + p.x * 0.1, y: s.y + p.y * 0.1, z: s.z + p.z * 0.1 };
  let least = Infinity;
  for (let t = 70; t < 200; t += 0.25) {
    w.at(t);
    if (!w.off()) least = Math.min(least, dist(w.place()) / PASS.w.near);
  }
  assert.ok(w.live.stopped.has(PASS.e.id) && least >= 1 - 1e-9 && w.off(), '7: the WELL pulls a PASS off its way, never in among the worlds, and it goes');
  // Its first sun blown up beside it.
  const b = reader(PASS.g, PASS.e);
  for (let t = 60; t < 70; t += 0.25) b.at(t);
  P.nova(b.sb, b.systems[PASS.e.system], PASS.e.system, 8, 0, RANDOM);
  b.at(70.25);
  const from = dist(b.place());
  b.at(80);
  assert.ok(b.live.stopped.has(PASS.e.id) && dist(b.place()) > from, '7: a NOVA of its first sun pushes a PASS off, outwards');
  ok(true, '7: a PASS taken hold of, pulled by the WELL or pushed by a NOVA, goes its own way in this copy only and stays stopped');
}
{
  // One sinking, taken over the worlds: let go it leaves over them.
  const from = SINKS.e.minutes * 60 + 80;
  const h = hold(SINKS, from, 1, 30);
  assert.ok(h.took && h.r.live.stopped.has(SINKS.e.id), '7: a sinking sun can be stopped too');
  let nearest = Infinity;
  for (let t = h.t; t < h.t + 100; t += 0.5) {
    h.r.at(t);
    if (h.r.off()) break;
    const at2 = h.r.place();
    for (const p of SINKS.system.planets) for (let m = 0; m < 24; m += 1) {
      const [c, q] = [Math.cos((m / 24) * Math.PI * 2) * p.a, Math.sin((m / 24) * Math.PI * 2) * p.a];
      nearest = Math.min(nearest, Math.hypot(p.px * c + p.qx * q - at2.x, p.py * c + p.qy * q - at2.y, p.pz * c + p.qz * q - at2.z) / p.a);
    }
  }
  ok(h.r.off() && nearest > 0.4, `7: a sinking sun taken hold of and let go leaves over the worlds (never within ${nearest.toFixed(2)} of a world's own distance)`);
}

// ---- 13. old age ----
{
  const old = (a, from) => {
    const r = reader(a.g, a.e);
    const aged = new Set();
    r.sky.aged = (k) => aged.has(k);
    for (let t = from - 5; t < from; t += 0.25) r.at(t);
    r.sb.how[a.e.system] = P.DWARF;
    aged.add(a.e.system);
    return r;
  };
  const r = old(PASS, 70);
  for (let t = 70; t < 100; t += 0.25) r.at(t);
  const late = reader(PASS.g, PASS.e);
  late.at(99.75);
  assert.ok(!r.live.stopped.has(PASS.e.id) && r.kept.kept.length === 0 && json(r.place()) === json(late.place()), '13: its first sun gone out of old age pushes no PASS off: it goes by for the reader who saw that as for one who comes later');
  const press = (one) => {
    const see = lookAt(one, LEAVES, LEAVES.w.near * 6);
    const cell = see(one.place());
    return L.fatedPress(one.live, one.sky, cell.x, cell.y, one.camera, 320, 180);
  };
  const c = old(LEAVES, 300);
  c.at(300);
  assert.ok(press(c), '13: a caught sun at an old dead sun can be taken hold of');
  const blown = reader(LEAVES.g, LEAVES.e);
  blown.at(299);
  P.nova(blown.sb, blown.systems[LEAVES.e.system], LEAVES.e.system, 8, 0, RANDOM);
  blown.at(300);
  assert.ok(!press(blown), '13: not one at a sun somebody blew up');
  ok(true, '13: a first sun gone out of old age pushes nothing off, and a caught sun there can still be stopped');
}

// ---- 14. let go of while time runs back ----
{
  const r = reader(PASS.g, PASS.e);
  for (let t = 101; t > 100; t -= DT) r.at(t, -DT);
  const cell = lookAt(r, PASS, PASS.w.near * 6)(r.place());
  assert.ok(L.fatedPress(r.live, r.sky, cell.x, cell.y, r.camera, 320, 180), '14: taken hold of with time running back');
  let t = 100;
  r.pointer = { ...cell, down: true };
  for (let j = 0; j < 40; j += 1) r.at((t -= DT), -DT);
  r.pointer = { ...cell, down: false };
  let was = r.place();
  let [there, jump, far] = [0, 0, 0];
  for (let j = 0; j < 95 * 60 && !r.off(); j += 1) {
    r.at((t -= DT), -DT);
    if (r.off()) break;
    const now = r.place();
    jump = Math.max(jump, Math.hypot(now.x - was.x, now.y - was.y, now.z - was.z) / PASS.w.near);
    [there, was, far] = [there + DT, now, dist(now) / PASS.w.near];
  }
  assert.ok(r.live.stopped.has(PASS.e.id) && there > 80 && there < 91 && jump < 0.03 && far > 1.5, `14: let go while time runs back it is there ${there.toFixed(1)} s more (${jump.toFixed(3)} the most in a picture, ${far.toFixed(2)} out at the end)`);
  ok(r.off(), `14: a PASS let go of while time runs back goes its own way and fades over ${there.toFixed(0)} s: it does not vanish`);
}

// ---- 8. put back ----
{
  for (const a of [PASS, LEAVES, STAYS, SINKS, pick('pass', 'leaves', true)]) {
    const r = reader(a.g, a.e);
    const made = json(a.g.systems);
    const reach = r.systems[a.e.system].reach;
    r.at(100);
    assert.ok(!r.off(), '8: it is on');
    assert.equal(r.systems[a.e.system].reach, reach, '8: a system is framed as it was: its reach is the same with a second sun there');
    assert.equal(json(r.systems[a.e.system].companions.slice(0, -1)), json(a.g.systems[a.e.system].companions ?? []), '8: the suns it was born with are there as they were');
    L.fatedRestore(r.live);
    assert.equal(json(r.systems), made, '8: put back, the galaxy is byte for byte as made');
    r.at(100);
    r.at(-30);
    assert.equal(json(r.systems), made, '8: and with the clock dragged to before it');
    if (a.w.end === 'leaves') {
      r.at(100);
      r.at(lastOf(a.w) + 5);
      assert.equal(json(r.systems), made, '8: and after it');
    }
    // One left on by somebody else (a page that went away without a word): the next reader's list and sun are the same.
    r.at(100);
    const next = reader(a.g, a.e, store(), r.systems);
    const fresh = reader(a.g, a.e);
    assert.equal(json(next.at(120)), json(fresh.at(120)), '8: one left on a system changes nobody\'s sun');
    // (The list reads no companions as it is dealt today: this holds it to that.)
    Object.assign(F.BRIEF, { pass: true, caught: true, spike: true });
    assert.equal(json(F.fatedOf(a.g.seed, a.g.n, a.g.kind, r.systems, BURNING)), json(F.fatedOf(a.g.seed, a.g.n, a.g.kind, a.g.systems, BURNING)), '8: nor anybody\'s list');
    Object.assign(F.BRIEF, shipped);
    L.fatedRestore(next.live);
    assert.equal(json(r.systems), made, '8: and is gone with the next restore');
  }
  // Another CYCLE length caps the list otherwise: one no longer in it is taken off.
  const r = reader(PASS.g, PASS.e);
  r.at(100);
  r.live.all = [];
  r.live.cappedFor = NaN;
  r.at(101);
  ok(r.off(), '8: put back byte for byte: by the restore, after it, dragged to before it, left on by another, and dropped by another CYCLE length');
}

// ---- 9. the other kinds' lists ----
{
  for (const g of galaxies) {
    const [on, off] = [listOf(g), listOf(g, false)];
    assert.ok(!off.some(W.isWanderer), '9: off, none is dealt');
    const others = (list) => list.filter((e) => !W.isWanderer(e));
    const slots = new Set(on.filter(W.isWanderer).map((e) => e.id));
    // (One's own slot goes back to an old kind: every event in no such slot is there either way.)
    assert.equal(json(others(on).map((e) => [e.id, e.at])), json(off.filter((e) => !slots.has(e.id)).map((e) => [e.id, e.at])), '9: every other event at its own moment, on or off');
    assert.equal(json(others(on).filter((e) => e.kind === 'spike')), json(off.filter((e) => e.kind === 'spike')), '9: and every spike the same');
  }
  ok(true, '9: over 50 galaxies every other event keeps its place in the list and its moment, and every SPIKE is the same, on or off');
}

// ---- 10. words, mark, flight ----
{
  const r = reader(LEAVES.g, LEAVES.e);
  r.at(390);
  const held = LEAVES.e.minutes;
  const words = W.wanderWords(LEAVES.w, 390);
  assert.equal(words, `CAUGHT 6 MIN AGO · LEAVES IN ${Math.ceil(held - 6.5)}`, '10: the words while it is held');
  const [mark] = L.fatedMarks(r.live, r.sky, r.live.s, MIN, true);
  const s = r.systems[LEAVES.e.system];
  const p = r.place();
  assert.ok(mark.now !== undefined && mark.now.words === words && Math.hypot(mark.x - s.x - p.x, mark.y - s.y - p.y, mark.z - s.z - p.z) < 1e-9, '10: its mark is on it');
  const where = L.wandererAt(r.live, r.sky, LEAVES.e.id);
  GOES.WANDER_AT.of = (sb, id) => (sb === r.sb ? L.wandererAt(r.live, r.sky, id) : null);
  assert.equal(json(GOES.bodyAt(r.sb, r.systems, GOES.WANDER_KEY + LEAVES.e.id)), json(where), '10: the flight finds it by its key');
  // The flight: both suns in the view, all the way; and for the one that stands most above its sun, seen from where the two lie one over the other.
  const up = (a) => { const now = W.wanderAt(a.w, 390); return Math.abs(now.y) / Math.hypot(now.x, now.y, now.z); };
  const STEEP = all.filter((a) => a.e.kind === 'caught' && a.w.end === 'leaves').sort((a, b) => up(b) - up(a))[0];
  assert.ok(up(STEEP) > 0.8, `10: one that stands well above its sun (${up(STEEP).toFixed(2)})`);
  for (const a of [LEAVES, STEEP]) {
    const f = reader(a.g, a.e);
    f.at(390);
    const [q, sun] = [f.place(), f.systems[a.e.system]];
    const flat = Math.hypot(q.x, q.z) || 1;
    const camera = { ...f.camera, x: sun.x + q.x / 2 + (q.x / flat) * 60, y: sun.y + q.y / 2, z: sun.z + q.z / 2 + (q.z / flat) * 60 };
    GOES.WANDER_AT.of = (sb, id) => (sb === f.sb ? L.wandererAt(f.live, f.sky, id, true) : null);
    const go = GOES.startGo({ key: 'fated:x', soon: true, who: [GOES.WANDER_KEY + a.e.id, `s${a.e.system}`], x: sun.x + q.x / 2, y: sun.y + q.y / 2, z: sun.z + q.z / 2, t: 1e9 }, camera, 1, 1);
    for (let t = 390, j = 0; j < 900; j += 1) {
      f.at((t += DT));
      GOES.stepGo(go, f.sb, f.systems, camera, 0, DT, 1, 320);
      if (j < 300) continue;
      U.aimCamera(camera);
      for (const v of [L.wandererAt(f.live, f.sky, a.e.id), sun]) {
        const cell = { sx: 0, sy: 0, depth: 0 };
        U.project(camera, v.x, v.y, v.z, 320, 180, cell);
        assert.ok(cell.depth > 0 && cell.sx > 0 && cell.sx < 320 && cell.sy > 18 && cell.sy < 162, `10: both suns in the picture while it is followed (${cell.sx.toFixed(0)}, ${cell.sy.toFixed(0)})`);
      }
    }
  }
  r.at(lastOf(LEAVES.w) + 5);
  const [gone] = L.fatedMarks(r.live, r.sky, r.live.s, MIN, true);
  assert.ok(gone !== undefined, '10: gone, it still has a mark');
  assert.ok(gone.now === undefined && gone.x === s.x && L.wandererAt(r.live, r.sky, LEAVES.e.id) === null, '10: gone, its mark is on its system');
  assert.ok(W.wanderWords(STAYS.w, 60 * 30).endsWith('IT STAYED') && /PASSING NOW · GONE IN 2/.test(W.wanderWords(PASS.w, 70)) && W.wanderWords(PASS.w, -5) === '', '10: a PASS\'s and a stayer\'s words');
  ok(true, `10: "${words}"; its mark is on it, and the flight from the mark keeps it and its first sun in the picture`);
}

// ---- 12. it pulls nothing ----
{
  const run = (on) => {
    const r = reader(LEAVES.g, LEAVES.e);
    const k = LEAVES.e.system;
    P.releasePlanets(r.sb, r.systems[k], k, 8, 0, 1);
    for (let j = 0; j < 600; j += 1) {
      if (on) r.at(300 + j / 60);
      P.stepSandbox(r.sb, r.systems, r.systems.length, 8, j / 60, 1 / 60, 1, RANDOM);
    }
    return json([r.sb.free.map((b) => [b.x, b.y, b.z, b.vx, b.vy, b.vz]), r.sb.off[k * 3]]);
  };
  const without = run(false);
  ok(without.length > 40 && run(true) === without, '12: a system set loose from its rails goes the very same way with a second sun there: it pulls nothing');
}

// ---- 11. OMEGA's own galaxy, drawn ----
{
  const E = loadTs(at('engine.ts'));
  const K = loadTs(at('knobs.ts'));
  const S = loadTs(at('cyclical/sim.ts'));
  const C = loadTs(at('cyclical/cycle.ts'));
  const D = loadTs(at('cyclical/dive.ts'));
  const H = loadTs(HOOK);
  const SP = loadTs(at('starfieldplus/sim.ts'));
  const { CYCLICAL_DEF } = loadTs(at('cyclical/def.ts'));
  let clock = 0;
  let perf = 0;
  S.CYCLICAL_CLOCK.now = () => clock;
  S.CYCLICAL_CLOCK.perf = () => (perf += 0.25);
  const [CYCLE, DOT] = [200, 3];
  const env = { w: 320, h: 180, pointer: null, solids: [], random: RANDOM, ground: 0 };
  const v = K.parseValues(CYCLICAL_DEF, { ...CYCLICAL_DEF.defaults, twinkle: 0, crowd: 0 });
  const into = (share, dot = DOT) => {
    clock = C.CYCLE_EPOCH + (CYCLE + share) * 3_600_000;
    const state = D.omegaEngine.init(env, v);
    D.omegaEngine.step(state, v, env);
    D.dive(state, dot, v, env);
    for (let k = 0; k < 900 && state.rung !== 'galaxy'; k += 1) D.omegaEngine.step(state, v, env);
    for (let k = 0; k < 3000 && (k === 0 || (state.galaxy !== null && H.fatedWaits(state.galaxy))); k += 1) D.omegaEngine.step(state, v, env);
    return state;
  };
  Object.assign(F.BRIEF, { pass: false, caught: false, spike: true });
  const off = into(0.5);
  const live0 = H.FATED_OF.get(off.galaxy);
  assert.ok(!live0.all.some(W.isWanderer) && live0.wanderers.size === 0, '11: off, no galaxy has one');
  Object.assign(F.BRIEF, { pass: true, caught: true });
  const first = into(0.5);
  const e = H.FATED_OF.get(first.galaxy).events.find((x) => x.kind === 'caught');
  assert.ok(e !== undefined, '11: a caught sun in the galaxy gone into');
  // ---- 19. each comes to a sun that burns while it is there, the same for everybody ----
  {
    const N = loadTs(at('starfieldplus/sun-now.ts'));
    const dealt = [];
    let [moved, all] = [0, 0];
    for (const dot of [3, 40, 77, 114, 151, 188]) {
      const one = into(0.5, dot);
      if (one.galaxy === null || one.rung !== 'galaxy') continue;
      assert.ok(!H.fatedWaits(one.galaxy), '19: its second suns have stopped waiting');
      const lived = N.livedBy(one.galaxy);
      if (lived === null) continue;
      const list = H.FATED_OF.get(one.galaxy);
      for (const x of list.all.filter(W.isWanderer)) {
        all += 1;
        for (const f of [x.at, Math.min(0.99, x.at + x.minutes / 60)]) assert.equal(N.sunNow(lived.book, x.system, f).state, 'shining', `19: ${x.id} comes to a sun that burns (${f.toFixed(3)})`);
        if (list.all.filter((y) => y.system === x.system).length > 1) moved += 1;
      }
      dealt.push(JSON.stringify(list.all.map((x) => [x.id, x.system, x.end])));
      const again = into(0.3, dot);
      if (again.galaxy !== null && again.rung === 'galaxy') assert.equal(JSON.stringify(H.FATED_OF.get(again.galaxy).all.map((x) => [x.id, x.system, x.end])), dealt[dealt.length - 1], '19: who comes at another hour finds the same');
    }
    assert.ok(all >= 5 && moved === 0, `19: ${all} second suns in ${dealt.length} galaxies, none at a sun with another crash of its own (${moved})`);
  }
  const stepAt = (state, sec) => {
    clock = C.CYCLE_EPOCH + (CYCLE + e.at + sec / 3600) * 3_600_000;
    D.omegaEngine.step(state, v, env);
  };
  const state = into(e.at - 20 / 3600);
  SP.goTo(state.galaxy, e.system, v);
  for (let j = 0; j < 900; j += 1) stepAt(state, -15 + j / 60);
  // (Far enough out for its way in to cross the picture; its brightest cell round where it is, second by second.)
  state.galaxy.visit.zoom *= 5;
  const palette = Object.fromEntries(E.DYES.map((name) => [name, E.pixel(255, name === 'tangerine' ? 147 : 157, name === 'tangerine' ? 104 : 162)]));
  const pixels = new Uint32Array(320 * 180);
  const live = H.FATED_OF.get(state.galaxy);
  const light = (c) => (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255);
  const seen = [];
  for (let sec = 1; sec <= 75; sec += 1) {
    for (let j = 1; j <= 4; j += 1) stepAt(state, sec - 1 + j / 4);
    D.omegaEngine.render(state, v, pixels, palette, env);
    const sun = L.fatedSeen(live, H.fatedSky(state.galaxy), state.galaxy.camera, 320, 180).suns[0];
    if (sun === undefined || sun.at === null) continue;
    const [x, y] = [Math.floor(sun.at.x), Math.floor(sun.at.y)];
    if (x < 1 || y < 1 || x > 318 || y > 178) continue;
    seen.push([sec, sun.light, light(pixels[y * 320 + x])]);
  }
  assert.ok(seen.length > 30, `11: seen for ${seen.length} s of its coming`);
  const early = seen.filter(([, l]) => l < 0.12).map(([, , c]) => c);
  const full = seen.filter(([, l]) => l > 0.98).map(([, , c]) => c);
  const mean = (list) => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);
  assert.ok(early.length > 0 && full.length > 0 && mean(early) < 0.45 * mean(full), `11: a cell that switches on: ${mean(early).toFixed(0)} in its first seconds, ${mean(full).toFixed(0)} when it is whole`);
  // Its mark clicked while its own system is visited: how wide a system is drawn goes by how far off the view stands, and the view stands off by how wide the two are drawn.
  {
    const FLOWN = into(e.at - 20 / 3600);
    const of = H.FATED_OF.get(FLOWN.galaxy);
    SP.goTo(FLOWN.galaxy, e.system, v);
    let t = 60;
    const placeNow = () => L.fatedSeen(of, H.fatedSky(FLOWN.galaxy), FLOWN.galaxy.camera, 320, 180).suns[0]?.at ?? null;
    for (let j = 0; j < 700; j += 1) {
      stepAt(FLOWN, (t += 1 / 60));
      D.omegaEngine.render(FLOWN, v, pixels, palette, env);
    }
    D.omegaEngine.marks(FLOWN, v, env);
    D.omegaEngine.action(FLOWN, `${loadTs(at('marks.ts')).GO_ACTION}fated:${e.id}`, v, env);
    let [was, most, looks] = [null, 0, 0];
    for (let j = 0; j < 600; j += 1) {
      stepAt(FLOWN, (t += 1 / 60));
      D.omegaEngine.render(FLOWN, v, pixels, palette, env);
      const now = placeNow();
      // (Its flight takes under two seconds, and the turn to it some more.)
      if (j > 240 && now !== null && was !== null) [most, looks] = [Math.max(most, Math.hypot(now.x - was.x, now.y - was.y)), looks + 1];
      was = now === null ? null : { ...now };
    }
    assert.ok(FLOWN.go !== undefined && looks > 300, `11: the view is still held by its mark (${looks} looks)`);
    assert.ok(most < 1, `11: the view from its mark stands still: the sun moves ${most.toFixed(2)} cells at most from one picture to the next`);
    if (process.env.SUNS_SAY) console.log('STILL', most, looks);
    // And a press where it is drawn takes hold of it.
    const { x, y } = placeNow();
    of.sun = null;
    D.omegaEngine.press(FLOWN, x, y, v, env, false);
    assert.equal(of.sun?.id, e.id, '11: a press on it, in the view from its mark, takes hold of it');
    of.sun = null;
  }
  // Its mark clicked from the open galaxy, and while another sun is visited (near it, and from far out): both suns are in the picture and lit, and nothing leaps as the flight begins.
  for (const [from, out] of [['the open galaxy', 0], ['another sun', 1], ['another sun, from far out', 400]]) {
    const st = into(e.at + 20 / 3600);
    const g = st.galaxy;
    const of = H.FATED_OF.get(g);
    const sky = H.fatedSky(g);
    let t = 180;
    const on = (n) => { for (let j = 0; j < n; j += 1) stepAt(st, (t += 1 / 60)); };
    const me = g.systems[e.system];
    const away = (q) => Math.hypot(q.x - me.x, q.y - me.y, q.z - me.z);
    const other = g.systems.reduce((best, q, k) => (k !== e.system && g.sb.how[k] === 0 && (best < 0 || away(q) < away(g.systems[best])) ? k : best), -1);
    g.visit = null;
    if (out > 0) SP.goTo(g, other, v);
    on(700);
    if (out > 1) { g.visit.zoom *= out; on(300); }
    D.omegaEngine.render(st, v, pixels, palette, env);
    D.omegaEngine.marks(st, v, env);
    const eye = () => { const c = SP.galaxyCameraOf(g); return [c.x, c.y, c.z, c.yaw, c.pitch]; };
    const was = eye();
    D.omegaEngine.action(st, `${loadTs(at('marks.ts')).GO_ACTION}fated:${e.id}`, v, env);
    assert.ok(st.go !== undefined, `11: from ${from}: its mark is flown to`);
    eye().forEach((n, i) => assert.ok(Math.abs(n - was[i]) < 1e-3, `11: from ${from}: the click moves nothing by itself (${(n - was[i]).toFixed(4)})`));
    // (Drawn at every step, as a page does: how wide a system is drawn is settled by the drawing, and the flight stands off by it.)
    for (let j = 0; j < 600; j += 1) {
      on(1);
      D.omegaEngine.render(st, v, pixels, palette, env);
    }
    assert.equal(g.sb.pins[e.system], 1, `11: from ${from}: the sun flown to is never one the SKY dial leaves out`);
    const second = L.fatedSeen(of, sky, g.camera, 320, 180).suns[0];
    if (process.env.SUNS_SAY) console.log('FLOWN', from, JSON.stringify({ visit: g.visit?.system ?? null, ruler: g.ruler.of, dist: st.go?.dist, gear: g.gear[e.system], at: second?.at, host: second?.host }));
    for (const [who, p] of [['it', second?.at], ['the sun it goes round', second?.host]]) {
      assert.ok(p != null && p.x > 2 && p.y > 2 && p.x < 317 && p.y < 177, `11: from ${from}: ${who} is in the picture (${JSON.stringify(p ?? null)})`);
      let most = 0;
      for (let y = -2; y <= 2; y += 1) for (let x = -2; x <= 2; x += 1) most = Math.max(most, light(pixels[(Math.floor(p.y) + y) * 320 + Math.floor(p.x) + x]));
      assert.ok(most > 300, `11: from ${from}: ${who} can be seen there (light ${most} of 765)`);
    }
  }
  // On a theme's tinted desk an empty cell shows the desk: its glow is laid over that, and leaves no dark patch.
  {
    const tinted = E.pixel(48, 20, 6);
    env.ground = tinted;
    stepAt(state, 75.1);
    D.omegaEngine.render(state, v, pixels, palette, env);
    const sun = L.fatedSeen(live, H.fatedSky(state.galaxy), state.galaxy.camera, 320, 180).suns[0];
    let [dark, lit] = [0, 0];
    for (let y = Math.floor(sun.at.y) - 20; y <= sun.at.y + 20; y += 1) for (let x = Math.floor(sun.at.x) - 20; x <= sun.at.x + 20; x += 1) {
      if (x < 0 || y < 0 || x >= 320 || y >= 180) continue;
      const c = pixels[y * 320 + x];
      if (c !== 0 && light(c) < 0.9 * light(tinted)) dark += 1;
      if (light(c) > 1.3 * light(tinted)) lit += 1;
    }
    assert.ok(lit > 40 && dark < 4, `11: a dark patch round it on a tinted desk (${dark} cells darker than the desk, ${lit} lit)`);
    env.ground = 0;
  }
  // Its mark as the page has it: kept, red, whatever has come since, and named for the flight.
  const markOf = () => H.fatedCandidates(state.galaxy, 0, 1, 1e9).find((c) => c.key === `fated:${e.id}`);
  let mark = markOf();
  assert.ok(mark !== undefined && mark.soon && mark.who[0] === GOES.WANDER_KEY + e.id && mark.t > 0, '11: its mark is red while it is there, and names it');
  live.events.unshift(...Array.from({ length: 9 }, (_, i) => ({ ...e, kind: 'comet', id: `x.0.${900 + i}`, at: live.s - 1e-6 })));
  live.events.sort((a, b) => a.at - b.at);
  assert.ok(markOf() !== undefined, '11: nine crashes later it still has its mark');
  live.events = live.events.filter((x) => !x.id.startsWith('x.'));
  // Held out from its orbit: the flight's place for it does not move with the hand.
  const own = GOES.bodyAt(state.galaxy.sb, state.galaxy.systems, mark.who[0]);
  live.wanderers.get(e.id).off = { x: 5, y: 0, z: 0 };
  stepAt(state, 75);
  const held = GOES.bodyAt(state.galaxy.sb, state.galaxy.systems, mark.who[0]);
  assert.ok(own !== null && Math.hypot(held.x - own.x, held.y - own.y, held.z - own.z) < 0.5, '11: the flight holds still while the hand moves it');
  stepAt(state, e.minutes * 60 + 200);
  mark = markOf();
  assert.ok(mark !== undefined && !mark.soon && !mark.who[0].startsWith(GOES.WANDER_KEY), '11: gone, its mark is a past one');
  // ---- 15. drawn wherever it is in view ----
  {
    const g = state.galaxy;
    const one = () => live.wanderers.get(e.id);
    const V3 = (a, b, f) => ({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f });
    const sunAt = () => {
      const p = L.wandererAt(live, H.fatedSky(g), e.id);
      H.fatedSky(g).frame?.(p, e.system);
      return p;
    };
    const hostAt = () => {
      const s = g.systems[e.system];
      const p = { x: s.x + g.sb.off[e.system * 3], y: s.y + g.sb.off[e.system * 3 + 1], z: s.z + g.sb.off[e.system * 3 + 2] };
      H.fatedSky(g).frame?.(p, e.system);
      return p;
    };
    // Its cell, and how many round it are lit more than with none there, the camera at `from` and looking at `to`.
    const LI = loadTs(LISTS);
    const cells = new Uint32Array(320 * 180);
    // (`to` null: at the second sun where it is drawn from there: how wide a system is drawn goes by how near you are, so it is aimed at again.)
    const from = (pos, to) => {
      const c = g.camera;
      const given = pos;
      for (let j = 0; j < 12; j += 1) {
        if (typeof given === 'function') pos = given(sunAt(), hostAt());
        const at2 = to ?? sunAt();
        const d = { x: at2.x - pos.x, y: at2.y - pos.y, z: at2.z - pos.z };
        Object.assign(c, { x: pos.x, y: pos.y, z: pos.z, yaw: Math.atan2(d.x, d.z), pitch: Math.asin(d.y / Math.hypot(d.x, d.y, d.z)) });
        U.aimCamera(c);
        D.omegaEngine.render(state, v, cells, palette, env);
      }
      const seenOf = (p) => { const o = { sx: 0, sy: 0, depth: 0 }; U.project(c, p.x, p.y, p.z, 320, 180, o); return o; };
      const [sun, host] = [seenOf(sunAt()), seenOf(hostAt())];
      let glow = 0;
      for (let y = Math.floor(sun.sy) - 6; y <= sun.sy + 6; y += 1) for (let x = Math.floor(sun.sx) - 6; x <= sun.sx + 6; x += 1) if (x >= 0 && y >= 0 && x < 320 && y < 180 && light(cells[y * 320 + x]) > 60) glow += 1;
      let rad = -1;
      for (let n = 0; n < LI.drawnLast.is; n += 1) if (LI.scratch.kind[n] === 0 && LI.scratch.which[n] === -(e.system * 4 + g.systems[e.system].companions.length)) rad = LI.scratch.rad[n] * LI.scratch.depth[n];
      return { cell: light(cells[Math.floor(sun.sy) * 320 + Math.floor(sun.sx)]), glow, rad, sun, host };
    };
    stepAt(state, 400);
    const [W0, H0] = [sunAt(), hostAt()];
    const span = Math.hypot(W0.x - H0.x, W0.y - H0.y, W0.z - H0.z);
    const back = V3(W0, H0, 1.4);
    const plain = from(back, null);
    assert.ok(plain.host.depth > 0 && plain.cell > 300 && plain.glow > 60, `15: seen past its first sun: its cell ${plain.cell}, ${plain.glow} lit round it`);
    // (Nearer than that the system is drawn at its true width: farther behind you than its own worlds reach.)
    const reach = g.systems[e.system].reach * loadTs(at('starfieldplus/stretch.ts')).RATIOS.SUN;
    const behind = from((sun, host) => V3(sun, host, 0.4), null);
    assert.ok(behind.host.depth < -reach * 1.05, `15: its first sun farther behind than its worlds reach (${behind.host.depth.toFixed(0)}, ${reach.toFixed(0)})`);
    assert.ok( behind.cell > 300 && behind.glow > 60, `15: its first sun behind you: its cell ${behind.cell}, ${behind.glow} lit round it`);
    // In front of you still, but off the picture, past where its own worlds reach: from beside the line between them.
    const beside = from((sun, host) => {
      const [x, z] = [sun.x - host.x, sun.z - host.z];
      return { x: host.x + x * 0.15 + z * 0.55, y: host.y - 0.1 * (sun.y - host.y), z: host.z + z * 0.15 - x * 0.55 };
    }, null);
    const past = (reach * g.camera.focal) / beside.host.depth;
    assert.ok(beside.host.depth > 1 && (beside.host.sx < -past || beside.host.sx > 320 + past), `15: its first sun ahead but off the picture, and its worlds with it (${beside.host.sx.toFixed(0)}, ${beside.host.depth.toFixed(0)} ahead, they reach ${past.toFixed(0)})`);
    assert.ok(beside.cell > 300 && beside.glow > 60, `15: its first sun off the side of the picture: its cell ${beside.cell}, ${beside.glow} lit round it`);
    // Its first sun burnt out; and taken away.
    const how = g.sb.how[e.system];
    g.sb.how[e.system] = P.DWARF;
    const dead = from(back, null);
    assert.ok(dead.cell > 300 && dead.glow > 60 && Math.abs(dead.rad - plain.rad) < 1e-3 * plain.rad, `15: at a burnt-out sun: its cell ${dead.cell}, ${dead.glow} lit round it, as big as it is (${dead.rad.toFixed(3)}, ${plain.rad.toFixed(3)})`);
    g.sb.how[e.system] = P.GONE;
    const lost = from(back, null);
    assert.ok(lost.cell > 300 && lost.glow > 60, `15: its first sun gone: its cell ${lost.cell}, ${lost.glow} lit round it`);
    g.sb.how[e.system] = how;
    // A system born with two, the second sun brightening off the picture: the born one keeps its light.
    const born = { role: 'wide', mass: 0.6, radius: 0.6, heat: 0.5, apart: 0, orbit: { ...one().sun.orbit, a: one().w.outer * 1.2, px: -one().sun.orbit.px, py: -one().sun.orbit.py, pz: -one().sun.orbit.pz, m0: 0, n: 0, e: 0 }, planets: [] };
    const system = g.systems[e.system];
    const with2 = [born, one().sun];
    const shown = (l) => {
      one().suns = system.companions = with2;
      one().now.light = l;
      const at2 = { x: H0.x + (H0.x - W0.x) * 0.3, y: H0.y + (H0.y - W0.y) * 0.3, z: H0.z + (H0.z - W0.z) * 0.3 };
      from(at2, V3(W0, H0, 2));
      const it = Array.from({ length: LI.pairPick.n }, (_, i) => i).filter((i) => LI.pairPick.k[i] === e.system);
      return it.map((i) => light(cells[Math.floor(LI.pairPick.sy[i]) * 320 + Math.floor(LI.pairPick.sx[i])]));
    };
    const [half, whole] = [shown(0.2), shown(1)];
    assert.ok(half.length === 1 && whole.length === 1 && half[0] === whole[0] && whole[0] > 100, `15: the sun a system was born with keeps its light while a second one brightens out of sight (${half}, ${whole})`);
    system.companions = one().made;
    one().suns = null;
    stepAt(state, 401);
    ok(true, `15: drawn wherever it is in view: its first sun behind you (${behind.cell}), off the picture (${beside.cell}), burnt out (${dead.cell}, its own size) or gone (${lost.cell}); a born one is never dimmed for it`);
  }

  {
    const [how, sky] = [state.galaxy.sb.how, H.fatedSky(state.galaxy)];
    const dead = state.galaxy.systems.map((_, k) => k).filter((k) => how[k] === P.DWARF);
    assert.ok(dead.length > 0 && dead.every((k) => sky.aged?.(k) === true) && state.galaxy.systems.every((_, k) => how[k] !== P.WHOLE || sky.aged?.(k) !== true), `13: in the galaxy itself, every sun gone out of old age is known as one (${dead.length} of them)`);
  }
  // A gas giant there, followed, looked at from the second sun's side: that side is lit in the picture itself, and dark with none there.
  {
    // (Dot 55 of the same cycle: a caught sun at 0.477 at a system whose first sun still burns, its outermost world a gas giant.)
    // (The first from it on that has all this: which sun is born when goes by how long a galaxy lives, and on the map that gathers gently dot 55's has another life.)
    const RAILS = loadTs(at('cyclical/rails.ts'));
    let other = null;
    let tried = 0;
    for (let d = 55; other === null && tried < 40; d += 1) {
      const lives = RAILS.makeCycle(0, CYCLE);
      if (!(lives.swallow[d] > 0.477 + 0.2 && lives.ignite[d] < 0.4)) continue;
      tried += 1;
      const one = into(0.477, d);
      if (one.rung !== 'galaxy') continue;
      const e = H.FATED_OF.get(one.galaxy).events.find((x) => x.kind === 'caught' && Math.abs(x.at - 0.477) < 0.08);
      if (e === undefined || one.galaxy.sb.how[e.system] !== P.WHOLE || !(one.galaxy.systems[e.system].planets.at(-1)?.radius > 0.36)) continue;
      other = one;
    }
    assert.ok(other !== null, `16: a galaxy with all that (${tried} looked at)`);
    const g = other.galaxy;
    const its = H.FATED_OF.get(g);
    const ev = its.events.find((x) => x.kind === 'caught');
    const system = g.systems[ev.system];
    const p = system.planets.length - 1;
    const giant = system.planets[p];
    assert.ok(g.sb.how[ev.system] === P.WHOLE && giant.radius > 0.36, '16: a burning sun and a gas giant to look at');
    const stepTo = (sec) => { clock = C.CYCLE_EPOCH + (CYCLE + ev.at + sec / 3600) * 3_600_000; D.omegaEngine.step(other, v, env); };
    SP.goTo(g, ev.system, v, p);
    let sec = 285;
    for (let j = 0; j < 700; j += 1) stepTo((sec += 1 / 60));
    const facing = () => {
      const at2 = U.placeOnOrbit(giant, SP.simTime(g), { x: 0, y: 0, z: 0 });
      const o = its.wanderers.get(ev.id).now;
      const d = { x: at2.x - o.x, y: at2.y - o.y, z: at2.z - o.z };
      Object.assign(g.visit, { yaw: Math.atan2(d.x, d.z), pitch: Math.max(-1.2, Math.min(1.2, Math.asin(d.y / Math.hypot(d.x, d.y, d.z)))) });
    };
    // (ONE WORLD CLOCK: at the hour this was chosen at, its two suns 70 degrees apart; at the shared one they are 32, and its first sun lights that side already.)
    { const by = 11.8 - SP.simTime(g); g.t += by; g.simT += by; g.heldT -= by; g.heldClock -= by; g.heldAir -= by; }
    g.visit.aside = undefined;
    for (let j = 0; j < 200; j += 1) { facing(); stepTo(sec); }
    const shot = () => { const px = new Uint32Array(320 * 180); D.omegaEngine.render(other, v, px, palette, env); return px; };
    const both = shot();
    const [cx, cy, cr] = [g.pickX[p], g.pickY[p], g.pickR[p]];
    const list = system.companions;
    delete system.companions;
    const one = shot();
    system.companions = list;
    let [ball, lit] = [0, 0];
    for (let i = 0; i < both.length; i += 1) if (Math.hypot((i % 320) + 0.5 - cx, Math.floor(i / 320) + 0.5 - cy) < cr * 0.95) { ball += 1; if (light(both[i]) > 1.25 * light(one[i])) lit += 1; }
    assert.ok(cr > 20 && ball > 1000 && lit > 0.15 * ball, `16: a gas giant followed is lit by the second sun in OMEGA's own picture (${lit} of ${ball} cells brighter, ${cr.toFixed(0)} cells across its half)`);
    ok(true, `16: in OMEGA's own picture a gas giant followed, seen from the second sun's side, has ${lit} of ${ball} cells lit by it that are dark with one sun`);
  }

  // Two readers in the whole galaxy: one from the start, one come in later.
  // (The hand that held it out above has let go: back on its own way, which takes it some seconds. Each reader with a copy of the galaxy's suns of his own, or this compares one with itself.)
  for (let j = 0; j < 2000 && Math.hypot(live.wanderers.get(e.id).off.x, live.wanderers.get(e.id).off.y, live.wanderers.get(e.id).off.z) > 0; j += 1) stepAt(state, 400);
  stepAt(state, 400);
  const his = json(state.galaxy.systems[e.system].companions);
  const late = into(e.at + 395 / 3600);
  stepAt(late, 400);
  assert.ok(his !== undefined && his.length > 20, '11: the first reader has a second sun to compare');
  assert.equal(json(late.galaxy.systems[e.system].companions), his, '11: two readers in the whole galaxy have the same second sun');
  Object.assign(F.BRIEF, shipped);
  ok(true, `11: drawn in OMEGA's own galaxy: its cell goes from ${mean(early).toFixed(0)} to ${mean(full).toFixed(0)} as it brightens; the same for a reader come late; off, none`);
}

// ---- 16. a gas giant lit by both ----
{
  const LI = loadTs(LISTS);
  const CL = loadTs(CLOSE);
  const GI = loadTs(GIANTS);
  const E = loadTs(at('engine.ts'));
  const [W2, H2, R] = [220, 220, 90];
  const fr = { rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: 1 };
  const a = LEAVES;
  // The world at `where`, its first sun to its left and the second one to its right, `share` of its disc there.
  const world = { x: 10, y: 0, z: 0 };
  const INK = E.pixel(255, 60, 40);
  const lightOf = (share, own = false) => {
    const sun = W.asCompanion(a.w, { x: 22, y: 0, z: 0, radius: a.w.radius * share, light: 1, rail: 1, doing: 'held' });
    LI.scratch.two[0] = 0;
    LI.twoLight(a.system, [sun], world, 0, 0, fr);
    return own ? LI.twoAt(0) : LI.twoAt(0, () => INK);
  };
  const [COLOUR, NIGHT, WHITE] = [E.pixel(150, 150, 150), E.pixel(20, 20, 20), E.pixel(250, 250, 250)];
  const frame = [1, 0, 0, 0, -1, 0, 0, 0, 1];
  const disc = (two) => {
    const px = new Uint32Array(W2 * H2);
    CL.bandedDisc(px, W2, H2, W2 / 2, H2 / 2, R, -1, 0, 0, COLOUR, NIGHT, 5, 0, 0, 7, WHITE, 0, Math.PI / 2, frame, two);
    return px;
  };
  const right = (px, test) => { let n = 0; for (let y = 0; y < H2; y += 1) for (let x = W2 / 2 + 20; x < W2; x += 1) if (px[y * W2 + x] !== 0 && test(px[y * W2 + x])) n += 1; return n; };
  const red = (c) => (c & 255) > ((c >>> 8) & 255) + 15;
  const day = (c) => (c & 255) > 45;
  const MK = loadTs(at('starfieldplus/draw-marks.ts'));
  /** The same world farther off, a flat lit disc. */
  const small = (two) => { const px = new Uint32Array(W2 * H2); MK.litDisc(px, W2, H2, W2 / 2, H2 / 2, R, -1, 0, 0, COLOUR, NIGHT, two); return px; };
  const all2 = right(disc(undefined), () => true);
  const sum = (px) => { let n = 0; right(px, (c) => ((n += c & 255), true)); return n; };
  // Its swelling as it is played, a quarter of a second at a time: the light of that side, close up and farther off.
  const opens = [disc, small].map((draw) => {
    const [none, whole] = [sum(draw(undefined)), sum(draw(lightOf(1)))];
    let [was, step] = [none, 0];
    for (let t = W.BRIGHTEN_S; t <= W.BRIGHTEN_S + W.SWELL_S; t += 0.25) {
      const lit = sum(draw(lightOf(W.wanderAt(a.w, t).radius / a.w.radius)));
      assert.ok(lit >= was - 0.005 * (whole - none), '16: it only opens');
      [step, was] = [Math.max(step, (lit - was) / (whole - none)), lit];
    }
    assert.ok(whole > 1.1 * none && step < 0.08, `16: the second lit side comes with the sun: at most ${(step * 100).toFixed(1)}% of it in a quarter of a second (${none} to ${whole})`);
    return step;
  });
  const both = disc(lightOf(1));
  assert.ok(right(both, red) > 0.9 * right(both, day) && right(both, day) > 0.8 * all2, `16: its whole side lit, in that sun's own colour (${right(both, red)} of ${right(both, day)} cells)`);
  // The clouds over it, and low down among them (looked at from over its own dark side).
  const cloud = new Float32Array(24 * 48).fill(1);
  const clouds = (two) => { const px = disc(two); CL.cloudDisc(px, W2, H2, W2 / 2, H2 / 2, R, -1, 0, 0, COLOUR, NIGHT, WHITE, 0, Math.PI / 2, cloud, new Float32Array(24 * 48), 24, 48, 0, frame, two); return px; };
  const pale = (c) => (c & 255) > 105;
  assert.ok(right(clouds(lightOf(1)), pale) > 0.1 * all2 && right(clouds(undefined), pale) === 0, '16: its clouds are lit on that side too');
  const low = (two) => { const px = new Uint32Array(W2 * H2); const over = { x: 0, y: 0, z: -1, cut1: 0, cut2: 0, lit1: 1, lit2: two?.lit2 ?? 0, ink: INK }; GI.cloudTops(px, W2, H2, W2 / 2, 700, 640, 1, { colour: COLOUR, night: NIGHT, white: WHITE, which: 7, bands: 5, lx: 0, ly: 0, lz: 1, frame, away: 1.05, focal: 200, air: 0, day: 0, clock: 0, two: two === undefined ? undefined : over }); return px; };
  const count = (px, test) => px.reduce((n, c) => n + (c !== 0 && test(c) ? 1 : 0), 0);
  const [dark, lit] = [low(undefined), low(lightOf(1))];
  assert.ok(count(dark, day) === 0 && count(lit, red) > 0.5 * count(lit, () => true), `16: low over its dark side the second sun lights the clouds, in its colour (${count(lit, red)} of ${count(lit, () => true)}; with one sun ${count(dark, day)})`);
  ok(true, `16: a gas giant is lit by both: the second side opens over ${W.SWELL_S} s, never more than ${(100 * Math.max(...opens)).toFixed(1)}% of its light in a quarter of a second, in that sun's colour, on its bands, its clouds and low down`);
}

// ---- 17. a third sun ----
{
  const LI = loadTs(LISTS);
  const E = loadTs(at('engine.ts'));
  const fr = { rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: 1 };
  const inks = (heat) => (heat < 0.5 ? E.pixel(255, 90, 60) : E.pixel(180, 200, 255));
  const sun = (x, y, heat, shows) => { const c = W.asCompanion(LEAVES.w, { x, y, z: 0, radius: 0.6, light: 1, rail: 1, doing: 'held' }); const made = { ...c, radius: 0.6, heat, orbit: { ...c.orbit } }; if (shows === undefined) delete made.shows; else made.shows = shows; return made; };
  const world = { x: 10, y: 0, z: 0 };
  const host = { ...LEAVES.system, companions: [] };
  const second = (pair) => { LI.scratch.two[0] = 0; LI.twoLight(host, pair, world, 0, 0, fr); return { ...LI.twoAt(0, inks) }; };
  const born = sun(10, -14, 0.4);
  let [was, turn, ink, lit, went] = [null, 0, 0, 0, 0];
  // The passing one comes from far to near, from a side square to the born one's: 400 pictures of it.
  for (let k = 0; k <= 400; k += 1) {
    const now = second([born, sun(10 + 40 - 32 * (k / 400), 0, 0.6, 1)]);
    if (was !== null) {
      turn = Math.max(turn, Math.hypot(now.x - was.x, now.y - was.y, now.z - was.z));
      ink = Math.max(ink, ...[0, 8, 16].map((b) => Math.abs(((now.ink >>> b) & 255) - ((was.ink >>> b) & 255))));
      lit = Math.max(lit, Math.abs(now.lit2 - was.lit2));
    } else went = now.x;
    was = now;
  }
  assert.ok(went < 0.01 && was.x > 0.99, `17: it goes over from the born one to the passing one (${went.toFixed(2)} to ${was.x.toFixed(2)})`);
  assert.ok(turn < 0.06 && ink < 8 && lit < 0.02, `17: evenly: its way ${turn.toFixed(3)} at most from one picture to the next, its colour ${ink} of 255, its brightness ${lit.toFixed(3)}`);
  const far = second([born, sun(10 + 40, 0, 0.6, 1)]);
  assert.deepEqual({ ...far }, { ...second([born]) }, '17: one less than half as bright changes nothing');
  // On opposite sides of the world and as bright: still a second side, as bright as either's.
  const opposite = second([sun(10, -14, 0.4), sun(10.5, 14, 0.4, 1)]);
  assert.ok(opposite.lit2 > 0.95 * second([born]).lit2 && Math.abs(Math.hypot(opposite.x, opposite.y, opposite.z) - 1) < 1e-3, `17: two of them on opposite sides do not put each other out (${opposite.lit2.toFixed(2)})`);
  // In the sky: both, each its own way and colour.
  const s = LI.scratch;
  for (const [n, which, system] of [[0, 5, 5], [1, -(5 * 4 + 1), -1], [2, -(5 * 4 + 2), -1], [3, -(6 * 4 + 1), -1]]) [s.kind[n], s.which[n], s.system[n], s.sx[n], s.sy[n], s.rad[n]] = [0, which, system, n * 10, 7, 1.5];
  const seen = LI.othersSeen({ ...host, companions: [born, sun(24, 0, 0.6, 0.5)] }, 5, world, 0, fr, 4, inks);
  assert.ok(seen.length === 2 && seen[0].x === 10 && seen[1].x === 20 && seen[0].dy > 0.99 && seen[1].dx > 0.99 && seen[0].ink === inks(0.4) && seen[1].ink === inks(0.6) && seen[1].shows === 0.5 && seen[1].lit < seen[0].lit && seen[0].shows === 1, `17: from the ground both of them are in the sky, each where it is and as itself (${JSON.stringify(seen)})`);
  ok(true, `17: a third sun passing a born pair takes the second light over evenly (${turn.toFixed(3)} of its way a picture at most); both are in the sky`);
}

// ---- 18. moons, and a giant's ring ----
{
  const LI = loadTs(LISTS);
  const GI = loadTs(GIANTS);
  const E = loadTs(at('engine.ts'));
  const MO = loadTs(MOONS);
  const camera = { x: 0, y: 0, z: -40, yaw: 0, pitch: 0, focal: 300, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: 1 };
  const system = LEAVES.system;
  const planet = system.planets.find((p) => p.moons.length > 0) ?? { ...system.planets[0], moons: [{ a: 1.2, e: 0, px: 1, py: 0, pz: 0, qx: 0, qy: 1, qz: 0, m0: 0, n: 0.1, radius: 0.1, tone: 0.3 }] };
  const c = W.asCompanion(LEAVES.w, { x: 0, y: 30, z: 0, radius: 0.6, light: 1, rail: 1, doing: 'held' });
  const state = { features: { omega: true }, t: 0, simT: 0, simRate: 1, gear: [], moonGear: [], systems: [system], sb: { off: new Float64Array(9), far: [], how: [0], grown: [1], moving: [] }, visit: null, ruler: { g: 1 }, drawnSize: 1 };
  const run = (pair) => {
    Object.assign(LI.at, { x: 10, y: 0, z: 0 });
    LI.scratch.two.fill(0);
    LI.moonPick.n = 0;
    return MO.drawMoons({ state, w: 320, h: 180, camera, black: E.pixel(0, 0, 0), planetColour: () => E.pixel(150, 150, 150), size: 1, focal: 300, drawn: 0, blooming: false, k: 0, system, bx: 0, by: 0, bz: 0, bentX: 0, bentY: 0, sunCol: E.pixel(255, 255, 255), fade: 1, pair, p: 0, planet, px: 10, py: 0, pz: 0, out: 0 }).drawn;
  };
  const drawn = run([c]);
  const two = Array.from({ length: drawn }, (_, n) => LI.scratch.two[n]);
  const up = Array.from({ length: drawn }, (_, n) => LI.scratch.l2y[n]);
  assert.ok(drawn > 0 && two.every((v) => v === 1) && up.every((v) => v < -0.8), `18: every moon has its second sun's light, from where that one is (${drawn} moons, ${two}, ${up.map((v) => v.toFixed(2))})`);
  run(null);
  assert.ok(LI.scratch.two[0] === 0, '18: with one sun a moon has one light');
  // The ring from three radii off: the first sun to the left, so the giant's shadow lies on the ring's right; the second to the right, or to the left too.
  const INK = E.pixel(255, 60, 40);
  const [COLOUR, NIGHT, WHITE] = [E.pixel(150, 150, 150), E.pixel(20, 20, 20), E.pixel(250, 250, 250)];
  // (Leant a little, so its plane is seen.)
  const [cs, sn] = [Math.cos(0.35), Math.sin(0.35)];
  const frame = [1, 0, 0, 0, -cs, sn, 0, sn, cs];
  const ring = (first, second) => {
    const px = new Uint32Array(320 * 180);
    GI.ringNear(px, 320, 180, 160, 90, 71, 1, { colour: COLOUR, night: NIGHT, white: WHITE, which: 7, bands: 5, lx: first[0], ly: first[1], lz: first[2], frame, away: 3, focal: 200, air: 0, day: 0, clock: 0, two: second === undefined ? undefined : { cut1: 0, cut2: 0, lit1: 1, lit2: 1, ink: INK, ...second } });
    return px.reduce((n, v) => n + (v !== 0 ? 1 : 0), 0);
  };
  const left = [-1, 0, 0];
  const shaded = ring(left);
  const filled = ring(left, { x: 1, y: 0, z: 0 });
  const neither = ring(left, { x: -1, y: 0, z: 0 });
  assert.ok(shaded > 100 && filled > shaded + 100 && neither === shaded, `18: the ring: ${shaded} dots with the giant's shadow on it, ${filled} with a second sun on the shadow's side, ${neither} with both on the other`);
  ok(true, `18: moons are lit by both suns (${drawn}); the giant's shadow on its ring is lit by the second (${shaded} dots, ${filled}), and dark where neither reaches`);
}

console.log(`check-omega-second-suns: ok (${claims} held)`);
