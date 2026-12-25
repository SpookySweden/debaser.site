"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.STARFIELD_PLUS_DEF = exports.STARFIELD_PLUS_OLD_DEFAULTS = void 0;
exports.withMix = withMix;
const knobs_1 = require("../knobs");
/**
 * STARFIELDPLUS's knobs (SPEC-backgrounds.md, "STARFIELDPLUS"): a universe of star systems whose planets go round on real
 * orbits, the camera drifting slowly through it (Luke, 2026-11-29: "make it a universe with planets and systems that orbit").
 * A background of its own beside STARFIELD, which stays as it was (Luke, 2026-11-29: "make sure the new one is a separate starfield called starfieldplus").
 */
/**
 * STARFIELDPLUS as it came until R1201-34 (2026-12-02), frozen: the UNIVERSE look, the ground every other look is built on,
 * and what a setting saved before then is filled out from (`../store.ts`: a stored copy without the `_d: 2` stamp left out
 * every value that was one of these). Never changed again: change DEFAULTS instead.
 */
exports.STARFIELD_PLUS_OLD_DEFAULTS = {
    mode: 'drift',
    drift: 25,
    speed: 55,
    // STARFIELDPLUS-3 step 3: in RUSH the flight leans toward the systems ahead and passes beside them. 0: the old rush.
    flybys: 50,
    warp: 40,
    reverse: false,
    steer: false,
    spin: 0,
    time: 1,
    backwards: false,
    // STARFIELDPLUS-3 step 5: whatever moves glows on behind it. 10 (R1201-31, Luke, 2026-12-01: "lets do 10 percent default"; it was 30):
    // a half-life of 0.04 s, a bright tail about 0.07 s, a faint one a frame. 0: each drawing as it is, as before.
    afterglow: 10,
    press: 'look',
    pull: 50,
    systems: 220,
    planets: 7,
    moons: true,
    orbits: 45,
    // STARFIELDPLUS-3 step 2: black holes between the systems, the sky bent round every black hole. 0: the old sky.
    holes: 50,
    stars: 400,
    twinkle: 20,
    glow: 50,
    dust: 50,
    // STARFIELDPLUS-3 step 4: the near dust takes the colour of the sun it is near. 0: white dust, as before.
    dustlight: 50,
    nebulae: 35,
    galaxy: 60,
    moments: 50,
    music: 50,
    size: 2,
    cell: 3,
    colours: 'sky',
    // DESCENT push 3: a knob that came later, at the value that draws the sky as it was (off), so the UNIVERSE look and a copy
    // saved before R1201-34 still read back as themselves. No value above changes.
    manmade: false,
};
/**
 * STARFIELDPLUS as it comes since R1201-34 (Luke, 2026-12-02: the starting look for everyone, "The look only", "Everyone
 * once"; and to "Everyone's starting starfield (what first-time visitors see): which POP?": "(A) Bigger dots (Recommended)"):
 * the POP look on a 3 px grid. AFTERGLOW stays 10 (R1201-31).
 */
const DEFAULTS = {
    ...exports.STARFIELD_PLUS_OLD_DEFAULTS,
    drift: 76,
    spin: -40,
    time: 1,
    systems: 320,
    planets: 7,
    moons: true,
    orbits: 35,
    stars: 360,
    twinkle: 100,
    glow: 100,
    size: 5,
    cell: 3,
    colours: 'rainbow',
    dust: 0,
    nebulae: 0,
    // DESCENT push 3 (R1204-02; Luke, 2026-12-04: "One MAN-MADE switch (Recommended)"): every life-made thing, off by default.
    manmade: false,
};
const BASE = {
    id: 'starfieldplus',
    label: 'STARFIELDPLUS',
    // Five meters: on the settings window's title line as numbers only, and [ THEME ] atop the first column (R1201-10).
    numbersOnTitle: true,
    tabs: [
        { id: 'flight', label: 'FLIGHT' },
        { id: 'universe', label: 'UNIVERSE' },
        { id: 'sky', label: 'SKY' },
        { id: 'look', label: 'LOOK' },
        { id: 'find', label: 'FIND' },
        { id: 'powers', label: 'POWERS' },
    ],
    knobs: [
        {
            kind: 'choice',
            key: 'mode',
            tab: 'flight',
            label: 'MODE',
            tip: 'DRIFT SLOWLY ROUND THE UNIVERSE, OR RUSH ON THROUGH AN ENDLESS COSMOS',
            party: true,
            options: [
                { value: 'drift', label: 'DRIFT', tip: 'A SLOW LOOP THROUGH THE SYSTEMS, THEIR ORBITS OPENING UP AS YOU PASS' },
                { value: 'rush', label: 'RUSH', tip: 'FLY ON AND ON: SYSTEMS COME OUT OF THE DARK, SWELL AND PASS; SPEED BUILDS AND EASES' },
            ],
        },
        { kind: 'range', key: 'drift', tab: 'flight', label: 'DRIFT', tip: 'HOW FAST YOU DRIFT THROUGH THE UNIVERSE. PRESS THE EMPTY SKY FOR A WARP JUMP', min: 0, max: 100, step: 1, unit: '%', party: [5, 70] },
        { kind: 'range', key: 'spin', tab: 'flight', label: 'LOOK AROUND', tip: 'YOUR GAZE TURNS SLOWLY, ONE WAY OR THE OTHER, AS YOU DRIFT', min: -100, max: 100, step: 5, unit: '', signed: true, party: [-60, 60] },
        { kind: 'range', key: 'speed', tab: 'flight', label: 'RUSH SPEED', tip: 'HOW FAST YOU RUSH (RUSH ONLY). IT BUILDS UP AND EASES OFF, NEVER JUMPS', min: 0, max: 100, step: 1, unit: '%', party: [20, 100] },
        { kind: 'range', key: 'flybys', tab: 'flight', label: 'FLY-BYS', tip: 'IN RUSH THE FLIGHT LEANS TOWARD THE SYSTEMS AHEAD AND SWEEPS PAST BESIDE THEM, ONE AFTER ANOTHER. HOW HARD, SO HOW CLOSE AND HOW OFTEN. STEER WINS OVER IT. 0: STRAIGHT ON, AS BEFORE', min: 0, max: 100, step: 5, unit: '%', party: [20, 100] },
        { kind: 'range', key: 'warp', tab: 'flight', label: 'WARP', tip: 'HOW LONG THE STREAKS ARE WHEN YOU GO FAST', min: 0, max: 100, step: 5, unit: '%', party: [0, 90] },
        { kind: 'switch', key: 'reverse', tab: 'flight', label: 'REVERSE', tip: 'RUSH BACKWARDS: EVERYTHING FALLS AWAY INTO THE DISTANCE', party: 0.15 },
        { kind: 'switch', key: 'steer', tab: 'flight', label: 'STEER', tip: 'IN A RUSH, YOUR FLIGHT TURNS TOWARD YOUR POINTER', party: 0.2 },
        { kind: 'range', key: 'time', tab: 'flight', label: 'TIME', tip: 'EVERYTHING SLOWER OR FASTER: THE PLANETS ROUND THEIR SUNS, AND YOUR DRIFT', min: 0.25, max: 3, step: 0.25, unit: 'x', party: [0.5, 2.5] },
        { kind: 'switch', key: 'backwards', tab: 'flight', label: 'BACKWARDS', tip: 'TIME RUNS BACKWARDS: PLANETS GO BACK ROUND, WHAT YOU THREW FLIES BACK', party: 0.1 },
        { kind: 'range', key: 'afterglow', tab: 'flight', label: 'AFTERGLOW', tip: 'WHATEVER MOVES GLOWS ON BEHIND IT, LIKE AN OLD SCREEN: PLANETS LEAVE TAILS ON THEIR ORBITS, A DRAG SWEEPS THE STARS INTO ARCS. HOW LONG IT LASTS; HIGH, A LONG EXPOSURE. 0: NO GLOW, AS BEFORE', min: 0, max: 100, step: 5, unit: '%', party: [0, 80] },
        // POWERS (step 4; Luke: "the other interactions need to be massively reworked to be more fun powerful and meaningfully
        // interactive"): what a press on the bare desk does to the universe. LOOK is the default (R1130-41; Luke, 2026-11-30:
        // "make panning around and zooming on planets and following them the default mode"): a drag pans, a click follows, and
        // a body moves only on purpose, with SHIFT held or PRESS set to MOVE. MOVE was FLING (value 'fling'): a PRESS saved as
        // FLING is no longer an option, so it reads as LOOK, the new default, by design.
        {
            kind: 'choice',
            key: 'press',
            tab: 'powers',
            label: 'PRESS',
            tip: 'WHAT A PRESS ON THE BARE DESK DOES. WITH LOOK A DRAG PANS AND A CLICK FOLLOWS. HOLD SHIFT AND DRAG A SUN TO MOVE IT',
            party: false,
            options: [
                { value: 'look', label: 'LOOK', tip: 'DRAG TO PAN, WHEEL TO ZOOM ONTO WHAT YOU POINT AT, CLICK A SUN OR PLANET TO FOLLOW IT, CLICK THE EMPTY SKY FOR A WARP JUMP. HOLD SHIFT AND DRAG TO MOVE A SUN' },
                { value: 'move', label: 'MOVE', tip: 'GRAB A SUN, ITS PLANETS AND ALL, OR ANYTHING YOU ADDED, AND THROW IT (SHIFT DOES THIS IN ANY MODE). A PRESS WITHOUT A DRAG FLIES TO IT' },
                { value: 'sun', label: 'SUN', tip: 'A NEW SUN WHERE YOU PRESS. DRAG TO THROW IT' },
                { value: 'planet', label: 'PLANET', tip: 'A NEW PLANET. LET GO STILL AND IT GOES INTO ORBIT; DRAG TO THROW IT' },
                { value: 'hole', label: 'HOLE', tip: 'A BLACK HOLE: IT PULLS EVERYTHING IN AND SWALLOWS IT' },
                { value: 'well', label: 'WELL', tip: 'HOLD DOWN TO PULL EVERYTHING TOWARD YOUR POINTER' },
                { value: 'nova', label: 'NOVA', tip: 'THE SUN YOU PRESS BLOWS APART, THROWING ITS PLANETS OUT' },
            ],
        },
        { kind: 'range', key: 'pull', tab: 'powers', label: 'GRAVITY', tip: 'HOW HARD WHAT YOU ADD PULLS: BLACK HOLES AND THE WELL', min: 0, max: 100, step: 5, unit: '%', party: [20, 90] },
        { kind: 'range', key: 'systems', tab: 'universe', label: 'SYSTEMS', tip: 'HOW MANY STAR SYSTEMS THE UNIVERSE HAS. THE SAME UNIVERSE EVERY VISIT', min: 20, max: 320, step: 10, unit: '', party: [100, 320] },
        { kind: 'range', key: 'planets', tab: 'universe', label: 'PLANETS', tip: 'THE MOST PLANETS A SUN KEEPS', min: 1, max: 7, step: 1, unit: '', party: [3, 7] },
        { kind: 'switch', key: 'moons', tab: 'universe', label: 'MOONS', tip: 'MOONS ROUND THE BIGGER PLANETS', party: 0.85 },
        { kind: 'switch', key: 'manmade', tab: 'universe', label: 'MAN-MADE', tip: 'WHAT LIFE HAS BUILT: ON A VISIT, SATELLITES AND STATIONS ROUND THE WORLDS WITH AIR, EACH A LIGHT ON ITS FAINT RING; DOWN IN THE AIR, CROSSING LIGHTS WITH CONTRAILS ON THE WIND, GLINTS AND NOW AND THEN A MISSILE', party: 0 },
        { kind: 'range', key: 'orbits', tab: 'universe', label: 'ORBITS', tip: 'HOW CLEARLY EACH PLANET’S PATH IS DOTTED IN. 0 HIDES THEM', min: 0, max: 100, step: 5, unit: '%', party: [0, 90] },
        { kind: 'range', key: 'holes', tab: 'universe', label: 'BLACK HOLES', tip: 'BLACK HOLES OUT BETWEEN THE SYSTEMS, AND THE STARS BEHIND ANY BLACK HOLE BENT ROUND IT INTO RINGS AND ARCS. HOW MANY. 0: NONE, AND NOTHING BENDS', min: 0, max: 100, step: 5, unit: '%', party: [20, 100] },
        { kind: 'range', key: 'stars', tab: 'sky', label: 'FAR STARS', tip: 'HOW MANY FAINT STARS FILL THE SKY BEHIND', min: 0, max: 1200, step: 20, unit: '', party: [100, 1000] },
        { kind: 'range', key: 'twinkle', tab: 'sky', label: 'TWINKLE', tip: 'HOW MUCH EACH FAR STAR FLICKERS', min: 0, max: 100, step: 5, unit: '%' },
        { kind: 'range', key: 'glow', tab: 'sky', label: 'GLOW', tip: 'HOW FAR EACH SUN’S LIGHT SPREADS ROUND IT', min: 0, max: 100, step: 5, unit: '%', party: [0, 100] },
        { kind: 'range', key: 'dust', tab: 'sky', label: 'DUST', tip: 'SPECKS CLOSE BY THAT FLY PAST AS YOU MOVE: HOW MANY', min: 0, max: 100, step: 5, unit: '%', party: [0, 100] },
        { kind: 'range', key: 'dustlight', tab: 'sky', label: 'DUST LIGHT', tip: 'THE DUST NEAR A SUN TAKES ITS COLOUR AS YOU SWEEP PAST, BRIGHTER THE CLOSER: HOW STRONGLY AND HOW FAR OUT. 0: WHITE DUST, AS BEFORE', min: 0, max: 100, step: 5, unit: '%', party: [20, 100] },
        { kind: 'range', key: 'nebulae', tab: 'sky', label: 'NEBULAE', tip: 'GREAT FAINT CLOUDS OF COLOUR AMONG THE SYSTEMS: HOW THICK', min: 0, max: 100, step: 5, unit: '%', party: [0, 80] },
        // THE GALAXY (STARFIELDPLUS-2 step 1, 2026-11-30): the band round the sky, star colours, far galaxies. 0 is the sky as it was.
        { kind: 'range', key: 'galaxy', tab: 'sky', label: 'GALAXY', tip: 'THE GALAXY YOU ARE IN: A BAND OF STARS ROUND THE SKY, FAR GALAXIES, STARS IN THEIR COLOURS. 0 HIDES IT', min: 0, max: 100, step: 5, unit: '%', party: [20, 100] },
        { kind: 'range', key: 'moments', tab: 'sky', label: 'MOMENTS', tip: 'RARE THINGS IN THE SKY: A SHOOTING STAR, NOW AND THEN A SHOWER OF THEM, A COMET CROSSING SLOWLY, A FAR STAR FLARING UP. HOW OFTEN. 0: NEVER', min: 0, max: 100, step: 5, unit: '%', party: [40, 100] },
        { kind: 'range', key: 'size', tab: 'look', label: 'SIZE', tip: 'HOW BIG SUNS, PLANETS AND MOONS ARE DRAWN', min: 1, max: 5, step: 1, unit: '', party: [1, 4] },
        { kind: 'range', key: 'cell', tab: 'look', label: 'GRID', tip: 'HOW BIG ONE DOT IS ON THE SCREEN. CHANGING IT STARTS THE SKY AGAIN', min: 2, max: 8, step: 1, unit: 'px', party: [2, 5] },
        // The sky breathing with what plays (STARFIELDPLUS-2 step 6, 2026-11-30). 0, or nothing playing, is the sky as it was.
        { kind: 'range', key: 'music', tab: 'look', label: 'MUSIC', tip: 'THE SKY BREATHES WITH WHAT YOU PLAY: THE GLOW AND THE DRIFT RISE AND FALL WITH THE SONG’S LOUDNESS. NOTHING PLAYING, OR 0: THE SKY AS USUAL', min: 0, max: 100, step: 5, unit: '%', party: [30, 100] },
        {
            kind: 'choice',
            key: 'colours',
            tab: 'look',
            label: 'COLOURS',
            tip: 'WHAT COLOUR THE SUNS AND PLANETS ARE',
            party: true,
            options: [
                { value: 'sky', label: 'SKY', tip: 'SUNS BY HOW HOT THEY BURN, RED TO BLUE; PLANETS EACH THEIR OWN' },
                { value: 'white', label: 'WHITE', tip: 'ALL WHITE, AS THE OLD SCREENSAVER HAD THEM' },
                { value: 'dyes', label: 'DYES', tip: "THE SITE'S OWN" },
                { value: 'warm', label: 'WARM', tip: 'YELLOWS AND ORANGES' },
                { value: 'rainbow', label: 'RAINBOW', tip: 'EVERY COLOUR' },
            ],
        },
    ],
    widgets: [],
    // FIND (step 3; Luke: "allow also the ability to orbit systems and locate them"): fly to a system and go round it. There, a
    // drag on the bare desk turns the view, the wheel (or + and -) comes nearer or goes farther, the arrow keys turn it, a click
    // on a planet follows it, and ESC is WIDE. Out in the open a drag pans, and a click (or the wheel) on a sun or planet flies
    // to it (R1130-41).
    actions: [
        { id: 'nearest', tab: 'find', label: 'NEAREST', tip: 'FLY TO THE NEAREST SUN AND GO ROUND IT' },
        { id: 'next', tab: 'find', label: 'NEXT', tip: 'A TOUR: ON TO THE NEAREST SUN NOT YET SEEN' },
        { id: 'big', tab: 'find', label: 'A BIG ONE', tip: 'FLY TO THE NEAREST SUN WITH A FULL FAMILY OF PLANETS' },
        { id: 'unseen', tab: 'find', label: 'UNVISITED', tip: 'FLY TO THE NEAREST SUN YOU HAVE NEVER BEEN TO. THE SUNS YOU HAVE BEEN TO WEAR A FAINT DOTTED RING, REMEMBERED IN THIS BROWSER' },
        { id: 'follow', tab: 'find', label: 'FOLLOW', tip: 'RIDE ALONG WITH EACH PLANET IN TURN, THEN BACK TO THE SUN. OR CLICK ONE (OR ROLL THE WHEEL OVER IT) TO FOLLOW IT' },
        { id: 'wide', tab: 'find', label: 'WIDE', tip: 'LEAVE: BACK OUT TO THE OPEN SKY (ESC DOES IT TOO). DOWN IN A PLANET\'S AIR, IT CLIMBS BACK UP FIRST' },
        { id: 'forget', tab: 'find', label: 'FORGET ATLAS', tip: 'WIPE THE ATLAS OF SYSTEMS YOU HAVE VISITED, FROM THIS BROWSER: THE RINGS GO AND THE SKY IS AS IT WAS' },
        { id: 'photo', tab: 'look', label: 'PHOTO', tip: 'SAVE A PICTURE OF THE SKY AS IT IS NOW, WITHOUT THE WINDOWS, TO YOUR DOWNLOADS. NOTHING IS SENT ANYWHERE' },
        { id: 'nova', tab: 'powers', label: 'NOVA', tip: 'THE SUN YOU ARE AT, OR THE NEAREST AHEAD, BLOWS APART' },
        { id: 'hole', tab: 'powers', label: 'BLACK HOLE', tip: 'A BLACK HOLE BESIDE THE SYSTEM YOU ARE AT, OR AHEAD OF YOU' },
        { id: 'shower', tab: 'powers', label: 'SHOWER', tip: 'A DOZEN PLANETS THROWN IN ACROSS THE VIEW' },
        { id: 'clear', tab: 'powers', label: 'CLEAR', tip: 'PUT THE UNIVERSE BACK AS IT WAS' },
    ],
    defaults: DEFAULTS,
    looks: [],
    partyRests: [
        { key: 'spin', chance: 0.6 },
        { key: 'reverse', chance: 0.8 },
    ],
};
// The looks stay as they were before the starting look moved (R1201-34): built on the old defaults, not on POP.
const look = (changes) => (0, knobs_1.parseValues)(BASE, { ...exports.STARFIELD_PLUS_OLD_DEFAULTS, ...changes });
/**
 * COLOURS MIX, OMEGA's own (Luke, 2026-12-11: "also yes make colours mix the default"): its suns and planets as SKY has them,
 * everything else as RAINBOW. A galaxy's def given it (CYCLICAL OMEGA's, `cyclical/def.ts`); frozen STARFIELDPLUS's menu and PARTY
 * never have it.
 */
function withMix(def) {
    // TRUE (FOUR WAYS OF SEEING, Luke, 2026-12-22: "Yes, natural first (Recommended)"): what a camera would take, `../seeing/`. OMEGA comes in it.
    const natural = { value: 'true', label: 'TRUE', tip: 'WHAT A CAMERA TAKES IN A LONG EXPOSURE: RED IS HYDROGEN, BLACK IS DUST, SUNS BY THEIR HEAT' };
    const mix = { value: 'mix', label: 'MIX', tip: 'SUNS AND PLANETS AS SKY HAS THEM; EVERYTHING ELSE IN EVERY COLOUR' };
    return { ...def, knobs: def.knobs.map((knob) => (knob.kind === 'choice' && knob.key === 'colours' ? { ...knob, options: [natural, ...knob.options, mix] } : knob)) };
}
exports.STARFIELD_PLUS_DEF = {
    ...BASE,
    looks: [
        { id: 'universe', label: 'UNIVERSE', tip: 'THE UNIVERSE AS IT CAME BEFORE POP WAS EVERYONE’S START', values: exports.STARFIELD_PLUS_OLD_DEFAULTS },
        { id: 'crowded', label: 'CROWDED', tip: 'EVERY SYSTEM, BRIGHT ORBITS, A FASTER DRIFT', values: look({ systems: 320, orbits: 75, drift: 45, stars: 900, glow: 70 }) },
        { id: 'rush', label: 'RUSH', tip: 'FLYING ON THROUGH AN ENDLESS COSMOS, STREAKING', values: look({ mode: 'rush', speed: 70, warp: 55, dust: 70, nebulae: 45 }) },
        { id: 'quiet', label: 'QUIET', tip: 'A FEW WHITE SUNS, FAINT PATHS, SLOW TIME', values: look({ systems: 70, orbits: 15, drift: 10, time: 0.5, colours: 'white', glow: 25, twinkle: 40 }) },
        // Luke's own settings (2026-11-29, from a screenshot of his: "i like this preset so make it an option").
        {
            id: 'pop',
            label: 'POP',
            tip: 'BIG RAINBOW SUNS AND PLANETS, FULL GLOW AND TWINKLE, A FINE GRID, A QUICKER DRIFT LOOKING ROUND',
            values: look({ drift: 76, spin: -40, time: 1, systems: 320, planets: 7, moons: true, orbits: 35, stars: 360, twinkle: 100, glow: 100, size: 5, cell: 2, colours: 'rainbow', dust: 0, nebulae: 0 }),
        },
    ],
};
