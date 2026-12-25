/**
 * Before and after, by turns: two trees in one process, the same ride (out and in, six pairs), the one first and then the other the next time.   node Temp/arms-swift/turns.cjs <tree before> <tree after> young|middle|old [600x323] [pairs, 6]
 * In ms: middle / one in twenty / slowest, and how many pictures in a thousand took over 35. `at rest`: one stops at every sixteenth roll; from the 26th picture there on.
 */
const path = require('node:path'), { sky, ride, clock, STRETCH } = require('./watch.cjs'), [, , a, b, cast = 'young', size = '600x323', pairs = '6'] = process.argv, [w, h] = size.split('x').map(Number);
const sides = [a, b].map((root) => { const T = sky(cast, { w, h, root: path.resolve(root), bare: true }); T.atSun(T.who.sun); return { T, told: clock.told, got: [...STRETCH.map(() => []), []] }; }); let n = 0;
const go = (s, count) => { clock.told = s.told; ride(s.T, { far: 14000, each: (k) => (k % 16 === 9 ? 32 : 3), see: ({ off, ms, k }) => { if (!count) return; if (k < 25) s.got[STRETCH.findIndex(([, x, y]) => off >= x && off < y)].push(ms); else if (off > 125) s.got[5].push(ms); } }); s.told = clock.told; };
for (const s of sides) go(s, false); for (; n < Number(pairs); n += 1) for (const s of n % 2 ? [...sides].reverse() : sides) go(s, true);
const f = (l) => { if (!l.length) return '-'; l.sort((x, y) => x - y); return `${l[l.length >> 1].toFixed(1)} / ${l[Math.floor(l.length * 0.95)].toFixed(1)} / ${l.at(-1).toFixed(0)}, ${(1000 * l.filter((v) => v > 35).length / l.length).toFixed(0)} over`; };
[...STRETCH.map(([k]) => k), 'at rest'].forEach((name, k) => console.log(`| ${cast} ${size} | ${name} | ${f(sides[0].got[k])} | ${f(sides[1].got[k])} |`)); process.exit(0);
