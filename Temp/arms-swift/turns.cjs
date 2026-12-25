/**
 * Before and after, by turns: two trees, each in a process of its own (both in one gave the same times), the same ride (out and in, six pairs), one while the other sleeps, the one first and then the other the next time.
 *   node Temp/arms-swift/turns.cjs <tree before> <tree after> young|middle|old [600x323] [pairs, 6]
 * In ms: middle / one in twenty / slowest, and how many pictures in a thousand took over 35. `at rest`: one stops at every sixteenth roll; from the 26th picture there on.
 */
const path = require('node:path'), { fork } = require('node:child_process'), NAMES = ['over 9,000', '9,000 to 2,500', '2,500 to 1,000', '1,000 to 125', 'under 125', 'at rest'];
if (process.env.ROOT_OF) { const { sky, ride, STRETCH } = require('./watch.cjs'), [w, h] = process.env.SIZE.split('x').map(Number), T = sky(process.env.CAST, { w, h, root: process.env.ROOT_OF, bare: true }); T.atSun(T.who.sun);
  process.on('message', () => { const got = NAMES.map(() => []); ride(T, { far: 14000, each: (k) => (k % 16 === 9 ? 32 : 3), see: ({ off, ms, k }) => { if (k < 25) got[STRETCH.findIndex(([, x, y]) => off >= x && off < y)].push(ms); else if (off > 125) got[5].push(ms); } }); process.send(got); }); process.send('ready');
} else (async () => { const [, , a, b, cast = 'young', size = '600x323', pairs = '6'] = process.argv, sides = [a, b].map((root) => ({ child: fork(__filename, [], { env: { ...process.env, ROOT_OF: path.resolve(root), SIZE: size, CAST: cast } }), got: NAMES.map(() => []) })), said = (c) => new Promise((r) => c.once('message', r)); await Promise.all(sides.map((s) => said(s.child)));
  const go = async (s, count) => { const p = said(s.child); s.child.send('go'); const got = await p; if (count) got.forEach((l, k) => s.got[k].push(...l)); }; for (const s of sides) await go(s, false); for (let n = 0; n < Number(pairs); n += 1) for (const s of n % 2 ? [...sides].reverse() : sides) await go(s, true);
  const f = (l) => { if (!l.length) return '-'; l.sort((x, y) => x - y); return `${l[l.length >> 1].toFixed(1)} / ${l[Math.floor(l.length * 0.95)].toFixed(1)} / ${l.at(-1).toFixed(0)}, ${(1000 * l.filter((v) => v > 35).length / l.length).toFixed(0)} over`; };
  NAMES.forEach((name, k) => console.log(`| ${cast} ${size} | ${name} | ${f(sides[0].got[k])} | ${f(sides[1].got[k])} |`)); for (const s of sides) s.child.kill(); process.exit(0); })();
