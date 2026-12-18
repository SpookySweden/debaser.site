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
    // (c) a helper dies when asked to bake the rivers: the page bakes them itself
    const DyingRivers = makeShim(Infinity, true);
    const dr = D.B.createBakePool(() => new DyingRivers());
    const wet = worlds.find((x) => x.kind === 'temperate');
    const oneWet = await D.runView(wet, spot, away, null);
    const c = await D.runView(wet, spot, away, dr);
    assert.deepEqual(D.diff(oneWet, c).slice(0, 5), [], 'FALLBACK: a helper that died on the rivers');
    assert.equal(dr.alive(), false);
    assert.equal(dr.live(), 0);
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
    log('NOHELPERS with no pool no job is sent and the bake is the single thread\'s; TWO helpers; no SharedArrayBuffer, Atomics or import.meta');
  }
  log('check-terrain-bake2: all claims held');
  process.exit(0);
}

main().catch((e) => {
  console.error(e && e.stack ? e.stack : e);
  process.exit(1);
});
