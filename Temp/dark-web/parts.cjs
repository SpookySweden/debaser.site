// node parts.cjs [frames]: what each new part costs a frame by itself (ms: middling / slow twentieth), beside the whole live frame, on the same machine in the same run.
const { sky, D, load } = require('./kit.cjs');
const L = load('cyclical/darkweb.js');
const G = load('cyclical/darkweb-draw.js');
const { spreadAt } = load('cyclical/cosmology.js');
const N = Number(process.argv[2] || 60);
const now = () => Number(process.hrtime.bigint()) / 1e6;
let spent = {};
const watch = (mod, name, as) => { const real = mod[name]; mod[name] = (...a) => { const t = now(); const r = real(...a); spent[as] = (spent[as] ?? 0) + now() - t; return r; }; };
watch(L, 'drawBent', 'bent galaxies');
watch(G, 'drawClay', 'clay');
watch(G, 'drawGas', 'gas');
const q = (a, p) => [...a].sort((x, y) => x - y)[Math.floor(a.length * p)];
for (const [name, f, z, drag, taken] of [['widest, at rest', 0.45, 0, 0], ['widest, dragged', 0.45, 0, 1], ['as it opens, at rest', 0.5, 1, 0], ['as it opens, dragged', 0.5, 1, 1], ['dark ages, at rest', 0.15, 0, 0], ['dark ages, dragged', 0.15, 0, 1], ['his moment, no clay', 0.7783, 0, 0], ['his moment, clay', 0.7783, 0, 0, 1]]) {
  const cam = { x: 0.5, y: 0.25, z: z || 1 / spreadAt(f) };
  const kinds = { live: ['unseen', false], bare: ['layer', false], full: ['layer', true] };
  const t = { live: [], bare: [], full: [] };
  const parts = { 'bent galaxies': [], clay: [], gas: [] };
  const skies = {};
  G.TAKEN.on = Boolean(taken);
  const set = (k) => { [D.DARK.look, D.HAIRS.on] = kinds[k]; };
  for (const k of Object.keys(kinds)) { set(k); skies[k] = sky({ f, cam }); for (let i = 0; i < 4; i += 1) skies[k].draw(); }
  for (let i = 0; i < N; i += 1) for (const k of Object.keys(kinds)) { set(k); const s = skies[k]; s.move(17); if (drag) s.look({ ...cam, x: cam.x + i / 900 / cam.z }); spent = {}; const a = now(); s.draw(); t[k].push(now() - a); if (k === 'full') for (const p of Object.keys(parts)) parts[p].push(spent[p] ?? 0); }
  const two = (a) => `${q(a, 0.5).toFixed(1)} / ${q(a, 0.95).toFixed(1)}`;
  const hair = t.full.map((v, i) => v - t.bare[i]);
  console.log(name.padEnd(21), `live ${two(t.live)}   all of mine ${two(t.full)}   | bent ${two(parts['bent galaxies'])}   branches ${q(hair, 0.5).toFixed(1)}   clay ${two(parts.clay)}   gas ${two(parts.gas)}`);
}
