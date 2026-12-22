/*
 * OMEGA's galaxy, read as text by the checks. Its code was one file, `starfieldplus/sim.ts`; since the split (2026-12-22) it is
 * that file and the pieces cut from it, each saying so in its first line (docs/omega-files.md says which is for what). A check that looks for a line,
 * or plants a bug in one, asks here, so it need not know which piece holds it.
 *   moved(dir, plant): a plant `['sim.ts', from, to]` told its piece · planter(dir, edits): the same for a loader that edits as it reads.
 *   (A piece's code stands fewer spaces in than it did: a text is also looked for with 2, 4, 6 or 8 spaces less on each line.)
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
/** The pieces `from` stands in, how often, and how it is written there: as given, or that many spaces less in on every line. */
const found = (dir, from) => {
  const texts = pieces(dir).map((f) => [f, read(f)]);
  for (const less of [0, 2, 4, 6, 8]) {
    const at = (s) => s.replace(new RegExp(`(^|\\n) {${less}}`, 'g'), '$1');
    const hits = texts.map(([f, t]) => ({ file: f, times: t.split(at(from)).length - 1 })).filter((h) => h.times > 0);
    if (hits.length > 0) return { hits, at };
  }
  return { hits: [], at: (s) => s };
};
/** A plant `['sim.ts' or 'starfieldplus/sim.ts', from, to, ...]` told which piece its line is in (changed in place). */
const moved = (dir, plant) => {
  if (!/^(starfieldplus\/)?sim\.ts$/.test(plant[0])) return plant;
  const { hits, at } = found(dir, plant[1]);
  if (hits.length !== 1 || hits[0].times !== 1) throw new Error(`in OMEGA's galaxy files exactly once, not ${hits.map((h) => `${path.basename(h.file)} x${h.times}`).join(' and ') || 'nowhere'}: ${plant[1]}`);
  plant[0] = plant[0].replace('sim.ts', path.basename(hits[0].file));
  plant[1] = at(plant[1]);
  if (typeof plant[2] === 'string') plant[2] = at(plant[2]);
  return plant;
};
/** For a loader: `edits` are [from, to, times = 1]; what it returns puts each in as the file that holds it is read. */
const planter = (dir, edits) => {
  const told = edits.map(([from, to, times = 1]) => {
    const { hits, at } = found(dir, from);
    const n = hits.reduce((a, h) => a + h.times, 0);
    if (n !== times) throw new Error(`${times} place(s), not ${n}, in OMEGA's galaxy files for: ${from}`);
    return { files: hits.map((h) => path.resolve(h.file)), from: at(from), to: at(to) };
  });
  return (file, source) => told.reduce((t, e) => (e.files.includes(path.resolve(file)) ? t.split(e.from).join(e.to) : t), source);
};
module.exports = { moved, planter, REAL, isPiece, pieces, simText, pieceWith, swap };
