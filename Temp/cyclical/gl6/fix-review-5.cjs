const fs = require('fs');
const edit = (f, pairs) => {
  const raw = fs.readFileSync(f, 'utf8'); const crlf = raw.includes('\r\n'); let s = raw.replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) { if (s.split(a).length !== 2) throw new Error(f + ' not once: ' + a.slice(0, 70)); s = s.replace(a, () => b); }
  fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
};
edit('app/lib/backdrops/cyclical/darkmatter.ts', [
  ['(`grid`: the width of the grid the threads shown were laid on). */\nexport const DREW = { specks: 0, sparks: 0, vaults: 0, grid: 0 };',
   '(`grid`: the width of the grid the threads shown were laid on; `keeps`: the one they keep now). */\nexport const DREW = { specks: 0, sparks: 0, vaults: 0, grid: 0, keeps: 0 };'],
  ['  DREW.grid = own.shown.wide;\n', '  [DREW.grid, DREW.keeps] = [own.shown.wide, own.wide];\n'],
]);
edit('Temp/check-cyclical-spread.cjs', [
  ["    assert.ok(D.DREW.grid === gridAt3, `within one moment the threads go in on the screen's grid (${D.DREW.grid}, the screen's ${gridAt3})`);",
   "    assert.ok(D.DREW.grid === D.DREW.keeps && Math.abs(D.DREW.keeps / gridAt3 - 1) < 0.125, `within one moment the threads go in on the grid kept, an eighth of the screen's at most (${D.DREW.grid} shown, ${D.DREW.keeps} kept, the screen's ${gridAt3})`);"],
]);
console.log('ok');
