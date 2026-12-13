// GL1: lift makeSpecies' per-dot body into railInto (same arithmetic), so the patches share it.
const fs = require('fs');
const f = 'app/lib/backdrops/cyclical/rails.ts';
let s = fs.readFileSync(f, 'utf8');
const nl = s.includes('\r\n') ? '\r\n' : '\n';
s = s.replace(/\r\n/g, '\n');
const start = s.indexOf('      s.qx[i] = x;\n      s.qy[i] = y;\n      prepare(x, y);');
const end = s.indexOf('      s.slide[i] = px * ex + py * ey;\n', start);
if (start < 0 || end < 0) throw 'not found';
const endLine = end + '      s.slide[i] = px * ex + py * ey;\n'.length;
const body = s.slice(start, endLine).split('\n').map((l) => (l.startsWith('    ') ? l.slice(4) : l)).join('\n');
s = s.slice(0, start) + '      railInto(s, i, x, y, push, amp);\n' + s.slice(endLine);
const anchor = '/** The pushes of cycles whose folds were asked for';
if (s.split(anchor).length !== 2) throw 'anchor';
s = s.replace(anchor, '/** One dot\'s rails at its starting place (`makeSpecies`; GL1\'s patches, `patchRailsOf`, the same way at a patch\'s middle). */\n' +
  'function railInto(s: Species, i: number, x: number, y: number, push: ReturnType<typeof makePush>, amp: number): void {\n' + body + '}\n\n' + anchor);
fs.writeFileSync(f, s.replace(/\n/g, nl));
console.log('ok');
