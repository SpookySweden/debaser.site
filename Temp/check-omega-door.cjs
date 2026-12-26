/**
 * THE DOOR INTO A GALAXY NEVER STANDS (docs/lanes/the-sky/FEEDBACK.md, 25 December, 18:43Z): the picture goes on under the wheel while a galaxy is still being made, and no roll is lost.
 *   1 off, every picture of a dive into a galaxy not yet made, the hand rolling all the while, is the one the code before it drew (`--base <commit>`; else origin/main)
 *   2 with the way in on (`POSTS`, `ARMS`): never longer than 0.2 s without the galaxy growing in the picture, from the first roll to inside it, on a machine so slow that it takes some two seconds to be made
 *   3 no roll of the hand is lost: as far in, after the same rolls, as by a galaxy that was there; and one roll out ends the waiting and what was owed
 *   4 a galaxy's making has not one piece more for the arms: the block their clouds are cut from is made in the web, before the warm-up, a little a picture
 *     ...by a helper thread, asked for in the first picture of the web and ended as it has answered, whatever the page's own pictures cost; with none, or one that fails, by the page itself
 *   5 the arms never go on without the near ways: told `?arms=1` as the page tells it, both are on, told `?arms=0`, neither; and as it is shipped all of it is off
 *   6 2 and 3 once more with the even wheel on (`EVEN_WHEEL`), whose own beat carries out the rolls owed
 * Its times on the built page: Temp/the-sky/door-stands.cjs.
 * Run: node Temp/check-omega-door.cjs [--only 2]        node Temp/check-omega-door.cjs --plants (each planted fault must be caught)
 */
const assert = require('node:assert/strict'), { createHash } = require('node:crypto'), { spawn } = require('node:child_process');
const { side } = require('./no-hitch/kit.cjs');
const ROOT = require('node:path').join(__dirname, '..'), DIVE = 'cyclical/dive.ts', LIVE = 'starfieldplus/hearth-live.ts', argv = process.argv.slice(2), opt = (n, or = null) => { const i = argv.indexOf(n); return i < 0 ? or : argv[i + 1]; };
/** name: [file, what is there, what is put there, the claim that must catch it] */
const PLANTS = {
  on: [DIVE, '        if (POSTS.on) creepOn(state.cosmos, dot, env);', '        if (!POSTS.on) creepOn(state.cosmos, dot, env);', '1'],
  stands: [DIVE, '        if (POSTS.on) creepOn(state.cosmos, dot, env);\n        else ', '        ', '2'],
  lost: [DIVE, '        if (POSTS.on) state.due.rolls = (state.due.rolls ?? 0) + 1;\n', '', '3'],
  twice: [DIVE, '(due.rolls ?? 0) - crept', '2 * (due.rolls ?? 0)', '3'],
  goeson: [DIVE, '  if (!INWARD.has(action)) state.owed = null;\n', '', '3'],
  folds: [LIVE, '  leavesNow();\n  yield;', '  leavesNow();\n  if (POSTS.on) yield* foldsHere();\n  yield;', '4'],
  unasked: [DIVE, '  if (POSTS.on && env.still !== true && foldsMade() === null) foldsAhead();\n', '', '4'],
  lives: ['starfieldplus/folds-helper.ts', '    worker.terminate();\n', '', '4'],
  gives: ['starfieldplus/folds-helper.ts', "    if (!use) state = 'no use';\n", '', '4'],
  alone: ['starfieldplus/way-in.ts', 'POSTS.on = NEAR_WAYS.on = on;', 'POSTS.on = on;', '5'],
  shipped: ['starfieldplus/way-in.ts', 'WAY_IN = { on: false as boolean }', 'WAY_IN = { on: true as boolean }', '5'],
  beat: [DIVE, "while (owedNow(owed)) actOmega(state, 'wheel-in', values, env);", 'while (owedNow(owed));', '6'],
  late: [DIVE, ' && !foldsOn(from + room)) warmUp(', ') warmUp(', '4'],
};
const planted = () => { const p = opt('--plant'); if (p === null) return []; const list = [PLANTS[p].slice(0, 3)]; if (p === 'folds') list.push([LIVE, 'export function* hearthSteps(', "import { readyFolds as foldsHere } from './posts-haze';\nimport { POSTS } from './posts';\nexport function* hearthSteps("]); return list; };
const hash = (px) => createHash('sha1').update(new Uint8Array(px.buffer, px.byteOffset, px.byteLength)).digest('hex').slice(0, 12);
/** The map at rest with a galaxy (a spiral) as near as the web goes, not made, the pointer on it. `slow`: what our clock goes on by at each reading (ms). */
/** Claim 6 has every ride with the even wheel. */
let wheel = false;
function before(root, on, { slow = 2, made = false } = {}) {
  const me = side(root, { plants: root === ROOT ? planted() : [] });
  let tick = 0, seed = 5;
  const real = Math.random; Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); void real;
  me.S.CYCLICAL_CLOCK.perf = () => (tick += slow); performance.now = () => (tick += 0.001);
  // (Code from before the arms has neither.)
  if (root === ROOT) { me.L('starfieldplus/posts.ts').POSTS.on = on; me.L('starfieldplus/arms.ts').ARMS.on = on; }
  if (wheel) me.L('even-wheel.ts').EVEN_WHEEL.on = true;
  for (let k = 0; k < 6; k += 1) me.picture();
  const { w, h } = me.env, G = me.L('cyclical/galaxies.ts'), c = me.cosmos;
  // (A spiral, for the arms are a spiral's.)
  let dot = -1, best = Infinity;
  for (let i = 0; i < c.cycle.matter.n; i += 1) { if (c.rails.matterIn[i] === 1) continue; const at = me.S.dotAt(c, i, me.env), off = Math.hypot(at.x - w / 2, at.y - h / 2); if (off >= best) continue; const s = G.galaxySeed(c.u, c.n, c.cycle.matter, i); if (G.specOfDot(c.cycle, c.cycle.matter, i, s).kind === 'spiral') [best, dot] = [off, i]; }
  const cam = me.S.camForDot(c, dot, 48, w / 2, h / 2, me.env);
  c.root.cam = { ...cam }; c.root.camTo = { ...cam };
  const gal = G.galaxySeed(c.u, c.n, c.cycle.matter, dot);
  if (made) { G.rememberGalaxy(gal, G.specOfDot(c.cycle, c.cycle.matter, dot, gal)); G.makeAhead(gal); while (!G.galaxyMade(gal)) G.workAhead(50, () => (tick += 0.05)); }
  assert.equal(G.galaxyMade(gal), made);
  me.point(w / 2, h / 2);
  return { me, G, dot, gal };
}
/** `n` pictures, a roll every `gap` of them, `rolls` in all. */
function ride(me, n, { rolls = Infinity, gap = 16, see = () => {}, until = () => false } = {}) {
  let done = 0;
  for (let k = 0; k < n && !until(); k += 1) { if (k % gap === 0 && done < rolls) { me.act('wheel-in'); done += 1; } me.picture(); see(k); }
  return done;
}
const inside = (me) => me.state.rung === 'galaxy';

const test = {
  1() {
    const film = (root) => { const { me } = before(root, false), list = []; ride(me, 260, { see: () => list.push(hash(me.px)) }); assert.ok(inside(me)); return list; };
    const base = opt('--base', 'origin/main'), [was, now] = [film(base), film(ROOT)];
    assert.ok(new Set(now).size > 20, '1 (there is something to compare)');
    assert.equal(now.findIndex((q, k) => q !== was[k]), -1, `1 off, a picture is another than ${base}'s`);
    console.log(`ok 1  off: ${now.length} pictures of a dive into a galaxy not yet made, ${new Set(now).size} different ones among them, are ${base}'s, cell for cell`);
  },
  2() {
    const { me } = before(ROOT, true), size = [];
    ride(me, 600, { until: () => inside(me), see: () => size.push(Math.log(me.S.dotZoom(me.cosmos, me.state.due?.dot ?? me.state.dot))) });
    assert.ok(inside(me), '2 one is let in');
    assert.ok(size.length > 60, `2 (it took a while to be made: ${size.length} pictures)`);
    // Twelve pictures are a fifth of a second. (Grown by 1 in 100: some two cells of a galaxy that fills the picture.)
    let least = Infinity, back = 0;
    for (let k = 12; k < size.length; k += 1) { least = Math.min(least, size[k] - size[k - 12]); back = Math.max(back, size[k - 1] - size[k]); }
    assert.ok(least > 0.004, `2 the picture stood under the wheel: in a fifth of a second it grew by ${(100 * least).toFixed(2)} in 100 at the least`);
    assert.ok(back < 1e-3, `2 it never goes back out by itself (${back.toFixed(4)})`);
    console.log(`ok 2  ${size.length} pictures from the first roll to inside; in any fifth of a second the galaxy grew by ${(100 * least).toFixed(1)} in 100 at the least`);
  },
  3() {
    const ends = [true, false].map((made) => { const { me } = before(ROOT, true, { made }); const rolls = ride(me, 900, { rolls: 9 }); assert.ok(inside(me)); return { rolls, zoom: Math.log(me.state.galaxy.visit.zoom) / Math.log(1.25) }; });
    const apart = Math.abs(ends[0].zoom - ends[1].zoom);
    assert.ok(apart < 0.75, `3 after ${ends[0].rolls} rolls one is ${apart.toFixed(2)} rolls from where one would be, had the galaxy been there`);
    const { me } = before(ROOT, true);
    ride(me, 64, { rolls: 4 });
    assert.ok(me.state.rung === 'cosmos' && me.state.due?.dot !== undefined, '3 (still waited for)');
    me.act('wheel-out'); const z = me.cosmos.root.camTo.z;
    for (let k = 0; k < 200; k += 1) me.picture();
    assert.ok(me.state.rung === 'cosmos' && (me.state.owed ?? null) === null && me.cosmos.root.cam.z <= z * 1.001 && z < 48, '3 one roll out ends the waiting');
    const { me: it } = before(ROOT, true);
    ride(it, 900, { rolls: 12, gap: 6, until: () => inside(it) && (it.state.owed ?? null) !== null });
    assert.ok((it.state.owed ?? null) !== null, '3 (some are owed)');
    it.act('wheel-out');
    assert.equal(it.state.owed ?? null, null, '3 one roll out ends what was owed');
    console.log(`ok 3  after ${ends[0].rolls} rolls ${apart.toFixed(2)} rolls apart from a galaxy that was there; a roll out ends the waiting and what is owed`);
  },
  4() {
    const pieces = [false, true].map((on) => { const { me, G, gal, dot } = before(ROOT, on), c = me.cosmos; G.rememberGalaxy(gal, G.specOfDot(c.cycle, c.cycle.matter, dot, gal)); let n = 0; G.makeAhead(gal); while (!G.galaxyMade(gal)) { G.workAhead(0, () => 0); n += 1; } return n; });
    assert.ok(pieces[1] <= pieces[0], `4 with the arms its making has ${pieces[1]} pieces, ${pieces[0]} without`);
    // The web at rest, nobody's hand near: the block is there before the warm-up has drawn its first small picture.
    const me = side(ROOT, { plants: planted() }); me.L('starfieldplus/posts.ts').POSTS.on = true; let tick = 0; me.S.CYCLICAL_CLOCK.perf = performance.now = () => (tick += 0.05);
    const H = me.L('starfieldplus/posts-haze.ts'), D = me.L(DIVE); let n = 0;
    while (H.foldsMade() === null && n < 4000) { me.picture(); n += 1; }
    assert.ok(H.foldsMade() !== null && D.WARM.drawn === 0, `4 the block is made in the web, before the warm-up (${n} pictures, ${D.WARM.drawn} small ones drawn)`);
    // With a helper, on a page whose every picture is so dear that it has nothing to spare: asked in the first picture, the same block, and the thread ended. And one that fails: the page makes it.
    const table = me.L('starfieldplus/nebula/folds.ts').foldsTable(), helped = (fails) => {
      const it = side(ROOT, { plants: planted() }), F = it.L('starfieldplus/folds-helper.ts'), Z = it.L('starfieldplus/posts-haze.ts'), said = { started: 0, ended: 0, at: -1 }; it.L('starfieldplus/posts.ts').POSTS.on = true; let t2 = 0; it.S.CYCLICAL_CLOCK.perf = performance.now = () => (t2 += 40);
      let thread = null; F.foldsThread.start = () => { said.started += 1; return (thread = { onmessage: null, onerror: null, postMessage: () => { said.asked = true; }, terminate: () => { said.ended += 1; } }); };
      it.picture(); assert.ok(said.started === 1 && said.asked === true, '4 the block is not asked of its helper in the first picture of the web'); for (let k = 0; k < 5; k += 1) it.picture(); assert.ok(Z.foldsMade() === null && said.started === 1, '4 (asked once, not there yet)');
      if (fails) { thread.onerror({}); it.S.CYCLICAL_CLOCK.perf = performance.now = () => (t2 += 0.05); let k = 0; for (; k < 4000 && Z.foldsMade() === null; k += 1) it.picture(); assert.ok(Z.foldsMade() !== null && said.started === 1, '4 with a helper that fails the page makes the block itself'); } else thread.onmessage({ data: table.slice() });
      assert.equal(said.ended, 1, '4 the thread is ended as it has answered'); assert.deepEqual(Buffer.from(Z.foldsMade()), Buffer.from(table), '4 the same block'); };
    helped(false); helped(true);
    console.log(`ok 4  ${pieces[0]} pieces, ${pieces[1]} with the arms; the block asked of its helper in the web's first picture, the thread ended; with none there after ${n} pictures of the web at rest`);
  },
  6() { wheel = true; try { test[2](); test[3](); } catch (e) { throw new assert.AssertionError({ message: `6 with the even wheel: ${e.message}` }); } finally { wheel = false; } console.log('ok 6  both hold with the even wheel on'); },
  5() {
    const me = side(ROOT, { plants: planted() }), A = me.L('starfieldplus/arms.ts'), on = () => [A.ARMS.on, me.L('starfieldplus/posts.ts').POSTS.on, me.L('starfieldplus/near-ways.ts').NEAR_WAYS.on];
    assert.deepEqual(on(), [false, false, false], '5 as it is shipped all of it is off');
    me.act(A.ARMS_ON); assert.deepEqual(on(), [true, true, true], '5 the arms and the near ways go on together');
    for (let k = 0; k < 3; k += 1) me.picture();
    me.act(A.ARMS_OFF); assert.deepEqual(on(), [false, false, false], '5 ...and off together');
    console.log('ok 5  one switch: the arms, the way down and the near ways, on and off together');
  },
};
const child = (args) => new Promise((done) => { const c = spawn(process.execPath, [__filename, ...args]); let out = ''; c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d)); c.on('close', (code) => done({ code, out })); });
(async () => {
  const base = opt('--base') === null ? [] : ['--base', opt('--base')];
  if (argv.includes('--plants')) {
    const names = Object.keys(PLANTS); let missed = 0;
    const lane = async () => { while (names.length > 0) { const name = names.shift(), { code, out } = await child(['--plant', name, '--only', PLANTS[name][3], ...base]), why = /AssertionError[^:]*: (.*)/.exec(out)?.[1], red = code !== 0 && why?.startsWith(PLANTS[name][3]) === true; if (!red) missed += 1; console.log(`${red ? 'red   ' : 'MISSED'} ${name}: ${(why ?? out.trim().split('\n').slice(-3).join(' | ')).slice(0, 170)}`); } };
    await Promise.all([lane(), lane(), lane()]);
    assert.equal(missed, 0, `${missed} planted faults were not caught`);
    return;
  }
  if (opt('--only') !== null) { for (const n of opt('--only').split(',')) test[n](); return; }
  const all = await Promise.all(Object.keys(test).map((n) => child(['--only', n, ...base])));
  for (const { out } of all) process.stdout.write(out);
  assert.ok(all.every(({ code }) => code === 0), 'a claim is red (above)');
  console.log('check-omega-door: passed');
})().catch((e) => { console.error(e); process.exit(1); });
