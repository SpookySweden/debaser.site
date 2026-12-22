/*
 * The block's stills on one sheet (`BLOCK/draw.cjs`).
 *   node Temp/omega-block-sheet.cjs --sheet Temp/shots/block-sheet.png [--f 0.45] [--n 424]
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { png } = require('./BLOCK/run.cjs');
const { BLACK, blockLines, CH, CW, make, mix, opt, put, WHITE } = require('./BLOCK/draw.cjs');

function sheet(file) {
  const run = make();
  const set = (angle, cuts, more = {}) => {
    const first = angle === 0 && cuts === 1;
    Object.assign(run.b, { angle, cuts, off: first ? 0 : 1, rings: true, spin: 0 }, more);
    return [run.shown(), first ? ['YOUR MAP', 'NOT TURNED'] : blockLines({ ...run.last, view: 'cut', angle, cuts })];
  };
  const stills = [
    set(0, 1),
    set(0.01, 1),
    set(15, 1),
    set(45, 1),
    set(45, 1, { rings: false }),
    set(90, 1),
    set(45, 2),
    set(45, 4),
    set(45, 8),
    set(45, 12),
  ];
  stills[1][1] = ['YOUR MAP', 'AS PLAIN POINTS'];
  stills[4][1] = ['TURNED 45°', 'HOLES NEAR IT HIDDEN'];
  const by = 2;
  const gap = 12;
  const [w, h] = [(CW * by + gap) * 2 - gap, (CH * by + gap) * Math.ceil(stills.length / 2) - gap];
  const frame = new Uint32Array(w * h).fill(mix(BLACK, WHITE, 0.25));
  stills.forEach(([pixels, lines], n) => put(frame, w, pixels, (n % 2) * (CW * by + gap), Math.floor(n / 2) * (CH * by + gap), by, lines, null));
  png(file, frame, w, h);
  console.log(`${file}: ${stills.length} stills, ${(fs.statSync(file).size / 1e6).toFixed(1)} MB`);
}

const file = opt('sheet', 'Temp/shots/block-sheet.png');
fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
sheet(file);
