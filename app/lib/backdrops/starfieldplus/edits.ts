/**
 * BODY EDITOR B1 (OMEGA-STRUCTURE's BODY-EDITOR.md, "LOOK EDITS STAY ON THE RAILS"; Luke, 2026-12-12: the rework, all four
 * answers as picked): EDIT's rows that change only how a body looks (SIZE, SURFACE, CLASS, AIR, RINGS, a world's TYPE, SPIN,
 * AXIS) are set on the system in place, the way TURNS sets spin (`turns.ts`), so the system stays on its rails: the visit, the
 * name, the rings and the ground carry on and nothing is set loose.
 *
 * Written where the sky reads them every frame: a sun's size and heat on its system (and its `Sun` in the body list), a
 * planet's size and ring on its `Planet`, a drawn moon's size on its `Moon`, and every world's numbers on its body in the body
 * list (`layers.ts`'s, the one EDIT's card reads). A world's air is drawn from its size unless an edit set it (`skyAir`). The
 * made values are kept the first time a thing is changed, for `[ RESET ]` (`resetLook`).
 *
 * Not made again here: the weather's conditions and a visited world's ground (climate.ts, terrain) keep the world as made
 * until the page reloads.
 */
import type { Body, BodyKind } from './bodies';
import { airOf } from './closeup';
import { bodiesOf } from './layers';
import { resetTurning, setTurning } from './turns';
import type { Planet, StarSystem } from './universe';

/** What a look edit sets (each left out is left as it is). Size in the universe's units; `type` the card's own word. */
export type Look = { radius?: number; heat?: number; air?: number; rings?: boolean; kind?: BodyKind; type?: string; spin?: number; axis?: number };

/** A thing changed, with its fields as the universe made them. */
type Made = { target: object; was: Record<string, unknown> };

/** Per universe, per system: everything a look edit changed, as made. */
const made = new WeakMap<readonly StarSystem[], Map<number, Made[]>>();
/** A world's air as an edit set it (the sky's own: from its size and tone). */
const airs = new WeakMap<Planet, number>();
/** A world's TYPE as the card's word, when an edit set it (the body list has no ICE: a cold rock is ice). */
const typed = new WeakMap<Body, string>();

/** Bumped by every look edit and every RESET of one: what keeps a number worked out from a look can tell it is stale. */
export const LOOK = { version: 0 };

function keep(systems: readonly StarSystem[], k: number, target: object, fields: readonly string[]): void {
  let all = made.get(systems);
  if (all === undefined) made.set(systems, (all = new Map()));
  let list = all.get(k);
  if (list === undefined) all.set(k, (list = []));
  if (list.some((one) => one.target === target)) return;
  const record = target as Record<string, unknown>;
  list.push({ target, was: Object.fromEntries(fields.map((f) => [f, record[f]])) });
}

const BODY_FIELDS = ['radius', 'air', 'rings', 'kind', 'locked'] as const;

/**
 * EDIT, live: body `id` of system `k` (`s17` its sun, `s17p2` a planet, `s17p2m0` a moon) set to `look` from now on, on its
 * rails. False when the id is not one a look edit reaches (a twin's second sun, an added body): the caller sets it loose.
 */
export function setLook(systems: readonly StarSystem[], k: number, id: string, look: Look): boolean {
  const system = systems[k];
  const list = bodiesOf(systems)[k];
  if (system === undefined || list === undefined) return false;
  const at = /^s(\d+)(?:p(\d+)(?:m(\d+))?)?$/.exec(id);
  if (at === null || Number(at[1]) !== k) return false;
  LOOK.version += 1;
  if (at[2] === undefined) {
    const sun = list.suns[0];
    keep(systems, k, system, ['radius', 'heat']);
    if (sun !== undefined) keep(systems, k, sun, ['radius', 'heat']);
    if (look.radius !== undefined) system.radius = look.radius;
    if (look.heat !== undefined) system.heat = look.heat;
    if (sun !== undefined) Object.assign(sun, { radius: system.radius, heat: system.heat });
    return true;
  }
  const p = Number(at[2]);
  const m = at[3] === undefined ? -1 : Number(at[3]);
  const planet = system.planets[p];
  const body = list.bodies.find((b) => b.planet === p && b.moon === m);
  if (planet === undefined || body === undefined) return false;
  keep(systems, k, body, BODY_FIELDS);
  if (m < 0) {
    keep(systems, k, planet, ['radius', 'ring']);
    if (look.radius !== undefined) planet.radius = look.radius;
    if (look.rings !== undefined) planet.ring = look.rings;
    if (look.air !== undefined) airs.set(planet, look.air);
  } else {
    const moon = planet.moons[m];
    if (moon !== undefined) {
      keep(systems, k, moon, ['radius']);
      if (look.radius !== undefined) moon.radius = look.radius;
    }
  }
  if (look.radius !== undefined) body.radius = look.radius;
  if (look.air !== undefined) body.air = look.air;
  if (look.rings !== undefined) body.rings = look.rings;
  if (look.kind !== undefined) body.kind = look.kind;
  if (look.type !== undefined) typed.set(body, look.type);
  // SPIN and AXIS through TURNS (T5 folds in here), which keeps its own made values.
  if (m < 0 && (look.spin !== undefined || look.axis !== undefined)) setTurning(systems, k, p, look.spin ?? body.spin, look.axis ?? body.axis);
  else if (look.spin !== undefined || look.axis !== undefined) Object.assign(body, { spin: look.spin ?? body.spin, axis: look.axis ?? body.axis });
  return true;
}

/** EDIT's `[ RESET ]`: every look edit of system `k` undone, each thing as the universe made it. */
export function resetLook(systems: readonly StarSystem[], k: number): void {
  const list = made.get(systems)?.get(k);
  resetTurning(systems, k);
  if (list === undefined) return;
  LOOK.version += 1;
  for (const { target, was } of list) {
    Object.assign(target, was);
    airs.delete(target as Planet);
    typed.delete(target as Body);
  }
  made.get(systems)?.delete(k);
}

/** The air the sky draws round a world: as an edit set it, else from its size and tone (`closeup.ts`'s `airOf`). */
export const skyAir = (planet: Planet): number => airs.get(planet) ?? airOf(planet.radius, planet.tone);

/** A world's TYPE as the card's word, when a look edit set it (undefined: as the body list has it). */
export const lookType = (body: Body): string | undefined => typed.get(body);
