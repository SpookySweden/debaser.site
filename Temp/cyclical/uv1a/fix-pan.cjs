// UV1a: the pan is remembered per picture drawn into (renderNeighbours draws the web behind a visit through drawMatter too), and the
// stamped dots are listed for the check (allocation-free after the first frames).
const fs = require('fs');
const f = require('path').join(__dirname, '..', '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'sim.ts');
const raw = fs.readFileSync(f, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 80)); s = s.replace(a, () => b); };
rep("/** Where the web stood last frame (UV1a: a fast pan draws plain ovals). */\nconst LAST_PAN = { s: NaN, ox: 0, oy: 0 };\n",
  "/** Where the web stood last frame in each picture drawn into (UV1a: a fast pan draws plain ovals). */\nconst LAST_PAN = new WeakMap<Uint32Array, { s: number; ox: number; oy: number }>();\n");
rep("  crowd.moving = s === LAST_PAN.s && Math.max(Math.abs(ox - LAST_PAN.ox), Math.abs(oy - LAST_PAN.oy)) >= STAMP_LOOK.pan;\n  LAST_PAN.s = s;\n  LAST_PAN.ox = ox;\n  LAST_PAN.oy = oy;\n",
  "  const pan = LAST_PAN.get(pixels) ?? { s: NaN, ox: 0, oy: 0 };\n  crowd.moving = s === pan.s && Math.max(Math.abs(ox - pan.ox), Math.abs(oy - pan.oy)) >= STAMP_LOOK.pan;\n  pan.s = s;\n  pan.ox = ox;\n  pan.oy = oy;\n  LAST_PAN.set(pixels, pan);\n");
rep("  /** UV1a: how many galaxies were stamped this frame. */\n  stamped?: number;\n",
  "  /** UV1a: how many galaxies were stamped this frame, and their dots (the first `stamped`). */\n  stamped?: number;\n  stampedDots?: number[];\n");
rep("        c.stamped += 1;\n",
  "        (c.stampedDots ??= [])[c.stamped] = c.dot[j];\n        c.stamped += 1;\n");
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
