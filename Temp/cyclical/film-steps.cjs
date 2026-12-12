// The dive meter: on the web, "the frames round it" are the web's own pictures, the frames it was stepped on (OMEGA steps it
// every second frame), not every frame that changed (with the grey gone, a galaxy's twinkle changes the frames between).
const fs = require('fs');
const f = 'scripts/omega-dive-film.cjs';
let s = fs.readFileSync(f, 'utf8');
const crlf = s.includes('\r\n');
s = s.replace(/\r\n/g, '\n');
const pairs = [
  ['    rung: state.rung,\n', '    rung: state.rung,\n    // (Whether the web was stepped this frame: OMEGA steps it every second frame, outside a galaxy. Undefined on older trees.)\n    webStep: typeof state.odd === \'boolean\' ? state.rung !== \'galaxy\' && state.odd : undefined,\n'],
  [`    // (The galaxy drawn from its own sky on the web twinkles between the web's own pictures: not one of them.)
    if (r.changedCells > 0 && !(r.stand > 0 && r.changed < 0.01) && !r.first && !r.skipJump) pictures.push(k);`,
  `    // (The galaxy drawn from its own sky on the web twinkles between the web's own pictures: not one of them. On the web, its
    // pictures are the frames it was stepped on: with the grey gone a galaxy's twinkle changes a tenth of the few lit cells
    // between them, and those frames would make a roll's first picture look like a cut against the still ones.)
    const between = r.rung !== 'galaxy' && r.webStep === false;
    if (r.changedCells > 0 && !between && !(r.stand > 0 && r.changed < 0.01) && !r.first && !r.skipJump) pictures.push(k);`],
];
for (const [a, b] of pairs) {
  if (s.split(a).length !== 2) throw new Error('not once: ' + a.slice(0, 70));
  s = s.replace(a, () => b);
}
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
