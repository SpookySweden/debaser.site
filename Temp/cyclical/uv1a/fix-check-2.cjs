// The core cells, read: in BASE too they show the galaxy's ink, not the core colour (something drawn after the crowd lays its dot
// over the core). So the claim is the core is BASE's, cell for cell, as the halo is.
const fs = require('fs');
const f = require('path').join(__dirname, '..', '..', 'check-cyclical-uv1a.cjs');
let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 70)); s = s.replace(a, () => b); };
rep("        if (p !== coreColour && p !== 0xffffff) coreWrong += 1;\n", "        if (p !== rgbOf(v.b, i)) coreWrong += 1;\n");
rep("  ok(kind === 0 || (core > 0 && coreWrong === 0), `2. its core is the core's colour (${coreWrong} of ${core} not)`);",
  "  ok(kind === 0 || (core > 0 && coreWrong === 0), `2. and its core is the oval's own, cell for cell (${coreWrong} of ${core} apart)`);");
rep("core ${core} (${coreWrong} not the core's)`", "core ${core} (${coreWrong} apart)`");
rep(" *      in some galaxy's reach; round a lone stamped galaxy its halo is the oval's own (cell for cell) and its core is the core's colour;",
  " *      in some galaxy's reach; round a lone stamped galaxy its halo and its core are the oval's own (cell for cell);");
fs.writeFileSync(f, s);
console.log('ok');
