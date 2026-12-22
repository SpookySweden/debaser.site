// node turns.cjs <w> <h> <frames> <name=folder> ...: whole frames of each made engine (make.cjs), frame about, in a turning order, on one computer; the first is
// what the others are held against, and the same engine given twice (two folders) is the control. Middling / slow twentieth, ms, and the middling of the difference frame by frame.
const path = require('node:path');
const fs = require('node:fs');
const [w, h, N] = process.argv.slice(2, 5).map(Number);
const makes = process.argv.slice(5).map((a) => {
  const [name, dir] = a.split('=');
  const load = (f) => require(path.resolve(dir, f));
  const [S, C, E, D, K] = ['cyclical/sim.js', 'cyclical/cycle.js', 'engine.js', 'cyclical/darkmatter.js', 'cyclical/cosmology.js'].map(load);
  S.AUTO.on = false;
  D.OPENING.late = Infinity;
  const palette = {};
  for (const m of fs.readFileSync(path.resolve(dir, 'tokens.css'), 'utf8').matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)) palette[m[1]] = E.pixelFromHex(m[2]);
  return { name, S, C, K, palette };
});
const values = { minutes: 10, detail: process.env.DETAIL || 'high', cell: 4, parallel: 'off', spread: 'spread', pbh: 'middle', pointer: 'ignore' };
const JOBS = [['widest, at rest', 0.45, 0, 0], ['widest, dragged', 0.45, 0, 1], ['as it opens, at rest', 0.5, 1, 0], ['as it opens, dragged', 0.5, 1, 1], ['nearer, at rest', 0.42, 2.6, 0], ['nearer, dragged', 0.42, 2.6, 1], ['rolled in and out', 0.45, 1, 2], ['dark ages, at rest', 0.15, 0, 0]];
const q = (a, p) => [...a].sort((x, y) => x - y)[Math.floor(a.length * p)];
console.log(`${require('node:os').hostname()} ${w} x ${h}, ${N} frames each`);
for (const [name, f, z, kind] of JOBS) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) continue;
  const skies = makes.map((m) => {
    const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: m.palette['signal-ground'], still: false };
    const s = { m, env, now: m.C.CYCLE_EPOCH + (2522 + f) * 600_000, px: new Uint32Array(w * h), t: [] };
    m.S.CYCLICAL_CLOCK.now = () => s.now;
    s.state = m.S.cyclicalEngine.init(env, values);
    return s;
  });
  for (let i = -20; i < N; i += 1) {
    for (let j = 0; j < skies.length; j += 1) {
      const s = skies[(i + 20 + j) % skies.length];
      s.now += 17;
      s.m.S.CYCLICAL_CLOCK.now = () => s.now;
      const deep = z || 1 / s.m.K.spreadAt(f);
      const cam = { x: 0.5 + (kind === 1 ? i / 900 / deep : 0), y: 0.25, z: kind === 2 ? deep * 2 ** Math.sin(i / 15) : deep };
      Object.assign(s.state.root.cam, cam);
      Object.assign(s.state.root.camTo, cam);
      const a = process.hrtime.bigint();
      s.m.S.cyclicalEngine.step(s.state, values, s.env);
      s.px.fill(0);
      s.m.S.cyclicalEngine.render(s.state, values, s.px, s.m.palette, s.env);
      if (i >= 0) s.t.push(Number(process.hrtime.bigint() - a) / 1e6);
    }
  }
  const [base] = skies;
  console.log(name.padEnd(21), skies.map((s) => `${s.m.name} ${q(s.t, 0.5).toFixed(2)} / ${q(s.t, 0.95).toFixed(2)}${s === base ? '' : ` (${(q(s.t.map((v, i) => v - base.t[i]), 0.5)).toFixed(2)})`}`).join('   '));
}
