// node keeps.cjs <old commit>: is every cell of the picture, the whole hour, what the old commit draws? (As it ships: the clay off. CLAY=on: with it on, outside its own minutes.) Whole frames, at rest, dragged and rolled, and run on through the clay's end. (On GitHub: node scripts/fleet.cjs <GROUP> -- "node Temp/dark-web/keeps.cjs <sha>")
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..');
const old = process.argv[2];
const was = path.join(__dirname, 'keeps-was');
fs.rmSync(was, { recursive: true, force: true });
fs.mkdirSync(was, { recursive: true });
spawnSync(`git cat-file -e ${old} || git fetch -q --depth 1 origin ${old}; git archive ${old} app/lib app/theme/tokens.css | tar -x -C Temp/dark-web/keeps-was`, { cwd: ROOT, shell: true, stdio: 'inherit' });
const make = (from, to) => spawnSync(process.execPath, [path.join(__dirname, 'make.cjs'), from, to], { stdio: 'inherit' });
make(was, path.join(__dirname, 'keeps-out', 'old'));
make(ROOT, path.join(__dirname, 'keeps-out', 'new'));
const [w, h] = [600, 337];
function engine(name) {
  const load = (f) => require(path.join(__dirname, 'keeps-out', name, f));
  const [S, C, E, D, K] = ['cyclical/sim.js', 'cyclical/cycle.js', 'engine.js', 'cyclical/darkmatter.js', 'cyclical/cosmology.js'].map(load);
  S.AUTO.on = false;
  D.OPENING.late = Infinity;
  const palette = {};
  for (const m of fs.readFileSync(path.join(__dirname, 'keeps-out', name, 'tokens.css'), 'utf8').matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)) palette[m[1]] = E.pixelFromHex(m[2]);
  const values = { minutes: 10, detail: 'high', cell: 4, parallel: 'off', spread: 'spread', pbh: 'middle', pointer: 'ignore' };
  return (f) => {
    const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: palette['signal-ground'], still: false };
    let now = 0;
    const to = (g) => { now = C.CYCLE_EPOCH + (2522 + g) * 600_000; S.CYCLICAL_CLOCK.now = () => now; };
    to(f);
    const state = S.cyclicalEngine.init(env, values);
    return { to, wide: (g) => ({ x: 0.5, y: 0.25, z: 1 / K.spreadAt(g) }), draw(cam) { S.CYCLICAL_CLOCK.now = () => now; Object.assign(state.root.cam, cam); Object.assign(state.root.camTo, cam); S.cyclicalEngine.step(state, values, env); const px = new Uint32Array(w * h); S.cyclicalEngine.render(state, values, px, palette, env); return px; } };
  };
}
const both = [engine('old'), engine('new')];
const on = process.env.CLAY === 'on';
if (on) require(path.join(__dirname, 'keeps-out', 'new', 'cyclical/darkweb-draw.js')).showClay(true);
let [bad, frames] = [0, 0];
function run(name, from, count, step, cam, from2 = -1) {
  const skies = both.map((e) => e(from));
  let [off, lit, seen] = [0, 0, 0];
  for (let i = 0; i < count; i += 1) {
    const f = from + i * step;
    const [a, b] = skies.map((s) => { s.to(f); return s.draw(cam ? cam(i) : s.wide(f)); });
    if (f < from2) continue;
    seen += 1;
    for (let k = 0; k < a.length; k += 1) { if (a[k] !== 0) lit += 1; if (a[k] !== b[k]) off += 1; }
  }
  bad += off;
  frames += seen;
  console.log(`${name}: ${seen} frames, ${lit} lit cells, ${off} differ`);
}
const tick = 17 / 600_000;
for (const f of [0.0005, 0.003, 0.01, 0.025, 0.04, 0.052, 0.06, 0.066, 0.072, 0.076, 0.0795]) run(`the opening, ${f}`, f, 3, tick);
for (const f of [0.3205, 0.34, 0.45, 0.57, 0.7783]) run(`life and the taking, ${f}`, f, 12, tick);
for (const f of [0.86, 0.925, 0.95, 0.977, 0.985, 0.991, 0.996, 0.9995]) run(`the end, ${f}`, f, 3, tick);
if (!on) {
  for (const f of [0.0802, 0.09, 0.1, 0.13, 0.17, 0.2, 0.24, 0.255, 0.27, 0.29, 0.31]) run(`the dark ages, ${f}`, f, 12, tick);
  run('the dark ages, run through', 0.078, 180, 0.00137, null);
  run('the dark ages, dragged', 0.15, 30, tick, (i) => ({ x: 0.5 + i / 300, y: 0.25 + i / 900, z: 1 }));
  run('the dark ages, rolled', 0.2, 60, tick, (i) => ({ x: 0.4, y: 0.2, z: 1.8 * 2 ** (1.6 * Math.sin(i / 10)) }));
}
run('dragged', 0.5, 30, tick, (i) => ({ x: 0.5 + i / 300, y: 0.25 + i / 900, z: 1 }));
run('rolled in and out', 0.42, 60, tick, (i) => ({ x: 0.57, y: 0.13, z: 1.8 * 2 ** (1.6 * Math.sin(i / 10)) }));
run('watched on from the clay into the filaments', 0.314, 130, 0.0001, null, 0.32);
console.log(bad === 0 ? `ALL KEPT: ${frames} frames` : `NOT ALL KEPT: ${bad} cells`);
process.exit(bad === 0 ? 0 : 1);
