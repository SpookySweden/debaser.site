/**
 * NO HITCH (docs/lanes/no-hitch/BRIEF.md): what used to fall into one picture of the map is worked at a little a picture, and what is seen is the same.
 * No claim here reads a real clock but 2 and 5, and those judge each piece by the least of its tries; the times themselves are Temp/no-hitch/laptop.cjs's to say.
 *   1 the map's threads: the twins found a bite a picture are the ones a plain search finds, none of the bites is over its count, and the new set takes the old one's place at the
 *     same picture as ever (the thirteenth), or later when there is more to find
 *   2 a galaxy made ahead is made in small pieces, the same galaxy however it is made, and two asked for by turns both get on
 *   3 a dive never makes what is left of a galaxy in one picture: the web stands meanwhile, and then the very galaxy that was meant is gone into
 *   4 the warm-up goes on while he looks (no pointer), a stage at a time, never while the universe is paused or motion is off; a picture in pieces gives up when another sky is drawn
 *   5 the pieces of the warm-up are small
 *   6 a pair of galaxies is practised, small, before it is shown, and the practice changes no picture
 * @serial (2 and 5 read a clock: beside other checks on a shared machine they were red three times, alone green, the longest piece 1.6 ms of 3)
 * Run: node Temp/check-omega-no-hitch.cjs [--only 1,3]    node Temp/check-omega-no-hitch.cjs --plants (each planted fault must be caught)
 */
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { side, loader } = require('./no-hitch/kit.cjs');
const ROOT = require('node:path').join(__dirname, '..');

const DARK = 'cyclical/darkmatter.ts';
const DIVE = 'cyclical/dive.ts';
/** name: [file, what is there, what is put there, the claim that must catch it] */
const PLANTS = {
  whole: [DARK, '    for (let i = twinsFrom(t, 0, bite, spent); i < now.n; i = twinsFrom(t, i, bite, 0)) yield;', '    twinsFrom(t, 0, Infinity, 0);', '1'],
  near: [DARK, 'if (d < near || (d === near && turn < rank)) {', 'if (d < near) {', '1'],
  early: [DARK, '  for (; spent < pictures; spent += 1) yield;', '', '1'],
  lump: ['cyclical/grains.ts', 'const AT_A_TIME = 300;', 'const AT_A_TIME = 300_000;', '2'],
  forgets: ['cyclical/galaxies.ts', 'if (ahead !== null) aside = [...aside, ahead].slice(-ASIDE);', '', '2'],
  waits: [DIVE, '    if (n >= WAITED_LEAST && CYCLICAL_CLOCK.perf() >= until) return false;\n', '', '3'],
  another: [DIVE, '        state.due = { aimed: due.aimed, dot };\n', '        state.due = null;\n', '3'],
  asleep: [DIVE, 'WARM.drawn < WARM.most) aheadNow(', 'WARM.drawn < 0) aheadNow(', '4'],
  paused: [DIVE, "speedNow(state.cosmos.root.sandbox.clock, CYCLICAL_CLOCK.now()) > 0 && WARM", 'WARM', '4'],
  goeson: ['starfieldplus/sim.ts', '      if (PICTURES.n !== n) return;\n', '', '4'],
  onepiece: [DIVE, '    yield* renderSteps(sky, values, pixels, {}, small);', '    starfieldplusEngine.render(sky, values, pixels, {}, small);', '5'],
  unpractised: ['cyclical/pair-map.ts', '  practise(state, view, meet);\n', '', '6'],
  seen: ['cyclical/pair-map.ts', '  drawGrains(state, pixels, w, h, meet, null, 0, 1);\n', '  drawGrains(state, pixels, w, h, meet, null, 0, 1);\n  state.root.lag += 0.02;\n', '6'],
};
const HAND = {
  /** What a check asks of files that keep it to themselves. */
  threads: [DARK, 'const newThreads = (): Threads', '(globalThis as any).THREADS = { pairLaid, nextThreads, newLaid, OWNS };\nconst newThreads = (): Threads'],
  warm: [DIVE, 'function warmUp(', '(globalThis as any).WARMING = (v: any, e: any, c: any) => warming(v, e, c);\nfunction warmUp('],
  grains: ['cyclical/pair-map.ts', 'function drawGrains(', '(globalThis as any).PRACTISED = 0;\nfunction drawGrains('],
};

const test = {
  1() {
    const { me } = map([HAND.threads]);
    for (let k = 0; k < 3; k += 1) me.picture();
    const { pairLaid, OWNS } = globalThis.THREADS;
    const own = OWNS.get(me.cosmos.cycle).threads;
    let shown = own.shown;
    let since = -1;
    const took = [];
    let pairs = 0;
    for (let k = 0; k < 330 && took.length < 3; k += 1) {
      me.picture();
      if (own.making !== null && since < 0) since = k;
      if (own.shown === shown) continue;
      // (The picture that begins the laying does its first piece too.)
      took.push(k - since + 1);
      since = -1;
      const [now, was] = [own.shown, shown];
      shown = own.shown;
      assert.ok(now.pair !== null, '1 a set that takes the place of another has its twins');
      const { pair } = plain(now, was);
      let off = 0;
      for (let i = 0; i < now.n; i += 1) if (pair[i] !== now.pair[i]) off += 1;
      assert.equal(off, 0, `1 the twins are the ones a plain search finds (${off} of ${now.n} are not)`);
      pairs += now.n;
      const at = { ...now };
      let bites = 1;
      for (const _ of pairLaid(at, was, now.wide, now.tall)) bites += 1;
      assert.ok(bites >= 4, `1 they are found over several pictures (${bites})`);
    }
    // (Where the map gathers gently half as many specks again are laid, in so much smaller bites: `FINER` in darkmatter.ts.)
    const place = me.L('cyclical/rails.ts').gentleFrom(me.cosmos.cycle.n) ? 17 : 13;
    assert.deepEqual(took, [place, place, place], `1 a new set takes the old one's place at picture ${place} (${took})`);
    console.log(`1 the threads: ${pairs} specks in three sets, every twin the plain search's; each set in its place at picture ${place}`);
  },
  2() {
    const L = loader(ROOT, PLANTED);
    const [S, P, G] = [L('cyclical/structure.ts'), L('cyclical/places.ts'), L('cyclical/galaxies.ts')];
    L('cyclical/sim.ts');
    const spec = (seed) => ({ kind: 'spiral', heart: P.heartOf('spiral', seed) });
    // (Each piece's least of five makes: what the machine does beside it is not counted. Another galaxy's first, so the code is no longer cold.)
    S.buildGalaxy(77, spec(77));
    let least = [];
    let made = null;
    for (let again = 0; again < 5; again += 1) {
      const steps = S.buildSteps(202, spec(202));
      for (let n = 0; ; n += 1) {
        const t = performance.now();
        const r = steps.next();
        least[n] = Math.min(least[n] ?? Infinity, performance.now() - t);
        if (r.done) { made = r.value; break; }
      }
    }
    const longest = Math.max(...least);
    assert.ok(least.length > 400 && longest < 6, `2 no piece is long (${longest.toFixed(1)} ms of ${least.length})`);
    const whole = S.buildGalaxy(202, spec(202));
    const said = (b) => JSON.stringify([b.systems.map((s) => [s.x, s.y, s.z, s.planets.length]), b.holes, b.portrait.clouds.length, Array.from(b.portrait.grains.x.slice(0, 400)), Array.from(b.structure.chart.a)]);
    assert.equal(said(whole), said(made), '2 made in pieces or at once, it is the same galaxy');
    let tick = 0;
    const clock = () => (tick += 0.02);
    for (const seed of [31, 32]) G.rememberGalaxy(seed, spec(seed));
    let turns = 0;
    for (; turns < 400 && !(G.galaxyMade(31) && G.galaxyMade(32)); turns += 1) { G.makeAhead(turns % 2 === 0 ? 31 : 32); G.workAhead(1, clock); }
    assert.ok(turns < 200, `2 two galaxies asked for by turns are both made (${turns} turns)`);
    console.log(`2 a galaxy: ${least.length} pieces, the longest ${longest.toFixed(1)} ms, the same galaxy; two by turns made in ${turns}`);
  },
  3() {
    const { me, G } = map([]);
    let tick = 0;
    me.S.CYCLICAL_CLOCK.perf = () => (tick += 0.02);
    for (let k = 0; k < 40; k += 1) me.picture();
    const S = me.L('cyclical/structure.ts');
    const { finishBuild } = S;
    assert.equal(typeof finishBuild, 'function');
    const dot = me.S.dotUnder(me.cosmos, 192, 108, me.env, Infinity, true);
    const cam = me.S.camForDot(me.cosmos, dot, 48, 192, 108, me.env);
    me.cosmos.root.cam = { ...cam };
    me.cosmos.root.camTo = { ...cam };
    const seed = G.galaxySeed(me.cosmos.u, me.cosmos.n, me.cosmos.cycle.matter, dot);
    assert.ok(!G.galaxyMade(seed), '3 (a galaxy not made yet)');
    const before = G.MADE.count;
    const from = tick;
    me.act('zoom-in');
    let pictures = 0;
    let most = tick - from;
    for (; pictures < 200 && me.state.rung !== 'galaxy'; pictures += 1) { const t = tick; me.picture(); most = Math.max(most, tick - t); if (pictures === 1) assert.equal(me.state.rung, 'cosmos', '3 it is not made in the picture of the press'); }
    assert.ok(me.state.rung === 'galaxy' && me.state.seed === seed, '3 the galaxy that was meant is gone into');
    assert.equal(G.MADE.count, before, '3 the dive itself made nothing');
    assert.ok(most < 20, `3 no picture works at it for longer than its share (${most.toFixed(1)} of our clock's ms)`);
    console.log(`3 a dive into a galaxy not yet made: in after ${pictures} pictures, none of which made it whole`);
  },
  4() {
    const { me, D } = map([], { most: 1 });
    const pieces = (n) => { const G = me.L('cyclical/structure.ts'); void G; for (let k = 0; k < n; k += 1) me.picture(); return D.WARM.drawn; };
    // (Paused, then motion off: nothing; then going on, with no pointer anywhere.)
    const { clock } = me.cosmos.root.sandbox;
    const was = me.cosmos.root.sandbox;
    let work = 0;
    // (A clock of our own, so much on at each reading: a busy machine does as much in a picture as an idle one.)
    let tick = 0;
    me.S.CYCLICAL_CLOCK.perf = () => { work += 1; return (tick += 0.02); };
    const asked = (n) => { const w = work; pieces(n); return (work - w) / n; };
    me.cosmos.root.sandbox = { ...was, on: true, clock: { ...clock, own: true, paused: true, speed: 0 } };
    const paused = asked(10);
    me.cosmos.root.sandbox = was;
    const goes = asked(10);
    me.env.still = true;
    const still = asked(10);
    me.env.still = false;
    assert.ok(goes > paused + 3, `4 paused, it works nothing (${paused.toFixed(1)} clock readings a picture; going, ${goes.toFixed(1)})`);
    assert.ok(goes > still + 3, `4 with motion off, nothing either (${still.toFixed(1)})`);
    let drawn = 0;
    for (let k = 0; k < 900 && drawn < 1; k += 1) drawn = pieces(1);
    assert.ok(drawn >= 1, '4 the warm-up goes on with no pointer on the map');
    // A picture in pieces: the same as at once, and given up when another comes between.
    const Sky = me.L('starfieldplus/sim.ts');
    const [one, two] = [0, 1].map(() => { const s = Sky.newStars(96, 54); Sky.goTo(s, 0, me.v); s.visit.arrive = 1; return s; });
    const px = new Uint32Array(96 * 54);
    const small = { ...me.env, w: 96, h: 54 };
    const cam = one.camera;
    const steps = Sky.renderSteps(one, me.v, px, me.palette, small);
    steps.next();
    steps.next();
    Sky.renderStars(two, me.v, new Uint32Array(96 * 54), me.palette, small);
    assert.ok(steps.next().done === true && one.camera === cam, '4 a picture in pieces is given up when another sky is drawn, its camera as it was');
    console.log('4 the warm-up: with no pointer, not paused, not with motion off; a picture in pieces lets another by');
  },
  5() {
    const { me, D } = map([HAND.warm], { most: 0 });
    for (let k = 0; k < 10; k += 1) me.picture();
    me.L('cyclical/galaxies.ts').modelGalaxy();
    let least = [];
    let n = 0;
    for (let again = 0; again < 12; again += 1) {
      D.WARM.most = 3;
      D.WARM.drawn = 0;
      const run = globalThis.WARMING(me.v, me.env, me.cosmos);
      n = 0;
      // (From the end: what is made once for the page is there after the first time.)
      const took = [];
      for (;;) { const t = performance.now(); const r = run.next(); took.push(performance.now() - t); if (r.done) break; }
      if (again > 0) least = took.reverse().map((ms, q) => Math.min(ms, least[q] ?? Infinity));
      n = took.length;
    }
    const longest = Math.max(...least.filter(Number.isFinite));
    assert.ok(n > 50, `5 the warm-up is in many pieces (${n})`);
    assert.ok(longest < 15, `5 and none is long (${longest.toFixed(1)} ms)`);
    console.log(`5 the warm-up: ${n} pieces once the page has run it, the longest ${longest.toFixed(1)} ms`);
    // HEARTH's ways of seeing, practised after the small pictures: every way the keys have but NATURAL and WEIGHT (which has its own), each in short pieces.
    const H = me.L('starfieldplus/hearth-live.ts'), all = me.L('seeing/switch.ts');
    const ways = [...all.WAYS, ...(all.LENSES ?? [])].map((one) => one.id).filter((id) => id !== 'natural' && id !== 'weight');
    assert.deepEqual([...H.PRACTISED].sort(), [...new Set(ways)].sort(), '5 a way of seeing is not practised beforehand');
    least = [];
    for (let again = 0; again < 8; again += 1) {
      D.WARM.most = 16;
      D.WARM.drawn = 8;
      const run = globalThis.WARMING(me.v, me.env, me.cosmos), took = [];
      for (;;) { const t = performance.now(); const r = run.next(); took.push(performance.now() - t); if (r.done) break; }
      assert.equal(D.WARM.drawn, 16, '5 the ways of seeing are not gone through');
      if (again > 0) least = took.reverse().map((ms, q) => Math.min(ms, least[q] ?? Infinity));
      n = took.length;
    }
    const most = Math.max(...least.filter(Number.isFinite));
    assert.ok(most < 15, `5 and none of the ways' practice is long (${most.toFixed(1)} ms)`);
    assert.equal(me.L('seeing/layers.ts').SEEING.lens, null, '5 the page is left seen through nothing');
    console.log(`5 the ways of seeing practised: ${H.PRACTISED.length} and WEIGHT, the longest piece ${most.toFixed(1)} ms`);
  },
  6() {
    // The same moments with the practice and without it: the same pictures.
    const run = (without) => {
      const plants = without ? [['cyclical/pair-map.ts', '  practise(state, view, meet);\n', '']] : [];
      const count = ['cyclical/pair-map.ts', 'const PRACTICE = {', '(globalThis as any).PRACTISED = 0;\nconst PRACTICE = {'];
      const tell = ['cyclical/pair-map.ts', '  dealLuck(view.w * view.h);\n', '  dealLuck(view.w * view.h);\n  (globalThis as any).PRACTISED += 1;\n'];
      const { me } = map(without ? plants : [count, tell], { meet: true, f: 0.445, bare: without });
      let tick = 0;
      me.S.CYCLICAL_CLOCK.perf = () => (tick += 0.02);
      me.picture();
      const meet = me.M.pairsAt(me.cosmos).list.find((m) => m.now.f > 0.05 && m.now.f < 0.6);
      assert.ok(meet !== undefined, '6 (a meeting is on)');
      const cam = me.S.camForDot(me.cosmos, meet.host, 30, 192, 108, me.env);
      me.cosmos.root.cam = { ...cam };
      me.cosmos.root.camTo = { ...cam };
      const seen = [];
      let first = -1;
      for (let k = 0; k < 420 && (first < 0 || k < first + 30); k += 1) {
        me.picture();
        if (first < 0 && meet.come > 0) first = k;
        seen.push(require('node:crypto').createHash('sha1').update(new Uint8Array(me.px.buffer)).digest('hex'));
      }
      assert.ok(first > 0, '6 its grains come');
      return { seen, first, practised: globalThis.PRACTISED };
    };
    const a = run(false);
    const b = run(true);
    assert.ok(a.practised > 0, `6 it is practised before it is shown (${a.practised} times)`);
    // (What it works out is part of what is waited for: it may come sooner by a few, never later.)
    assert.ok(a.first <= b.first, `6 it comes no later (${a.first}, without it ${b.first})`);
    assert.deepEqual(a.seen.slice(0, a.first), b.seen.slice(0, a.first), '6 the practice changes no picture');
    console.log(`6 a pair: practised ${a.practised} times unseen, shown from picture ${a.first}; the ${a.first} before it the same as without`);
  },
};

let PLANTED = [];
/** The map on our screen, the pointer nowhere. `most`: how many pictures the warm-up is to draw. */
function map(more, { most = 0, meet = false, f = 0.43, bare = false } = {}) {
  const me = side(ROOT, { meet, f, plants: [...more, ...(bare ? [] : PLANTED)].map((p) => [...p]) });
  const D = me.L(DIVE);
  D.WARM.most = most;
  return { me, D, G: me.L('cyclical/galaxies.ts') };
}

/** The twins, found the plain way (as they were before this lane). */
function plain(now, was) {
  const TONES = 6;
  const { wide, tall } = now;
  const pair = new Int32Array(now.n).fill(-1);
  const taken = new Uint8Array(was.n);
  const [rx, ry] = [wide / was.wide, tall / was.tall];
  const wx = (j) => (was.x[j] + 0.5) * rx - 0.5;
  const wy = (j) => (was.y[j] + 0.5) * ry - 0.5;
  let left = now.n;
  for (const G of [6, 18, 54]) {
    const gw = Math.ceil(wide / G);
    const gh = Math.ceil(tall / G);
    const cells = Array.from({ length: gw * gh }, () => []);
    for (let j = 0; j < was.n; j += 1) if (taken[j] === 0) cells[Math.max(0, Math.min(gh - 1, Math.floor(wy(j) / G))) * gw + Math.max(0, Math.min(gw - 1, Math.floor(wx(j) / G)))].push(j);
    for (let i = 0; i < now.n; i += 1) {
      if (pair[i] >= 0) continue;
      const [gx, gy] = [Math.min(gw - 1, Math.floor(now.x[i] / G)), Math.min(gh - 1, Math.floor(now.y[i] / G))];
      const dye = Math.floor(now.ink[i] / TONES);
      let best = -1;
      let near = G * G + 1;
      for (let oy = -1; oy <= 1; oy += 1) for (let ox = -1; ox <= 1; ox += 1) for (const j of cells[((gy + oy + gh) % gh) * gw + ((gx + ox + gw) % gw)]) {
        if (taken[j] === 1 || Math.floor(was.ink[j] / TONES) !== dye) continue;
        let [dx, dy] = [Math.abs(now.x[i] - wx(j)), Math.abs(now.y[i] - wy(j))];
        if (dx > wide / 2) dx = wide - dx;
        if (dy > tall / 2) dy = tall - dy;
        const d = dx * dx + dy * dy;
        if (d < near) [near, best] = [d, j];
      }
      if (best < 0) continue;
      pair[i] = best;
      taken[best] = 1;
      left -= 1;
    }
    if (left * 50 < now.n) break;
  }
  return { pair };
}

const argv = process.argv.slice(2);
const opt = (name) => { const i = argv.indexOf(name); return i < 0 ? null : argv[i + 1]; };
const child = (args) => new Promise((done) => { const c = spawn(process.execPath, [__filename, ...args]); let out = ''; c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d)); c.on('close', (code) => done({ code, out })); });
(async () => {
  if (argv.includes('--plants')) {
    const names = Object.keys(PLANTS);
    let missed = 0;
    const lane = async () => { while (names.length > 0) {
      const name = names.shift();
      const { code, out } = await child(['--plant', name, '--only', PLANTS[name][3]]);
      const why = /AssertionError[^:]*: (.*)/.exec(out)?.[1];
      const red = code !== 0 && why !== undefined && why.startsWith(PLANTS[name][3]);
      if (!red) missed += 1;
      console.log(`${red ? 'red ' : 'MISSED'} ${name}: ${(why ?? out.trim().split('\n').slice(-3).join(' | ')).slice(0, 150)}`);
    } };
    await Promise.all([lane(), lane(), lane()]);
    assert.equal(missed, 0, `${missed} planted faults were not caught`);
    console.log(`check-omega-no-hitch: all ${Object.keys(PLANTS).length} planted faults seen red`);
    return;
  }
  if (opt('--plant') !== null) PLANTED = [PLANTS[opt('--plant')]];
  if (opt('--only') !== null) {
    for (const n of opt('--only').split(',')) test[n]();
    return;
  }
  const all = await Promise.all(['1,4', '2,3,5', '6'].map((n) => child(['--only', n])));
  for (const { out } of all) process.stdout.write(out);
  assert.ok(all.every(({ code }) => code === 0), 'a claim is red (above)');
  console.log('check-omega-no-hitch: passed');
})().catch((e) => { console.error(e); process.exit(1); });
