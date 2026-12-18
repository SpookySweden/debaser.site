// M8a: the corner's formatters into chart-lines.ts (no imports), so readout.ts (in the page) does not bring in chart.ts and layout.ts.
const fs = require('fs');
const F = 'app/lib/backdrops/cyclical/chart-words.ts';
let s = fs.readFileSync(F, 'utf8');
const cut = (a) => { const i = s.indexOf(a); if (i < 0 || s.indexOf(a, i + 1) >= 0) throw new Error('not once: ' + a.slice(0, 60)); return i; };
const take = (from, to) => { const i = cut(from); const j = to === null ? s.length : cut(to); const part = s.slice(i, j); s = s.slice(0, i) + s.slice(j); return part; };
const sunsOf = take("/** What the corner calls a galaxy's whole count of suns", '/** A sun\'s sort (M3');
const ordinals = take("/** The other arms' trunks, after the lead arm's", '/** A sun as the words read it');
const lyText = take('function lyText(ly: number): string {', 'const count = ');
const count = take('const count = ', '/**\n * The hover of sun `k`');
const galaxy = take("/** The corner's GALAXY words:", '/** How many of the chart\'s suns are on its map. */');
const trunk = take('/** The words of a trunk number', null);
s = s.replace("import { LY_PER_UNIT, type Kind } from './layout';\n", "import { count, lyText } from './chart-lines';\nimport { LY_PER_UNIT } from './layout';\n");
fs.writeFileSync(F, s);
const lines = [
  "import type { Kind } from './layout';",
  '',
  '/**',
  " * GALAXY MEANING M8a: the corner's chart words from its numbers (`readout.ts` `whereLine`, in the page; `chart-words.ts` makes the",
  ' * numbers in the sky). No imports but a type, so the page does not carry the chart. Shown only while `CHART.on` (`chart.ts`).',
  ' */',
  '',
  sunsOf.trimEnd().replace('export const SUNS_OF', 'export const SUNS_OF'),
  '',
  ordinals.trimEnd(),
  '',
  '/** Light-years as `readout.ts`\'s `lyWords` writes them under a million (two figures, grouped: `6,400 LY`). */',
  'export ' + lyText.trimEnd(),
  '',
  'export ' + count.trimEnd(),
  '',
  galaxy.trimEnd(),
  '',
  trunk.trimEnd(),
  '',
].join('\n');
fs.writeFileSync('app/lib/backdrops/cyclical/chart-lines.ts', lines);
const R = 'app/lib/backdrops/cyclical/readout.ts';
const r = fs.readFileSync(R, 'utf8');
if (r.split("from './chart-words';").length !== 2) throw new Error('readout import');
fs.writeFileSync(R, r.replace("import { galaxyWords, systemWords } from './chart-words';", "import { galaxyWords, systemWords } from './chart-lines';"));
console.log('ok');
