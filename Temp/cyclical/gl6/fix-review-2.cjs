const fs = require('fs');
const edit = (f, pairs) => {
  const raw = fs.readFileSync(f, 'utf8'); const crlf = raw.includes('\r\n'); let s = raw.replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) { if (s.split(a).length !== 2) throw new Error(f + ' not once: ' + a.slice(0, 70)); s = s.replace(a, () => b); }
  fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
};
edit('app/lib/backdrops/cyclical/darkmatter.ts', [
  ['/** What the last frame drew, for the pictures and the checks. */\nexport const DREW = { specks: 0, sparks: 0, vaults: 0 };',
   '/** What the last frame drew, for the pictures and the checks (`grid`: the width of the grid the threads shown were laid on). */\nexport const DREW = { specks: 0, sparks: 0, vaults: 0, grid: 0 };'],
  ['  const part = turned(own.from, f);\n  if (own.shown.pair !== null',
   '  const part = turned(own.from, f);\n  DREW.grid = own.shown.wide;\n  if (own.shown.pair !== null'],
]);
edit('Temp/check-cyclical-spread.cjs', [
  ["    console.log(`11. on to k 3 (${across.length} steps, the threads' grid an eighth off on the way): ${(worst * 100).toFixed(1)}% at worst`);",
   "    // (and, the review's gap: with the moment unchanged the next is laid on the new grid too, never the old drawn stretched past an eighth)\n    const [gridAt3] = D.threadGrid({ ...S.viewAt(w, h, { x: v0.cx, y: v0.cy, z: 1 }, 3), seen: 1, tick: v0.tick });\n    assert.ok(Math.abs(D.DREW.grid / gridAt3 - 1) < 0.125, `at k 3 the threads shown were laid on a grid within an eighth of the screen's (${D.DREW.grid} for ${gridAt3})`);\n    console.log(`11. on to k 3 (${across.length} steps, the threads' grid an eighth off on the way): ${(worst * 100).toFixed(1)}% at worst; shown on grid ${D.DREW.grid} for ${gridAt3}`);"],
]);
console.log('ok');
