/*
 * OMEGA's galaxy, read as text by the checks. Its code was one file, `starfieldplus/sim.ts`; since the split (2026-12-22) it is
 * that file and the pieces cut from it, each saying so in its first line (docs/omega-files.md says which is for what). A check that looks for a line,
 * or plants a bug in one, asks here, so it need not know which piece holds it.
 *   pieces(dir): the files, sim.ts first · simText(dir): all of them, one text · pieceWith(dir, text): the one file that holds
 *   `text`, once · swap(dir, from, to): puts `to` in its place there (a COPY's dir, never the real one).
 */
const fs = require('node:fs');
const path = require('node:path');

const REAL = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'starfieldplus');
const MARK = '(Cut from `sim.ts`';
const read = (file) => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
/** Whether a file is sim.ts or a piece cut from it. */
const isPiece = (file) => path.basename(file) === 'sim.ts' || read(file).split('\n', 1)[0].includes(MARK);
const pieces = (dir = REAL) => ['sim.ts', ...fs.readdirSync(dir).filter((f) => f.endsWith('.ts') && f !== 'sim.ts' && isPiece(path.join(dir, f))).sort()].map((f) => path.join(dir, f));
const simText = (dir = REAL) => pieces(dir).map(read).join('\n');
const pieceWith = (dir, text) => {
  const has = pieces(dir).filter((f) => read(f).includes(text));
  if (has.length !== 1 || read(has[0]).split(text).length !== 2) throw new Error(`in OMEGA's galaxy files exactly once, not ${has.map((f) => path.basename(f)).join(' and ') || 'nowhere'}: ${text}`);
  return has[0];
};
const swap = (dir, from, to) => {
  if (path.resolve(dir) === path.resolve(REAL)) throw new Error('a plant goes in a copy, never in the real files');
  const file = pieceWith(dir, from);
  fs.writeFileSync(file, read(file).replace(from, () => to));
};
module.exports = { REAL, isPiece, pieces, simText, pieceWith, swap };
