/*
 * The holes' pictures cell for cell: this tree beside a commit. Each scene is drawn by both, every picture hashed; the first that differs is said, and by how many cells.
 *   node Temp/holes-same.cjs <commit>        (a process to each scene, four at a time)
 */
'use strict';
const { execFileSync, spawn } = require('node:child_process'), { createHash } = require('node:crypto'), L = require('./THE-VIEW/load.cjs');
const FILES = ['one-hole.ts', 'one-hole-map.ts', 'one-hole-fast.ts', 'sim.ts'], N = 456, [ref, scene] = process.argv.slice(2);
/** Where it begins (minutes of the hour), the new ending or not, how many pictures, the camera of each (null: as a visitor finds it). */
const SCENES = {
  rest: [33, false, 60, () => null],
  'whole map': [30, false, 40, () => 1 / 3],
  meeting: [23.18, false, 60, () => 0.36],
  zoom: [32, false, 180, (k) => (1 / 3) * 36 ** (Math.min(k, 179 - k) / 89), 0],
  'zoom, another hole': [40, false, 180, (k) => (1 / 3) * 60 ** (Math.min(k, 179 - k) / 89), 1],
  'todays ending': [46, false, 40, () => 0.5],
  'new ending': [46, true, 30, () => 0.34],
  'new ending, the last': [49.6, true, 30, () => 1],
};
if (scene === undefined) {
  const left = Object.keys(SCENES); let bad = 0;
  const next = () => { const name = left.shift(); if (name === undefined) return; const p = spawn(process.execPath, [__filename, ref, name], { stdio: 'inherit' }); p.on('exit', (code) => { if (code !== 0) bad += 1; next(); }); };
  for (let k = 0; k < 4; k += 1) next();
  process.on('exit', () => { console.log(bad === 0 ? 'holes-same: all alike' : `holes-same: ${bad} scenes differ`); process.exitCode = bad === 0 ? 0 : 1; });
} else {
  const [M, mass, many, zoom, which] = SCENES[scene], w = 600, h = 323;
  const page = () => {
    const own = L.engine(); own.lib('cyclical/drawing-in.ts').DRAWN.from = 0; own.lib('cyclical/drawing-in.ts').MASS.on = mass; own.lib('cyclical/one-hole.ts').ONE_HOLE.on = true;
    const env = { w, h, pointer: null, solids: [], random: L.random(7), ground: own.lib('theme.ts').themeGround('signal', true) }, values = own.values({ minutes: 10 }), px = new Uint32Array(w * h);
    own.clock.now = own.moment(N, M / 60, 10); const state = own.V.surveyEngine.init(env, values), { root, rails } = state.cosmos;
    const order = [...rails.holeMass].map((m, i) => [m, i]).sort((a, b) => b[0] - a[0]).map(([, i]) => i), hole = order[which ?? 0];
    return (k) => { const z = zoom(k); if (z !== null) { const by = which === undefined ? 0 : Math.min(1, z - 1 / 3); root.cam = { x: 0.5 + (rails.holeX[hole] - 0.5) * by, y: 0.25 + (rails.holeY[hole] - 0.25) * by, z, lift: 0 }; root.camTo = { ...root.cam }; root.roamed = true; } own.clock.now = own.moment(N, (M + k / 600) / 60, 10); own.V.surveyEngine.step(state, values, env); px.fill(0); own.V.surveyEngine.render(state, values, px, own.palette, env); return px; };
  };
  // (The second page's files are taken from the commit; the first is loaded whole before that.)
  const now = page(); for (const f of FILES) L.borrow(`cyclical/${f}`, execFileSync('git', ['show', `${ref}:app/lib/backdrops/cyclical/${f}`], { cwd: L.REPO, encoding: 'utf8', maxBuffer: 1 << 26 })); const was = page();
  const mark = createHash('md5'); let [lit, off, first] = [0, 0, null];
  for (let k = 0; k < many; k += 1) { const [a, b] = [now(k), was(k)]; let d = 0; for (let i = 0; i < a.length; i += 1) { if (a[i] !== b[i]) d += 1; if (a[i] !== 0) lit += 1; } if (d > 0) { off += 1; first ??= [k, d]; } mark.update(Buffer.from(a.buffer)); }
  console.log(`  ${off === 0 ? 'ok  ' : 'DIFF'} ${scene}: ${many} pictures, ${Math.round(lit / many)} cells lit, ${off} differ${first === null ? '' : ` (the first ${first[0]}, by ${first[1]} cells)`}, ${mark.digest('hex').slice(0, 8)}`); process.exitCode = off === 0 ? 0 : 1;
}
