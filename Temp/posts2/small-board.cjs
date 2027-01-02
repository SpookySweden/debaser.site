/* Three small galaxies, five stills each, before over after: node Temp/posts2/small-board.cjs <out.png> <folder of stills>... (before, after, before, after...) */
'use strict';
const sharp = require('sharp'), [out, ...dirs] = process.argv.slice(2), at = ['02', '08', '15', '20', '25'], w = 600, h = 323, g = 6;
(async () => { const parts = []; for (const [y, d] of dirs.entries()) for (const [x, n] of at.entries()) parts.push({ input: `${d}/${n}.png`, left: x * (w + g), top: y * (h + g) + Math.floor(y / 2) * 18 }); await sharp({ create: { width: at.length * (w + g) - g, height: dirs.length * (h + g) + (dirs.length / 2 - 1) * 18 - g, channels: 3, background: '#554' } }).composite(parts).png().toFile(out); })();
