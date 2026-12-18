// CYCLICAL GL6a: the universe's width in the corner readout, at the cosmos scale only (GALAXY-LIFE 6.2's table; width-words.ts).
// Its own line under the where line, so the two-line label at other moments is as it was. Run once.
const fs = require('fs');
const edit = (f, pairs) => {
  const raw = fs.readFileSync(f, 'utf8');
  const crlf = raw.includes('\r\n');
  let s = raw.replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) {
    if (s.split(a).length !== 2) throw new Error(`${f}: not once: ${a.slice(0, 80)}`);
    s = s.replace(a, b);
  }
  fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
};
edit('app/lib/backdrops/cyclical/readout.ts', [
  ["import { STAGES, wordsOf } from './fate';\n", "import { STAGES, wordsOf } from './fate';\nimport { widthLine } from './width-words';\n"],
  [`/** The line for the scale in view, or null when a reading it needs has not come. */
export function whereLine(`,
   `/**
 * GL6 (GALAXY-LIFE 6.2, OUT AND BACK): the universe's true width at this real time, \`WIDTH 61 BILLION LIGHT-YEARS · SPREADING OUT\`,
 * at the cosmos scale only (the scale reading 0; inside a galaxy the readout speaks of the galaxy), or null. Its moment is the
 * readout's own (\`readoutAt\`'s cycle), so it turns with the title's act.
 */
export function widthReadout(nowMs: number, minutes: number, meters: readonly { id: string; value: number }[]): string | null {
  const scale = meters.find((meter) => meter.id === 'scale')?.value;
  if (scale !== 0) return null;
  return widthLine(cycleAt(nowMs, minutes).f);
}

/** The line for the scale in view, or null when a reading it needs has not come. */
export function whereLine(`],
]);
edit('app/components/backdrops/CyclicalReadout.tsx', [
  ["import { galaxyLines, readoutAt, RULER_NAMES, RULER_TICKS, rulerMark, whereLine } from '../../lib/backdrops/cyclical/readout';",
   "import { galaxyLines, readoutAt, RULER_NAMES, RULER_TICKS, rulerMark, whereLine, widthReadout } from '../../lib/backdrops/cyclical/readout';"],
  [`  const where = whereLine(meters);
`,
   `  const where = whereLine(meters);
  // GL6: at the cosmos scale, the universe's true width and whether it is spreading out or drawing in.
  const width = widthReadout(now, minutes, meters);
`],
  [`        {where === null ? null : <div data-cyclical-where="">{where}</div>}
`,
   `        {where === null ? null : <div data-cyclical-where="">{where}</div>}
        {width === null ? null : <div data-cyclical-width="">{width}</div>}
`],
]);
const st = 'Temp/check-structure.cjs';
const raw = fs.readFileSync(st, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const a = "'app/lib/backdrops/cyclical/width-words.ts', ";
if (s.split(a).length !== 2) throw new Error('width-words.ts not once in WAITING_WIRING');
s = s.replace(a, '');
fs.writeFileSync(st, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
