// node twitch.cjs [f] [z]: at rest, how many cells change each frame, and what changed on the frames that change most.
const { sky, D, load } = require('./kit.cjs');
const L = load('cyclical/darkweb.js');
D.DARK.look = 'layer';
const f = Number(process.argv[2] || 0.13);
const s = sky({ f, cam: process.argv[4] ? null : { x: 0.33, y: 0.27, z: Number(process.argv[3] || 1.5) }, w: 480, h: 270 });
let last = null;
const out = [];
for (let i = 0; i < 40; i += 1) { s.move(60); s.draw(); const k = L.layerOf(s.state.cycle, s.state.rails); const p = s.pixels.slice(); if (last) { let n = 0; for (let j = 0; j < p.length; j += 1) if (p[j] !== last[j]) n += 1; out.push(`${i}:${((n / p.length) * 100).toFixed(1)}%${k.was === null ? '' : 'w'}${k.now.notch} k${s.state.root.cam.z.toFixed(2)}`); } last = p; }
console.log(out.join('  '));
console.log('spread steps', [0, 10, 20, 39].map((i) => load('cyclical/cosmology.js').spreadAt(f + (i * 60) / 600000)).join(' '));
