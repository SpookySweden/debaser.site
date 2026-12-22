const { load } = require('./kit.cjs'); const { R, S } = load(undefined, 'now');
let taken = [], lit = [];
for (let n = 2450; n < 2560; n += 1) { const c = R.makeCycle(0, n, { detail: 'high' }); const d = S.homeDotOf(c); taken.push(c.swallow[d] * 60); lit.push(c.ignite[d] * 60); if (n >= 2516 && n < 2526) console.log(n, 'lit', lit.at(-1).toFixed(1), 'burn', (c.tau[d] * 60).toFixed(1), 'taken', taken.at(-1).toFixed(1)); }
const q = (l) => { const s = [...l].sort((a, b) => a - b); return [0, 0.1, 0.5, 0.9, 1].map((p) => s[Math.round(p * (s.length - 1))].toFixed(1)).join(' '); };
console.log('HOME taken min/10%/median/90%/max', q(taken)); console.log('HOME lit', q(lit), 'never', lit.filter((x) => x === Infinity).length);
