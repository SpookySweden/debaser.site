/*
 * The block (`cyclical/block.ts`) drawn as the page shows it, for its clip and its sheet of stills: 600 by 323 cells of 4 (a 2400
 * by 1292 window), the strip along the foot standing in for the page's own, its words in the site's cell letters.
 */
'use strict';
const { block, sky } = require('./run.cjs');

const opt = (name, fallback) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : fallback);
const [CW, CH, FOOT] = [600, 323, 23];
const e = block();
const { B, BLOCK, blockLines, palette } = e;
const { mix, pixel } = e.lib('engine.ts');
const { wordCells, wordWidth } = e.lib('cyclical/map-words.ts');
const GROUND = e.lib('theme.ts').themeGround('signal', true);
const BLACK = pixel(0, 0, 0);
const [WHITE, GOLD] = [palette.white, palette.daffodil];

function make(f = Number(opt('f', 0.45)), n = Number(opt('n', 424))) {
  const run = sky(e, { f, n, w: CW, h: CH, ground: GROUND, solids: [{ x0: 0, y0: CH - FOOT, x1: CW, y1: CH }] });
  run.step(2);
  run.act(BLOCK.on);
  run.step(110);
  run.b = B.blockOf(run.state);
  run.last = run.says();
  /** The picture with its ground, a cell a number. */
  run.shown = () => {
    const out = run.draw();
    for (let i = 0; i < out.length; i += 1) if (out[i] === 0) out[i] = GROUND;
    return out;
  };
  return run;
}

/** Words in the site's cell letters, each cell `by` dots, their middle at `x`. */
function words(frame, w, text, x, y, by, ink) {
  const [tw, th] = [wordWidth(text) + 4, 9];
  const cells = wordCells(text, 2, 2, tw, th);
  const from = Math.round(x - (tw * by) / 2);
  for (const cell of cells) {
    const [cx, cy] = [cell % tw, Math.floor(cell / tw)];
    for (let dy = 0; dy < by; dy += 1) for (let dx = 0; dx < by; dx += 1) frame[(y + cy * by + dy) * w + from + cx * by + dx] = ink;
  }
}
const plain = (line) => line.replace(' · ', '   ').replace('°', ' DEGREES').replace(/\./g, ' POINT ');
/** A picture and its strip into a frame, each cell `by` dots, at (x, y). */
function put(frame, w, pixels, x, y, by, lines, held) {
  for (let py = 0; py < CH * by; py += 1) {
    const cy = Math.floor(py / by);
    const row = (y + py) * w + x;
    for (let px = 0; px < CW * by; px += 1) frame[row + px] = cy >= CH - FOOT ? BLACK : pixels[cy * CW + Math.floor(px / by)];
  }
  const top = y + (CH - FOOT) * by;
  words(frame, w, plain(lines.filter(Boolean).join('   ')), x + (CW * by) / 2, top + by, Math.round(by * 1.25), WHITE);
  const keys = [['T TURN', 't'], ['M LET MORE IN', 'm'], ['B YOUR MAP', 'b']];
  keys.forEach(([text, key], n) => words(frame, w, text, x + CW * by * (0.25 + 0.25 * n), top + by * 13, Math.max(1, Math.round(by * 0.75)), key === held ? GOLD : mix(BLACK, WHITE, 0.6)));
}

module.exports = { opt, CW, CH, B, BLOCK, blockLines, make, mix, put, BLACK, WHITE };
