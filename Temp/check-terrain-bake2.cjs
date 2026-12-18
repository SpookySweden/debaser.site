/**
 * TERRAIN BAKE2 (Luke's list D9): the ground's tiles baked by two helper threads (terrain/bake-thread.ts, tiles.ts's
 * `bakeSome`), held against the single-thread bake. The helpers here are Node worker_threads behind a stand-in for the browser's
 * `Worker` (Temp/terrain-bake2/shim.cjs: the same messages, the same transferred buffers). Each claim throws on the first thing wrong.
 *   SAME       (the rivers baked by a helper, the tiles waiting for them and the dry ones baked again by the helpers)
 *              for every planet (the six kinds, two worlds each; BAKE2_QUICK=1: three) and its near views (range 1.01, range 1.004,
 *              valley 1.004), every tile baked through the pool (its five arrays by sha1, and its birth) is the single-thread
 *              bake's, tile for tile, and so is the rendered frame (terrainDraw's pixels); and the helpers did the work
 *   FALLBACK   a pool that refuses to start, and a helper that dies mid-run: the tiles and the frame are the single-thread bake's;
 *              nothing is left running
 *   TEARDOWN   `end` terminates every helper (none live), a late answer posted after it changes nothing, the helpers start
 *              again by themselves, and an idle pool ends them without being told
 *   TWO        exactly two helpers start (BAKE_HELPERS); no SharedArrayBuffer or Atomics in the new files
 *   NOHELPERS  with nothing registered (no Worker), bakeSome is the single-thread bake and no job is sent
 * BAKE_SRC / TILES_SRC name another bake-thread.ts / tiles.ts to test (the mutate script's plants). Transpiled in memory.
 * Run: node Temp/check-terrain-bake2.cjs   (heavy: through heavy-step)
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { makeShim, stats } = require('./terrain-bake2/shim.cjs');
const D = require('./terrain-bake2/drive.cjs');
const { TERRAIN } = require('./terrain-bake2/loader.cjs');

setTimeout(() => {
  console.error('check-terrain-bake2: timed out');
  process.exit(3);
}, 12 * 60_000).unref();

const QUICK = process.env.BAKE2_QUICK === '1';
const log = (s) => console.log(s);

async function main() {
  const kinds = QUICK ? ['temperate', 'ice', 'airless'] : ['temperate', 'desert', 'ice', 'volcanic', 'airless', 'ocean'];
  const worlds = D.worldsOf(kinds, QUICK ? 1 : 2);
  assert.equal(worlds.length, kinds.length * (QUICK ? 1 : 2), `worlds of the kinds: ${worlds.map((w) => w.kind)}`);
  assert.ok(worlds.every((w) => w.eight), 'worlds made with round eight on');
  const views = QUICK ? [D.VIEWS[1]] : D.VIEWS;

  /* ------------------------------------------------------------------ SAME */
  const Shim = makeShim();
  let pool = D.B.createBakePool(() => new Shim());
  assert.equal(pool.live(), 0, 'no helper before a tile is wanted');
  let tiles = 0;
  let sent = 0;
  const first = stats.jobs;
  for (const w of worlds) {
    for (const [spot, away] of views) {
      const one = await D.runView(w, spot, away, null);
      const jobs0 = stats.jobs;
      const two = await D.runView(w, spot, away, pool);
      const bad = D.diff(one, two);
      assert.deepEqual(bad.slice(0, 6), [], `SAME: ${w.kind} ${w.key} ${spot} ${away}: ${bad.length} things differ`);
      const n = two.tiles.size - 6;
      const did = stats.jobs - jobs0;
      assert.ok(did >= n * 0.95, `SAME: the helpers baked ${did} of ${n} tiles (${w.kind} ${spot} ${away})`);
      tiles += two.tiles.size;
      sent += did;
      log(`  SAME ${w.kind.padEnd(9)} ${w.key.padEnd(14)} ${spot.padEnd(6)} ${away}: ${two.tiles.size} tiles, ${did} by the helpers, frame ${two.frame.slice(0, 10)}`);
    }
  }
  assert.equal(stats.started, 2, `TWO: ${stats.started} helpers started over the whole run (the pool keeps its two between worlds)`);
  log(`SAME     ${worlds.length} planets, ${tiles} tiles in all (${sent} baked by the helpers): arrays, births and frames equal to the bit`);

  /* ------------------------------------------------------------------ TEARDOWN */
  {
    const w = worlds[0];
    const Sh = makeShim();
    const made = [];
    class Counted extends Sh {
      constructor() {
        super();
        made.push(this);
      }
    }
    const p2 = D.B.createBakePool(() => new Counted());
    const run = await D.runView(w, 'range', 1.004, p2);
    assert.equal(p2.live(), 2, 'TEARDOWN: two helpers live while the world is on screen');
    p2.end();
    assert.equal(p2.live(), 0, 'TEARDOWN: end left helpers live');
    assert.ok(made.length === 2 && made.every((h) => h.dead), `TEARDOWN: terminate was not called on both helpers (${made.filter((h) => h.dead).length} of ${made.length})`);
    // A tile out with a helper when the world is let go, and a late answer for it.
    const wt = run.wt;
    const fresh = D.TL.makeTile(0, 1, 0, 0, wt.roots[0], true);
    fresh.asked = true;
    wt.wanted.push(fresh);
    const q = D.B.createBakePool(() => new Counted());
    const t0 = fresh.height.slice();
    q.ready(wt);
    for (let n = 0; n < 4000 && !q.ready(wt); n += 1) await D.sleep(5);
    q.send(wt, fresh, 7);
    const holder = made.slice(-2).find((h) => h.lastJob !== null);
    assert.ok(holder, 'TEARDOWN: the job reached no helper');
    const late = { type: 'done', id: holder.lastJob.id, height: new Float32Array(289).fill(9), slope: new Float32Array(867).fill(9), raw: new Float32Array(867).fill(9), biome: new Uint8Array(289).fill(9), biomeSlope: new Float32Array(289).fill(9) };
    q.end();
    assert.equal(q.live(), 0, 'TEARDOWN: the second pool left helpers live');
    assert.ok(holder.dead, 'TEARDOWN: the helper holding a job was not terminated');
    // (The browser drops what a terminated worker had queued; here the answer is posted anyway, to a handler that is still held.)
    holder.lastHandler({ data: late });
    const landed = q.land(wt);
    assert.equal(landed, 0, `TEARDOWN: a late answer after the world was let go landed ${landed} tile(s)`);
    assert.deepEqual([...fresh.height], [...t0], 'TEARDOWN: a late answer changed the tile it was for');
    assert.equal(fresh.asked, true, 'TEARDOWN: a late answer finished a tile of a dead world');
    assert.ok(wt.wanted.includes(fresh), 'TEARDOWN: a late answer took a tile out of the wanted list');
    // Starts again by itself.
    p2.ready(wt);
    assert.equal(p2.live(), 2, 'TEARDOWN: the helpers did not start again for the next tile');
    p2.end();
    // An idle pool ends its helpers by itself.
    const p3 = D.B.createBakePool(() => new Counted(), { idleMs: 60 });
    p3.ready(wt);
    assert.equal(p3.live(), 2);
    await D.sleep(400);
    assert.equal(p3.live(), 0, 'TEARDOWN: an idle pool left its helpers running');
    log('TEARDOWN end() terminated both helpers (0 live); a late answer after teardown landed 0 tiles and changed nothing; they restart on demand; an idle pool ends them by itself');
  }

  /* ------------------------------------------------------------------ DRAWN BUT NOT WANTING */
  // Found in a real browser (2026-12-18): a world still drawn, with every tile baked, asked its pool "ready?" on every frame, which kept
  // the helpers alive for as long as the world was on screen. A finished world must leave the pool alone so the idle stop can run.
  {
    const w = worlds[0];
    const Sh = makeShim();
    const made = [];
    class Counted extends Sh {
      constructor() {
        super();
        made.push(this);
      }
    }
    const p4 = D.B.createBakePool(() => new Counted(), { idleMs: 80 });
    const run = await D.runView(w, 'range', 1.004, p4);
    assert.ok(run.wt.wanted.length === 0 && run.wt.stale.length === 0 && run.wt.rivers.baked, 'DRAWN: the view did not finish baking');
    assert.equal(p4.live(), 2, 'DRAWN: the helpers were not up');
    for (let n = 0; n < 40; n += 1) {
      D.TL.bakeSome(run.wt, 0, 4, () => Date.now(), 1000 + n);
      await D.sleep(10);
    }
    assert.equal(p4.live(), 0, 'DRAWN: a finished world, drawn every frame, kept its helpers alive (they never idled out)');
    // Wanting a tile again starts them again, and the tile is baked either way.
    const more = D.TL.makeTile(0, 1, 0, 0, run.wt.roots[0], true);
    run.wt.wanted.push(more);
    for (let n = 0; n < 4000 && run.wt.wanted.includes(more); n += 1) {
      D.TL.bakeSome(run.wt, 0, 4, () => Date.now(), 2000 + n);
      await D.sleep(5);
    }
    assert.ok(!run.wt.wanted.includes(more), 'DRAWN: a tile wanted after the helpers idled out was never baked');
    p4.end();
    log('DRAWN    a finished world drawn every frame lets its helpers idle out; a tile wanted afterwards still gets baked (they start again)');
  }

  /* ------------------------------------------------------------------ ERRORS: an error event is cancelled, a thrown error is answered */
  if (process.env.BAKE2_SKIP !== 'errors') // (BAKE2_SKIP=errors: to see FALLBACK red or green on its own)
  // (Reviewed 2026-12-18, B1: a helper's uncaught error left alone climbs to the page's backdrop worker, which restarts the sky on
  // the page thread for good. The shim hands the pool a real-looking ErrorEvent and counts the ones nobody cancelled.)
  {
    const w = worlds[0];
    const [spot, away] = views[0];
    const one = await D.runView(w, spot, away, null);
    const esc0 = stats.escaped;
    // (a) an ErrorEvent as a browser raises it (a script that 404s, a crash): cancelled, the pool fails, the page bakes alone
    const Dying = makeShim(2);
    const dying = D.B.createBakePool(() => new Dying());
    const a = await D.runView(w, spot, away, dying);
    assert.deepEqual(D.diff(one, a).slice(0, 5), [], 'ERRORS: the frame after a helper error event');
    assert.equal(dying.alive(), false);
    assert.equal(stats.escaped, esc0, 'ERRORS: a helper\'s ErrorEvent was left to climb on (no preventDefault)');
    // (b) a helper whose code threw answers 'failed' (makeSafeHelper): the same, with no error event at all
    const Failing = makeShim(2, false, { answerFailed: true });
    const failing = D.B.createBakePool(() => new Failing(), { silentMs: 600000 }); // (no give-up by silence: only the answer can fail it)
    const b = await D.runView(w, spot, away, failing);
    assert.deepEqual(D.diff(one, b).slice(0, 5), [], 'ERRORS: the frame after a helper answered failed');
    assert.equal(failing.alive(), false, 'ERRORS: a helper that answered failed did not fail the pool');
    assert.equal(failing.live(), 0);
    // (c) the helper's own entry turns a throw into that answer: init with a broken world, then ask for a tile
    const handle = D.B.makeSafeHelper();
    handle({ type: 'init', epoch: 1, world: { eight: true }, net: {} });
    const out = handle({ type: 'job', id: 1, face: 0, level: 0, i: 0, j: 0, clock: 0, parentSlope: new Float32Array(0) });
    assert.ok(out !== null && out.reply.type === 'failed', 'ERRORS: a helper that threw did not answer failed');
    log('ERRORS  a helper\'s ErrorEvent is cancelled (0 left to climb), a helper that threw answers failed and fails the pool, the page bakes alone and the frame is the single thread\'s');
  }

  /* ------------------------------------------------------------------ LATE READY: the rivers baked by the page before both helpers said ready */
  // (Reviewed 2026-12-18, A1: the page baked the net while the helpers were starting, none held it, and no tile was ever sent again.)
  {
    const w = worlds.find((x) => x.kind === 'temperate'); // (a world with rivers: an airless one has none, its net is baked from the start)
    const [spot, away] = views[0];
    const Held = makeShim(Infinity, false, { holdReady: true });
    const made = [];
    class HeldShim extends Held {
      constructor() {
        super();
        made.push(this);
      }
    }
    const p5 = D.B.createBakePool(() => new HeldShim());
    // One frame (the world's tiles made, the first asked for) with the helpers started but their 'ready' held back.
    const fw = D.freshOf(w);
    const fresh = D.freshView(fw, spot, away);
    D.TL.bakeHand.start = () => p5;
    D.T.terrainDraw(fresh.ts, fw, fresh.px, D.W, D.H, fresh.v(0));
    const world2 = [...fresh.ts.seen.values()][0];
    const wt2 = world2.tiles;
    assert.ok(wt2.wanted.length > 0, 'LATE READY: nothing was wanted');
    assert.ok(!wt2.rivers.baked, 'LATE READY: the world\'s rivers were baked from the start (no late-ready case to test)');
    assert.equal(p5.ready(wt2), false);
    assert.equal(p5.live(), 2);
    // The page bakes the rivers itself (the helpers not being ready), with the wanted tiles set aside so none is baked yet.
    const aside = wt2.wanted.splice(0);
    for (let n = 0; n < 400 && !wt2.rivers.baked; n += 1) D.TL.bakeSome(wt2, 100, 50, () => 0, 1);
    assert.ok(wt2.rivers.baked, 'LATE READY: the page did not bake the rivers');
    wt2.wanted.push(...aside);
    // Both helpers' 'ready' held until now (the rivers are baked already): they are released only once both are waiting.
    for (let n = 0; n < 4000 && !made.every((s) => s.held.length === 1); n += 1) {
      p5.ready(wt2);
      await D.sleep(5);
    }
    assert.ok(made.every((s) => s.held.length === 1), 'LATE READY: the helpers never said ready');
    assert.equal(p5.ready(wt2), false, 'LATE READY: ready counted before it was let through');
    for (const s of made) s.release();
    for (let n = 0; n < 4000 && !p5.ready(wt2); n += 1) await D.sleep(5);
    assert.ok(p5.ready(wt2), 'LATE READY: the helpers never became ready');
    const jobs0 = stats.jobs;
    let frames = 0;
    for (; frames < 4000 && (wt2.wanted.length > 0 || wt2.stale.length > 0); frames += 1) {
      D.TL.bakeSome(wt2, 100, 4, () => Date.now(), 1);
      await D.sleep(2);
    }
    assert.ok(wt2.wanted.length === 0 && wt2.stale.length === 0, `LATE READY: after the rivers were baked before 'ready', ${wt2.wanted.length} tiles stayed wanted for good (the helpers were never given the net)`);
    assert.ok(stats.jobs > jobs0, 'LATE READY: the helpers baked nothing');
    p5.end();
    D.TL.bakeHand.start = null;
    log(`LATE READY the rivers baked by the page before both helpers were ready: the helpers are given the net and bake the ${stats.jobs - jobs0} tiles that were wanted (no dead state)`);
  }

  /* ------------------------------------------------------------------ SILENCE: answers in before silence is judged; silence from the last word heard */
  // (Reviewed 2026-12-18, N1: a page asleep for a minute must not fail helpers whose answers are already in; a helper that keeps
  // answering is not silent because its other tile is old.) A stand-in worker said to by hand, a clock moved by hand.
  {
    class Stub {
      constructor() {
        this.sent = [];
        this.onmessage = null;
        this.onerror = null;
        this.onmessageerror = null;
      }
      postMessage(m) {
        this.sent.push(m);
      }
      terminate() {}
      say(data) {
        if (this.onmessage) this.onmessage({ data });
      }
    }
    const w = worlds.find((x) => x.kind === 'airless'); // (its net is baked from the start: no rivers to wait for)
    const fw = D.freshOf(w);
    const fresh = D.freshView(fw, 'range', 1.01);
    D.TL.bakeHand.start = null;
    D.T.terrainDraw(fresh.ts, fw, fresh.px, D.W, D.H, fresh.v(0));
    const wt = [...fresh.ts.seen.values()][0].tiles;
    assert.ok(wt.rivers.baked, 'SILENCE: the airless world\'s net is not baked');
    const tilesOf = () => [0, 1, 2].map((n) => D.TL.makeTile(0, 1, n & 1, n >> 1, wt.roots[0], true));
    const make = () => {
      const clock = { v: 0 };
      const stubs = [];
      const pool = D.B.createBakePool(
        () => {
          const s = new Stub();
          stubs.push(s);
          return s;
        },
        { now: () => clock.v, silentMs: 8000, idleMs: 1e8 },
      );
      assert.equal(pool.ready(wt), false);
      for (const s of stubs) s.say({ type: 'ready', epoch: s.sent.find((m) => m.type === 'init').epoch });
      assert.equal(pool.ready(wt), true, 'SILENCE: the stand-in helpers are not ready');
      const done = (t) => {
        for (const s of stubs) {
          const m = s.sent.find((q) => q.type === 'job' && q.face === t.face && q.level === t.level && q.i === t.i && q.j === t.j);
          if (m) return s.say({ type: 'done', id: m.id, height: new Float32Array(1), slope: new Float32Array(1), raw: null, biome: new Uint8Array(1), biomeSlope: new Float32Array(1) });
        }
        throw new Error('SILENCE: no job for the tile');
      };
      return { clock, pool, done, stubs };
    };
    // (a) the page slept a minute with an answer waiting: the answer lands, nobody is called silent
    {
      const { clock, pool, done } = make();
      const [t] = tilesOf();
      pool.send(wt, t, 1);
      clock.v = 60000;
      done(t);
      assert.equal(pool.land(wt), 1, 'SILENCE: an answer already in was not landed after a long sleep');
      assert.equal(pool.alive(), true, 'SILENCE: a page that slept a minute failed helpers whose answers were already in');
      pool.end();
    }
    // (b) a helper that keeps answering is not silent because another tile it holds is old; one that says nothing is
    {
      const { clock, pool, done } = make();
      const [a, b, c] = tilesOf();
      pool.send(wt, a, 1); // helper 0
      pool.send(wt, b, 1); // helper 1
      pool.send(wt, c, 1); // helper 0 again
      clock.v = 5000;
      done(a);
      done(b);
      assert.equal(pool.land(wt), 2);
      clock.v = 10000; // c has waited 10 s, but its helper spoke 5 s ago
      pool.land(wt);
      assert.equal(pool.alive(), true, 'SILENCE: a helper that had answered 5 s ago was called silent for the age of its other tile');
      clock.v = 14000; // 9 s since it last spoke
      pool.land(wt);
      assert.equal(pool.alive(), false, 'SILENCE: a helper silent for 9 s was not given up');
      pool.end();
    }
    log('SILENCE a page asleep a minute with answers already in fails no helper; a helper is silent after 8 s of nothing from it, not after its tile is old');
  }

  /* ------------------------------------------------------------------ FALLBACK */
  {
    const w = worlds[0];
    const [spot, away] = views[0];
    const one = await D.runView(w, spot, away, null);
    // (a) the pool refuses to start
    const refused = D.B.createBakePool(() => {
      throw new Error('no Worker');
    });
    const a = await D.runView(w, spot, away, refused, { waitReady: false });
    assert.deepEqual(D.diff(one, a).slice(0, 5), [], 'FALLBACK: a pool that refused to start');
    assert.equal(refused.alive(), false);
    assert.equal(refused.live(), 0);
    // (b) a helper dies on its third tile
    const before = stats.started;
    const Dying = makeShim(3);
    const dying = D.B.createBakePool(() => new Dying());
    const b = await D.runView(w, spot, away, dying);
    assert.deepEqual(D.diff(one, b).slice(0, 5), [], 'FALLBACK: a helper that died mid-run');
    assert.equal(dying.alive(), false, 'FALLBACK: the pool still says it is alive after a helper died');
    assert.equal(dying.live(), 0, 'FALLBACK: helpers left running after one died');
    assert.equal(stats.started - before, 2);
    assert.equal(stats.escaped, 0, 'FALLBACK: a helper\'s error was not cancelled (it would climb to the page\'s backdrop worker and restart the sky)');
    // (c) a helper dies when asked to bake the rivers: the page bakes them itself
    const DyingRivers = makeShim(Infinity, true);
    const dr = D.B.createBakePool(() => new DyingRivers());
    const wet = worlds.find((x) => x.kind === 'temperate');
    const oneWet = await D.runView(wet, spot, away, null);
    const c = await D.runView(wet, spot, away, dr);
    assert.deepEqual(D.diff(oneWet, c).slice(0, 5), [], 'FALLBACK: a helper that died on the rivers');
    assert.equal(dr.alive(), false);
    assert.equal(dr.live(), 0);
    assert.equal(stats.escaped, 0, 'FALLBACK: an error of a helper that died on the rivers was not cancelled');
    log(`FALLBACK a pool that refuses to start, and a helper that dies on its third tile, a helper that dies on the rivers: ${one.tiles.size} tiles and the frame equal to the single thread's; no helper left`);
  }

  /* ------------------------------------------------------------------ NOHELPERS, no SharedArrayBuffer */
  {
    const w = worlds[0];
    const [spot, away] = views[0];
    const jobs0 = stats.jobs;
    const one = await D.runView(w, spot, away, null);
    const again = await D.runView(w, spot, away, null);
    assert.deepEqual(D.diff(one, again), []);
    assert.equal(stats.jobs, jobs0, 'NOHELPERS: a job was sent with no pool');
    for (const f of ['bake-thread.ts', 'bake-thread.worker.ts']) {
      const text = fs.readFileSync(path.join(TERRAIN, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      assert.ok(!/SharedArrayBuffer|Atomics/.test(text), `${f} uses SharedArrayBuffer or Atomics`);
      assert.ok(!/import\.meta/.test(text), `${f} has import.meta (Node-compiled checks load it)`);
    }
    // The real worker entry (the Node check helper is a copy): it must run the helper that answers a throw, not the bare one.
    const entry = fs.readFileSync(process.env.WORKER_SRC || path.join(TERRAIN, 'bake-thread.worker.ts'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    assert.ok(/makeSafeHelper\(\)/.test(entry) && !/makeBakeHelper/.test(entry), 'ENTRY: bake-thread.worker.ts does not run makeSafeHelper (a throw in a helper would climb to the page)');
    log('NOHELPERS with no pool no job is sent and the bake is the single thread\'s; TWO helpers; no SharedArrayBuffer, Atomics or import.meta');
  }
  log('check-terrain-bake2: all claims held');
  process.exit(0);
}

main().catch((e) => {
  console.error(e && e.stack ? e.stack : e);
  process.exit(1);
});
