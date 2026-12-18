const fs = require('fs');
const f = 'Temp/check-cyclical-spread.cjs';
const raw = fs.readFileSync(f, 'utf8'); const crlf = raw.includes('\r\n'); let s = raw.replace(/\r\n/g, '\n');
const pairs = [
  ["    const start = Math.floor(rails0.f * 400) / 400;\n    assert.ok(rails0.f - start > 1e-4, `the moment has room before the frame drawn (${rails0.f})`);\n    for (let n = 1; n <= 30; n += 1) real(Uint32Array.from(cap.before), w, h, view3, cycle0, { ...rails0, f: start + ((rails0.f - start) * n) / 31 }, ...after);",
   "    // (past a turn of the threads (a 500th) from the frame drawn, and short of the moment's end)\n    const [lo, hi] = [rails0.f + 1 / 500 + 1e-6, (Math.floor(rails0.f * 400) + 1) / 400];\n    assert.ok(hi - lo > 2e-4, `the moment has room past a turn (${rails0.f})`);\n    for (let n = 0; n < 30; n += 1) real(Uint32Array.from(cap.before), w, h, view3, cycle0, { ...rails0, f: lo + ((hi - lo) * n) / 31 }, ...after);"],
];
for (const [a, b] of pairs) { if (s.split(a).length !== 2) throw new Error('not once'); s = s.replace(a, () => b); }
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s); console.log('ok');
