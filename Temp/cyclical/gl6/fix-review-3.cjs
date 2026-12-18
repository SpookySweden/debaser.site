const fs = require('fs');
const f = 'Temp/check-cyclical-spread.cjs';
const raw = fs.readFileSync(f, 'utf8'); const crlf = raw.includes('\r\n'); let s = raw.replace(/\r\n/g, '\n');
const a = "    // (and, the review's gap: with the moment unchanged the next is laid on the new grid too, never the old drawn stretched past an eighth)\n    const [gridAt3] = D.threadGrid({ ...S.viewAt(w, h, { x: v0.cx, y: v0.cy, z: 1 }, 3), seen: 1, tick: v0.tick });\n    assert.ok(Math.abs(D.DREW.grid / gridAt3 - 1) < 0.125, `at k 3 the threads shown were laid on a grid within an eighth of the screen's (${D.DREW.grid} for ${gridAt3})`);\n";
const b = [
  "    // (and, the review's gap: the clock moving on within the one moment the field is made for (a 400th of the cycle), the next set is",
  "    // laid on the new grid and goes in, never the old drawn stretched past an eighth until the moment turns.)",
  "    const view3 = { ...S.viewAt(w, h, { x: v0.cx, y: v0.cy, z: 1 }, 3), seen: 1, tick: v0.tick };",
  "    const [gridAt3] = D.threadGrid(view3);",
  "    const [, , , cycle0, rails0, ...after] = cap.rest;",
  "    const start = Math.floor(rails0.f * 400) / 400;",
  "    assert.ok(rails0.f - start > 1e-4, `the moment has room before the frame drawn (${rails0.f})`);",
  "    for (let n = 1; n <= 30; n += 1) real(Uint32Array.from(cap.before), w, h, view3, cycle0, { ...rails0, f: start + ((rails0.f - start) * n) / 31 }, ...after);",
  "    assert.ok(D.DREW.grid === gridAt3, `within one moment the threads go in on the screen's grid (${D.DREW.grid}, the screen's ${gridAt3})`);",
  '',
].join('\n');
if (s.split(a).length !== 2) throw new Error('not once');
s = s.replace(a, () => b);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s); console.log('ok');
