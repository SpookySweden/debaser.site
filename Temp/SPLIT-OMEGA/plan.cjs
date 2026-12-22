/*
 * SPLIT OMEGA, the plan: which piece of starfieldplus/sim.ts goes to which file. Read by split.cjs.
 * NAMES: in the order the file has them, "from this name on, to that file": a name the plan has never heard of (a later
 * change of another lane's) goes with its neighbour above, and split.cjs says so.
 * STAGES: drawStars cut where one kind of drawing ends and the next begins; each is found by how its first statement starts.
 */
const NAMES = [
  ['num', 'state'], ['FLY_NEAREST', 'step-fly'], ['DUST_LIGHT_REACH', 'draw-dust'], ['universe', 'new-stars'],
  ['StarFeatures', 'state'], ['DRIVE_SEEN', 'step'], ['newStars', 'new-stars'], ['rushMode', 'state'], ['fly', 'step-fly'],
  ['sunTop', 'state'], ['nextFlyBy', 'step-fly'], ['LOOP', 'new-stars'], ['warpOf', 'state'], ['breathe', 'step'],
  ['worldClock', 'state'], ['easeNow', 'step'], ['PLANET_SPIN', 'state'], ['GROUND_DAY', 'step-ground'], ['simTime', 'state'],
  ['stepStars', 'step'], ['starsPress', 'hands-picks'], ['Visit', 'state'], ['TERRAIN_FLOOR', 'step-ground'],
  ['takeHeard', 'hear'], ['NEAR_GROUND', 'step-ground'], ['STRETCH_SUN', 'whereabouts'], ['Pose', 'state'], ['poseOf', 'whereabouts'],
  ['heartShare', 'framing'], ['GRAIN', 'framing'], ['aimAt', 'whereabouts'], ['AGE_COOL', 'new-stars'], ['FLIGHT_NEAR', 'flights'],
  ['actOn', 'keys'], ['visitStep', 'step-visit'], ['sunOver', 'step-ground'], ['flyBack', 'flights'], ['toUniverse', 'whereabouts'],
  ['holdAt', 'hands'], ['CLICK', 'hands-picks'], ['ruled', 'draw-bodies'], ['pickedInVisit', 'hands-picks'],
  ['DyeName', 'draw-marks'], ['wispsHeld', 'draw-gas'], ['glowOver', 'draw-marks'], ['companionsOf', 'draw-lists'],
  ['drawnBy', 'draw-lists'], ['ringSpan', 'draw-orbits'], ['grandLens', 'draw-holes'], ['at', 'draw-lists'],
  ['hiddenByFollowed', 'draw-lists'], ['sortDots', 'draw-added'], ['LOOSE_IN', 'whereabouts'], ['listDots', 'draw-added'],
  ['MOONS', 'whereabouts'], ['depthBehind', 'draw-lists'], ['SUN_TINT', 'draw-lists'], ['BLOOM_DOTS', 'draw-lists'],
  ['COVER_FROM', 'draw-bodies'], ['RUSH_FAR', 'draw-systems'], ['sunDiscOf', 'draw-bodies'], ['renderStars', 'sim'],
  ['afterglowHalf', 'draw-glow'], ['drawRing', 'draw-bodies'], ['holeDisc', 'draw-marks'], ['drawSparks', 'draw-added'],
  ['dottedRing', 'draw-marks'], ['flashWide', 'draw-added'], ['drawFlashes', 'draw-added'], ['NEBULA_DYES', 'draw-behind'], ['streakTo', 'draw-dust'],
  ['starfieldplusEngine', 'sim'],
];
/** One line at the head of each new file: what it is for (docs/omega-files.md has the same table). */
const HEADS = {
  state: "OMEGA's galaxy, the STATE: everything a sky keeps between frames (`StarState`), a visit to a system (`Visit`), and the few numbers every other piece reads.",
  'new-stars': 'OMEGA, A NEW SKY: makes a state (`newStars`), ages its suns, and loads and keeps which systems have been found.',
  whereabouts: 'OMEGA, WHERE THINGS ARE: the ruler, the gears and the galaxy camera; where a planet, a moon or a loose body stands in the picture.',
  framing: 'OMEGA, HOW NEAR THE CAMERA STANDS: the arrival distance of a system, a world, its moons or the heart, and how far the zoom goes either way.',
  flights: 'OMEGA, GOING SOMEWHERE: flying to a system, a planet or the heart, leaving, and coming back.',
  step: 'OMEGA, ONE STEP OF THE SKY: the clocks, and which of the pieces moves this frame (`stepStars`).',
  'step-fly': "OMEGA, RUSH AND THE DRIFT'S FLY-BYS: how the camera flies when nothing is followed.",
  'step-visit': 'OMEGA, THE CAMERA ON A VISIT: turning, zooming and following a system, a planet or the heart.',
  'step-ground': "OMEGA, THE CAMERA NEAR THE GROUND: the terrain's camera, its hand-over from the orbit's, and a world's day as you come down.",
  hear: 'OMEGA, WHAT IS HEARD: the readings SKY SOUND and SPACE SOUND are made from.',
  hands: 'OMEGA, HANDS ON THE SKY: taking hold of a body, throwing it, setting it on an orbit, and the POWERS.',
  'hands-picks': 'OMEGA, CLICKS AND THE WHEEL: what is under the pointer, what a click on it does, what a roll goes toward.',
  keys: 'OMEGA, THE KEYS: what each of the action buttons and keys does (`actOn`).',
  'draw-lists': "OMEGA's picture, WHAT IT KEEPS WHILE IT DRAWS: the list of bodies in view, the dots held back, the cells that can be picked.",
  'draw-marks': "OMEGA's picture, THE SMALL SHAPES: a dot, a far sun's disc, a lit disc, a dotted ring, a small black hole, and their dyes.",
  'draw-open': "OMEGA's picture, 1: the colours, the camera and the sizes every later part reads.",
  'draw-behind': "OMEGA's picture, 2, BEHIND EVERYTHING: the galaxy's own body, its jets, the far stars, the old nebulae, the moments.",
  'draw-holes': "OMEGA's picture, 3: which black holes are in view and bend the sky.",
  'draw-gas': "OMEGA's picture, 4: the great clouds, the near wisps, the novas in them, the heart's veils, an unlit galaxy's gas.",
  'draw-systems': "OMEGA's picture, 5, THE SUNS: each system in view, from a far cell to an open system: its spark, its glare, its halo, its place in the list of bodies.",
  'draw-worlds': "OMEGA's picture, 5a, THE WORLDS of one open system, put in the list of bodies.",
  'draw-orbits': "OMEGA's picture, 5b, THE DOTTED ORBITS: a world's, and the rails of its moons.",
  'draw-moons': "OMEGA's picture, 5c, THE MOONS of one world, their rails and their halo.",
  'draw-added': "OMEGA's picture, 6: what was added to the sky (loose bodies, holes, the crowd's dots), and its sparks and flashes.",
  'draw-bodies': "OMEGA's picture, 7, EVERY BODY, the farthest first: suns, worlds with their weather, rings, air and ground, the heart.",
  'draw-last': "OMEGA's picture, 8, OVER EVERYTHING: the bracket, the eye's exposure, the afterglow, the near dust, the bloom.",
  'draw-glow': "OMEGA's picture, THE AFTERGLOW: the last picture, dimmed, laid under this one.",
  'draw-dust': "OMEGA's picture, THE NEAR DUST and its streaks.",
};
/** drawStars in stages, each a function of its own: [file, function, how its first statement starts, a note, what drawStars calls the picture after it]. */
const STAGES = [
  ['draw-open', 'openFrame', 'const { w, h } = state;', 'The colours, the camera and the sizes of this picture.', 'open'],
  ['draw-behind', 'drawBehind', "const galaxy = num(values, 'galaxy')", 'What lies behind every system.', 'behind'],
  ['draw-holes', 'listHoles', 'const holesShown =', 'The holes in view, listed; and the lists of dots emptied for this picture.', 'holed'],
  ['draw-open', 'openSystems', 'const count = Math.min(state.systems.length', 'What the systems are drawn by: how many, which is visited, how near the ground.', 'ready'],
  ['draw-gas', 'drawGas', 'const shed = shedOf(', "The galaxy's gas, over its grains and under its systems.", 'gassed'],
  ['draw-systems', 'drawSystems', 'camera = realCamera;', 'Every system in view.', 'listed'],
  ['draw-added', 'addBodies', 'IN_FRAME.on = false;', 'What was added, and the holes, put in the list of bodies.', 'all'],
  ['draw-bodies', 'drawBodies', 'camera = realCamera;', 'The list of bodies, drawn the farthest first.', 'drawn'],
  ['draw-last', 'drawLast', 'if (sb.touched)', 'What goes over everything.', 'last'],
];
/** Pieces inside a stage: [file, function, how its first statement starts, how its last one starts, a note]. */
const INNER = [
  ['draw-worlds', 'drawWorlds', 'const planets = Math.min(most', 'for (let p = 0; p < planets;', "One open system's worlds."],
  ['draw-orbits', 'drawOrbit', 'const orbitOnScreen =', 'if (orbitsShown > 0 && orbitOnScreen > 3', "One world's dotted orbit."],
  ['draw-moons', 'drawRails', 'const out = state.features.omega ? moonsOut', 'if (BEACONS.on && moons && rad < 0.6', 'The rails round one world, and its moons as cells while it is too small for them.'],
  ['draw-moons', 'drawMoons', 'let moonNo = -1;', 'for (const moon of planet.moons)', "One world's moons, put in the list of bodies."],
];
module.exports = { NAMES, HEADS, STAGES, INNER };
