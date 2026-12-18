const fs = require('fs');
const f = 'app/lib/backdrops/cyclical/darkmatter.ts';
const raw = fs.readFileSync(f, 'utf8'); const crlf = raw.includes('\r\n'); let s = raw.replace(/\r\n/g, '\n');
const swap = (a, b) => { if (s.split(a).length !== 2) throw new Error('not once: ' + a.slice(0, 60)); s = s.replace(a, () => b); };
swap('const cellOf = (x: number, y: number): number => Math.min(gh - 1, Math.floor(y / G)) * gw + Math.min(gw - 1, Math.floor(x / G));',
  'const cellOf = (x: number, y: number): number => Math.max(0, Math.min(gh - 1, Math.floor(y / G))) * gw + Math.max(0, Math.min(gw - 1, Math.floor(x / G)));');
swap('if (own.making === null && own.shown.bucket !== field.bucket && turned(own.from, f) === 256) {',
  '// (GL6c: and when the grid has moved on within one moment, so no set is drawn stretched past an eighth.)\n    const regrid = own.shown.bucket >= 0 && (own.shown.wide !== wide || own.shown.tall !== tall);\n    if (own.making === null && (own.shown.bucket !== field.bucket || regrid) && turned(own.from, f) === 256) {');
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s); console.log('ok');
