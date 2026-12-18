// scratch (TRUE BODIES G2): SUN gets its own switch: RATIOS.SUN stays 1 as shipped; `trueSun(on)` sets it to 52 (and back to 1). No sunNow.
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..', '..');
const swapIn = (file, pairs) => {
  let s = fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) { if (s.split(a).length !== 2) throw new Error(file + ' not exactly once: ' + a.slice(0, 80)); s = s.replace(a, b); }
  fs.writeFileSync(path.join(root, file), s);
};
swapIn('app/lib/backdrops/starfieldplus/stretch.ts', [[
`/**
 * G2: the SUN ruler as drawn now: its true value while the STARS gear is on (\`gearStars(true)\`), else \`RATIOS.SUN\` as it is (1 as
 * shipped: gear off, no picture moves). Every reader of the ruler reads this, not \`RATIOS.SUN\`, so the gear turns both on together.
 */
export const sunNow = (): number => (RATIOS.STARS > 1 ? Math.max(RATIOS.SUN, SUN_TRUE) : RATIOS.SUN);
`,
`/**
 * G2's own switch, apart from the STARS gear's (\`gearStars\`): \`RATIOS.SUN\` is 1 as shipped (the drawing as it was, with the gear on or off),
 * and \`trueSun(true)\` sets it to \`SUN_TRUE\`. Everything that reads the ruler (\`seen\`, \`stretched\`, the frame's spread \`starsOf\`) reads
 * \`RATIOS.SUN\`, so this one call turns them all on together. It is meant for the STARS gear on (the roll budget counts both).
 */
export function trueSun(on: boolean): void {
  RATIOS.SUN = on ? SUN_TRUE : 1;
}
`]]);
swapIn('app/lib/backdrops/starfieldplus/sim.ts', [
  ["import { RATIOS, seen, sunNow, type Ratios } from './stretch';", "import { RATIOS, seen, type Ratios } from './stretch';"],
  ["  const sun = sunNow();\n", "  const sun = RATIOS.SUN;\n"],
]);
swapIn('Temp/check-omega-true-bodies.cjs', [
  ["const { seen, sizeSeen, sunNow } = ST;", "const { seen, sizeSeen, trueSun } = ST;"],
  [`claim('FRAME: sunNow is the true SUN while the STARS gear is on, else RATIOS.SUN as it is (gear off: 1, no picture moves)', () => {
  const R0 = ST.RATIOS;
  const was = [R0.STARS, R0.SUN];
  try {
    R0.STARS = 1; R0.SUN = 1;
    assert.equal(sunNow(), 1, 'gear off, SUN 1: 1');
    R0.SUN = 7;
    assert.equal(sunNow(), 7, 'gear off keeps what RATIOS.SUN says');
    R0.STARS = 211; R0.SUN = 1;
    assert.equal(sunNow(), ST.SUN_TRUE, 'gear on: the true SUN');
    assert.equal(ST.SUN_TRUE, 52);
  } finally { [R0.STARS, R0.SUN] = was; }
});`,
`claim('FRAME: SUN has its own switch: 1 as shipped (dark, gear on or off), trueSun(true) makes it 52, trueSun(false) puts it back', () => {
  const R0 = ST.RATIOS;
  const was = R0.SUN;
  try {
    assert.equal(was, 1, 'RATIOS.SUN is 1 as shipped');
    assert.equal(ST.SUN_TRUE, 52);
    R0.STARS = 211; // (the STARS gear on does not turn SUN on)
    assert.equal(R0.SUN, 1, 'the STARS gear on leaves SUN at 1');
    trueSun(true);
    assert.equal(R0.SUN, 52, 'trueSun(true)');
    trueSun(false);
    assert.equal(R0.SUN, 1, 'trueSun(false)');
  } finally { R0.SUN = was; R0.STARS = 1; }
});`],
  ["{ name: 'sun-now-always-on', file: 'stretch', from: 'export const sunNow = (): number => (RATIOS.STARS > 1 ? Math.max(RATIOS.SUN, SUN_TRUE) : RATIOS.SUN);', to: 'export const sunNow = (): number => Math.max(RATIOS.SUN, SUN_TRUE);', expect: /FRAME: sunNow/, what: 'the true SUN on with the gear off' },",
   "{ name: 'sun-on-as-shipped', file: 'stretch', from: 'export const RATIOS: Ratios = { STARS: 1, SUN: 1, MOONS: 1 };', to: 'export const RATIOS: Ratios = { STARS: 1, SUN: 52, MOONS: 1 };', expect: /FRAME: SUN has its own switch/, what: 'SUN 52 as shipped (the live picture moving with no look first)' },"],
]);
