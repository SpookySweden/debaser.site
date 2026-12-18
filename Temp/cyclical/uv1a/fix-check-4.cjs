// The lone galaxy is one fully shaped (its zoom past SMUDGE.shapeFrom, so every cell of its stamp shows), the biggest such.
const fs = require('fs');
const f = require('path').join(__dirname, '..', '..', 'check-cyclical-uv1a.cjs');
let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 70)); s = s.replace(a, () => b); };
rep(`for (const v of views) {
  for (let s = 0; s < v.c.stampedDots.length && lone === null; s += 1) {
    const j = loneOf(v.c, v.c.stampedDots[s]);
    if (j >= 0 && (v.c.trait[j] & 3) !== 0 && v.c.r[j] * S.longOf(v.c.zoom[j]) >= 6) lone = { v, j, stamp: v.c.stampedStamps[s], dot: v.c.stampedDots[s] };
  }
}`, `for (const v of views) {
  for (let s = 0; s < v.c.stampedDots.length; s += 1) {
    const j = loneOf(v.c, v.c.stampedDots[s]);
    if (j < 0 || (v.c.trait[j] & 3) === 0 || v.c.zoom[j] < S.SMUDGE.shapeFrom) continue;
    const size = v.c.r[j] * S.longOf(v.c.zoom[j]);
    if (size >= 6 && (lone === null || size > lone.size)) lone = { v, j, stamp: v.c.stampedStamps[s], dot: v.c.stampedDots[s], size };
  }
}`);
rep("ok(lone !== null, '2. (a lone stamped galaxy at least 6 cells long is in view)');", "ok(lone !== null, '2. (a lone, fully shaped stamped galaxy at least 6 cells long is in view)');");
fs.writeFileSync(f, s);
console.log('ok');
