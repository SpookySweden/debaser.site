const path = require('path');
const R = require(path.resolve('Temp/cyclical/c7/after/cyclical/rails.js'));
const m = (a, b) => { let ma = 0, mb = 0; for (let i = 0; i < a.length; i++) { ma += a[i]; mb += b[i]; } ma /= a.length; mb /= b.length; let ab = 0, aa = 0, bb = 0; for (let i = 0; i < a.length; i++) { ab += (a[i] - ma) * (b[i] - mb); aa += (a[i] - ma) ** 2; bb += (b[i] - mb) ** 2; } return ab / Math.sqrt(aa * bb); };
const F = R.SCARS.from;
for (const [lo, hi] of [[F - 20, F], [F + 1, F + 21]]) {
  const xs = [];
  for (let n = lo; n < hi; n++) xs.push(m(R.makeCycle(0, n).ripples, R.makeCycle(0, n - 1).ripples));
  const mean = xs.reduce((a, b) => a + b) / xs.length;
  console.log(lo, hi, 'mean', mean.toFixed(3), 'min', Math.min(...xs).toFixed(3), 'max', Math.max(...xs).toFixed(3));
}
