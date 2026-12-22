/** RED GLOW: when HOME lights and is taken, over 110 universes, and how many dots of the web hold it (each a way in). */
const { load } = require('./kit.cjs'); const { R, S } = load(undefined, 'now');
const G = require(require('node:path').join(__dirname, 'out', 'now', 'cyclical', 'galaxies.js'));
let taken = [], lit = [], last = [];
for (let n = 2450; n < 2560; n += 1) { const c = R.makeCycle(0, n, { detail: 'high' }); const d = S.homeDotOf(c); taken.push(c.swallow[d] * 60); lit.push(c.ignite[d] * 60);
  const all = []; for (let i = 0; i < c.matter.n; i += 1) if (G.galaxySeed(0, n, c.matter, i) === G.HOME_SEED) all.push(i); last.push(Math.max(...all.map((i) => c.swallow[i] * 60)));
  if (n >= 2516 && n < 2526) console.log(n, all.map((i) => `${i === d ? 'OWN ' : ''}${i}: lit ${(c.ignite[i] * 60).toFixed(1)} burn ${(c.tau[i] * 60).toFixed(1)} taken ${(c.swallow[i] * 60).toFixed(1)}`).join(' | ')); }
const q = (l) => { const s = [...l].sort((a, b) => a - b); return [0, 0.1, 0.5, 0.9, 1].map((p) => s[Math.round(p * (s.length - 1))].toFixed(1)).join(' '); };
console.log('HOME taken min/10%/median/90%/max', q(taken), '; its last dot', q(last)); console.log('HOME lit', q(lit), 'never', lit.filter((x) => x === Infinity).length);
