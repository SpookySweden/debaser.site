/**
 * THE WAY DOWN INTO A SMALL GALAXY (docs/lanes/the-sky/FEEDBACK.md, 25 December, 22:38Z: "the small galaxy's steep view"): one looked 76 degrees down on it all the way to a sun.
 *   1 from a fifth of its radius off a sun in to it one looks at most 20 degrees up or down
 *   2 it never tips: no roll turns the view by more than 16 degrees, in or out, and between two pictures it turns by at most 3
 *   3 the way out is the way in: as far off as one came in one looks from the slant one came in with, to 3 degrees
 *   4 without the arms (`POSTS` alone) a small galaxy has the slant it had
 * Run: node Temp/check-omega-small-way.cjs [--say]        --plants: each planted fault must be caught
 */
const assert = require('node:assert/strict'), { spawnSync } = require('node:child_process'), { side, dotOf, into, ROOT } = require('./hearth/kit.cjs'), P = 'starfieldplus/posts.ts', opt = (n) => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; };
const PLANTS = {
  steep: [P, "?.kind === 'dwarf';", "?.kind === 'none';", '1'],
  tips: [P, '    visit.pitch += slantTo(at, y / r, was.own > 0 ? 1 : -1) - was.own + slipNow(was, at, 1);\n', '', '2'],
  flat: [P, '    visit.steepWas = visit.pitch;\n', '', '3'],
  always: [P, 'const isSmall = (state: StarState): boolean => ARMS.on && ', 'const isSmall = (state: StarState): boolean => ', '4'],
};
if (process.argv.includes('--plants')) { let bad = 0; for (const [name, p] of Object.entries(PLANTS)) { const r = spawnSync(process.execPath, [__filename, '--plant', name], { encoding: 'utf8' }), ok = r.stderr.includes(`ERR_ASSERTION]: ${p[3]} `); bad += ok ? 0 : 1; console.log(`${ok ? 'caught' : 'MISSED'} ${name}: ${(/ERR_ASSERTION\]: (.*)/.exec(r.stderr)?.[1] ?? r.stdout + r.stderr.slice(0, 300)).slice(0, 150)}`); } process.exit(bad); }
const plants = opt('--plant') === null ? [] : [PLANTS[opt('--plant')].slice(0, 3)], w = 384, h = 216;
function ride(on, pl) {
  const me = side(ROOT, { hearth: true, w, h, f: 0.42, plants: pl }), L = me.L, g0 = () => me.state.galaxy; if (on) me.act(L('starfieldplus/arms.ts').ARMS_ON); else { L('starfieldplus/posts.ts').POSTS.on = true; }
  const g = into(me, dotOf(me, 'dwarf', 0, ['burning', 'young'])), R = g.portrait.radius, W = L('starfieldplus/whereabouts.ts'), cam = () => W.galaxyCameraOf(g0()), down = () => Math.asin(Math.max(-1, Math.min(1, -cam().fy))) * 57.2958;
  const seen = (s) => { const c = cam(), d = [s.x - c.x, s.y - c.y, s.z - c.z], q = d[0] * c.fx + d[1] * c.fy + d[2] * c.fz; return q <= 0 ? null : { x: w / 2 + ((d[0] * c.rx + d[1] * c.ry + d[2] * c.rz) * c.focal) / q, y: h / 2 - ((d[0] * c.ux + d[1] * c.uy + d[2] * c.uz) * c.focal) / q }; };
  let turn = 0, was = null; const pics = (n) => { for (let k = 0; k < n; k += 1) { me.step(); if (k % 6 === 5) me.draw(); const c = cam(); if (was) turn = Math.max(turn, Math.acos(Math.min(1, c.fx * was[0] + c.fy * was[1] + c.fz * was[2])) * 57.2958); was = [c.fx, c.fy, c.fz]; } };
  me.env.pointer = { x: w / 2, y: h / 2, down: false }; for (let k = 0; k < 14 && Math.hypot(cam().x, cam().y, cam().z) / R < 3.5; k += 1) { me.act('wheel-out'); pics(30); } pics(90);
  const could = g.systems.map((s, k) => ({ s, k })).filter(({ s }) => s.planets.length > 0 && seen(s) && Math.abs(Math.hypot(s.x, s.y, s.z) / R - 0.5) < 0.25), sun = could[Math.floor(could.length * 0.4)].k, off = () => { const s = g0().systems[g0().visit?.system ?? sun]; return Math.hypot(s.x - cam().x, s.y - cam().y, s.z - cam().z) / R; };
  const rows = []; turn = 0; was = null;
  const roll = (way) => { if (way === 'in') { const p = seen(g0().systems[g0().visit && off() < 0.5 ? g0().visit.system : sun]); if (p) me.env.pointer = { ...p, down: false }; } me.act(`wheel-${way}`); pics(40); if (me.state.rung === 'galaxy') rows.push({ way, off: off(), down: down() }); };
  roll('in'); turn = 0; for (let k = 0; k < 44 && off() > 0.0006; k += 1) roll('in'); pics(60); for (let k = 0; k < 60 && me.state.rung === 'galaxy' && off() < 3; k += 1) roll('out');
  if (process.argv.includes('--say')) for (const r of rows) console.log(on, r.way, r.off.toFixed(4), r.down.toFixed(1)); return { rows, turn };
}
const { rows, turn } = ride(true, plants), ins = rows.filter((r) => r.way === 'in'), outs = rows.filter((r) => r.way === 'out');
assert.ok(ins[0].down > 45 && ins.at(-1).off < 0.003 && outs.at(-1).off > 2, `0 (from ${ins[0].down.toFixed(0)} degrees and ${ins[0].off.toFixed(2)} radii in to ${ins.at(-1).off.toFixed(4)} and out to ${outs.at(-1).off.toFixed(2)}: this way proves nothing)`);
const near = Math.max(...ins.filter((r) => r.off < 0.2 && r.off > 0.0022).map((r) => Math.abs(r.down))); assert.ok(near <= 20, `1 from a fifth of its radius in one looks ${near.toFixed(0)} degrees down`);
let most = 0; for (const l of [ins, outs]) for (let k = 1; k < l.length; k += 1) most = Math.max(most, Math.abs(l[k].down - l[k - 1].down)); const end = Math.abs(ins.at(-1).down); assert.ok(most <= 16 && turn <= 3 && end <= 20, `2 a roll tips the view by ${most.toFixed(0)} degrees, a picture by ${turn.toFixed(1)}; at the sun one looks ${end.toFixed(0)} down`);
const last = outs.at(-1), same = ins.reduce((a, b) => (Math.abs(Math.log(b.off / last.off)) < Math.abs(Math.log(a.off / last.off)) ? b : a)); assert.ok(Math.abs(last.down - same.down) < 3, `3 out ${last.off.toFixed(2)} radii off one looks ${last.down.toFixed(0)} degrees down, on the way in ${same.down.toFixed(0)}`);
{ const [a, b] = [ride(false, plants), ride(false, [PLANTS.steep.slice(0, 3)])]; assert.deepEqual(a.rows, b.rows, '4 without the arms a small galaxy is seen from another slant than it was'); }
console.log(`ok   from ${ins[0].down.toFixed(0)} degrees down; from a fifth of its radius in at most ${near.toFixed(0)}; no roll by more than ${most.toFixed(0)}, no picture by more than ${turn.toFixed(1)}; out again ${last.down.toFixed(0)}`);
