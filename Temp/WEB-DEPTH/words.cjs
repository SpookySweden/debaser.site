/* Large plain words in the site's cell letters at the foot of a picture (they have no full stop: a gap says it). */
'use strict';
const { lib } = require('../THE-VIEW/load.cjs'), { wordCells, wordWidth } = lib('cyclical/map-words.ts');
function captionOf(px, w, h, said, by = 2, ink = 0xffe9f4f7 >>> 0, left = false) { if (!said) return; const text = said.replace(/\. /g, '   ').replace(/\./g, ' POINT '), tw = wordWidth(text) + 4, x0 = left ? 6 : Math.round((w - tw * by) / 2), y0 = h - 12 * by; for (const c of wordCells(text, 2, 2, tw, 9)) for (let d = 0; d < by * by; d += 1) { const x = x0 + (c % tw) * by + (d % by), y = y0 + Math.floor(c / tw) * by + ((d / by) | 0); if (x >= 0 && x < w && y < h) px[y * w + x] = ink; } }
module.exports = { captionOf };
