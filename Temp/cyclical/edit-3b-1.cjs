// Push 3b (coordinator-1206's ruling, 2026-12-07: "the stages are too faint"): the phase layer's ranges and curve widened.
// Young and burning brighter than the reader's own (a youth lift toward each knob's top that runs out by the end of burning),
// fading and spent ashy (suns, glow, far stars and the band down to a share of the reader's own, holes most of the way to the
// top, colours SKY so R3's cooled suns and dwarfs show in their heat), swallowed the end. FAR STARS, GALAXY and NEBULAE join.
const fs = require('node:fs');
const path = require('node:path');
const file = path.join(__dirname, '..', '..', 'app/lib/backdrops/cyclical/phase-layer.ts');
const raw = fs.readFileSync(file, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const swap = (from, to) => {
  const parts = s.split(from);
  if (parts.length !== 2) throw new Error(`expected 1 of: ${from.slice(0, 90)} (found ${parts.length - 1})`);
  s = parts.join(to);
};

swap(
  ` *   \`unlit\` is the DARK end (SPEC-starfield-3.md: dark-matter threads with no stars yet): systems at the knob's minimum, glow 0,
 *   holes at the knob's minimum, age undefined. \`young\` is the brightest (the reader's own values). From \`young\` on, BLACK HOLES
 *   (\`holes\`) rise through the stages, SYSTEMS (\`systems\`, living suns) and GLOW (\`glow\`) fall; \`swallowed\` is the
 *   hole-dominated end (holes at their top, systems and glow at their bottom).`,
  ` *   \`unlit\` is the DARK end (SPEC-starfield-3.md: dark-matter threads with no stars yet): systems at the knob's minimum, glow 0,
 *   holes at the knob's minimum, few far stars, no band, no nebulae, age undefined (OMEGA's veil, \`veil.ts\`, shows the cosmos's
 *   own web there). Push 3b (coordinator-1206, 2026-12-07: "the stages are too faint"): \`young\` is the BRIGHTEST, brighter
 *   than the reader's own: SYSTEMS, GLOW, FAR STARS, the GALAXY band and NEBULAE lifted toward their tops, holes fewer; the lift
 *   runs out by the end of \`burning\` (back to the reader's own). Through \`fading\` to \`spent\` it is ash: suns, glow, far
 *   stars and the band fall to a share of the reader's own (\`ASH\`), BLACK HOLES rise most of the way to their top, and
 *   COLOURS go to SKY so R3's cooled suns and its dwarfs show in their heat. \`swallowed\` is the hole-dominated end (holes at
 *   their top, systems and glow at their bottom, a few far stars). Every stage is monotone: holes never fall, the rest never rise.`,
);

swap(
  `/** Each knob's own range and step, copied from def.ts (BLACK HOLES 0..100 by 5, SYSTEMS 20..320 by 10, GLOW 0..100 by 5), with its default (the stand-in when the reader's own has none). */
export type Range = { min: number; max: number; step: number; dflt: number };
export const RANGES: Readonly<Record<'holes' | 'systems' | 'glow', Range>> = {
  holes: { min: 0, max: 100, step: 5, dflt: 50 },
  systems: { min: 20, max: 320, step: 10, dflt: 220 },
  glow: { min: 0, max: 100, step: 5, dflt: 50 },
};`,
  `/** Each knob's own range and step, copied from def.ts (BLACK HOLES 0..100 by 5, SYSTEMS 20..320 by 10, GLOW 0..100 by 5), with its default (the stand-in when the reader's own has none). */
export type Range = { min: number; max: number; step: number; dflt: number };
export const RANGES: Readonly<Record<'holes' | 'systems' | 'glow', Range>> = {
  holes: { min: 0, max: 100, step: 5, dflt: 50 },
  systems: { min: 20, max: 320, step: 10, dflt: 220 },
  glow: { min: 0, max: 100, step: 5, dflt: 50 },
};

/** Push 3b: the sky's knobs the layer moves too (def.ts: FAR STARS 0..1200 by 20, GALAXY 0..100 by 5, NEBULAE 0..100 by 5). */
export const KEY_STARS = 'stars';
export const KEY_BAND = 'galaxy';
export const KEY_NEBULAE = 'nebulae';
export const KEY_COLOURS = 'colours';
export const LOOK_RANGES: Readonly<Record<'stars' | 'galaxy' | 'nebulae', Range>> = {
  stars: { min: 0, max: 1200, step: 20, dflt: 360 },
  galaxy: { min: 0, max: 100, step: 5, dflt: 60 },
  nebulae: { min: 0, max: 100, step: 5, dflt: 0 },
};
type Knob = 'holes' | 'systems' | 'glow' | 'stars' | 'galaxy' | 'nebulae';
const ALL_RANGES: Readonly<Record<Knob, Range>> = { ...RANGES, ...LOOK_RANGES };

/** Where the youth lift (young and burning brighter than the reader's own) has run out, on the lit age line. */
export const LIFT_TO = 0.6;
/** How far the lift takes each knob toward its top, at a newborn young galaxy (far stars and nebulae short of it). */
export const LIFT: Readonly<Record<'systems' | 'glow' | 'stars' | 'galaxy' | 'nebulae', number>> = { systems: 1, glow: 1, stars: 0.8, galaxy: 1, nebulae: 0.6 };
/** What is left at SPENT, as a share of the way from the knob's minimum to the reader's own (the ash). */
export const ASH: Readonly<Record<'systems' | 'glow' | 'stars' | 'galaxy' | 'nebulae', number>> = { systems: 0.25, glow: 0.15, stars: 0.3, galaxy: 0.2, nebulae: 0 };
/** What is left when SWALLOWED (the same share), and in an UNLIT galaxy. */
export const END: Readonly<Record<'systems' | 'glow' | 'stars' | 'galaxy' | 'nebulae', number>> = { systems: 0, glow: 0, stars: 0.1, galaxy: 0, nebulae: 0 };
export const DARK: Readonly<Record<'stars' | 'galaxy' | 'nebulae', number>> = { stars: 0.2, galaxy: 0, nebulae: 0 };
/** A newborn galaxy's holes, as a share of the way from none to the reader's own; at SPENT they are this far to the top. */
export const YOUNG_HOLES = 0.5;
export const SPENT_HOLES = 0.9;`,
);

swap(
  `/** How far along the cycle the layer's look is: the lit stages 0..0.9 by age (young at 0 is the reader's own), swallowed 1. */
export const PROGRESS_LIT_FROM = 0;
export const PROGRESS_LIT_TO = 0.9;
`,
  '',
);

swap(
  `/**
 * 0..1 through the lit part of the cycle (young at age 0 = 0, the reader's own look; swallowed 1): monotone across the stages
 * even if a stage is given an age outside its own band. \`unlit\` is not on this line (it is the dark end, see phaseLayer).
 */
function progressOf(stage: Stage, age: number | undefined): number {
  if (stage === 'unlit') return 0;
  if (stage === 'swallowed') return 1;
  const [lo, hi] = BAND[stage];
  const a = age === undefined ? lo : Math.min(hi, Math.max(lo, age));
  return PROGRESS_LIT_FROM + (PROGRESS_LIT_TO - PROGRESS_LIT_FROM) * a;
}`,
  `/**
 * 0..1 along the lit part of the cycle (a newborn young galaxy 0, spent 1; swallowed past the end, 1): monotone across the
 * stages even if a stage is given an age outside its own band. \`unlit\` is not on this line (it is the dark end, see phaseLayer).
 */
function progressOf(stage: Stage, age: number | undefined): number {
  if (stage === 'unlit') return 0;
  if (stage === 'swallowed') return 1;
  const [lo, hi] = BAND[stage];
  const a = age === undefined ? lo : Math.min(hi, Math.max(lo, age));
  return a;
}`,
);

swap(
  `/** The reader's own value for a knob, clamped to the knob's range (the default if it is not a number). */
function ownOf(own: Record<string, unknown>, key: keyof typeof RANGES): number {
  const r = RANGES[key];`,
  `/** The reader's own value for a knob, clamped to the knob's range (the default if it is not a number). */
function ownOf(own: Record<string, unknown>, key: Knob): number {
  const r = ALL_RANGES[key];`,
);

swap(
  `/** \`from\` moved \`p\` of the way to \`to\`, held to the knob's step and range. */
function laid(key: keyof typeof RANGES, from: number, to: number, p: number): number {
  const r = RANGES[key];
  const x = from + (to - from) * p;
  const snapped = r.min + Math.round((x - r.min) / r.step) * r.step;
  return Math.min(r.max, Math.max(r.min, snapped));
}`,
  `/** \`x\` held to the knob's step and range. */
function laid(key: Knob, x: number): number {
  const r = ALL_RANGES[key];
  const snapped = r.min + Math.round((x - r.min) / r.step) * r.step;
  return Math.min(r.max, Math.max(r.min, snapped));
}`,
);

swap(
  `    values[KEY_GLOW] = RANGES.glow.min;
    return { values, age, stepped: at.pointB !== true };
  }
  const p = progressOf(at.stage, age);
  const h = ownOf(base, KEY_HOLES);
  const s = ownOf(base, KEY_SYSTEMS);
  const g = ownOf(base, KEY_GLOW);
  values[KEY_HOLES] = laid(KEY_HOLES, h, RANGES.holes.max, p);
  values[KEY_SYSTEMS] = laid(KEY_SYSTEMS, s, RANGES.systems.min, p);
  values[KEY_GLOW] = laid(KEY_GLOW, g, RANGES.glow.min, p);
  return { values, age, stepped: at.pointB !== true };`,
  `    values[KEY_GLOW] = RANGES.glow.min;
    for (const key of [KEY_STARS, KEY_BAND, KEY_NEBULAE] as const) values[key] = laid(key, ALL_RANGES[key].min + (ownOf(base, key) - ALL_RANGES[key].min) * DARK[key]);
    return { values, age, stepped: at.pointB !== true };
  }
  const swallowed = at.stage === 'swallowed';
  const q = progressOf(at.stage, age);
  // The youth lift (1 for a newborn, 0 from the end of burning) and the ash (0 until then, 1 at spent and swallowed).
  const lift = swallowed ? 0 : Math.max(0, 1 - q / LIFT_TO);
  const fall = swallowed ? 1 : q <= LIFT_TO ? 0 : (q - LIFT_TO) / (1 - LIFT_TO);
  for (const key of [KEY_SYSTEMS, KEY_GLOW, KEY_STARS, KEY_BAND, KEY_NEBULAE] as const) {
    const r = ALL_RANGES[key];
    const o = ownOf(base, key);
    const up = Math.max(o, r.min + (r.max - r.min) * LIFT[key]);
    const ash = r.min + (o - r.min) * (swallowed ? END[key] : ASH[key]);
    values[key] = laid(key, o + (up - o) * lift + (ash - o) * fall);
  }
  const h = ownOf(base, KEY_HOLES);
  const born = RANGES.holes.min + (h - RANGES.holes.min) * YOUNG_HOLES;
  values[KEY_HOLES] = swallowed ? RANGES.holes.max : laid(KEY_HOLES, q <= LIFT_TO ? born + (h - born) * (q / LIFT_TO) : h + (RANGES.holes.max - h) * SPENT_HOLES * fall);
  // Ash and the end in their heat: R3's cooled suns and dwarfs, drawn by how hot they burn.
  if (at.stage === 'fading' || at.stage === 'spent' || swallowed) values[KEY_COLOURS] = 'sky';
  return { values, age, stepped: at.pointB !== true };`,
);

fs.writeFileSync(file, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('edit-3b-1: ok');
