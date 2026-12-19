// G1 gear-on red, check-cyclical-crowd-hookup claim 1 (95 cells of 819 dots): the crowd never said which system each dot is round
// (StarDots.system, G1), so with the star gulf on every dot was "a point of the galaxy" and was drawn STARS (211) times as far from the
// ruler's place (starfieldplus/sim.ts listDots), most of them off the screen. Each dot now names its system, so it moves with its sun.
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'crowd', 'hookup.ts');
const raw = fs.readFileSync(f, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const rep = (a, b) => {
  if (s.split(a).length !== 2) throw new Error(`no fit: ${a.slice(0, 80)}`);
  s = s.replace(a, () => b);
};
rep(
  'type Dots = StarDots & { x: Float64Array; y: Float64Array; z: Float64Array; tone: Float32Array; light: Float32Array };\nconst newDots = (room: number): Dots => ({ count: 0, x: new Float64Array(room), y: new Float64Array(room), z: new Float64Array(room), tone: new Float32Array(room), light: new Float32Array(room) });',
  '// (G1 THE STAR GULF: `system`, the system each dot is round, so with the gear on it moves with its sun.)\ntype Dots = StarDots & { x: Float64Array; y: Float64Array; z: Float64Array; tone: Float32Array; light: Float32Array; system: Int32Array };\nconst newDots = (room: number): Dots => ({ count: 0, x: new Float64Array(room), y: new Float64Array(room), z: new Float64Array(room), tone: new Float32Array(room), light: new Float32Array(room), system: new Int32Array(room) });',
);
rep(
  '  const dot = (x: number, y: number, z: number, tone: number, strength: number): void => {\n    dots.x[n] = x;',
  '  const dot = (x: number, y: number, z: number, tone: number, strength: number, k: number): void => {\n    dots.system[n] = k;\n    dots.x[n] = x;',
);
rep(
  'toneOf(k, seen.home, row), strength);',
  'toneOf(k, seen.home, row), strength, k);',
);
rep(
  'toneOf(light.key[i], home, light.row[i]), STRENGTH_LIGHT);',
  'toneOf(light.key[i], home, light.row[i]), STRENGTH_LIGHT, light.key[i]);',
);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
