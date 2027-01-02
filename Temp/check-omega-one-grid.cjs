/*
 * ONE GRID FOR EVERYBODY (`cyclical/darkmatter.ts` LADDER; Luke: one universe, the same for everybody): which speck of the web's threads is lit goes by the grid they are laid on, and the grid by how far space has spread at the moment, never by when a page opened.
 *   1 the ladder: at no spread is the grid more than 6 in 100 off the screen's own, and at both ends it is the screen's own; it stands still from one rung to the next (as many grids as rungs, no flutter between two)
 *   2 two pages at one moment, with one window and one view, that came at other times or draw at another pace: the same grid, and at CYCLE 60 the same lit cells but for 2 in 100 (the next set, which each goes over to in its own time)
 *   3 the web is no thinner, fuller or brighter than on each page's own grid: specks within 6 in 100, light within 2
 * Run: node Temp/check-omega-one-grid.cjs [--only 1,2] [--plants]
 */
'use strict';
const assert = require('node:assert/strict'), { spawnSync } = require('node:child_process'), L = require('./THE-VIEW/load.cjs');
const argv = process.argv.slice(2), plant = argv.includes('--plant') ? argv[argv.indexOf('--plant') + 1] : null, FILE = 'cyclical/darkmatter.ts', [w, h] = [600, 323];
/** name: [what is there, what is put there, the claim that must catch it] */
const PLANTS = {
  own: ['export const LADDER = { on: true,', 'export const LADDER = { on: false,', '2'],
  flutter: ['    [wide, tall] = [Math.round(W * by), Math.round(H * by)];', '    [wide, tall] = [Math.round((wide * onLadder(view.k)) / view.k), Math.round((tall * onLadder(view.k)) / view.k)];', '1'],
  coarse: ['by: 1.1161231740339044', 'by: 1.7320508075688772', '1'],
  thin: ['    const by = (view.s', '    const by = 0.8 * (view.s', '3'],
};
const edit = plant === null ? null : (file, text) => { if (!file.replace(/\\/g, '/').endsWith(FILE)) return text; const [from, to] = PLANTS[plant], now = text.replace(/\r\n/g, '\n'); assert.equal(now.split(from).length, 2, `the plant ${plant} finds its place ${now.split(from).length - 1} times`); return now.replace(from, () => to); };
const lum = (p) => 3 * (p & 255) + 6 * ((p >>> 8) & 255) + ((p >>> 16) & 255);
/** A page opened `before` seconds ahead of share `f` of universe `N`, which draws every `pace` ms: its picture at `f`, the grid and the specks. `own`: with a grid of its own, as it was. */
function visit(N, f, minutes, before, pace, own = false) {
  const e = L.engine(edit), D = e.lib(FILE), E = e.V.surveyEngine, T = e.moment(N, f, minutes), env = { w, h, pointer: null, solids: [], random: L.random(7), ground: 0 }, values = e.values({ minutes }), px = new Uint32Array(w * h), z = 1 / e.spreadAt(f);
  if (own) D.LADDER.on = false;
  e.clock.now = T - before * 1000; const state = E.init(env, values);
  for (let k = Math.round((before * 1000) / pace); k >= 0; k -= 1) { const { root } = state.cosmos; root.cam = { x: 0.5, y: 0.25, z, lift: 0 }; root.camTo = { ...root.cam }; root.glide = null; root.roamed = true; e.clock.now = T - k * pace; E.step(state, values, env); px.fill(0); E.render(state, values, px, e.palette, env); }
  let [lit, light] = [0, 0]; for (const p of px) { const v = lum(p); if (v > 0) { lit += 1; light += v; } }
  return { px: px.slice(), lit, light, grid: D.DREW.grid, specks: D.DREW.specks };
}
const claims = {
  1() {
    const e = L.engine(edit), D = e.lib(FILE), grids = new Map(), { S } = e; let worst = 0;
    // (The grid a page really lays on, at every spread there is: read as it draws the web in a picture of nothing else.)
    const cap = visitAt(e);
    for (let n = 512; n <= 1536; n += 1) { const k = n / 512, grid = cap(k), own = D.threadGrid(S.viewAt(w, h, { x: 0.5, y: 0.25, z: 1 / k }, k))[0]; grids.set(grid, (grids.get(grid) ?? 0) + 1); worst = Math.max(worst, Math.abs(grid / own - 1)); if (n === 512 || n === 1536) assert.ok(Math.abs(grid - own) <= 1, `at spread ${k} the grid is ${grid} and the screen's own ${own}`); }
    assert.ok(worst < 0.06, `the grid is ${(100 * worst).toFixed(1)} in 100 off the screen's own`);
    assert.ok(grids.size === 11, `${grids.size} grids on ten rungs and the ground: it flutters (${[...grids.keys()].slice(0, 6).join(', ')} ...)`);
    return `1025 spreads, ${grids.size} grids, at most ${(100 * worst).toFixed(1)} in 100 off the screen's own`;
  },
  2() {
    const said = [];
    for (const [N, f] of [[3950, 0.5], [3927, 0.45]]) {
      const a = visit(N, f, 60, 12, 1000 / 60);
      for (const [name, before, pace] of [['came half a second sooner', 12.5, 1000 / 60], ['draws 30 a second', 12, 1000 / 30], ['came 8 s before', 8, 1000 / 60], ['came a minute before', 60, 1000 / 30]]) {
        const b = visit(N, f, 60, before, pace); let other = 0; for (let k = 0; k < a.px.length; k += 1) if (a.px[k] !== b.px[k] && lum(a.px[k]) > 0) other += 1;
        assert.equal(b.grid, a.grid, `universe ${N}: who ${name} has the web on a grid of ${b.grid}, and the other on ${a.grid}`);
        assert.ok(other < 0.02 * a.lit, `universe ${N}: who ${name} has ${((100 * other) / a.lit).toFixed(1)} in 100 of the lit cells otherwise`); said.push((100 * other) / a.lit);
      }
    }
    return `${said.length} pairs of pages at CYCLE 60: one grid, and ${Math.min(...said).toFixed(1)} to ${Math.max(...said).toFixed(1)} in 100 of the lit cells otherwise`;
  },
  3() {
    const said = [];
    for (const [N, f] of [[3950, 0.35], [3950, 0.5], [3927, 0.45]]) { const a = visit(N, f, 10, 0, 1000 / 60), b = visit(N, f, 10, 0, 1000 / 60, true), [specks, light] = [a.specks / b.specks - 1, a.light / b.light - 1]; assert.ok(Math.abs(specks) < 0.06 && Math.abs(light) < 0.02, `universe ${N} at ${f}: ${(100 * specks).toFixed(1)} in 100 more specks and ${(100 * light).toFixed(1)} more light than on the page's own grid`); said.push(`${(100 * specks).toFixed(1)} and ${(100 * light).toFixed(1)}`); }
    return `specks and light against each page's own grid, in 100: ${said.join('; ')}`;
  },
};
/** The grid the web is kept on at spread `k` (`DREW.keeps`), by the web's own drawing with the view of that spread. */
function visitAt(e) {
  const D = e.lib(FILE), { S } = e, real = D.drawUnseen, E = e.V.surveyEngine, env = { w, h, pointer: null, solids: [], random: L.random(7), ground: 0 }, values = e.values({ minutes: 10 }), px = new Uint32Array(w * h);
  e.clock.now = e.moment(3950, 0.45, 10); let got = null; const mod = Object.getOwnPropertyDescriptor(D, 'drawUnseen');
  assert.ok(mod === undefined || mod.writable || mod.configurable, 'the web\'s drawing cannot be listened to');
  D.drawUnseen = (...a) => { got ??= a; return real(...a); };
  const state = E.init(env, values); E.step(state, values, env); E.render(state, values, px, e.palette, env); D.drawUnseen = real;
  assert.ok(got !== null, 'the web was not drawn');
  const [, , , view, cycle, rails, ...rest] = got;
  return (k) => { const at = { ...S.viewAt(w, h, { x: view.cx, y: view.cy, z: 1 }, k), seen: 1, tick: view.tick }; real(new Uint32Array(w * h), w, h, at, cycle, { ...rails, f: rails.f + k * 1e-7 }, ...rest); return D.DREW.keeps; };
}
if (argv.includes('--plants')) {
  let missed = 0;
  for (const [name, [, , claim]] of Object.entries(PLANTS)) { const run = spawnSync(process.execPath, [__filename, '--plant', name, '--only', claim], { encoding: 'utf8' }), why = run.stdout.match(/^RED .*$/m), caught = run.status !== 0 && why !== null && !/the plant|crashed/.test(why[0]); if (!caught) missed += 1; console.log(`${caught ? 'ok ' : 'RED'} plant ${name}: ${why?.[0] ?? `not noticed ${run.stderr.slice(0, 300)}`}`); }
  console.log(missed ? 'RED' : 'GREEN'); process.exit(missed ? 1 : 0);
}
let red = 0;
for (const n of (argv.includes('--only') ? argv[argv.indexOf('--only') + 1] : '1,2,3').split(',')) { try { console.log(`ok  ${n}: ${claims[n]()}`); } catch (error) { red += 1; console.log(`RED ${n}: ${error.code === 'ERR_ASSERTION' ? error.message.split('\n')[0] : `crashed: ${error.stack}`}`); } }
console.log(red ? 'RED' : 'GREEN');
process.exit(red ? 1 : 0);
