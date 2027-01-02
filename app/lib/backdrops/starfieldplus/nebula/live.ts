/**
 * NEBULAE, LIVE: the clouds that stand in the galaxy you are in, on the page. Nothing here waits. A helper thread (`./helper.ts`) makes the
 * clouds and looks at them; this asks it for what is wanted most, and each picture only looks up what has come (`./kept.ts`).
 *
 * WHAT YOU SEE, AND WHEN. A cloud with no picture yet is not drawn (never a wrong one); its first is a coarse one, asked for at once, and
 * comes up over `RISE` seconds. Finer ones then take its place, a few cells at a time (`SWAP`), and so does one looked at from where you are
 * now as you move. Till it comes the last one stays, turned and stretched to where the cloud is.
 *
 * AS YOU FLY IN it thins (`kept.ts` `VEILED`, by where you are and nothing else). A picture made farther off is too bright here: till one from here comes,
 * it is laid as much dimmer, so nothing jumps.
 *
 * THOSE YOU ARE IN AND AMONG are looked at together, all round you, as one sky: so it costs one look up a cell however many they are.
 *
 * HOW IT CHANGES WHILE YOU WATCH. The cycle is cut into `TICKS`, each about as far as a cloud's front is thick, so two pictures next to each
 * other differ by no more than its own edge. The page has the picture of the tick it is at and of the next, and as the time between them
 * goes by, more of its dots are the second's: each changes once a tick, at its own moment. Which dots, and when, comes from the
 * universe's clock alone: the same for everyone. A machine too slow for every tick goes by twos, fours or eights, and has everyone's picture
 * again at the end of each.
 *
 * WHERE THERE IS NO HELPER (or it has failed) `drawNebulae` says no, and the galaxy's own old clouds are drawn. A HIDDEN TAB draws
 * nothing, so asks nothing; after a minute the helper ends and gives its memory back. MOTION OFF: the picture stands still, and one four
 * ticks on takes its place now and then.
 */
import type { Eye } from '../../seeing/layers';
import type { Camera } from '../universe';
import { NIGHT, farNow } from '../faraway';
import { bandNow } from '../sky-band';
import { NEAR_WAYS } from '../near-ways';
import { createHelper, nebulaThread, type Block, type Helper, type Less } from './helper';
import { BALL, boxOf, type Box, crossOver, cutTo, type Ends, type Lies, hiddenAt, hidesAt, front, lay, layAlone, layBetween, outside, Piece, putSheet, readyDepths, Stand, shownAt, TILE_REACH, turnInto, turnSlowly, WHICH, within, wornBy, fireOf, type Fire, type From, type Frame, type Laid, type Tile } from './kept';
import type { Making } from './makers';
import { expOf, eyeSets, insideAt, lentBy, nearAt, OWN, paleAt, strengthOf } from './march';
import type { Lamp } from './volume';
import { sheetIn } from './sheets';
import { forgetAirs, grainsIn, LINES_APART, mixedAir, throughAir, TIMES, warmed, type Air, type Ball } from './air';
import { restLaying } from './laying';
import { MET } from '../../cyclical/clouds-switch';

export { MET };

/** THE SWITCH: star-birth and dark clouds in place of the galaxy's old coloured gas. (ON: Luke, 2026-12-24: "the nebula may go live, the pictures sent yesterday were great". Off again: `false` here, and the line for `0.3/burning/gulf/still` back in `Temp/omega-laws/known.cjs`.) */
export const NEBULAE = { on: true as boolean };

/** Whether a cloud is looked through as you go in: by its kind's own switch. */
const goesIn = (c: Cloud): boolean => (c.stood.making.kind === 'birth' ? MET.inside : c.stood.making.kind === 'dark' && MET.dark);
/** The point of a galaxy the wheel goes to (`cyclical/road.ts`), where a cloud is met by the law: else, as it was, the sun nearest to that. */
export function goingTo<T>(spot: T | undefined): T | undefined { return anyMet() ? spot : undefined; }
const anyMet = (): boolean => MET.near || MET.inside || MET.dark;

/** A cloud that stands somewhere: what it is made of, where, how big, and how old. */
export type Stood = {
  readonly name: string;
  readonly making: Making;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly size: number;
  /** Its age at a share of the cycle (as the front goes: the share of its gas gone), and whether it changes at all. */
  readonly ageAt: (f: number) => number;
  readonly changes: boolean;
  /** Which of its suns burn. */
  readonly on: readonly boolean[];
  /** Lamps that shine on it for a while, at a share of the cycle (`volume.ts` guests), and which they are now, in a word: another, and it is looked at anew, so the last one's light goes with it. */
  readonly guestsAt?: (f: number) => readonly Lamp[];
  readonly guests?: string;
  /** How it is made, in a word: another one, and it is made again. */
  readonly made: string;
  /** How much of it is there yet, 0 to 1 (left out: all): a dead sun's, coming in as the ring its end drew goes out. Its light and what it hides alike. */
  readonly shown?: number;
};
/** What a galaxy has standing now, at `f` of the cycle (null: not known yet); asked for every picture (`cyclical/nebula-hookup.ts` hands it in). */
export type Source = (helper: Helper) => { readonly f: number; readonly clouds: readonly Stood[] } | null;
const SOURCES = new WeakMap<object, Source>();
export const standNebulae = (sky: object, source: Source): void => void SOURCES.set(sky, source);

/** The steps a cycle is cut into: a middling star-birth cloud lives 56 of them, so one is about as far as its front is thick. */
export const TICKS = 512;
/** Seconds a cloud's first picture comes up in, and a newer one takes the last one's place in. */
const RISE = 1.9;
const SWAP = 0.85;
/** ...and how much quicker, at the most, the sky round you comes up over a cloud's own picture from outside. */
const QUICKER = 4;
/** ...and how much quicker it goes as you come out, its own picture standing ready. */
const GOES = 6;
/** ...at so many of a cloud's sizes a second out of it; the quicker, the quicker. */
const LEISURE = 0.7;
/** How fine a cloud is worked out, by how many cells it is from its middle to its edge (a galaxy may have a hundred: the far ones must cost next to nothing). A big one's first is `FIRST`. */
const FIRST = 32;
/** ...but for the sky round you, no coarser than this: from within, a block of `FIRST` shows its own straight sides. */
const INSIDE = 56;
const SIDES = [{ side: 16, to: 9 }, { side: 32, to: 24 }, { side: 56, to: 64 }, { side: 96, to: Infinity }] as const;
/** Smaller than this (cells) it is not drawn at all. */
const SPECK = 1.6;
/** From within (this many of its sizes from its middle) it is seen all round; and it is let go again so much farther out. */
const ROUND = 1.32;
const LET_GO = 1.42;
/** ...or, while its own picture is not up yet, no farther than this: from there on the sky as it was within it is cut off at straight edges and full of holes, and no cloud at all is less wrong till its own comes. (Nor for one behind you.) */
const HOLDS_ON = 1.5;
/** THE WAY OUT: from `LEAVE` of a cloud's size its own picture from outside is asked for before all else, looked at from `LEAD` of it on your way; the sky round you lets the cloud go once that stands ready, from `TOO` on (from `OUTER` till 2026-12-25: a sky no longer bent out after you is too unlike it by then, and the light jumped); turned back by `BACK_IN`, it is taken in again. */
const LEAVE = 0.72;
const LEAD = 1.1;
const OUTER = 0.98;
/** ...sooner the faster you go, for the picture has to stand ready there (`TILL` times as long as a look takes, and never before `SOONEST` of its size); and with one cloud let go, those round you as well lie behind you from `TOO` on. */
const TILL = 2.5;
const SOONEST = 0.35;
const TOO = 0.8;
/** So many ticks old, and a picture kept ready is made again. */
const OLD = 8;
/** From outside: so much nearer or farther (one over how far off, in its sizes) than its picture was seen from, that it would be drawn out of shape. */
const BENT = 0.2;
/** What is asked for first: one you are going away from is wanted so much less than one you are coming to; and one at the edge of the screen so much less than one you look at. */
const BEHIND = 0.8;
const ASKEW = 0.6;
const BACK_IN = 0.08;
/** The most dots across a tile. */
const MOST = { outside: 480, /** (...of one before you, at rest: down to a cell from 1.3 of its sizes on.) */ before: 700, within: 150 };
/** How far out of place (cells) a picture may be before one from here is asked for; and so far that a rough one now is better than a fine one later. */
const OUT = { fine: 1.4, round: 4, rough: 9 };
/** Asked and not answered, at the most, of what can't wait: one being looked at, one to go on with. */
const ASKED = 2;
/** What can wait (a finer one, the next tick) waits so many times as long as the last look took: a small machine draws its own pictures more slowly while its helper is at work, so the helper rests more than it works; and as you fly, when a picture costs the most, longer. */
const REST = 3;
const REST_FLYING = 6;
/** A need from here on can't wait. */
const AT_ONCE = 40;
/** While the sky stands still (moves by less than `still` cells a picture) its rows are gone over in four turns; by less than `moved` in three, up to `more` in two, and past that every other row stands for two. `rest`: standing at a star, whose view circles by itself, in so many however near the gas is that goes by. */
const ROWS = { still: 0.05, moved: 0.5, more: 1.4, rest: 3 };
/** The two small airs of a cloud: asked for from so many of its sizes off the one your star is in, or `near` one, made again when so many ticks old; what is looked through them comes up in `comes` seconds. */
const SOFT = { from: 70, near: 3, old: 12, comes: 0.6 };
/** Seconds a cloud out of sight keeps its picture. */
const FORGET = 20;

/** A picture kept: from where, at what tick, how fine, and (`word`) of which clouds with which suns in which inks. */
type Shot = { tiles: Tile[]; /** The frames it is in (the same as another's: the two are looked up as one). */ frames: readonly Frame[]; x: number; y: number; z: number; tick: number; fine: number; dots: number; word: string; names: readonly string[]; round: boolean; /** The nearest cloud in it, and how far off its middle was (its own sizes). */ near: string; off: number; /** Kept as light, by the law of a cloud that is round you: how far inside the nearest one that was; and, left open, whose gas right round you is to be laid before it, from which place in it. */ inside: number; open: { name: string; air: Air; x: number; y: number; z: number; much: number } | null; /** THE SAME AT A LATER HOUR (`laterFor`), looked at with it: what it turns into as that comes; and how far its own dots have (`kept.ts` `turnSlowly`: whoever shows it goes on from there). */ later?: Shot; gone?: number; /** (The later one's: the tick of the look it was told by; by that it grows old.) */ asked?: number };
/** How many ticks ago it was looked at. */
const ageOf = (s: Shot, now: Now): number => Math.abs((s.asked ?? s.tick) - now.tick);
/** What is shown: a picture, the next tick's, and how far from the one to the other. */
type Pair = { a: Shot; b: Shot | null; part: number; /** How far `a`'s own dots have been turned into `b`'s (the two in the same frames: then only `a` is looked up). */ turned: number };
type Cloud = {
  stood: Stood;
  /** The finest block the helper has made. */
  side: number;
  /** This picture's own sums: the camera in its block, how far off it is (in its own sizes), how big (cells from middle to edge), and whether any of it is on the screen. */
  e: From;
  off: number;
  cells: number;
  /** ...and in the picture before. */
  before: number;
  ahead: boolean;
  /** Its own pictures, while you are not in it. */
  view: View;
  /** All its gas as the page looks through it from within (`air.ts`): of what tick, with which suns in which inks. */
  air: { air: Air; tick: number; word: string } | null;
  airs: boolean;
  /** ...and the two small ones that are there before you are (`SOFT`), as it is from within and from before it; and how far what is looked through them has come up (0 to 1). */
  soft: { within: Air; before: Air; tick: number; word: string } | null;
  softly: boolean;
  come: number;
  /** The pictures made ahead on the way through it, by `STAGES`; whether one is being made; and how far the sky round you, there and good, has taken over from them. */
  stages: Stage[];
  staging: boolean;
  walling: boolean;
  /** (When the last quick one was asked for, in seconds.) */
  wallAt: number;
  /** (The tick the last fine one was asked for: a quick one meanwhile is of the same hour, or the cloud would be lit anew for each in turn.) */
  stageTick: number;
  /** Seconds quick ones took while a fine one was being made (that one waited for them: its own pace is told without). */
  walled: number;
  settled: number;
  /** Which of those stands now, which is taking its place, and how far that has; and how much of the cloud they show. */
  stands: { on: Stage | null; to: Stage | null; much: number; share: number; /** How much of that changed in this picture. */ gave: number };
  /** What of it was laid in this picture: which of those, and how much of it; and whether it was looked through anew. (A sun behind it asks: `throughNebulae`.) */
  laid: { stage: Stage | null; share: number; soft: boolean };
};
/** One of those: kept in depths, of what the screen takes in from (x, y, z) looking (fx, fy, fz), the cloud's own places; `come`: how far it has come up. */
type Stage = { tiles: Tile[]; x: number; y: number; z: number; fx: number; fy: number; fz: number; off: number; tick: number; word: string; dots: number; come: number; looks: readonly [number, number]; /** Which clouds are in it. */ names: readonly string[]; /** Its fine fire (`kept.ts` `Fires`), whether some is asked for, and whether it has all it will get. */ fire: Fire | null; firing: boolean; fired: boolean; /** Whether all of its clouds are in it, and nothing cut off: then only where they stand on the screen is it laid. */ whole: boolean; /** Which of its sides are where the clouds end. */ ends: Ends; /** A quick one of the walls alone (`WALLS`): it stands till a fine one of that place is there. */ quick: boolean };
/** What has pictures: one cloud, or all those you are in and among, seen as one sky round you. */
type View = {
  members: Cloud[];
  /** Standing still (it goes out once it doesn't). */
  here: boolean;
  shown: Pair | null;
  old: Pair | null;
  /** One that came while another was taking its place: next. */
  waits: Shot | null;
  /** THE TWO KEPT READY for the way in and the way out (`FROM`), the near one first. */
  ready: (Shot | null)[];
  /** How far the shown pair has taken the old one's place, and how far up it has come: 0 to 1. */
  swapped: number;
  risen: number;
  asked: boolean;
  /** Seconds its looks take to come, lately. */
  took: number;
  /** How far out of place its picture is (cells), and how fast that grows (cells a second). */
  out: number;
  drift: number;
  /** ...and by how much since the last picture, and of which that was measured (another's place is no movement). */
  moved: number;
  of: Shot | null;
  /** How much of it gave way to another since the last picture (0 to 1). */
  gave: number;
  seenAt: number;
};
type Held = { /** The last whole round of rows, where only such are shown (`lastRound`); null: what is being laid is shown. */ whole: Int32Array | null; /** ...and the moment all its rows are laid as of (`asOf`). */ moment: Moment | null; /** What was left of the way the wheel takes you (`Looking.left`), and by how much a turn of it takes you nearer. */ carries: number; stride: number; /** When it was last turned, and how long after the time before. */ turned: number; every: number; /** How many times the helper had been lost, with all its blocks. */ losses: number; /** THE SKY ROUND YOUR STAR, kept ready while you stand off from its cloud: of the clouds that will be round you there. */ home: View; /** ...and one from a little before it, where a dead sun lights that cloud (`BEFORE_STAR`). */ before: View; /** Whether the helper was told to rest. */ quiet: boolean; /** Whether nothing was laid in the last picture (`gone`). */ bare: boolean; /** Till when you count as rolling (seconds). */ rolls: number; /** How far off your star was in the last picture. */ away: number; /** Whether you are coming nearer to it. */ nears: boolean; /** Your star; the few clouds that matter most; and of those the ones you head for. */ goal: { x: number; y: number; z: number } | null; few: readonly Cloud[]; firsts: readonly Cloud[]; sky: object; clouds: Map<string, Cloud>; round: View; at: number; tick: number; pace: number; /** The clouds as they lie on the screen, whose rows are gone over in turn, `row` next; and the camera at the last picture. */ sheet: Int32Array; wide: number; row: number; /** ...in rounds of so many. */ turns: number; was: From; swing: number; /** Flying from star to star, by the last picture; and the clouds a sun may be behind, as they lie on the screen now. */ flies: boolean; /** How many of its four bands still have the big dots of a flight. */ fines: number; dusty: Dusty[]; /** How far off each cloud was a picture ago; those the sky round you has let go, with the farthest off they have been since; and how fast the camera goes (units a second), evened out. */ offs: Map<string, number>; left: Map<string, number>; speed: { x: number; y: number; z: number }; /** By how much of what is left you come nearer to what you go to, and by how much the view turns (radians, about the upright), a second: evened out over a roll or two. */ nearing: number; turns_: number; yaw: number; /** When this roll began (seconds). */ begun: number; /** Since when no cloud is near (`FAR_OFF`). */ farFrom: number };
/** A picture that may hide a sun: from where it is seen, how far off its cloud is and how big (the galaxy's units), and the circle on the screen it is in (`r2` its square; endless: all round). `part`: less than 1 while the sky round you takes the same cloud over, so it dims nothing twice. */
type Dusty = { v: View; part: number; from: From; off: number; size: number; sx: number; sy: number; r2: number };

export type Looking = {
  eye: Eye;
  /** A word for the eye, the ground and the brightness: a new one, and every picture is made again in its inks. */
  inks: string;
  ground: number;
  expose: number;
  /** Seconds that go by whether or not the universe's do. */
  now: number;
  still: boolean;
  /** The star you are at or on your way to (the galaxy's own places): the wheel takes you to it and back from it. */
  to?: { x: number; y: number; z: number };
  /** How much nearer to it the wheel is still carrying you: what is left of the way, as a share of what it is now (1: you are there; above 1: off from it). */
  left?: number;
  /** How far on the night is at the star you are at (`../faraway.ts` `nightOf`; 0: none): the clouds you are not in are dimmer by it, and stand where they are. */
  night?: number;
  /** Nothing of them is seen (from outside the galaxy, `../hearth.ts`): all goes on as it does, but none is laid. */
  gone?: boolean;
};
/** What one picture knows. */
type Now = Looking & { camera: Camera; /** Half of what the screen takes in, corner to corner, across and up (radians). */ cone: number; wide: number; high: number; tick: number; pace: number; turning: boolean; flies: boolean; /** How much may be asked of its helper just now (`./helper.ts`). */ less: Less };

let helper: Helper | null = null;
let held: Held | null = null;
/** What the last picture did (the checks and the timings read it). */
export const NEBULAE_SEEN = { /** What last became of its helper, and why (nothing: it has done its work); and how much is asked of it. */ why: '', less: 1, clouds: 0, drawn: 0, cells: 0, bytes: 0, looks: 0, waited: 0, within: 0, /** (Whether the sky round you is up.) */ sky: false, /** ...and is open, and how many grains and wisps hang about you. */ open: false, grains: 0 };

/** The helper, started the first time it is wanted (its own file is only then fetched); null: on its way; false: none here. */
let fetching = false;
let missing = false;
function helperNow(): Helper | null | false {
  if (helper !== null) return helper;
  if (nebulaThread.start !== null || missing) return (helper = createHelper(() => (nebulaThread.start as () => Worker)(), { told: (why) => void (NEBULAE_SEEN.why = why) }));
  if (typeof Worker === 'undefined') return false;
  if (!fetching) {
    fetching = true;
    // (A file that fails to load: the page's own hand, by way of a helper that never starts.)
    void import('./boot').catch(() => {
      missing = true;
    });
  }
  return null;
}
/** The clouds that stood in the sky drawn last (of `sky` alone, if it is given; none known yet: none): what the road asks which one is under the pointer (`cyclical/road.ts`). */
export const standingNow = (sky?: object): Stood[] => (held === null || (sky !== undefined && held.sky !== sky) ? [] : [...held.clouds.values()].filter((c) => c.view.here).map((c) => c.stood));
/** Forgets everything and ends the helper (the checks; a sky let go is forgotten by itself). */
export function endNebulae(): void {
  helper?.end();
  helper = null;
  held = null;
  restTill = 0;
}

/**
 * THE WAY IN AND THE WAY OUT ARE THE SAME TWO PICTURES, made while you stand: seen from `FROM` of a cloud's sizes on the line the wheel takes, `ENOUGH` of the dots of a fine one across (a roll is drawn half as fine). One seen from so far holds as long as one over how far off you are and one over
 * how far off it was seen from differ by no more than `BENT`: from 5 that is from any distance down to 2.5, from 1.7 from there till you are in it. (From right before it its near side covers half of it: still up when you were two sizes
 * off, that one made the cloud smaller than it had been coming in, and its hollow gone.)
 */
const FROM = [1.7, 5] as const;
const ENOUGH = 0.6;
/** ...of its size where it is largest while it holds (its own sizes off); and a quick one, from a coarse block, that is there first, so much of that. */
const HOLDS = [1.7, 2.5] as const;
const QUICK = 0.6;
/** WHAT DECIDES WHETHER A PICTURE STAYS: first its FACE (seen from the side you see the cloud from, or will at its distance: the cosine, for a cloud your star is in and for others), then its distance (`BENT`), and only then how fine it is. */
const FACE = { mine: 0.99, others: 0.93 };
/** Where your star is in a cloud's own places. */
const goalIn = ({ stood }: Cloud): { x: number; y: number; z: number } | null => {
  const g = held?.goal ?? null;
  return g && { x: (g.x - stood.x) / stood.size, y: (g.y - stood.y) / stood.size, z: (g.z - stood.z) / stood.size };
};
/** Whether your star is in it. */
const holdsGoal = (c: Cloud): boolean => {
  const g = goalIn(c);
  return g !== null && Math.hypot(g.x, g.y, g.z) < 1;
};
/**
 * Where the wheel has you when you are `from` of its sizes from its middle (its own places): straight back from your star, against the way you look. Reckoned from the star and not from you: from forty sizes off a hair's turn of the head is half
 * a cloud. One your star is only beside is seen from there; any other, straight from it to you.
 */
function onLine(c: Cloud, from: number): { x: number; y: number; z: number } {
  const { e, off } = c;
  const g = goalIn(c) ?? e;
  const far = Math.hypot(g.x, g.y, g.z);
  if (far > 3) return { x: (e.x * from) / off, y: (e.y * from) / off, z: (e.z * from) / off };
  if (far >= from) return g;
  const back = g.x * e.fx + g.y * e.fy + g.z * e.fz;
  const t = back + Math.sqrt(back * back - far * far + from * from);
  return { x: g.x - e.fx * t, y: g.y - e.fy * t, z: g.z - e.fz * t };
}
/** Whether a picture shows the face of a cloud you see now, or will when you are as near as it was seen from. */
function faces(c: Cloud, shot: Shot): boolean {
  const far = Math.hypot(shot.x, shot.y, shot.z);
  const at = c.off > far || c.off < 1 || holdsGoal(c) ? onLine(c, far) : c.e;
  return (shot.x * at.x + shot.y * at.y + shot.z * at.z) / Math.max(1e-6, far * Math.hypot(at.x, at.y, at.z)) > (holdsGoal(c) ? FACE.mine : FACE.others);
}
/** Whether it was seen from quite another side (over 60 degrees round): laid from here it is edge on, or its back, and nothing of it is to be seen. */
const backOf = (c: Cloud, shot: Shot): boolean => shot.x * c.e.x + shot.y * c.e.y + shot.z * c.e.z < 0.5 * Math.hypot(shot.x, shot.y, shot.z) * c.off;
/**
 * A picture made from the other side, and you are before the cloud and not in it: seen nearly edge on it is a thin torn sliver. It goes at once, and one from here is asked for, however you fly. (Found 2026-12-25: with a slow helper the way in began with the picture from the flight to the star, 78 degrees round, and in a roll nothing
 * new was asked: so it stood there till the sky round you came.)
 */
const edgeOn = (c: Cloud): boolean => MET.near && c.off > LEAD && c.off < FAR_OFF.from && c.view.shown !== null && backOf(c, c.view.shown.a);
/** ...or so far aside (`ASIDE`, a cosine: 37 degrees) that it is squeezed: laid from here it is a strip. */
const ASIDE = 0.8;
const asideOf = (c: Cloud, shot: Shot): boolean => shot.x * c.e.x + shot.y * c.e.y + shot.z * c.e.z < ASIDE * Math.hypot(shot.x, shot.y, shot.z) * c.off;
const bent = (c: Cloud, shot: Shot): boolean => Math.abs(1 / Math.max(LEAD, c.off) - 1 / Math.max(LEAD, Math.hypot(shot.x, shot.y, shot.z))) > BENT;
/** Whether it shows the face it would be made with now (`lookAt`): what is kept ready is right by that, and not by where you stand, or beside a cloud it was made again and again. */
function asMade(c: Cloud, shot: Shot): boolean {
  const far = Math.hypot(shot.x, shot.y, shot.z);
  const at = onLine(c, far);
  return (shot.x * at.x + shot.y * at.y + shot.z * at.z) / Math.max(1e-6, far * Math.hypot(at.x, at.y, at.z)) > (holdsGoal(c) ? FACE.mine : FACE.others);
}
/** Whether one of the two is there and right: of this cloud with these suns, from its finest block, its face, and (`old`) not too many ticks old. */
function isReady(c: Cloud, n: number, now: Now, old = Infinity): boolean {
  const shot = c.view.ready[n];
  return shot !== null && shot.word === wordOf(c.view, now) && asMade(c, shot) && (!c.stood.changes || ageOf(shot, now) <= old);
}
/** Which of the two is the one for where you are. */
const whichNow = (c: Cloud): number => (MET.near && c.stood.making.kind === 'birth' ? (nearAt(c.off) > 0 ? 0 : 1) : 1 / Math.max(LEAD, c.off) > (1 / FROM[0] + 1 / FROM[1]) / 2 ? 0 : 1);

const newView = (now: number): View => ({ members: [], here: true, shown: null, old: null, waits: null, ready: [null, null], swapped: 1, risen: 0, asked: false, took: 0.3, out: 0, drift: 0, moved: 0, of: null, gave: 0, seenAt: now });
/** The camera, in the build every eye has (`kept.ts`). */
const HERE = new Stand();
function newCloud(stood: Stood, now: number): Cloud {
  const c: Cloud = { stood, side: 0, e: new Stand(), off: 0, cells: 0, before: 0, ahead: false, view: newView(now), air: null, airs: false, soft: null, softly: false, come: 0, stages: [], staging: false, walling: false, wallAt: -99, stageTick: 0, walled: 0, settled: 0, stands: { on: null, to: null, much: 0, share: 0, gave: 0 }, laid: { stage: null, share: 0, soft: false } };
  c.view.members.push(c);
  return c;
}
const forget = (v: View): void => void Object.assign(v, { shown: null, old: null, waits: null, ready: [null, null], swapped: 1, risen: 0 });

/** Laid by its own gas (`kept.ts` `lay`), a picture made elsewhere is only out by what now hides what: so much of how far its gas has moved on the screen. */
const STALE = 0.35;
/** How far (cells) a picture made elsewhere is out of place at the most, seen from here. */
function outOf(shot: Shot, v: View, camera: Camera): number {
  const { focal } = camera;
  if (v.members.length === 0) return 0;
  const c = v.members[0];
  if (shot.round && c.view === v) return (Math.hypot(c.e.x - shot.x, c.e.y - shot.y, c.e.z - shot.z) / 0.35) * focal * STALE;
  if (shot.round) {
    // From within, the near walls are about a third of a block off.
    const least = v.members.reduce((s, m) => Math.min(s, m.stood.size), Infinity);
    return (Math.hypot(camera.x - shot.x, camera.y - shot.y, camera.z - shot.z) / (0.35 * least)) * focal * STALE;
  }
  const [dx, dy, dz] = [c.e.x - shot.x, c.e.y - shot.y, c.e.z - shot.z];
  const moved = Math.sqrt(dx * dx + dy * dy + dz * dz);
  // From outside the tile turns with you; what is out is the cloud's depth before and behind that plane.
  const off = Math.max(c.off, ROUND);
  const was = Math.hypot(shot.x, shot.y, shot.z);
  const turned = Math.sqrt(Math.max(0, moved * moved - (c.off - was) ** 2)) / off;
  return STALE * (0.6 * turned + (0.35 * Math.abs(Math.log(off / was))) / off) * c.cells;
}

const smooth = (a: number, b: number, x: number): number => {
  const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a);
  return t * t * (3 - 2 * t);
};
/**
 * A PICTURE HOLDS NEAR WHERE IT WAS MADE, and no farther. Laid from elsewhere its near gas is drawn out, by how much nearer you are to that than it was seen from, till it tears and the sky behind the cloud stands in its holes. How far that is its own gas says (`kept.ts` `wornBy`): it holds whole till so `worn`, and not at all from so worn on,
 * or seen from so far aside (`aside`, a cosine); then what stands there is the cloud looked through anew: softer, and whole (`layAlone`). ONE rule for every picture there is: from outside, round you, open or not, and made ahead.
 */
const HOLDS_TO = { worn: [0.2, 0.42], aside: [0.82, 0.94], /** ...and from so many of its sizes off on nothing stands in for it: small and far, any picture will do. */ far: [2.7, 3.4], /** (One you only pass: its own picture, crisp and a little worn, till right before its edge. The soft one took its place from 2.7 of its sizes on: a smear beside a crisp pillar, 2026-12-26.) */ passed: [1.1, 1.5] } as const;
/** How much a cloud so far off needs nothing to stand in for its picture. */
const farEnough = (c: Cloud): number => { const [a, b] = holdsGoal(c) ? HOLDS_TO.far : HOLDS_TO.passed; return smooth(a, b, c.off); };
/** How much a picture may be trusted from here, 0 to 1 (1 also where there is nothing to put in its place). */
function trust(shot: Shot, c: Cloud | undefined): number {
  if (c === undefined || !goesIn(c) || c.soft === null || c.come <= 0) return 1;
  const { e, off, stood } = c;
  const H = HOLDS_TO;
  let holds: number;
  if (shot.round) {
    // (An open one has none of the gas right about its place: that is looked at anew, and so it wears the slower by itself.)
    const gone = held === null ? 0 : Math.hypot(held.was.x - shot.x, held.was.y - shot.y, held.was.z - shot.z);
    holds = 1 - smooth(H.worn[0], H.worn[1], wornBy(shot.tiles, gone / stood.size, stood.size));
  } else {
    const was = Math.hypot(shot.x, shot.y, shot.z);
    const facing = (shot.x * e.x + shot.y * e.y + shot.z * e.z) / Math.max(1e-6, was * off);
    holds = (1 - smooth(H.worn[0], H.worn[1], wornBy(shot.tiles, Math.hypot(e.x - shot.x, e.y - shot.y, e.z - shot.z)))) * smooth(H.aside[0], H.aside[1], facing);
    holds += (1 - holds) * farEnough(c);
  }
  return 1 - (1 - holds) * c.come;
}

/**
 * WHAT YOU WILL SEE ON THE WAY IN IS MADE BEFORE YOU ARE THERE. The wheel takes you along one line, and out again, and the view goes slowly round what you go to: so where you will be and which way you will look is known some seconds ahead. For the first moment at which no picture there is holds any more, the next one is made: of what the screen will
 * take in then, sharp, in three depths (`kept.ts` `paintDeep`), so its near walls go by as you move from it to the one after. From one into the next, and so back again (`standNow`).
 * One holds till it is so worn (`holds`: from, to; `kept.ts` `wornBy`), and is made for so far on in the while it is wanted (`mid`; `last`: so much farther while there is nothing at all to put in its place; the next is wanted from so worn on: `wants`; where you stand and look from `rests` on: its fine fire is worth more than a newer one without), and as long as you look its way (`looks`: radians; `stands`: one made for one who stays, which is `stays` times as wide as the screen and the others `spare`); it comes up in `comes` seconds, if you are there before it is; and once you stand still and
 * the sky round you is there, and good, that takes over in `settles`, once none of these is good here any more: it has not their fine fire. `begins`: so near the middle (made from before the cloud one holds the farther, the farther off that was); `stops`: so many of the places the wheel leaves you at, one made in `quick` seconds, `waits` seconds from one to the next, and none may be missing for so many more (`looksOn`); `soon`: no more seconds ahead than that; `dots`: so many of the screen's cells a dot has, at the least and at the most, by the time there is; `cost`: seconds a dot takes, till one is timed; `old`: ticks, and it is no good; `keeps`: so many.
 * (Measured, 2026-12-25, `Temp/nebula-near/stage.cjs`: where it is made 3 in 100 other than the truth, a tenth on 7 to 13; looked through softly, as it was till then, 20 to 60, and a blur.)
 */
const STAGES = { /** (Farther off than that, in its sizes, a cloud is before you and not round you.) */ before: 1.2, turns: 0.7, leads: 0.6, leadsBy: 3.2, turned: 0.5, /** (...and that share of it at the least, however worn the one that goes: with 0.12 a whole cloud went from crisp and bright to soft and dim in two pictures, 2027-01-02.) */ least: 0.3, shows: 0.3, holds: [0.35, 0.6], wants: 0.2, rests: 0.25, plain: 0.2, /** (And one made for the next stop.) */ next: 0.08, /** (One that ends on the screen counts for so much more worn.) */ short: 0.6, last: 1.7, mid: 0.6, stops: 2, quick: 0.7, /** (...and so many it is given: as one circles by near gas a finer one is worn as it comes; its fire comes after.) */ spends: 0.45, waits: 1.5, looksOn: 1.5, looks: [0.16, 0.27], stands: [0.3, 0.42], /** (...with all of the cloud in it.) */ round: [1.2, 1.5], spare: 1.42, stays: 1.65, comes: 0.1, settles: 1.2, begins: 4.5, soon: 6, /** (One made so near a place tells how long another would hold there; and less far than `vain`, each way, is next to nothing: a fifth of a second of the slow way round.) */ tells: 0.15, vain: 0.03, /** (Seconds, and one stays: from then on the way out is thought of too. Sooner, it took the place of the next one in.) */ stayed: 2, dots: [0.19, 0.38], /** (How crisp its dots stand beside each other: `kept.ts` `Laid.edge`.) */ edge: 0, cost: 1.1e-5, old: 10, keeps: 7 } as const;
/** How far one not made yet will hold, each way, from what those so far off the middle did (`old.cjs`): the nearer the gas, the less far. */
const willHold = (off: number): number => Math.max(0.07, (off - 0.5) * 0.25);
/** ...and how far one that is there does hold, each way, for somebody at rest: told by its own gas. */
function doesHold(s: Stage): number {
  let far = 0;
  while (far < 0.4 && wornBy(s.tiles, far + 0.01) < STAGES.rests) far += 0.01;
  return far;
}
/** How worn one is for somebody there; and how much it holds for one there who looks that way. */
const wornAt = (s: Stage, x: number, y: number, z: number): number => wornBy(s.tiles, Math.hypot(x - s.x, y - s.y, z - s.z));
/** Whether it is good there still, or another is wanted. */
function isGood(s: Stage, x: number, y: number, z: number, fx: number, fy: number, fz: number, worn: number = STAGES.wants): boolean {
  return wornAt(s, x, y, z) < worn && Math.acos(Math.max(-1, Math.min(1, s.fx * fx + s.fy * fy + s.fz * fz))) < s.looks[0] && reaches(s, x, y, z, fx, fy, fz);
}
/**
 * WHERE A PICTURE MADE AHEAD ENDS. It is of what a screen takes in from its own place, with some to spare; from another place, or another way round, its edge may stand on the screen: seen from farther back it is too narrow, however little worn, and beyond a ragged rim of dots there was nothing (2026-12-26: made for the next stop in, it stood while one rested
 * at the one before). So one that ends on the screen is good for nothing there, and what is bare all the same the soft look fills (`filled`). Told by how far off its gas is on the whole, for its far depth and its middle one. How far within its edge a line of sight goes, as a share of its width (below nothing: beyond it).
 */
const reachesOf = new WeakMap<readonly Tile[], readonly number[]>();
const farOf = (tiles: readonly Tile[]): readonly number[] => {
  let mine = reachesOf.get(tiles);
  if (mine === undefined) reachesOf.set(tiles, (mine = tiles.slice(0, 2).map((t) => { let sum = 0; for (let n = 0; n < t.near.length; n += 1) sum += t.near[n]; return Math.min(3, t.near.length / Math.max(1e-6, sum)); })));
  return mine;
};
function marginOf(s: Stage, x: number, y: number, z: number, dx: number, dy: number, dz: number): number {
  if (s.whole) return 1;
  const { ends } = s;
  const [f] = s.tiles;
  const [px, py, pz] = [x - s.x, y - s.y, z - s.z];
  let least = 1;
  for (const far of farOf(s.tiles)) {
    const [a, b, c] = [px + dx * far, py + dy * far, pz + dz * far];
    const ahead = a * f.nx + b * f.ny + c * f.nz;
    if (ahead <= 0.02) return -1;
    const u = ((a * f.rx + b * f.ry + c * f.rz) / ahead - f.left) / f.wide;
    const v = ((a * f.ux + b * f.uy + c * f.uz) / ahead - f.low) / f.high;
    // (Where the clouds end is no edge: counted as one, no picture from right before a cloud was ever wide enough, and the same quick one was made over and over, seven times, till no fine one had its turn.)
    least = Math.min(least, ends[0] ? 1 : u, ends[1] ? 1 : 1 - u, ends[2] ? 1 : v, ends[3] ? 1 : 1 - v);
  }
  return least;
}
/** Half of what the screen takes in, across and up, as tangents: what it was in the last picture. */
const screen = { across: 0.9, up: 0.5 };
/** Whether it fills the screen from there (its corners and the middles of its sides; the view is never tilted). */
function reaches(s: Stage, x: number, y: number, z: number, fx: number, fy: number, fz: number): boolean {
  if (s.whole) return true;
  const flat = Math.max(1e-6, Math.hypot(fx, fz));
  const [rx, rz] = [fz / flat, -fx / flat];
  const [ux, uy, uz] = [fy * rz, fz * rx - fx * rz, -fy * rx];
  for (const [a, b] of RIM) {
    const [p, q] = [a * screen.across, b * screen.up];
    if (marginOf(s, x, y, z, fx + rx * p + ux * q, fy + uy * q, fz + rz * p + uz * q) < 0) return false;
  }
  return true;
}
const RIM = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]] as const;
function share(s: Stage, x: number, y: number, z: number, fx: number, fy: number, fz: number, by = 1): number {
  const aside = Math.acos(Math.max(-1, Math.min(1, s.fx * fx + s.fy * fy + s.fz * fz)));
  return (1 - smooth(STAGES.holds[0], STAGES.holds[1], wornAt(s, x, y, z) / by)) * (1 - smooth(s.looks[0], s.looks[1], aside / by));
}
/** (A dead sun's light by it falls to a hundredth in some 26 ticks: such a one is made anew the sooner.) */
const oldAfter = (c: Cloud): number => (c.stood.guestsAt === undefined || c.stood.guestsAt(held?.tick === undefined || Number.isNaN(held.tick) ? 0 : held.tick / TICKS).length === 0 ? STAGES.old : 3);
/** Whether you stand, and have for a while. */
const rests_ = (now: Now): boolean => held !== null && !rolling(now) && now.now - held.rolls > 1.5;
/**
 * STANDING AT A STAR the view goes slowly round it, and what stood sharp there is worn some seconds later. AT REST A FINE PICTURE GIVES WAY ONLY TO A FINE ONE: the next is asked for so long before (`leadsBy`), before any more of this one's fire; it waits unseen till the first of its own fire is there, as long as this one holds (`hides`); and no quick one stands while a fine one holds (`calm`).
 */
function lastsHere(c: Cloud, now: Now): boolean {
  const g = goalIn(c);
  if (g === null || held === null) return true;
  for (let till = 0.5; till <= STAGES.leadsBy; till += 0.5) {
    const by = held.turns_ * till;
    const [p, f] = [turned({ x: c.e.x - g.x, y: 0, z: c.e.z - g.z }, by), turned({ x: c.e.fx, y: c.e.fy, z: c.e.fz }, by)];
    if (!c.stages.some((s) => !s.quick && s.word.startsWith(now.inks) && isGood(s, g.x + p.x, c.e.y, g.z + p.z, f.x, f.y, f.z, mostWorn(s, c)))) return false;
  }
  return true;
}
/** Whether one is there and not to be seen yet. */
function hides(s: Stage, c: Cloud, now: Now): boolean {
  const { on, to } = c.stands;
  if (!rests_(now) || s.quick || s.fire !== null || s.fired || on === null || s === on || s === to || on.quick || on.fire === null) return false;
  const { e } = c;
  return s.tick >= on.tick && isHere(s, c, now) && !forNext(on, c) && isGood(on, e.x, e.y, e.z, e.fx, e.fy, e.fz, STAGES.holds[0]);
}
/** Whether it is as good as one made for here and now. */
const isHere = (s: Stage, c: Cloud, now: Now): boolean => !s.quick && s.word.startsWith(now.inks) && (!c.stood.changes || Math.abs(s.tick - now.tick) <= oldAfter(c)) && isGood(s, c.e.x, c.e.y, c.e.z, c.e.fx, c.e.fy, c.e.fz, mostWorn(s, c));
/** Whether it was made for a stop nearer your star than you are: the gas between the two, a veil right before you, is not in it (so it stood at a star in place of the right one, and a blue cloud was missing: 2026-12-26). */
const forNext = (s: Stage, c: Cloud): boolean => { const g = goalIn(c); return g !== null && Math.hypot(s.x - g.x, s.y - g.y, s.z - g.z) < 0.85 * Math.hypot(c.e.x - g.x, c.e.y - g.y, c.e.z - g.z); };
/** How worn one may be where you stand: without its fine fire (it was made for another stop) less, for one made for here gets that. */
const mostWorn = (s: Stage, c: Cloud): number => (forNext(s, c) ? STAGES.next : s.fire !== null || s.firing || s.fired ? STAGES.rests : STAGES.plain);
const heldBy = (s: Stage | undefined, { e, come }: Cloud, now: Now): number => (!s || !s.word.startsWith(now.inks) ? 0 : s.come * share(s, e.x, e.y, e.z, e.fx, e.fy, e.fz, 1 + (STAGES.last - 1) * (1 - come)));
/** How far off a stage is from you, looking its way (Infinity: it does not hold here). */
const stageOff = (s: Stage, c: Cloud, now: Now): number => (heldBy(s, c, now) <= 0 ? Infinity : (rests_(now) && !s.quick && forNext(s, c) ? 1.5 * WALLS.calm : 0) + (reaches(s, c.e.x, c.e.y, c.e.z, c.e.fx, c.e.fy, c.e.fz) ? 0 : STAGES.short) + (s.quick ? (rests_(now) ? WALLS.calm : c.off > STAGES.before ? WALLS.outside : WALLS.behind) : 0) + wornAt(s, c.e.x, c.e.y, c.e.z) + 0.6 * Math.acos(Math.max(-1, Math.min(1, s.fx * c.e.fx + s.fy * c.e.fy + s.fz * c.e.fz))));
/** The one that stands, the one taking its place, and how far that has. */
function stagesNear(c: Cloud, now: Now): [Stage, Stage | null, number] | null {
  const { on, to, much } = c.stands;
  return on === null || !on.word.startsWith(now.inks) ? null : [on, to, much * much * (3 - 2 * much)];
}
/** How much of a cloud is shown by those: all of it while they hold. */
const stageShare = (c: Cloud, now: Now): number => (!goesIn(c) || c.settled >= 1 || c.stands.on === null || !c.stands.on.word.startsWith(now.inks) ? 0 : c.stands.share);
/**
 * THE FINEST PICTURE THAT HOLDS STANDS, whichever kind it is: a cloud's own from outside, where it is no more worn than one made ahead may be, seen from no other side, up already, and has more dots to a cell than that (`finer`: so much more). By the same measure of wear as all others (`kept.ts` `wornBy`); a little more is let pass once it stands, or two about as good would take turns; but never so much that the soft look is laid with it (`trust`). It takes over when it is up by itself, and not while it is still coming up out of another: all of those at once were the dearest pictures at rest.
 */
const OWN_STANDS = { worn: 0.14, lasts: 0.2, facing: 0.95, finer: 1.15, /** (Before the cloud no quick one stands in its place, but where this is much the coarser of the two: a finished cloud gave way to a blob on the way out, 2026-12-26.) */ quick: 0.6 } as const;
function ownStands(c: Cloud, s: Stage, now: Now): boolean {
  const { view: v, e, off } = c;
  if (v.shown === null || v.risen < 1 || off < LEAD) return false;
  const { a } = v.shown;
  const stood = c.stands.share < 0.5;
  if (!stood && v.old !== null) return false;
  // (With its fine fire there is none finer.)
  if (s.fire !== null) return false;
  if (a.round || !a.word.startsWith(now.inks) || a.tiles.length === 0 || s.names.length > 1) return false;
  const was = Math.hypot(a.x, a.y, a.z);
  const facing = (a.x * e.x + a.y * e.y + a.z * e.z) / Math.max(1e-6, was * off);
  const [t] = a.tiles;
  const [f] = s.tiles;
  // (Dots to a cell where you are: the nearer than it was made, the wider they lie.)
  const its = ((t.w / t.wide) * off) / was;
  const other = ((f.w / f.wide) * off) / Math.max(0.1, Math.hypot(s.x, s.y, s.z));
  return facing > OWN_STANDS.facing && its > other * (s.quick && off > STAGES.before ? OWN_STANDS.quick : OWN_STANDS.finer) && wornBy(a.tiles, Math.hypot(e.x - a.x, e.y - a.y, e.z - a.z)) < (stood ? OWN_STANDS.lasts : OWN_STANDS.worn);
}
/**
 * One picture's worth of time for them. Which of them is to stand goes by the place alone: the nearest that holds, and another only when it is nearer by a good deal (`turns`), or two about as near would take turns. That it takes the other's place goes by the clock (`turned`: seconds), and so does how much of the cloud they show (`shows`):
 * by the place alone a quick roll went from one to the next in three pictures, a jump.
 */
function standNow(c: Cloud, now: Now, dt: number): void {
  const { stands } = c;
  const [was, from, had] = [stands.on, stands.much, stands.share];
  if (stands.on !== null && !stands.on.word.startsWith(now.inks)) Object.assign(stands, { on: null, to: null, much: 0, share: 0 });
  let [best, off] = [null as Stage | null, Infinity];
  // (In a roll by where you will be when it has taken over as much as by where you are: one that is gone by as soon as it is up is a jump for nothing, and right after it comes the next.)
  const { e } = c;
  const g = goalIn(c);
  const by = expOf(Math.log(now.left ?? 1) * STAGES.leads);
  const soon = g === null || Math.abs(by - 1) < 0.02 ? null : { x: g.x + (e.x - g.x) * by, y: g.y + (e.y - g.y) * by, z: g.z + (e.z - g.z) * by };
  for (const s of c.stages) {
    if (hides(s, c, now)) continue;
    const here_ = stageOff(s, c, now);
    const its = (soon === null || here_ === Infinity ? here_ : here_ * 0.4 + 0.6 * (here_ + wornAt(s, soon.x, soon.y, soon.z) - wornAt(s, e.x, e.y, e.z))) * (s === (stands.to ?? stands.on) ? STAGES.turns : 1);
    if (its < off) [best, off] = [s, its];
  }
  const much = !goesIn(c) ? 0 : (1 - c.settled) * (1 - c.stages.reduce((left, s) => left * (1 - heldBy(s, c, now)), 1));
  // (A hair less than all is all, and a hair more than nothing nothing: what stands in for them costs as much again.)
  const want = best !== null && ownStands(c, best, now) ? 0 : Math.max(0, Math.min(1, (much - 0.06) / 0.8));
  if (best !== null) {
    if (stands.on === null || stands.share <= 0) Object.assign(stands, { on: best, to: null, much: 0 });
    else if (stands.to === null) { if (best !== stands.on) Object.assign(stands, { to: best, much: 0 }); }
  }
  if (stands.to !== null) {
    // (Turned back meanwhile: back to the one before.)
    // (At the pace of the clock while the one that goes still holds; the less it does, the quicker, for the place it shows is gone by.)
    // (One that ends on the screen is let go sooner; and with a third one better than both, they are done with each other three times as quickly: that one lay ready, and for half a second the two stood there in a frame of fog.)
    const holds = stands.on === null ? 0 : heldBy(stands.on, c, now) * (reaches(stands.on, e.x, e.y, e.z, e.fx, e.fy, e.fz) ? 1 : 0.6);
    const third = best !== null && best !== stands.on && best !== stands.to ? 3 : 1;
    stands.much += ((best === stands.on ? -1 : 1) * third * dt) / (STAGES.turned * (STAGES.least + (1 - STAGES.least) * holds * holds));
    if (stands.much >= 1) Object.assign(stands, { on: stands.to, to: null, much: 0 });
    else if (stands.much <= 0) Object.assign(stands, { to: null, much: 0 });
  }
  stands.share = stands.on === null ? 0 : stands.share < want ? Math.min(want, stands.share + dt / STAGES.shows) : Math.max(want, stands.share - dt / STAGES.shows);
  // (Come over whole, what was left of the way.)
  stands.gave = Math.abs(stands.share - had) + (was === stands.on ? Math.abs(stands.much - from) : 1 - from);
}
/** Told every so many cells, whether a picture made ahead is there; and within so much of its width of its edge it goes over into the soft look. */
const BARE = { knot: 16, rim: 0.05 } as const;
/**
 * A ROUND OF ROWS IS OF ONE MOMENT: where you are and which way you look, and how far each picture has given way to the next, are for all of its rows what they were as it began. (Each third of them as of its own picture, near gas had gone on by a cell between one row and the next: a wall was combed in level stripes, 2027-01-02.)
 */
type Moment = { readonly here: Stand; readonly clouds: readonly { readonly c: Cloud; readonly e: Stand; readonly stands: Cloud['stands'] }[]; readonly views: readonly { readonly v: View; readonly shown: Pair | null; readonly old: Pair | null; readonly risen: number; readonly swapped: number }[] };
const momentNow = (clouds: ReadonlyMap<string, Cloud>, views: readonly View[]): Moment => ({ here: new Stand().as(HERE), clouds: [...clouds.values()].map((c) => ({ c, e: new Stand().as(c.e), stands: { ...c.stands } })), views: views.map((v) => ({ v, shown: v.shown, old: v.old, risen: v.risen, swapped: v.swapped })) });
function asOf(m: Moment): void {
  HERE.as(m.here);
  for (const { c, e, stands } of m.clouds) {
    Object.assign(c.e, e);
    Object.assign(c.stands, stands);
  }
  // (One that has another picture by now shows that.)
  for (const { v, shown, old, risen, swapped } of m.views) if (v.shown === shown && v.old === old) Object.assign(v, { risen, swapped });
}
/** A round of rows just ended, kept to be shown till the next has. */
const lastRound = (size: number, sheet: Int32Array): Int32Array => { const kept = sheetIn(8, size); kept.set(sheet); return kept; };
/** What all of some parts of the screen lie in. */
const boxAll = (all: readonly Box[]): Box => [Math.min(...all.map((q) => q[0])), Math.max(...all.map((q) => q[1])), Math.min(...all.map((q) => q[2])), Math.max(...all.map((q) => q[3]))];
/** One picture giving way to another by more than this in one picture of the page has every row laid at once. (Slower, a row laid a picture ago is by so little another that it is not seen; and every row of two pictures is twice the work of all else a cloud costs.) */
const GIVES = 0.08;

/** A picture takes the shown one's place (after the one now doing so, if there is one: nothing jumps). */
const newer = (v: View, shot: Shot): void => {
  if (v.shown !== null && v.swapped < 1) {
    v.waits = shot;
    return;
  }
  if (v.shown !== null) {
    v.old = v.shown;
    v.swapped = 0;
  }
  v.shown = { a: shot, b: null, part: 0, turned: 0 };
};

/** How far a tick is from one picture's to another's, 0 to 1. */
const partOf = (a: Shot, b: Shot, tick: number): number => Math.max(0, Math.min(1, (tick - a.tick) / (b.tick - a.tick)));
/** The lamps lent to a view's clouds at a tick, as the eye has them (next to as they are while faint, by their logarithm when bright). */
const lentIn = (v: View, tick: number): number => Math.log(1 + v.members.reduce((sum, c) => sum + (c.stood.guestsAt?.(tick / TICKS) ?? []).reduce((s, g) => s + g.power, 0), 0));
/** ...and how far a picture has gone to its own later light: by the lamp and not by the clock, for a dying one falls fast at first and then ever more slowly. */
function partLent(v: View, a: Shot, b: Shot, tick: number): number {
  const [from, to] = [lentIn(v, a.tick), lentIn(v, b.tick)];
  const part = partOf(a, b, tick);
  return part <= 0 || part >= 1 || Math.abs(to - from) < 1e-3 ? part : Math.max(0, Math.min(1, (lentIn(v, tick) - from) / (to - from)));
}
/** ONES KEPT READY GO ALONG WITH THEIR LAMP while nobody sees them, the one farthest behind a little every picture: brought to their hour all at once as they came up, that was the longest picture of the flight (NEBULA BODY, 2026-12-25: 35 ms, and 51 with it). */
function bringOn(clouds: ReadonlyMap<string, Cloud>, now: Now, dt: number): void {
  if (held === null || now.still || now.pace < 0) return;
  let [best, most]: [{ v: View; s: Shot; to: Shot; want: number } | null, number] = [null, 1e-3];
  const weigh = (v: View, s: Shot | null | undefined, up: Shot | undefined): void => {
    if (s == null || s === up || s.later === undefined || now.tick <= s.tick) return;
    const want = partLent(v, s, s.later, now.tick);
    if (want - (s.gone ?? 0) > most) [best, most] = [{ v, s, to: s.later, want }, want - (s.gone ?? 0)];
  };
  for (const { view } of clouds.values()) for (const s of view.ready) weigh(view, s, view.shown?.a);
  const { home, before, round } = held;
  weigh(home, home.shown?.a, round.shown?.a);
  weigh(before, before.shown?.a, round.shown?.a);
  if (best === null) return;
  const { v, s, to, want } = best as { v: View; s: Shot; to: Shot; want: number };
  const gone = s.gone ?? 0;
  const part = Math.min(want, gone + dt / SWAP);
  s.tiles.forEach((t, n) => turnSlowly(t, to.tiles[n], to.tick - s.tick, gone, part, now.ground));
  s.gone = part;
  if (part < 1) return;
  if (v === home || v === before) v.shown = { a: to, b: null, part: 0, turned: 0 };
  else v.ready = v.ready.map((r) => (r === s ? to : r));
}
/** One picture's worth of time for what a view shows. */
function goOn(v: View, now: Now, dt: number, up: boolean, quick = 1): void {
  v.gave = 0;
  if (v.shown === null) return;
  const [risen, swapped] = [v.risen, v.swapped];
  // (Its lamp has gone on since it was looked at. One made ready has gone along with it unseen, `bringOn`; what is left it does as it comes up.)
  if (v.shown.b === null && v.shown.a.later !== undefined && now.pace >= 0 && now.tick > v.shown.a.tick) Object.assign(v.shown, { b: v.shown.a.later, part: v.shown.a.gone ?? 0, turned: 0 });
  const { a, b } = v.shown;
  if (b !== null) {
    const pair = v.shown;
    const want = b === a.later ? partLent(v, a, b, now.tick) : partOf(a, b, now.tick);
    if (now.still) {
      if (want >= 1) newer(v, b);
    } else {
      // (Time turned round: what it has turned into so far is where it goes back from.)
      if (want < pair.part - 0.02 || (want === 0 && now.pace !== 0 && now.pace > 0 !== b.tick > a.tick)) v.shown = { a: { ...a, tick: a.tick + (b.tick - a.tick) * pair.part, later: undefined }, b: null, part: 0, turned: 0 };
      else pair.part = Math.max(pair.part, Math.min(pair.part + dt / SWAP, want));
      if (pair.part >= 1) {
        v.shown = { a: b, b: null, part: 0, turned: 0 };
        // (Its own dots have been turned: where it was kept ready too, what it has become is, with its hour.)
        if (b === a.later) {
          v.ready = v.ready.map((s) => (s === a ? b : s));
          for (const h of held === null ? [] : [held.home, held.before]) if (h.shown?.a === a) h.shown = { ...v.shown };
        }
      }
    }
  }
  const out = outOf(v.shown.a, v, now.camera);
  if (dt > 0) v.drift += (Math.max(0, (out - v.out) / dt) - v.drift) * Math.min(1, dt * 3);
  // (On the screen it has moved by the whole of it: which rows are gone over hangs on that.)
  v.moved = v.of === v.shown.a ? Math.abs(out - v.out) / STALE : v.moved;
  v.of = v.shown.a;
  v.out = out;
  if (v.old !== null && (v.swapped = Math.min(1, v.swapped + (dt / SWAP) * (1 + Math.min(4, v.drift / OUT.rough)))) >= 1) {
    v.old = null;
    const { waits } = v;
    v.waits = null;
    if (waits !== null) newer(v, waits);
  }
  v.risen = Math.max(0, Math.min(1, v.risen + ((up ? quick : -quick) * dt) / RISE));
  v.gave = Math.max(Math.abs(v.risen - risen), v.swapped - swapped);
}

/** How much of its light night leaves a cloud so far off (its own sizes): all of it to one you are in, from its edge on less, and all parts of it alike, so its outline is the same. */
const nightAt = (off: number, night: number): number => {
  const t = Math.max(0, Math.min(1, (off - 1) / 0.4));
  return 1 - (1 - NIGHT.keeps) * night * t * t * (3 - 2 * t);
};
/**
 * How much of its dust a cloud's own picture still lays before you as you fly through it on your way to a star that is not in it (that one has the sky round you). The picture is of all of it, seen from without; what
 * is behind you hides nothing, and what is right before your eye next to nothing (`march.ts` NEAR): worked out along the line through its middle, all of it from 1.6 of its sizes on, three quarters at its edge, next to nothing in
 * its middle. (Till 2026-12-24 all of it: a dark cloud you came through put out the whole sky for half a second, and the great cloud you were on your way to.)
 */
const passedBy = (c: Cloud | undefined): number => {
  if (c === undefined || c.off >= 1.6 || holdsGoal(c) || goesIn(c)) return 1;
  const t = c.off / 1.6;
  return 0.08 + 0.92 * t * t * (3 - 2 * t);
};
const paleBy = (c: Cloud | undefined): number => {
  if (c === undefined || c.stood.making.kind !== 'dark' || goesIn(c)) return 1;
  return paleAt(c.off);
};
/**
 * NEAR WAYS: in the gulf before a sun a far dark cloud gives way to the galaxy's band, which is dimmed by all the galaxy's dust, this cloud's too: seen from there it is one of the band's black threads,
 * not a patch of its own before it. (One you stand by or in stays.)
 */
const outOfTheWay = (c: Cloud | undefined): number => (!NEAR_WAYS.on || !NEAR_WAYS.band || c === undefined || c.stood.making.kind !== 'dark' ? 1 : 1 - Math.max(bandNow.seam, Math.min(1, farNow.along * 2.5)) * Math.max(0, Math.min(1, c.off - 1.5)));
/** ...and in that gulf none of them has a light of its own: it is seen by what it hides, or it was lighter than the dark round it. (One you stand in or right by keeps it.) */
const blackThere = (c: Cloud | undefined): number => (!NEAR_WAYS.on || !NEAR_WAYS.band || c === undefined ? 1 : 1 - Math.max(bandNow.seam, Math.min(1, farNow.along * 2.5)) * Math.max(0, Math.min(1, (c.off - 0.3) / 0.7)));
/** (So faint is the light of a birth cloud's own dark body, of 255: a brown patch before the galaxy's band.) */
const FAINTEST = 36;
/** The sheet of the picture drawn last: dust stands at a cell where it has `VEIL` (nothing: no cloud was laid). */
export const dustStands = (w: number, h: number): Int32Array | null => (held === null || held.bare || held.sheet.length !== w * h ? null : held.whole ?? held.sheet);
/** ...where one of them is before you or round you: what a sun's glow is laid over softly (`../bloom.ts`). */
export const hazeThere = (w: number, h: number): Int32Array | null => (anyMet() && held !== null && [...held.clouds.values()].some((c) => goesIn(c) && c.view.here && c.ahead && c.off < STAGES.begins) ? dustStands(w, h) : null);
/** How much of a cloud is there yet (`Stood.shown`). */
const thereYet = (c: Cloud | undefined): number => Math.max(0, Math.min(1, c?.stood.shown ?? 1));
/** How much of a picture's light (and of what it hides) is left where its cloud, nearer now, gives less than when it was looked at. */
function thinned(shot: Shot, clouds: ReadonlyMap<string, Cloud>, by = shownAt): number {
  const c = clouds.get(shot.near);
  return c === undefined ? 1 : Math.min(1, by(c.off) / by(shot.off));
}

/**
 * Which cells (their own `WHICH`, 0 to 256: from, to) are left to a cloud's own picture while the sky round you shows it too: those the round one does
 * not fill with it. So one goes over into the other, and no cell ever has the cloud twice.
 */
function leftBy(round: View, name: string): [number, number] {
  if (round.shown === null || round.risen <= 0) return [0, 256];
  const most = 256 * round.risen;
  const between = round.old === null ? most : most * round.swapped;
  const now = round.shown.a.names.includes(name);
  const was = round.old !== null && round.old.a.names.includes(name);
  if (now) return [was ? most : between, 256];
  return was ? [0, between] : [0, 256];
}

/** Whether a view shows a cloud wholly: it is in its picture, and in the older one still going out. */
const holds = (v: View, name: string): boolean => v.shown !== null && v.risen >= 1 && v.shown.a.names.includes(name) && (v.old === null || v.old.a.names.includes(name));

/**
 * Draws the sky's clouds over what lies behind them, the farthest first. False: there are none to draw here (switched off, no source, no
 * helper), and the caller draws the galaxy's old ones.
 */
export function drawNebulae(sky: object, pixels: Uint32Array, w: number, h: number, camera: Camera, how: Looking): boolean {
  if (!NEBULAE.on) return false;
  const source = SOURCES.get(sky);
  if (source === undefined) return false;
  const thread = helperNow();
  if (thread === false || (thread !== null && !thread.alive())) return false;
  // (On its way: nothing yet, and never the old clouds for a moment.)
  if (thread === null) return true;
  if (held === null || held.sky !== sky) {
    held = { whole: null, moment: null, carries: 1, stride: 0.78, turned: -99, every: 99, losses: thread.losses(), sky, clouds: new Map(), home: newView(how.now), before: newView(how.now), round: newView(how.now), at: how.now, tick: Number.NaN, pace: 0, sheet: new Int32Array(0), wide: 0, row: 3, turns: 4, was: { ...camera }, swing: 0, flies: false, quiet: false, bare: false, rolls: 0, away: 0, nears: false, goal: null, few: [], firsts: [], fines: 0, dusty: [], offs: new Map(), left: new Map(), speed: { x: 0, y: 0, z: 0 }, nearing: 0, turns_: 0, yaw: Number.NaN, begun: -99, farFrom: Infinity };
    restTill = 0;
    // (What was asked with patience of the sky before keeps this one's first pictures waiting.)
    thread.drop();
    thread.hush(false);
  }
  const { clouds, round, offs, left: gone, speed } = held;
  if (held.losses !== thread.losses()) {
    held.losses = thread.losses();
    for (const c of clouds.values()) c.side = 0;
  }
  // (A tab that slept: no time went by.)
  const dt = Math.max(0, Math.min(0.1, how.now - held.at));
  held.at = how.now;
  held.dusty = [];
  const standing = source(thread);
  if (standing === null) return true;
  const tick = standing.f * TICKS;
  if (dt > 0) {
    held.pace += (Math.max(-8, Math.min(8, Number.isNaN(held.tick) ? 0 : (tick - held.tick) / dt)) - held.pace) * Math.min(1, dt * 2);
    held.tick = tick;
  }
  const { focal } = camera;
  HERE.as(camera);
  Object.assign(screen, { across: w / 2 / focal, up: h / 2 / focal });
  const now: Now = { ...how, less: thread.less(), camera, tick, pace: held.pace, cone: Math.atan(Math.hypot(w, h) / 2 / focal), wide: Math.atan(w / 2 / focal), high: Math.atan(h / 2 / focal), turning: held.swing > ROWS.moved * 0.4, flies: held.flies };
  for (const c of clouds.values()) {
    c.view.here = false;
    c.laid = { stage: null, share: 0, soft: false };
  }
  for (const stood of standing.clouds) {
    let c = clouds.get(stood.name);
    if (c === undefined) clouds.set(stood.name, (c = newCloud(stood, how.now)));
    if (c.stood.made !== stood.made) c.side = 0;
    c.stood = stood;
    c.view.here = true;
  }
  for (const c of clouds.values()) {
    const { stood } = c;
    // (Where it is and as large as it is, whatever star you are at.)
    const [x, y, z] = [stood.x - camera.x, stood.y - camera.y, stood.z - camera.z];
    const off = Math.sqrt(x * x + y * y + z * z);
    Object.assign(c.e, { x: -x / stood.size, y: -y / stood.size, z: -z / stood.size, fx: camera.fx, fy: camera.fy, fz: camera.fz, rx: camera.rx, ry: camera.ry, rz: camera.rz, ux: camera.ux, uy: camera.uy, uz: camera.uz, focal });
    c.off = off / stood.size;
    c.before = c.cells;
    c.cells = c.off <= ROUND ? focal * 1.2 : focal / Math.sqrt(c.off * c.off - 1);
    c.ahead = Math.acos(Math.max(-1, Math.min(1, (x * camera.fx + y * camera.fy + z * camera.fz) / Math.max(1e-9, off)))) < now.cone + (c.off <= 1.02 ? Math.PI : Math.asin(1 / c.off));
  }
  // Those you are in and among are one sky round you, the farthest first; one that has just been left stays in it till it has a picture of its own again.
  // (Going out, a cloud is let go of by the sky round you as soon as its own picture stands ready, from `TOO` of its size: what was behind you comes before you there, and only that one has it. Turned back by `BACK_IN`, it is taken in again.)
  for (const [name, c] of clouds) {
    const most = gone.get(name);
    if (most !== undefined) {
      if (c.off < most - BACK_IN || c.view.shown === null) gone.delete(name);
      else gone.set(name, Math.max(most, c.off));
    } else if (c.off >= TOO && c.off > (offs.get(name) ?? c.off) + 1e-6 && c.view.shown !== null && c.view.risen >= 1 && round.members.includes(c)) gone.set(name, c.off);
  }
  // (Clouds lie into each other: coming into one with another just behind it, both are looked at together. The second was else still a flat sheet from outside when you stood in it, and you saw where the sheet ends.)
  const fast = Math.hypot(speed.x, speed.y, speed.z);
  const among = [...clouds.values()].filter((c) => c.view.here && c.off < ROUND && !gone.has(c.stood.name)).length > 0;
  const next = (c: Cloud): boolean => among && c.off < NEXT_TO && fast > 1e-3 && inside(c, fast) > 0 && inside(c, fast) < TOGETHER;
  const inIt = (c: Cloud): boolean => c.view.here && !gone.has(c.stood.name) && (c.off < ROUND || next(c) || (round.members.includes(c) && (c.off < LET_GO || (c.ahead && c.off < HOLDS_ON && (c.view.risen < 1 || c.view.shown === null)))));
  round.members = [...clouds.values()].filter(inIt).sort((p, q) => q.off * q.stood.size - p.off * p.stood.size);
  round.here = round.members.length > 0;
  const views: View[] = [];
  bringOn(clouds, now, dt);
  for (const [name, c] of clouds) {
    const v = c.view;
    if (c.ahead) v.seenAt = how.now;
    // (Its own pictures go once the sky round you has it whole.)
    for (const s of c.stages) {
      s.come = Math.min(1, s.come + dt / STAGES.comes);
      if (s.fire !== null) s.fire.come = Math.min(256, s.fire.come + (256 * dt) / FIRE.comes);
    }
    const settles = round.members.includes(c) && round.shown !== null && round.risen >= 1 && round.swapped >= 1 && round.shown.a.near === name && round.shown.a.dots >= dotsFor(round, true, now, false) * 0.33 && trust(round.shown.a, c) >= 1 && !c.stages.some((s) => isHere(s, c, now));
    c.settled = Math.max(0, Math.min(1, c.settled + (settles && !rolling(now) ? dt : -dt) / STAGES.settles));
    standNow(c, now, dt);
    c.come = c.soft === null ? 0 : Math.min(1, c.come + dt / SOFT.comes);
    const mine = v.here && c.cells > SPECK && !edgeOn(c) && !(round.members.includes(c) && c.off < LEAVE && holds(round, name));
    // (A dark one that comes to its end while you stand in it goes with the sky round you, and not by way of its own picture from outside: with a dead sun by it that has the light of an hour long gone, and flared up once more.)
    const within_ = !v.here && c.stood.making.kind === 'dark' && round.shown !== null && round.shown.a.names.includes(name);
    if (within_) v.risen = 0;
    goOn(v, now, dt, mine, round.members.includes(c) ? 30 : edgeOn(c) ? GOES : 1);
    // (The right one comes up by itself, and not out of what is left of the wrong one.)
    if (v.old !== null && MET.near && backOf(c, v.old.a)) Object.assign(v, { old: null, swapped: 1, risen: 0 });
    if (!v.here && v.risen <= 0 && !within_) {
      clouds.delete(name);
      offs.delete(name);
      gone.delete(name);
      continue;
    }
    // (While you are in it that picture is kept: it stands ready for the way out.)
    const kept = round.members.includes(c);
    // (Not one that is round you, at your back: its two ready ones would be asked for again as soon as they were let go.)
    if (!kept && (how.now - v.seenAt > FORGET || (!mine && v.risen <= 0))) forget(v);
    views.push(v);
  }
  // (The picture from outside is one flat sheet, and soon you are past it: the deeper in you are, the quicker the sky round you takes over from it, or what is still left to it is bare.)
  const into = round.members[round.members.length - 1];
  // (Out of a cloud quickly, and what was seen from within goes as quickly: up still when you were two sizes off, it made the cloud twice as wide.)
  const leaves = Math.max(1, ...[...clouds.values()].filter((c) => round.shown?.a.names.includes(c.stood.name) && c.off > 0.9).map((c) => outward(c) / LEISURE));
  goOn(round, now, dt, round.here, into === undefined ? GOES * leaves : into.view.shown === null || into.view.risen <= 0 ? 1 : 1 + QUICKER * Math.max(0, Math.min(1, (1 - into.off) / 0.3)));
  if (!round.here && round.risen <= 0) forget(round);
  views.sort((p, q) => q.members[0].off * q.members[0].stood.size - p.members[0].off * p.members[0].stood.size);
  views.push(round);
  let [drawn, cells, bytes] = [0, 0, 0];
  // While what is seen stands still, a quarter of the rows are gone over a picture, or a third when it hardly moves; when it moves a little, half; and when it moves on (as a world you follow goes round its sun),
  // every other one, and the one under it is its double.
  const { was } = held;
  // (A camera put somewhere else at once has no speed.)
  const cut = Math.hypot(camera.x - was.x, camera.y - was.y, camera.z - was.z) > 0.6 * (into?.stood.size ?? Infinity);
  if (dt > 0) for (const k of ['x', 'y', 'z'] as const) speed[k] += ((cut ? 0 : (camera[k] - was[k]) / dt) - speed[k]) * (cut ? 1 : Math.min(1, dt * 8));
  const swing = Math.max(Math.hypot(camera.fx - was.fx, camera.fy - was.fy, camera.fz - was.fz), Math.hypot(camera.rx - was.rx, camera.ry - was.ry, camera.rz - was.rz)) * focal;
  // (One you go straight toward is never out of place, and yet every row of it moves as it grows.)
  // (And within one whose picture from outside is still up, by how far you have gone: its near side goes by you. So from `ROUND` on, where its size on the screen is told no greater: up to its skin it was held to stand still as it grew, and was combed in level hairs, 2026-12-25.)
  const step = Math.hypot(camera.x - was.x, camera.y - was.y, camera.z - was.z);
  const slid = (v: View): number => {
    const c = v.members[0];
    // (Open, the gas right before the eye goes by it.)
    if (v === round && v.shown?.a.open) return Math.max(v.moved, (step / (0.12 * (clouds.get(v.shown.a.open.name)?.stood.size ?? Infinity))) * focal);
    if (v === round || !c.ahead || c.before === 0) return v.moved;
    return Math.max(v.moved, c.off < ROUND ? (step / (0.35 * c.stood.size)) * focal : Math.abs(c.cells - c.before));
  };
  const slide = views.reduce((most, v) => Math.max(most, v.shown === null ? 0 : slid(v)), 0);
  // (Where one gives way to another quickly, every row at once: with some rows still the old one's it was drawn in level hairs.)
  const gives = views.some((v) => v.gave > 0.12) || [...clouds.values()].some((c) => c.stands.gave > GIVES);
  // (STANDING AT A STAR the view goes slowly round it. By the near gas that is quicker than a flight, and it is none: nobody rolls, so there it is drawn as fine as it is, and its helper works on. Only where a cloud is met in the new ways.)
  // (But not while the view swings about: from a world back to its star one is as near to that as before, and with a third of the rows a picture the cloud was combed in level hairs, 2027-01-02.)
  const nearer = how.to === undefined ? 0 : Math.hypot(camera.x - how.to.x, camera.y - how.to.y, camera.z - how.to.z);
  const stands_ = anyMet() && !cut && swing < ROWS.more * Math.max(1, dt * 60) && Math.abs(Math.log(how.left ?? 1)) < 0.02 && held.away > 0 && Math.abs(nearer - held.away) < 0.1 * Math.max(dt, 1e-3) * nearer;
  // (And there every row is never due but where one picture gives way to another: `rest`.)
  const wants = stands_ && swing + slide > ROWS.moved ? ROWS.rest : swing + slide > ROWS.moved ? 2 : swing + slide > ROWS.still ? 3 : 4;
  // (A round of rows once begun is gone through to its end, the next begins with its first, and where it now moves quicker all that are left of it are gone over at once: turning just between two of these, some rows had their turn in neither for as long as it lasted, every sixth of them, and stood
  // there as the cloud had long gone by: level stripes far out beside it, 2026-12-24.)
  const begun = held.row + 1 < held.turns;
  const behind = begun && wants < held.turns;
  const whole = gives || held.bare || held.sheet.length !== w * h || held.wide !== w || (swing + slide > ROWS.more && !stands_) || dt >= 0.1;
  const turns = begun && !whole ? held.turns : wants;
  const from = begun ? held.row + 1 : 0;
  if (held.sheet.length !== w * h) held.sheet = sheetIn(0, w * h).fill(0);
  Object.assign(held, { wide: w, swing, was: { ...camera }, turns, row: whole || behind ? turns - 1 : from });
  const { sheet } = held;
  const flies = whole && !stands_ && swing + slide > ROWS.more;
  // (One gives way to another as you move: all of it every picture, in big dots: with every other row still as it was a picture ago, there and in how far it had given way, the cloud was combed in level hairs as you left it. Not where the view only turns on its place, by less than half a cell a picture, as it does by itself at a star: there are no hairs to see, and big dots are.)
  const big = flies || (!stands_ && (slide > ROWS.still || swing > ROWS.moved) && views.some((v) => v.gave > 0));
  if (held.flies !== (flies && dt > 0)) {
    held.flies = !held.flies;
  }
  // (As you fly the helper rests, but for the finest block of a cloud you head for: made only once you were there, the cloud had another outline as you came.)
  // IN A ROLL THE HELPER STARTS NOTHING NEW: what gives way when it is not ready is how sharp it is, never the speed and never the shape (2026-12-23).
  // (With a second thread at work a small machine does everything else slower: the laptop 16 ms a picture against 10; not the memory it takes, a thread that only sums does the same.)
  // (Far out a roll moves little on the screen: it is told by how quickly you come nearer to your star, or go off from it.)
  const away = how.to === undefined ? 0 : Math.hypot(camera.x - how.to.x, camera.y - how.to.y, camera.z - how.to.z);
  // (In the cloud your star is in, by that cloud's size: the last of the way to a star is next to nothing beside it, and for three seconds of standing still in it what was seen from without stayed up.)
  const wide = Math.max(away, held.away, ...[...clouds.values()].filter((c) => c.off < 1 && holdsGoal(c)).map((c) => c.stood.size));
  const rolls = held.flies || (dt > 0 && away > 0 && held.away > 0 && Math.abs(away - held.away) > ROLLS * dt * wide);
  // (By the star, not by the cloud's middle: past that on your way to the star you are coming still.)
  if (dt > 0 && held.away > 0 && away !== held.away) held.nears = away < held.away;
  if (dt > 0) {
    const yaw = Math.atan2(camera.fx, camera.fz);
    const by = Math.atan2(Math.sin(yaw - held.yaw), Math.cos(yaw - held.yaw)) / dt;
    if (away > 0 && held.away > 0 && !cut) {
      const by_ = Math.max(-4, Math.min(4, Math.log(held.away / away) / dt));
      // (Turned back: known at once, for the pictures for the way you now go are all still to be made.)
      if (by_ * held.nearing < 0 && Math.abs(by_) > 0.3) held.begun = how.now;
      held.nearing += (by_ - held.nearing) * Math.min(1, dt / (by_ * held.nearing < 0 && Math.abs(by_) > 0.3 ? 0.12 : 1.8));
    }
    if (Number.isFinite(by) && Math.abs(by) < 2) held.turns_ += (by - held.turns_) * Math.min(1, dt / 0.6);
    held.yaw = yaw;
    if (cut) Object.assign(held, { nearing: 0, begun: how.now });
  }
  held.away = away;
  if (rolls && !rolling(now)) {
    thread.drop();
    // (As a roll begins its pace is taken as it is, and evened out as it goes on.)
    if (how.now - held.rolls > 3) held.begun = how.now;
  }
  if (rolls) held.rolls = how.now + AFTER;
  // (By how much one turn of the wheel takes you nearer: what is left of the way leaps by it.)
  const still_ = how.left ?? 1;
  if (Math.abs(Math.log(still_ / held.carries)) > 0.08) Object.assign(held, { stride: Math.max(0.5, Math.min(2, still_ / held.carries)), every: how.now - held.turned, turned: how.now });
  held.carries = still_;
  held.goal = how.to ?? null;
  const quiet = rolling(now);
  if (held.quiet !== quiet) thread.hush((held.quiet = quiet));
  // (After flying its big dots are made fine again by bands of four rows, in four pictures, or two while it moves: any four rows of either are as bright as all of it. Every
  // second row would be the dither's darker half, or its brighter, beside what is left of the big ones: a blink.)
  const left = held.fines;
  const bands = big || whole ? 0 : Math.min(left, turns === 2 ? 2 : 1);
  held.fines = big ? 4 : whole ? 0 : left - bands;
  // (Those go over every row themselves.)
  if (big || bands > 0) held.row = turns - 1;
  const rows = how.gone === true ? [] : big ? [[0, 2]] : whole ? [[0, 1]] : bands > 0 ? Array.from({ length: bands * 4 }, (_, n) => [(left - 1 - (n >> 2)) * 4 + (n & 3), 16]) : Array.from({ length: held.row - from + 1 }, (_, n) => [from + n, turns]);
  for (const [first, every] of rows) for (let j = first; j < h; j += every) sheet.fill(0, j * w, j * w + w);
  const rounds = anyMet() && !whole && !big && bands === 0 && how.gone !== true;
  const now_ = rounds ? momentNow(clouds, views) : null;
  if (now_ !== null) {
    if (from === 0 || held.moment === null) held.moment = now_;
    else asOf(held.moment);
  } else held.moment = null;
  for (const s of new Set([...views, held.home, held.before].flatMap((v) => [v.shown?.a, v.shown?.b, v.old?.a, v.old?.b, ...v.ready]))) for (const t of [...(s?.tiles ?? []), ...(s?.later?.tiles ?? [])]) bytes += t.under.byteLength * 2;
  /** One picture laid whole over what is on a sheet. */
  const put = (to: Int32Array, v: View, p: Pair): void => {
    const near = clouds.get(p.a.near);
    const holds = trust(p.a, near);
    if (holds < 1 && near !== undefined) return over(to, 1 - holds, (q) => putKept(q, v, p, near), (q) => putSoft(q, near), v === round ? [0, w, 0, h] : boxOf(w, h, near.e));
    putKept(to, v, p, near);
  };
  /** The cloud looked through anew. */
  const putSoft = (to: Int32Array, c: Cloud, of: readonly (readonly number[])[] = rows, only?: Uint8Array): void => {
    const { soft, e, off } = c;
    if (soft === null) return;
    c.laid.soft = true;
    const much = insideAt(off);
    const how: Laid = { light: thereYet(c) * nightAt(off, now.night ?? 0), hides: hidesAt(off) * thereYet(c), scattered: true, ground: now.ground, big: big ? 1 : 0, sky: { off, inside: much, expose: now.expose, dark: c.stood.making.kind === 'dark', sets: setsIn(c, e), ball: { air: mixedAir(soft.within, soft.before, 1 - much), other: null, part: 0, x: 0, y: 0, z: 0, much, all: true, ...(only === undefined ? {} : { only }) } } };
    for (const [first, every] of of) layAlone(to, w, h, e, first, every, how);
  };
  /** The one or two made ahead that are nearest to where you are: from the one into the other by the place alone, so however you roll nothing jumps. */
  const putStages = (to: Int32Array, c: Cloud): void => {
    const near_ = stagesNear(c, now);
    if (near_ === null) return;
    const [a, b, much] = near_;
    Object.assign(c.laid, { stage: much < 0.5 || b === null ? a : b, share: stageShare(c, now) });
    const how: Laid = { light: thereYet(c), hides: thereYet(c), scattered: true, ground: now.ground, big: big ? 1 : 0, edge: STAGES.edge, full: true, ...(a.whole && (b === null || much <= 0 || b.whole) ? { box: boxAll([...a.names, ...(b?.names ?? [])].flatMap((name) => clouds.get(name) ?? []).map((q) => boxOf(w, h, q.e))) } : {}) };
    const bare = c.soft === null ? null : bareOf(c, a, b, much);
    let soft: Int32Array | null = null;
    if (bare !== null) {
      soft = sheetIn(7, w * h);
      // (Of all rows every other one: it is soft, and at the rim alone.)
      const half = rows.length === 1 && rows[0][1] === 1 ? [[0, 2]] : rows;
      for (const [first, every] of half) for (let j = first; j < h; j += every) soft.set(to.subarray(j * w, j * w + w), j * w);
      putSoft(soft, c, half, wantedOf(bare));
      if (half !== rows) for (let j = 1; j < h; j += 2) soft.copyWithin(j * w, (j - 1) * w, j * w);
    }
    for (const [first, every] of rows) cells += layBetween(to, w, h, c.e, a, b, much, 0, 256, first, every, how);
    if (bare !== null && soft !== null) for (const [first, every] of rows) filled(to, soft, bare, first, every);
  };
  /** How much of the picture made ahead is there, knot by knot across the screen (0 to 256); null: all of it. */
  const bareOf = (c: Cloud, a: Stage, b: Stage | null, much: number): Float32Array | null => {
    const [kw, kh] = [Math.ceil(w / BARE.knot) + 1, Math.ceil(h / BARE.knot) + 1];
    const { e } = c;
    const there = (s: Stage, dx: number, dy: number, dz: number): number => Math.max(0, Math.min(1, marginOf(s, e.x, e.y, e.z, dx, dy, dz) / BARE.rim));
    let out: Float32Array | null = null;
    for (let j = 0; j < kh; j += 1) for (let i = 0; i < kw; i += 1) {
      const [p, q] = [(i * BARE.knot - w / 2) / focal, (h / 2 - j * BARE.knot) / focal];
      const [dx, dy, dz] = [e.fx + e.rx * p + e.ux * q, e.fy + e.ry * p + e.uy * q, e.fz + e.rz * p + e.uz * q];
      const its = there(a, dx, dy, dz);
      const mine = b === null || much <= 0 ? its : its * (1 - much) + there(b, dx, dy, dz) * much;
      if (mine >= 1) continue;
      out ??= new Float32Array(kw * kh).fill(256);
      out[j * kw + i] = mine * 256;
    }
    return out;
  };
  /** Of the soft look's lines those that say something of a cell that is bare (`filled`): at the rim of a picture it was worked out for the whole screen, a third of what the dearest pictures on the way out cost (2027-01-02). */
  const wantedOf = (bare: Float32Array): Uint8Array => {
    const [kw, across, down] = [Math.ceil(w / BARE.knot) + 1, Math.ceil(w / LINES_APART) + 1, Math.ceil(h / LINES_APART) + 1];
    const out = new Uint8Array(across * down);
    for (let j = 0; j * BARE.knot < h; j += 1) for (let k = 0; k * BARE.knot < w; k += 1) {
      const p = j * kw + k;
      if (bare[p] >= 256 && bare[p + 1] >= 256 && bare[p + kw] >= 256 && bare[p + kw + 1] >= 256) continue;
      const [left, right] = [Math.floor((k * BARE.knot) / LINES_APART), Math.min(across - 1, Math.floor(((k + 1) * BARE.knot) / LINES_APART) + 1)];
      const [top, foot] = [Math.floor((j * BARE.knot) / LINES_APART), Math.min(down - 1, Math.floor(((j + 1) * BARE.knot) / LINES_APART) + 1)];
      for (let y = top; y <= foot; y += 1) out.fill(1, y * across + left, y * across + right + 1);
    }
    return out;
  };
  /** Where it is not, the cloud looked through softly: evenly from the one into the other. */
  const filled = (to: Int32Array, soft: Int32Array, bare: Float32Array, first: number, every: number): void => {
    const kw = Math.ceil(w / BARE.knot) + 1;
    const page_ = now.ground & 0xffffff;
    for (let j = first; j < h; j += every) {
      const row = Math.floor(j / BARE.knot);
      const down = j / BARE.knot - row;
      for (let k = 0; k * BARE.knot < w; k += 1) {
        const [p, q] = [row * kw + k, (row + 1) * kw + k];
        const from = bare[p] + (bare[q] - bare[p]) * down;
        const till = bare[p + 1] + (bare[q + 1] - bare[p + 1]) * down;
        if (from >= 256 && till >= 256) continue;
        for (let i = k * BARE.knot, end = Math.min(w, i + BARE.knot); i < end; i += 1) {
          const at = j * w + i;
          const [a, b] = [to[at], soft[at]];
          if (a === b) continue;
          const keeps = Math.round(from + ((till - from) * (i - k * BARE.knot)) / BARE.knot);
          if (keeps >= 256) continue;
          // (Mixed, and not some points the one's and some the other's: that stood there as a grainy frame. Only what is behind is hidden point by point.)
          const marks = (WHICH[((j >> (big ? 1 : 0)) & 63) * 64 + ((i >> (big ? 1 : 0)) & 63)] >= keeps ? b : a) & 0x03000000;
          const [p_, q_] = [(a & 0xffffff) === 0 ? page_ : a, (b & 0xffffff) === 0 ? page_ : b];
          const ink = ((((p_ & 0xff00ff) * keeps + (q_ & 0xff00ff) * (256 - keeps)) >>> 8) & 0xff00ff) | ((((p_ & 0xff00) * keeps + (q_ & 0xff00) * (256 - keeps)) >>> 8) & 0xff00);
          to[at] = (ink === page_ ? 0 : ink) | marks;
        }
      }
    }
  };
  const putKept = (to: Int32Array, v: View, p: Pair, near: Cloud | undefined): void => {
    // (By the guests this picture was painted with, not by those of now: its own light was taken down for them (`kept.ts` `paledBy`), and the two belong together. One you fly past goes with all its light, the lent as well.)
    // (Between two hours as its dots are: so much of the one and so much of the other, each with what was lent it then.)
    const to_ = p.b ?? p.a.later ?? p.a;
    const gone = to_ === p.a.later ? Math.max(p.part, p.a.gone ?? 0) : p.part;
    const lentAt = (tick: number): number => lentBy(near?.stood.guestsAt?.(tick / TICKS));
    const lent = gone === 0 ? lentAt(p.a.tick) : lentAt(p.a.tick) * (1 - gone) + lentAt(to_.tick) * gone;
    // (A dark one's light is its dust's own, and goes with it: or one you fly past, by its first small picture, was a flat disc before you.)
    // (In the sky round you each is paled by itself as it is painted, `kept.ts` `sight`.)
    // (What a dead sun lends it is no light of its own: so much of it stays there in the gulf too.)
    const stays = (by: number): number => (lent === 0 ? by : 1 - (1 - by) * (1 - lent));
    const outs = v === round ? 1 : stays(outOfTheWay(near));
    const body = v !== round && near?.stood.making.kind === 'dark' ? passedBy(near) ** OWN * paleBy(near) ** strengthOf(lent) * outs * stays(blackThere(near)) : 1;
    const how: Laid = { light: thinned(p.a, clouds) * body * thereYet(near) * nightAt(near?.off ?? Infinity, now.night ?? 0), hides: thinned(p.a, clouds, hidesAt) * thereYet(near) * outs * (v === round ? 1 : passedBy(near) * paleBy(near)), scattered: true, ground: now.ground, big: big ? 1 : 0, floor: v === round ? 0 : FAINTEST * (1 - blackThere(near)), full: v === round ? standsIn(round) || (p.a.off < 1 && [...clouds.values()].some((c) => c.off < LEAD && p.a.names.includes(c.stood.name))) : v.members[0].off < 1 };
    for (const [first, every] of rows) cells += layPair(to, w, h, v === round ? HERE : v.members[0].e, p, 0, 256, first, every, how, v === round ? (s) => skyOf(s, p, clouds, now) : null);
  };
  /** `one`, going over into `two` by so much of it: each laid over what is on the sheet now. */
  /** How much of each cloud is shown by what was made ahead for one it lies into. */
  const covered = new Map<string, number>();
  for (const c of clouds.values()) {
    const much = stageShare(c, now);
    if (much > 0) for (const name of stagesNear(c, now)?.[0].names ?? []) if (name !== c.stood.name) covered.set(name, Math.max(much, covered.get(name) ?? 0));
  }
  let nested = 0;
  const over = (to: Int32Array, much: number, one: (to: Int32Array) => void, two: (to: Int32Array) => void, box: Box = [0, w, 0, h]): void => {
    if (much >= 1) return two(to);
    if (much <= 0) return one(to);
    nested += 1;
    const other = sheetIn(nested, w * h);
    for (const [first, every] of rows) for (let j = first; j < box[3]; j += every) if (j >= box[2]) other.set(to.subarray(j * w + box[0], j * w + box[1]), j * w + box[0]);
    one(to);
    two(other);
    // (Evenly, and not slow at its ends: it would be half as quick again in the middle.)
    for (const [first, every] of rows) crossOver(to, other, w, h, much, first, every, now.ground, box);
    nested -= 1;
  };
  /** (Where a cloud has no picture yet, or it is still coming up, it is looked through anew: soft, and there.) */
  const stands = (v: View): number => { const c = v.members[0]; return !goesIn(c) || c.soft === null ? 0 : c.come * (1 - farEnough(c)); };
  const seen = views.filter((v) => v !== round && v.members[0].ahead && ((v.shown !== null && v.risen > 0) || stands(v) > 0 || stageShare(v.members[0], now) > 0));
  const lone = (to: Int32Array, v: View, box = boxOf(w, h, v.members[0].e)): void => {
    const c = v.members[0];
    over(to, covered.get(c.stood.name) ?? 0, (whole_) => over(whole_, stageShare(c, now), (all) => over(all, v.shown === null ? 0 : v.risen, (q) => over(q, stands(v), () => undefined, (z) => putSoft(z, c), box), (sheet_) => over(sheet_, v.old === null ? 1 : v.swapped, (q) => put(q, v, v.old as Pair), (q) => put(q, v, v.shown as Pair), box), box), (q) => putStages(q, c)), () => undefined);
  };
  // THE SKY ROUND YOU AND EACH CLOUD'S OWN PICTURE: no cloud is ever there twice. One the sky round you has is drawn by it, and its own picture only in the sky as it was before that came.
  const names = (p: Pair | null): readonly string[] => p?.a.names ?? [];
  const has = (p: Pair | null, v: View): boolean => names(p).includes(v.members[0].stood.name);
  const { shown: roundNow, old: roundWas } = round;
  const up = roundNow === null ? 0 : round.risen;
  const inRound = seen.filter((v) => up > 0 && (has(roundNow, v) || has(roundWas, v)));
  for (const v of seen) if (!inRound.includes(v)) lone(sheet, v);
  if (up > 0 && roundNow !== null) {
    const with_ = (p: Pair) => (to: Int32Array): void => {
      for (const v of inRound) if (!has(p, v)) lone(to, v);
      const c = [...clouds.values()].reduce<Cloud | undefined>((most_, q) => (has(p, q.view) && stageShare(q, now) > (most_ === undefined ? 0 : stageShare(most_, now)) ? q : most_), undefined);
      const much = c === undefined ? 0 : stageShare(c, now);
      // (The clouds beside it that only the sky round you has: by their own pictures.)
      over(to, much, (q) => put(q, round, p), (q) => { for (const v of inRound) if (has(p, v) && v !== c?.view) lone(q, v); if (c !== undefined) putStages(q, c); });
    };
    over(sheet, up, (to) => inRound.forEach((v) => lone(to, v)), (to) => over(to, roundWas === null ? 1 : round.swapped, with_(roundWas ?? roundNow), with_(roundNow)));
  }
  if (now_ !== null) asOf(now_);
  stagesSeen = Math.max(0, ...[...clouds.values()].map((c) => stageShare(c, now)));
  drawn = seen.length + (up > 0 ? 1 : 0);
  held.bare = how.gone === true;
  if (big) for (let j = 0; j + 1 < h; j += 2) sheet.copyWithin((j + 1) * w, j * w, j * w + w);
  // (WITH CLOUDS THAT CAN BE GONE INTO only whole rounds of rows are shown: a third of them laid a picture, and one picture giving way to another meanwhile, each row was of another moment than the next, and a wall was combed in level stripes, 2027-01-02. So it is as it was for two pictures more, all of it.)
  held.whole = !anyMet() || big || bands > 0 || held.bare ? null : whole || held.row === turns - 1 ? lastRound(w * h, sheet) : held.whole;
  if (drawn > 0 && !held.bare) putSheet(pixels, held.whole ?? sheet);
  // (On the way to a cloud that is looked through: the kernel is made in pictures that have nothing of it to lay yet.)
  if (anyMet() && [...clouds.values()].some((c) => goesIn(c) && (c.softly || c.soft !== null))) readyDepths(w, h);
  const about = round.shown?.a.open ?? null;
  if (MET.inside && about === null && warms < TIMES) for (const c of clouds.values()) if (c.air !== null) {
    warmed(c.air.air, (warms += 1), WHICH);
    break;
  }
  const its = about === null ? undefined : clouds.get(about.name);
  if (about !== null && its !== undefined && up > 0 && !held.bare) NEBULAE_SEEN.grains = grainsIn(pixels, w, h, its.e, about.air, insideAt(its.off) * up * thereYet(its), 1, now.ground & 0xffffff);
  // (No open sky yet, or it is another place's: the grains and wisps hang there all the same, in the light of the small air.)
  const within_ = about !== null && up >= 1 ? undefined : [...clouds.values()].find((c) => c.stood.making.kind === 'birth' && MET.inside && c.soft !== null && c.view.here && c.off < 1);
  if (within_ !== undefined && within_.soft !== null && !held.bare) NEBULAE_SEEN.grains = grainsIn(pixels, w, h, within_.e, within_.soft.within, insideAt(within_.off) * (about === null ? 1 : 1 - up) * within_.come * thereYet(within_), 1, now.ground & 0xffffff);
  held.dusty = dustyNow(views, round, camera, w, h);
  // (In its pause after a silence it is asked nothing: what is up stays up.)
  if (thread.ready() && !restsFar(clouds, now)) ask([...clouds.values()], round, thread, now);
  NEBULAE_SEEN.less = now.less.dots;
  Object.assign(NEBULAE_SEEN, { clouds: clouds.size, drawn, cells, bytes, within: round.members.length, sky: round.shown !== null && round.risen > 0.5, open: about !== null && round.risen > 0.5, waited: [...clouds.values()].filter((c) => c.ahead && c.view.here && c.cells > SPECK && c.view.shown === null && !(round.shown?.a.names.includes(c.stood.name) ?? false)).length });
  tell([...clouds.values()], tick);
  return true;
}

/** The clouds a sun may be behind, listed once a picture. */
function dustyNow(views: readonly View[], round: View, camera: Camera, w: number, h: number): Dusty[] {
  const list: Dusty[] = [];
  for (const v of views) {
    if (held === null || v.shown === null || v.risen <= 0 || v.shown.a.tiles.length === 0) continue;
    // (Of several round you, by the nearest.)
    const c = held.clouds.get(v.shown.a.near);
    if (c === undefined || (v !== round && !c.ahead)) continue;
    const { stood, e } = c;
    const [least, end] = v === round ? [0, 256] : leftBy(round, stood.name);
    const part = (end - least) / 256;
    if (part <= 0) continue;
    const off = Math.hypot(stood.x - camera.x, stood.y - camera.y, stood.z - camera.z);
    const ahead = -(e.x * e.fx + e.y * e.fy + e.z * e.fz);
    if (v === round || c.off < 1.1 || ahead < 1.1) {
      list.push({ v, part, from: v === round ? HERE : e, off, size: stood.size, sx: 0, sy: 0, r2: Infinity });
      continue;
    }
    const right = -(e.x * e.rx + e.y * e.ry + e.z * e.rz) / ahead;
    const up = -(e.x * e.ux + e.y * e.uy + e.z * e.uz) / ahead;
    // (Off to the side of the screen a ball is drawn wider.)
    const wide = Math.sqrt(1 + right * right + up * up);
    list.push({ v, part, from: e, off, size: stood.size, sx: w / 2 + right * camera.focal, sy: h / 2 - up * camera.focal, r2: ((camera.focal * wide) / (ahead - 1) + 2) ** 2 });
  }
  return list;
}
const hidesThere = (d: Dusty, p: Pair, w: number, h: number, sx: number, sy: number): number => {
  const c = held?.clouds.get(p.a.near), holds = trust(p.a, c);
  const soft = holds < 1 && c !== undefined && c.laid.soft ? (1 - throughAir(w, h, sx, sy)) * hidesAt(c.off) * thereYet(c) : 0;
  if (holds <= 0) return soft;
  const kept = hidesKept(d, p, w, h, sx, sy) * holds + soft * (1 - holds);
  if (holds < 1) return kept;
  // (What the page looked through itself lies before it.)
  return held !== null && d.v === held.round && p.a.open !== null ? 1 - (1 - kept) * (1 - (1 - throughAir(w, h, sx, sy)) * 0.9) : kept;
};
const hidesKept = (d: Dusty, { a }: Pair, w: number, h: number, sx: number, sy: number): number => (a.tiles.length === 0 || held === null ? 0 : hiddenAt(w, h, d.from, a.tiles, a.x, a.y, a.z, sx, sy, d.v === held.round ? standsIn(held.round) : d.v.members[0].off < 1) * thinned(a, held.clouds, hidesAt) * thereYet(held.clouds.get(a.near)) * (d.v === held.round ? 1 : passedBy(held.clouds.get(a.near)) * paleBy(held.clouds.get(a.near))));
/**
 * How much of a sun's light comes through the clouds drawn last (1: all of it), `off` away in the galaxy's units and seen at (sx, sy): what the
 * dust before it hides. Gas about as far off as the sun is half in front of it.
 */
export function throughNebulae(sky: object, w: number, h: number, sx: number, sy: number, off: number): number {
  if (held === null || held.sky !== sky) return 1;
  let left = 1;
  for (const d of held.dusty) {
    if (d.r2 !== Infinity && (sx - d.sx) ** 2 + (sy - d.sy) ** 2 > d.r2) continue;
    const front = Math.min(1, (off - Math.max(0, d.off - d.size * 0.6)) / (1.2 * d.size));
    if (front <= 0) continue;
    const { v } = d;
    const now = v.shown === null ? 0 : hidesThere(d, v.shown, w, h, sx, sy);
    // (What was made ahead stands in the place of so much of it.)
    const mine = 1 - (held.clouds.get(v.shown?.a.near ?? '')?.laid.share ?? 0);
    left *= 1 - front * d.part * mine * v.risen * (v.old === null ? now : now * v.swapped + hidesThere(d, v.old, w, h, sx, sy) * (1 - v.swapped));
  }
  for (const c of held.clouds.values()) {
    const { stage, share } = c.laid;
    if (stage === null || share <= 0) continue;
    const { x, y, z, size } = c.stood;
    const front = Math.min(1, (off - Math.max(0, Math.hypot(x - held.was.x, y - held.was.y, z - held.was.z) - size * 0.6)) / (1.2 * size));
    if (front > 0) left *= 1 - front * share * thereYet(c) * hiddenAt(w, h, c.e, stage.tiles, stage.x, stage.y, stage.z, sx, sy, true);
  }
  return left;
}

/** The drive's window (as STARFIELDPLUS's `__debaserDriveSeen`): what the last picture did, and where the largest cloud lies (radians to the right, and up). Nothing without the drive. */
function tell(clouds: readonly Cloud[], tick: number): void {
  const seen = (globalThis as Record<string, unknown>).__debaserDriveSeen as Record<string, unknown> | undefined;
  if (seen === undefined || held === null) return;
  const most = clouds.reduce<Cloud | null>((best, c) => (c.stood.making.kind !== 'dark' && c.view.here && (best === null || c.cells > best.cells || (c.cells === best.cells && c.off < best.off)) ? c : best), null);
  if (most === null) return void (seen.nebulae = { ...NEBULAE_SEEN, met: anyMet(), most: null });
  const { e, view, stood } = most;
  const shot = (holds(held.round, stood.name) ? held.round : view).shown?.a;
  seen.nebulae = { ...NEBULAE_SEEN, met: anyMet(), tick, most: { name: stood.name, age: stood.ageAt(tick / TICKS), off: most.off, cells: most.cells, side: most.side, dots: shot?.dots ?? 0, behind: shot === undefined ? null : tick - shot.tick, took: (held.round.members.includes(most) ? held.round : view).took, right: Math.atan2(-(e.x * e.rx + e.y * e.ry + e.z * e.rz), -(e.x * e.fx + e.y * e.fy + e.z * e.fz)), up: Math.asin(Math.max(-1, Math.min(1, -e.y / Math.max(1e-6, most.off)))) - Math.asin(e.fy) } };
}

/** How the eye has set itself at a place of a cloud (its own places): by what its small air told. */
const setsIn = ({ soft }: Cloud, at: { x: number; y: number; z: number }): number => (soft?.within.bright === undefined || soft.within.bright.length === 0 ? 1 : eyeSets(soft.within.bright, at.x, at.y, at.z));
/** What a sky round you is laid by, that was met as haze: and where it is open, the ball of gas the page looks through itself, from where you are. */
function skyOf(shot: Shot, p: Pair, clouds: ReadonlyMap<string, Cloud>, now: Now): Laid['sky'] {
  if (!anyMet()) return undefined;
  const dark = clouds.get(shot.near)?.stood.making.kind === 'dark';
  const { open, off, inside } = shot;
  const c = open === null ? undefined : clouds.get(open.name);
  const nearest = clouds.get(shot.near);
  const sets = nearest === undefined ? 1 : setsIn(nearest, { x: (shot.x - nearest.stood.x) / nearest.stood.size, y: (shot.y - nearest.stood.y) / nearest.stood.size, z: (shot.z - nearest.stood.z) / nearest.stood.size });
  if (open === null || c === undefined) return { off, inside, expose: now.expose, dark, sets };
  // (The next age's air takes this one's place line by line, as its picture does dot by dot.)
  const next = shot === p.a && p.b !== null && p.b.frames === p.a.frames ? p.b.open : null;
  const ball: Ball = { air: open.air, other: next !== null && next.air !== open.air ? next.air : null, part: p.part, x: open.x, y: open.y, z: open.z, much: open.much };
  return { off, inside, expose: now.expose, dark, sets, eye: c.e, ball };
}
function layPair(sheet: Int32Array, w: number, h: number, from: From, p: Pair, least: number, most: number, row: number, every: number, how_: Laid, sky: ((s: Shot) => Laid['sky']) | null = null): number {
  const { a, b } = p;
  const how = sky === null ? how_ : { ...how_, sky: sky(a) };
  if (b !== null && b === a.later) {
    const gone = a.gone ?? 0;
    if (p.part > gone) {
      a.tiles.forEach((t, n) => turnSlowly(t, b.tiles[n], b.tick - a.tick, gone, p.part, t.deep === true ? 0 : how.ground));
      a.gone = p.part;
    }
    return lay(sheet, w, h, from, a.tiles, a.x, a.y, a.z, least, most, row, every, how);
  }
  if (b !== null && b.frames === a.frames) {
    a.tiles.forEach((t, n) => turnInto(t, b.tiles[n], Math.floor(p.turned * t.over.length), Math.floor(p.part * t.over.length)));
    p.turned = p.part;
    return lay(sheet, w, h, from, a.tiles, a.x, a.y, a.z, least, most, row, every, how);
  }
  const at = b === null ? least : least + (most - least) * p.part;
  const first = lay(sheet, w, h, from, a.tiles, a.x, a.y, a.z, at, most, row, every, how);
  return b === null ? first : first + lay(sheet, w, h, from, b.tiles, b.x, b.y, b.z, least, at, row, every, sky === null ? how : { ...how_, sky: sky(b) });
}

/** (Whether the first sky round you may be made in a roll.) */
const FIRST_SKY = true;
/** ...from so many of its sizes off on: some three or four seconds of rolling before you are in it. */
const SOON_IN = 24;
/** So long after you stop all is asked for again (seconds). */
const AFTER = 0.2;
/** Nearer to your star, or farther, by this share of the way in a second: a roll. */
const ROLLS = 0.08;
const rolling = (now: Now): boolean => held !== null && now.now < held.rolls && held.rolls - now.now < 2 * AFTER;
/** WHAT A ROLL WILL WANT IS MADE WHILE YOU STAND: the finest block of this many clouds, and their two pictures. A cloud your star is in counts for `MINE` times its size: the wheel takes you there, however small it still is. */
const FEW = 4;
/** One smaller than this (cells) is looked at so quickly that it may be in a roll. */
const SMALL = 40;
const MINE = 4;
const LEAST = 2.5;
const NEAR = 2;
/**
 * One of the two kept ready takes the shown one's place where that is of another face, seen from too near or too far, or too coarse. The one for where you are; but where what is shown is of quite another side and that one is not made yet, the other: seen from nearer by it is
 * a little out of shape, and an old one from another side is a torn strip. (Till 2026-12-25 nothing was taken then: you set off before the one for afar was there, and for three seconds of the way in the cloud was a strip, the one for close by lying ready.)
 */
function takeReady(clouds: readonly Cloud[], round: View, now: Now): void {
  for (const c of clouds) {
    const v = c.view;
    const n = whichNow(c);
    if (v.shown !== null && v.shown.a === v.ready[n]) continue;
    const right = (s: Shot | null): boolean => s !== null && s.word === wordOf(v, now) && faces(c, s);
    const aside = v.shown === null || asideOf(c, v.shown.a);
    const shot = right(v.ready[n]) ? v.ready[n] : aside && right(v.ready[1 - n]) ? v.ready[1 - n] : null;
    if (shot === null || v.shown?.a === shot) continue;
    // (In the cloud, and its own picture not seen: the one for the way out takes its place at once.)
    if (v.risen <= 0 && round.members.includes(c)) Object.assign(v, { shown: { a: shot, b: null, part: 0, turned: 0 }, old: null, waits: null, swapped: 1 });
    if (v.shown === null && !v.asked) newer(v, shot);
    if (v.shown === null || v.shown.a === shot) continue;
    const { a } = v.shown;
    if (v.swapped >= 1 && !round.members.includes(c) && (aside || (rolling(now) ? !faces(c, a) || bent(c, a) || a.dots < dotsFor(v, false, now, false) * 0.7 : a.dots >= shot.dots * 0.5 && !faces(c, a)))) newer(v, shot);
  }
}
/**
 * NO CLOUD NEAR (all of them more than `from` of their sizes off): what is only for one who is by or in a cloud is let go as you draw off, the pictures made ahead, the airs and the kernels' memory; and once you have stood there for `after` seconds the helper is asked nothing but for a cloud that has no picture at all.
 * A small far one keeps the picture it has, turned with you (`kept.ts` `BENDS`). So the helper falls silent and is ended, and all it holds comes back. (Till 2026-12-25 the slow circling of the view had it look at each of them over and over, and 90 MB never came back.)
 */
const FAR_OFF = { from: 12, after: 12 } as const;
function restsFar(clouds: ReadonlyMap<string, Cloud>, now: Now): boolean {
  if (held === null || !anyMet() || clouds.size === 0) return false;
  for (const c of clouds.values()) if (c.off <= FAR_OFF.from) {
    held.farFrom = Infinity;
    return false;
  }
  if (!held.nears || now.now - held.farFrom > FAR_OFF.after) {
    let had = false;
    for (const c of clouds.values()) {
      had ||= c.stages.length > 0 || c.air !== null || c.soft !== null;
      Object.assign(c, { stages: [], air: null, soft: null, come: 0, settled: 0, stands: { on: null, to: null, much: 0, share: 0, gave: 0 } });
    }
    if (had) {
      forgetAirs();
      restLaying();
    }
  }
  if (rolling(now)) {
    held.farFrom = now.now;
    return false;
  }
  if (held.farFrom === Infinity) held.farFrom = now.now;
  if (now.now - held.farFrom < FAR_OFF.after) return false;
  for (const c of clouds.values()) if (c.view.here && c.ahead && c.cells > SPECK && (c.view.shown === null || !c.view.shown.a.word.startsWith(now.inks))) return false;
  return true;
}
/** Asks for what is wanted most: a cloud with no picture before all, then one out of place, then the next tick, then a finer one; the larger first. */
function ask(clouds: readonly Cloud[], round: View, thread: Helper, now: Now): void {
  if (held === null) return;
  const rolls = rolling(now);
  if (!rolls) {
    const weight = (c: Cloud): number => c.cells * (holdsGoal(c) ? MINE : 1);
    held.few = clouds.filter((c) => c.view.here && c.ahead && c.cells > LEAST).sort((p, q) => weight(q) - weight(p)).slice(0, FEW);
    const mine = held.few.filter(holdsGoal);
    held.firsts = mine.length > 0 ? mine : held.few.slice(0, 1);
  }
  const { firsts } = held;
  takeReady(clouds, round, now);
  takeHome(clouds, round, now);
  looksFor(clouds, round, thread, now);
  if (!thread.ready()) return;
  // (Pictures first: what is made waits behind them.)
  // What is finer to be made, one at a time. (Not as you fly: it would be behind you, and the helper at work slows the page.)
  if (!rolls && thread.makes() === 0) {
    let best: Cloud | null = null;
    for (const c of clouds) if (c.view.here && c.ahead && c.side > 0 && c.side < wants(c, now.less) && (best === null || (firsts.includes(c) === firsts.includes(best) ? c.cells > best.cells : firsts.includes(c)))) best = c;
    if (best !== null) {
      const c = best;
      const side = wants(c, now.less);
      const { made } = c.stood;
      thread.make(blockOf(c, side), () => {
        if (c.stood.made === made) c.side = Math.max(c.side, side);
      });
    }
  }
}
/** The clouds that will be round you at your star, the nearest last, as those round you are; none where it is in no cloud. */
function atHome(clouds: readonly Cloud[]): Cloud[] {
  const far = (c: Cloud): number => {
    const g = goalIn(c);
    return g === null ? Infinity : Math.hypot(g.x, g.y, g.z);
  };
  return clouds.some((c) => c.view.here && holdsGoal(c)) ? clouds.filter((c) => c.view.here && far(c) < ROUND).sort((p, q) => far(q) * q.stood.size - far(p) * p.stood.size) : [];
}
/** The sky round your star that stands ready, where it is right still: from there, of these clouds with these suns, and not too many ticks old. `any`: to be taken now, for want of a better: a dark cloud's dust does not change, with a dead sun by it only its light is of another hour, and no sky round you at all is worse (a slow helper takes longer over one than it is good for). A new one is asked for all the same. */
function homeReady(now: Now, any = false, home = held?.home): Shot | null {
  if (held === null || home === undefined || held.goal === null || home.shown === null || home.members.length === 0) return null;
  const { a } = home.shown;
  const { x, y, z } = held.goal;
  const least = home.members.reduce((m, c) => Math.min(m, c.stood.size), Infinity);
  // (Till its air is there, the sky that is not open yet is right as well.)
  const off = Math.hypot(a.x - x, a.y - y, a.z - z) / least;
  return (home === held.before ? off > BEFORE_STAR * 0.6 && off < BEFORE_STAR * 1.4 : off < 0.05) && (a.word === wordOf(home, now) || (a.open === null && wordOf(home, now).startsWith(`${a.word}|open`))) && (ageOf(a, now) <= OLD || (any && home.members.every((c) => !c.stood.changes || c.stood.making.kind === 'dark'))) ? a : null;
}
/**
 * A CLOUD LIT BY A DEAD SUN has its light round that very star: from the star itself what glows is right before your eye and counts for little (`march.ts` NEAR), less than half as bright as from half a cloud off, and hardly red. A sky made there and shown on the way in put the glow out
 * in one turn of the wheel (NEBULA LOOK, 2026-12-25). So for such a cloud another is made so far before the star, on your side of it (sizes of the smallest cloud), and before the one from the star itself:
 * whichever is the nearer to you is up, on the way out as well.
 */
const BEFORE_STAR = 0.18;
const litByGuest = (v: View): boolean => v.members.some((c) => c.stood.making.kind === 'dark' && (c.stood.guests ?? '') !== '');
/** Where the sky round your star is made from. */
function beforeStar(v: View, goal: { x: number; y: number; z: number }, camera: Camera, least: number): { x: number; y: number; z: number } {
  if (!litByGuest(v)) return goal;
  const [x, y, z] = [camera.x - goal.x, camera.y - goal.y, camera.z - goal.z];
  const far = Math.hypot(x, y, z);
  // (By the star itself there is no side of yours: then the way the wheel takes you out, straight back.)
  if (far <= BEFORE_STAR * least) return v === held?.before ? { x: goal.x - camera.fx * BEFORE_STAR * least, y: goal.y - camera.fy * BEFORE_STAR * least, z: goal.z - camera.fz * BEFORE_STAR * least } : goal;
  const by = (BEFORE_STAR * least) / far;
  return { x: goal.x + x * by, y: goal.y + y * by, z: goal.z + z * by };
}
/** How near your star you are when the sky made for it is taken (sizes of the smallest cloud round it): from farther off it is another sky than yours, and bent to where you are it ran like wax (till 2026-12-25 it was up as soon as you were past the cloud's skin). */
const AT_HOME = 0.6;
/** Which sky round your star is lacking and not asked for: the one before it first. */
const homeLacks = (now: Now): View | null => (held === null ? null : ([held.before, held.home].find((v) => v.members.length > 0 && !v.asked && homeReady(now, false, v) === null) ?? null));
/** THE SKY ROUND YOUR STAR IS ANOTHER ONE KEPT READY: made while you stand off, it is up as soon as you are near enough to your star, however slow the machine, and is no work in the roll. */
function takeHome(clouds: readonly Cloud[], round: View, now: Now): void {
  if (held === null) return;
  const { home, before } = held;
  home.members = atHome(clouds);
  before.members = litByGuest(home) ? home.members : [];
  if (before.members.length === 0 && before.shown !== null) forget(before);
  const has = round.shown !== null && round.members.some((c) => holdsGoal(c) && round.shown?.a.names.includes(c.stood.name));
  const off_ = (s: Shot): number => Math.hypot(s.x - now.camera.x, s.y - now.camera.y, s.z - now.camera.z);
  const [there, here] = [homeReady(now, true), homeReady(now, true, before)];
  const ready = there === null || (here !== null && off_(here) < off_(there)) ? here : there;
  // (At rest by your star, the one you stand in is that one, for when you come again.)
  if (has && round.shown !== null && !home.asked && (before.members.length === 0 || (held.goal !== null && Math.hypot(round.shown.a.x - held.goal.x, round.shown.a.y - held.goal.y, round.shown.a.z - held.goal.z) < 0.05 * home.members[0].stood.size)) && !rolling(now) && round.out < OUT.round && round.swapped >= 1 && homeReady(now) === null) home.shown = { a: round.shown.a, b: null, part: 0, turned: 0 };
  else if (ready !== null && round.here && round.waits !== ready && (held.nears || !rolling(now)) && round.members.some((c) => holdsGoal(c) && c.off < OUTER)) {
    // (Nor another place's kept up when you are nearer to this one.)
    const least = round.members.reduce((m, c) => Math.min(m, c.stood.size), Infinity);
    const far = (s: Shot): number => Math.hypot(s.x - now.camera.x, s.y - now.camera.y, s.z - now.camera.z) / least;
    const from = far(ready);
    if (from < AT_HOME && (!has || (round.shown !== null && round.shown.a !== ready && far(round.shown.a) > from + (before.members.length === 0 ? 0.15 : 0.02)))) newer(round, ready);
  }
}
/** Where you will be in a cloud so many seconds on, and which way round the view will have gone, as you go now: nearer to what you go to by the same share every moment, and slowly round it. */
type Ahead = { x: number; y: number; z: number; by: number };
function pathOf(c: Cloud): ((till: number) => Ahead) | null {
  const g = goalIn(c);
  if (g === null || held === null || !holdsGoal(c)) return null;
  const { e } = c;
  const [x, y, z] = [e.x - g.x, e.y - g.y, e.z - g.z];
  const { turns_ } = held;
  const { nearing } = held;
  return (till) => {
    const [left, by] = [1 / expOf(nearing * till), turns_ * till];
    const [cos, sin] = [Math.cos(by), Math.sin(by)];
    return { x: g.x + (x * cos + z * sin) * left, y: g.y + y * left, z: g.z + (z * cos - x * sin) * left, by };
  };
}
const turned = (v: { x: number; y: number; z: number }, by: number): { x: number; y: number; z: number } => ({ x: v.x * Math.cos(by) + v.z * Math.sin(by), y: v.y, z: v.z * Math.cos(by) - v.x * Math.sin(by) });
/** The cloud the way goes into: of those your star is in the one whose middle that is nearest; and those that lie into it there, the farthest first, that one last. */
function goesInto(clouds: readonly Cloud[]): Cloud | undefined {
  const far = (c: Cloud): number => { const g = goalIn(c); return g === null ? Infinity : Math.hypot(g.x, g.y, g.z); };
  return clouds.filter((c) => c.view.here && goesIn(c) && holdsGoal(c) && c.off < SOFT.from).reduce<Cloud | undefined>((a, b) => (a === undefined || far(b) < far(a) ? b : a), undefined);
}
const withIt = (c: Cloud, clouds: readonly Cloud[]): Cloud[] => [...clouds.filter((q) => q !== c && q.view.here && (goesIn(q) || q.stood.making.kind === 'dark') && holdsGoal(q)).sort((p, q) => q.off * q.stood.size - p.off * p.stood.size), c];
/** The next one: for the first moment on your way in at which none of those there are holds any more, but no sooner than it can be there. True: one was asked for. */
function stagesFor(c: Cloud | undefined, clouds: readonly Cloud[], thread: Helper, now: Now): boolean {
  // (A sky round you is made with patience and gives way to these: counted as one asked for, it kept the fine picture of where you stand from being asked for at all, near four seconds long.)
  const waiting = held === null || rolling(now) ? 0 : [held.home, held.before, held.round].filter((v) => v.asked).length;
  // (At rest one more: the air and the fine sky round you are ten seconds' work with patience, and filled the queue: the picture for the way out was never asked for.)
  if (c === undefined || c.staging || held === null || c.settled > 0 || thread.looks() - (c.walling ? 1 : 0) - waiting >= ASKED + (!rolling(now) && now.now - held.turned > STAGES.stayed ? 2 : 0)) return false;
  // (You stand still, and the sky round you is being made: that is the one for one who stays.)
  // (But where the slow circling will have you, a while on, one has to hold too: else the next one before any more of this one's fire.)
  if (rests_(now) && c.stages.some((s) => isHere(s, c, now)) && lastsHere(c, now)) return firesFor(c, withIt(c, clouds), thread, now);
  const path = pathOf(c);
  if (path === null) return false;
  const held_ = held;
  const { turns_ } = held;
  const { camera } = now;
  const [across, up] = [Math.tan(now.wide), Math.tan(now.high)];
  const { e } = c;
  const all = withIt(c, clouds);
  const word = stageWord(all, now);
  const look_ = { x: e.fx, y: e.fy, z: e.fz };
  const good = c.stages.filter((s): s is Stage => !!s && !s.quick && s.word === word && (!c.stood.changes || Math.abs(s.tick - now.tick) <= oldAfter(c)));
  const holds = (p: Ahead, worn: number = STAGES.wants): boolean => { const f = turned(look_, p.by); return good.some((s) => isGood(s, p.x, p.y, p.z, f.x, f.y, f.z, worn === STAGES.rests ? mostWorn(s, c) : worn)); };
  const [least, most] = STAGES.dots;
  const cells = 2 * across * camera.focal * STAGES.spare;
  // (Only as much of the screen as the clouds fill there is looked at (`kept.ts` `cutTo`), and so many the finer are its dots: for the same time, never finer than the cells.)
  const [right_, up_] = [{ x: e.rx, y: e.ry, z: e.rz }, { x: e.ux, y: e.uy, z: e.uz }];
  const lies = (p: Ahead): Lies[] => all.map((m) => { const by = 1 / c.stood.size; return { x: (m.stood.x - c.stood.x) * by - p.x, y: (m.stood.y - c.stood.y) * by - p.y, z: (m.stood.z - c.stood.z) * by - p.z, size: m.stood.size * by }; });
  const framed = (p: Ahead, dots: number, wide = 1): { frame: Frame; whole: boolean; ends: Ends } => {
    const [f, r, u] = [turned(look_, p.by), turned(right_, p.by), turned(up_, p.by)];
    return cutTo(front({ ...e, fx: f.x, fy: f.y, fz: f.z, rx: r.x, ry: r.y, rz: r.z, ux: u.x, uy: u.y, uz: u.z }, across * wide, up * wide, STAGES.spare, Math.round(dots * wide)), lies(p));
  };
  let fills = 1;
  const timeOf = (share_: number): number => (share_ * cells) ** 2 * (up / across) * stageCost;
  // (The first moment nothing holds; and how long one made for then will do.)
  let first = timeOf(least) * now.less.dots ** 2;
  while (first < STAGES.soon && holds(path(first))) first += 0.1;
  /**
   * WHERE THE WHEEL LEAVES YOU is known as it turns, and by how much a turn of it takes you nearer: there you stand and look, and so at the next. So those come before any place in between: a quick one for where you will stand now, and while you look about, the next. Only not when it turns so quickly that a picture made for a stop would come after you had gone on.
   * And standing there you go slowly round what you went to all the while: so each is made for the middle of the while it is seen, and at the first moment ahead at which none is good the next is wanted.
   */
  const g = goalIn(c);
  const stop = (n: number, till: number): Ahead | null => {
    if (g === null) return null;
    const by = turns_ * till;
    const [cos, sin, left] = [Math.cos(by), Math.sin(by), (now.left ?? 1) * held_.stride ** n];
    const [x, y, z] = [e.x - g.x, e.y - g.y, e.z - g.z];
    return { x: g.x + (x * cos + z * sin) * left, y: g.y + y * left, z: g.z + (z * cos - x * sin) * left, by };
  };
  const slow = g !== null && Math.max(held_.every, now.now - held_.turned) > STAGES.quick;
  const rested = now.now - held_.turned > STAGES.waits;
  // (For where you stand, one a little worn will do as long as at rest: made anew at every stop for that little, it left no time for the fine fire, and without that a ledge in the gas stood there in wide dots as a box with a right angle: 0.79 of its size off, 2026-12-25.)
  let stops: Ahead | null = null;
  const isMade = (p: Ahead): boolean => { const f = turned(look_, p.by); return good.some((s) => Math.hypot(s.x - p.x, s.y - p.y, s.z - p.z) < 0.02 * Math.max(1, s.off) && s.fx * f.x + s.fy * f.y + s.fz * f.z > 0.998); };
  // (While the wheel keeps its beat, and that is too quick for a picture of here and one of the next: only the next, or each would come as you leave.)
  const one = Math.max(STAGES.quick, timeOf(least) * now.less.dots ** 2);
  const beats = now.now - held_.turned < 1.2 * held_.every && held_.every < 2.2 * one + 0.3;
  const first_ = beats ? 1 : 0;
  // (RIGHT BEFORE GAS one holds for less than is reckoned: made for so far on, it did not reach back to where it was wanted from, and another was made for that, twice as many as the slow way round needs: 2027-01-02, 0.67 of its size off. So as far on as one made near there does hold.)
  const nearby = (p: Ahead): Stage | undefined => good.filter((s) => Math.hypot(s.x - p.x, s.y - p.y, s.z - p.z) < STAGES.tells).pop();
  const holdsFor = (p: Ahead): number => { const by = (rested ? 1.3 : 0.8) * willHold(Math.hypot(p.x, p.y, p.z)), s = nearby(p); return s === undefined ? by : Math.min(by, 0.8 * doesHold(s)); };
  // (And where the one that was made for another stop holds for next to no way at all, none is made for there again: with gas right at the eye it would be gone by before one came to it.)
  const inVain = (p: Ahead): boolean => { const s = nearby(p); return s !== undefined && doesHold(s) < STAGES.vain; };
  let nth = first_;
  if (slow) for (; nth < STAGES.stops && stops === null; nth += 1) for (let till = beats ? held_.every : STAGES.quick + nth * STAGES.waits, end = nth === 0 && rests_(now) ? STAGES.leadsBy : till + STAGES.looksOn * (1 - nth); till <= end && stops === null; till += 0.3) {
    const p = stop(nth, till);
    if (p === null || Math.hypot(p.x, p.y, p.z) > STAGES.begins || holds(p, nth === 0 ? STAGES.rests : STAGES.wants) || (nth > 0 && inVain(p))) continue;
    // (Half of the while it will be good: till the view has turned too far, or the way round has gone by what stands near.)
    const round_ = Math.abs(turns_) * Math.hypot(p.x - (g?.x ?? 0), p.y - (g?.y ?? 0), p.z - (g?.z ?? 0));
    const middle = stop(nth, till + Math.min(2, (0.7 * STAGES[rested ? 'stands' : 'looks'][0]) / Math.max(0.01, Math.abs(turns_)), holdsFor(p) / Math.max(0.001, round_)));
    // (One for the middle of that while may be there and not hold yet as it begins: then the same one was made over and over, six in two seconds. So then one for its beginning; and none, where that is there too.)
    stops = middle !== null && !isMade(middle) ? middle : isMade(p) ? null : p;
  }
  // (Nothing more to do for the way in: the stop you came from, for the way out begins there, and with none ready the first of it was fog.)
  // (A quick one, however long you stay: one that took a second and a half held up the first that was wanted as you rolled off.)
  let outward_ = false;
  const back = (): Ahead | null => { const p = !rolling(now) && now.now - held_.turned > STAGES.stayed && !beats && held_.stride < 1 ? stop(-1, STAGES.waits) : null; return p === null || Math.hypot(p.x, p.y, p.z) > STAGES.begins || holds(p, STAGES.rests) || inVain(p) ? null : stop(-1, STAGES.waits + Math.min(2, (0.5 * STAGES.stands[0]) / Math.max(0.01, Math.abs(turns_)))); };
  // (First of all the picture for here; then the first of its fine fire, for that is what one stands and looks at; then the next stop, and then the rest of it.)
  if (slow && (stops === null || nth > 1)) {
    const s = c.stands.to ?? c.stands.on;
    // (Once the first of its fire is up, the stop behind you before the rest of that: after all of it, it came too late, and the first two turns out of a star were fog.)
    if (stops === null && s !== null && (s.fired || s.fire !== null) && !s.firing) { stops = back(); outward_ = stops !== null; }
    if (!outward_ && (stops === null || s?.fire === null) && firesFor(c, all, thread, now)) return true;
    if (stops === null && !(s?.firing ?? false)) { stops = back(); outward_ = stops !== null; }
    if (stops === null || (s?.firing === true && s.fire === null)) return false;
  }
  if (stops !== null) first = 0;
  const from = stops ?? path(first);
  if (first >= STAGES.soon || Math.hypot(from.x, from.y, from.z) > STAGES.begins) return false;
  let long = 0.1;
  const near = (p: Ahead): number => Math.max(Math.hypot(p.x - from.x, p.y - from.y, p.z - from.z) / (2 * willHold(Math.hypot(from.x, from.y, from.z))), Math.abs(p.by - from.by) / (STAGES.looks[0] * 1.6));
  while (long < 4 && near(path(first + long)) < 1) long += 0.1;
  { const { frame } = framed(from, 1000); fills = Math.min(1, (frame.wide * frame.high) / (4 * across * up * STAGES.spare ** 2)); }
  const share_ = Math.max(least / Math.sqrt(fills), Math.min(1, most / Math.sqrt(fills), Math.sqrt((stops === null ? 0.45 * Math.max(long, first) : Math.min(STAGES.spends * (nth > 1 && !outward_ && (held_.every < STAGES.stayed || now.now - held_.turned > 0.4) ? 1.5 : 1), beats ? 0.7 * held_.every : Infinity)) / (fills * timeOf(1)))));
  const dots = Math.max(24, Math.round(cells * share_ * now.less.dots * (c.stood.making.kind === 'dark' ? 0.55 : 1)));
  const takes = dots * dots * (up / across) * stageCost * fills;
  // (Made for the middle of the while it is wanted: it holds as far before its place as beyond it.)
  const at = stops ?? path(Math.max(first, takes) + STAGES.mid * long);
  // (One for a stop too: the view turns on while you look.)
  const stays = (stops !== null && rested) || Math.abs(held.nearing) < 0.15;
  const wide = stays || (held_.stride > 1 && Math.hypot(at.x, at.y, at.z) < STAGES.before) ? STAGES.stays / STAGES.spare : 1;
  const [tick, asked] = [Math.round(now.tick), now.now];
  Object.assign(c, { stageTick: tick, walled: 0 });
  const { frame, whole, ends } = framed(at, dots, wide);
  c.staging = true;
  // (Where that is in each one's own places.)
  const parts = partsAt(all, c, at, tick);
  thread.look({ parts, frames: [frame], inks: { eye: now.eye, ground: now.ground, expose: now.expose }, long: 1, stage: true, gives: true, deep: true, burns: { most: FIRE.most[FIRE.most.length - 1], spare: Math.max(1, frame.wide / (2 * across)) }, law: { near: true, inside: true, dark: MET.dark, cell: 1 / camera.focal } }, (tiles) => {
    c.staging = false;
    if (tiles === null) return;
    for (const m of all) m.side = Math.max(m.side, INSIDE);
    if (held !== null) stageCost += (Math.max(1e-6, Math.min(4 * STAGES.cost, (held.at - asked - c.walled) / (frame.w * frame.h))) - stageCost) * 0.7;
    c.stages.push({ tiles: tiles.map((t) => new Piece(t)), x: at.x, y: at.y, z: at.z, fx: frame.nx, fy: frame.ny, fz: frame.nz, off: Math.hypot(at.x, at.y, at.z), tick, word, dots, come: 0, looks: whole ? STAGES.round : stays ? STAGES.stands : STAGES.looks, names: all.map((m) => m.stood.name), fire: null, firing: false, fired: false, whole, ends, quick: false });
    keepStages(c);
  });
  return true;
}
/** (No more than so many are kept, the quick ones by themselves: the oldest go.) */
function keepStages(c: Cloud): void {
  for (const [quick, most] of [[false, STAGES.keeps], [true, WALLS.keeps]] as const) {
    const mine = c.stages.filter((s) => s.quick === quick);
    if (mine.length > most) c.stages = c.stages.filter((s) => s.quick !== quick || mine.indexOf(s) >= mine.length - most);
  }
}
/**
 * THE CLOUD NEVER GOES OUT BETWEEN TWO STOPS. A fine picture of the next stop takes the helper most of a second, and till it came there was only the soft look: with little gas between the walls that is a black sky. So as the wheel turns, the first thing asked for is a QUICK one of the place it will leave you at: the same three depths, in dots
 * `cells` of the screen's wide (a fraction of the work), and then of the middle of the way there, if nothing holds for that; and, while you stand, of the stop after it, and the one before. The fine one takes over when it comes, in the same place (`behind`: so much more worn it may be, and stands still).
 * (An old picture left standing instead was walls of another place, and the greatest jump of the film: 2026-12-26.) `wants`: from so worn on another is wanted there; `keeps`: so many.
 */
const WALLS = { on: true as boolean, cells: 3.4, /** ...in a roll and while the wheel keeps so quick a beat (seconds), so wide: one that comes too late is a hole. */ hurried: 3.8, beat: 1.5, wants: 0.3, behind: 0.14, /** (Before a cloud its gas is far off, and a fine picture a little worn is better than a fresh soft one: it went from sharp to soft and back at every stop.) */ outside: 0.36, calm: 1.2, /** (Seconds, and one stays; and seconds between two of them then.) */ stays: 1.2, apart: 1, keeps: 10, till: 0.45 } as const;
function wallsFor(c: Cloud, clouds: readonly Cloud[], thread: Helper, now: Now): void {
  if (!WALLS.on || held === null || c.walling || c.settled > 0 || thread.looks() > ASKED + 1) return;
  const g = goalIn(c);
  if (g === null || !holdsGoal(c)) return;
  const { e } = c;
  const { turns_, stride } = held;
  const all = withIt(c, clouds);
  const word = stageWord(all, now);
  const [across, up] = [Math.tan(now.wide), Math.tan(now.high)];
  const [x, y, z] = [e.x - g.x, e.y - g.y, e.z - g.z];
  const at_ = (left: number, till: number): Ahead => {
    const by = turns_ * till;
    const [cos, sin] = [Math.cos(by), Math.sin(by)];
    return { x: g.x + (x * cos + z * sin) * left, y: g.y + y * left, z: g.z + (z * cos - x * sin) * left, by };
  };
  const f = { x: e.fx, y: e.fy, z: e.fz };
  const holds = (p: Ahead): boolean => { const d = turned(f, p.by); return c.stages.some((s) => s.word === word && (!c.stood.changes || Math.abs(s.tick - now.tick) <= oldAfter(c)) && isGood(s, p.x, p.y, p.z, d.x, d.y, d.z, WALLS.wants)); };
  const left = now.left ?? 1;
  const goes = Math.abs(Math.log(left)) > 0.03;
  // (While you stand, for a little on: the view goes slowly round, and one made for now would soon be of a moment gone.)
  // (The next stop and the way to it before you set off again, for a roll is over sooner than two of these are made. The one behind you waits till the fine one of where you stand is there: each of these holds that one up.)
  const between = (from: number, to: number): number => expOf((Math.log(from) + Math.log(to)) / 2);
  const stands = !goes && c.stages.some((s) => isHere(s, c, now));
  // (WHO STAYS GOES OUT AGAIN: then those for the way back come first, and are not kept waiting by the fine ones for here, one after another: with none ready the picture for here was seen from farther and farther back, a square with fog round it, 2026-12-26. They are wider, to last as the view goes round.)
  const long = !goes && now.now - held.turned > WALLS.stays;
  const back = [at_(left / stride, 1.2), at_(between(left, left / stride), 1)];
  const next = [at_(left * stride, 1.2), at_(between(left, left * stride), 1)];
  const places = [at_(left, goes ? WALLS.till : 1), ...(goes ? [at_(between(1, left), WALLS.till / 2)] : []), ...(long ? [...back, ...next] : [...next, ...(stands ? back : [])])];
  // (At rest none for where you stand, as long as a fine one holds.)
  const fine = rests_(now) && c.stages.some((s) => !s.quick && s.word === word && isGood(s, e.x, e.y, e.z, e.fx, e.fy, e.fz, STAGES.holds[0]));
  // (And what is for later waits, as long as the next fine one or its fire is being made: these would go before it.)
  // (And who rests waits for the fine one, with any picture at all standing there: a quick one is half its work now, went before it, and came up in the place of the one that was worn by then: from fine to bricks at rest, 2026-12-26.)
  const rests = rests_(now) && c.stands.on !== null;
  if ((fine || rests) && (c.staging || c.stages.some((s) => s.firing))) return;
  const at = places.find((p, n) => Math.hypot(p.x, p.y, p.z) < STAGES.begins && !(n === 0 && (fine || rests)) && !holds(p));
  if (at === undefined) return;
  // (Who stays looks at the fine one: of these no more than one in so long, or they took all the helper's time, and the fine threads never came: 2026-12-26.)
  if (long && at !== places[0] && now.now - c.wallAt < WALLS.apart) return;
  c.wallAt = now.now;
  const [r, u, d] = [turned({ x: e.rx, y: e.ry, z: e.rz }, at.by), turned({ x: e.ux, y: e.uy, z: e.uz }, at.by), turned(f, at.by)];
  // (And so is every one for who goes out: seen from farther and farther back a picture grows narrow.)
  const out = left > 1.03 || stride > 1;
  // (Not where all of the cloud is on the screen: there it is only the slower.)
  const wide = (long || out) && Math.hypot(at.x, at.y, at.z) < STAGES.before ? STAGES.stays / STAGES.spare : 1;
  const dots = Math.max(24, Math.round(((2 * across * now.camera.focal * STAGES.spare) / (goes || long || now.now - held.turned < WALLS.beat ? WALLS.hurried : WALLS.cells)) * now.less.dots * wide));
  const by_ = 1 / c.stood.size;
  const { frame, whole, ends } = cutTo(front({ ...e, fx: d.x, fy: d.y, fz: d.z, rx: r.x, ry: r.y, rz: r.z, ux: u.x, uy: u.y, uz: u.z }, across * wide, up * wide, STAGES.spare, dots), all.map((m) => ({ x: (m.stood.x - c.stood.x) * by_ - at.x, y: (m.stood.y - c.stood.y) * by_ - at.y, z: (m.stood.z - c.stood.z) * by_ - at.z, size: m.stood.size * by_ })));
  const tick = c.staging ? c.stageTick : Math.round(now.tick);
  c.walling = true;
  const asked = now.now;
  thread.look({ parts: partsAt(all, c, at, tick), frames: [frame], inks: { eye: now.eye, ground: now.ground, expose: now.expose }, long: 1, stage: true, quick: true, deep: true, law: { near: true, inside: true, dark: MET.dark, cell: 1 / now.camera.focal } }, (tiles) => {
    c.walling = false;
    if (held !== null) c.walled += held.at - asked;
    if (tiles === null) return;
    c.stages.push({ tiles: tiles.map((t) => new Piece(t)), x: at.x, y: at.y, z: at.z, fx: frame.nx, fy: frame.ny, fz: frame.nz, off: Math.hypot(at.x, at.y, at.z), tick, word, dots, come: 0, looks: whole ? STAGES.round : long ? STAGES.stands : STAGES.looks, names: all.map((m) => m.stood.name), fire: null, firing: false, fired: true, whole, ends, quick: true });
    keepStages(c);
  });
}
/** What a picture made ahead is right by; and its clouds, looked at from a place of the last one's (`at`, in its own places). */
const stageWord = (all: readonly Cloud[], now: Now): string => `${now.inks} ${all.map(({ stood }) => `${stood.name} ${stood.made} ${stood.on.map(Number).join('')}${stood.guests ?? ''}`).join('|')}`;
const partsAt = (all: readonly Cloud[], c: Cloud, at: { x: number; y: number; z: number }, tick: number): { block: Block; age: number; on: boolean[]; guests?: readonly Lamp[]; x: number; y: number; z: number; size: number }[] => all.map((m) => { const by = c.stood.size / m.stood.size; return { block: blockOf(m, Math.max(INSIDE, m.side)), age: m.stood.ageAt(tick / TICKS), on: [...m.stood.on], ...guestsOf(m, tick), x: m.e.x + (at.x - c.e.x) * by, y: m.e.y + (at.y - c.e.y) * by, z: m.e.z + (at.z - c.e.z) * by, size: m.stood.size / c.stood.size }; });
/** The fine fire of the picture that stands, once you do: so many of its dots (`most`, one share after another), none where a dot is no wider than so many cells (`least`); a new share comes up in `comes` seconds; not for a picture that is not good for `lasts` seconds more. */
const FIRE = { most: [0.07, 0.14, 0.2], least: 2, comes: 0.8, lasts: 1.5 } as const;
function firesFor(c: Cloud, all: readonly Cloud[], thread: Helper, now: Now): boolean {
  // (The next one has the first of its fire before it is seen: it takes the place of one that has it.)
  const s = c.stages.find((q) => hides(q, c, now)) ?? c.stands.to ?? c.stands.on;
  if (s === null || rolling(now) || s.firing || s.fired || (s.fire !== null && s.fire.come < 256) || !isHere(s, c, now)) return false;
  // (Not on one that will be gone by before they come.)
  const g = goalIn(c);
  const soon = turned({ x: c.e.fx, y: c.e.fy, z: c.e.fz }, (held?.turns_ ?? 0) * FIRE.lasts);
  const at = g === null ? c.e : turned({ x: c.e.x - g.x, y: 0, z: c.e.z - g.z }, (held?.turns_ ?? 0) * FIRE.lasts);
  if (g !== null && !isGood(s, g.x + at.x, c.e.y, g.z + at.z, soon.x, soon.y, soon.z, STAGES.rests)) return false;
  const [f] = s.tiles;
  const k = Math.min(6, Math.round((f.wide / f.w) * now.camera.focal));
  const had = s.fire;
  // (On a wider one, for one who stays, by so much more to spare.)
  const across = 2 * Math.tan(now.wide);
  const there = had?.many ?? 0;
  const share_ = f.w * f.h * Math.min(1, across / f.wide) ** 2 * now.less.dots;
  const till = FIRE.most.map((q) => Math.round(q * share_)).find((n) => n > there + 40);
  const fires = k < FIRE.least || till === undefined ? null : { k, at: (f.burns ?? new Uint32Array(0)).slice(there, till) };
  if (fires === null || fires.at.length === 0) return !(s.fired = true);
  s.firing = true;
  const parts = partsAt(all, c, s, s.tick);
  thread.look({ parts, frames: [{ nx: f.nx, ny: f.ny, nz: f.nz, rx: f.rx, ry: f.ry, rz: f.rz, ux: f.ux, uy: f.uy, uz: f.uz, plane: f.plane, left: f.left, low: f.low, wide: f.wide, high: f.high, w: f.w, h: f.h }], inks: { eye: now.eye, ground: now.ground, expose: now.expose }, long: 1, patient: true, stage: true, deep: true, fires, law: { near: true, inside: true, dark: MET.dark, cell: 1 / now.camera.focal } }, (tiles) => {
    s.firing = false;
    if (tiles !== null) s.fire = fireOf(fires, f, tiles, had);
  });
  return true;
}
/** Seconds till the next of those is wanted at the latest. */
function stagesWanted(c: Cloud, now: Now): number {
  const path = pathOf(c);
  if (path === null) return Infinity;
  const { e } = c;
  for (let till = 0; till < STAGES.soon; till += 0.25) {
    const p = path(till);
    const f = turned({ x: e.fx, y: e.fy, z: e.fz }, p.by);
    if (Math.hypot(p.x, p.y, p.z) < STAGES.begins && !c.stages.some((s) => !s.quick && s.word.startsWith(now.inks) && isGood(s, p.x, p.y, p.z, f.x, f.y, f.z))) return till;
  }
  return Infinity;
}
/** Seconds one of their dots takes, lately. */
let stageCost: number = STAGES.cost;
/** The two small airs of the cloud your star is in, or one you come near: before all else, in a roll as well, for they stand in for whatever is not ready, or holds no more. */
function softFor(clouds: readonly Cloud[], thread: Helper, now: Now): void {
  if (thread.looks() > ASKED) return;
  let best: Cloud | null = null;
  for (const c of clouds) {
    const { soft, stood } = c;
    if (c.softly || !c.view.here || !goesIn(c) || c.off > (holdsGoal(c) && (held?.nears === true || c.off < FAR_OFF.from) ? SOFT.from : SOFT.near)) continue;
    if (soft !== null && soft.word === airWord(c, now) && (!stood.changes || Math.abs(soft.tick - now.tick) <= SOFT.old)) continue;
    if (best === null || c.off < best.off) best = c;
  }
  if (best === null) return;
  const c = best;
  const [word, tick] = [airWord(c, now), Math.round(now.tick)];
  c.softly = true;
  thread.look({ parts: [{ block: blockOf(c, Math.max(INSIDE, c.side)), age: c.stood.ageAt(tick / TICKS), on: [...c.stood.on], ...guestsOf(c, tick), x: 0, y: 0, z: 0 }], frames: [], inks: { eye: now.eye, ground: now.ground, expose: now.expose }, long: 1, gives: true, air: 'soft' }, (tiles) => {
    c.softly = false;
    if (tiles === null || tiles.length < 2) return;
    const [within, before] = tiles.map((t) => airOf(t, c));
    c.soft = { within, before, tick, word };
  });
}
/** An air as the helper answers it. */
function airOf(t: Tile, { stood }: Cloud): Air {
  const cells = new Uint16Array(t.under.buffer);
  const n = Math.round(Math.cbrt(cells.length / 5));
  const { kind, sky } = stood.making;
  // (A dark one has one lamp: the galaxy, as far off as makes no odds.)
  if (kind === 'dark') return { n, cells, by: t.near, dark: true, lamps: sky === undefined ? [] : [{ x: sky[0] * 1e4, y: sky[1] * 1e4, z: sky[2] * 1e4, power: 1 }] };
  return { n, cells, by: t.near.slice(0, 5), bright: t.near.slice(5), lamps: [...stood.making.lamps].filter((_, k) => stood.on[k]).sort((p, q) => q.power - p.power).slice(0, 5) };
}
/** The looks wanted most, asked for. */
function looksFor(clouds: readonly Cloud[], round: View, thread: Helper, now: Now): void {
  const offs = held?.offs ?? new Map<string, number>();
  // (Those you are on your way out of: their own pictures from outside before all else, or the sky round you, growing old, would stay up till they come.)
  // (Not one your star is in while you come nearer to that: past its middle you are coming still.)
  const leaving = (c: Cloud): boolean => !(held?.nears === true && rolling(now) && holdsGoal(c)) && c.view.here && c.off > (offs.get(c.stood.name) ?? c.off) + 1e-6 && round.members.includes(c) && c.off >= Math.min(LEAVE, Math.max(SOONEST, TOO - outward(c) * Math.max(round.took, c.view.took) * TILL));
  const left = clouds.filter(leaving);
  const all = left.length > 0 && left.length === round.members.length;
  for (const c of clouds) offs.set(c.stood.name, c.off);
  const goes = goesInto(clouds);
  // (Going into a cloud: what will be seen on the way before all else; then what stands in for all that is not there.)
  // (And before that the walls alone, coarsely, for where the wheel will leave you.)
  if (goes !== undefined) wallsFor(goes, clouds, thread, now);
  if (goes !== undefined) stagesFor(goes, clouds, thread, now);
  // (And nothing that takes long is begun when one of those will be wanted before it is done.)
  const busy = goes !== undefined && rolling(now) && (goes.staging || now.now - (held?.begun ?? 0) < 0.6 || stagesWanted(goes, now) < Infinity);
  if (!busy) softFor(clouds, thread, now);
  if (busy) return;
  if (rolling(now)) {
    // (But for two things that would else not be there at all: a cloud you are leaving that has no picture from outside, and the sky round you in the one your star is in. You will be there when it comes, however slow the machine: the wheel takes you no farther than the star.)
    for (const { view } of left) if (thread.looks() < ASKED && view.shown === null && !view.asked) lookAt(view, false, thread, now, NEAR);
    // (Of the one round your star, if it was not ready as you set off: as you set off, and not once you are there. The same one piece of work, and in time.)
    const first = homeLacks(now);
    if (FIRST_SKY && held !== null && held.nears && !round.here && first !== null && thread.looks() < ASKED && held.home.members.some((c) => holdsGoal(c) && c.off < SOON_IN)) lookAt(first, true, thread, now, 0);
    const next = homeLacks(now);
    if (FIRST_SKY && !all && next !== null && round.here && round.shown === null && !round.asked && thread.looks() < ASKED && held?.nears === true && round.members.some(holdsGoal)) lookAt(next, true, thread, now, 0);
    // (And a first small picture, one at a time, for a cloud that has none at all, or one of its other side, from before you came to this star: next to no work, and without it one that had not had its turn as you set off was not there on your way in, and stood there on your way out.)
    // (Only once the two of the cloud your star is in are there. On the flight to a star, from which you see each of the others from every side in turn, those would wait behind them, and there are but a few seconds to make them in.)
    if (MET.near && thread.looks() <= ASKED) {
      let bare: Cloud | null = null;
      for (const c of clouds) if (c.view.here && c.ahead && c.off > LEAD && c.cells > SPECK && !c.view.asked && c.view.waits === null && (c.view.shown === null || edgeOn(c)) && (bare === null || c.cells * (holdsGoal(c) ? MINE : 1) > bare.cells * (holdsGoal(bare) ? MINE : 1))) bare = c;
      // (One of the two kept ready, whichever you will be at when it comes: of as many dots as the way in needs, and not as the cloud is now, small and far.)
      if (bare !== null && (bare.cells >= SMALL || holdsGoal(bare))) {
        const at = ahead(bare, bare.view.took);
        lookAt(bare.view, false, thread, now, NEAR + (nearAt(Math.hypot(at.x, at.y, at.z)) > 0 ? 0 : 1));
      }
    }
    const own = clouds.filter(holdsGoal);
    if (thread.looks() === 0 && own.length > 0 && own.every((c) => isReady(c, 0, now) && isReady(c, 1, now))) {
      let bare: Cloud | null = null;
      for (const c of clouds) if (c.view.here && c.ahead && c.off > ROUND && c.cells > SPECK && c.cells < SMALL && (c.view.shown === null || backOf(c, c.view.shown.a)) && !c.view.asked && (bare === null || c.cells > bare.cells)) bare = c;
      if (bare !== null) lookAt(bare.view, false, thread, now, 0);
    }
    return;
  }
  // (The sky round you, where there is none, or only another place's, before all else, and not behind what was asked for already.)
  const none = round.shown === null || round.out > OUT.rough * 3 || round.members.some((c) => holdsGoal(c) && round.shown?.a.names.includes(c.stood.name) !== true);
  // (The air of the cloud you stand in, or will at your star: right after the first rough sky, so the good one is made open at once; a piece at a time, and while you turn as well; and anew when it is `OLD`.)
  if (OPENED && MET.inside && thread.looks() < ASKED && (round.shown !== null || (!round.here && homeReady(now) !== null))) {
    const c = clouds.find((q) => q.view.here && !q.airs && q.stood.making.kind === 'birth' && (q.off < 1 || (holdsGoal(q) && (held?.nears === true || q.off < FAR_OFF.from))) && q.side >= INSIDE && (q.air === null || q.air.word !== airWord(q, now) || (q.stood.changes && thread.looks() === 0 && Math.abs(q.air.tick - now.tick) > OLD)));
    if (c !== undefined) askAir(c, thread, now);
  }
  // (The good one after a rough one as early: it is made a piece at a time, so it keeps nothing else waiting.)
  const airing = MET.inside && (round.members[round.members.length - 1]?.airs ?? false);
  const coarse = !airing && round.shown !== null && round.waits === null && round.swapped >= 1 && round.drift < 2 && round.shown.a.dots < dotsFor(round, true, now, false) * 0.6;
  if (!all && round.here && (none || (coarse && (!now.turning || MET.inside))) && !round.asked && thread.looks() <= ASKED && round.members.some((c) => stillIn(c, round.took))) lookAt(round, true, thread, now, 0);
  // (The two kept ready: a quick one of each first, then from the finest block; for the clouds you head for before all else, for the others at rest and while nothing else is asked.)
  const lacks = (c: Cloud): number => (c.view.asked || !c.view.here ? -1 : [0, 1].find((n) => (c.off > FROM[n] || round.members.includes(c)) && (!isReady(c, n, now, OLD) || (c.side >= FINEST && (c.view.ready[n] as Shot).fine < FINEST))) ?? -1);
  for (const { view } of left) if (thread.looks() < ASKED && !isReady(view.members[0], 0, now) && !view.asked && view.waits === null) lookAt(view, false, thread, now, NEAR);
  // (But the sky round you, where there is none yet, before those.)
  if (!now.turning && !(round.here && none)) for (const c of held?.firsts ?? []) if (thread.looks() < ASKED && lacks(c) >= 0) lookAt(c.view, false, thread, now, NEAR + lacks(c));
  // (And the sky round your star: a rough one, made a piece at a time so it keeps no other waiting; then, with nothing else to do, a good one.)
  if (held !== null && !round.here && !now.turning && held.firsts.some(holdsGoal)) for (const home of [held.before, held.home]) {
    if (home.asked || home.members.length === 0) continue;
    const ready = homeReady(now, false, home);
    if (ready === null ? thread.looks() <= ASKED : thread.looks() === 0 && now.now >= restTill && (ready.dots < dotsFor(home, true, now, false) * 0.5 || ready.word !== wordOf(home, now))) lookAt(home, true, thread, now, 0);
  }
  // (Resting by the star itself: the one before it, for the way out.)
  if (held !== null && round.here && !now.turning && thread.looks() === 0 && now.now >= restTill && !round.asked && round.risen >= 1 && round.swapped >= 1 && round.out < OUT.round && !held.before.asked && held.before.members.length > 0 && round.members.some(holdsGoal) && homeReady(now, false, held.before) === null) lookAt(held.before, true, thread, now, 0);
  if (!now.turning && thread.looks() === 0 && now.now >= restTill && !round.here && stagesFor(goes, clouds, thread, now)) return;
  if (!now.turning && thread.looks() === 0 && now.now >= restTill && (!round.here || (round.shown !== null && round.risen >= 1 && round.drift < 2))) {
    const c = [...round.members, ...(held?.few ?? [])].find((q) => (q.view.shown !== null || round.members.includes(q)) && lacks(q) >= 0);
    if (c !== undefined) lookAt(c.view, false, thread, now, NEAR + lacks(c));
  }
  while (thread.ready() && thread.looks() < ASKED) {
    let best: View | null = null;
    let [most, why, need] = [0, 0, 0];
    const weigh = (v: View, cells: number): void => {
      if (v.asked || v.waits !== null || !v.here || cells <= SPECK) return;
      const [needs, for_] = needOf(v, v === round, now);
      if (needs * cells > most) [best, most, why, need] = [v, needs * cells, for_, needs];
    };
    for (const c of clouds) if (c.off >= LEAVE && (!holds(round, c.stood.name) || c.off >= ROUND)) weigh(c.view, c.cells * wanted(c));
    if (!all) weigh(round, now.camera.focal * 1.2);
    if (best === null) return;
    if (need < AT_ONCE && (thread.looks() > 0 || now.now < restTill)) return;
    lookAt(best, best === round, thread, now, why);
  }
}
/** How fast you are going out of a cloud, in its own sizes a second. */
function outward(c: Cloud): number {
  const { x, y, z } = held?.speed ?? { x: 0, y: 0, z: 0 };
  return Math.max(0, (c.e.x * x + c.e.y * y + c.e.z * z) / Math.max(1e-6, c.off * c.stood.size));
}
/** Where you will be when a look at a cloud has come (its own places); coming to it never nearer than `LEAD`: from there on it is seen from within. */
function ahead(c: Cloud, took: number): { x: number; y: number; z: number } {
  const { e, off, stood } = c;
  if (held === null) return e;
  const { speed } = held;
  // (Going off, from where you will be by then and some way on: seen from close by, its near side covers half of it, and that picture up behind you made the cloud smaller and its hollows gone.)
  if (outward(c) > 0) {
    const on = Math.min(1.2, took * 2) / stood.size;
    return { x: e.x + speed.x * on, y: e.y + speed.y * on, z: e.z + speed.z * on };
  }
  const go = Math.min(took, (0.6 * (off - LEAD) * stood.size) / Math.max(1e-6, Math.hypot(speed.x, speed.y, speed.z))) / stood.size;
  return { x: e.x + speed.x * go, y: e.y + speed.y * go, z: e.z + speed.z * go };
}
/** The finest block; and whether you will be in a cloud within `SOON` seconds, the way you go: then it is made at once. */
const FINEST = SIDES[SIDES.length - 1].side;
const SOON = 5;
function heading({ e, off, stood }: Cloud): boolean {
  if (held === null || off < 1) return held !== null;
  const { x, y, z } = held.speed;
  const fast = Math.hypot(x, y, z);
  if (fast < 1e-3) return false;
  const along = -(e.x * x + e.y * y + e.z * z) / fast;
  const miss = off * off - along * along;
  return along > 0 && miss < 1 && ((along - Math.sqrt(1 - miss)) * stood.size) / fast < SOON;
}
const wants = (c: Cloud, less: Less): number => Math.min(less.side, heading(c) || held?.few.includes(c) === true ? FINEST : sideFor(c.cells));
/** Whether you go by a cloud so fast (its sizes a second) that a fine picture of it would be old before it came: a rough one now. */
const HURRY = 0.25;
const hurry = ({ stood }: Cloud): boolean => held !== null && Math.hypot(held.speed.x, held.speed.y, held.speed.z) > HURRY * stood.size;
/** How much one is wanted before the others (`BEHIND`, `ASKEW`). */
function wanted(c: Cloud): number {
  const { e } = c;
  const straight = Math.max(0, -(e.x * e.fx + e.y * e.fy + e.z * e.fz) / Math.max(1e-6, c.off));
  return (outward(c) > 0 ? BEHIND : 1) * (ASKEW + (1 - ASKEW) * straight ** 8);
}
const nearestOf = (v: View): Cloud => v.members[v.members.length - 1];
/** The first sky round you is wanted once you are in a cloud, and from without half of it is the empty sky: so how long (seconds) till you are `DEEP` in it, as you go now (0: you are, or stand still, or go by). */
const DEEP = 0.7;
/** Another cloud no farther than this (its own sizes), that you will be deep in within so many seconds, is looked at with the one you come into. */
const NEXT_TO = 2.6;
const TOGETHER = 1.6;
function inside({ e, off, stood }: Cloud, fast: number): number {
  if (held === null || off <= DEEP || fast < 1e-3) return 0;
  const { x, y, z } = held.speed;
  const along = -(e.x * x + e.y * y + e.z * z) / fast;
  if (along <= 0) return 0;
  const past = Math.max(0, off * off - along * along);
  return ((along - Math.sqrt(Math.max(0, DEEP * DEEP - past))) * stood.size) / fast;
}
/** Whether you stand in one of the clouds round you. */
const standsIn = (round: View): boolean => round.members.some((c) => c.off < OUTER);
/** Whether you will still be in a cloud or by it when a look has come. (You slow down as you come to a star: half as far as you would go now.) */
function stillIn({ e, stood }: Cloud, took: number): boolean {
  const { x, y, z } = held?.speed ?? { x: 0, y: 0, z: 0 };
  const go = took / 2 / stood.size;
  return Math.hypot(e.x + x * go, e.y + y * go, e.z + z * go) < ROUND;
}
const sideFor = (cells: number): number => (SIDES.find((s) => cells <= s.to) ?? SIDES[SIDES.length - 1]).side;
/** The block a look may use now: the finest made, or a first one made on the spot; and never back to a coarser one (each size has a little of an outline of its own: `Temp/NEBULA-LOOK/sizes.cjs`). */
const sideNow = (c: Cloud, all: boolean): number => (c.side > sideFor(c.cells) ? c.side : Math.min(Math.max(c.side, all ? INSIDE : FIRST), sideFor(c.cells)));
/** The lamps lent to a cloud at a tick, for a look at it. */
const guestsOf = ({ stood }: Cloud, tick: number): { guests?: readonly Lamp[] } => (stood.guestsAt === undefined ? {} : { guests: stood.guestsAt(tick / TICKS) });
const blockOf = (c: Cloud, side: number): Block => ({ name: `${c.stood.name} ${c.stood.made}`, side, making: c.stood.making });
const wordOf = (v: View, now: Now): string => `${now.inks}${MET.near ? '|near' : ''}${MET.inside ? '|inside' : ''}${MET.dark ? '|dark' : ''}|${v.members.map(({ stood }) => `${stood.name} ${stood.made} ${stood.on.map(Number).join('')}${stood.guests ?? ''}`).join('|')}${v.members[0]?.view !== v && opensIn(v, now) !== null ? `|open ${opensIn(v, now)?.air?.word}` : ''}`;
/** Whether the page looks through the gas right about you itself (`Shot.open`). NOT ANY MORE (2026-12-26): that was for haze. With a tenth of the thin gas what is near is threads, and a block of 96 places has none: a tenth of the cloud on it was 22% other than the truth, and the same sky kept whole 20%. */
const OPENED = false as boolean;
/** What a cloud's air is right by; and the cloud whose gas right round you the page can look through itself: the nearest, once its air is there. */
const airWord = (c: Cloud, now: Now): string => `${now.inks} ${c.stood.made} ${c.stood.on.map(Number).join('')}${c.stood.guests ?? ''}`;
function opensIn(v: View, now: Now): Cloud | null {
  const c = v.members[v.members.length - 1];
  // (One of its suns is born or gone, or it is made anew with one more: its air as it was goes on till the new one has come.)
  return OPENED && MET.inside && c !== undefined && c.stood.making.kind === 'birth' && c.air !== null && c.air.word.startsWith(`${now.inks} `) ? c : null;
}
const fineOf = (v: View, all: boolean): number => v.members.reduce((sum, c) => sum + sideNow(c, all), 0);

/**
 * A DEAD SUN'S LIGHT FALLS TO A HUNDREDTH IN SOME 26 TICKS, and a look takes its time: a picture made ready was four times too bright when you came. So a look at clouds in which nothing else changes tells of a later hour too, one of these many ticks on: the farthest till which the lamp only
 * falls or only rises (it goes from the one light to the other as the lamp does, `partLent`). With less than `BEFORE` ticks of that left the next is asked for.
 */
const SPANS = [8, 4, 2] as const;
const BEFORE = 3;
/** So much stronger, at the most, may the lamp be by then (its hard light reaches farther then, and that a look has to see); and as good as none. */
const STRONGER = 2;
const NO_LAMP = 0.01;
/** How many ticks on, and how strong the guests of each cloud are by then, as a share of now's; null: a look of one hour. */
function laterFor(members: readonly Cloud[], tick: number): { ticks: number; times: (number | undefined)[] } | null {
  const lit = members.filter((c) => c.stood.changes);
  if (lit.length === 0 || lit.some((c) => c.stood.making.kind !== 'dark' || c.stood.guestsAt === undefined)) return null;
  const at = (c: Cloud, on: number): number => (c.stood.guestsAt?.((tick + on) / TICKS) ?? []).reduce((sum, g) => sum + g.power, 0);
  const goes = (c: Cloud, ticks: number): boolean => {
    const [a, half, b] = [at(c, 0), at(c, ticks / 2), at(c, ticks)];
    return Math.max(a, half, b) < NO_LAMP || (a >= NO_LAMP && b <= STRONGER * a && (half - a) * (b - half) >= 0);
  };
  const ticks = SPANS.find((n) => lit.every((c) => goes(c, n)));
  return ticks === undefined ? null : { ticks, times: members.map((c) => (lit.includes(c) ? Math.min(STRONGER, at(c, ticks) / Math.max(1e-6, at(c, 0))) : undefined)) };
}
/** NEXT: the next tick's picture. Others: one of now. */
const NEXT = 1;
function needOf(v: View, round: boolean, now: Now): [number, number] {
  const p = v.shown;
  const ahead = round || v.members[0].ahead;
  // (As you fly from star to star the largest comes first and the helper rests between: at work it slows every picture of the flight.)
  // (One behind you so long that its picture was let go is not asked for till you turn: it would be let go again at once, over and over.)
  // (Nor is the sky round you in a cloud you will be through before it comes.)
  if (p === null && round && !v.members.some((q) => stillIn(q, v.took))) return [0, 0];
  if (p === null) return [ahead ? (round ? 300 : now.flies ? 39 : 1e5) : now.now - v.seenAt > FORGET ? 0 : 1, 0];
  if (!ahead) return [0, 0];
  const { a } = p;
  if (a.word !== wordOf(v, now)) return [60, 0];
  // (Come so near that what was a few dots is a blur across the screen: a rough one at once, however you fly.)
  // (Or so much nearer or farther than it was seen from that its near side and its far side no longer lie as they did.)
  if (!round && (a.dots < dotsFor(v, false, now, true) * 0.5 || (a.fine < v.members[0].side && heading(v.members[0])) || bent(v.members[0], a))) return [AT_ONCE + 2, 0];
  // (While you fly it is stretched to where the cloud is, and a new one waits its turn; the moment you slow down it comes at once.)
  if (v.out > OUT.rough) return [(v.drift > OUT.rough || now.flies) && !(round && v.out > OUT.rough * 3) ? 35 : 60, 0];
  // (From within: a part you have turned to that was only roughly looked at. While you still turn it can wait: it would be behind you again.)
  if (a.round && a.tiles.some((t) => t.w < a.dots * 0.6 && facing(t, now))) return [now.turning ? 22 : 40, 0];
  // (Its first air is on its way: the good one is made once that has come, and open.)
  if (round && MET.inside && nearestOf(v).airs && nearestOf(v).air === null) return [0, 0];
  // (You have come to rest, and it is still the rough one made as you flew: a good one now.)
  if (v.swapped >= 1 && v.drift < 2 && a.dots < dotsFor(v, round, now, false) * 0.6) return [45, 0];
  // (Paused between two ticks it never gets to the second, and with motion off it waits long for it: then the place and the fineness are seen to as ever.)
  // (One that turns into its own later light is looked at by itself all the same: it is a picture of one hour, and a new one takes its place as ever.)
  const lasts = a.later !== undefined && a.later.tick > now.tick && now.pace >= 0 ? a.later : null;
  const midway = p.b !== null && p.b !== a.later;
  // (Between one tick and the next, so the two of a pair are always seen from one place and are looked up as one.)
  if ((midway && !now.still && Math.abs(now.pace) > 0.02) || v.swapped < 1) return [0, 0];
  if (v.out > (a.round ? OUT.round : OUT.fine)) return [30, 0];
  if (fineOf(v, round) > a.fine || (v.drift < 2 && a.dots < dotsFor(v, round, now, false) * 0.8)) return [25, 0];
  // The next tick, before it is wanted: so far ahead as a look takes to come.
  if (lasts !== null && (lasts.later !== undefined || lasts.tick - now.tick > BEFORE)) return [0, 0];
  if (!midway && !now.less.still && v.members.some((c) => c.stood.changes) && (Math.abs(now.tick - a.tick) > 0.35 || Math.abs(now.pace) > 0.02)) return [20, NEXT];
  return [0, 0];
}
/** A rough sky round you, that has to come soon, has so much of the dots each way of a fine one; and behind you next to none. */
const ROUGH = 0.42;
/** ...and one met as haze so much less: it is laid soft, and takes no long steps (they missed thin clouds the good one has), so it is there as soon. */
const FEWER = 0.845;
const fewer = (): number => (anyMet() ? FEWER : 1);
/** The one round your star, made before you are there: as fine all round, for nobody knows which way you will look there. (Fine where you looked as it was asked, its finest part and its coarsest met on the screen in straight seams.) The rough one, and the good one: about as many dots in all as one that is fine only where you look. */
const ALL_ROUND = { rough: 0.25, good: 0.56 };
/** Whether any of a tile round you is on the screen. */
function facing(t: Frame, now: Now): boolean {
  const [a, b] = [t.left + t.wide / 2, t.low + t.high / 2];
  return seenWay(t.nx + t.rx * a + t.ux * b, t.ny + t.ry * a + t.uy * b, t.nz + t.rz * a + t.uz * b, now);
}
function seenWay(x: number, y: number, z: number, { camera: c, wide, high }: Now, more = 0): boolean {
  const ahead = x * c.fx + y * c.fy + z * c.fz;
  const right = Math.abs(x * c.rx + y * c.ry + z * c.rz);
  const up = Math.abs(x * c.ux + y * c.uy + z * c.uz);
  return Math.atan2(right, ahead) < wide + TILE_REACH * 0.8 + more && Math.atan2(up, Math.hypot(ahead, right)) < high + TILE_REACH * 0.8 + more;
}
/** Whether a cloud is a landscape before one who is so far off its middle (its own sizes). */
const isBefore = (c: Cloud, off: number): boolean => MET.near && c.stood.making.kind === 'birth' && nearAt(off) > 0;
/** Dots across a tile, for a fine picture of it from here. */
function dotsFor(v: View, round: boolean, { camera: { focal }, less }: Now, rough: boolean): number {
  const c = v.members[0];
  if (round) return Math.max(6, Math.round(Math.min(MOST.within, focal * 0.54) * (rough ? ROUGH * fewer() : 1) * less.dots));
  const all = (2 * BALL * focal) / Math.sqrt(Math.max(1.1, c.off) ** 2 - BALL * BALL);
  return Math.max(6, Math.round((rough ? Math.min(180, all * 0.6) : Math.min(v.drift < 2 && isBefore(c, c.off) ? MOST.before : MOST.outside, all)) * less.dots));
}
/** How long you coast once the wheel is still (seconds). */
const COASTS = 0.12;
function lookAt(v: View, all: boolean, thread: Helper, now: Now, why: number): void {
  const c = v.members[0];
  const { camera } = now;
  // (The next tick is looked at from where this one was, in the very same frames.)
  // (Finer than may be asked for now, and it is made anew, as fine as may be.)
  const like = why === NEXT && v.shown !== null && (now.less.dots === 1 || v.shown.a.dots <= dotsFor(v, v.shown.a.round, now, false) * 1.5) ? v.shown.a : null;
  const round = like?.round ?? all;
  const least = v.members.reduce((m, q) => Math.min(m, q.stood.size), Infinity);
  // (The sky round you is looked at from where you will be when it comes.)
  const speed = held?.speed ?? { x: 0, y: 0, z: 0 };
  const fast = Math.hypot(speed.x, speed.y, speed.z);
  // (Come to rest you go no farther than you still coast: by the speed of the last turn of the wheel you were in the cloud already, and stood at its skin in a picture from half a cloud farther in, bent back, till 2026-12-25.)
  const go = rolling(now) ? Math.min(Math.max(v.took, all ? inside(nearestOf(v), fast) : 0), (0.8 * least) / Math.max(1e-6, fast)) : Math.min(v.took, COASTS);
  // (On your way to a star in one of them: from that star, for there you will stand, however long it takes. Seen from the cloud's edge, it was another place's sky you stood in till a new one came.)
  const home = held !== null && (v === held.home || v === held.before);
  const end = all && held !== null && (home || (held.nears && rolling(now))) && v.members.some(holdsGoal) && held.goal !== null ? (v === held.home ? held.goal : beforeStar(v, held.goal, camera, least)) : null;
  const soon = end ?? { x: camera.x + speed.x * go, y: camera.y + speed.y * go, z: camera.z + speed.z * go };
  const kept = why >= NEAR ? why - NEAR : -1;
  const lead = kept >= 0 ? onLine(c, FROM[kept]) : c.off < LEAD ? onLine(c, FROM[0]) : ahead(c, v.took);
  const { x, y, z } = like ?? (all ? soon : lead);
  // A rough one where it must come at once: the first, and as you fly by, and one you are in till the sky round you has it.
  // (The way out, made ready while you rest in a cloud, is a good one.)
  // (Nor is one hurried by whose picture is hardly out of place: far out the view goes round quickly, and each small cloud's was made rough, found too rough, and made rough again, two or three a second for good. The helper never rested, and what it holds never came back.)
  const rough = home ? homeReady(now, false, v) === null : kept >= 0 || (!all && c.off < LEAVE && (held?.round.drift ?? 0) < 2) ? false : v.shown === null ? all || c.cells > 20 : v.drift > OUT.rough || v.out > OUT.rough || (!all && (round || (hurry(c) && !(anyMet() && v.out < OUT.fine))));
  // (At a whole tick: looks within one share one lighting of the block, and that is a third of the helper's work.)
  let tick = Math.round(now.tick);
  if (like !== null) {
    // (A slow machine: as many ticks on as it takes to be made in time: 2, 4 or 8, and to one that number goes into, so it meets the quicker ones there.)
    const ahead = 2 ** Math.max(0, Math.min(3, Math.ceil(Math.log2(Math.max(1e-3, Math.abs(now.pace) * v.took * (1 + REST))))));
    const first = now.pace < 0 ? (Math.ceil(tick / ahead) - 1) * ahead : (Math.floor(tick / ahead) + 1) * ahead;
    tick = now.still ? like.tick + (now.pace < 0 ? -4 : 4) : first === like.tick ? first + Math.sign(now.pace || 1) : first;
    // (One whose later light is up still: from there on.)
    if (like.later !== undefined && like.later.tick > now.tick && now.pace >= 0) tick = like.later.tick;
  }
  const then = now.still || now.pace < 0 ? null : laterFor(v.members, tick);
  const dots = kept >= 0 ? Math.round(((2 * BALL * camera.focal) / Math.sqrt(HOLDS[kept] ** 2 - BALL * BALL)) * ENOUGH * (c.side < FINEST ? QUICK : 1) * now.less.dots) : like?.dots ?? (end !== null ? Math.round(dotsFor(v, true, now, false) * (rough ? ALL_ROUND.rough * fewer() : ALL_ROUND.good)) : dotsFor(v, all, now, rough));
  // (A rough one, that has to come soon, is whole only where you look, half as fine round about: on a small machine it is a second's work, and four with all of it whole.)
  // (Looked at from a place before you, what is at the edge of your screen now lies farther round from there: more of the sky is wanted fine, or it ends at a straight edge.)
  const inTime = all ? Math.min(0.7, (1.5 * Math.hypot(x - camera.x, y - camera.y, z - camera.z)) / least) : 0;
  const frames: readonly Frame[] = like?.frames ?? (round ? within((dx, dy, dz) => (end !== null || seenWay(dx, dy, dz, now, rough ? 0 : inTime) ? dots : Math.max(6, Math.round(dots * (!rough ? 0.25 : seenWay(dx, dy, dz, now, inTime) ? 0.5 : 0.15))))) : [outside(x, y, z, dots)]);
  // (The one round your star of the blocks you will stand among, however few dots the clouds are from here: from coarser ones it was another cloud's inside.)
  const sideOf = (m: Cloud): number => (kept >= 0 ? Math.max(FIRST, m.side) : home ? Math.max(INSIDE, m.side) : sideNow(m, all));
  const nearest = v.members[v.members.length - 1];
  const shot: Shot = { tiles: [], frames, x, y, z, tick, fine: v.members.reduce((sum, m) => sum + sideOf(m), 0), dots, word: wordOf(v, now), names: v.members.map((m) => m.stood.name), round, near: nearest.stood.name, off: like?.off ?? (end !== null ? Math.hypot(x - nearest.stood.x, y - nearest.stood.y, z - nearest.stood.z) / nearest.stood.size : all ? nearest.off : Math.hypot(x, y, z)), inside: 0, open: null };
  const airy = round ? opensIn(v, now) : null;
  const had = v.members.map((m) => ({ m, side: m.side }));
  const parts = v.members.map((m, n) => {
    const side = sideOf(m);
    m.side = Math.max(m.side, side);
    // (Where the camera is in its block; from the place the last was looked at from, for the next tick.)
    const [dx, dy, dz] = all ? [(x - camera.x) / m.stood.size, (y - camera.y) / m.stood.size, (z - camera.z) / m.stood.size] : [x - m.e.x, y - m.e.y, z - m.e.z];
    return { block: blockOf(m, side), age: m.stood.ageAt(tick / TICKS), on: [...m.stood.on], ...guestsOf(m, tick), ...(then?.times[n] === undefined ? {} : { later: then.times[n] }), x: m.e.x + dx, y: m.e.y + dy, z: m.e.z + dz, size: all ? m.stood.size : 1 };
  });
  const heart = parts[parts.length - 1];
  const deepIn = Math.hypot(heart.x, heart.y, heart.z);
  if (round && goesIn(nearest)) shot.inside = insideAt(deepIn);
  if (airy !== null && airy.air !== null && shot.inside > 0) shot.open = { name: airy.stood.name, air: airy.air.air, x: heart.x, y: heart.y, z: heart.z, much: shot.inside };
  v.asked = true;
  // (Every sky round you asked for at rest, the first rough one as you arrive too: that one alone held the helper for the first half of a roll.)
  // (And so is the finest of a cloud before you: twice the work of any other, and one of it is up already.)
  const patient = !rolling(now) && (round || (kept < 0 && (dots > MOST.outside || (goesIn(c) && dots >= MOST.outside * 0.8))));
  // (And one of a cloud you go into: it is seconds of work, what was made ahead stands before it, and the picture of where one stands waited behind it.)
  const mine = held;
  const from = now.now;
  // (Long steps only for the rough one: in a fine one they missed thin veils of dust at one dot and caught them at the next, and smooth smoke broke into dark crumbs.)
  thread.look({ parts, frames: [...frames], inks: { eye: now.eye, ground: now.ground, expose: now.expose }, long: round && rough && !anyMet() ? 1.4 : 1, patient, ...(anyMet() ? { gives: !patient, law: { ...MET, cell: 1 / camera.focal, open: shot.open === null ? undefined : parts.length - 1 }, deep: !round && isBefore(c, Math.hypot(x, y, z)) } : {}) }, (tiles) => {
    v.asked = false;
    if (tiles === null) {
      // (Dropped, maybe before its blocks were made: said to be there, they would be made on the spot in the roll.)
      for (const { m, side } of had) m.side = side;
      return;
    }
    NEBULAE_SEEN.looks += 1;
    if (held !== null && held === mine) {
      const long = Math.max(0, Math.min(6, held.at - from));
      restTill = held.at + long * (held.flies ? REST_FLYING : REST);
      // (How long one takes that is made with patience says nothing of how soon one comes that is wanted now.)
      if (!patient) v.took += (long - v.took) * 0.5;
    }
    shot.tiles = tiles.map((t) => new Piece(t));
    if (then !== null && tiles.every((t) => t.later !== undefined)) shot.later = { ...shot, asked: tick, tick: tick + then.ticks, tiles: tiles.map((t) => new Piece({ ...t, ...t.later })) };
    // (What goes on from the later light that is up now: hung on to it.)
    const up = v.shown?.a.later;
    if (why === NEXT && up !== undefined && up.tick === shot.tick && up.frames === frames) return void (shot.later === undefined ? undefined : (up.later = shot.later));
    if (kept >= 0) return void (v.ready[kept] = shot);
    if (mine !== null && (v === mine.home || v === mine.before)) return void (v.shown = { a: shot, b: null, part: 0, turned: 0 });
    if (why === NEXT && v.shown !== null && v.shown.b === null && v.shown.a.tick !== shot.tick && v.shown.a.frames === frames) Object.assign(v.shown, { b: shot, part: 0, turned: 0 });
    else newer(v, shot);
  });
}
/** Asks for all of a cloud's gas as the page looks through it from within. */
function askAir(c: Cloud, thread: Helper, now: Now): void {
  const [word, tick] = [airWord(c, now), Math.round(now.tick)];
  c.airs = true;
  thread.look({ parts: [{ block: blockOf(c, c.side), age: c.stood.ageAt(tick / TICKS), on: [...c.stood.on], ...guestsOf(c, tick), x: 0, y: 0, z: 0 }], frames: [], inks: { eye: now.eye, ground: now.ground, expose: now.expose }, long: 1, patient: true, air: true }, (tiles) => {
    c.airs = false;
    if (tiles === null || tiles.length === 0) return;
    c.air = { air: airOf(tiles[0], c), tick, word };
  });
}
/** How often those sums were done before they are needed (`air.ts` `warmed`). */
let warms = 0;
/** Till when the helper rests. */
let restTill = 0;
/** Which pictures of a cloud made ahead there are, and how much of it they show (the tools read it). */
let stagesSeen = 0;
export const stagesNow = (name: string): string => {
  const c = held?.clouds.get(name);
  return c === undefined ? '' : `${c.stages.map((s) => `${s.dots}@${s.off.toFixed(2)}${s.fire === null ? '' : `+${s.fire.many}`}`).join(' ')} of ${stagesSeen.toFixed(2)}`;
};
/** ...and which of them stands: the one, the one taking its place and how far, how much of the cloud they show, how worn the one is here, and whether the cloud was looked through softly. */
export const STANDS_NOW = (name: string): string => {
  const c = held?.clouds.get(name);
  if (c === undefined) return '';
  const { on, to, much, share } = c.stands;
  const say = (s: Stage | null): string => (s === null ? '-' : `${s.quick ? 'quick ' : ''}${s.off.toFixed(2)} worn ${wornAt(s, c.e.x, c.e.y, c.e.z).toFixed(2)} aside ${Math.acos(Math.max(-1, Math.min(1, s.fx * c.e.fx + s.fy * c.e.fy + s.fz * c.e.fz))).toFixed(2)}`);
  return `[${say(on)}${to === null ? '' : ` > ${say(to)} ${much.toFixed(2)}`}] ${share.toFixed(2)}${c.laid.soft ? ' soft' : ''}${c.settled > 0 ? ` settled ${c.settled.toFixed(2)}` : ''}${held !== null && held.round.shown !== null ? ` round ${held.round.risen.toFixed(2)}` : ''} own ${c.view.shown === null ? '-' : c.view.risen.toFixed(2)}`;
};
/** What is up now, in a word (the clocks and the checks read it). */
export const upNow = (): string => (held === null ? '' : [...held.clouds.values()].filter((c) => c.view.risen > 0 && c.view.shown !== null).map((c) => `I ${c.stood.name.slice(-3)} ${c.view.risen.toFixed(2)} of ${(held?.tick ?? 0).toFixed(1)} ${pairWord(c.view)}`).concat(held.round.shown === null ? [] : [`O ${held.round.risen.toFixed(2)} ${pairWord(held.round)}`]).join('; '));
const pairWord = (v: View): string => `${v.shown?.a.tick}${v.shown?.b == null ? '' : `>${v.shown.b.tick} ${v.shown.part.toFixed(2)}`}${v.old === null ? '' : ` over ${v.old.a.tick} ${v.swapped.toFixed(2)}`}`;
