// M2 words: dive.ts publishes quiet.ts's readings; readout.ts says NEAREST SUN and the crowded/quiet part.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', '..', '..');
const edit = (rel, pairs) => {
  const f = path.join(root, rel);
  let s = fs.readFileSync(f, 'utf8');
  const nl = s.includes('\r\n') ? '\r\n' : '\n';
  s = s.replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) {
    if (s.split(a).length !== 2) throw new Error(`anchor in ${rel}: ${a.slice(0, 70)}`);
    s = s.replace(a, b);
  }
  fs.writeFileSync(f, s.replace(/\n/g, nl));
  console.log('ok', rel);
};
edit('app/lib/backdrops/cyclical/dive.ts', [
  ["import { heartVisit, homeBuilt, STRUCTURE_OF, structureReadings, TO_HEART } from './structure';", "import { heartVisit, homeBuilt, STRUCTURE_OF, structureReadings, TO_HEART } from './structure';\nimport { quietReadings } from './quiet';"],
  ["    out.push(...structureReadings(structure, galaxy.systems, galaxy.visit, typeof asked === 'number' ? Math.round(asked) : galaxy.systems.length));\n",
   "    const shown = typeof asked === 'number' ? Math.round(asked) : galaxy.systems.length;\n    out.push(...structureReadings(structure, galaxy.systems, galaxy.visit, shown));\n    // SCALE-STRETCH M2: how crowded or quiet the visited sun's place is (`quiet.ts`, the layout's `lonely`), for the same line.\n    out.push(...quietReadings(galaxy.systems, galaxy.visit, shown));\n"],
]);
edit('app/lib/backdrops/cyclical/readout.ts', [
  ["    if (from === null) return null;\n    const next = of('next-ly');\n    return next === null ? from : `${from} · NEXT SUN ${lyWords(next)}`;",
   "    if (from === null) return null;\n    const next = of('next-ly');\n    return next === null ? from : `${from} · NEAREST SUN ${lyWords(next)}${quietWords(of('lonely'), next, of('near3-ly'))}`;"],
  ["/** The line for the scale in view, or null when a reading it needs has not come. */",
   "/**\n * SCALE-STRETCH M2 (§9 QUIET): the crowded or quiet part, from the visited sun's `lonely` (`quiet.ts`): ` · 3 SUNS WITHIN n LY`\n * (the third nearest) where it is crowded, ` · NOTHING WITHIN n LY` (the nearest) where it is quiet, nothing between.\n */\nexport function quietWords(lonely: number | null, nearestLy: number, thirdLy: number | null): string {\n  if (lonely === null) return '';\n  if (lonely <= CROWDED_TO && thirdLy !== null) return ` · 3 SUNS WITHIN ${lyWords(thirdLy)}`;\n  if (lonely >= QUIET_FROM) return ` · NOTHING WITHIN ${lyWords(nearestLy)}`;\n  return '';\n}\n\n/** The line for the scale in view, or null when a reading it needs has not come. */"],
]);
