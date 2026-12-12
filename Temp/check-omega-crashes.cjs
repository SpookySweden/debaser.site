/**
 * CYCLICAL OMEGA's crash marks, X1 and X7 (app/lib/backdrops/cyclical/crash-log.ts; TURNS-AND-CRASHES.md), held on sandboxes and
 * candidates this check builds:
 *   A. the record: a slow crash, a fast one and a swallow by a black hole are each written down once, with who met, how heavy
 *      a crash it was (by the LIGHTER body), and the lumps it made; free bodies have numbers that stay unique across a
 *      rewind; a rewind takes back the crashes after it.
 *   B. which marks show (X7): (1) the same small crash is marked in an empty place and not in a crowded one, a sun into a sun in
 *      both; (2) following the planet in the crowded one shows its mark, the planet's earlier crash and the one that made the
 *      lump, and letting go hides them within 1.3 s; (3) 20 marks in one middling system show 4 or 5, the heaviest; (4) crowding
 *      swung either side of the floor does not flicker; (5) ALL shows every one up to 12, OFF none.
 * Plants (CRASH_PLANT=name, or run with --plants): the looked-at set left empty, the weight read from the heavier body, the
 * floor without its give: each must fail the proof named for it.
 * Run: node Temp/check-omega-crashes.cjs [--plants]
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ts = require('typescript');

const OUT = path.join(__dirname, '..', 'app', 'lib', 'backdrops');
const PLANTS = {
  'looked-empty': ['const looked = new Set(rule.looked);', 'const looked = new Set(); void rule.looked;'],
  'weight-from-heavier': ['{ kind: lightWho.kind, lump: log.lumps.has(light.key) }', '{ kind: heavyWho.kind, lump: log.lumps.has(heavy.key) }'],
  'floor-no-give': ['w >= floor - GIVE : w >= floor', 'w >= floor : w >= floor'],
};
const plant = process.env.CRASH_PLANT;

if (process.argv.includes('--plants')) {
  let bad = 0;
  for (const name of Object.keys(PLANTS)) {
    const run = spawnSync(process.execPath, [__filename], { env: { ...process.env, CRASH_PLANT: name }, encoding: 'utf8' });
    const caught = run.status !== 0;
    console.log(`${caught ? 'caught' : 'MISSED'}: ${name}${caught ? ` (${(run.stderr.match(/AssertionError[^\n]*\n?[^\n]*/) || [''])[0].replace(/\s+/g, ' ').slice(0, 140)})` : ''}`);
    if (!caught) bad += 1;
  }
  process.exit(bad === 0 ? 0 : 1);
}

const cache = new Map();
function resolveTs(from, spec) {
  const base = path.resolve(path.dirname(from), spec);
  for (const f of [base + '.ts', path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f;
  throw new Error(`cannot resolve ${spec} from ${from}`);
}
function loadTs(file, edit) {
  if (cache.has(file)) return cache.get(file).exports;
  let code = fs.readFileSync(file, 'utf8');
  if (edit) {
    assert.ok(code.includes(edit[0]), `plant text found: ${edit[0]}`);
    code = code.replace(edit[0], edit[1]);
  }
  const js = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const req = (spec) => (spec.startsWith('.') ? loadTs(resolveTs(file, spec)) : require(spec));
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const P = loadTs(path.join(OUT, 'starfieldplus/powers.ts'));
const ST = loadTs(path.join(OUT, 'starfieldplus/sim.ts'));
const RW = loadTs(path.join(OUT, 'cyclical/sandbox-rewind.ts'));
const L = loadTs(path.join(OUT, 'cyclical/crash-log.ts'), plant ? PLANTS[plant] : undefined);

let held = 0;
const ok = (cond, what) => {
  assert.ok(cond, what);
  held += 1;
};

// ---- A. the record ----
const sky = ST.newStars(200, 120);
const systems = sky.systems;
const rand = () => 0.5;
function world() {
  const sb = P.newSandbox();
  const log = L.newCrashLog();
  let clock = 100;
  L.watchCrashes(log, sb, systems, () => clock);
  return { sb, log, tick: (s) => (clock += s) };
}
const FAR = { x: 600, y: 600, z: 600 };
const step = (sb) => P.stepSandbox(sb, systems, 10, 4, 100, 1 / 60, 50, rand);
const at = (n) => ({ x: FAR.x + n, y: FAR.y, z: FAR.z });
const still = { x: 0, y: 0, z: 0 };

{
  const { sb, log } = world();
  const a = P.addFree(sb, P.PLANET, at(0), still, 1, 0.3, 0.5, 0);
  const b = P.addFree(sb, P.PLANET, at(0.1), still, 0.2, 0.2, 0.5, 0);
  ok(typeof a.id === 'number' && typeof b.id === 'number' && a.id !== b.id, 'A1 every free body has its own number');
  step(sb);
  ok(log.records.length === 1, `A2 one slow crash is one record (${log.records.length})`);
  const r = log.records[0];
  ok(r.outcome === 'merged' && !r.fast, 'A3 slow: merged');
  ok(r.heavy.key === `f${a.id}` && r.light.key === `f${b.id}`, 'A4 it names who met, the heavier and the lighter');
  ok(Math.abs(r.weight - 0.5) < 1e-9, `A5 a planet into a planet weighs 0.5 (${r.weight})`);
}
{
  const { sb, log } = world();
  const a = P.addFree(sb, P.PLANET, at(0), still, 1, 0.3, 0.5, 0);
  P.addFree(sb, P.PLANET, at(0.1), { x: 40, y: 0, z: 0 }, 0.2, 0.2, 0.5, 0);
  step(sb);
  const r = log.records[0];
  ok(r !== undefined && r.fast && r.outcome === 'shattered', 'A6 fast: shattered');
  ok(Math.abs(r.weight - 0.65) < 1e-9, `A7 fast adds 0.15 (${r && r.weight})`);
  ok(r.heavy.key === `f${a.id}`, 'A8 the heavier is the one that goes on');
}
{
  // The crash's lumps: a hook that makes lumps (what the crowd's does) is told of them; a lump is the lightest thing there is.
  const { sb, log } = world();
  let fired = false;
  sb.crash = (s, big, small) => {
    if (fired) return false;
    fired = true;
    for (let i = 0; i < 3; i += 1) P.addFree(s, P.PLANET, { x: big.x + 5 + i, y: big.y, z: big.z }, { x: 0, y: 0, z: 0 }, 0.01, 0.05, 0.5, 0);
    small.alive = false;
    return true;
  };
  P.addFree(sb, P.PLANET, at(0), still, 1, 0.3, 0.5, 0);
  P.addFree(sb, P.PLANET, at(0.1), { x: 40, y: 0, z: 0 }, 0.2, 0.2, 0.5, 0);
  step(sb);
  const r = log.records[0];
  ok(r !== undefined && r.made.length === 3 && r.made.every((k) => log.lumps.has(k)), 'A9 the lumps a crash made are named by it, and are known as lumps');
  // Now a planet hits a lump: the lighter is a lump, 0.15 (+0.15 fast), whatever the heavier is.
  const lump = sb.free.find((f) => f.id !== undefined && `f${f.id}` === r.made[0]);
  const big = P.addFree(sb, P.PLANET, { x: lump.x + 3, y: lump.y + 3, z: lump.z + 3 }, still, 1, 0.3, 0.5, 0);
  void big;
  const before = log.records.length;
  lump.x += 3;
  lump.y += 3;
  lump.z += 3;
  lump.vx = 40;
  step(sb);
  const hit = log.records.slice(before).find((x) => x.light.key === r.made[0]);
  ok(hit !== undefined && Math.abs(hit.weight - 0.3) < 1e-9, `A10 a lump into a planet weighs 0.3, by the lump (${hit && hit.weight})`);
  ok(hit !== undefined && hit.light.word === 'LUMP', 'A11 and it is called a lump');
}
{
  const { sb, log } = world();
  P.addFree(sb, P.HOLE, at(0), still, 50, 0.5, 0.5, 0);
  P.addFree(sb, P.PLANET, at(0.2), still, 0.2, 0.2, 0.5, 0);
  step(sb);
  const r = log.records[0];
  ok(r !== undefined && r.outcome === 'swallowed' && r.heavy.kind === P.HOLE, 'A12 a hole swallowing a planet is a record, the hole the heavier');
  ok(r !== undefined && Math.abs(r.weight - 0.6) < 1e-9, `A13 a planet into a black hole weighs 0.6 (${r && r.weight})`);
}
{
  const { sb, log } = world();
  const a = P.addFree(sb, P.PLANET, at(0), still, 1, 0.3, 0.5, 0);
  const rw = RW.newRewind(1, 120);
  RW.rewindTick(rw, sb, 0);
  const b = P.addFree(sb, P.PLANET, at(5), still, 1, 0.3, 0.5, 0);
  ok(b.id > a.id, 'A14 numbers go up');
  log.ls = 5;
  P.addFree(sb, P.PLANET, at(5.1), still, 0.2, 0.2, 0.5, 0);
  step(sb);
  ok(log.records.length === 1 && log.records[0].ls === 5, 'A15 the record says when, in the galaxy\'s own seconds');
  RW.rewindTick(rw, sb, 1);
  RW.rewindBack(rw, sb, 1);
  L.trimAfter(log, 0);
  ok(log.records.length === 0, 'A16 a rewind takes back the crashes after it');
  const c = P.addFree(sb, P.PLANET, at(9), still, 1, 0.3, 0.5, 0);
  ok(c.id > b.id, 'A17 a body made after a rewind never reuses a number that was handed out');
  ok(sb.free.every((f) => typeof f.id === 'number'), 'A18 the bodies a rewind put back keep their numbers');
}

// ---- B. which marks show ----
const cand = (n, over) => ({
  key: `c${n}`, soon: false, weight: 0.5, x: 0, y: 0, z: 0, system: 0, who: [`f${n}a`, `f${n}b`], made: [], t: 0, words: ['A', 'B'], fast: false, outcome: 'merged', n, ...over,
});
const rule = (over) => ({ mode: 'smart', now: 0, dt: 0.05, real: 0, crowd: () => 0, looked: [], memory: new Map(), ...over });
const settle = (cands, r, secs = 1) => {
  let out = [];
  for (let i = 0; i < Math.round(secs / 0.05); i += 1) {
    r.real += 50;
    out = L.showOf(cands, r);
  }
  return out;
};
const keys = (out) => out.filter((m) => m.strength > 0.5).map((m) => m.key).sort();

{
  const smallHit = cand(1, { weight: 0.65, who: ['lump', 'planet'] });
  const sunHit = cand(2, { weight: 1, who: ['sunA', 'sunB'] });
  const empty = settle([smallHit, sunHit], rule({ crowd: () => 0.1 }));
  const crowded = settle([smallHit, sunHit], rule({ crowd: () => 0.9 }));
  ok(keys(empty).includes('c1') && keys(empty).includes('c2'), 'B1a in an empty place the small crash and the sun crash are both marked');
  ok(!keys(crowded).includes('c1') && keys(crowded).includes('c2'), 'B1b in a crowded one the small crash is not marked and the sun crash is');
}
{
  // The planet's earlier crash, the crash that made the lump it was hit by, and an unrelated small one, all in a crowded core.
  const made = cand(1, { weight: 0.5, who: ['x', 'y'], made: ['lump'] });
  const earlier = cand(2, { weight: 0.3, who: ['planet', 'moon'] });
  const hit = cand(3, { weight: 0.45, who: ['lump', 'planet'] });
  const other = cand(4, { weight: 0.3, who: ['p', 'q'] });
  const all = [made, earlier, hit, other];
  const r = rule({ crowd: () => 0.9 });
  ok(keys(settle(all, r)).length === 0, 'B2a in the crowded core, none of the small ones is marked');
  r.looked = ['planet'];
  const looking = keys(settle(all, r, 0.5));
  ok(looking.includes('c3'), 'B2b following the planet shows the crash it was in');
  ok(looking.includes('c2'), 'B2c and the planet\'s earlier crash');
  ok(looking.includes('c1'), 'B2d and the crash that made the lump that hit it');
  ok(!looking.includes('c4'), 'B2e and not one that is nothing to do with it');
  r.looked = [];
  ok(keys(settle(all, r, 0.5)).length > 0, 'B2f just after he looks away they are still there');
  ok(keys(settle(all, r, 1.3)).length === 0, 'B2g and gone within 1.3 s');
}
{
  const many = [];
  for (let i = 0; i < 20; i += 1) many.push(cand(i + 1, { weight: 0.45 + i * 0.02, who: [`a${i}`, `b${i}`] }));
  const out = keys(settle(many, rule({ crowd: () => 0.5 })));
  ok(out.length === 4 || out.length === 5, `B3a 20 marks in a system of crowding 0.5 show 4 or 5 (${out.length})`);
  const heaviest = many.slice(-out.length).map((c) => c.key).sort();
  ok(JSON.stringify(out) === JSON.stringify(heaviest), 'B3b and they are the heaviest');
}
{
  // A mark at the edge of the floor: crowding swung 0.05 either side of it for 5 seconds.
  const c = cand(1, { weight: 0.4, who: ['a', 'b'] });
  const r = rule({ crowd: () => 0.5 });
  let flips = 0;
  let last = null;
  for (let i = 0; i < 100; i += 1) {
    const crowd = 0.5 + (i % 2 === 0 ? -0.05 : 0.05);
    r.crowd = () => crowd;
    r.real += 50;
    L.showOf([c], r);
    const on = r.memory.get(c.key)?.on === true;
    if (last !== null && on !== last) flips += 1;
    last = on;
  }
  ok(flips <= 1, `B4 crowding swung either side of a mark's floor changes its state at most once (${flips})`);
}
{
  const many = [];
  for (let i = 0; i < 20; i += 1) many.push(cand(i + 1, { weight: 0.2, who: [`a${i}`, `b${i}`] }));
  const all = keys(settle(many, rule({ mode: 'all', crowd: () => 0.9 })));
  ok(all.length === 12, `B5a ALL shows every one up to 12 on the screen (${all.length})`);
  ok(settle(many, rule({ mode: 'off' })).length === 0, 'B5b OFF shows none');
}
{
  // A purple mark ages: a small one gives way before a big one where it is busy.
  const c = cand(1, { weight: 0.6, t: 0, who: ['a', 'b'] });
  ok(Math.abs(L.weightNow(c, 300) - 0.3) < 1e-9, 'B6 a purple mark\'s weight halves over 5 minutes');
  ok(L.weightNow({ ...c, soon: true }, 300) === 0.6, 'B7 a red one does not age');
}
{
  // A coming crash that changed (X2: the old flight's mark leaves the list) fades out over 0.3 s, it does not vanish.
  const soon = cand(1, { soon: true, weight: 0.85, who: ['a', 'b'] });
  const r = rule({ crowd: () => 0 });
  settle([soon], r);
  let out = L.showOf([], r);
  ok(out.length === 1 && out[0].strength > 0 && out[0].strength < 0.7, `B8a a mark gone from the list is still there, fainter, the next picture (${out.length})`);
  for (let i = 0; i < 8; i += 1) {
    r.real += 50;
    out = L.showOf([], r);
  }
  ok(out.length === 0, 'B8b and gone within 0.3 s');
  const about = settle([cand(2, { soon: true, weight: 0.85, who: ['c', 'd'], about: true })], rule({ crowd: () => 0 }));
  ok(about.length === 1 && Math.abs(about[0].strength - 0.4) < 1e-9, `B9 a mark from a partial flight is 0.4 strong (${about[0] && about[0].strength})`);
}

console.log(`ok: ${held} things held${plant ? ` (PLANT ${plant} NOT CAUGHT)` : ''}`);
