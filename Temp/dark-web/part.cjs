/*
 * The clay's own time, by itself: node Temp/dark-web/part.cjs [w x h ...]. The middling and the slow twentieth of drawClay in real frames, ms, and the middling of the whole of
 * drawUnseen with it and without. Never on SERVER (TRY=1: only to see that it runs): through heavy-step with --alone.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
if (os.hostname().toUpperCase() === 'SERVER' && !process.env.TRY) { console.log('speed is never measured on SERVER'); process.exit(2); }
const OUT = path.join(__dirname, 'part-out');
spawnSync(process.execPath, ['Temp/dark-web/make.cjs', '.', 'Temp/dark-web/part-out'], { cwd: path.join(__dirname, '..', '..'), stdio: 'inherit' });
const load = (f) => require(path.join(OUT, f));
const [S, C, E, D, K, G, L] = ['cyclical/sim.js', 'cyclical/cycle.js', 'engine.js', 'cyclical/darkmatter.js', 'cyclical/cosmology.js', 'cyclical/darkweb-draw.js', 'cyclical/darkweb.js'].map(load);
S.AUTO.on = false;
D.OPENING.late = Infinity;
const palette = {};
for (const m of fs.readFileSync(path.join(OUT, 'tokens.css'), 'utf8').matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)) palette[m[1]] = E.pixelFromHex(m[2]);
const times = { clay: [], unseen: [], lit: 0 };
const timed = (of, name, key) => { const real = of[name]; of[name] = (...a) => { const t = process.hrtime.bigint(); const r = real(...a); times[key].push(Number(process.hrtime.bigint() - t) / 1e6); if (key === 'clay') times.lit = r; return r; }; };
timed(G, 'drawClay', 'clay');
timed(D, 'drawUnseen', 'unseen');
const q = (a, p) => [...a].sort((x, y) => x - y)[Math.floor(a.length * p)].toFixed(2);
const values = { minutes: 10, detail: 'high', cell: 4, parallel: 'off', spread: 'spread', pbh: 'middle', pointer: 'ignore' };
const N = Number(process.env.FRAMES || 400);
console.log(os.hostname(), os.cpus()[0].model.trim());
for (const size of process.argv.length > 2 ? process.argv.slice(2) : ['456x256']) {
  const [w, h] = size.split('x').map(Number);
  for (const [name, f, z, ax = 0.5, ay = 0.25] of [['coming up', 0.092, 0], ['dark ages', 0.15, 0], ['late', 0.24, 0], ['nearer', 0.15, 3, 0.33, 0.27], ['first suns', 0.272, 0]]) {
    const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: palette['signal-ground'], still: false };
    let now = C.CYCLE_EPOCH + (2522 + f) * 600_000;
    S.CYCLICAL_CLOCK.now = () => now;
    const state = S.cyclicalEngine.init(env, values);
    const px = new Uint32Array(w * h);
    const cam = { x: ax, y: ay, z: z || 1 / K.spreadAt(f) };
    const out = [];
    for (const on of [true, false]) {
      L.SIGNS.clay = on;
      for (let i = -60; i < N; i += 1) {
        if (i === 0) Object.assign(times, { clay: [], unseen: [] });
        now += 17;
        for (const c of [state.root.cam, state.root.camTo]) Object.assign(c, { ...cam, x: ax + (i % 120) / 2000 });
        S.cyclicalEngine.step(state, values, env);
        px.fill(0);
        S.cyclicalEngine.render(state, values, px, palette, env);
        if (on) out.lit = times.lit;
      }
      if (on) out.push(`${out.lit} cells, clay ${q(times.clay, 0.5)} / ${q(times.clay, 0.95)}, unseen with ${q(times.unseen, 0.5)}`); else out.push(`without ${q(times.unseen, 0.5)}`);
    }
    L.SIGNS.clay = true;
    console.log(`${size} ${name.padEnd(11)} ${out.join(', ')}`);
  }
}
fs.rmSync(OUT, { recursive: true, force: true });
