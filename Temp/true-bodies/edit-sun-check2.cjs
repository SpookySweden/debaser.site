// scratch (TRUE BODIES G2): the dotted orbits claim made precise: the cells the orbit knob lights lie at the worlds' widened distances.
const fs = require('node:fs');
const file = require('node:path').join(__dirname, '..', 'check-omega-true-sun.cjs');
let s = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const swap = (a, b) => { if (s.split(a).length !== 2) throw new Error('not exactly once: ' + a.slice(0, 90)); s = s.replace(a, b); };
swap("const scene = (X, gear, sun, frame) => {", "const scene = (X, gear, sun, frame, values = V) => {");
swap("const engine = X.ST.starfieldplusEngine;\n    const state", "const engine = X.ST.starfieldplusEngine;\n    const V = values;\n    const state");
// (the arrive/step/render below use this V)
swap("const V = WM.K.parseValues(WM.D.STARFIELD_PLUS_DEF, {});", "const V = WM.K.parseValues(WM.D.STARFIELD_PLUS_DEF, {});\nconst V_NO_ORBITS = WM.K.parseValues(WM.D.STARFIELD_PLUS_DEF, { orbits: 0 });");
// replace the lenient dots test by the precise one
const from = s.indexOf("  // A dot within 2 cells of each world's centre");
const to = s.indexOf("});\n\nconsole.log(fails.length");
if (from < 0 || to < 0) throw new Error('claim 3 tail not found');
s = s.slice(0, from) + `  // The orbit knob's own cells (the picture with the knob at 0 taken off the one with it on) lie at the worlds' distances from the sun: the dotted
  // orbit of a nearly round world is a ring of dots at its widened radius (a band of 20 % for the eccentric ones).
  const bare = scene(WM, true, true, 'in', V_NO_ORBITS);
  const sun = S.sun;
  const rings = [];
  for (const { x, y, p } of S.picks) if (p.e < 0.2 && Math.hypot(x - sun[0], y - sun[1]) > 6) rings.push(Math.hypot(x - sun[0], y - sun[1]));
  assert.ok(rings.length >= 2, \`worlds to judge (\${rings.length})\`);
  const knob = [];
  for (let i = 0; i < S.pixels.length; i += 1) if (S.pixels[i] !== bare.pixels[i] && S.pixels[i] !== 0) knob.push([i % W, Math.floor(i / W)]);
  for (const ring of rings) {
    const band = Math.max(2, ring * 0.2);
    const on = knob.filter(([cx, cy]) => Math.abs(Math.hypot(cx - sun[0], cy - sun[1]) - ring) < band).length;
    assert.ok(on >= 8, \`a dotted orbit at \${ring.toFixed(0)} cells from the sun: \${on} dots in its band (of \${knob.length} the knob lights)\`);
  }
` + s.slice(to);
fs.writeFileSync(file, s);
