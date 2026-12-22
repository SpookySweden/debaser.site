/** How the purse's gas runs against what the site shows now (`field.ts` gasShares by the galaxy's age) and NEBULAE's stand-in (by its births, first to last). */
const { kit, PATCHES } = require('./kit.cjs');
const K = kit();
const { gasShares } = K.at('cyclical/field');
const stage = (p) => (p < 0.25 ? 'young' : p < 0.6 ? 'burning' : p < 1 ? 'fading' : 'spent');
const row = [0.5, 1, 2, 3, 4, 5, 6, 8, 10, 14, 20];
console.log('minutes after its first light'.padEnd(34), row.map((m) => String(m).padStart(5)).join(''));
for (const patch of PATCHES.slice(0, 5)) {
  const g = K.galaxyOf(patch);
  const born = [...g.book.born].filter((b) => b >= 0).map((b) => b / 1200);
  const [from, to] = [Math.min(...born), Math.max(...born)];
  const show = (name, of) => console.log(`${patch} ${name}`.padEnd(34), row.map((m) => { const f = g.fate.ignite + m / 60; return (f >= g.fate.swallow ? '-' : (of(f) * 100).toFixed(0)).padStart(5); }).join(''));
  show('today (by its age)', (f) => { const a = K.F.ageOf((f - g.fate.ignite) / g.fate.tau); return gasShares(stage(a), a).gas; });
  show('NEBULAE\'s stand-in', (f) => { const p = (f - from) / (to - from); return p <= 0 ? 1 : gasShares(stage(p), Math.min(1, p)).gas; });
  show('the purse', (f) => g.purse.seen(f));
  show('suns born by then', (f) => born.filter((b) => b <= f).length / born.length);
  const at = (of) => g.suns.reduce((n, s, k) => { if (g.book.born[k] < 0) return n; const v = of(s, g.book.born[k] / 1200); return [n[0] + (v >= 0.12 ? 1 : 0), n[1] + (v >= 0.5 ? 1 : 0)]; }, [0, 0]);
  console.log('  births in gas of 0.12 up, 0.5 up:', 'as the book has them', at((s) => g.young.at(s.x, s.y, s.z).gas).join('/'), '· in the purse\'s gas', at((s, f) => g.spent.cold(s.x, s.y, s.z, f)).join('/'));
}
