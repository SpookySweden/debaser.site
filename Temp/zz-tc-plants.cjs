// The true-colour check's TWO SUNS sampling, proved: the fixed check on the real code, then three plants that must turn it red.
const fs = require('fs');
const { execSync } = require('child_process');
const FILES = ['backdrops/cyclical/dive.ts', 'backdrops/cyclical/def.ts', 'backdrops/cyclical/edit-live.ts', 'backdrops/starfieldplus/def.ts', 'backdrops/knobs.ts', 'backdrops/engine.ts', 'ui/themes.ts'];
const tsc = (root, out) => execSync(`npx tsc ${FILES.map((f) => `${root}/${f}`).join(' ')} --outDir ${out} --rootDir ${root} --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict`, { stdio: 'inherit' });
const judge = (name, out) => {
  let text = '', code = 0;
  try { text = execSync('node Temp/check-cyclical-true-colour.cjs', { env: { ...process.env, ...(out ? { TRUE_COLOUR_OUT: out } : {}) }, encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'pipe'] }); }
  catch (e) { text = String(e.stdout) + String(e.stderr); code = e.status; }
  const lines = text.split('\n').filter((l) => / degrees: |turn more than|AssertionError \[|is its colour from afar|worlds are the kind|of another colour/.test(l) && !/^\s+\d+% of/.test(l));
  console.log(`== ${name}: exit ${code}`);
  for (const l of lines.slice(0, 10)) console.log('   ' + l.trim().slice(0, 220));
  return code;
};
const SIM = 'backdrops/starfieldplus/sim.ts';
const PLANTS = {
  // A paired sun's own colour changes with distance: green close up, its own far off.
  colour: [['      s.colour[drawn] = fade < 1 ? mix(black, centre, fade) : centre;\n      s.night[drawn] = mix(centre, white, 0.6);\n      s.ring[drawn] = -1;\n      s.which[drawn] = k;',
    '      const plantCol = pair !== null ? 0xff00ff00 : centre;\n      s.colour[drawn] = fade < 1 ? mix(black, plantCol, fade) : plantCol;\n      s.night[drawn] = mix(centre, white, 0.6);\n      s.ring[drawn] = -1;\n      s.which[drawn] = k;']],
  // Near: the companion's disc drawn right over the first sun (no offset), and recorded there.
  overNear: [['        placeOnOrbit(comp.orbit, simTime(state), TWO_AT);\n        const cp = stretched(', '        placeOnOrbit(comp.orbit, simTime(state), TWO_AT);\n        TWO_AT.x = TWO_AT.y = TWO_AT.z = 0;\n        const cp = stretched(']],
  // Far: the companion's colour written over the first sun's cell (farCell keeps the brighter, so a plant must overwrite), recorded beside it.
  overFar: [['            farCell(farCells, pixels, w, h, cx + dx, cy + dy, mix(farGround, sunColour(comp.heat, (comp.heat * 7.3) % 1, k), shine * share));', '            if (cx >= 0 && cx < w && cy >= 0 && cy < h) pixels[cy * w + cx] = mix(farGround, sunColour(comp.heat, (comp.heat * 7.3) % 1, k), shine * share);']],
};
const only = process.argv[2];
if (!only || only === 'clean') { tsc('app/lib', 'Temp/cyclical-true-colour-out'); judge('clean (real code)', null); }
for (const [name, swaps] of Object.entries(PLANTS)) {
  if (only && only !== name) continue;
  fs.rmSync('Temp/tc-plant-src', { recursive: true, force: true });
  fs.rmSync('Temp/tc-plant-out', { recursive: true, force: true });
  fs.cpSync('app/lib', 'Temp/tc-plant-src', { recursive: true });
  const f = `Temp/tc-plant-src/${SIM}`;
  let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  for (const [a, b] of swaps) { if (t.split(a).length !== 2) throw new Error(`plant ${name}: anchor`); t = t.replace(a, () => b); }
  fs.writeFileSync(f, t);
  tsc('Temp/tc-plant-src', 'Temp/tc-plant-out');
  judge(`plant ${name}`, require('path').resolve('Temp/tc-plant-out'));
}
