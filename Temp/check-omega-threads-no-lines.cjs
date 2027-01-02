/*
 * NO STRAIGHT EMPTY LINES THROUGH THE THREADS (`LOOSE`, darkmatter.ts). Zoomed in just past the place where a cell of the threads' grid is a cell of the screen, whole columns and rows of the screen had no speck: black lines through every thread, evenly apart, and farther in a weave.
 *   1 none: no column and no row where nine in ten of the cells that have a thread's speck on both sides are empty (and there are twenty such cells or more), from the whole map in to where the cure begins to fade (zoom 1.4 or so)
 *   2 as many specks as with the grid alone, to a twelfth, at every zoom        3 as long as a cell of the grid is no more than one of the screen (the whole map) every picture is the same to the last cell
 *   4 moved by one cell the specks go along, no fewer of them than with the grid alone (to five in a hundred)      Each on today's map and on THE TRUE MAP.
 * Run: node Temp/check-omega-threads-no-lines.cjs [--plants]      (--stills <folder> [universe] [minute]: before and after, at three widths)
 */
'use strict';
const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs'), { spawnSync } = require('node:child_process'), L = require('./THE-VIEW/load.cjs'), [w, h] = [600, 323], DARK = 'darkmatter.ts';
const PLANTS = { off: ['LOOSE = { on: true,', 'LOOSE = { on: false,'], bright: ['Math.ceil(all / (1 + loose * (by - 1)) ** 2)', 'all'], whole: ['if (loose === 0) return laySets(own, pixels, w, h, view, part, all, inks, light);', 'if (loose === 0) return laySets(own, pixels, w, h, view, part, LOOSE.on ? all - 8 : all, inks, light);'], columns: ['[[gridX, gridY, w, h, w, 1], [gridY, gridX, h, w, 1, w]]', '[[gridX, gridY, w, h, w, 1]]'] };
PLANTS.still = ['const key = cells[before];', 'const key = before;'];
const at = process.argv.indexOf('--plant'), plant = at < 0 ? null : PLANTS[process.argv[at + 1]];
if (process.argv.includes('--plants')) { let missed = 0; for (const name of Object.keys(PLANTS)) { const r = spawnSync(process.execPath, [__filename, '--plant', name], { encoding: 'utf8' }), red = new RegExp(`^RED ${{ off: 1, bright: 2, whole: 3, columns: 1, still: 4 }[name]}`, 'm').test(r.stdout); // (Each by the claim it breaks, no other.)
   if (!red) missed += 1; console.log(`${red ? 'caught' : 'MISSED'} ${name}: ${(r.stdout.match(/^RED.*$/gm)?.join(' | ') ?? (r.stderr.slice(0, 300) || '-')).slice(0, 220)}`); } process.exit(missed ? 1 : 0); }
function open(N, M, table = false) {
  const own = L.engine((file, text) => { if (plant === null || path.basename(file) !== DARK) return text; if (text.split(plant[0]).length !== 2) throw new Error(`${text.split(plant[0]).length - 1} times: ${plant[0]}`); return text.replace(plant[0], () => plant[1]); });
  const D = own.lib('cyclical/darkmatter.ts');
  if (table) { const T = own.lib('cyclical/true-map.ts'); T.TRUE_MAP.on = true; assert.ok(T.putTable(require('./TRUE-WEB/make.cjs').open(fs.readFileSync(path.join(__dirname, `../public/truemap/${N}.tmap`)))), 'no table'); }
  const ground = own.lib('theme.ts').themeGround('signal', true), env = { w, h, pointer: null, solids: [], random: L.random(7), ground }, values = own.values({ minutes: 10 }), px = new Uint32Array(w * h);
  own.clock.now = own.moment(N, (M - 0.1) / 60, 10); const state = own.V.surveyEngine.init(env, values); const { rails } = state.cosmos;
  const draw = () => { D.DREW.specks = 0; px.fill(0); own.V.surveyEngine.render(state, values, px, own.palette, env); return D.DREW.specks; };
  const go = (m, cam) => { const { root } = state.cosmos; root.cam = { x: cam.x - Math.floor(cam.x), y: cam.y - Math.floor(cam.y * 2) / 2, z: cam.z, lift: 0 }; root.camTo = { ...root.cam }; root.roamed = true; own.clock.now = own.moment(N, m / 60, 10); own.V.surveyEngine.step(state, values, env); return draw(); };
  const hole = () => { const by = [...rails.holeMass.keys()].sort((a, b) => rails.holeMass[b] - rails.holeMass[a]), k = by[1]; return { x: rails.holeX[k], y: rails.holeY[k] }; };
  return { own, D, px, go, draw, hole, ground, state };
}
const thread = (px, i) => { const p = px[i]; if (p === 0) return false; return 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255) < 95; };
/** The columns and rows that are black lines. */
function linesOf(px) {
  let lines = 0;
  for (const [along, across, next, step] of [[w, h, 1, w], [h, w, w, 1]]) {
    const each = []; let [A, E] = [0, 0];
    for (let a = 1; a < along - 1; a += 1) { let all = 0, none = 0; for (let c = 1; c < across - 1; c += 1) { const i = a * next + c * step; if (thread(px, i - next) && thread(px, i + next)) { all += 1; if (px[i] === 0) none += 1; } } each.push([all, none]); A += all; E += none; }
    if (A > 0) for (const [all, none] of each) if (all >= 20 && none >= 0.9 * all) lines += 1;
  }
  return lines;
}
const settle = (p, M, cam) => { let n = 0; for (let k = 0; k < 10; k += 1) n = p.go(M + k / 600, { ...p.hole(), ...cam }); return n; };
if (process.argv.includes('--stills')) {
  const [folder, N = 4135, M = 32.8] = process.argv.slice(process.argv.indexOf('--stills') + 1), p = open(+N, +M, process.argv.includes('--true')); fs.mkdirSync(folder, { recursive: true });
  for (const z of [1.045, 1.32, 1.9]) { const all = new Uint32Array(w * 2 * (h * 2 + 2) * 2).fill(0xff707070), W = w * 2; settle(p, +M, { z }); const said = []; [false, true].forEach((on, k) => { p.D.LOOSE.on = on; const n = p.draw(); said.push(`${n} specks, ${linesOf(p.px)} lines`); for (let y = 0; y < h * 2; y += 1) for (let x = 0; x < W; x += 1) all[(k * (h * 2 + 2) + y) * W + x] = p.px[(y >> 1) * w + (x >> 1)] || p.ground; }); const f = path.join(folder, `threads-${process.argv.includes('--true') ? 'TRUE-MAP-' : ''}cycle-${N}-minute-${M}-zoom-${z}-before-above-after-below.png`); L.png(f, all, W, h * 4 + 4, 1, p.ground); console.log(`STILL ${f}: before ${said[0]}; after ${said[1]}`); }
  process.exit(0);
}
if (require.main !== module) { module.exports = { open, linesOf, settle }; return; }
const seen = { lines: [], specks: [], whole: [], moved: [] }, tally = { pictures: 0, before: 0, whole: 0, worst: 1, moved: [1, 1], twice: 0 };
for (const [N, M, table] of plant ? [[4135, 32.8, false]] : [[4135, 32.8, false], [456, 22, false], [674, 30, true]]) {
  const p = open(N, M, table);
  for (const z of plant ? [0.4, 0.8, 1.045, 1.32, 1.6] : [0.36, 0.5, 0.7, 0.9, 0.97, 1.01, 1.045, 1.1, 1.2, 1.32, 1.5, 1.7, 1.9, 2.1, 2.3, 2.6, 3]) {
    const name = `universe ${N}${table ? ', THE TRUE MAP' : ''}, minute ${M}, zoom ${z}`; settle(p, M, { z }); p.D.LOOSE.on = false; const was = p.draw(), old = p.px.slice(); p.D.LOOSE.on = plant !== PLANTS.off; const now = p.draw(), px = p.px.slice(), lines = linesOf(px); tally.pictures += 1; if (z < 1.4) tally.before += linesOf(old);
    if (lines > 0 && z < 1.4) seen.lines.push(`${name}: ${lines} lines`);
    if (was > 500) { const share = now / was; if (Math.abs(share - 1) > 1 / 12) seen.specks.push(`${name}: ${now} specks where the grid alone has ${was}`); if (Math.abs(share - 1) > Math.abs(tally.worst - 1)) tally.worst = share; }
    if (z < 0.93) { p.D.LOOSE.on = false; const more = [0, 1, 2].map(() => { p.draw(); return p.px.slice(); }); let [off, own] = [0, 0]; for (let i = 0; i < px.length; i += 1) { if (px[i] !== old[i] && px[i] !== more[0][i]) off += 1; if (more[1][i] !== more[0][i] && more[1][i] !== more[2][i]) own += 1; } tally.twice += own; if (off <= own) off = 0; tally.whole += 1; if (off > 0) seen.whole.push(`${name}: ${off} cells are others`); }
    else if (z < 2.4) {
      // (The view moved on by a cell, the moment the same.)
      const { root } = p.state.cosmos, s = Math.max(w, h * 2) * z * p.own.lib('cyclical/sim.ts').spreadOf(p.state.cosmos), x = root.cam.x, kept = [false, true].map((on) => { p.D.LOOSE.on = on && plant !== PLANTS.off; root.cam.x = root.camTo.x = x; p.draw(); const a = p.px.slice(); root.cam.x = root.camTo.x = x + 1 / s; p.draw(); let [all, same] = [0, 0]; for (let y = 1; y < h - 1; y += 1) for (let c = 2; c < w - 2; c += 1) if (thread(a, y * w + c)) { all += 1; if (thread(p.px, y * w + c - 1)) same += 1; } return all ? same / all : 1; }); root.cam.x = root.camTo.x = x;
      if (kept[1] < kept[0] - 0.05) seen.moved.push(`${name}: ${(100 * kept[1]).toFixed(0)} in 100 go along, with the grid alone ${(100 * kept[0]).toFixed(0)}`); if (kept[1] < tally.moved[1]) tally.moved = kept;
    }
  }
}
let red = 0; const claim = (name, list, run) => { try { assert.equal(list.length, 0, `${list.length} times; ${list[0]}`); console.log(`ok  ${name}: ${run()}`); } catch (e) { red += 1; console.log(`RED ${name}: ${String(e.message).split('\n')[0]}`); } };
claim('1 no lines', seen.lines, () => { assert.ok(tally.before > 50, `the grid alone has ${tally.before} lines: nothing is proved`); return `${tally.pictures} pictures; with the grid alone ${tally.before} lines in them`; });
claim('2 as many specks', seen.specks, () => `at the most ${(100 * (tally.worst - 1)).toFixed(1)} in 100 off`);
claim('3 the whole map is the same', seen.whole, () => `${tally.whole} pictures to the last cell (what changes by itself when one moment is drawn again and again, the grid alone: ${tally.twice} cells, and no more with the cure)`);
claim('4 they go along', seen.moved, () => `at the least ${(100 * tally.moved[1]).toFixed(0)} in 100, where it is ${(100 * tally.moved[0]).toFixed(0)} with the grid alone`);
if (process.argv.includes('--all')) for (const line of Object.values(seen).flat()) console.log(`   ${line}`);
process.exit(red ? 1 : 0);
