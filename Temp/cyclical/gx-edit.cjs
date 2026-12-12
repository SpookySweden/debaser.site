// DIVE part 4's lines in starfieldplus/galaxy.ts (coordinator-1211's OK, 2026-12-11): the far galaxies may be the web's own.
const fs = require('fs');
const f = 'app/lib/backdrops/starfieldplus/galaxy.ts';
let s = fs.readFileSync(f, 'utf8');
const crlf = s.includes('\r\n');
s = s.replace(/\r\n/g, '\n');
const go = (a, b) => { if (s.split(a).length !== 2) throw new Error('not once: ' + a); s = s.replace(a, () => b); };
go('/** A far galaxy: its direction, how big (a sine of its half length), how flat, which way it leans, its tint. */\ntype Far = { x: number; y: number; z: number; size: number; flat: number; lean: number; tone: number };',
  '/** A far galaxy: its direction, how big (a sine of its half length), how flat, which way it leans, its tint (`ink`: a colour of its own). */\nexport type Far = { x: number; y: number; z: number; size: number; flat: number; lean: number; tone: number; ink?: number };');
go('  fars = out;\n  return out;\n}\n', '  fars = out;\n  return out;\n}\n\n/** OMEGA (DIVE part 4): the web\'s own galaxies in place of the nine painted ones, when set (`cyclical/websky.ts`). */\nexport const farSky: { list: Far[] | null } = { list: null };\n');
go('  for (const far of farGalaxies()) {', '  for (const far of farSky.list ?? farGalaxies()) {');
go("    const tint = colours.sky ? dye(", "    const tint = far.ink !== undefined ? far.ink : colours.sky ? dye(");
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
