/* SAME FOR ALL, the three depths: parts left out, by name (`depths.cjs --plants <name,...>`): what a part has to do with a difference is how much of it goes with the part. */
module.exports.LEAVE = {
  // The view at rest over a world takes a quarter of its samples a picture.
  rest: [['starfieldplus/terrain/globe.ts', 'const rest = restStep(ts, seen, flowing, width, height, whose === ts);', 'const rest = null;']],
  // The clouds going evenly from one step of the weather to the next.
  flow: [['starfieldplus/terrain/globe.ts', '{ ...now, weather: flowOf(seen, now.weather, now.airClock ?? now.clock) } : now;', 'now : now;']],
  // The far stars' twinkle.
  twinkle: [['cyclical/dive.ts', 'function galaxyValues(state: OmegaState, values: Values): Values {', 'function galaxyValues(state: OmegaState, values: Values): Values { return { ...withTwinkle(state, values), twinkle: 0 }; }\nfunction withTwinkle(state: OmegaState, values: Values): Values {']],
  // Shooting stars, comets, flares.
  moments: [['starfieldplus/step.ts', "stepMoments(state.moments, num(values, 'moments') / 100,", 'stepMoments(state.moments, 0,']],
  // The afterglow.
  glow: [['starfieldplus/draw-glow.ts', 'const half = afterglowHalf(values) * part;', 'const half = 0;']],
};
