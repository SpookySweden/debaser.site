// The core is drawn over the stamp "two tones above what is behind it": each core cell is the core's colour or white (behind it is
// now the stamp, not the oval, so which of the two can differ from BASE), the heart cell aside.
const fs = require('fs');
const f = require('path').join(__dirname, '..', '..', 'check-cyclical-uv1a.cjs');
let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 70)); s = s.replace(a, () => b); };
rep("        if (p !== rgbOf(v.b, i)) coreWrong += 1;\n", "        const heart = (trait & 4) !== 0 && x === Math.floor(c.x[j]) && y === Math.floor(c.y[j]);\n        if (!heart && p !== coreColour && p !== 0xffffff) coreWrong += 1;\n");
rep("`2. and its core is the oval's own, cell for cell (${coreWrong} of ${core} apart)`", "`2. and its core is the core's colour or white, drawn over the stamp (${coreWrong} of ${core} neither)`");
rep("core ${core} (${coreWrong} apart)`", "core ${core} (${coreWrong} neither the core's colour nor white)`");
rep(" *      in some galaxy's reach; round a lone stamped galaxy its halo and its core are the oval's own (cell for cell);", " *      in some galaxy's reach; round a lone stamped galaxy its halo is the oval's own (cell for cell) and its core the core's colour\n *      or white (two tones above the stamp behind it);");
fs.writeFileSync(f, s);
console.log('ok');
