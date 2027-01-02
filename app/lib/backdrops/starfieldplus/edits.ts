/**
 * BODY EDITOR B1 (OMEGA-STRUCTURE's BODY-EDITOR.md, "LOOK EDITS STAY ON THE RAILS"; Luke, 2026-12-12: the rework, all four
 * answers as picked): EDIT's rows that change only how a body looks (SIZE, SURFACE, CLASS, AIR, RINGS, a world's TYPE, SPIN,
 * AXIS) are set on the system in place, the way TURNS sets spin (`turns.ts`), so the system stays on its rails: the visit, the
 * name, the rings and the ground carry on and nothing is set loose.
 *
 * BODY EDITOR B2 ("RAIL RE-FIT"): a MASS, and a planet's or moon's DISTANCE, STRETCH, TILT, SPEED, HEADING or CLIMB, are set
 * here too: a body's new rail (`rail`, the ellipse `edit-model.ts`'s `refit` made from its place and speed now) and a body's
 * new mass (`mass`: a sun's on its system, so the sky's own pull follows; a world's kept here for the card, `lookMass`).
 *
 * Written where the sky reads them every frame: a sun's size, heat and mass on its system (and its `Sun` in the body list), a
 * planet's size, ring and rail on its `Planet`, a drawn moon's size and rail on its `Moon` (a data-only moon's rail on its
 * body), and every world's numbers on its body in the body list (`layers.ts`'s, the one EDIT's card reads). A world's air is
 * drawn from its size unless an edit set it (`skyAir`). The made values are kept the first time a thing is changed, for
 * `[ RESET ]` (`resetLook`, which puts back the rails and masses too).
 *
 * Not made again here: the weather's conditions and a visited world's ground (climate.ts, terrain) keep the world as made
 * until the page reloads.
 */
import type { Body, BodyKind } from './bodies';
import { airOf } from './closeup';
import { ownAir } from './terrain/climate-first';
import { bodiesOf } from './layers';
import { resetTurning, setTurning, turnIn, turningNow, turnOut } from './turns';
import type { Orbit, Planet, StarSystem } from './universe';

/**
 * What an edit on the rails sets (each left out is left as it is). Size and mass in the universe's own units (a world's mass
 * the card's); `type` the card's own word; `rail` a planet's or moon's new ellipse round what it goes round.
 */
export type Look = { radius?: number; heat?: number; air?: number; rings?: boolean; kind?: BodyKind; type?: string; spin?: number; axis?: number; mass?: number; rail?: Orbit };

/** A thing changed, with its fields as the universe made them. */
type Made = { target: object; was: Record<string, unknown> };

/** Per universe, per system: everything a look edit changed, as made. */
const made = new WeakMap<readonly StarSystem[], Map<number, Made[]>>();
/** A world's air as an edit set it (the sky's own: from its size and tone). */
const airs = new WeakMap<Planet, number>();
/** A world's TYPE as the card's word, when an edit set it (the body list has no ICE: a cold rock is ice). */
const typed = new WeakMap<Body, string>();
/** A world's mass as an edit set it (the card's own: made, it is the mass a world of its size holds its moons with). */
const masses = new WeakMap<Body, number>();

/** Whether a world was made a banded one (its size over 0.36), kept once its size or TYPE can be edited: more MASS must not take its ground. */
const bands = new WeakMap<Planet, boolean>();
/** Whether the sky draws a world banded, as a gas giant, and not with ground: as it was made, or as its TYPE was set. */
export const isBanded = (planet: Planet): boolean => bands.get(planet) ?? planet.radius > 0.36;

/** Bumped by every look edit and every RESET of one: what keeps a number worked out from a look can tell it is stale. */
export const LOOK = { version: 0 };

/** `target`'s `fields` kept as made, the first time each is about to change (a field kept already is not kept again). */
function keep(systems: readonly StarSystem[], k: number, target: object, fields: readonly string[]): void {
  let all = made.get(systems);
  if (all === undefined) made.set(systems, (all = new Map()));
  let list = all.get(k);
  if (list === undefined) all.set(k, (list = []));
  const record = target as Record<string, unknown>;
  const one = list.find((m) => m.target === target);
  if (one === undefined) list.push({ target, was: Object.fromEntries(fields.map((f) => [f, record[f]])) });
  else for (const f of fields) if (!(f in one.was)) one.was[f] = record[f];
}

const BODY_FIELDS = ['radius', 'air', 'rings', 'kind', 'locked'] as const;
const RAIL_FIELDS = ['a', 'e', 'px', 'py', 'pz', 'qx', 'qy', 'qz', 'm0', 'n'] as const;

/** Rail `rail` written on `target` (a `Planet`, a `Moon` or a data-only moon's own `Orbit`), kept as made first. */
function setRail(systems: readonly StarSystem[], k: number, target: Orbit, rail: Orbit): void {
  keep(systems, k, target, RAIL_FIELDS);
  for (const f of RAIL_FIELDS) target[f] = rail[f];
}

/** Everything of system `k` an edit can touch, and which fields of it. */
function touched(systems: readonly StarSystem[], k: number): [target: object, fields: readonly string[]][] {
  const list = bodiesOf(systems)[k];
  const out: [object, readonly string[]][] = [[systems[k], ['radius', 'heat', 'mass']]];
  if (list?.suns[0] !== undefined) out.push([list.suns[0], ['radius', 'heat', 'mass']]);
  for (const planet of systems[k].planets) {
    out.push([planet, [...RAIL_FIELDS, 'radius', 'ring']]);
    for (const moon of planet.moons) out.push([moon, [...RAIL_FIELDS, 'radius']]);
  }
  for (const body of list?.bodies ?? []) {
    out.push([body, [...BODY_FIELDS, 'starDistance']]);
    if (body.orbit !== undefined) out.push([body.orbit, RAIL_FIELDS]);
  }
  return out;
}

/** Everything of system `k` an edit can touch kept as made now, before `loose.ts` writes it from bodies off their rails (a thing kept already is not kept again). */
export function keepMade(systems: readonly StarSystem[], k: number): void {
  for (const [target, fields] of touched(systems, k)) keep(systems, k, target, fields);
  for (const planet of systems[k].planets) if (!bands.has(planet)) bands.set(planet, planet.radius > 0.36);
}

/**
 * EDIT's `[ UNDO ]` (BODY EDITOR B8): system `k` as it is on its rails now, every number, rail and look an edit can touch, and the way to put that back.
 * What the universe made of it stays kept: `[ RESET ]` after an undo still goes all the way.
 */
export function railsNow(systems: readonly StarSystem[], k: number): () => void {
  const fields = touched(systems, k).map(([target, names]) => ({ target, was: Object.fromEntries(names.map((f) => [f, (target as Record<string, unknown>)[f]])) }));
  const worlds = systems[k].planets.map((planet) => ({ planet, air: airs.get(planet), band: bands.get(planet) }));
  const all = (bodiesOf(systems)[k]?.bodies ?? []).map((body) => ({ body, type: typed.get(body), mass: masses.get(body), spin: body.spin, axis: body.axis }));
  const turning = turningNow(systems, k);
  return () => {
    keepMade(systems, k);
    for (const { target, was } of fields) Object.assign(target, was);
    for (const w of worlds) {
      putIn(airs, w.planet, w.air);
      putIn(bands, w.planet, w.band);
    }
    for (const b of all) {
      Object.assign(b.body, { spin: b.spin, axis: b.axis });
      putIn(typed, b.body, b.type);
      putIn(masses, b.body, b.mass);
    }
    turning();
    LOOK.version += 1;
  };
}
/** `value` kept for `at`, or nothing. */
const putIn = <K extends object, V>(map: WeakMap<K, V>, at: K, value: V | undefined): void => void (value === undefined ? map.delete(at) : map.set(at, value));

const ID = /^s(\d+)(?:p(\d+)(?:m(\d+))?)?$/;

/** Whether `setLook` reaches body `id` of system `k` (not a twin's second sun, not an added body, a body that is there). */
export function reaches(systems: readonly StarSystem[], k: number, id: string): boolean {
  const system = systems[k];
  const list = bodiesOf(systems)[k];
  const at = ID.exec(id);
  if (system === undefined || list === undefined || at === null || Number(at[1]) !== k) return false;
  if (at[2] === undefined) return true;
  const p = Number(at[2]);
  const m = at[3] === undefined ? -1 : Number(at[3]);
  return system.planets[p] !== undefined && list.bodies.some((b) => b.planet === p && b.moon === m);
}

/**
 * EDIT, live: body `id` of system `k` (`s17` its sun, `s17p2` a planet, `s17p2m0` a moon) set to `look` from now on, on its
 * rails. False when the id is not one an edit on the rails reaches (`reaches`): the caller sets it loose.
 */
export function setLook(systems: readonly StarSystem[], k: number, id: string, look: Look): boolean {
  if (!reaches(systems, k, id)) return false;
  const system = systems[k];
  const list = bodiesOf(systems)[k];
  const at = ID.exec(id) as RegExpExecArray;
  LOOK.version += 1;
  if (at[2] === undefined) {
    const sun = list.suns[0];
    keep(systems, k, system, ['radius', 'heat', 'mass']);
    if (sun !== undefined) keep(systems, k, sun, ['radius', 'heat', 'mass']);
    if (look.radius !== undefined) system.radius = look.radius;
    if (look.heat !== undefined) system.heat = look.heat;
    if (look.mass !== undefined) system.mass = look.mass;
    if (sun !== undefined) Object.assign(sun, { radius: system.radius, heat: system.heat, mass: system.mass });
    return true;
  }
  const p = Number(at[2]);
  const m = at[3] === undefined ? -1 : Number(at[3]);
  const planet = system.planets[p];
  const body = list.bodies.find((b) => b.planet === p && b.moon === m) as Body;
  keep(systems, k, body, BODY_FIELDS);
  if (m < 0) {
    if (!bands.has(planet)) bands.set(planet, planet.radius > 0.36);
    if (look.kind !== undefined && look.kind !== 'anomaly') bands.set(planet, look.kind === 'gas');
    keep(systems, k, planet, ['radius', 'ring']);
    if (look.radius !== undefined) planet.radius = look.radius;
    if (look.rings !== undefined) planet.ring = look.rings;
    if (look.air !== undefined) airs.set(planet, look.air);
    if (look.rail !== undefined) {
      setRail(systems, k, planet, look.rail);
      // How far out from its sun it and its moons are (the body list's), as its new rail has it.
      for (const one of list.bodies) {
        if (one.planet !== p) continue;
        keep(systems, k, one, ['starDistance']);
        one.starDistance = look.rail.a;
      }
    }
  } else {
    const moon = planet.moons[m];
    if (moon !== undefined) {
      keep(systems, k, moon, ['radius']);
      if (look.radius !== undefined) moon.radius = look.radius;
    }
    const rail = body.orbit ?? moon;
    if (look.rail !== undefined && rail !== undefined) setRail(systems, k, rail, look.rail);
  }
  if (look.radius !== undefined) body.radius = look.radius;
  if (look.air !== undefined) body.air = look.air;
  if (look.rings !== undefined) body.rings = look.rings;
  if (look.kind !== undefined) body.kind = look.kind;
  if (look.type !== undefined) typed.set(body, look.type);
  if (look.mass !== undefined) masses.set(body, look.mass);
  // SPIN and AXIS through TURNS (T5 folds in here), which keeps its own made values.
  if (m < 0 && (look.spin !== undefined || look.axis !== undefined)) setTurning(systems, k, p, look.spin ?? body.spin, look.axis ?? body.axis);
  else if (look.spin !== undefined || look.axis !== undefined) {
    // (A moon's has no made values of its own there: kept here, for `[ RESET ]` and a saved scene.)
    keep(systems, k, body, ['spin', 'axis']);
    Object.assign(body, { spin: look.spin ?? body.spin, axis: look.axis ?? body.axis });
  }
  return true;
}

/**
 * How every world of system `k` looks now (its air, ring, kind, TYPE, spin and axis), and the way to put that back: what is set
 * while the system is off its rails is written here too, and goes with a rewind to when it was on them.
 */
export function looksNow(systems: readonly StarSystem[], k: number): () => void {
  const worlds = systems[k].planets.map((planet) => ({ planet, ring: planet.ring, air: airs.get(planet), band: bands.get(planet) }));
  const all = (bodiesOf(systems)[k]?.bodies ?? []).map((body) => ({ body, typed: typed.get(body), was: { kind: body.kind, air: body.air, rings: body.rings, spin: body.spin, axis: body.axis, locked: body.locked } }));
  return () => {
    for (const w of worlds) {
      w.planet.ring = w.ring;
      putIn(airs, w.planet, w.air);
      putIn(bands, w.planet, w.band);
    }
    for (const b of all) {
      Object.assign(b.body, b.was);
      putIn(typed, b.body, b.typed);
    }
    LOOK.version += 1;
  };
}

/** EDIT's `[ RESET ]`: every edit on the rails of system `k` undone (looks, rails, masses), each thing as the universe made it. */
export function resetLook(systems: readonly StarSystem[], k: number): void {
  const list = made.get(systems)?.get(k);
  resetTurning(systems, k);
  if (list === undefined) return;
  LOOK.version += 1;
  for (const { target, was } of list) {
    Object.assign(target, was);
    airs.delete(target as Planet);
    bands.delete(target as Planet);
    typed.delete(target as Body);
    masses.delete(target as Body);
  }
  made.get(systems)?.delete(k);
}

/* ------------------------------------------------------------------------------------- BODY EDITOR B10: kept in a saved scene */

/** What is set on one body of a system on its rails, as plain data: its `Look`, and beside it whether it is drawn banded and how far round it had turned (`KeptTurn`). */
export type KeptLook = Look & { k: number; id: string; band?: boolean; on?: number };

const NUMBERS = { radius: 0, heat: 0, air: 0, mass: 0, spin: -Infinity, axis: -Infinity } as const;
const KINDS: readonly string[] = ['rocky', 'gas', 'moon', 'metal', 'anomaly'] satisfies BodyKind[];
const TYPES: readonly string[] = ['rock', 'ice', 'gas', 'metal', 'anomaly'];
const isNum = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

/** An ellipse out of a saved scene, or null. */
export function readRail(raw: unknown): Orbit | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const rail = {} as Orbit;
  for (const f of RAIL_FIELDS) {
    const n = (raw as Record<string, unknown>)[f];
    if (!isNum(n)) return null;
    rail[f] = n;
  }
  return rail.a > 0 && rail.e >= 0 && rail.e < 1 ? rail : null;
}
/** An ellipse as plain numbers. */
export const railOut = (from: Orbit): Orbit => Object.fromEntries(RAIL_FIELDS.map((f) => [f, from[f]])) as unknown as Orbit;

/** A look out of a saved scene: what in it is none is left out. */
export function readLook(raw: unknown): Look {
  const look: Look = {};
  if (typeof raw !== 'object' || raw === null) return look;
  const from = raw as Record<string, unknown>;
  for (const f of Object.keys(NUMBERS) as (keyof typeof NUMBERS)[]) {
    const n = from[f];
    if (isNum(n) && n >= NUMBERS[f] && (n > 0 || (f !== 'radius' && f !== 'mass'))) look[f] = n;
  }
  if (typeof from.rings === 'boolean') look.rings = from.rings;
  if (typeof from.kind === 'string' && KINDS.includes(from.kind)) look.kind = from.kind as BodyKind;
  if (typeof from.type === 'string' && TYPES.includes(from.type)) look.type = from.type;
  const rail = readRail(from.rail);
  if (rail !== null) look.rail = rail;
  return look;
}

/**
 * Every edit on the rails of `systems`, as they stand on them now (`loose.ts`'s `onTheirRails`), body by body: only what differs from what the universe made, so what was put back is no edit.
 * A rail that differs in its width alone is no edit's (one goes with its pace): fate draws a doomed world's in, and does so again by itself (`cyclical/fated-live.ts`).
 */
export function looksOut(systems: readonly StarSystem[]): KeptLook[] {
  const out: KeptLook[] = [];
  for (const [k, list] of made.get(systems) ?? []) {
    const system = systems[k];
    const was = new Map(list.map((m) => [m.target, m.was]));
    const differs = (target: object | undefined, field: string): boolean => {
      const one = target === undefined ? undefined : was.get(target);
      return one !== undefined && field in one && one[field] !== (target as Record<string, unknown>)[field];
    };
    const sun: Look = {};
    for (const f of ['radius', 'heat', 'mass'] as const) if (differs(system, f)) sun[f] = system[f];
    if (Object.keys(sun).length > 0) out.push({ k, id: `s${k}`, ...sun });
    for (const body of bodiesOf(systems)[k]?.bodies ?? []) {
      const { planet: p, moon: m } = body;
      const planet = system.planets[p];
      const id = m < 0 ? `s${k}p${p}` : `s${k}p${p}m${m}`;
      if (planet === undefined || !reaches(systems, k, id)) continue;
      const look: Omit<KeptLook, 'k' | 'id'> = {};
      const rail: Orbit | undefined = m < 0 ? planet : (body.orbit ?? planet.moons[m]);
      if (differs(body, 'radius')) look.radius = body.radius;
      if (differs(body, 'kind')) look.kind = body.kind;
      if (differs(body, 'rings')) look.rings = body.rings;
      const air = m < 0 ? airs.get(planet) : differs(body, 'air') ? body.air : undefined;
      if (air !== undefined) look.air = air;
      const [type, mass] = [typed.get(body), masses.get(body)];
      if (type !== undefined) look.type = type;
      if (mass !== undefined) look.mass = mass;
      if (rail !== undefined && RAIL_FIELDS.some((f) => f !== 'a' && differs(rail, f))) look.rail = railOut(rail);
      if (m < 0) {
        const first = was.get(planet)?.radius;
        const band = bands.get(planet);
        if (band !== undefined && band !== (isNum(first) ? first : planet.radius) > 0.36) look.band = band;
        Object.assign(look, turnOut(systems, k, p) ?? {});
      } else for (const f of ['spin', 'axis'] as const) if (differs(body, f)) look[f] = body[f];
      if (Object.keys(look).length > 0) out.push({ k, id, ...look });
    }
  }
  return out;
}

/** Every edit on the rails of `systems` undone. */
export function resetLooks(systems: readonly StarSystem[]): void {
  for (const k of [...(made.get(systems)?.keys() ?? [])]) resetLook(systems, k);
}

/** One of `looksOut`'s set again on a body that is as made; what is none of this universe's is left out. */
export function lookIn(systems: readonly StarSystem[], raw: unknown): void {
  if (typeof raw !== 'object' || raw === null) return;
  const { k, id, band, on } = raw as Record<string, unknown>;
  if (!isNum(k) || typeof id !== 'string' || !reaches(systems, k, id)) return;
  const { spin, axis, ...look } = readLook(raw);
  const at = ID.exec(id) as RegExpExecArray;
  const moon = at[3] !== undefined;
  setLook(systems, k, id, moon ? { ...look, ...(spin === undefined ? {} : { spin }), ...(axis === undefined ? {} : { axis }) } : look);
  if (at[2] === undefined || moon) return;
  const p = Number(at[2]);
  if (typeof band === 'boolean') bands.set(systems[k].planets[p], band);
  if (spin !== undefined && axis !== undefined) turnIn(systems, k, p, { spin, axis, ...(isNum(on) ? { on } : {}) });
}

/** The air the sky draws round a world: as an edit set it, else from its size and tone (`closeup.ts`'s `airOf`). */
export const skyAir = (planet: Planet): number => airs.get(planet) ?? (bands.get(planet) === true ? undefined : ownAir.get(planet)) ?? airOf(!bands.has(planet) ? planet.radius : isBanded(planet) ? Math.max(planet.radius, 0.3601) : Math.min(planet.radius, 0.36), planet.tone);

/** A world's TYPE as the card's word, when a look edit set it (undefined: as the body list has it). */
export const lookType = (body: Body): string | undefined => typed.get(body);

/** A world's mass as an edit set it (undefined: as made, from its size). */
export const lookMass = (body: Body): number | undefined => masses.get(body);
