// UV1a: the web's scale moves a little every frame (GL6b's spread), so a pan is told by the scale nearly holding, not by it equal.
// And the check: the lone galaxy has a halo (not a dwarf); the ring is read from 1.2 (the cache rounds flatness to a twentieth).
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..');
const edit = (file, pairs) => {
  const f = path.join(ROOT, file);
  const raw = fs.readFileSync(f, 'utf8');
  const crlf = raw.includes('\r\n');
  let s = raw.replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) {
    if (s.split(a).length !== 2) throw new Error(`${file}: ${a.slice(0, 80)}`);
    s = s.replace(a, () => b);
  }
  fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
};
edit('app/lib/backdrops/cyclical/sim.ts', [
  ["  crowd.moving = s === pan.s && Math.max(", "  crowd.moving = Math.abs(s - pan.s) <= s * 1e-3 && Math.max("],
]);
edit('Temp/check-cyclical-uv1a.cjs', [
  ["    if (j >= 0 && v.c.r[j] * S.longOf(v.c.zoom[j]) >= 6) lone =", "    if (j >= 0 && (v.c.trait[j] & 3) !== 0 && v.c.r[j] * S.longOf(v.c.zoom[j]) >= 6) lone ="],
  ["      if (q >= 1.08 && q < halo * halo * 0.92) {", "      if (q >= 1.2 && q < halo * halo * 0.92) {"],
]);
console.log('ok');
