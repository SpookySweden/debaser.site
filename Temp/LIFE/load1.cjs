const F = Function; const fs = require('fs');
global.Function = function (...a) { try { return new F(...a); } catch (e) { const js = a[a.length - 1]; console.log('BAD', e.message, JSON.stringify(js.slice(0, 300))); const s = js.split('\n'); for (let n = 1; n <= s.length; n += 1) { try { new F(s.slice(0, n).join('\n')); } catch (x) { if (x.message === e.message) { console.log('line', n, s[n - 1].slice(0, 300)); break; } } } process.exit(1); } };
require(process.cwd() + '/Temp/THE-DEVICE/bench.cjs').story({ w: 32, h: 18, N: 60 });
console.log('loads');
