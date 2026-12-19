// The dive meter (scripts/omega-dive-film.cjs) picked its galaxy and put the pointer on it with its own sum for where a web dot is
// drawn (the camera's middle, wrapped, times the scale), which the web has moved on from (red in the full run before G1, and with
// the gear on or off: "the web dot is 64.0 cells from the pointer (it is at 219,8, the pointer at 165,41)" at frame 1). It now asks
// the engine where it draws the dot (`S.dotAt`, as the FOLLOW rule itself reads it), so the pointer starts on the galaxy.
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', '..', '..', 'scripts', 'omega-dive-film.cjs');
const raw = fs.readFileSync(f, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const rep = (a, b) => {
  if (s.split(a).length !== 2) throw new Error(`no fit: ${a.slice(0, 80)}`);
  s = s.replace(a, () => b);
};
rep(
  '    const mid = S.cellToUniverse(view, W / 2, H / 2);\n    const x = nearOn(cosmos.rails.matterX[d] - mid.x, view.ws / view.s) * view.s + W / 2;\n    const y = nearOn(cosmos.rails.matterY[d] - mid.y, view.hs / view.s) * view.s + H / 2;\n',
  "    // Where the engine draws it (the FOLLOW rule's own reading), not a sum of the meter's: the web's drawing has moved on before.\n    const at = S.dotAt(cosmos, d, run.env);\n    if (at === null || !Number.isFinite(at.x) || !Number.isFinite(at.y)) continue;\n    const { x, y } = at;\n",
);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
