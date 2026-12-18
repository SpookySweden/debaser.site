// BAKE2's check shown red: each plant breaks one promise in a copy of bake-thread.ts (or tiles.ts) and Temp/check-terrain-bake2.cjs,
// pointed at the copy with BAKE_SRC / TILES_SRC (the helper threads read them too), must fail. Unplanted it must be green (run first).
// Quick mode (three planets, one view) keeps each run short. Run: node Temp/terrain-bake2/mutate-bake2.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 60 * 60_000).unref();

const TERRAIN = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'terrain');
const CHECK = path.join(__dirname, '..', 'check-terrain-bake2.cjs');
const read = (f) => fs.readFileSync(path.join(TERRAIN, f), 'utf8').replace(/\r\n/g, '\n');
const SOURCES = { bake: read('bake-thread.ts'), tiles: read('tiles.ts'), worker: read('bake-thread.worker.ts') };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bake2-plant-'));

/** `edits`: [from, to] pairs, every one must be found; `file`: bake or tiles. */
const PLANTS = [
  { name: '(a) a tile dated wrongly when its answer lands (born off by one)', file: 'bake', edits: [['p.t.born = p.clock;', 'p.t.born = p.clock + 1;']] },
  { name: '(b) a helper skips the river net', file: 'bake', edits: [['net = msg.net;', 'net = null;']] },
  { name: '(c) an answer applied to the wrong tile (the next job\'s)', file: 'bake', edits: [['const p = pending.get(d.id);', 'const p = pending.get(d.id + 1) ?? pending.get(d.id);']] },
  { name: '(d) the world copy drops a noise table (hillNoise zeroed)', file: 'bake', edits: [["world: wt.world, net: wt.rivers } satisfies ToBake", "world: { ...wt.world, hillNoise: { ...wt.world.hillNoise, perm: new Uint8Array(wt.world.hillNoise.perm.length) } }, net: wt.rivers } satisfies ToBake"]] },
  { name: "(e) the parent's data has not arrived (a zeroed biome slope is sent)", file: 'bake', edits: [['const parentSlope = t.parent === null ? new Float32Array(0) : t.parent.biomeSlope.slice();', 'const parentSlope = new Float32Array(289);']] },
  { name: '(f) a late answer after teardown is applied (end keeps the jobs, the answer is let in)', file: 'bake', edits: [['    pending.clear();\n    outNow.clear();\n    inbox = [];\n    heard = [];\n    bound = null;', '    bound = null;'], ['    if (at < 0) return;\n', '']] },
  { name: '(g) a helper left running at the end (terminate not called)', file: 'bake', edits: [['      w.terminate();\n', '']] },
  { name: '(h) `eight` not carried to the helper (its tiles made without the raw arrays)', file: 'bake', edits: [['world.eight)', 'false)']], all: true },
  { name: '(i) three helpers instead of two', file: 'bake', edits: [['export const BAKE_HELPERS = 2;', 'export const BAKE_HELPERS = 3;']] },
  { name: '(k) a child sent with a parent slope of the wrong tile (the grandparent-less zero for every non-root)', file: 'bake', edits: [['const parentSlope = t.parent === null ? new Float32Array(0) : t.parent.biomeSlope.slice();', 'const parentSlope = t.parent === null || t.parent.parent !== null ? new Float32Array(289) : t.parent.biomeSlope.slice();']] },
  { name: '(l) a helper does not bake the river net (answers with it unbaked)', file: 'bake', edits: [['      bakeRiversSome(net, Infinity);\n', '']] },
  { name: '(m) the second helper is never given the baked river net (its tiles baked dry)', file: 'bake', edits: [['for (let n = 1; n < workers.length; n += 1) workers[n].postMessage({ type: \'netin\'', 'for (let n = 1; n < 1; n += 1) workers[n].postMessage({ type: \'netin\'']] },
  { name: "(o) a helper's ErrorEvent is not cancelled (it climbs to the page's backdrop worker)", file: 'bake', edits: [['e.preventDefault?.();', '']] },
  { name: "(p) the rivers baked by the page before the helpers were ready: the helpers are not given the net", file: 'bake', edits: [['if (wt.rivers.baked && bound !== null && bound.net === wt.rivers && hasNet.some((h) => !h)) {', 'if (false as boolean) {']] },
  { name: "(q) a helper that answered failed is not believed", file: 'bake', edits: [["if (data.type === 'failed') fail();", "if (data.type === 'failed') void 0;"]] },
  { name: "(r) end() leaves its helpers no error handler (an error the other helper raised before the stop climbs to the page)", file: 'bake', edits: [['w.onerror = (e: ErrorEvent) => e.preventDefault?.();', 'w.onerror = null;']] },
  { name: "(s) the real worker entry runs the bare helper (a throw is not answered)", file: 'worker', edits: [['makeSafeHelper', 'makeBakeHelper']], all: true },
  { name: "(t) silence judged before the answers in the inbox are landed", file: 'bake', edits: [['    land(wt) {\n', '    land(wt) {\n      { const at0 = now(); for (const p of pending.values()) if (at0 - p.at > silentMs) { fail(); return 0; } }\n']] },
  { name: "(u) a helper called silent for the age of its tile, not for its own silence", file: 'bake', edits: [['at - Math.max(p.at, heard[p.helper] ?? 0) > silentMs', 'at - p.at > silentMs']] },
  { name: '(n) a re-baked tile dated by the frame, not by its birth', file: 'tiles', edits: [['hand.send(wt, t, t.born);', 'hand.send(wt, t, clock);']] },
];

function run(env) {
  return spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, BAKE2_QUICK: '1', ...env }, timeout: 15 * 60_000 });
}
const why = (r) => /AssertionError[^:]*: ([^\n]*)/.exec(r.stderr)?.[1] ?? /Error: ([^\n]*)/.exec(r.stderr)?.[1] ?? (r.stderr || r.stdout).split('\n').find((l) => l.trim()) ?? '';

let bad = 0;
try {
  const base = run({});
  console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted: ${(base.stdout + base.stderr).trim().split('\n').slice(-1)[0]}`);
  if (base.status !== 0) {
    console.log(base.stdout + base.stderr);
    process.exit(1);
  }
  for (const p of PLANTS) {
    if (process.env.ONLY && !p.name.startsWith(`(${process.env.ONLY})`)) continue;
    let text = SOURCES[p.file];
    let missing = false;
    for (const [from, to] of p.edits) {
      if (!text.includes(from)) {
        console.log(`MISSING ${p.name}: ${JSON.stringify(from.slice(0, 60))} not in ${p.file}`);
        missing = true;
        break;
      }
      text = p.all ? text.split(from).join(to) : text.replace(from, to);
    }
    if (missing) {
      bad += 1;
      continue;
    }
    const file = path.join(dir, `${p.file}-plant.ts`);
    fs.writeFileSync(file, text);
    const r = run(p.file === 'bake' ? { BAKE_SRC: file } : p.file === 'worker' ? { WORKER_SRC: file } : { TILES_SRC: file });
    if (r.status === 0) bad += 1;
    console.log(`${r.status === 0 ? 'STILL GREEN' : 'red'}  ${p.name}: ${why(r).slice(0, 200)}`);
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(bad === 0 ? `mutate-bake2: unplanted green, all ${PLANTS.length} plants turned the check red` : `mutate-bake2: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
