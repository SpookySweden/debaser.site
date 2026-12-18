// scratch (TRUE BODIES G2): stretch.ts: the FRAME flag on Ratios, seen/sizeSeen honour it, SUN_TRUE and sunNow at the end of the file.
const fs = require('node:fs');
const path = require('node:path');
const file = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'stretch.ts');
let s = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const swap = (a, b) => { if (s.split(a).length !== 2) throw new Error('not exactly once: ' + a.slice(0, 80)); s = s.replace(a, b); };
swap(`  /** How much further out the moons are against their planet (18, giants 6). */
  MOONS: number;
};`, `  /** How much further out the moons are against their planet (18, giants 6). */
  MOONS: number;
  /**
   * G2: drawn in the system's own ruler (the frame, or the camera inside the system), where bodies keep today's sizes: the orbits and
   * moons are widened by their ramps and NOTHING divides by SUN (and STARS is 1 there). Absent or false: the galaxy's ruler, where the
   * whole system, sizes included, is divided by STARS x SUN.
   */
  FRAME?: boolean;
};`);
swap(`  const shrink = k.STARS * k.SUN;
  const ro =`, `  const shrink = k.FRAME === true ? k.STARS : k.STARS * k.SUN;
  const ro =`);
swap(`  return length / (k.STARS * k.SUN);`, `  return length / (k.FRAME === true ? k.STARS : k.STARS * k.SUN);`);
s += `
/** SCALE-STRETCH G2 THE TRUE SUN: the SUN ruler's true value (17.1: the orbits 52 times wider against the bodies; 18 rolls). */
export const SUN_TRUE = 52;
/**
 * G2: the SUN ruler as drawn now: its true value while the STARS gear is on (\`gearStars(true)\`), else \`RATIOS.SUN\` as it is (1 as
 * shipped: gear off, no picture moves). Every reader of the ruler reads this, not \`RATIOS.SUN\`, so the gear turns both on together.
 */
export const sunNow = (): number => (RATIOS.STARS > 1 ? Math.max(RATIOS.SUN, SUN_TRUE) : RATIOS.SUN);
`;
fs.writeFileSync(file, s);
