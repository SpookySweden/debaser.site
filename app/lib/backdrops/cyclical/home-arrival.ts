import { greenAt, habitability, HABIT, LIFE_YEARS, lifeAt, type WorldFacts } from '../../life/where';
import { UNIVERSE_SEED } from '../starfieldplus/universe';
import { ACTS, actAt, ageAt, ageWords, fOfYears, measuresAt, NO_MEASURE, NO_SCALE } from './cosmology';
import { dye, mix, type Palette } from '../engine';
import { FACE, LETTER, wordCells, wordWidth } from './map-words';
import { heartWords, KIND_IDS } from './places';

/**
 * HOME ARRIVAL (LIFE-LAYER.md §15, card 1b; Luke, 2026-12-12: "inside of your home galaxy, before you start, you are given a
 * description of your home galaxy, and a visual representation on a scale you can slide to show how it will look according to
 * the seed and the timeline"). The pure part: the description's lines, the TIMELINE scale's marks and words, which worlds
 * breathe (the guide's lean), the hover line about one world, the name's rule, and where the name's label sits.
 *
 * Every figure comes from the sky: the description is built from OMEGA's quiet readings by id (as `readout.ts`'s lines are),
 * and a line missing a reading it needs is left out, never guessed. Each line says which function gave it (`from`), so its
 * check can trace it. Pure: no clock, no Math.random.
 */

/** A reading by id, as the meters carry it. */
export type HomeReading = { id: string; value: number };

/** One line of the description, and the function its figure came from. */
export type HomeLine = { text: string; from: string };

/**
 * The quiet readings the sky publishes inside HOME (dive.ts), beside `kind` and `heart-suns` (readout.ts's):
 *   home        1 while the galaxy in view is HOME
 *   home-arms   its spiral's arms (`layout.ts`'s armsOf); 0 for a galaxy with none
 *   home-suns   the suns charted (its systems that show)
 *   heart-grown its heart's share of what it will be, 0 to 1 (`cosmology.ts`'s heartShareAt; not sent yet: no GROWING/GROWN)
 *   visit-system, visit-planet  the world flown to (PLANET scale), -1 for none: the one MAKE THIS HOME? offers
 */
export const HOME_READINGS = { home: 'home', arms: 'home-arms', suns: 'home-suns', grown: 'heart-grown', system: 'visit-system', planet: 'visit-planet' } as const;

/** HOME's seed, shown and never slid (Q16, Luke 2026-12-12: "the slider moves the timeline only, and the seed is shown"). */
export const SEED_LINE = `SEED ${UNIVERSE_SEED} · THE SAME HOME EVERY UNIVERSE`;

/** What the description says while a part it would read is not built yet (LIFE-LAYER.md §15.2: "never inventing a figure"). */
export const COMING = { lines: 'THE LINES THAT CAME THROUGH: COMING' } as const;

const KIND_WORDS = ['DWARF', 'SPIRAL', 'GIANT'] as const;

function reading(meters: readonly HomeReading[], id: string): number | null {
  const value = meters.find((meter) => meter.id === id)?.value;
  return value === undefined || !Number.isFinite(value) ? null : value;
}

/** The world flown to (a planet at PLANET scale), or null. */
export function visitedWorld(meters: readonly HomeReading[]): { system: number; planet: number } | null {
  const system = reading(meters, HOME_READINGS.system);
  const planet = reading(meters, HOME_READINGS.planet);
  return system === null || planet === null || system < 0 || planet < 0 ? null : { system: Math.round(system), planet: Math.round(planet) };
}

/** Whether the galaxy in view is HOME (its reading). */
export const inHome = (meters: readonly HomeReading[]): boolean => (reading(meters, HOME_READINGS.home) ?? 0) > 0;

/** How far in moment `f` is: `300.2 MILLION YEARS IN`; `AGE —` while there is no age to give, `NO SCALE` where the corner says it. */
function inWords(f: number): string {
  const { age, noScale } = measuresAt(f);
  return noScale ? NO_SCALE : age ? `${ageAt(f)} IN` : `AGE ${NO_MEASURE}`;
}

/** The words for a moment of the cycle: its act and its age, `COSMIC DAWN · 300.2 MILLION YEARS IN`. */
export function momentWords(f: number): string {
  return `${actAt(f).name} · ${inWords(f)}`;
}

/** The act at moment `f`, for the scale's line under it (`NOW · COSMIC DAWN`, `PREVIEW · ... IN · EVENT HORIZON`). */
export const actWord = (f: number): string => actAt(f).name;

/**
 * The description, bottom left, in the readout's voice (LIFE-LAYER.md §15.1 step 1), at moment `f` of the cycle. Only lines
 * whose readings have come.
 */
export function homeLines(meters: readonly HomeReading[], f: number): HomeLine[] {
  const lines: HomeLine[] = [];
  const kind = reading(meters, 'kind');
  const arms = reading(meters, HOME_READINGS.arms);
  const suns = reading(meters, HOME_READINGS.suns);
  const kindWord = kind === null ? null : (KIND_WORDS[kind] ?? null);
  if (kindWord !== null && suns !== null) {
    const shape = arms !== null && arms > 0 ? `A ${kindWord} OF ${Math.round(arms)} ${Math.round(arms) === 1 ? 'ARM' : 'ARMS'}` : `A ${kindWord}`;
    lines.push({ text: `HOME · ${shape} · ${Math.round(suns).toLocaleString('en-US')} SUNS CHARTED`, from: 'armsOf, systems' });
  }
  const heart = reading(meters, 'heart-suns');
  const grown = reading(meters, HOME_READINGS.grown);
  if (heart !== null && heart > 0) {
    lines.push({ text: `ITS HEART: ${heartWords(heart)}${grown === null ? '' : grown < 1 ? ', GROWING' : ', GROWN'}`, from: 'heartWords, heartShareAt' });
  }
  lines.push({ text: `NOW: ${momentWords(f)}`, from: 'actAt, ageAt' });
  lines.push({ text: COMING.lines, from: 'coming' });
  return lines;
}

/** Kinds by name, for the checks (`KIND_IDS`, places.ts, in the order of `kind`'s reading). */
export const KIND_ORDER = KIND_IDS;

/* ------------------------------------------------------------------ the TIMELINE scale */

/** A mark on the scale: where (0 to 1, the cycle's own `f`) and its word. */
export type Mark = { f: number; word: string };

/**
 * The scale's marks (LIFE-LAYER.md §15.1 step 2): the cycle's acts (`cosmology.ts`) and the life layer's ages (`life/where.ts`):
 * PROTO-LIFE, THE IGNITION and THE GREENING, at the moments their years fall in. In order.
 */
export function timelineMarks(): Mark[] {
  const marks: Mark[] = ACTS.map((act) => ({ f: act.from, word: act.name }));
  marks.push({ f: fOfYears(LIFE_YEARS.protoFrom), word: 'PROTO-LIFE' });
  marks.push({ f: fOfYears(LIFE_YEARS.igniteFrom), word: 'THE IGNITION' });
  marks.push({ f: fOfYears(LIFE_YEARS.greenFrom), word: 'THE GREENING' });
  return marks.sort((a, b) => a.f - b.f);
}

/** Closer than this (a share of the cycle) to the live moment, the scale is at NOW. */
export const AT_NOW = 0.0005;

/** The words over the sky while the scale shows another moment (`PREVIEW · 41.0 BILLION YEARS IN`); null at the live one. */
export function previewLine(f: number, liveF: number): string | null {
  return Math.abs(f - liveF) < AT_NOW ? null : `PREVIEW · ${inWords(f)}`;
}

/** The scale's place (0 to 1, left to right) as the cycle's `f`, kept inside it. */
export const fOfScale = (u: number): number => Math.min(1, Math.max(0, u));

/* ------------------------------------------------------------------ the guide: which worlds breathe */

/** The guide's breath (LIFE-LAYER.md §15.1 step 7): one every this many ms; its faintest and fullest light. */
export const BREATH = { ms: 4000, least: 0.15, most: 0.6 } as const;

/**
 * A world breathes when, somewhere on HOME's timeline, it reaches GREEN under its own sun (§15.3): it is kept through the
 * winnowing (not small), its sun lights, it is habitable enough, and it is old enough before its sun goes. Q15 (Luke,
 * 2026-12-12: "any world can be picked; the guide only leans"): breathing is a lean, never a rule.
 */
export function breathes(w: WorldFacts): boolean {
  if (w.small) return false;
  const at = greenAt(w);
  if (at === null || (w.outAt != null && at >= w.outAt)) return false;
  return habitability(w, at) >= HABIT.line;
}

/** The world's keys that breathe, earliest to green first (the brightest few lead); the same on every machine for the seed. */
export function breathList(worlds: readonly { key: number; facts: WorldFacts }[]): number[] {
  return worlds
    .filter((world) => breathes(world.facts))
    .map((world) => ({ key: world.key, at: greenAt(world.facts) ?? Infinity }))
    .sort((a, b) => a.at - b.at || a.key - b.key)
    .map((world) => world.key);
}

/** A breathing world's light at `ms` (`BREATH`), or null with motion reduced (no breathing; only the lines on hover). */
export function breathAt(ms: number, reduced: boolean): number | null {
  if (reduced) return null;
  const u = 0.5 - 0.5 * Math.cos((2 * Math.PI * (((ms % BREATH.ms) + BREATH.ms) % BREATH.ms)) / BREATH.ms);
  return BREATH.least + (BREATH.most - BREATH.least) * u;
}

/* ------------------------------------------------------------------ the drift: left alone, the view turns to the breathing */

/**
 * THE DRIFT (LIFE-LAYER.md §15.1: "Left alone for a while, the view drifts slowly toward the brightest-breathing system and
 * stops there. It never pulls, and any touch ends it."; the coordinator's choice (b): a pan at GALAXY scale, no flight, no
 * zoom). Only the orbit's turn round the sun visited changes: from the view's own slow turn to one toward the brightest
 * breathing system, at that same pace, slowing as it nears and stopping with that system straight behind the sun.
 * `after`: frames untouched before it begins (30 s at 60 a second); `ease`: the frames it takes to come in (2 s);
 * `least`, `most`: its pace in degrees a second (the view's own, kept between them); `settle`: how much of the gap it closes a
 * second once near; `hold`: within this many degrees it stops.
 */
export const DRIFT = { after: 30 * 60, ease: 2 * 60, least: 0.5, most: 6, settle: 0.5, hold: 1 } as const;

const DEGREE = Math.PI / 180;

/** The system the drift turns to: the brightest breathing world's (`breathList` leads with them), not the one visited; -1, none. */
export function driftTarget(breathing: readonly number[], visiting: number): number {
  for (const key of breathing) {
    const k = Math.floor(key / 256);
    if (k !== visiting) return k;
  }
  return -1;
}

/** The orbit's yaw that puts `to` straight behind `sun` (the orbit's camera looks along sin yaw, cos yaw: sim.ts `visitStep`). */
export const driftWant = (sun: { x: number; z: number }, to: { x: number; z: number }): number => Math.atan2(to.x - sun.x, to.z - sun.z);

/** How far the drift has come in after `alone` frames untouched: 0 until DRIFT.after, 1 from DRIFT.ease frames later. */
export const driftIn = (alone: number): number => Math.min(1, Math.max(0, (alone - DRIFT.after) / DRIFT.ease));

/**
 * This frame's turn of the orbit, in radians: the view's own turn (`self`, a frame's) eased, `u` of the way (`driftIn`), into
 * one toward `want` the short way round (never a jump of a whole turn), at the view's own pace kept between DRIFT.least and
 * DRIFT.most degrees a second, slowing as it nears and none within DRIFT.hold degrees.
 */
export function driftTurn(yaw: number, want: number, self: number, u: number): number {
  const gap = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw));
  const pace = Math.min(DRIFT.most, Math.max(DRIFT.least, (Math.abs(self) * 60) / DEGREE)) * DEGREE;
  const toward = Math.abs(gap) < DRIFT.hold * DEGREE ? 0 : (Math.sign(gap) * Math.min(pace, Math.abs(gap) * DRIFT.settle)) / 60;
  const k = Math.min(1, Math.max(0, u));
  return self + (toward - self) * k * k * (3 - 2 * k);
}

/**
 * The share of a world's ground in living biomes, by its kind (§15.3's fallback until card 6: "rocky worlds with air and water,
 * in living biomes"): seas and shelves count, so an ocean world is the most; a desert, an ice world or a volcanic one barely.
 * A lean, never a rule.
 */
export const LIVING: Readonly<Record<string, number>> = { temperate: 0.7, ocean: 0.9, ice: 0.15, desert: 0.1, volcanic: 0.05, eye: 0.3, drowned: 0.9, salt: 0.1, shattered: 0.1 };

/** A planet's first facts (`worldBasics`, STARFIELDPLUS's own), as the guide reads them. */
export type PlanetBasics = { seed: number; light: number; kind: string; water: number; thick: number };
/** ...and as the hover line says them: whether it is an EYE world (terrain/eye.ts). */
export type HoverFacts = WorldFacts & { eye?: true };

/**
 * A planet of HOME as the life layer reads it (`WorldFacts`), before card 6 gives the real one: its sun lit with the first
 * suns (seeded between Luke's 10 and 50 Myr: `LIFE_YEARS.protoFrom` to `igniteFrom`), never swallowed yet, its sea as the
 * world has it, and thick air for any air at all (STARFIELDPLUS gives every world with air the same 0.47 of the fullest).
 */
export function homeWorldFacts(p: PlanetBasics): HoverFacts {
  const lit = LIFE_YEARS.protoFrom + seededShare(p.seed) * (LIFE_YEARS.igniteFrom - LIFE_YEARS.protoFrom);
  return { seed: p.seed, litAt: lit, outAt: null, water: p.water, living: LIVING[p.kind] ?? 0, thick: p.thick > 0, ...(p.kind === 'eye' ? { eye: true as const } : {}) };
}

/** A share in [0, 1) from a seed (integer mixing only, alike in every engine). */
function seededShare(seed: number): number {
  let h = Math.imul((seed ^ 0x5bd1e995) >>> 0, 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * Whether a world is warm (its sunlight, as STARFIELDPLUS's climate has it: about 1 for a middling planet). The line sits
 * between its ice worlds (nine in ten under 0.29) and its temperate ones (nine in ten over 0.44), so a greening world reads warm.
 */
export const warmLight = (light: number): boolean => light >= 0.35;

/** The one line about a world, at the bottom while the pointer is near it: `A WARM ONE. WATER UNDER ITS CLOUD. IT WILL GREEN BY 160.0 MILLION YEARS.` */
export function worldLine(w: HoverFacts, warm: boolean): string {
  const parts = [w.eye === true ? 'AN EYE WORLD: ONE FACE ALWAYS TO ITS SUN.' : warm ? 'A WARM ONE.' : 'A COLD ONE.'];
  if (w.water > 0) parts.push(w.thick ? 'WATER UNDER ITS CLOUD.' : 'WATER, AND THIN AIR.');
  else parts.push(w.thick ? 'DRY, UNDER CLOUD.' : 'DRY AND BARE.');
  const at = greenAt(w);
  if (breathes(w) && at !== null) parts.push(`IT WILL GREEN BY ${ageWords(at)}.`);
  else if (w.litAt === null) parts.push('ITS SUN IS NOT LIT.');
  else parts.push('ITS STORY IS QUIETER.');
  return parts.join(' ');
}

/** The line for a world with no ground (a gas giant, an anomaly): it can still be picked (Q15), its story is only quieter. */
export const GROUNDLESS_LINE = 'NO GROUND TO STAND ON. ITS STORY IS QUIETER.';

/** Whether a world is GREEN at an age (life/where.ts's `lifeAt`): the checks hold a breathing world to it. */
export const greenAtAge = (w: WorldFacts, years: number): boolean => lifeAt(w, years).stage === 'GREEN';

/* ------------------------------------------------------------------ the name and its label */

/** The name: at most this many letters (§15.1 step 9), in the map's face. */
export const NAME_MOST = 24;

/** A typed name as it is kept: capitals, only letters the map's face has (`FACE`), single spaces, at most NAME_MOST. */
export function cleanName(raw: string): string {
  const kept = [...raw.toUpperCase()].filter((ch) => ch === ' ' || FACE[ch] !== undefined).join('');
  return kept.replace(/\s+/g, ' ').trim().slice(0, NAME_MOST).trim();
}

/**
 * The name's colours (§15.1 step 9: "the seven Ink hues and the theme's moon-ink, all theme tokens, nothing hand-picked"):
 * each Ink hue (SURVIVAL red ... DEVOTION violet, the game's) as the site's nearest dye, by the sky palette's name for it
 * (engine.ts's DYES, `--dye-<name>`), and moon-ink. The 8th, moon-ink, is the one a name starts in.
 */
export const SWATCHES = [
  { id: 'survival', dye: 'rose' },
  { id: 'bonds', dye: 'tangerine' },
  { id: 'will', dye: 'daffodil' },
  { id: 'care', dye: 'emerald' },
  { id: 'voice', dye: 'light-blue' },
  { id: 'insight', dye: 'royal-blue' },
  { id: 'devotion', dye: 'orchid' },
  { id: 'moon', dye: 'moon-ink' },
] as const;
export const SWATCH_START = SWATCHES.length - 1;

/** The label's look: its backing's opacity (half: Luke's "a half opacity backround to the text"), its padding and gap in cells. */
export const LABEL = { backing: 0.5, pad: 1, gap: 2 } as const;

/** Under this scale (`readout.ts`'s SCALES: 1 GALAXY, 2 SYSTEM, 3 PLANET) the name is a dot of its colour, its words on hover. */
export const LABEL_FROM_SCALE = 2;

export type LabelBox = { x: number; y: number; w: number; h: number; textX: number; textY: number };

/**
 * Where the label sits, in cells: centred above the planet drawn at (`sx`, `sy`) with radius `r`, on its backing, kept on the
 * screen (`w` by `h`). Null when there is no name.
 */
export function labelBox(name: string, sx: number, sy: number, r: number, w: number, h: number): LabelBox | null {
  if (name === '') return null;
  const boxW = wordWidth(name) + 2 * LABEL.pad;
  const boxH = LETTER.h + 2 * LABEL.pad;
  const x = Math.round(Math.min(Math.max(0, sx - boxW / 2), Math.max(0, w - boxW)));
  const y = Math.round(Math.min(Math.max(0, sy - r - LABEL.gap - boxH), Math.max(0, h - boxH)));
  return { x, y, w: boxW, h: boxH, textX: x + LABEL.pad, textY: y + LABEL.pad };
}

/**
 * The label drawn into the sky's cells (the sky is drawn on its own thread, so a page label could not follow the planet):
 * at SYSTEM and PLANET scale the name on its backing, half the panel colour over what is there, in the chosen dye; at GALAXY
 * scale one cell of its colour on the planet. `at`: the planet on the screen (null: not on it). Type and a backing only
 * (art.md: letters are type).
 */
export function drawHomeLabel(pixels: Uint32Array, palette: Palette, w: number, h: number, at: { sx: number; sy: number; r: number } | null, name: string, colour: number, scale: number): void {
  if (at === null) return;
  const ink = dye(palette, (SWATCHES[colour] ?? SWATCHES[SWATCH_START]).dye);
  if (scale < LABEL_FROM_SCALE) {
    const [x, y] = [Math.round(at.sx), Math.round(at.sy)];
    if (x >= 0 && x < w && y >= 0 && y < h) pixels[y * w + x] = ink;
    return;
  }
  const box = labelBox(name, at.sx, at.sy, at.r, w, h);
  if (box === null) return;
  const panel = dye(palette, 'black');
  for (let y = box.y; y < Math.min(h, box.y + box.h); y += 1) for (let x = box.x; x < Math.min(w, box.x + box.w); x += 1) pixels[y * w + x] = mix(pixels[y * w + x], panel, LABEL.backing);
  for (const cell of wordCells(name, box.textX, box.textY, w, h)) pixels[cell] = ink;
}

/** The breath's ring: this many cells outside the world, a dot every this many cells round it, in the hue of life. */
export const BREATH_RING = { out: 2, every: 2, dye: 'emerald' } as const;

/**
 * A breathing world's light (§15.1 step 7, "a slow pulse of faint light"): a dotted ring just outside it, mixed in at `light`
 * (`breathAt`). Dots only, no shape: inside the art rule.
 */
export function drawBreath(pixels: Uint32Array, palette: Palette, w: number, h: number, at: { sx: number; sy: number; r: number }, light: number): void {
  const ink = dye(palette, BREATH_RING.dye);
  const r = at.r + BREATH_RING.out;
  const dots = Math.max(8, Math.round((2 * Math.PI * r) / BREATH_RING.every));
  for (let n = 0; n < dots; n += 1) {
    const a = (2 * Math.PI * n) / dots;
    const [x, y] = [Math.round(at.sx + r * Math.cos(a)), Math.round(at.sy + r * Math.sin(a))];
    if (x >= 0 && x < w && y >= 0 && y < h) pixels[y * w + x] = mix(pixels[y * w + x], ink, light);
  }
}

/** A hovered world's orbit, drawn itself in dotted ink (§15.1 step 7): every other point of it, faint. */
export const ORBIT_DOTS = { points: 160, light: 0.55, dye: 'moon-ink' } as const;

/** The orbit's points as cells on the screen (every other one drawn), mixed in at `ORBIT_DOTS.light`. */
export function drawOrbitDots(pixels: Uint32Array, palette: Palette, w: number, h: number, cells: readonly { x: number; y: number }[]): void {
  const ink = dye(palette, ORBIT_DOTS.dye);
  for (let n = 0; n < cells.length; n += 2) {
    const [x, y] = [Math.round(cells[n].x), Math.round(cells[n].y)];
    if (x >= 0 && x < w && y >= 0 && y < h) pixels[y * w + x] = mix(pixels[y * w + x], ink, ORBIT_DOTS.light);
  }
}

/** What the sky is told of the home (the page keeps it, `home-store.ts`): the world, its name and colour; null for none. */
export type HomeSky = { system: number; planet: number; name: string; colour: number };

const HOME_ACTION = 'home-pick ';

/** The action that tells the sky the home (null: none picked). */
export function homeAction(home: HomeSky | null): string {
  return `${HOME_ACTION}${home === null ? 'none' : JSON.stringify({ system: home.system, planet: home.planet, name: home.name, colour: home.colour })}`;
}

/** The home an action tells (null: none), or undefined when the action is not one. A broken one reads as none. */
export function readHomeAction(action: string): HomeSky | null | undefined {
  if (!action.startsWith(HOME_ACTION)) return undefined;
  const rest = action.slice(HOME_ACTION.length);
  if (rest === 'none') return null;
  try {
    const raw = JSON.parse(rest) as Record<string, unknown>;
    const whole = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;
    if (!whole(raw.system) || !whole(raw.planet) || !whole(raw.colour) || typeof raw.name !== 'string') return null;
    return { system: raw.system, planet: raw.planet, name: cleanName(raw.name), colour: Math.min(raw.colour, SWATCHES.length - 1) };
  } catch {
    return null;
  }
}

/** N1 HOME's word on the map once a home is named (map-marks.ts): `HOME · <NAME>`. */
export const homeWord = (name: string): string => (name === '' ? 'HOME' : `HOME · ${name}`);

/* ------------------------------------------------------------------ a re-dealt sky */

/** A home as it is kept (home-store.ts): HOME's system and planet, the layout version it was picked in, its name and colour. */
export type Home = { system: number; planet: number; layout: number; name: string; colour: number };

/** The message when HOME's sky was dealt again since the pick (§15.2): the pick is offered back, the name kept. */
export const REDEALT = "HOME'S SKY WAS RE-DEALT. PICK AGAIN; YOUR NAME IS KEPT.";

/**
 * A kept home against the sky's layout version now: `none` (nothing kept), `kept`, or `redealt` (the pick is dropped and the
 * name and colour kept: a name is never pinned to a different world without the reader).
 */
export function homeNow(saved: Home | null, layout: number): { state: 'none' | 'kept' | 'redealt'; home: Home | null; name: string; colour: number } {
  if (saved === null) return { state: 'none', home: null, name: '', colour: SWATCH_START };
  if (saved.layout === layout) return { state: 'kept', home: saved, name: saved.name, colour: saved.colour };
  return { state: 'redealt', home: null, name: saved.name, colour: saved.colour };
}
