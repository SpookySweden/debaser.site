// scratch (TRUE BODIES G2 step A): sim.ts `stretched` (mine): the SUN ruler and the sun's own radius. Gear off: the very code as before.
const fs = require('node:fs');
const path = require('node:path');
const file = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'sim.ts');
let s = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const swap = (a, b) => { if (s.split(a).length !== 2) throw new Error('not exactly once: ' + a.slice(0, 80)); s = s.replace(a, b); };
swap("import { RATIOS, seen, type Ratios } from './stretch';", "import { RATIOS, seen, sunNow, type Ratios } from './stretch';");
swap(`  STRETCH_SUN.radius = system.radius * size;
  // (A planet's own place`, `  // G2: the sun's own radius as it is drawn (grown by what it swallowed, a dwarf's small one: \`sunRadiusOf\`, as its disc), the ramp's 2 sun
  // radii counted from there. SUN as shipped is 1, where the radius moves nothing and the made one is kept (no cost, no change).
  const sun = sunNow();
  STRETCH_SUN.radius = sun === 1 ? system.radius * size : sunRadiusOf(state.sb, system, systemIndex(state, system)) * size;
  // (A planet's own place`);
swap(`  STRETCH_RATIOS.STARS = IN_FRAME.on ? 1 : shrinkOf(state);
  STRETCH_RATIOS.SUN = RATIOS.SUN;
  STRETCH_RATIOS.MOONS = RATIOS.MOONS;`, `  // G2: in the system's own ruler (the frame, or the camera inside the system) bodies keep today's sizes, so with SUN on nothing divides
  // by it there (\`FRAME\`); in the galaxy's ruler the whole system is divided by STARS x SUN. SUN 1: as it was.
  const frame = IN_FRAME.on || (sun !== 1 && shrinkOf(state) === 1);
  STRETCH_RATIOS.STARS = frame ? 1 : shrinkOf(state);
  STRETCH_RATIOS.SUN = sun;
  STRETCH_RATIOS.MOONS = RATIOS.MOONS;
  STRETCH_RATIOS.FRAME = frame && sun !== 1;`);
swap(`/** Whose hang STRETCH_HANG holds. */`, `/** G2: a system's number, kept for the run of calls that ask about one system (\`stretched\` asks for every planet and moon in a row). */
const SYSTEM_AT = { system: null as StarSystem | null, k: -1 };
function systemIndex(state: StarState, system: StarSystem): number {
  if (SYSTEM_AT.system !== system || state.systems[SYSTEM_AT.k] !== system) {
    SYSTEM_AT.system = system;
    SYSTEM_AT.k = state.systems.indexOf(system);
  }
  return SYSTEM_AT.k;
}
/** Whose hang STRETCH_HANG holds. */`);
fs.writeFileSync(file, s);
