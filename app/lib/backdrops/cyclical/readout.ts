import { HOME } from './home-switch';
import { lineWord } from './through-switch';
import { actAt, ACTS, ageAt, measuresAt, NO_MEASURE, NO_SCALE, yearsAt, type Moment } from './cosmology';
import { CYCLE_EPOCH, CYCLE_MINUTES, cycleAt, STILL_FROM } from './cycle';
import { drawnFrom } from './drawing-in';
import { LAST_SWALLOW } from './rails';
import { STAGES, stageWord, wordsOf } from './fate';
import { heartWords } from './places';
import { distanceShare, trueShare, viewWidthLine, widthLine } from './width-words';
import { scaleWords } from '../shared/time-scale';
import { galaxyWords, systemWords } from './chart-lines';
import { HOLE_FAR } from '../starfieldplus/hole-far';

/**
 * CYCLICAL OMEGA's corner readout, in words (SPEC-starfield-2.md, "The phase readout", Luke's "CYCLICAL OMEGA + phase
 * readout"): the title line, the clock and the three strips, worked out here so the check reads exactly what the page shows.
 * Type only: no emblem, mark or glyph (a `cyclical-omega-mark` slot waits for his drawing if he ever wants one).
 */

/** How many cells a strip has (5 since push 4b, the corner label: Luke's "3b", a small corner label above the windows). */
export const STRIP_CELLS = 5;

/** The strips, in the SPEC's order: the background's own meters by id (0 to 100, from the sky's thread). */
export const STRIPS = [
  { id: 'entropy', label: 'ENTROPY', short: 'E' },
  { id: 'potential', label: 'POTENTIAL', short: 'P' },
  { id: 'friction', label: 'FRICTION', short: 'F' },
] as const;

export type ReadoutLines = {
  /** `CYCLICAL OMEGA · CYCLE 7 · COSMIC DAWN`: the main timeline's act (the first pane's, with PARALLEL on; COSMOLOGY.md C2). */
  title: string;
  /** `TIME 34:12` into the cycle; `TIME —` from POINT B to the turn (`cosmology.ts` `measuresAt`). */
  clock: string;
  /** Each strip as a label and a text-cell bar, `■■■··`; empty cells until the sky's thread has said its numbers. */
  strips: { id: string; label: string; short: string; bar: string; value: number | null }[];
  /** `AGE 13.1 MILLION YEARS`: the universe's age on the slow clock (`cosmology.ts`), held through POINT B; `AGE —` while there is none. */
  age: string;
  /** The label's second line (push 4b; the age since C2): `TIME 34:12 · AGE 9.0 BILLION YEARS · E ■■··· P ■■■·· F ■····`; with `NO SCALE` before the strips from ONE HORIZON to the turn. */
  status: string;
  /** The end of `status` that is of a moment gone by (`F ■■■··`: the page greys it), or null: it is all of now. */
  then: string | null;
  /**
   * With PARALLEL on (push 4), each pane's own line, `CYCLE 7 · COSMIC DAWN`, first pane first. The first pane is the main
   * timeline, which the label's title already names, so the page draws panes 2 to 4 only, in the sky at their corners.
   * Empty when PARALLEL is off.
   */
  panes: string[];
};

/** A text-cell bar of `cells`, `value` of 100 lit (the site's own `■` and `·`, as the room visualiser's level meter). */
export function strip(value: number | null, cells = STRIP_CELLS): string {
  const lit = value === null ? 0 : Math.min(cells, Math.max(0, Math.round((value / 100) * cells)));
  return '■'.repeat(lit) + '·'.repeat(cells - lit);
}

/** ENTROPY's own bar, as long as `strip`'s, in two shades: `■` for what is hidden in the dark, `□` for what is only spent, `■■□··`. */
export function entropyStrip(value: number | null, hidden: number | null, cells = STRIP_CELLS): string {
  if (value === null || hidden === null) return strip(value, cells);
  const lit = Math.min(cells, Math.max(0, Math.round((value / 100) * cells)));
  const dark = Math.min(lit, Math.max(0, Math.round((hidden / 100) * cells)));
  return '■'.repeat(dark) + '□'.repeat(lit - dark) + '·'.repeat(cells - lit);
}

/** Minutes and seconds (hours too past the hour: CYCLE goes to 3 hours). */
function clockOf(ms: number): string {
  const all = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(all / 3600);
  const m = Math.floor((all % 3600) / 60);
  const s = all % 60;
  const two = (n: number): string => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${two(m)}:${two(s)}`;
}

/**
 * The readout at this real time for a cycle of `minutes`, from the meters the sky last published (`null` before any). The
 * cycle and its phase come from the real clock, as the sky's own do, so the words never wait on the thread. `panes` and
 * `then`: the moment shown is not now, but one gone by on a clock of your own (SANDBOX's strip dragged back): F is marked as that moment's.
 * `inStep`: PARALLEL and SPREAD, placing each pane where the sky does (pane i is i/panes of a cycle ahead, unless in step).
 */
export function readoutAt(
  nowMs: number,
  minutes: number,
  meters: readonly { id: string; value: number }[] | null,
  panes = 1,
  inStep = false,
  then = false,
): ReadoutLines {
  const { n, f } = cycleAt(nowMs, minutes);
  const length = Math.max(CYCLE_MINUTES.least, Math.min(CYCLE_MINUTES.most, minutes)) * 60_000;
  const { time, noScale } = measuresAt(f);
  // From whole milliseconds, not `f` (19:48 times a fraction came out 19:47.999 and read 19:47).
  const clock = `TIME ${time ? clockOf(nowMs - CYCLE_EPOCH - n * length) : NO_MEASURE}`;
  const age = `AGE ${ageAt(f)}`;
  // Stayed inside a galaxy over the turn, the sky's three numbers are the last universe's still (`dive.ts` `rephase`): not given as this one's.
  const of = meters?.find((m) => m.id === 'cycle')?.value;
  const other = of !== undefined && of !== n;
  // (Its worlds running back, or the moment shown one gone by on a clock of your own: `then`.)
  const back = then || (meters?.find((m) => m.id === 'galaxy-rate')?.value ?? 0) < 0;
  const strips = STRIPS.map(({ id, label, short }) => {
    const meter = meters?.find((m) => m.id === id);
    const value = meter === undefined ? null : meter.value;
    const bar = id === 'entropy' ? entropyStrip(value, meters?.find((m) => m.id === 'hidden')?.value ?? null) : strip(value);
    return { id, label, short, bar: other ? NO_MEASURE : bar, value };
  });
  const bars = strips.map((s) => `${s.short} ${s.bar}`);
  const last = bars[bars.length - 1];
  return {
    title: `CYCLICAL OMEGA · CYCLE ${n}${lineWord()} · ${actAt(f).name}`,
    clock,
    age,
    strips,
    status: `${clock} · ${age} · ${noScale ? `${NO_SCALE} · ` : ''}${bars.join(' ')}${back && BACK_WORDS.then ? ` ${THEN}` : ''}`,
    then: back && !BACK_WORDS.then ? last : null,
    panes:
      panes > 1
        ? Array.from({ length: panes }, (_, i) => {
            const pane = cycleAt(nowMs, minutes, inStep ? 0 : i / panes);
            return `CYCLE ${pane.n}${lineWord()} · ${actAt(pane.f).name}`;
          })
        : [],
  };
}

/** The scales the readout names after the phase (push 3), as OMEGA's quiet `scale` reading's value (dive.ts `scaleOf`). */
export const SCALES = ['COSMOS', 'GALAXY', 'SYSTEM', 'PLANET'] as const;

/**
 * What OMEGA's quiet readings (dive.ts, push 3) add to the readout: the scale in view, named after the phase in the title; inside
 * a galaxy that is not home, the dot's own stage in words (`THIS GALAXY · BURNING · 2.1 BILLION YEARS IN`: why it looks as it
 * does, which is not the shared phase); and the galaxy's time rate for the time scale's line (null: the cosmos's).
 *
 * A galaxy is never older than its universe on the screen (`moment`: the corner's own). Stay inside one while the cycle turns and it
 * is the last universe's still, so it says which it is from and gives no years: `THIS GALAXY · FROM CYCLE 411 · RED GLOW`. Where the
 * universe has no age to give, nor has the galaxy: its stage alone, never a bare dash.
 */
export function galaxyLines(meters: readonly { id: string; value: number }[], moment?: Moment): { scale: string | null; galaxy: string | null; rate: number | null; live: string | null } {
  const of = (id: string) => meters.find((meter) => meter.id === id)?.value;
  const scale = of('scale');
  const stage = of('galaxy-stage');
  const rate = of('galaxy-rate');
  const live = of('galaxy-live');
  const lights = of('galaxy-lights');
  const named = stage === undefined ? undefined : STAGES[stage];
  // CROWD: the grains flying under real gravity, beside the bodies.
  const grains = Math.round(of('galaxy-grains') ?? 0);
  const bodies = Math.round(live ?? 0);
  const counts = [bodies > 0 ? `${bodies} ${bodies === 1 ? 'BODY' : 'BODIES'}` : '', grains > 0 ? `${grains.toLocaleString('en-US')} ${grains === 1 ? 'GRAIN' : 'GRAINS'}` : ''].filter((words) => words !== '');
  const galaxyAge = (): string => {
    if (named === undefined) return '';
    const years = of('galaxy-years') ?? 0;
    const words = wordsOf({ stage: named, age: of('galaxy-age') ?? 0, years });
    if (moment === undefined) return words;
    const cycle = of('galaxy-cycle') ?? moment.n;
    if (cycle !== moment.n) return `${cycle < 0 ? 'FROM A SAVED SCENE' : `FROM CYCLE ${cycle}`} · ${stageWord(named)}`;
    return !measuresAt(moment.f).age || years > yearsAt(moment.f) ? stageWord(named) : words;
  };
  return {
    scale: scale === undefined ? null : (SCALES[scale] ?? null),
    // (One not lit yet that will be, `opening-inside.ts`: when it does. Luke's to choose.)
    galaxy: named === undefined ? null : lights !== undefined ? `NO GALAXY HERE YET · ONE LIGHTS AT ${clockOf(lights * 1000)}` : `THIS GALAXY · ${galaxyAge()}`,
    rate: rate === undefined ? null : rate,
    // Push 4: `[ LIVE ]` with the count, once POWERS has added something for the live gravity to move.
    live: counts.length === 0 ? null : `[ LIVE ] ${counts.join(' · ')}`,
  };
}

/**
 * ONE WORLD CLOCK: what the corner says while a galaxy's worlds run back (the settings' switch keeps its name, TIME BACKWARDS), and what F says then: it is
 * that moment's. Luke, 2026-12-23: yes to REPLAY; F is grey while it is of a moment gone by, with no word to it (`then`: THEN beside it instead).
 */
export const BACK_WORDS = { replay: true as boolean, then: false as boolean };
export const REPLAY = 'REPLAY';
export const THEN = 'THEN';

/**
 * The time scale's line: what a second is worth, and of what. On the web the universe's own pace alone (`1 S = 28 MILLION YEARS`).
 * Inside a galaxy there are two, each named: `ITS WORLDS 1 S = 1 DAY · THE UNIVERSE 1 S = 28 MILLION YEARS` (`worlds`: the galaxy's
 * own rate, null when it is not sent). THE SHARED PACE, while quick: their days and their years, each at its own (`years`). Where the age stops, once: the minutes left have no years in them.
 */
export function paceLine(f: number, inside: boolean, worlds: number | null, universe: number, years?: number): string {
  if (!measuresAt(f).rate) return `1 S = ${NO_MEASURE}`;
  const all = scaleWords(universe);
  const said = f >= STILL_FROM ? `${all} · NO YEARS LEFT TO COUNT` : all;
  if (!inside) return said;
  if (worlds === null) return `THE UNIVERSE ${said}`;
  if (years !== undefined && worlds > 0 && Math.abs(years / worlds - 1) > 0.15) return `ITS DAYS ${scaleWords(worlds)} · ITS YEARS ${scaleWords(years)} · THE UNIVERSE ${said}`;
  const own = BACK_WORDS.replay ? scaleWords(worlds, REPLAY) : scaleWords(worlds);
  return own === said ? `ITS WORLDS AND THE UNIVERSE ${own}` : `ITS WORLDS ${own} · THE UNIVERSE ${said}`;
}

/**
 * The distance line (OMEGA-STRUCTURE part 5, Luke's "3a": a distance readout so you know where you are): one line that says
 * where you are and how far, in light-years and AU, from quiet readings by id. It knows no engine: whoever publishes the
 * readings (the cosmos's sim and each galaxy's dive wrapper) fills these ids, and a line missing a reading it needs is not
 * drawn (`null`), never guessed:
 *   scale        0 to 3, COSMOS GALAXY SYSTEM PLANET (`SCALES`)
 *   view-ly      COSMOS: the width of the view, in light-years (said with the universe's width: `widthReadout`)
 *   place        COSMOS: the place of the view's middle, 0 VOID, 1 THREAD, 2 KNOT; `knot` its number (the hover label's)
 *   home-ly      COSMOS: how far home is, in light-years; `home-in-view` above 0 while it is in the view
 *   kind         inside a galaxy: 0 DWARF, 1 SPIRAL, 2 GIANT
 *   galaxy-ly    GALAXY: the galaxy's width in light-years; `heart-suns` its heart's mass in suns now (0: none), `heart-stage`
 *                0 no heart yet, 1 a heavy seed, 2 a heart (in the hover's words: `heartWords`, and its figure)
 *   heart-ly     SYSTEM and PLANET: light-years from the heart (0: at it; a dwarf's: from the middle); `next-ly` to the next sun
 *   sun-au       PLANET: AU from its sun
 */
export const KINDS = ['DWARF', 'SPIRAL', 'GIANT'] as const;
export const PLACES = ['VOID', 'THREAD', 'KNOT'] as const;

/** `n` in a unit: one decimal under 10 (`4.0`, `1.9`), whole numbers from 10 (`93`, `12`). */
function figure(n: number): string {
  return n < 9.95 ? n.toFixed(1) : String(Math.round(n));
}

/** Two significant figures with commas, from 1,000 (`26,000`, `6,900`); whole numbers under that (`300`). */
function grouped(n: number): string {
  if (n < 1000) return String(Math.round(n));
  const step = 10 ** (Math.floor(Math.log10(n)) - 1);
  return (Math.round(n / step) * step).toLocaleString('en-US');
}

/** A distance in light-years: `300 LY`, `26,000 LY`, `4.0 MILLION LY`, `93 BILLION LY`. */
export function lyWords(ly: number): string {
  if (ly >= 1e9) return `${figure(ly / 1e9)} BILLION LY`;
  if (ly >= 999_500) return `${figure(ly / 1e6)} MILLION LY`;
  return `${grouped(ly)} LY`;
}

/** THE HOLE IS FAR: what is left of the way in, however little: `5,520 LY`, `37 LY`, `0.62 LY`, `840 AU`, `1.2 AU`. */
export function wayWords(ly: number): string {
  if (ly >= 1000 && ly < 999_500) return `${(Math.round(ly / 10) * 10).toLocaleString('en-US')} LY`;
  if (ly >= 10) return lyWords(ly);
  if (ly >= 0.1) return `${ly < 1 ? ly.toFixed(2) : ly.toFixed(1)} LY`;
  const au = ly * 63_241;
  return au >= 100 ? `${grouped(au)} AU` : auWords(au);
}

/** A distance in AU: `0.45 AU`, `1.3 AU`, `26 AU`. */
export function auWords(au: number): string {
  return `${au < 1 ? au.toFixed(2) : figure(au)} AU`;
}

/**
 * SCALE-STRETCH M2 (§9 QUIET): the crowded or quiet part, from the visited sun's `lonely` (`quiet.ts`): ` · 3 SUNS WITHIN n LY`
 * (the third nearest) where it is crowded, ` · NOTHING WITHIN n LY` (the nearest) where it is quiet, nothing between.
 */
/** Up to here a place reads as crowded; from QUIET_FROM it reads as quiet; between, neither (`quiet.ts`'s `lonely`, 0 to 1). */
export const CROWDED_TO = 1 / 3;
export const QUIET_FROM = 2 / 3;

export function quietWords(lonely: number | null, nearestLy: number, thirdLy: number | null): string {
  if (lonely === null) return '';
  if (lonely <= CROWDED_TO && thirdLy !== null) return ` · 3 SUNS WITHIN ${lyWords(thirdLy)}`;
  if (lonely >= QUIET_FROM) return ` · NOTHING WITHIN ${lyWords(nearestLy)}`;
  return '';
}

/**
 * GALAXY-LIFE GL1, WHERE YOU ARE: the place line, from `surroundings.ts`'s readings. `alone`: a void with this many galaxies
 * or fewer in its circle reads ALONE; the pull is said from `felt` and is HARD from `hard` (0 to 1).
 */
export const PLACE_LINE = { alone: 3, felt: 0.3, hard: 0.65 };
const PULL_WORDS = ['ITS HOLE', 'A HOLE', 'A DWARF', 'A SPIRAL', 'A GIANT'] as const;

/** `IN A KNOT OF 31`, `ON A THREAD OF 12`, `ALONE IN A VOID`, `TAKEN BY ITS HOLE` (here-place 3), `TAKEN` (4: by the edge of the dark), or null without both. */
export function placeWords(place: number | null, count: number | null): string | null {
  if (place === null || count === null) return null;
  const n = Math.round(count);
  if (place === 3) return 'TAKEN BY ITS HOLE';
  if (place === 4) return 'TAKEN';
  if (place === 0) return n <= PLACE_LINE.alone ? 'ALONE IN A VOID' : `IN A VOID OF ${n}`;
  if (place === 1) return `ON A THREAD OF ${n}`;
  if (place === 2) return `IN A KNOT OF ${n}`;
  return null;
}

/** `NEAREST GALAXY 4.1 MILLION LY · PULLED HARD TOWARD A HOLE`: each part only when its reading came; null when neither. */
export function nearWords(nearLy: number | null, pull: number | null, from: number | null): string | null {
  const parts: string[] = [];
  if (nearLy !== null && nearLy > 0) parts.push(`NEAREST GALAXY ${lyWords(nearLy)}`);
  if (pull !== null && from !== null && pull >= PLACE_LINE.felt) parts.push(`${pull >= PLACE_LINE.hard ? 'PULLED HARD' : 'PULLED'} TOWARD ${PULL_WORDS[Math.round(from)] ?? 'SOMETHING'}`);
  return parts.length === 0 ? null : parts.join(' · ');
}

/** The whole place line from readings by id (the corner label inside a galaxy), or null when the place has not come. `share`: how far apart galaxies are at the moment (`distanceShare`). */
export function placeLine(of: (id: string) => number | null, share = 1): string | null {
  const place = placeWords(of('here-place'), of('here-count'));
  if (place === null) return null;
  const apart = of('near-galaxy-ly');
  const near = nearWords(apart === null ? null : apart * share, of('pull'), of('pull-from'));
  return near === null ? place : `${place} · ${near}`;
}

/**
 * SCALE-STRETCH M2, THE RULER (§8): a dotted strip down one edge, a tick per factor of ten from 120,000 LY at the top to 300 M at
 * the bottom, the family names beside it and a marker where the view's width is ('ruler-ly', dive.ts). Above the top the marker
 * stays at the top (the cosmos is wider than any galaxy).
 */
export const LY_M = 9.4607e15;
export const RULER = { topLy: 120_000, bottomM: 300 };
const RULER_TOP = Math.log10(RULER.topLy * LY_M);
const RULER_BOTTOM = Math.log10(RULER.bottomM);
/** The families, widest first, each from its least width in metres (GROUND to the bottom). */
export const RULER_BANDS: readonly { name: string; fromM: number }[] = [
  { name: 'GALAXY', fromM: 1e19 },
  { name: 'BETWEEN SUNS', fromM: 1e15 },
  { name: 'SYSTEM', fromM: 1e10 },
  { name: 'WORLD AND MOONS', fromM: 1e8 },
  { name: 'WORLD', fromM: 1e5 },
  { name: 'GROUND', fromM: 0 },
];

/** Where a width in metres sits down the ruler: 0 at the top (120,000 LY), 1 at the bottom (300 M), held to the ruler. */
export function rulerAt(m: number): number {
  if (!(m > 0)) return 1;
  return Math.max(0, Math.min(1, (RULER_TOP - Math.log10(m)) / (RULER_TOP - RULER_BOTTOM)));
}

/** The ticks: one at each power of ten of metres on the ruler, and its two ends. */
export const RULER_TICKS: readonly number[] = (() => {
  const out = [0];
  for (let e = Math.floor(RULER_TOP); e >= Math.ceil(RULER_BOTTOM); e -= 1) out.push(rulerAt(10 ** e));
  out.push(1);
  return out;
})();

/** Where each family's name goes: the middle of its stretch of the ruler. */
export const RULER_NAMES: readonly { name: string; at: number }[] = RULER_BANDS.map((band, i) => {
  const top = i === 0 ? 0 : rulerAt(RULER_BANDS[i - 1].fromM);
  const bottom = band.fromM > 0 ? rulerAt(band.fromM) : 1;
  return { name: band.name, at: (top + bottom) / 2 };
});

/** The family a width in metres belongs to. */
export function rulerBand(m: number): string {
  return (RULER_BANDS.find((band) => m >= band.fromM) ?? RULER_BANDS[RULER_BANDS.length - 1]).name;
}

/** The marker from the readings: where it sits and in which family, or null until 'ruler-ly' comes. */
export function rulerMark(meters: readonly { id: string; value: number }[]): { at: number; band: string; m: number } | null {
  const ly = meters.find((meter) => meter.id === 'ruler-ly')?.value;
  if (ly === undefined || !Number.isFinite(ly) || !(ly > 0)) return null;
  const m = ly * LY_M;
  return { at: rulerAt(m), band: rulerBand(m), m };
}

/**
 * GL6 (GALAXY-LIFE 6.2, OUT AND BACK): the universe's true width at this real time and how much of it is in view, one line,
 * `IN VIEW 31 OF 61 BILLION LIGHT-YEARS · SPREADING OUT` (`WIDTH 2.0 BILLION LIGHT-YEARS · THE SPREAD` while the sky sends no view), at the cosmos scale only (the scale reading 0; inside a galaxy the readout speaks of the galaxy), or null. Its moment is the
 * readout's own (`readoutAt`'s cycle), so it turns with the title's act.
 */
export function widthReadout(nowMs: number, minutes: number, meters: readonly { id: string; value: number }[]): string | null {
  const scale = meters.find((meter) => meter.id === 'scale')?.value;
  if (scale !== 0) return null;
  const { f } = cycleAt(nowMs, minutes);
  const view = meters.find((meter) => meter.id === 'view-ly')?.value;
  const line = view !== undefined && view > 0 ? viewWidthLine(f, view) : widthLine(f);
  return toScale(f) ? line : `${line} · ${NOT_TO_SCALE}`;
}

/** From the opening until the first suns the widths are a race to be read, not a measurement, and the line says so. */
export const NOT_TO_SCALE = 'NOT TO SCALE';
const toScale = (f: number): boolean => f >= (ACTS.find((act) => act.id === 'dawn')?.from ?? 0);

/** The way in, said on the web: by hand (`click-go.ts`: a click flies to a galaxy, a second goes in), and where a click does something else or nothing, by the wheel. */
export const WAY_IN = { click: 'CLICK A GALAXY TO FLY TO IT · CLICK IT AGAIN TO GO IN', wheel: 'ROLL THE WHEEL OVER A GALAXY TO GO IN' };

/**
 * With HOME switched off nothing on the web says that a galaxy can be gone into (HOME's rings and its panel did), so the corner says it
 * in one line, while the web is there to go into (`view-ly` is sent only then); null anywhere else. `byWheel`: in SANDBOX, whose
 * tools have the press, and with motion off, where nothing glides.
 */
export function wayIn(meters: readonly { id: string; value: number }[], byWheel: boolean): string | null {
  if (HOME.on || meters.find((meter) => meter.id === 'scale')?.value !== 0 || !meters.some((meter) => meter.id === 'view-ly')) return null;
  return byWheel ? WAY_IN.wheel : WAY_IN.click;
}

/**
 * THE BLACK ENDING: from the moment the last galaxy of a cycle that is drawn in is gone, till the next cycle, there is nothing on the web to stand on or to click:
 * the corner's line of where you are (`where`) and its way in (`way`) are silent then. (Not in a galaxy: its words are its own.)
 */
export function webWords(meters: readonly { id: string; value: number; label?: string }[], { n, f }: Moment, byWheel: boolean): { where: string | null; way: string | null } {
  const inGalaxy = (meters.find((meter) => meter.id === 'scale')?.value ?? 0) > 0;
  if (!inGalaxy && drawnFrom(n) && f >= LAST_SWALLOW) return { where: null, way: null };
  return { where: whereLine(meters, f), way: wayIn(meters, byWheel) };
}

/**
 * WHERE AM I, LOW OVER A WORLD (docs/lanes/ground-words/, 2026-12-22): what a place can be, by its number in the `ground` reading (`ground-words.ts`
 * finds it on the world's own ground), and what the corner says of it: standing there, and as the thing to go to. THE WORDS ARE LUKE'S TO CHOOSE: here and nowhere else.
 */
export const GROUND = ['SEA', 'LAKE', 'SHORE', 'RIVER', 'BEACH', 'PLAIN', 'HILLS', 'MOUNTAINS', 'ICE', 'DESERT', 'FOREST', 'CRATER', 'LAVA', 'LAND', 'RIM'] as const;
export type Ground = (typeof GROUND)[number];
export const GROUND_WORDS: Record<Ground, readonly [here: string, there: string]> = {
  SEA: ['OVER THE SEA', 'THE SEA'],
  LAKE: ['OVER A LAKE', 'A LAKE'],
  SHORE: ['BY A LAKE', 'A LAKE'],
  RIVER: ['BY A RIVER', 'A RIVER'],
  BEACH: ['A BEACH', 'A BEACH'],
  PLAIN: ['A PLAIN', 'A PLAIN'],
  HILLS: ['HILLS', 'HILLS'],
  MOUNTAINS: ['MOUNTAINS', 'MOUNTAINS'],
  ICE: ['OVER ICE', 'ICE'],
  DESERT: ['A DESERT', 'A DESERT'],
  FOREST: ['A FOREST', 'A FOREST'],
  CRATER: ['A CRATER FLOOR', 'A CRATER'],
  LAVA: ['OVER LAVA', 'LAVA'],
  LAND: ['LAND', 'LAND'],
  RIM: ['A CRATER RIM', 'ITS RIM'],
};
/** The sea with no land this near (KM) is OPEN. */
export const OPEN_SEA = { km: 100, words: 'OVER OPEN SEA' };
export const WAYS = ['NORTH', 'NORTH-EAST', 'EAST', 'SOUTH-EAST', 'SOUTH', 'SOUTH-WEST', 'WEST', 'NORTH-WEST'] as const;

/** A distance over the ground as a person says it: 10, 12, 15, 20, 25, 30, 40, then the tens to 90, and the same again ten times larger. */
const SAID_KM = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10];
export function kmSaid(km: number): number {
  const ten = 10 ** Math.floor(Math.log10(Math.max(10, km)));
  const of = Math.max(10, km) / ten;
  return Math.round(SAID_KM.reduce((best, each) => (Math.abs(each - of) < Math.abs(best - of) ? each : best)) * ten);
}

/**
 * `OVER OPEN SEA · LAND 400 KM NORTH`, from the `ground` readings (sent only low over a world's ground: `dive.ts`), or null without them. It stands in the
 * place of how far the world is from its sun and its galaxy's heart, which says nothing down there. `measured`: whether there is anything to measure by at this
 * moment (COSMOLOGY's NO SCALE); without, the way alone (`LAND TO THE NORTH`).
 */
export function groundLine(of: (id: string) => number | null, measured = true): string | null {
  const here = GROUND[of('ground') ?? -1];
  if (here === undefined) return null;
  const [thing, km, way] = [GROUND[of('ground-to') ?? -1], of('ground-km'), WAYS[of('ground-way') ?? -1]];
  if (thing === undefined || km === null || way === undefined) return here === 'SEA' ? OPEN_SEA.words : GROUND_WORDS[here][0];
  const words = here === 'SEA' && kmSaid(km) >= OPEN_SEA.km ? OPEN_SEA.words : GROUND_WORDS[here][0];
  return `${words} · ${GROUND_WORDS[thing][1]} ${measured ? `${kmSaid(km).toLocaleString('en-US')} KM` : 'TO THE'} ${way}`;
}

/** INTO A GAS WORLD (`starfieldplus/gas/`): what the corner says on the way in, by the deck one is in (`gas-deck`). THE WORDS ARE THE OWNER'S TO CHANGE: here and nowhere else. */
export const GAS_WORDS = ['OVER THE CLOUDS', 'AMONG THE FIRST CLOUDS', 'BETWEEN THE CLOUDS', 'OVER THE LAST CLOUDS', 'IN THE LAST CLOUDS', 'TOO DEEP FOR ANY LIGHT'] as const;
/** `AMONG THE FIRST CLOUDS · 1 BAR · -110 C`, from the `gas-` readings (sent only low over a gas world and in it), or null without them. */
export function gasLine(of: (id: string) => number | null, measured = true): string | null {
  const words = GAS_WORDS[of('gas-deck') ?? -1];
  if (words === undefined) return null;
  const [km, bar, warm] = [of('gas-km') ?? 0, of('gas-bar') ?? 0, of('gas-warm') ?? 0];
  if (km > 0) return measured ? `${words} · ${kmSaid(km).toLocaleString('en-US')} KM UP` : words;
  return `${words} · ${bar < 10 ? bar.toFixed(1) : Math.round(bar)} BAR · ${Math.round(warm / 5) * 5} C`;
}

/** The line for the scale in view, or null when a reading it needs has not come. At share `f` of the cycle its cosmos distances are measured as WIDTH is (`trueShare`), and the parts that are distances are left out while there is nothing to measure against. */
export function whereLine(meters: readonly { id: string; value: number; label?: string }[], f?: number): string | null {
  const ground = groundLine((id) => meters.find((meter) => meter.id === id)?.value ?? null, f === undefined || measuresAt(f).size);
  if (ground !== null) return ground;
  const gas = gasLine((id) => meters.find((meter) => meter.id === id)?.value ?? null, f === undefined || measuresAt(f).size);
  if (gas !== null) return gas;
  const line = whereNow(meters, f === undefined ? 1 : trueShare(f), f === undefined ? 1 : distanceShare(f));
  if (line === null || f === undefined || measuresAt(f).size) return line;
  const kept = line.split(' · ').filter((part) => !/\d (?:(?:THOUSAND|MILLION|BILLION|TRILLION) )?(?:LY|AU)\b/.test(part));
  return kept.length === 0 ? null : kept.join(' · ');
}

function whereNow(meters: readonly { id: string; value: number; label?: string }[], share: number, apart: number): string | null {
  const of = (id: string): number | null => {
    const value = meters.find((meter) => meter.id === id)?.value;
    return value === undefined || !Number.isFinite(value) ? null : value;
  };
  // GALAXY MEANING M8a: the chart's words, when the galaxy sends them (only while `CHART.on`: `dive.ts` `chartReadings`).
  const chartAt = of('chart-at');
  const chartSystem = (): string | null =>
    chartAt === null ? null : systemWords({ at: chartAt, trunk: of('chart-trunk') ?? -1, anchor: of('chart-anchor') ?? 0, to: of('chart-to') ?? -1, name: meters.find((meter) => meter.id === 'chart-to')?.label ?? '', lane: of('chart-lane') ?? -1 });
  const scale = of('scale');
  if (scale === null) return null;
  const kindOf = of('kind');
  const kind = kindOf === null ? null : (KINDS[kindOf] ?? null);
  if (scale === 0) {
    const view = of('view-ly');
    if (view === null || !(view > 0)) return null;
    // (How wide the view is stands with the universe's width, in one line: `widthReadout`.)
    const parts: string[] = [];
    const placeOf = of('place');
    const place = placeOf === null ? null : (PLACES[placeOf] ?? null);
    if (place !== null) {
      const knot = of('knot');
      parts.push(place === 'VOID' ? 'IN A VOID' : place === 'THREAD' ? 'ON A THREAD' : knot === null ? 'IN A KNOT' : `IN KNOT ${Math.round(knot)}`);
    }
    const home = of('home-ly');
    if ((of('home-in-view') ?? 0) > 0) parts.push('HOME IN VIEW');
    else if (home !== null) parts.push(`HOME ${lyWords(home * share)}`);
    return parts.length === 0 ? null : parts.join(' · ');
  }
  // (One not lit yet: there is no galaxy here (`galaxyLines`), so nothing of one is said, how wide, of what kind, or how far off the next. Only the place it will be in.)
  if (scale >= 1 && STAGES[of('galaxy-stage') ?? -1] === 'unlit') return placeWords(of('here-place'), of('here-count'));
  if (scale === 1) {
    const across = of('galaxy-ly');
    const heart = of('heart-suns');
    if (kind === null || across === null || heart === null) return null;
    const line = `${kind} · ${lyWords(across)} ACROSS · ${heart > 0 ? `${of('heart-stage') === 1 ? 'HEAVY SEED' : 'HEART'} ${heartWords(heart)}` : kind === 'DWARF' || of('heart-stage') !== 0 ? 'NO HEART' : 'NO HEART YET'}`;
    // GL1: where the galaxy is, after what it is.
    // (In the flight out, a few seconds, the universe is smaller than a galaxy: no neighbour's distance then.)
    // (One its hole has taken is there, and nothing pulls it now: its stage's word, whatever the web round its first place does.)
    const taken = STAGES[of('galaxy-stage') ?? -1] === 'swallowed' && of('here-place') !== null;
    const place = taken ? placeWords(3, 0) : placeLine((id) => (id === 'near-galaxy-ly' && (of(id) ?? 0) * apart < across ? null : of(id)), apart);
    const placed = place === null ? line : `${line} · ${place}`;
    // M8a: `171 CHARTED SUNS OF 200 BILLION · 7 ANCHORS`.
    const suns = STAGES[of('galaxy-stage') ?? -1] === 'unlit' ? null : of('chart-suns');
    return suns === null ? placed : `${placed} · ${galaxyWords(kind.toLowerCase() as Lowercase<typeof kind>, suns, of('chart-anchors') ?? 0)}`;
  }
  if (scale === 2 || scale === 3) {
    const heart = of('heart-ly');
    const from = heart === null || kind === null ? null : heart === 0 ? 'AT THE HEART' : HOLE_FAR.on && kind !== 'DWARF' ? `${wayWords(heart)} TO THE HEART` : `${lyWords(heart)} FROM ${kind === 'DWARF' ? 'THE MIDDLE' : 'THE HEART'}`;
    if (scale === 3) {
      const au = of('sun-au');
      if (au === null || !(au >= 0)) return null;
      // M8a: inside the uncharted part there is no fix, so no heart figure.
      if (chartAt === 2) return `${auWords(au)} FROM ITS SUN · UNCHARTED · NO FIX`;
      return from === null ? `${auWords(au)} FROM ITS SUN` : `${auWords(au)} FROM ITS SUN · ${from}`;
    }
    // M8a: `UNCHARTED · NO FIX`, and then no heart or next-sun figure.
    if (chartAt === 2) return 'UNCHARTED · NO FIX';
    if (from === null) return null;
    // (No suns are counted in a galaxy that has not lit.)
    const next = STAGES[of('galaxy-stage') ?? -1] === 'unlit' ? null : of('next-ly');
    const system = next === null ? from : `${from} · NEAREST SUN ${lyWords(next)}${quietWords(of('lonely'), next, of('near3-ly'))}`;
    // M8a: `ON THE LEAD ARM'S TRUNK · 3 LANES TO KESH`, `OFF THE LANES · NEAREST LANE 4,100 LY`.
    const charted = chartSystem();
    return charted === null ? system : `${system} · ${charted}`;
  }
  return null;
}
