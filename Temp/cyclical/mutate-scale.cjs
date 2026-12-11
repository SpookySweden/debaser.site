// CYCLICAL scale's checks, shown red: each plant breaks one promise in a copy of live-step.ts, card-forces.ts or live-cap.ts
// (the real files are never touched) and the check that guards it, pointed at the copy, must fail on it. Unplanted both must be
// green (run first). A and C: Temp/check-cyclical-scale.cjs (LIVESTEP_SRC, LIVECAP_SRC). B: Temp/gravity/check-card-forces.cjs
// (CARDFORCES_SRC; a browser, so run this whole script through heavy-step).
//   node Temp/cyclical/mutate-scale.cjs [--only a|b|c]
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 14 * 60_000).unref();

const DIR = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical');
const NODE_CHECK = path.join(__dirname, '..', 'check-cyclical-scale.cjs');
const CARD_CHECK = path.join(__dirname, '..', 'gravity', 'check-card-forces.cjs');
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;

const text = (f) => fs.readFileSync(path.join(DIR, f), 'utf8').replace(/\r\n/g, '\n');
// The card path (part b) waits on claude/omega-api-scale: its plants run only where its files are.
const HAS_CARD = fs.existsSync(path.join(DIR, 'card-forces.ts')) && fs.existsSync(CARD_CHECK);
const SRC = { step: text('live-step.ts'), card: HAS_CARD ? text('card-forces.ts') : '', cap: text('live-cap.ts') };

// `from` is a list of texts, each replaced (everywhere it occurs) by the same place in `to`.
const PLANTS = [
  // A: live-step.ts's grid
  { part: 'a', file: 'step', env: 'LIVESTEP_SRC', name: 'A visits only its own cell', from: ['let cz = gz - 1; cz <= gz + 1;', 'let cx = gx - 1; cx <= gx + 1;'], to: ['let cz = gz; cz <= gz;', 'let cx = gx; cx <= gx;'] },
  { part: 'a', file: 'step', env: 'LIVESTEP_SRC', name: 'A sums the candidates in cell order, not system order', from: ['while (q >= 0 && pool[poolUsed + q] > v) {'], to: ['while (false) {'] },
  { part: 'a', file: 'step', env: 'LIVESTEP_SRC', name: 'A cuts the cells wrongly for the body (double-width cells)', from: ['const gx = Math.floor(bx / REACH) - minCx;'], to: ['const gx = Math.floor(bx / (REACH * 2)) - minCx;'] },
  { part: 'a', file: 'step', env: 'LIVESTEP_SRC', name: 'A drops the last row of cells from every list', from: ['if (cz < 0 || cz >= nz) continue;'], to: ['if (cz < 0 || cz >= nz - 1) continue;'] },
  { part: 'a', file: 'step', env: 'LIVESTEP_SRC', name: 'A shares one list between cells that differ in z', from: ['const key = (gz + 1) * ex + gx + 1;'], to: ['const key = gx + 1;'] },
  { part: 'a', file: 'step', env: 'LIVESTEP_SRC', name: 'A builds an array every call', from: ['if (cand.length < count) cand = new Int32Array(count);'], to: ['cand = new Int32Array(count);'] },
  { part: 'a', file: 'step', env: 'LIVESTEP_SRC', name: 'A gives a body with no place no systems', from: ['for (let k = 0; k < count; k += 1) cand[k] = k;\n        src = cand;\n        nc = count;'], to: ['src = cand;\n        nc = 0;'] },
  { part: 'a', file: 'step', env: 'LIVESTEP_SRC', name: 'A never gives way to the plain loop for a wide universe', from: ['if ((nx + 2) * (nz + 2) > MOST_CELLS) return outerAll(sb, systems, count, strength, light);'], to: [''] },
  { part: 'a', file: 'step', env: 'LIVESTEP_SRC', name: 'A is never switched on (the plain loop always)', from: ['const useGrid = opts.grid !== false;'], to: ['const useGrid = false;'] },
  // B: card-forces.ts
  { part: 'b', file: 'card', env: 'CARDFORCES_SRC', name: 'B has no fallback when the card is lost', from: ['    cpu(w);\n  }) as CardForces;'], to: ['  }) as CardForces;'] },
  { part: 'b', file: 'card', env: 'CARDFORCES_SRC', name: 'B readback stale (never reads this call\'s pass)', from: ['context.readPixels(0, 0, k.side, rows, context.RGBA, context.FLOAT, k.out);'], to: [''] },
  { part: 'b', file: 'card', env: 'CARDFORCES_SRC', name: 'B no softening', from: ['u.e2.value = w.soft * w.soft;'], to: ['u.e2.value = 0;'] },
  { part: 'b', file: 'card', env: 'CARDFORCES_SRC', name: 'B reads one row short', from: ['const rows = Math.max(1, Math.ceil(n / k.side));'], to: ['const rows = Math.max(1, Math.floor(n / k.side));'] },
  { part: 'b', file: 'card', env: 'CARDFORCES_SRC', name: 'B dispose keeps the context', from: ['renderer.forceContextLoss();'], to: [''] },
  { part: 'b', file: 'card', env: 'CARDFORCES_SRC', name: 'B ignores the probe it is given', from: ['(opts.probe ?? probe)()'], to: ['probe()'] },
  { part: 'b', file: 'card', env: 'CARDFORCES_SRC', name: 'B never notices a lost context', from: ["if (context.isContextLost()) {\n      giveUp('the card was lost');\n      return false;\n    }"], to: [''] },
  { part: 'b', file: 'card', env: 'CARDFORCES_SRC', name: 'B ignores `least`', from: ['w.n >= Math.max(least, 2)'], to: ['w.n >= 2'] },
  { part: 'b', file: 'card', env: 'CARDFORCES_SRC', name: 'B never grows its texture', from: ['if (!kit || side > kit.side) {'], to: ['if (!kit) {'] },
  { part: 'b', file: 'card', env: 'CARDFORCES_SRC', name: 'B never sends the count', from: ['u.count.value = n;'], to: [''] },
  { part: 'b', file: 'card', env: 'CARDFORCES_SRC', name: 'B uses G = 1', from: ['u.g.value = w.g;'], to: ['u.g.value = 1;'] },
  // C: live-cap.ts
  { part: 'c', file: 'cap', env: 'LIVECAP_SRC', name: 'C no quiet after a step down', from: ['quietLeft = quietMs;'], to: ['quietLeft = 0;'] },
  { part: 'c', file: 'cap', env: 'LIVECAP_SRC', name: 'C goes under least', from: ['if (cap <= least) return false;', 'cap = Math.max(least, Math.min(cap, from) - step);'], to: ['', 'cap = Math.min(cap, from) - step;'] },
  { part: 'c', file: 'cap', env: 'LIVECAP_SRC', name: 'C drops two steps at once', from: ['cap = Math.max(least, Math.min(cap, from) - step);'], to: ['cap = Math.max(least, Math.min(cap, from) - 2 * step);'] },
  { part: 'c', file: 'cap', env: 'LIVECAP_SRC', name: 'C judges a window of a few frames (a spike drops it)', from: ['return size < MIN_FRAMES ? 0 : -1;'], to: ['return -1;'] },
  { part: 'c', file: 'cap', env: 'LIVECAP_SRC', name: 'C the median is the slowest frame', from: ['const median = sorted[size >> 1];'], to: ['const median = sorted[size - 1];'] },
  { part: 'c', file: 'cap', env: 'LIVECAP_SRC', name: 'C a failed climb does not back off', from: ['quietMs = sinceStep < WINDOW_MS * 2 && lastWasUp ? Math.min(QUIET_MS * QUIET_CAP, quietMs * 2) : QUIET_MS;'], to: ['quietMs = QUIET_MS;'] },
  { part: 'c', file: 'cap', env: 'LIVECAP_SRC', name: 'C the back-off has no cap', from: ['Math.min(QUIET_MS * QUIET_CAP, quietMs * 2)'], to: ['quietMs * 2'] },
  { part: 'c', file: 'cap', env: 'LIVECAP_SRC', name: 'C climbs without a whole window', from: ['return spanMs >= WINDOW_MS || size === MOST_SAMPLES ? 1 : 0;'], to: ['return 1;'] },
  { part: 'c', file: 'cap', env: 'LIVECAP_SRC', name: 'C climbs past most', from: ['cap = Math.min(most, cap + step);'], to: ['cap = cap + step;'] },
  { part: 'c', file: 'cap', env: 'LIVECAP_SRC', name: 'C builds an array every call', from: ['    const f = frameOf(frameMs);\n    // Add'], to: ['    const f = frameOf(frameMs);\n    void new Float64Array(1);\n    // Add'] },
  { part: 'c', file: 'cap', env: 'LIVECAP_SRC', name: 'C reads a clock', from: ['    const f = frameOf(frameMs);\n    // Add'], to: ['    const f = frameOf(frameMs);\n    void Date.now();\n    // Add'] },
  { part: 'c', file: 'cap', env: 'LIVECAP_SRC', name: 'C trusts a NaN frame time', from: ['Number.isFinite(frameMs) && frameMs > 0 ? frameMs : 0'], to: ['frameMs'] },
  // The rooms (CROWD's second dial).
  { part: 'c', file: 'cap', env: 'LIVECAP_SRC', name: "C ROOMS: the crowd's dial fed to the bodies' (slow frames take the bodies' room first)", from: ['moved = overFloor ? crowd.down(needs) : nearBodies && heavy.down();'], to: ['moved = (nearBodies && heavy.down()) || (overFloor && crowd.down(needs));'] },
  { part: 'c', file: 'cap', env: 'LIVECAP_SRC', name: 'C ROOMS: both dials come down at once', from: ['moved = overFloor ? crowd.down(needs) : nearBodies && heavy.down();'], to: ['moved = [overFloor && crowd.down(needs), nearBodies && heavy.down()].some(Boolean);'] },
  { part: 'c', file: 'cap', env: 'LIVECAP_SRC', name: 'C ROOMS: the crowd comes down from its room, not from what shows', from: ['crowd.down(needs)'], to: ['crowd.down()'] },
  { part: 'c', file: 'cap', env: 'LIVECAP_SRC', name: 'C ROOMS: the crowd climbs whatever it shows', from: ['const nearCrowd = (used.dots > 0 || used.light > 0) && held > crowd.at() - dots.step;'], to: ['const nearCrowd = true;'] },
  { part: 'c', file: 'cap', env: 'LIVECAP_SRC', name: "C ROOMS: the bodies' room climbs with none near it", from: ['moved = (nearBodies && heavy.up()) ||'], to: ['moved = heavy.up() ||'] },
  { part: 'c', file: 'cap', env: 'LIVECAP_SRC', name: 'C ROOMS: LIGHT is not counted', from: ['Math.ceil(Math.max(0, used.light - light.least) / light.step)'], to: ['0'] },
  { part: 'c', file: 'cap', env: 'LIVECAP_SRC', name: 'C ROOMS: the window is never started afresh', from: ['    if (moved) {\n      judge.clear();'], to: ['    if (moved) {'] },
  { part: 'c', file: 'cap', env: 'LIVECAP_SRC', name: 'C ROOMS: a new answer every frame', from: ['    if (!nearBodies && !nearCrowd && !overFloor) return out;\n'], to: ['    if (!nearBodies && !nearCrowd && !overFloor) return out;\n    return { ...out };\n'] },
];

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'scale-plant-'));
const run = (check, env) => spawnSync(process.execPath, [check], { encoding: 'utf8', env: { ...process.env, ...env } });
const first = (r) => (/AssertionError[^:]*: ([^\n]*)/.exec(r.stderr)?.[1] ?? r.stderr.split('\n').find((l) => l.trim()) ?? '').slice(0, 170);
const real = { step: path.join(DIR, 'live-step.ts'), cap: path.join(DIR, 'live-cap.ts') };

let bad = 0;
let planted = 0;
try {
  if (only === null || only === 'a' || only === 'c') {
    const base = run(NODE_CHECK, {});
    console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted A and C: ${(base.stdout + base.stderr).split('\n').find((l) => l.trim()) ?? ''}`);
    if (base.status !== 0) bad += 1;
  }
  if (HAS_CARD && (only === null || only === 'b')) {
    const base = run(CARD_CHECK, {});
    console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted B: ${(base.stdout + base.stderr).split('\n').filter((l) => l.trim()).pop() ?? ''}`);
    if (base.status !== 0) bad += 1;
  }
  for (const p of PLANTS) {
    if ((only && p.part !== only) || (p.part === 'b' && !HAS_CARD)) continue;
    let src = SRC[p.file];
    let missing = false;
    p.from.forEach((f, i) => {
      if (!src.includes(f)) missing = true;
      else src = src.split(f).join(p.to[i]);
    });
    if (missing) {
      console.log(`MISSING ${p.name}: text not in the source`);
      bad += 1;
      continue;
    }
    planted += 1;
    const file = path.join(dir, `${p.file}.ts`);
    fs.writeFileSync(file, src);
    const env = p.part === 'b' ? { [p.env]: file } : { LIVESTEP_SRC: real.step, LIVECAP_SRC: real.cap, [p.env]: file };
    const r = run(p.part === 'b' ? CARD_CHECK : NODE_CHECK, env);
    if (r.status === 0) bad += 1;
    console.log(`${r.status === 0 ? 'STILL GREEN' : 'red'}  ${p.name}: ${first(r)}`);
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(bad === 0 ? `mutate-scale: unplanted green, all ${planted} plants turned the check red` : `mutate-scale: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
