import type { BackdropDef, Values } from '../knobs';
import { STARFIELD_PLUS_DEF, withMix } from '../starfieldplus/def';
import { RATIOS } from '../starfieldplus/stretch';
import { CYCLE_MINUTES } from './cycle';

/**
 * CYCLICAL OMEGA's knobs (SPEC-starfield-2.md, "Settings"). Push 2 has the ones the picture needs: the cycle's length (his
 * "About an hour"), the detail and the grid. Push 3 adds READOUT, the corner readout's switch (it is type on the page, not a
 * picture: CyclicalReadout.tsx). Push 4 adds PARALLEL, SPREAD and PBH SPREAD. SPEC-starfield-3's push 1 adds POINTER (what a
 * press on the calm background does) and the [ SANDBOX ] key (the time and the tools are yours: SandboxStrip.tsx); AUTO's
 * ladder lives in DETAIL's AUTO (sim.ts).
 */

const DEFAULTS: Values = {
  minutes: CYCLE_MINUTES.default,
  // ONE LOOK (Luke, 2026-12-12): one default, UNSEEN's, `OMEGA_DEFAULT` in cyclical/looks.ts (frozen, held equal by check-omega-looks).
  // DETAIL AUTO (D5, Luke, 2026-12-18: it steps down by itself when the frames run slow, and back up; ONE LOOK had made it HIGH,
  // which never steps). AUTO starts at HIGH, so a quick machine sees what HIGH draws.
  detail: 'auto',
  // GRID 4 for someone with nothing saved (Luke, 2026-12-11, via coordinator-1211: DOT SIZE comes at 4).
  cell: 4,
  // CROWD (OMEGA-STRUCTURE; Luke, 2026-12-11: "I'm sure we can accommodate for a fuller universe considering this").
  crowd: 60,
  // NEBULAE (OMEGA GRAND part 3; Luke, 2026-12-11: "the nebulae needs to feel fuller"): each galaxy's own clouds.
  nebulae: 60,
  // SKY (LIVING SKY part 9; Luke, 2026-12-11: "One SKY dial"): SPARSE 0 to RICH 100, 50 as designed.
  sky: 50,
  readout: 'on',
  // GALAXY MAP (Luke, 2026-12-26: "Off, with a key"): the names, roads and ruler over a galaxy come only where asked for.
  galaxymap: 'off',
  worlds: 'off',
  parallel: 'off',
  spread: 'spread',
  pbh: 'middle',
  pointer: 'friction',
  // SKY SOUND (R1205-18; Luke, 2026-12-05: "Build it, off by default (Recommended)"): silent unless turned up.
  skysound: 0,
  spacesound: 0,
  // COLOURS TRUE (Luke, 2026-12-22, "should OMEGA open in NATURAL": "Yes, natural first (Recommended)"; it came MIX from 2026-12-11 until
  // then): seen as a camera would (`../seeing/`). Any other COLOURS is the free colours there always were.
  colours: 'true',
};

const OWN: BackdropDef = {
  id: 'cyclical',
  label: 'CYCLICAL OMEGA',
  // Six meters: on the settings window's title line as numbers only, [ THEME ] atop the first column, as STARFIELDPLUS's.
  numbersOnTitle: true,
  tabs: [
    { id: 'cycle', label: 'CYCLE' },
    { id: 'look', label: 'LOOK' },
  ],
  knobs: [
    {
      kind: 'range',
      key: 'minutes',
      tab: 'cycle',
      label: 'CYCLE',
      tip: 'HOW LONG ONE WHOLE CYCLE TAKES, FROM THE VAULTS OPENING TO THE ZOOM INTO THE NEXT. ON THE REAL CLOCK, THE SAME FOR EVERYONE',
      min: CYCLE_MINUTES.least,
      max: CYCLE_MINUTES.most,
      step: 5,
      unit: ' MIN',
    },
    {
      kind: 'choice',
      key: 'parallel',
      tab: 'cycle',
      label: 'PARALLEL',
      tip: 'SIBLING UNIVERSES SIDE BY SIDE, EACH FROM A SEED RELATED TO THIS ONE. ONE REALM: NOW AND THEN EVERY BLACK HOLE, IN EVERY PANE, BRIGHTENS AT ONCE. A POSSIBILITY IN THE THEORY, NOT A CLAIM',
      options: [
        { value: 'off', label: 'OFF', tip: 'ONE UNIVERSE' },
        { value: '2', label: '2', tip: 'TWO UNIVERSES, SIDE BY SIDE' },
        { value: '3', label: '3', tip: 'THREE UNIVERSES, SIDE BY SIDE' },
        { value: '4', label: '4', tip: 'FOUR UNIVERSES, SIDE BY SIDE' },
      ],
    },
    {
      kind: 'choice',
      key: 'spread',
      tab: 'cycle',
      label: 'SPREAD',
      tip: 'WHERE IN THEIR CYCLES THE PARALLEL UNIVERSES ARE',
      options: [
        { value: 'spread', label: 'SPREAD', tip: 'EVENLY APART, SO NONE IS FIRST: PARALLEL AND CONCURRENT' },
        { value: 'step', label: 'IN STEP', tip: 'ALL AT THE SAME MOMENT, TO COMPARE THEM' },
      ],
    },
    {
      kind: 'choice',
      key: 'pbh',
      tab: 'cycle',
      label: 'OLD VAULTS',
      tip: "HOW MUCH THE LAST UNIVERSE'S VAULTS DIFFER IN SIZE",
      options: [
        { value: 'narrow', label: 'NARROW', tip: 'FEWER BLACK HOLES, A LATER, SMOOTHER WEB' },
        { value: 'middle', label: 'MIDDLE', tip: 'AS IT COMES' },
        { value: 'wide', label: 'WIDE', tip: 'MORE AND BIGGER BLACK HOLES, AN EARLIER, CLUMPIER WEB' },
      ],
    },
    {
      kind: 'choice',
      key: 'detail',
      tab: 'look',
      label: 'DETAIL',
      tip: 'HOW MANY DOTS THE UNIVERSE IS MADE OF',
      options: [
        { value: 'auto', label: 'AUTO', tip: 'AS MANY AS THIS COMPUTER DRAWS SMOOTHLY' },
        { value: 'high', label: 'HIGH', tip: 'ABOUT 120,000 DOTS' },
        { value: 'medium', label: 'MEDIUM', tip: 'ABOUT 60,000 DOTS' },
        { value: 'low', label: 'LOW', tip: 'ABOUT 30,000 DOTS' },
      ],
    },
    {
      kind: 'choice',
      key: 'readout',
      tab: 'look',
      label: 'READOUT',
      tip: 'THE WORDS IN THE BOTTOM-LEFT CORNER: THE CYCLE, ITS PHASE, ITS TIME, AND ENTROPY, POTENTIAL AND FRICTION AS BARS (IN ENTROPY’S, FULL: HIDDEN IN THE DARK; HOLLOW: ONLY SPENT)',
      options: [
        { value: 'on', label: 'ON', tip: 'THE CORNER NAMES THE PHASE' },
        { value: 'off', label: 'OFF', tip: 'THE SKY ALONE' },
      ],
    },
    {
      kind: 'choice',
      key: 'galaxymap',
      tab: 'look',
      label: 'GALAXY MAP',
      tip: 'REST OVER A GALAXY AND ITS NAMES, ROADS AND A RULER COME UP; A ROLL PUTS THEM OUT. SEEN IN NATURAL ONLY',
      options: [
        { value: 'off', label: 'OFF', tip: 'THE SKY ALONE, AS IT COMES' },
        { value: 'on', label: 'ON', tip: 'A GALAXY RESTED OVER SAYS WHAT IS IN IT' },
      ],
    },
    {
      kind: 'choice',
      key: 'worlds',
      tab: 'look',
      label: 'WORLDS',
      tip: 'AT A SUN, ITS WORLDS WEAR THEIR NUMERALS AND STAND IN A LIST AT THE LEFT: PRESS ONE TO GO THERE',
      options: [
        { value: 'off', label: 'OFF', tip: 'THE SKY ALONE, AS IT COMES' },
        { value: 'on', label: 'ON', tip: 'A SUN ONE IS AT LISTS ITS WORLDS' },
      ],
    },
    {
      kind: 'choice',
      key: 'pointer',
      tab: 'look',
      label: 'POINTER',
      tip: 'WHAT A PRESS ON THE BARE BACKGROUND DOES (A DRAG MOVES THE WHOLE UNIVERSE). YOURS ALONE, AND IT FADES BACK INTO THE SHARED TIMELINE IN A FEW MINUTES',
      options: [
        { value: 'friction', label: 'FRICTION', tip: 'PRESS AND HOLD TO MAKE THE MATTER UNDER THE POINTER BURN' },
        { value: 'hole', label: 'BLACK HOLE', tip: 'A PRESS DROPS A BLACK HOLE THAT GROWS LIKE THE OTHERS' },
        { value: 'ignore', label: 'IGNORE', tip: 'THE UNIVERSE IGNORES THE POINTER' },
      ],
    },
    { kind: 'range', key: 'cell', tab: 'look', label: 'GRID', tip: 'HOW BIG A SQUARE OF THE SKY IS ON THE SCREEN. 1: THE FINEST, BUT SLOW EVEN ON A STRONG COMPUTER', min: 1, max: 6, step: 1, unit: 'px', party: [2, 6] },
    { kind: 'range', key: 'crowd', tab: 'look', label: 'CROWD', tip: 'HOW FULL EACH SYSTEM IS OF SMALL BODIES AS YOU COME IN: BELTS, CLUMPS, RINGS AND COMETS, WHICH WHAT YOU THROW THROUGH THEM SCATTERS. 0: NONE', min: 0, max: 100, step: 5, unit: '%', party: [20, 100] },
    // THE SKY DIAL (LIVING SKY part 9; Luke, 2026-12-11: "One SKY dial"): how much sky there is, never where: the far stars' depth, the wisps, the clouds and the suns each deal their things once with a rank and this moves only the line on it (`starfieldplus/skydial.ts`). PARTY holds it at the middle.
    { kind: 'range', key: 'sky', tab: 'look', label: 'SKY', tip: 'HOW MUCH SKY THERE IS, FROM SPARSE (LEFT) TO RICH (RIGHT): FAR STARS, WISPS OF GAS, CLOUDS AND SUNS TOGETHER. IT NEVER MOVES ANYTHING, ONLY HOW MUCH SHOWS', min: 0, max: 100, step: 5, unit: '%', party: [50, 50] },
    // SKY SOUND (R1205-18, STARFIELD's, OMEGA only: STARFIELDPLUS is frozen): wind, storm and thunder down in a planet's air, from
    // its own weather (the galaxy states' `features.skySound`, dive.ts). 0 is silent; PARTY never turns it up.
    { kind: 'range', key: 'skysound', tab: 'look', label: 'SKY SOUND', tip: 'DOWN IN A PLANET’S AIR, ITS WIND, ITS STORMS AND THUNDER AFTER EACH FLASH, FROM ITS OWN WEATHER, AS LOUD AS THIS. SILENT IN SPACE (SEE SPACE SOUND) AND IN CALM AIR. 0: SILENT', min: 0, max: 100, step: 5, unit: '%', party: [0, 0] },
    // SPACE SOUND (LIVING SKY; Luke, 2026-12-13: "Separate knob, off (Recommended)"): space itself, from the gas where the camera is
    // (`starfieldplus/spacesound.ts`, `cyclical/placesound.ts`). 0 is silent and is how it comes; PARTY never turns it up.
    { kind: 'range', key: 'spacesound', tab: 'look', label: 'SPACE SOUND', tip: 'SPACE ITSELF, FROM THE GAS WHERE YOU ARE: A LOW WASH INSIDE A CLOUD, A FAINT HISS IN THE GAPS, A LITTLE SHIMMER WHERE OLD STARS CROWD, AS LOUD AS THIS. DOWN IN A PLANET’S AIR IT GOES QUIET. 0: SILENT', min: 0, max: 100, step: 5, unit: '%', party: [0, 0] },
  ],
  widgets: [],
  actions: [
    {
      id: 'sandbox',
      tab: 'look',
      label: 'SANDBOX',
      tip: 'THE TIME IS YOURS: PAUSE, SPEED UP TO A MILLION TIMES, DRAG ALONG THE CYCLE, WATCH A WHOLE CYCLE IN A MINUTE. THE WINDOWS STEP ASIDE; ESC OR [ LEAVE ] BRINGS THEM BACK AND GLIDES THE UNIVERSE BACK TO THE SHARED MOMENT',
    },
    {
      // WHOLE (Luke's name for it, 2026-12-22; SURVEY in the code: `survey.ts` SURVEY_ACTION spells the id the same; W on the page).
      id: 'survey',
      tab: 'look',
      label: 'WHOLE',
      tip: 'THE WHOLE UNIVERSE ON THE SCREEN AT ONCE, FROM WHEREVER YOU ARE. AGAIN (OR ESC): BACK EXACTLY WHERE YOU WERE. THE W KEY DOES IT TOO',
    },
    {
      // OMEGA-STRUCTURE part 8 (`structure.ts` TO_HEART spells the id the same): inside a galaxy, fly to a system beside its heart.
      id: 'toheart',
      tab: 'look',
      label: 'TO THE HEART',
      tip: 'IN A SPIRAL OR A GIANT GALAXY: FLY TO A SUN NEAREST ITS SUPERMASSIVE BLACK HOLE, THE HOLE IN VIEW. A DWARF HAS NO HEART, SO IT DOES NOTHING',
    },
  ],
  defaults: DEFAULTS,
  looks: [{ id: 'cycle', label: 'CYCLE', tip: 'ONE UNIVERSE, AN HOUR A CYCLE, AS IT COMES', values: DEFAULTS }],
};

/**
 * STARFIELDPLUS's knobs that are not in OMEGA's window: LIVING SKY (Luke, 2026-12-11: "nebula should be a variable controlled
 * by the surroundings, rather than a setting"), each as its part lands. NEBULAE: the clouds come from the place (part 2). A
 * value saved in a reader's settings is ignored, not deleted. (Before `CYCLICAL_DEF`: it is read making it.)
 */
export const BY_PLACE: readonly string[] = ['nebulae'];

/**
 * Push 2a (SPEC-starfield-3; Luke, 2026-12-06: "i want it to retain the planets and stars and the controls we have there too"):
 * OMEGA's window holds every STARFIELDPLUS knob and key beside its own, by import (STARFIELDPLUS's own def, never copied), under
 * one GRID, CYCLICAL's (the cosmos and the galaxy are drawn on the one grid). CYCLE first, then STARFIELDPLUS's tabs; LOOK is
 * shared, CYCLICAL's knobs first. They are OMEGA's own copies: a knob changed here leaves STARFIELDPLUS's as it is. A galaxy
 * reads them; the cosmos reads its own. PORTABLE: KNOBS. (Bar those the place now sets: `BY_PLACE`, above.)
 */
// (COLOURS MIX is OMEGA's alone: `withMix`.)
// G2: while trueSun is on OMEGA draws true size whatever SIZE says, so the knob is not offered (a dead control); plain STARFIELDPLUS keeps it.
const withoutSize = (def: BackdropDef): BackdropDef => (RATIOS.SUN === 1 ? def : { ...def, knobs: def.knobs.filter((knob) => knob.key !== 'size') });
export const CYCLICAL_DEF: BackdropDef = withoutSize(withGalaxy(OWN, withMix(STARFIELD_PLUS_DEF)));

function withGalaxy(own: BackdropDef, galaxy: BackdropDef): BackdropDef {
  const ours = new Set([...own.knobs.map((knob) => knob.key), ...BY_PLACE]);
  const theirs = galaxy.tabs.map((tab) => own.tabs.find((o) => o.id === tab.id) ?? tab);
  const defaults: Values = { ...galaxy.defaults, ...own.defaults };
  return {
    ...own,
    tabs: [...own.tabs.filter((tab) => !galaxy.tabs.some((g) => g.id === tab.id)), ...theirs],
    knobs: [...own.knobs, ...galaxy.knobs.filter((knob) => !ours.has(knob.key))],
    widgets: [...own.widgets, ...galaxy.widgets],
    actions: [...own.actions, ...galaxy.actions],
    defaults,
    looks: own.looks.map((look) => ({ ...look, values: { ...galaxy.defaults, ...look.values } })),
    ...(galaxy.partyRests === undefined ? {} : { partyRests: galaxy.partyRests }),
  };
}
