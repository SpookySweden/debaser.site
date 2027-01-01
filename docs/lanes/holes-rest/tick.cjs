/* eslint-disable */
// Does a tiny ring tick? One second at 60 pictures a second, the same rings four ways, drawn alike from their dots; numbers and film pictures.
'use strict';
const fs = require('node:fs'), path = require('node:path'), { engine, random, png } = require('./THE-VIEW/load.cjs');
const N = 456, W = 600, H = 323, out = process.argv[2], M = Number(process.argv[3] ?? 33); fs.mkdirSync(out, { recursive: true });
function page(step, shift, on = true) {
  const own = engine((file, s) => { if (!file.replace(/\\/g, '/').endsWith('cyclical/one-hole-map.ts')) return s; const a = 'const part = (id % TINY.turns) / TINY.turns;'; if (!s.includes(a)) throw new Error('moved'); return s.replace(a, `const part = (((id + ${shift}) % TINY.turns) / TINY.turns);`); });
  const map = own.lib('cyclical/one-hole-map.ts'); map.TINY.on = true; map.TINY.step = step; own.lib('cyclical/drawing-in.ts').MASS.on = false; own.lib('cyclical/one-hole.ts').ONE_HOLE.on = true;
  const env = { w: W, h: H, pointer: null, solids: [], random: random(7), ground: own.lib('theme.ts').themeGround('signal', true) }, values = own.values({ minutes: 10 }), px = new Uint32Array(W * H);
  own.clock.now = own.moment(N, M / 60, 10); const state = own.V.surveyEngine.init(env, values); const { root } = state.cosmos; root.cam = { x: 0.5, y: 0.25, z: 1 / 3, lift: 0 }; root.camTo = { ...root.cam }; root.roamed = true;
  return (t) => { own.clock.now = own.moment(N, (M + t * 0.1) / 60, 10); own.V.surveyEngine.step(state, values, env); px.fill(0); own.V.surveyEngine.render(state, values, px, own.palette, env); return new Map(map.LAST.shown.filter((s) => s.then !== undefined).map((s) => [s.id, { ...s.discs[0], dots: map.tinyDots(state.cosmos.cycle, s.id), since: (() => { const now = state.cosmos.rails.f * 600; return Math.min(1, Math.max(0, (now - map.momentIn(now, s.id)) / step)); })() }])); };
}
const S = 13; // half the side of a ring's own little picture, in cells
function lay(rings, id, groups) { // rings: one per group
  const cell = new Float32Array((2 * S + 1) ** 2 * 3); const base = rings[0].get(id); if (base === undefined) return null; const cx = Math.floor(base.x), cy = Math.floor(base.y);
  for (let g = 0; g < groups; g += 1) { const one = rings[g].get(id); if (one?.dots === undefined) continue; const { n, x, y, light, ink, who } = one.dots;
    for (let k = 0; k < n; k += 1) { if (groups > 1 && (who[k] % groups + groups) % groups !== g) continue; const a = Math.floor(x[k]) - cx + S, b = Math.floor(y[k]) - cy + S; if (a < 0 || b < 0 || a > 2 * S || b > 2 * S) continue; const o = (b * (2 * S + 1) + a) * 3, l = Math.min(1, light[k]); for (let c = 0; c < 3; c += 1) cell[o + c] = Math.max(cell[o + c], ((ink[k] >>> (8 * c)) & 255) * l); } }
  return cell;
}
const cellLuck = (a, b, id) => { let h = Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(id + 1, 83492791); h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2d); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const hundredth = (v) => (v * 100).toFixed(1), WAYS = [['for every picture', [0.0001], [0]], ['as it is, 0.1 s', [0.1], [0]], ['0.1 s, each cell goes over at its own moment', [0.1, 0.1], [0, 0], 'flip'], ['0.1 s, one fades into the next', [0.1, 0.1], [0, 0], 'fade'], ['0.05 s', [0.05], [0]]];
const pages = WAYS.map(([, steps, shifts]) => steps.map((s, k) => page(s, shifts[k]))); let ids = null; const was = WAYS.map(() => new Map()), moved = WAYS.map(() => []), rings1 = WAYS.map(() => []);
const side = 2 * S + 1, SHOW = 3, big = 6, FW = WAYS.length * (side + 1), FH = SHOW * (side + 1);
for (let t = 0; t < 60; t += 1) {
  const at = 0.0007 + t / 60; // seconds
  const film = new Uint32Array(FW * FH).fill(0xff000000);
  pages.forEach((some, w) => { const how = WAYS[w][3]; const rings = some.map((go, k) => go(how !== undefined && k === 1 ? at + 0.1 : at)); ids ??= [...rings[0].entries()].filter(([, r]) => r.dots?.n > 60).sort((a, b) => b[1].r - a[1].r).slice(0, 8).map(([id]) => id);
    let [sum, all] = [0, 0]; ids.forEach((id, q) => { const now = lay([rings[0]], id, 1); if (how !== undefined && now !== null) { const next = lay([rings[1]], id, 1), u = rings[0].get(id).since; if (next !== null) for (let i = 0; i < now.length; i += 3) { const c = i / 3, turns = how === 'flip' ? (cellLuck(c % side, Math.floor(c / side), id) < u ? 1 : 0) : u; for (let j = 0; j < 3; j += 1) now[i + j] += (next[i + j] - now[i + j]) * turns; } } if (now === null) return; const before = was[w].get(id); if (before !== undefined) { let [d, l] = [0, 0]; for (let i = 0; i < now.length; i += 1) { d += Math.abs(now[i] - before[i]); l += now[i]; } sum += d; all += l; if (q === 0) rings1[w].push(d / Math.max(1, l)); } was[w].set(id, now);
      if (q < SHOW) for (let b = 0; b < side; b += 1) for (let a = 0; a < side; a += 1) { const o = (b * side + a) * 3; film[(q * (side + 1) + b) * FW + w * (side + 1) + a] = (0xff000000 | (now[o + 2] << 16) | (now[o + 1] << 8) | now[o]) >>> 0; } });
    if (t > 0) moved[w].push(sum / Math.max(1, all)); });
  png(path.join(out, 'tick-' + String(t).padStart(3, '0') + '.png'), film, FW, FH, big, 0xff000000);
}
WAYS.forEach(([name], w) => { const s = [...moved[w]].sort((a, b) => a - b), r = rings1[w], still = r.filter((v) => v < 0.005).length, most = Math.max(...r), mean = r.reduce((a, b) => a + b, 0) / r.length; console.log('TICK', name.padEnd(44), '| all rings, light changed a picture: middle', hundredth(s[s.length >> 1]), 'most', hundredth(s.at(-1)), 'of 100 | the biggest ring: mean', hundredth(mean), 'most', hundredth(most), 'stands still in', still, 'of', r.length); });
