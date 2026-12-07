// Push 3: every STARFIELDPLUS call inside a galaxy takes the phase-laid values (galaxyValues), and the meters add the scale.
const fs = require('node:fs');
const path = require('node:path');
const file = path.join(__dirname, '..', '..', 'app/lib/backdrops/cyclical/dive.ts');
const crlf = fs.readFileSync(file, 'utf8').includes('\r\n');
let s = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const swap = (from, to, count = 1) => {
  const parts = s.split(from);
  if (parts.length - 1 !== count) throw new Error(`expected ${count} of: ${from} (found ${parts.length - 1})`);
  s = parts.join(to);
};
swap('  return visit.zoom >= zoomMost(galaxy, visit, values) * 0.999;', '  return visit.zoom >= zoomMost(galaxy, visit, galaxyValues(state, values)) * 0.999;');
swap('    state.galaxy = null;\n', '    state.galaxy = null;\n    state.phase = null;\n');
swap('starfieldplusEngine.render(galaxy, values, pixels, palette, env);', 'starfieldplusEngine.render(galaxy, galaxyValues(state, values), pixels, palette, env);', 2);
swap('  starfieldplusEngine.action?.(galaxy, action, values, env);', '  starfieldplusEngine.action?.(galaxy, action, galaxyValues(state, values), env);');
swap(
  'starfieldplusEngine.press?.(state.galaxy, x, y, values, env, move);',
  'starfieldplusEngine.press?.(state.galaxy, x, y, galaxyValues(state, values), env, move);',
);
swap(
  `  meters: (state, values, env): Reading[] =>
    state.galaxy !== null && state.rung === 'galaxy'
      ? (starfieldplusEngine.meters?.(state.galaxy, values, env) ?? [])
      : (cyclicalEngine.meters?.(state.cosmos, values, env) ?? []),`,
  `  meters: (state, values, env): Reading[] =>
    state.galaxy !== null && state.rung === 'galaxy'
      ? [...(starfieldplusEngine.meters?.(state.galaxy, galaxyValues(state, values), env) ?? []), ...galaxyReadings(state, values)]
      : [...(cyclicalEngine.meters?.(state.cosmos, values, env) ?? []), scaleReading(state)],`,
);
// The readings, before the engine.
swap(
  'export const omegaEngine: Engine<OmegaState> = {',
  `/** The \`scale\` reading (push 3): which of SCALES is in view, for the readout's title after the phase. */
function scaleReading(state: OmegaState): Reading {
  return { id: 'scale', label: 'SCALE', value: scaleOf(state), most: SCALES.length - 1 };
}

/**
 * Inside a galaxy (push 3): the scale, the dot's own stage (an index of fate.ts's STAGES) and the years since it lit, and the
 * galaxy's time rate (sim seconds a real second: TIME's speed on GALAXY_DAY_S, negative running BACKWARDS), for the readout's
 * words (\`fate.ts\` wordsOf, \`time-scale.ts\` scaleWords).
 */
function galaxyReadings(state: OmegaState, values: Values): Reading[] {
  const out: Reading[] = [scaleReading(state)];
  const phase = state.phase;
  if (phase !== null && phase !== undefined && state.seed !== HOME_SEED) {
    out.push({ id: 'galaxy-stage', label: 'STAGE', value: STAGES.indexOf(phase.place.stage), most: STAGES.length - 1 });
    out.push({ id: 'galaxy-age', label: 'AGE', value: phase.place.age, most: 1 });
    out.push({ id: 'galaxy-years', label: 'YEARS', value: phase.place.years, most: Infinity });
  }
  const speed = typeof values.time === 'number' ? values.time : 1;
  out.push({ id: 'galaxy-rate', label: 'RATE', value: (values.backwards === true ? -1 : 1) * speed * GALAXY_DAY_S, most: Infinity });
  return out;
}

export const omegaEngine: Engine<OmegaState> = {`,
);
fs.writeFileSync(file, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('edit-3-1: ok');
