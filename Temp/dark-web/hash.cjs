// node hash.cjs: a fingerprint of nine frames, to see that a change of the code's shape changed no picture.
const { sky, D } = require('./kit.cjs');
const { createHash } = require('node:crypto');
D.DARK.look = 'layer';
console.log([[0.07, 1], [0.12, 0.8], [0.27, 0.48], [0.45, 0.36], [0.5, 1], [0.42, 2.6], [0.66, 0.4], [0.74, 0.55]].map(([f, z]) => { const s = sky({ f, cam: { x: 0.55, y: 0.2, z } }); s.draw(); return createHash('md5').update(Buffer.from(s.draw().buffer)).digest('hex').slice(0, 8); }).join(' '));
