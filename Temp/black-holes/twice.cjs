// Two checks find a picture that is another the next time it is drawn, at one moment: where, and by what. node Temp/black-holes/twice.cjs red-glow | light-way
// (The check's own code, with what is asked put in after the line where it draws.)
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const which = process.argv[2];
const file = path.join(__dirname, '..', `check-omega-${which}.cjs`);
let text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const ask = (at) => `
  {
    const M = ${at}('cyclical/one-hole-map'), B = ${at}('cyclical/one-hole-bend');
    const count = (name, draw, W) => {
      const pics = Array.from({ length: 5 }, draw);
      const said = pics.slice(1).map((p, n) => {
        let d = 0, near = 0; const spots = [];
        p.forEach((c, i) => { if (c === pics[n][i]) return; d += 1; const [x, y] = [i % W, Math.floor(i / W)]; if (M.LAST.shown.some((o) => o.discs.some((q) => Math.hypot(x - q.x, y - q.y) < q.r * 6 + 6))) near += 1; if (spots.length < 4) spots.push(x + ',' + y + ':' + (pics[n][i] >>> 0).toString(16) + '>' + (c >>> 0).toString(16)); });
        return d + ' (' + near + ' by a hole) ' + spots.join(' ');
      });
      console.log('COST twice ' + name + ': ' + said.join(' | ') + ' | holes ' + M.LAST.shown.length + ', biggest ' + Math.max(0, ...M.LAST.shown.flatMap((o) => o.discs.map((q) => q.r))).toFixed(1));
    };
    globalThis.__count = count; globalThis.__M = M; globalThis.__B = B;
  }
`;
const swap = (a, b) => { if (text.split(a).length !== 2) throw new Error(`not there once: ${a}`); text = text.replace(a, () => b); };
if (which === 'red-glow') {
  swap('  look();\n  const withIt = look();\n', `  const withIt = null;
${ask('at')}
  if (process.argv[3] === 'plain') __B.FAST_BEND.on = false;
  if (process.argv[3] === 'web') at('cyclical/one-hole').ONE_HOLE.on = false;
  if (process.argv[3] === 'stamps') Object.assign(at('cyclical/stamps').STAMPS, { on: false });
  if (process.argv[3] === 'keep') cosmos.cycle.swallow.set(kept);
  __count('from the first ' + (process.argv[3] ?? ''), look, w);
  { const O = at('cyclical/one-hole').ONE_HOLE; O.on = false; __count('the old holes', look, w); O.on = true; }
  cosmos.cycle.swallow.set(kept); __count('no swallow put off', look, w);
  { const was = DARK.look; DARK.look = wasLook; __count('the look of now', look, w); DARK.look = was; }
  process.exit(0);
`);
} else {
  swap("  claim(3, marks(state, newEnv()).all === 0, `minute ${minute}: the whole web, with ${lit.length} lit: no line`);\n", `
${ask('mod')}
  {
    const env = newEnv();
    const draw = () => { const px = new Uint32Array(w * h); engine.render(state, VALUES, px, PALETTE, env); return px; };
    __count('minute ' + minute, draw, w);
    __M.TINY.on = false; __count('minute ' + minute + ', no tiny steps', draw, w); __M.TINY.on = true;
  }
  continue;
`);
  swap('// 4. Before any is lit.', 'process.exit(0);\n// 4. Before any is lit.');
}
const mod = new Module(file, null);
mod.filename = file;
mod.paths = Module._nodeModulePaths(path.dirname(file));
mod._compile(text, file);

