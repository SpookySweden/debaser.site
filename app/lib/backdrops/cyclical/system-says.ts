/**
 * THE PICKER (docs/lanes/picker/REPORT.md), the sky's side of it: which system is to be read, which of its worlds, what is picked, pointed at and ringed, and what the page is told.
 * ONE LIST OF TRUTH: a world is listed when it is drawn, by the very tests `draw-worlds.ts` draws it by. The words are the EDIT card's own (`edit-model.ts`), asked once a visit and again when something there has changed.
 */
import type { Values } from '../knobs';
import { swallowsTo } from '../starfieldplus/draw-ends';
import { bodiesOf } from '../starfieldplus/layers';
import { zoomMoons } from '../starfieldplus/framing';
import { canVisit, gone } from '../starfieldplus/loose';
import { PICKER_SET, pickerHas } from '../starfieldplus/picker';
import { DWARF, GONE, massOf, sunRadiusOf } from '../starfieldplus/powers';
import { goTo } from '../starfieldplus/flights';
import { num, orbitTime, rushMode, type StarState, type Visit } from '../starfieldplus/state';
import { AGE_COOL, heatSeen, sunHere } from '../starfieldplus/sun-now';
import { companionsOf } from '../starfieldplus/draw-lists';
import { sunIn } from '../starfieldplus/whereabouts';
import { MOON_LETTERS, NOWHERE, plainLine, sunWords, worldsWords, type ListedWorld, type SunLook, type SystemSays } from '../system-list';
import { cardOf, classOfKelvin, kelvinOf, makeEditState, type Card } from './edit-model';
import { readRow } from './edit-type';

/** How long after one arrives the names and the list come, and how long they take (seconds). */
export const COMES = { after: 0.4, over: 0.4 };
/** Nearer a world than this many of its radii there is neither list nor name: its air begins, and the ground's camera takes over. */
const CLEAR_OF_GROUND = 2.4;

/** What a sky's picker stands at. `shown`: from -1 (not yet waited) over 0 (waited) to 1 (all there). `over`: pointed at in the list (-2: nothing). */
export type Homed = { system: number; planet: number; name: string };
export type Picker = { k: number; visit: Visit | null; clock: number; shown: number; over: number; moon: number; sign: string; says: SystemSays; told: string };
const OF = new WeakMap<StarState, Picker>();
export function pickerOf(galaxy: StarState): Picker {
  let it = OF.get(galaxy);
  if (it === undefined) OF.set(galaxy, (it = { k: -1, visit: null, clock: galaxy.clock, shown: -1, over: -2, moon: -1, sign: '', says: NOWHERE, told: '' }));
  return it;
}

/** The system to be read now (-1: none): one is at a sun or a world of it or between two of them, clear of the ground, and nothing else has the sky. */
export function readHere(galaxy: StarState, values: Values): number {
  const { visit } = galaxy;
  if (visit === null || visit.heart !== undefined || visit.spot !== undefined || rushMode(values) || galaxy.rushing) return -1;
  if ((visit.terrain ?? null) !== null || (visit.deck !== undefined && visit.deck < CLEAR_OF_GROUND)) return -1;
  return gone(galaxy.sb, visit.system) ? -1 : visit.system;
}

/** Whether world `p` of system `k` is drawn: `draw-worlds.ts`'s own tests. `most`: PLANETS EACH. */
export function worldDrawn(galaxy: StarState, k: number, p: number, most: number, swallows: number): boolean {
  const planet = galaxy.systems[k].planets[p];
  return planet !== undefined && p < most && planet.gone !== true && planet.lost !== true && !(swallows > 0 && planet.a < swallows);
}
const swallowedTo = (galaxy: StarState, k: number): number => {
  const sun = sunHere(galaxy, k);
  return sun === null ? 0 : swallowsTo(galaxy.systems[k], sun, sunIn(galaxy));
};
const lookOf = (galaxy: StarState, k: number): SunLook => {
  const sun = sunHere(galaxy, k);
  if (galaxy.sb.how[k] === DWARF || sun?.state === 'ember') return 'dwarf';
  if (sun?.state === 'gone') return 'gone';
  return sun !== null && sun.size > 1.5 ? 'swelling' : 'shining';
};

/** How hot sun `k` looks (a partner of it: `share` of its weight): by its own years, as its light is drawn. */
const heatOf = (galaxy: StarState, k: number, dealt: number, share = 0): number => heatSeen(galaxy, k, dealt, share) * (1 - AGE_COOL * (galaxy.age ?? 0));
const classOf = (heat: number): string => classOfKelvin(kelvinOf(heat));

/** What the list would say differently for: said as one word, compared and no more. (Its sun's heat by its class: it cools by a hair each moment.) */
function signOf(galaxy: StarState, k: number, values: Values, edits: number, home: Homed | null): string {
  const { sb } = galaxy, most = Math.round(num(values, 'planets')), swallows = swallowedTo(galaxy, k), { planets } = galaxy.systems[k];
  let worlds = '';
  for (let p = 0; p < planets.length; p += 1) {
    worlds += worldDrawn(galaxy, k, p, most, swallows) ? (canVisit(sb, k, p) ? '1' : 's') : '0';
    for (const moon of planets[p].moons) if (moon.lost === true) worlds += 'l';
  }
  return `${k}|${worlds}|${sb.how[k]}|${Math.round(sb.grown[k] * 100)}|${lookOf(galaxy, k)}|${classOf(heatOf(galaxy, k, galaxy.systems[k].heat))}|${values.moons === true}|${edits}|${home?.system === k ? `${home.planet} ${home.name}` : ''}`;
}

const FACTS: readonly (readonly [string, string, string])[] = [['year', 'YEAR', 'YEARS'], ['radius', 'SIZE', 'EARTHS']];
/** Two of the EDIT card's rows, read as that card reads them. (Not its warmth: it goes by the sun alone, and says 170 degrees of a world whose ground is green. Nor its day.) */
function factsOf(card: Card): ListedWorld['facts'] {
  return FACTS.flatMap(([key, label, word]) => {
    const text = readOff(card, key, word);
    return text === null ? [] : [{ label, text }];
  });
}
/** One of its rows, in the unit named. */
function readOff(card: Card, key: string, word: string): string | null {
  const row = card.rows.find((each) => each.key === key);
  if (row === undefined) return null;
  const { text, unit } = readRow(row, Math.max(0, row.units?.findIndex((each) => each.word === word) ?? 0));
  return `${text} ${unit?.word ?? row.unit}`.trim();
}

function sayAll(galaxy: StarState, k: number, values: Values, home: Homed | null): SystemSays {
  const system = galaxy.systems[k], { sb } = galaxy;
  const state = makeEditState(galaxy.systems, bodiesOf(galaxy.systems), k, orbitTime(galaxy, k), { m: massOf(sb, system, k) / system.mass, r: sunRadiusOf(sb, system, k) / system.radius });
  const most = Math.round(num(values, 'planets')), swallows = swallowedTo(galaxy, k);
  const worlds: ListedWorld[] = [];
  system.planets.forEach((planet, p) => {
    if (!worldDrawn(galaxy, k, p, most, swallows)) return;
    const card = cardOf(state, `s${k}p${p}`);
    if (card === null) return;
    const moons = values.moons === true ? planet.moons.flatMap((moon, m) => (moon.lost === true || m >= 12 ? [] : [{ m, letter: MOON_LETTERS[m] }])) : [];
    // (The world somebody has made their home carries its own name.)
    const name = home !== null && home.system === k && home.planet === p && home.name !== '' ? home.name : card.name;
    worlds.push({ p, name, line: plainLine(card.line, readOff(card, 'distance', 'AU') ?? 'FAR'), facts: factsOf(card), moons, still: !canVisit(sb, k, p) });
  });
  const look = lookOf(galaxy, k);
  const other = companionsOf(system)?.find((c) => c.shows !== undefined);
  const second = other === undefined ? '' : ` · A SECOND SUN, ${sunWords(classOf(heatOf(galaxy, k, other.heat, other.mass / system.mass)), 'shining').replace(' STAR', '')}`;
  return { k, name: system.name, line: `${sunWords(classOf(heatOf(galaxy, k, system.heat)), look)}${second} · ${worldsWords(worlds.length)}`, worlds, picked: -1, moon: -1, up: false };
}

/** Whether what the view is on is in the picture just made; on the way to it that is not asked. */
function lookedAtDrawn(galaxy: StarState, k: number): boolean {
  const { visit } = galaxy;
  return visit === null || visit.arrive < 1 || !Number.isNaN(visit.planet < 0 ? galaxy.lastX[k] : galaxy.pickX[visit.planet]);
}

/** Whether what is under a hand ([system, world]) wears its whole name in the sky just now. */
export function saysName(galaxy: StarState, under: readonly [number, number] | null): boolean {
  const it = OF.get(galaxy);
  return under !== null && it !== undefined && pickerHas('names') && it.shown > 0 && under[0] === it.k;
}

/** Once a picture, before its names: what is read, and how far it has come. `near`: in the system or at a world of it (`scaleOf` 2 or 3); `edits`: the EDIT card's count of changes. */
export function pickerStep(galaxy: StarState, values: Values, near: boolean, still: boolean, edits: number, home: Homed | null = null): Picker {
  const it = pickerOf(galaxy), k = PICKER_SET.hushed ? -1 : readHere(galaxy, values);
  const dt = Math.max(0, galaxy.clock - it.clock);
  it.clock = galaxy.clock;
  if (k >= 0 && k !== it.k) Object.assign(it, { k, shown: -1, over: -2, moon: -1 });
  if (galaxy.visit !== it.visit) [it.visit, it.moon] = [galaxy.visit, -1];
  // (Come to, and not drawn: there is nothing here to read.)
  const wanted = k >= 0 && near && lookedAtDrawn(galaxy, k);
  if (still) it.shown = wanted ? 1 : -1;
  else if (wanted) it.shown = Math.min(1, it.shown + dt / (it.shown < 0 ? COMES.after : COMES.over));
  else it.shown = it.shown > 0 ? Math.max(0, it.shown - dt / COMES.over) : -1;
  if (k < 0) {
    it.over = -2;
    it.sign = '';
    if (it.shown <= 0) [it.k, it.says] = [-1, NOWHERE];
    else if (it.says.up) it.says = { ...it.says, up: false };
    return it;
  }
  const sign = signOf(galaxy, k, values, edits, home);
  if (sign !== it.sign) [it.sign, it.says] = [sign, sayAll(galaxy, k, values, home)];
  const picked = galaxy.visit?.planet ?? -1, up = wanted && it.shown >= 0;
  if (it.says.picked !== picked || it.says.moon !== it.moon || it.says.up !== up) it.says = { ...it.says, picked, moon: it.moon, up };
  return it;
}

/** What the page is told, when it is another than the last (undefined: nothing new). Put away, it is told so once. */
export function pickerSays(galaxy: StarState | null, memory: { told: SystemSays | null }): SystemSays | undefined {
  const says = galaxy === null || !pickerHas('list') ? NOWHERE : (OF.get(galaxy)?.says ?? NOWHERE);
  if (memory.told === says || (memory.told === null && says === NOWHERE)) return undefined;
  memory.told = says;
  return says;
}

/** What is pointed at in the list (-2: nothing any more). */
export function overSaid(galaxy: StarState, over: number): void {
  pickerOf(galaxy).over = Number.isInteger(over) && over >= -2 ? over : -2;
}

/** A card pressed: there, as large as on any arrival; the sun's: back out to the whole family. */
export function pickWorld(galaxy: StarState, p: number, values: Values): boolean {
  const { visit } = galaxy, k = readHere(galaxy, values);
  if (visit === null || k < 0 || !Number.isInteger(p) || p < -1) return false;
  if (p >= 0 && (!worldDrawn(galaxy, k, p, Math.round(num(values, 'planets')), swallowedTo(galaxy, k)) || !canVisit(galaxy.sb, k, p))) return false;
  if (p < 0 && galaxy.sb.how[k] === GONE) return false;
  if (visit.planet !== p) goTo(galaxy, k, values, p);
  else if (visit.arrive >= 1) visit.zoom = p < 0 ? 1 : (visit.first ?? 1);
  return true;
}

/** A moon's key: back until all the moons of the world one is at are in view, and that one ringed. */
export function pickMoon(galaxy: StarState, m: number, values: Values): boolean {
  const { visit } = galaxy, it = pickerOf(galaxy);
  if (visit === null || visit.planet < 0 || readHere(galaxy, values) < 0) return false;
  const moon = galaxy.systems[visit.system].planets[visit.planet].moons[m];
  if (moon === undefined || moon.lost === true) return false;
  it.moon = it.moon === m ? -1 : m;
  const zoom = zoomMoons(galaxy, visit, values);
  if (it.moon >= 0 && zoom !== null && visit.arrive >= 1) visit.zoom = zoom;
  return true;
}
