/*
 * HOT DISC 2, the time: `main` before HOT DISC, HOT DISC as it was (2830ebe86) and the code as it stands, in turn in one run, a whole step and picture each, 384 x 216.
 *   node Temp/hot-disc-2/laptop.cjs [--rounds 160] [--size 384x216] [--view 1] [--same]      (--same: `main` three times: how steady this machine is)
 * ONE sky for all three, and only the hole's own file (`grand.ts`, all of it) changed under it from picture to picture: three skies side by side differ by 5% and
 * more with the very same code in them, by how each was warmed up. (`--skies`: three skies all the same, as `Temp/hot-disc/laptop.cjs` does it.)
 * About a minute. Everything it needs is in Temp/hot-disc, this folder and app/lib. Per view: the middle picture and the one in twenty, each against `main`'s.
 */
const K = require('../hot-disc/kit.cjs');
const arg = (n, or) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]; };
const [w, h] = arg('--size', '384x216').split('x').map(Number);
const rounds = Number(arg('--rounds', 160));
const only = arg('--view', '');
const LIMIT = Number(arg('--limit', 5));
const now = () => globalThis.performance.now();
const at = (a, q) => [...a].sort((x, y) => x - y)[Math.floor(a.length * q)];
const same = process.argv.includes('--same');
const texts = [['main', K.BEFORE], ['HOT DISC', same ? K.BEFORE : K.read(require('node:path').join(__dirname, '..', 'hot-disc', 'grand-hot.ts.txt'))], ['now', same ? K.BEFORE : process.env.GRAND_SRC ? K.read(process.env.GRAND_SRC) : undefined]];
const VIEWS = [['close before it', 0.2], ['its disc', 0.5], ['arrived', 1], ['from its galaxy', 2.4]].filter((_, n) => only === '' || only === String(n));
const skies = process.argv.includes('--skies');
const sky = (text) => { const p = K.into(K.load(text), { dot: 11506, w, h }); p.grand.CARE.on = false; K.toHeart(p); return p; };
const three = skies ? texts.map(([, text]) => sky(text)) : Array(3).fill(sky(K.BEFORE));
let turn = 0;
let take = () => {};
if (!skies) {
  const g = three[0].grand;
  const grands = texts.map(([, text]) => { const G = K.load(text)('starfieldplus/grand.ts'); G.CARE.on = false; return G; });
  // (Whatever the sky asks of the file, it asks of the version whose turn it is. The bent sky's lists are made anew when the sky's size changes: asked each time.)
  const lists = ['skyX', 'skyY', 'skyZ'];
  for (const name of lists) Object.defineProperty(g, name, { configurable: true, enumerable: true, get: () => grands[turn][name] });
  const names = Object.keys(g).filter((name) => name !== 'GRAND' && name !== 'CARE' && !lists.includes(name));
  take = (n) => { turn = n; for (const name of names) g[name] = grands[n][name]; };
}
const ORDERS = [[0, 1, 2], [2, 1, 0], [1, 2, 0], [0, 2, 1], [2, 0, 1], [1, 0, 2]];
let over = 0;
for (const [name, zoom] of VIEWS) {
  for (const [n, p] of three.entries()) { take(n); K.stand(p, zoom); for (let k = 0; k < 25; k += 1) { p.skip(1); p.draw(); } }
  const took = [[], [], []];
  for (let k = 0; k < rounds; k += 1) for (const n of ORDERS[k % 6]) {
    // (Turning a little, as somebody looking about does: nothing is given back from the last picture.)
    take(n);
    three[n].sky.visit.yaw += 0.002;
    const a = now(); three[n].skip(1); three[n].draw(); took[n].push(now() - a);
  }
  const more = (n, q) => 100 * (at(took[n], q) / at(took[0], q) - 1);
  console.log(`${name.padEnd(16)} middle ${took.map((t) => at(t, 0.5).toFixed(2)).join(' / ')} ms: HOT DISC ${more(1, 0.5).toFixed(1)}%, now ${more(2, 0.5).toFixed(1)}%   one in twenty ${took.map((t) => at(t, 0.95).toFixed(2)).join(' / ')} ms: HOT DISC ${more(1, 0.95).toFixed(1)}%, now ${more(2, 0.95).toFixed(1)}%`);
  if (Math.max(more(2, 0.5), more(2, 0.95)) > LIMIT) over += 1;
}
console.log(over === 0 ? `now: no more than ${LIMIT}% over main anywhere` : `now: over ${LIMIT}% in ${over} view(s)`);
process.exitCode = same || over === 0 ? 0 : 1;
