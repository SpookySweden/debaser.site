// scratch (TRUE BODIES G3): moonsDrawn(), a read-out like pairDrawn (for the check): where the last picture drew each moon, [system, planet, moon, x, y].
const fs = require('node:fs');
const file = require('node:path').join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'sim.ts');
let s = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const swap = (a, b) => { if (s.split(a).length !== 2) throw new Error('not exactly once: ' + a.slice(0, 90)); s = s.replace(a, b); };
swap("const pairPicked = (k: number, x: number, y: number) => {", `/** G3: where the last picture drew each moon (a disc's centre), as [system, planet, moon, x, y], for checks; at most MOON_PICKS. */
const MOON_PICKS = 96;
const moonPick = { at: new Float32Array(MOON_PICKS * 5), n: 0 };
export function moonsDrawn(): Array<readonly [number, number, number, number, number]> {
  return Array.from({ length: moonPick.n }, (_, n) => [moonPick.at[n * 5], moonPick.at[n * 5 + 1], moonPick.at[n * 5 + 2], moonPick.at[n * 5 + 3], moonPick.at[n * 5 + 4]] as const);
}
const pairPicked = (k: number, x: number, y: number) => {`);
swap("  pairPick.n = 0;", "  pairPick.n = 0;\n  moonPick.n = 0;");
swap("        project(camera, mp.x, mp.y, mp.z, w, h, where);\n        if (where.depth < NEAR_PLANE) continue;\n        where.sx += bentX;", "        project(camera, mp.x, mp.y, mp.z, w, h, where);\n        if (where.depth < NEAR_PLANE) continue;\n        if (moonPick.n < MOON_PICKS) {\n          const at5 = moonPick.n * 5;\n          [moonPick.at[at5], moonPick.at[at5 + 1], moonPick.at[at5 + 2], moonPick.at[at5 + 3], moonPick.at[at5 + 4]] = [k, p, moonNo, where.sx + bentX, where.sy + bentY];\n          moonPick.n += 1;\n        }\n        where.sx += bentX;");
fs.writeFileSync(file, s);
