/* SAME FOR ALL, the three depths: parts left out, by name (`depths.cjs --plants <name,...>`): what a part has to do with a difference is how much of it goes with the part.
 * (The twinkle, the shooting stars and the afterglow are knobs: `--values twinkle=0,moments=0,afterglow=0`.) */
module.exports.LEAVE = {
  // The view at rest over a world takes a quarter of its samples a picture.
  rest: [['starfieldplus/terrain/globe.ts', 'const rest = restStep(ts, seen, flowing, width, height, whose === ts);', 'const rest = null;']],
  // The clouds going evenly from one step of the weather to the next.
  flow: [['starfieldplus/terrain/globe.ts', '{ ...now, weather: flowOf(seen, now.weather, now.airClock ?? now.clock) } : now;', 'now : now;']],
};
