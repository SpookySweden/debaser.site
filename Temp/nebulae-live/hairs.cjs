/*
 * IS IT COMBED IN LEVEL HAIRS? By a star in a cloud, down to one of its worlds and out again by single turns of the wheel: of every picture how much more each row differs from its two neighbours than they do from each other, over the same from column to column (a cloud's own dots are as rough both ways: 1).
 *   node Temp/nebulae-live/hairs.cjs [galaxy=0] [size=300x162] [side=new|today] [tree=<folder of another tree>] [out=<the worst as a picture>]
 */
const path = require('node:path'), opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))), { ride } = require('../nebula-near/ride.cjs'), { png } = require('../NEBULAE/png.cjs'), [w, h] = (opt.size ?? '300x162').split('x').map(Number), told = [];
let on = false, leg = '', worst = [0, null];
const lum = new Float32Array(w * h);
const comb = (px) => { for (let k = 0; k < lum.length; k += 1) { const q = px[k]; lum[k] = 0.3 * (q & 255) + 0.59 * ((q >>> 8) & 255) + 0.11 * ((q >>> 16) & 255); } let [v, u] = [0, 0]; for (let y = 1; y < h - 1; y += 1) for (let x = 1; x < w - 1; x += 1) { const k = y * w + x, l = lum[k]; v += Math.max(0, Math.abs(l - lum[k - w]) + Math.abs(l - lum[k + w]) - 2 * Math.abs(lum[k - w] - lum[k + w])); u += Math.max(0, Math.abs(l - lum[k - 1]) + Math.abs(l - lum[k + 1]) - 2 * Math.abs(lum[k - 1] - lum[k + 1])); } return v / Math.max(1, u); };
const each = (p) => { if (!on) return; const c = comb(p.px); told.push([leg, c]); if (c > worst[0]) worst = [c, Uint32Array.from(p.px), leg]; };
const p = ride({ told: '0', galaxy: opt.galaxy ?? '0', size: `${w}x${h}`, every: 30, rest: 0, stop: 0.01, past: 999, rolls: 90, thin: 7, ...(opt.side === 'today' ? {} : { met: 'near,inside', dark: '1', road: '1' }), ...(opt.tree === undefined ? {} : { tree: path.resolve(opt.tree) }) }, () => {}, each);
const v = p.L.of('knobs.ts').parseValues(p.L.of('cyclical/def.ts').CYCLICAL_DEF, { detail: 'high', minutes: 180, cell: 4 }), O = p.L.of('cyclical/dive.ts'), act = (name, k) => { O.omegaEngine.action(p.state, name, v, p.env); for (let n = 0; n < k; n += 1) p.frame(); };
for (let n = 0; n < 120; n += 1) p.frame();
on = true;
leg = 'standing at the star'; for (let n = 0; n < 120; n += 1) p.frame();
leg = 'down to a world'; act('follow', 260);
for (let n = 1; n <= 22; n += 1) { leg = `out, turn ${n}${(p.sky().visit?.planet ?? -1) >= 0 ? ' (by the world)' : ''}`; act('wheel-out', 40); }
const legs = [...new Set(told.map((q) => q[0]))].map((l) => { const all = told.filter((q) => q[0] === l).map((q) => q[1]).sort((a, b) => a - b); return [l, all[all.length >> 1], all[all.length - 1], all.filter((q) => q > 1.5).length, all.length]; });
console.log(`${opt.tree ? 'the other tree' : 'this tree'}, ${opt.side ?? 'new'}, galaxy ${opt.galaxy ?? 0}: ${told.filter((q) => q[1] > 1.5).length} of ${told.length} pictures combed (over 1.5); the worst ${worst[0].toFixed(2)}, ${worst[2]}`);
for (const [l, mid, most, many, n] of legs) if (many > 0 || /star|world$/.test(l)) console.log(`   ${l}: middle ${mid.toFixed(2)}, most ${most.toFixed(2)}, ${many} of ${n} combed`);
if (opt.out !== undefined) png(opt.out, [worst[1]], 1, w, h, 2);
process.exit(0);
