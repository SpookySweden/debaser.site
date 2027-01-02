import { applyEdit, addToState, AS_MADE, bookNow, canPaste, cardOf, copyOf, edited, makeEditState, MASS_PER_RADIUS, pasteOn, plainScale, reset, type Card, type Copied, type EditBody, type EditState, type RowKey } from './edit-model';
import type { BodyKind } from '../starfieldplus/bodies';
import { railsNow, reaches, resetLook, setLook, type Look } from '../starfieldplus/edits';
import { bodiesOf } from '../starfieldplus/layers';
import { FATED_COMETS } from './fated-live';
import { addFree, burst, centreOf, DWARF, flash, G, GONE, HOLE, massOf, PLANET, SUN, sunRadiusOf, WHOLE, type Flash, type Free, type Sandbox } from '../starfieldplus/powers';
import { ageStars, attendTo, bodyUnder, freePlace, galaxyCameraOf, orbitTime, seenPlace, type StarState } from '../starfieldplus/sim';
import { livedBy } from '../starfieldplus/sun-now';
import { RATIOS } from '../starfieldplus/stretch';
import { ADDED, canVisit, dropLoose, holdingMass, settleLoose } from '../starfieldplus/loose';
import { leaveVisit } from '../starfieldplus/flights';
import type { Visit } from '../starfieldplus/state';
import { aimCamera, type Vec } from '../starfieldplus/universe';
import { TRIED } from './edit-words';
import type { Palette } from '../engine';
import { aheadOf, aheadWords, drawAhead, type Ahead } from './edit-ahead';
import { keepOn, letGo } from './keep-rails';
import { heldMoons, linkMoon, moonLinkOf, unlinkMoon } from './moon-links';
import { whySun } from './why';

/**
 * CYCLICAL OMEGA's EDIT inside a galaxy (SPEC-starfield-3 push 5, Luke's D6: "make sure that like in universe sandbox 2 you
 * can click on a body to edit its proportions with all the same aspects"). A press on a sun or planet opens its card
 * (`edit-model.ts`'s rows, every aspect the simulation uses); a press on a body POWERS added opens its own. The first edit
 * that changes anything takes the system off its rails into the live sandbox, the way POWERS sets a system loose (R4's
 * `releasePlanets`): the system marked GONE without a spark, and its suns, planets and moons put in as free bodies where they
 * are, moving as they were, so live gravity (`live-step.ts`) moves them from then on: a heavier sun pulls harder, a faster
 * planet takes a wider path, a body made a hole swallows. Later edits set the edited body's numbers on its free body.
 * BODY EDITOR B1: an edit that only changes how a body looks (`isLookEdit`) never takes the system: it is set on the rails in
 * place (`starfieldplus/edits.ts`). `[ RESET ]` takes the free bodies away and puts the system back on its rails, every look as
 * made. Planets pull with R4's planet weight (`0.04
 * + 0.1 r`, scaled by the card's mass against its own), so a world never outweighs its sun in the live sky as the card's
 * moon-holding mass would; its own moons it holds with that moon-holding mass (`holdMoons`), so they keep going round as on
 * their rails.
 */

/** The card the page shows, with whether `[ FOLLOW ]` is offered (a body of a system, on its rails or off them). */
/** BODY EDITOR B8: `undo`: what `[ UNDO ]` takes back next (none: nothing to); `copied`: what `[ PASTE ]` puts here, `fits`: whether it can; `said`: what the last of these keys did. */
export type EditCard = { card: Card; follow: boolean; /** BODY EDITOR B7: where it goes from here, in words. */ ahead?: string; undo?: string; said?: string; copied?: string; fits?: boolean };

export type EditLive = {
  /** The system (-1: a body POWERS added, on its own). */
  k: number;
  id: string;
  es: EditState;
  /** Off its rails into the sandbox (or a lone added body, always). */
  taken: boolean;
  /** Each card body's free body, once taken. */
  bound: Map<string, Free>;
  /** BODY EDITOR B8: what `[ UNDO ]`, `[ COPY ]` or `[ PASTE ]` just did, in words, till the next change. */
  said?: string;
  /** BODY EDITOR B9: the edit under way is `[ BLOW UP ]`. */
  blows?: boolean;
  /** ...and the last body ended so, for its card. */
  ended?: { id: string; blown: boolean };
  /** BODY EDITOR B7: a row's value tried while its slider is held, the card's bodies as they would be, and where this one would go. */
  trying?: { key: RowKey; value: number; es: EditState; ahead: Ahead | null };
  /** ...and where a loose one goes as it is, worked out again every so many cards. */
  goes?: { id: string; ahead: Ahead | null; cards: number };
  /** A lone added body as it was when its card opened, for `[ RESET ]`. */
  was: { kind: number; m: number; r: number; heat: number; vx: number; vy: number; vz: number } | null;
  /** Bumped by every change; the page is sent the card when it differs from `sent`, and every `LIVE_EVERY` steps while taken. */
  version: number;
  sent: number;
  since: number;
  /**
   * Where the camera sat against a body of the system when it was taken, and how it looked: held there while the card is open
   * (STARFIELDPLUS leaves a visit whose system is GONE, and the camera would fly off), so the system edited stays in view.
   * BODY EDITOR F1: the body (`id`) is the planet the visit was on, else the sun, so a planet's mass edit keeps that planet
   * where it was on the screen; `[ FOLLOW ]` moves it to the card's body. Gone (swallowed), it falls back to the sun.
   */
  hold?: Hold | null;
  /** BODY EDITOR B6: the visit the camera was taken from (the world it was on has lit or fallen in, or its sun is no sun): gone on with once it is itself again, and by `[ RESET ]`. */
  visit?: Visit | null;
  /** ...and the visit as it was at the last step: one the sky has just ended because its system's sun is gone. */
  seen?: Visit | null;
  /** How its sun was when the system was taken, for `[ RESET ]`: WHOLE or a DWARF (`aged`: by its galaxy's age), and what it had grown by swallowing. */
  sun?: { how: number; aged: boolean; grown: number };
};

/** `wide` (BODY EDITOR B6): `[ FOLLOW ]` on a loose sun, its whole system in sight: held on where the sun is among its worlds. */
export type Hold = { id: string; dx: number; dy: number; dz: number; yaw: number; pitch: number; wide?: true };

/** Steps between cards sent while the bodies move freely (their numbers change every step; ten a second is plenty). */
export const LIVE_EVERY = 6;

const KIND_OF: Record<string, number> = { hole: HOLE, star: SUN, dwarf: SUN };
const kindOf = (b: EditBody): number => KIND_OF[b.type] ?? PLANET;
/** R4's planet weight (`releasePlanets`: 0.04 + 0.1 r), times the card's mass against the mass a planet of that size holds. */
const planetPull = (b: EditBody): number => (b.m * (0.04 + 0.1 * b.r)) / (MASS_PER_RADIUS * b.r);
/**
 * A moon's weight (2026-12-12): R4's without its floor, `0.1 r` at the card's mass for its size. With the floor a moon of 0.09
 * weighed 0.049 against its planet's 0.078 (system 93: its two moons met, the pair outweighed the planet and swallowed it in
 * three seconds); without it a moon is always lighter than its planet while its card mass is (0.1 r < 0.04 + 0.1 R for r < R).
 */
const MOON_PULL = 0.1 / MASS_PER_RADIUS;
const pullOfBody = (b: EditBody): number => (kindOf(b) !== PLANET || plainScale(b) ? b.m : b.role === 'moon' ? b.m * MOON_PULL : planetPull(b));
const alive = (sb: Sandbox, f: Free | undefined): f is Free => f !== undefined && f.alive && sb.free.includes(f);
/** BODY EDITOR F4: the card's mass for a free body (a planet's through the inverse of `planetPull`; a moon's, of its weight; a sun gone dark weighs plainly, `plain`). */
const cardMassOf = (f: Free, moon = false, plain = false): number => (f.kind !== PLANET || plain ? f.m : moon ? f.m / MOON_PULL : holdingMass(f));

/**
 * A planet holds its own moons (the coordinator, 2026-12-12, option 1: "A planet holds its own moons with its moon-holding mass
 * and pulls everything else with R4's"). The moons were laid round their planet for its card mass (4 a unit of radius: 1.52 for
 * system 93's planet of 0.38, heavier than its sun's 1.157); in the sky it weighs R4's 0.078, and the space round it where
 * its pull beats the sun's (its Hill radius) was too small for where they are: system 93's two moons sat at 0.62 and 0.81 of
 * it (a moon going the planet's way stays only inside about half), so one drifted off and one fell in. Now, each substep,
 * a moon is pulled toward its own planet by the rest of the card's mass (card mass less sky weight), half before the sky's
 * own step and half after (`dive.ts`'s stepper), so the moons keep the speed and the place they had on their rails. Only
 * moons feel the extra; the planet pulls everything else, and is pulled back, by its sky weight. Each moon of a system taken
 * off its rails is linked to its planet and its system (`moon-links.ts`) until its `[ RESET ]` takes it away; a saved scene
 * keeps the links, so a loaded one holds its moons the same.
 */
/** Softening of the hold's pull (live-step's own, 0.05): a moon passing through its planet is not flung. */
const HOLD_SOFT2 = 0.05 * 0.05;

export function holdMoons(sb: Sandbox, h: number): void {
  const moons = heldMoons(sb);
  if (moons === undefined) return;
  for (const f of moons) {
    const link = moonLinkOf(f);
    if (link === undefined) continue;
    const pf = link.planet;
    if (!f.alive || !pf.alive || pf.kind !== PLANET || f.kind !== PLANET) continue;
    if (sb.grab !== null && sb.grab.body === f) continue;
    const extra = cardMassOf(pf) - pf.m;
    if (!(extra > 0)) continue;
    const dx = pf.x - f.x;
    const dy = pf.y - f.y;
    const dz = pf.z - f.z;
    const r2 = dx * dx + dy * dy + dz * dz + HOLD_SOFT2;
    const a = ((G * extra) / (r2 * Math.sqrt(r2))) * h;
    f.vx += dx * a;
    f.vy += dy * a;
    f.vz += dz * a;
    // Moons of one planet do not pull each other (as on their rails): against the hold, their own weights are a pull of 6%
    // at a pass, enough to stretch their rounds until two meet (system 93's met at step 58). The sky's pull between them
    // (live-step's, softened the same) is taken back here.
    for (const g of link.system) {
      if (g === f || !g.alive || moonLinkOf(g)?.planet !== pf) continue;
      const sx = g.x - f.x;
      const sy = g.y - f.y;
      const sz = g.z - f.z;
      const s2 = sx * sx + sy * sy + sz * sz + HOLD_SOFT2;
      const back = ((G * g.m) / (s2 * Math.sqrt(s2))) * h;
      f.vx -= sx * back;
      f.vy -= sy * back;
      f.vz -= sz * back;
    }
    // Nor does their system's sun pull a moon off its planet: what the sun pulls a moon more or less than it pulls the
    // planet (its stretch) is taken back, so the planet and its moons go round the sun as one, as on their rails. Without it
    // a planet on a stretched path, nearing its sun (system 93's from 6.8 to 3.9), loses its outer moon to its own pull.
    for (const g of link.system) {
      if (!g.alive || g.kind !== SUN) continue;
      const sx = g.x - f.x;
      const sy = g.y - f.y;
      const sz = g.z - f.z;
      const s2 = sx * sx + sy * sy + sz * sz + HOLD_SOFT2;
      const onMoon = ((G * g.m) / (s2 * Math.sqrt(s2))) * h;
      const px = g.x - pf.x;
      const py = g.y - pf.y;
      const pz = g.z - pf.z;
      const p2 = px * px + py * py + pz * pz + HOLD_SOFT2;
      const onPlanet = ((G * g.m) / (p2 * Math.sqrt(p2))) * h;
      f.vx -= sx * onMoon - px * onPlanet;
      f.vy -= sy * onMoon - py * onPlanet;
      f.vz -= sz * onMoon - pz * onPlanet;
    }
  }
}

/**
 * System `k`'s card as the sky has it now: its sun as heavy and as big as the sandbox makes it (BODY EDITOR F4: a sun that
 * swallowed is heavier, `powers.ts`'s `massOf` and `sunRadiusOf`), so the card's first edit starts from what is drawn.
 */
function skyState(galaxy: StarState, k: number): EditState {
  const system = galaxy.systems[k];
  const grow = system === undefined ? undefined : { m: massOf(galaxy.sb, system, k) / system.mass, r: sunRadiusOf(galaxy.sb, system, k) / system.radius };
  return makeEditState(galaxy.systems, bodiesOf(galaxy.systems), k, orbitTime(galaxy, k), grow);
}

/** What a press at a cell picks: a free body POWERS added (drawn there), else a sun or planet of a system. */
export function pickAt(galaxy: StarState, x: number, y: number): { free: Free } | { k: number; id: string } | null {
  let best: Free | null = null;
  let gap = Infinity;
  for (const f of galaxy.sb.free) {
    if (!f.alive || Number.isNaN(f.sx)) continue;
    const d = Math.hypot(f.sx - x, f.sy - y);
    if (d < Math.max(3, f.sr + 2) && d < gap) {
      best = f;
      gap = d;
    }
  }
  if (best !== null) return { free: best };
  const hit = bodyUnder(galaxy, x, y);
  if (hit === null) return null;
  return { k: hit[0], id: hit[1] < 0 ? `s${hit[0]}` : `s${hit[0]}p${hit[1]}` };
}

/** The card for what a press at a cell picked, or null (nothing there: the card already open stays). */
export function openEdit(galaxy: StarState, x: number, y: number, open: EditLive | null): EditLive | null {
  const picked = pickAt(galaxy, x, y);
  if (picked === null) return open;
  if ('free' in picked) {
    // A free body of a system already taken: that system's card, at that body.
    if (open !== null) for (const [id, f] of open.bound) if (f === picked.free) return at(open, id);
    // (BODY EDITOR B6: ...or one whose card was shut: the same card, with what was set on it.)
    const part = picked.free.part;
    const shut = part === undefined ? null : standing(galaxy, part.k);
    if (shut !== null) for (const [id, f] of shut.bound) if (f === picked.free) return at(shut, id);
    return lone(picked.free);
  }
  if (open !== null) backOnRails(open, galaxy);
  if (open !== null && open.k === picked.k) return !open.taken || open.bound.has(picked.id) ? at(open, picked.id) : open;
  const shut = standing(galaxy, picked.k);
  if (shut !== null) return shut.bound.has(picked.id) ? at(shut, picked.id) : open;
  const es = skyState(galaxy, picked.k);
  if (cardOf(es, picked.id) === null) return open;
  return { k: picked.k, id: picked.id, es, taken: false, bound: new Map(), was: null, version: 1, sent: 0, since: 0 };
}

/** Each system off its rails, by its galaxy: its card, kept while it is shut. */
const standings = new WeakMap<Sandbox, Map<number, EditLive>>();
/** The card system `k` was set loose by, its bodies found again (a rewind puts copies in their place); null: it is on its rails, or none of it is left. */
function standing(galaxy: StarState, k: number): EditLive | null {
  const kept = standings.get(galaxy.sb);
  const live = kept?.get(k);
  if (live === undefined) return fromParts(galaxy, k);
  if (galaxy.sb.how[k] === GONE && live.taken) {
    refresh(live, galaxy);
    // (Where its camera was when it was shut is no matter now.)
    live.hold = live.visit = live.seen = null;
    if (live.bound.size > 0) return live;
  }
  kept?.delete(k);
  return null;
}

/** A system off its rails with no card (a saved scene loaded): one made for it, each body found by which it is (`Free.part`). Null: it is drawn as no system. */
function fromParts(galaxy: StarState, k: number): EditLive | null {
  const { sb } = galaxy;
  if (sb.loose?.has(k) !== true) return null;
  // (Read as it is on its rails, so that its made numbers are.)
  dropLoose(galaxy, k);
  const es = skyState(galaxy, k);
  settleLoose(galaxy);
  const bound = new Map<string, Free>();
  const added: EditBody[] = [];
  for (const f of sb.free) {
    if (!f.alive || f.part?.k !== k) continue;
    const { p, m } = f.part;
    const id = p < 0 ? `s${k}${m < 0 ? '' : 'b'}` : `s${k}p${p}${m < 0 ? '' : m < ADDED ? `m${m}` : `+${m - ADDED}`}`;
    bound.set(id, f);
    const world = es.bodies.find((b) => b.id === `s${k}p${p}`);
    if (m < ADDED || world === undefined) continue;
    const mass = cardMassOf(f, true);
    added.push({ ...world, id, name: `${world.name}-${m - ADDED}`, role: 'moon', type: 'rock', parent: world.id, m: mass, r: f.r, made: { type: 'rock', m: mass, r: f.r }, heat: 0, air: 0, rings: false, orbit: null, loose: true, soil: undefined, eye: undefined });
  }
  const live: EditLive = { k, id: `s${k}`, es: { ...es, bodies: [...es.bodies, ...added], added: added.reduce((most, b) => Math.max(most, Number(b.id.split('+')[1])), 0) }, taken: true, bound, was: null, version: 1, sent: 0, since: 0, sun: { how: WHOLE, aged: false, grown: sb.grown[k] } };
  const kept = standings.get(sb) ?? new Map<number, EditLive>();
  standings.set(sb, kept.set(k, live));
  refresh(live, galaxy);
  return live;
}

/** A rewind or CLEAR has put the system of `live` back on its rails: its card reads them again. */
function backOnRails(live: EditLive, galaxy: StarState): void {
  if (!live.taken || live.k < 0 || galaxy.sb.how[live.k] === GONE) return;
  settleLoose(galaxy);
  standings.get(galaxy.sb)?.delete(live.k);
  live.taken = false;
  live.bound.clear();
  // (B8: what was done to its loose bodies can't be taken back: they are gone.)
  const steps = stepsOf(live, galaxy);
  steps.splice(0, steps.length, ...steps.filter((one) => !one.loose));
  live.hold = live.seen = null;
  if (live.visit && galaxy.visit === null) {
    galaxy.visit = live.visit;
    galaxy.back = 0;
  }
  live.visit = null;
  live.es = skyState(galaxy, live.k);
  live.version += 1;
}

/** The open card moved to another body of its system. */
function at(open: EditLive, id: string): EditLive {
  open.id = id;
  open.version += 1;
  return open;
}

/** A body POWERS added, on its own card. */
function lone(f: Free): EditLive {
  const type = f.kind === HOLE ? 'hole' : f.kind === SUN ? 'star' : 'rock';
  // The card's mass from the free body's pull (the inverse of `planetPull` for a planet).
  const m = cardMassOf(f);
  const empty: EditState = { system: -1, name: 'ADDED', time: 0, bodies: [], rails: [], added: 0 };
  const added = addToState(empty, { type, x: 0, y: 0, z: 0, vx: f.vx, vy: f.vy, vz: f.vz, m, r: f.r, heat: f.heat });
  const id = added.id;
  // FATED CRASHES (fix (a), 2026-12-12): a FATED comet taken by hand is named COMET on its card, not ADDED PLANET 1.
  const state = FATED_COMETS.has(f) ? { ...added.state, name: 'COMET', bodies: added.state.bodies.map((b) => (b.id === id ? { ...b, name: 'COMET' } : b)) } : added.state;
  return {
    k: -1,
    id,
    es: state,
    taken: true,
    bound: new Map([[id, f]]),
    was: { kind: f.kind, m: f.m, r: f.r, heat: f.heat, vx: f.vx, vy: f.vy, vz: f.vz },
    version: 1,
    sent: 0,
    since: 0,
  };
}

const origin: Vec = { x: 0, y: 0, z: 0 };
const originV: Vec = { x: 0, y: 0, z: 0 };

/** Where the card's frame is in the universe now: its first sun's free body (a lone body: the body itself). */
function frame(live: EditLive, galaxy: StarState): boolean {
  const sb = galaxy.sb;
  const first = live.es.bodies.find((b) => b.role === 'sun' || b.role === 'added');
  const f = first === undefined ? undefined : live.bound.get(first.id);
  if (!alive(sb, f)) return false;
  origin.x = f.x;
  origin.y = f.y;
  origin.z = f.z;
  originV.x = f.vx;
  originV.y = f.vy;
  originV.z = f.vz;
  return true;
}

/** Body `b` with the kind the sky has it as (BODY EDITOR B6: a lone body put back by `[ RESET ]`, a hole made by a merge). */
function asInSky(b: EditBody, f: Free): EditBody {
  if (kindOf(b) === f.kind) return b;
  if (f.kind === PLANET) return { ...b, type: b.made !== undefined && KIND_OF[b.made.type] === undefined ? b.made.type : 'gas' };
  return { ...b, type: f.kind === HOLE ? 'hole' : 'star' };
}

/**
 * The card's bodies brought up to where their free bodies are now (those swallowed or gone dropped): loose, as they are, and
 * (BODY EDITOR F4) as heavy, as big and as hot as the sky has them, so a sun that swallowed a planet reads heavier and the
 * next edit starts from there rather than putting back the mass the card had.
 */
function refresh(live: EditLive, galaxy: StarState): void {
  backOnRails(live, galaxy);
  if (!live.taken) return;
  const sb = galaxy.sb;
  // (A rewind's copies of its bodies, by their number.)
  for (const [id, f] of live.bound) {
    if (sb.free.includes(f) || f.id === undefined) continue;
    const copy = sb.free.find((g) => g.alive && g.id === f.id);
    if (copy !== undefined) live.bound.set(id, copy);
  }
  const there = frame(live, galaxy);
  let { time } = live.es;
  const bodies: EditBody[] = [];
  for (const was of live.es.bodies) {
    const f = live.bound.get(was.id);
    const b = f === undefined ? was : asInSky(was, f);
    if (!alive(sb, f)) {
      live.bound.delete(b.id);
      continue;
    }
    if (!there) {
      bodies.push(b);
      continue;
    }
    const parent = b.role === 'planet' ? roundOf(live, f, b) : b.parent;
    // A lone body keeps its own speed (the frame moves with it, so its speed against the frame would read 0).
    const still = live.k < 0;
    // (One kept on its orbit is on its rails to the card too.)
    if (f.rail !== undefined) time = f.railAt as number;
    bodies.push({ ...b, parent, loose: f.rail === undefined, orbit: f.rail ?? null, m: cardMassOf(f, b.role === 'moon', plainScale(b)), r: f.r, heat: f.heat, x: f.x - origin.x, y: f.y - origin.y, z: f.z - origin.z, vx: still ? f.vx : f.vx - originV.x, vy: still ? f.vy : f.vy - originV.y, vz: still ? f.vz : f.vz - originV.z });
  }
  live.es = { ...live.es, time, bodies };
}

/** BODY EDITOR B9: what world `b`, as free body `f`, goes round now: whose orbit it is kept on, else the world that holds it (a rewind's copy and a loaded scene have no more to say it by); that one gone, its sun. */
function roundOf(live: EditLive, f: Free, b: EditBody): string | null {
  const held = moonLinkOf(f)?.planet;
  for (const [id, g] of live.bound) if (g.alive && (f.rail !== undefined ? g.id === f.railOf : g === held)) return id;
  const sun = `s${live.k}`;
  return b.parent !== null && live.bound.get(b.parent)?.alive === true ? (held === undefined && f.rail === undefined ? b.parent : sun) : sun;
}
/** World `b` held by the world it goes round, as a moon is (`holdMoons`), or by none. */
function holdBy(live: EditLive, sb: Sandbox, b: EditBody): void {
  const [f, host] = [live.bound.get(b.id), b.parent === null ? undefined : live.bound.get(b.parent)];
  if (f === undefined) return;
  if (host?.kind === PLANET) linkMoon(sb, f, { planet: host, system: [...live.bound.values()], k: live.k });
  else unlinkMoon(sb, f);
}

/** Each body of a system off its rails kept on the orbit its card has it on, or let go (`keep-rails.ts`). */
function keepOrbits(live: EditLive): void {
  for (const b of live.es.bodies) {
    const f = live.bound.get(b.id);
    if (f === undefined) continue;
    const round = b.parent === null ? undefined : live.bound.get(b.parent);
    if (b.loose || b.orbit === null || round === undefined || f.kind !== PLANET) letGo(f);
    else if (f.rail !== b.orbit || f.railM !== f.m || f.railBy !== round.m) keepOn(f, b.orbit, live.es.time, round);
  }
}

/** The tone a body of system `k` is drawn in, the one the sky drew it in on its rails (renderStars): a sun's, a planet's, a moon's. */
function toneOf(galaxy: StarState, k: number, b: EditBody): number {
  const system = galaxy.systems[k];
  const [, p, m] = /^s\d+(?:p(\d+))?(?:m(\d+))?/.exec(b.id) ?? [];
  if (system === undefined) return 0.5;
  if (p === undefined) return (system.heat * 7.3) % 1;
  const planet = system.planets[Number(p)];
  const moon = m === undefined ? undefined : planet?.moons[Number(m)];
  return moon !== undefined ? moon.tone * 0.3 + 0.55 : (planet?.tone ?? 0.5);
}

const here: Vec = { x: 0, y: 0, z: 0 };

/** Takes system `live.k` off its rails: GONE without a spark, and every card body put in as a free body where it is now. */
function take(live: EditLive, galaxy: StarState): void {
  const sb = galaxy.sb;
  const k = live.k;
  const system = galaxy.systems[k];
  centreOf(sb, system, k, here);
  const [vx, vy, vz] = [sb.vel[k * 3], sb.vel[k * 3 + 1], sb.vel[k * 3 + 2]];
  live.sun = { how: sb.how[k], aged: galaxy.agedDwarf[k] === 1, grown: sb.grown[k] };
  sb.how[k] = GONE;
  sb.vel[k * 3] = sb.vel[k * 3 + 1] = sb.vel[k * 3 + 2] = 0;
  sb.touched = true;
  for (const b of live.es.bodies) put(live, galaxy, b, { x: here.x + b.x, y: here.y + b.y, z: here.z + b.z }, { x: vx + b.vx, y: vy + b.vy, z: vz + b.vz });
  // A moon keeps its speed round its planet: its planet holds it with the moon-holding mass it was made for (`holdMoons`).
  const bodies = [...live.bound.values()];
  for (const b of live.es.bodies) {
    const f = b.role === 'moon' && b.parent ? live.bound.get(b.id) : undefined;
    const planet = b.parent ? live.bound.get(b.parent) : undefined;
    if (f !== undefined && planet !== undefined) linkMoon(sb, f, { planet, system: bodies, k });
  }
  for (const b of live.es.bodies) if (b.role === 'planet' && b.parent !== null && b.parent !== `s${k}`) holdBy(live, sb, b);
  keepOrbits(live);
  live.taken = true;
  const kept = standings.get(sb) ?? new Map<number, EditLive>();
  standings.set(sb, kept.set(k, live));
}

/**
 * BODY EDITOR B6, feedback A and B: the camera after an edit of a system off its rails. What was visited is visited on, its world
 * or sun drawn as itself (`loose.ts`): nothing to do. Else (the world has lit or fallen in, the sun is a hole or dark, or nothing was
 * visited) the camera is held against the body, as F1 has it; and once it is itself again its visit goes on where it was left.
 */
function keepView(live: EditLive, galaxy: StarState, changed: boolean, visit: Visit | null = galaxy.visit): void {
  const { k } = live;
  settleLoose(galaxy);
  if (live.visit && galaxy.visit === null && canVisit(galaxy.sb, k, live.visit.planet)) {
    galaxy.visit = live.visit;
    live.visit = live.hold = null;
    galaxy.back = 0;
    return;
  }
  if (!live.hold) {
    if (visit !== null && visit.system === k && canVisit(galaxy.sb, k, visit.planet)) return;
    // G1: the camera held on the system in its ruler (the hold goes on in the system's own numbers, as the visit was).
    attendTo(galaxy, k);
    // BODY EDITOR F1: on the planet the visit was on (it was drawn up close), else on the sun.
    const on = visit !== null && visit.system === k && live.bound.has(`s${k}p${visit.planet}`) ? `s${k}p${visit.planet}` : `s${k}`;
    const f = live.bound.get(on);
    live.hold = holdOn(galaxy, on, alive(galaxy.sb, f) ? f : undefined);
    galaxy.back = 0;
    if (visit !== null && visit.system === k && visit.heart === undefined && visit.spot === undefined) {
      // (Not down by the ground there: gone on with, it is from its orbit.)
      live.visit = { ...visit, terrain: null, arrive: 1 };
      leaveVisit(galaxy);
    }
  }
  comeIn(live, galaxy, changed);
}

/**
 * Where a held body is DRAWN (TRUE BODIES). A loose world: `freePlace`. A sun, a hole or a sun gone dark (BODY EDITOR B6): by the
 * very sum the picture uses, since its own small way from where its system stood is drawn up to 52 times as far: held where it is,
 * the camera kept watch over an empty place while the sun slid out of sight.
 */
const drawnAt = (galaxy: StarState, body: Vec, wide?: boolean): Vec =>
  wide !== true && 'kind' in body && !((body as Free).kind === PLANET && (body as Free).of !== undefined) ? seenPlace(galaxy, body, { x: 0, y: 0, z: 0 }) : freePlace(galaxy, body);

/** How far off a visit to a world stands: 3.5 of its radii and a little, to fit the screen. */
const worldStand = (galaxy: StarState, r: number): number => ((r * 3.5 + 0.3) * galaxy.camera.focal) / Math.max(8, Math.min(galaxy.w, galaxy.h) / 2);

/**
 * BODY EDITOR B6: a loose sun or hole is drawn at its true size, under a cell from where a visit stands (on its rails it has its
 * cross to be seen by), so the one just edited went out of sight. The camera, looking the way it looked, is set in front of it
 * where its radius is this share of the screen; one that shows bigger already stays as it is, so what an edit does to its size
 * is seen. A body that has just changed kind (`changed`) is on another scale (a gas world is drawn nine times as wide as the
 * star it lights as) and is stood off afresh, a world as a visit to it stands. A view `[ FOLLOW ]` stood back for is left.
 */
const SEEN_SHARE = 1 / 24;
function comeIn(live: EditLive, galaxy: StarState, changed: boolean): void {
  const hold = live.hold;
  const f = live.bound.get(live.id);
  if (!hold || hold.id !== live.id || hold.wide === true || !alive(galaxy.sb, f)) return;
  const world = f.kind === PLANET && f.of !== undefined;
  const want = world ? worldStand(galaxy, f.r) : (f.r * galaxy.drawnSize * galaxy.camera.focal) / (Math.min(galaxy.w, galaxy.h) * SEEN_SHARE);
  const flat = Math.cos(hold.pitch);
  const [ax, ay, az] = [Math.sin(hold.yaw) * flat, Math.sin(hold.pitch), Math.cos(hold.yaw) * flat];
  const away = Math.hypot(hold.dx, hold.dy, hold.dz);
  // (Out of the middle: a world let loose is drawn some way from where its rail was, so its visit's camera looked past it.)
  const lost = -(hold.dx * ax + hold.dy * ay + hold.dz * az) < away * 0.95;
  if (!changed && !lost && (world || away <= want)) return;
  live.hold = { id: hold.id, dx: -ax * want, dy: -ay * want, dz: -az * want, yaw: hold.yaw, pitch: hold.pitch };
}

/** The camera's place and look against free body `f` (named `id`) as it stands now, or null with no body. */
function holdOn(galaxy: StarState, id: string, f: Free | undefined): EditLive['hold'] {
  const cam = galaxy.camera;
  if (f === undefined) return null;
  // (TRUE BODIES: against where the body is DRAWN, which the widened orbits move from where it is.)
  const at = drawnAt(galaxy, f);
  return { id, dx: cam.x - at.x, dy: cam.y - at.y, dz: cam.z - at.z, yaw: cam.yaw, pitch: cam.pitch };
}

/** The body the camera is held on now (`hold.id`'s free body), or null. */
export function heldBody(live: EditLive, galaxy: StarState): Free | null {
  const f = live.hold ? live.bound.get(live.hold.id) : undefined;
  return alive(galaxy.sb, f) ? f : null;
}

/**
 * The camera kept where it sat against the held body, looking as it did (after each step of the sky). A held planet swallowed
 * or merged: held on the sun from where the camera stood against that planet's last place (BODY EDITOR F1), so the view does
 * not jump.
 */
export function holdCamera(live: EditLive, galaxy: StarState): void {
  const { seen } = live;
  live.seen = galaxy.visit !== null && galaxy.visit.system === live.k ? galaxy.visit : null;
  // BODY EDITOR B6: what was visited can't be any more, by no hand of the reader's (its sun fell into it, or into a hole): held on, before the sky's flight off has begun.
  if (seen && galaxy.visit === null && !live.hold && live.taken && !canVisit(galaxy.sb, live.k, seen.planet)) keepView(live, galaxy, true, seen);
  const hold = live.hold;
  if (hold === null || hold === undefined || !live.taken || live.k < 0) {
    // (No hold: the system's ruler let go, if it was this one's.)
    if (live.k >= 0 && galaxy.ruler.attend === live.k) attendTo(galaxy, -1);
    return;
  }
  let on = heldBody(live, galaxy);
  if (on === null && hold.id !== `s${live.k}`) {
    const sun = live.bound.get(`s${live.k}`);
    if (alive(galaxy.sb, sun)) {
      // Where the camera stood against the body where it was last (the sky's own flight has moved the camera since), now
      // against the sun.
      const gone = live.bound.get(hold.id);
      const cam = galaxy.camera;
      const was = gone === undefined ? null : { ...drawnAt(galaxy, gone, hold.wide) };
      const at = was === null ? cam : { x: was.x + hold.dx, y: was.y + hold.dy, z: was.z + hold.dz };
      live.hold = { id: `s${live.k}`, dx: at.x - sun.x, dy: at.y - sun.y, dz: at.z - sun.z, yaw: hold.yaw, pitch: hold.pitch, wide: true };
      on = sun;
    }
  }
  if (on === null || !live.hold) return;
  standFrom(galaxy, on, live.hold);
}

/**
 * `[ FOLLOW ]` on a system off its rails (BODY EDITOR F1): the camera moved in on the card's body, looking the way it looks,
 * as far off as a visit to it stands (a planet and its near space, or a sun's whole system), and held there.
 */
export function followLive(live: EditLive, galaxy: StarState): void {
  if (!live.taken || live.k < 0) return;
  const f = live.bound.get(live.id);
  const system = galaxy.systems[live.k];
  if (!alive(galaxy.sb, f) || system === undefined) return;
  // G1: stood off at today's sizes in the system's own ruler.
  attendTo(galaxy, live.k);
  const cam = galaxy.camera;
  const extent = /p\d+/.test(live.id) ? f.r * 3.5 + 0.3 : system.reach * (galaxy.features.omega === true ? RATIOS.SUN : 1) * 1.1 + f.r * 2; // (TRUE BODIES: its orbits as wide as they are drawn)
  const away = (extent * cam.focal) / Math.max(8, Math.min(galaxy.w, galaxy.h) / 2);
  const ahead = { x: Math.sin(cam.yaw) * Math.cos(cam.pitch), y: Math.sin(cam.pitch), z: Math.cos(cam.yaw) * Math.cos(cam.pitch) };
  // (A sun's: round where it is among its worlds, since the picture draws its own way from there far wider than theirs.)
  const wide = f.kind === PLANET && f.of !== undefined ? {} : { wide: true as const };
  live.hold = { id: live.id, dx: -ahead.x * away, dy: -ahead.y * away, dz: -ahead.z * away, yaw: cam.yaw, pitch: cam.pitch, ...wide };
  standFrom(galaxy, f, live.hold);
}

/** The camera put `hold` away from `at`, looking its way. */
export function standFrom(galaxy: StarState, body: Vec, hold: Omit<Hold, 'id'>): void {
  const cam = galaxy.camera;
  // (TRUE BODIES: from where a loose world is drawn: `freePlace`; a sun or anything else, its own place.)
  const at = drawnAt(galaxy, body, hold.wide);
  cam.x = at.x + hold.dx;
  cam.y = at.y + hold.dy;
  cam.z = at.z + hold.dz;
  cam.yaw = hold.yaw;
  cam.pitch = hold.pitch;
  aimCamera(cam);
  galaxy.velocity = 0;
}

/** STARFIELDPLUS's own flight back after a visit (its BACK_SECONDS), for the camera let go of a held system. */
const GLIDE_BACK = 2.2;

/** The held camera let go: it glides back to the sky's own flight, as after a visit. */
export function letCameraGo(live: EditLive, galaxy: StarState): void {
  if (live.hold === null || live.hold === undefined) return;
  live.hold = null;
  if (galaxy.ruler.attend === live.k) attendTo(galaxy, -1);
  glideBack(galaxy);
}

/** The camera glides from where it is back to the sky's own flight. */
export function glideBack(galaxy: StarState): void {
  // G1: the flight back is in the galaxy's numbers (as STARFIELDPLUS's own leaveVisit, after its ruler is the galaxy's).
  const cam = galaxyCameraOf(galaxy);
  galaxy.backFrom = { x: cam.x, y: cam.y, z: cam.z, yaw: cam.yaw, pitch: cam.pitch };
  galaxy.back = GLIDE_BACK;
}

/** Body `id` of system `k` as a free body carries it: `s17` (-1, -1), its second sun `s17b` (-1, 1), `s17p2` (2, -1), `s17p2m0` (2, 0), a moon added `s17p2+3` (2, ADDED + 3). */
function partOf(k: number, id: string): { k: number; p: number; m: number } {
  const [, second, p, m, more] = /^s\d+(b)?(?:p(\d+))?(?:m(\d+))?(?:\+(\d+))?$/.exec(id) ?? [];
  if (p === undefined) return { k, p: -1, m: second === undefined ? -1 : 1 };
  return { k, p: Number(p), m: more !== undefined ? ADDED + Number(more) : m === undefined ? -1 : Number(m) };
}

function put(live: EditLive, galaxy: StarState, b: EditBody, at: Vec, v: Vec): void {
  const f = addFree(galaxy.sb, kindOf(b), at, v, pullOfBody(b), b.r, toneOf(galaxy, live.k, b), b.heat);
  const p = /^s\d+p(\d+)$/.exec(b.id);
  if (p !== null && live.k >= 0) f.of = live.k * 16 + Number(p[1]);
  // BODY EDITOR B6: which body of its system it is, so that its system goes on being drawn as itself (`loose.ts`). A dead sun's draws none of its worlds: as before.
  if (live.k >= 0 && live.sun?.how !== DWARF) f.part = partOf(live.k, b.id);
  live.bound.set(b.id, f);
}

/** The card's world types as the body list has them (ice is a cold rock there). */
const BODY_KIND: Record<string, BodyKind> = { rock: 'rocky', ice: 'rocky', gas: 'gas', metal: 'metal', anomaly: 'anomaly' };

/**
 * BODY EDITOR B1: what a look edit changed on body `was` (now `now`), in the sky's own numbers: only what differs, so a row left
 * alone stays the sky's (a world's air follows its size until AIR is set). A sun's size without what it grew by swallowing
 * (the sky multiplies that back in: `powers.ts`'s `sunRadiusOf`).
 */
function lookOf(galaxy: StarState, k: number, was: EditBody, now: EditBody): Look {
  const look: Look = {};
  const system = galaxy.systems[k];
  if (now.r !== was.r) look.radius = now.role === 'sun' && system !== undefined ? now.r / (sunRadiusOf(galaxy.sb, system, k) / system.radius) : now.r;
  if (now.heat !== was.heat) look.heat = now.heat;
  if (now.air !== was.air) look.air = now.air;
  if (now.rings !== was.rings) look.rings = now.rings;
  if (now.spin !== was.spin) look.spin = now.spin;
  if (now.axis !== was.axis) look.axis = now.axis;
  if (now.type !== was.type) {
    look.type = now.type;
    if (now.role === 'planet' && BODY_KIND[now.type] !== undefined) look.kind = BODY_KIND[now.type];
  }
  // BODY EDITOR B2: a mass (a sun's without what it grew by swallowing, `powers.ts`'s `massOf`) and a re-fitted rail.
  if (now.m !== was.m) look.mass = now.role === 'sun' && system !== undefined ? now.m / (massOf(galaxy.sb, system, k) / system.mass) : now.m;
  if (now.orbit !== was.orbit && now.orbit !== null) look.rail = now.orbit;
  return look;
}

/**
 * BODY EDITOR B1 and B2: every body edit `before` -> `next` changed, as edits on the rails (`setLook`'s), or null when one of
 * them is a body those don't reach (a twin's second sun, an added body): then the system is taken.
 */
function railEdits(galaxy: StarState, k: number, before: EditState, next: EditState): [string, Look][] | null {
  const out: [string, Look][] = [];
  for (const now of next.bodies) {
    const was = before.bodies.find((b) => b.id === now.id);
    if (was === undefined) return null;
    const look = lookOf(galaxy, k, was, now);
    if (Object.keys(look).length === 0) continue;
    if (!reaches(galaxy.systems, k, now.id)) return null;
    out.push([now.id, look]);
  }
  return out;
}

/** Keys that move a body (its speed, heading or orbit): its free body is set where the card puts it, against its parent. */
const MOVES: ReadonlySet<RowKey> = new Set<RowKey>(['speed', 'heading', 'climb', 'distance', 'stretch', 'tilt', 'year', 'round', 'circles']);

/** What an edit off the rails changed of how a world looks (AIR, RINGS, SPIN, AXIS, TYPE), set on its system as on its rails: that is what draws it. */
function looks(live: EditLive, galaxy: StarState, before: EditState): void {
  const { k, id } = live;
  const now = live.es.bodies.find((b) => b.id === id);
  const was = before.bodies.find((b) => b.id === id);
  if (k < 0 || now === undefined || was === undefined || now.role !== 'planet' || kindOf(now) !== PLANET) return;
  const look = lookOf(galaxy, k, was, now);
  for (const moved of ['radius', 'heat', 'mass', 'rail'] as const) delete look[moved];
  const f = live.bound.get(id);
  // (On its free body, which `loose.ts` writes the system from: so a rewind takes it back too.)
  if (f !== undefined && Object.keys(look).length > 0) f.look = { ...f.look, ...look };
}

/** Where and what the card's body was as it was blown up (`before`), to burst there; null: it was only taken away. */
function endedAt(live: EditLive, galaxy: StarState, before: EditState): Free | null {
  const b = before.bodies.find((one) => one.id === live.id);
  if (b === undefined || live.blows !== true) return null;
  const f = live.bound.get(b.id);
  if (f !== undefined) return { ...f };
  centreOf(galaxy.sb, galaxy.systems[live.k], live.k, here);
  const v = galaxy.sb.vel;
  return { kind: kindOf(b), x: here.x + b.x, y: here.y + b.y, z: here.z + b.z, vx: v[live.k * 3] + b.vx, vy: v[live.k * 3 + 1] + b.vy, vz: v[live.k * 3 + 2] + b.vz, m: b.m, r: b.r, tone: 0, heat: b.heat, lx: 0, ly: 1, lz: 0, alive: true, sx: Number.NaN, sy: Number.NaN, sr: 0 };
}

/** The sky's kind of body `id` in `state`. */
function typeIn(state: EditState, id: string): number | undefined {
  const b = state.bodies.find((one) => one.id === id);
  return b === undefined ? undefined : kindOf(b);
}

/** BODY EDITOR B6: each body's last flash of its own, so one dragged over the line and back is not a pile of them. */
const lit = new WeakMap<Free, Flash>();
/** The one flash of a gas world that has just become a star by itself. */
function lightUp(live: EditLive, galaxy: StarState, before: EditState, key: RowKey): void {
  if (key === 'type') return;
  const now = live.es.bodies.find((b) => b.id === live.id);
  const f = live.bound.get(live.id);
  if (now?.type !== 'star' || before.bodies.find((b) => b.id === live.id)?.type !== 'gas' || !alive(galaxy.sb, f)) return;
  const last = lit.get(f);
  if (last !== undefined && galaxy.sb.flashes.includes(last)) return;
  flash(galaxy.sb, f, LIT_FLASH, f.heat);
  lit.set(f, galaxy.sb.flashes[galaxy.sb.flashes.length - 1]);
}
/** How wide it grows (a sun swallowed by a hole: 10; a nova of a free sun: 14). */
const LIT_FLASH = 6;

/**
 * Row `key` of the open body set to `value` (the card's own words; `applyEdit` refuses a value the row hasn't got). The first
 * change takes the system off its rails; after that the body's numbers go onto its free body.
 */
export function editLive(live: EditLive, galaxy: StarState, key: RowKey, value: number | string | boolean): void {
  live.blows = key === 'end' && value === 'nova';
  const run = (): boolean => change(live, galaxy, key, (state) => applyEdit(state, live.id, key, value));
  if (key === 'hold') {
    fresh(live, galaxy);
    run();
  } else {
    const { rows = [], name = '' } = cardOf(live.es, live.id) ?? {};
    const what = key === 'end' ? name : `${key === 'rails' ? 'ORBIT' : (rows.find((r) => r.key === key)?.label ?? 'CHANGE')} OF ${name}`;
    record(live, galaxy, value === AS_MADE ? `${key} as made` : key, what, run);
    live.ended = key === 'end' ? { id: live.id, blown: value === 'nova' } : live.ended;
  }
}

/** The card's bodies as the sky has them now. */
function fresh(live: EditLive, galaxy: StarState): void {
  if (!live.taken) live.es = skyState(galaxy, live.k);
  refresh(live, galaxy);
}

/* ------------------------------------------------------------------------------------- BODY EDITOR B8: UNDO, COPY, PASTE */

/**
 * One step back. `loose`: it was done to a body off its rails. `there`: whether it can still be taken back (its body has not been swallowed); `back`: does it. `at`: when it was done last
 * (one drag of a slider, or one key pressed on and on, is one step). `done`: told once the edit is made.
 */
type Step = { id: string; key: string; /** `SPEED OF KORE III`. */ what: string; loose: boolean; at: number; done: (live: EditLive) => void; there: (live: EditLive) => boolean; back: (live: EditLive) => void };
/** How many steps are kept, and how soon after the last the same row set again is the same step (ms). */
export const UNDO = { steps: 20, same: 700, now: (): number => performance.now() };
/** By galaxy, then by system: kept while the card is shut. A body on its own: by that body. */
const histories = new WeakMap<object, Map<number, Step[]>>();
function stepsOf(live: EditLive, galaxy: StarState): Step[] {
  const whose = live.k < 0 ? (live.bound.get(live.id) ?? live) : galaxy.sb;
  const all = histories.get(whose) ?? new Map<number, Step[]>();
  histories.set(whose, all);
  const steps = all.get(live.k) ?? [];
  all.set(live.k, steps);
  return steps;
}

/** `run` (an edit of the card's body; whether it changed anything) kept as a step, with all that it takes to go back. */
function record(live: EditLive, galaxy: StarState, key: string, what: string, run: () => boolean): void {
  fresh(live, galaxy);
  const steps = stepsOf(live, galaxy);
  const last = steps[steps.length - 1];
  const now = UNDO.now();
  // (A moon more or less is a step of its own, each.)
  const same = last !== undefined && last.id === live.id && last.key === key && key !== 'moons' && now - last.at < UNDO.same;
  const step = same ? last : { id: live.id, key, what, at: now, ...(live.taken ? offRails(live, galaxy, MOVES.has(key.split(' ')[0] as RowKey) || key === 'end', key === 'end', key.startsWith('circles')) : onRails(live, galaxy)) };
  delete live.trying;
  delete live.goes;
  if (!run()) return;
  delete live.said;
  step.at = now;
  step.done(live);
  if (same) return;
  steps.push(step);
  if (steps.length > UNDO.steps) steps.shift();
}

type Way = Pick<Step, 'loose' | 'done' | 'there' | 'back'>;
/** The way back to a system on its rails as it is now, whatever the edit does: set loose by it, it is put on them again. */
function onRails(live: EditLive, galaxy: StarState): Way {
  const rails = railsNow(galaxy.systems, live.k);
  const book = bookNow(live.es);
  return {
    loose: false,
    done: () => undefined,
    there: () => true,
    back: (to) => {
      if (to.taken) putOnRails(to, galaxy);
      rails();
      book();
      to.es = skyState(galaxy, to.k);
    },
  };
}

/** A loose body as it was: its own numbers, and where it was against what it goes round. */
type Was = { b: EditBody; rail?: Free['rail']; railM?: number; railBy?: number; kind: number; m: number; r: number; heat: number; look?: Look; held: boolean; x: number; y: number; z: number; vx: number; vy: number; vz: number };

/** The way back for a body off its rails: its numbers as they were (and, where the edit moved it, its place and speed against what it goes round), a moon taken away there again, one added gone. What fell into it meanwhile stays fallen. */
function offRails(live: EditLive, galaxy: StarState, moved: boolean, all = false, along = false): Way {
  const { id } = live;
  const had = new Set(live.bound.keys());
  const book = bookNow(live.es);
  const was = new Map<string, Was>();
  const round = (b: EditBody): Free | undefined => (b.parent === null ? undefined : live.bound.get(b.parent));
  for (const b of live.es.bodies) {
    const f = live.bound.get(b.id);
    if (f === undefined || (!all && b.id !== id && b.parent !== id)) continue;
    const p = round(b);
    was.set(b.id, { b, rail: f.rail, railM: f.railM, railBy: f.railBy, kind: f.kind, m: f.m, r: f.r, heat: f.heat, look: f.look, held: moonLinkOf(f) !== undefined, x: f.x - (p?.x ?? 0), y: f.y - (p?.y ?? 0), z: f.z - (p?.z ?? 0), vx: f.vx - (p?.vx ?? 0), vy: f.vy - (p?.vy ?? 0), vz: f.vz - (p?.vz ?? 0) });
  }
  // (Which bodies the edit itself took away: those alone come back.)
  let away: string[] = [];
  return {
    loose: true,
    done: (to) => void (away = [...was.keys()].filter((one) => !to.bound.has(one))),
    there: (to) => to.taken && (to.bound.has(id) || away.includes(id)),
    back: (to) => {
      const sb = galaxy.sb;
      for (const [one, f] of to.bound) {
        if (had.has(one)) continue;
        f.alive = false;
        to.bound.delete(one);
      }
      const bodies = to.es.bodies.filter((b) => had.has(b.id));
      for (const [one, o] of was) {
        const p = o.b.parent === null ? undefined : to.bound.get(o.b.parent);
        const at = { x: (p?.x ?? 0) + o.x, y: (p?.y ?? 0) + o.y, z: (p?.z ?? 0) + o.z };
        const v = { x: (p?.vx ?? 0) + o.vx, y: (p?.vy ?? 0) + o.vy, z: (p?.vz ?? 0) + o.vz };
        if (away.includes(one) && p !== undefined) {
          put(to, galaxy, o.b, at, v);
          const again = to.bound.get(one) as Free;
          if (o.look !== undefined) again.look = o.look;
          if (o.rail !== undefined) keepOn(again, o.rail, to.es.time, p);
          bodies.push(o.b);
          if (o.held) linkMoon(sb, to.bound.get(one) as Free, { planet: p, system: [...to.bound.values()], k: to.k });
          continue;
        }
        const f = to.bound.get(one);
        if (f !== undefined && o.rail !== undefined && p !== undefined && (one === id || all || f.rail !== undefined)) {
          keepOn(f, o.rail, to.es.time, p);
          Object.assign(f, { railM: o.railM, railBy: o.railBy });
        } else if (f !== undefined && one === id) letGo(f);
        if (f !== undefined && all && one !== id) Object.assign(f, { vx: v.x, vy: v.y, vz: v.z });
        // (`along`: what the edit took along with it, and who held it.)
        if (f !== undefined && along && one !== id) Object.assign(f, { ...at, vx: v.x, vy: v.y, vz: v.z });
        if (f !== undefined && along && one === id && o.b.role === 'planet') {
          if (o.held && p !== undefined) linkMoon(sb, f, { planet: p, system: [...to.bound.values()], k: to.k });
          else unlinkMoon(sb, f);
        }
        if (one !== id || f === undefined) continue;
        Object.assign(f, { kind: o.kind, m: o.m, r: o.r, heat: o.heat });
        if (o.look === undefined) delete f.look;
        else f.look = o.look;
        if (moved) Object.assign(f, to.k < 0 ? { vx: v.x, vy: v.y, vz: v.z } : { ...at, vx: v.x, vy: v.y, vz: v.z });
        const n = bodies.findIndex((b) => b.id === one);
        if (n >= 0) bodies[n] = o.b;
      }
      book();
      const changed = typeIn(to.es, id) !== typeIn({ ...to.es, bodies }, id);
      to.es = { ...to.es, bodies };
      refresh(to, galaxy);
      if (to.k < 0) return;
      if (changed) keepView(to, galaxy, true);
      else settleLoose(galaxy);
    },
  };
}

/** `[ UNDO ]`: the last step of this system (or of this body, on its own) taken back, and the card on the body it was done to. A step whose body is gone since is passed over. */
export function undoLive(live: EditLive, galaxy: StarState): void {
  refresh(live, galaxy);
  live.version += 1;
  delete live.trying;
  delete live.goes;
  const step = lastStep(live, galaxy);
  if (step === undefined) return;
  stepsOf(live, galaxy).pop();
  // (On that body first: where it is kept in view goes by whose card it is.)
  live.id = step.id;
  step.back(live);
  live.said = `${step.what} PUT BACK`;
}
function lastStep(live: EditLive, galaxy: StarState): Step | undefined {
  const steps = stepsOf(live, galaxy);
  while (steps.length > 0 && !steps[steps.length - 1].there(live)) steps.pop();
  return steps[steps.length - 1];
}

/** What was copied last, in any galaxy, while the page is open. */
let copied: Copied | null = null;
export function copyLive(live: EditLive, galaxy: StarState): void {
  fresh(live, galaxy);
  copied = copyOf(live.es, live.id) ?? copied;
  live.said = copied === null ? undefined : `${copied.name} COPIED`;
  live.version += 1;
}
/** `[ PASTE ]`: one step, as one edit. */
export function pasteLive(live: EditLive, galaxy: StarState): void {
  const from = copied;
  if (from === null || !canPaste(live.es, live.id, from)) return;
  const name = cardOf(live.es, live.id)?.name ?? '';
  record(live, galaxy, 'paste', `ALL OF ${name}`, () => change(live, galaxy, 'type', (state) => pasteOn(state, live.id, from)));
  live.said = `${name} MADE LIKE ${from.name}`;
}

/** BODY EDITOR B7: row `key` at `value`, shown and not done: the card as it would read, and where the body would go. */
export function tryLive(live: EditLive, galaxy: StarState, key: RowKey, value: number): void {
  if (!TRIED.has(key)) return;
  fresh(live, galaxy);
  const es = applyEdit(live.es, live.id, key, value);
  live.trying = { key, value, es, ahead: aheadOf(es, live.id, pullOfBody) };
  live.version += 1;
}
/** The slider let go of with nothing to keep: as it is. */
export function letTry(live: EditLive): void {
  delete live.trying;
  live.version += 1;
}
/** Where the card's body goes, tried or loose; null: on its orbit and nothing tried, or it goes round nothing. */
function goesTo(live: EditLive): Ahead | null {
  if (live.trying !== undefined) return live.trying.ahead;
  if (live.k < 0 || !live.taken || live.es.bodies.find((b) => b.id === live.id)?.loose !== true) return null;
  if (live.goes === undefined || live.goes.id !== live.id || (live.goes.cards += 1) > GOES_EVERY) live.goes = { id: live.id, ahead: aheadOf(live.es, live.id, pullOfBody), cards: 0 };
  return live.goes.ahead;
}
/** Cards between two workings-out of a loose body's way (about a second). */
const GOES_EVERY = 10;
/** Whether the card's world has just been ended by hand: nothing is left to look at there. The camera is let go of for a flight to its sun. */
export function leftEmpty(live: EditLive, galaxy: StarState): boolean {
  if (live.k < 0 || live.ended?.id !== live.id || live.bound.has(live.id) || !canVisit(galaxy.sb, live.k, -1)) return false;
  live.hold = live.visit = live.seen = null;
  return true;
}
/** That way drawn over the sky, dot by dot. */
export function drawGoes(live: EditLive, galaxy: StarState, pixels: Uint32Array, palette: Palette, w: number, h: number): void {
  const ahead = live.trying !== undefined ? live.trying.ahead : live.goes?.id === live.id ? live.goes.ahead : null;
  if (ahead === null || live.k < 0) return;
  const sun = live.taken ? live.bound.get(`s${live.k}`) : undefined;
  if (live.taken && sun === undefined) return;
  drawAhead(ahead, sun ?? centreOf(galaxy.sb, galaxy.systems[live.k], live.k, here), galaxy, pixels, palette, w, h);
}
/** `[ BLOW UP ]`: the flash and the sparks where `f` was (a world's the smaller). */
function blast(galaxy: StarState, f: Free): void {
  const sun = f.kind !== PLANET;
  // (A world's goes by its size: seen from beside it, and no more than a spark from its sun.)
  burst(galaxy.sb, f, { x: f.vx, y: f.vy, z: f.vz }, sun ? 420 : 260, sun ? 26 : f.r * 4, sun ? f.heat * 0.4 : 0.1, dice);
  flash(galaxy.sb, f, sun ? 14 : f.r * 5, sun ? f.heat : 0.2);
}
/** (Its own dice, so a blast is no draw of the universe's.) */
const DICE = { at: 1 };
function dice(): number {
  DICE.at = (Math.imul(DICE.at, 1664525) + 1013904223) >>> 0;
  return DICE.at / 4294967296;
}

/** An edit of the open body, `make`, done in the sky: whether it changed anything. `key`: the row it goes by. */
function change(live: EditLive, galaxy: StarState, key: RowKey, make: (state: EditState) => EditState): boolean {
  const before = live.es;
  const next = make(before);
  if (next === before) return false;
  // BODY EDITOR B1: a look edit (size, heat, air, rings, a world's type, spin, axis; TURNS' T5 folded in) leaves every body on
  // its rails: set on the system in place (starfieldplus/edits.ts), the system kept WHOLE and visited, nothing set loose.
  // BODY EDITOR B2: so does a mass or motion edit whose rails re-fit (`edit-model.ts`'s `refit`): the new rails and mass set
  // the same way. One body the edit set loose (no rail fits) takes the system, as before.
  if (!live.taken && live.k >= 0 && next.bodies.length === before.bodies.length && next.bodies.every((b, n) => !b.loose && b.parent === before.bodies[n].parent)) {
    const edits = railEdits(galaxy, live.k, before, next);
    if (edits !== null) {
      for (const [id, look] of edits) setLook(galaxy.systems, live.k, id, look);
      live.es = next;
      live.version += 1;
      return true;
    }
  }
  live.es = next;
  live.version += 1;
  const ends = key === 'end' ? endedAt(live, galaxy, before) : null;
  if (!live.taken) {
    take(live, galaxy);
    if (ends !== null) blast(galaxy, ends);
    looks(live, galaxy, before);
    keepView(live, galaxy, typeIn(next, live.id) !== typeIn(before, live.id));
    lightUp(live, galaxy, before, key);
    return true;
  }
  const sb = galaxy.sb;
  if (ends !== null) blast(galaxy, ends);
  // Bodies the edit took away (a moon removed): gone from the sky too.
  for (const [id, f] of live.bound) {
    if (next.bodies.some((b) => b.id === id)) continue;
    f.alive = false;
    live.bound.delete(id);
  }
  for (const b of next.bodies) {
    const f = live.bound.get(b.id);
    const parent = b.parent === null ? undefined : next.bodies.find((one) => one.id === b.parent);
    const pf = parent === undefined ? undefined : live.bound.get(parent.id);
    if (f === undefined) {
      // A body the edit added (a moon): put in against its parent, its speed scaled to the parent's pull in the sky.
      if (parent === undefined || pf === undefined) continue;
      const s = Math.sqrt(pullOfBody(parent) / parent.m);
      put(live, galaxy, b, { x: pf.x + b.x - parent.x, y: pf.y + b.y - parent.y, z: pf.z + b.z - parent.z }, { x: pf.vx + (b.vx - parent.vx) * s, y: pf.vy + (b.vy - parent.vy) * s, z: pf.vz + (b.vz - parent.vz) * s });
      continue;
    }
    // (A world set going round another takes its moons along.)
    if (key === 'circles' && b.parent === live.id && parent !== undefined && pf !== undefined) Object.assign(f, { x: pf.x + b.x - parent.x, y: pf.y + b.y - parent.y, z: pf.z + b.z - parent.z, vx: pf.vx + b.vx - parent.vx, vy: pf.vy + b.vy - parent.vy, vz: pf.vz + b.vz - parent.vz });
    if (key === 'end' && frame(live, galaxy)) [f.vx, f.vy, f.vz] = [originV.x + b.vx, originV.y + b.vy, originV.z + b.vz];
    // Only the edited body's numbers change (what goes round it was loosened by the edit and keeps moving as it was).
    if (b.id !== live.id) continue;
    f.kind = kindOf(b);
    f.m = pullOfBody(b);
    f.r = b.r;
    f.heat = b.heat;
      if (!MOVES.has(key) || b.id !== live.id) continue;
    if (live.k < 0) {
      f.vx = b.vx;
      f.vy = b.vy;
      f.vz = b.vz;
    } else if (parent !== undefined && pf !== undefined) {
      f.x = pf.x + b.x - parent.x;
      f.y = pf.y + b.y - parent.y;
      f.z = pf.z + b.z - parent.z;
      f.vx = pf.vx + b.vx - parent.vx;
      f.vy = pf.vy + b.vy - parent.vy;
      f.vz = pf.vz + b.vz - parent.vz;
    }
  }
  looks(live, galaxy, before);
  for (const b of next.bodies) if (live.k >= 0 && b.role === 'planet' && b.parent !== before.bodies.find((one) => one.id === b.id)?.parent) holdBy(live, sb, b);
  if (live.k >= 0) keepOrbits(live);
  if (live.k >= 0) {
    const changed = typeIn(next, live.id) !== typeIn(before, live.id);
    if (changed) keepView(live, galaxy, true);
    else settleLoose(galaxy);
  }
  lightUp(live, galaxy, before, key);
  if (!alive(sb, live.bound.get(live.id)) && live.k >= 0) live.es = { ...live.es, bodies: live.es.bodies.filter((b) => b.id !== live.id) };
  return true;
}

/** `[ RESET ]`: a system's free bodies taken away and the system back on its rails; a lone added body as its card found it. */
export function resetLive(live: EditLive, galaxy: StarState): void {
  const sb = galaxy.sb;
  live.version += 1;
  delete live.said;
  delete live.trying;
  delete live.goes;
  stepsOf(live, galaxy).length = 0;
  if (live.k < 0) {
    const f = live.bound.get(live.id);
    if (alive(sb, f) && live.was !== null) {
      f.kind = live.was.kind;
      f.m = live.was.m;
      f.r = live.was.r;
      f.heat = live.was.heat;
      f.vx = live.was.vx;
      f.vy = live.was.vy;
      f.vz = live.was.vz;
    }
    refresh(live, galaxy);
    return;
  }
  putOnRails(live, galaxy);
}

/** System `live.k` back on its rails, every look as made. */
function putOnRails(live: EditLive, galaxy: StarState): void {
  const sb = galaxy.sb;
  dropLoose(galaxy, live.k, true);
  standings.get(sb)?.delete(live.k);
  for (const f of live.bound.values()) f.alive = false;
  // (And every other body of it: a rewind puts copies in the place of those the card had.)
  for (const f of sb.free) if (f.part?.k === live.k) f.alive = false;
  live.bound.clear();
  live.hold = null;
  if (live.visit && galaxy.visit === null) {
    galaxy.visit = live.visit;
    galaxy.back = 0;
  }
  live.visit = null;
  if (galaxy.ruler.attend === live.k) attendTo(galaxy, -1);
  // The sun as it was taken: a white dwarf a dwarf again (it came back a whole sun, 1/0.6 as heavy: 0.226 SUNS read 0.376),
  // (one its galaxy's age made: as its age is now); and what it had swallowed before, no more.
  // (Not GONE any more: a rewind or CLEAR has put the system back already, as it was then.)
  const was = live.sun;
  if (live.taken && was !== undefined && sb.how[live.k] === GONE) {
    // (SUNS LIVE AND DIE: one that burnt out by itself is so again, and from the next step on whatever its book says it is by now.)
    const lived = was.aged && livedBy(galaxy) !== null;
    sb.how[live.k] = was.aged && !lived ? WHOLE : was.how;
    sb.grown[live.k] = was.grown;
    if (lived) galaxy.agedDwarf[live.k] = 1;
    else if (was.aged) ageStars(galaxy, galaxy.age);
  }
  live.taken = false;
  resetLook(galaxy.systems, live.k);
  live.es = reset(skyState(galaxy, live.k));
}

/** Why the card's sun is as it is, from the book its sky reads it by (`why.ts`). Nothing for a world, a moon or an added body, or where there is no book. */
function whyOn(live: EditLive, galaxy: StarState, card: Card): string | undefined {
  const k = live.k;
  const lived = k < 0 ? null : livedBy(galaxy);
  if (lived === null) return undefined;
  const name = (place: number): string => (galaxy.systems[place]?.name ?? 'another sun').toUpperCase();
  if (live.id === `s${k}b`) return `BORN BESIDE ${name(k)}, OF THE SAME GAS.`;
  if (live.id !== `s${k}`) return undefined;
  const why = whySun(lived.book, k, lived.f, name);
  if (why === null) return undefined;
  return card.rows.some((row) => row.changed === true) ? `SET BY YOUR HAND SINCE. AS IT WAS MADE: ${why}` : why;
}

/**
 * The card for the page: when it changed since last sent, and every `LIVE_EVERY` steps while its bodies move freely;
 * undefined otherwise (nothing to send). Null once the body is gone (swallowed, merged).
 */
export function cardLive(live: EditLive, galaxy: StarState): EditCard | null | undefined {
  live.since += 1;
  if (live.version === live.sent && !((live.taken || live.trying !== undefined) && live.since >= LIVE_EVERY)) return undefined;
  refresh(live, galaxy);
  live.sent = live.version;
  live.since = 0;
  // (A value tried goes on being tried as the bodies move on.)
  if (live.trying !== undefined) {
    tryLive(live, galaxy, live.trying.key, live.trying.value);
    live.sent = live.version;
  }
  const goes = goesTo(live);
  const card = cardOf(live.trying?.es ?? live.es, live.id);
  const why = card === null ? undefined : whyOn(live, galaxy, card);
  if (card !== null && why !== undefined) card.why = why;
  // `[ FOLLOW ]` stays once the system is loose (BODY EDITOR F1): it moves the camera onto the card's body.
  if (card === null) return null;
  if (card.gone === true && live.ended?.id === live.id) card.line = live.ended.blown ? 'GONE · YOU BLEW IT UP' : 'GONE · YOU TOOK IT AWAY';
  const undo = lastStep(live, galaxy)?.what;
  const sun = live.es.bodies.find((b) => b.id === live.es.bodies.find((one) => one.id === live.id)?.parent)?.name ?? 'ITS SUN';
  return { card, follow: live.k >= 0, ...(goes === null ? {} : { ahead: aheadWords(goes, sun) }), ...(undo === undefined ? {} : { undo }), ...(live.said === undefined ? {} : { said: live.said }), ...(copied === null || card.gone === true ? {} : { copied: copied.name, fits: canPaste(live.es, live.id, copied) }) };
}

/** Whether anything on the card differs from its rails (for the check). */
export const editedLive = (live: EditLive): boolean => live.taken || edited(live.es);
