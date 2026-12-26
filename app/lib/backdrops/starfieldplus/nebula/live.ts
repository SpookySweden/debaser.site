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
import { BALL, boxOf, type Box, crossOver, hiddenAt, hidesAt, lay, outside, Piece, putSheet, Stand, shownAt, TILE_REACH, turnInto, turnSlowly, within, type From, type Frame, type Laid, type Tile } from './kept';
import type { Making } from './makers';
import { lentBy, OWN, paleAt, strengthOf } from './march';
import type { Lamp } from './volume';

/** THE SWITCH: star-birth and dark clouds in place of the galaxy's old coloured gas. (ON: Luke, 2026-12-24: "the nebula may go live, the pictures sent yesterday were great". Off again: `false` here, and the line for `0.3/burning/gulf/still` back in `Temp/omega-laws/known.cjs`.) */
export const NEBULAE = { on: true as boolean };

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
/** INTO A CLOUD LIT BY A DEAD SUN AND OUT OF IT IT GOES BY WHERE YOU ARE, and not by the clock: each turn of the wheel hands over its share of the dots, from the star's own sky to the one before it (all of it by where you are between the two), and from that to the cloud's own picture from outside (`EDGE`: of its sizes from its middle; or `ROUND_STAR`, from your star, whichever leaves you more of it: a star may stand near the edge; but none of it outside its `RIM`). By the clock each was another sky within one turn, and the glow another patch (the coordinator, 2026-12-25). */
export const EDGE = { from: 0.72, to: 1.1 };
/** ...and longer where a turn of the wheel takes you farther: so much of how far you are from your star (each turn is a share of that). Going out right through the cloud one turn is a quarter of it, and it was all in one. */
const TURNS = 0.6;
export const ROUND_STAR = { from: 0.18, to: 0.58 };
/** ...and none of its picture from outside nearer to the star than this, where the star's two skies share the dots: three in one picture were three milliseconds more. */
const ALONE = 0.24;
export const RIM = { from: 1.02, to: 1.16 };
/** The most dots across a tile. */
const MOST = { outside: 480, within: 150 };
/** How far out of place (cells) a picture may be before one from here is asked for; and so far that a rough one now is better than a fine one later. */
const OUT = { fine: 1.4, round: 4, rough: 9 };
/** Asked and not answered, at the most, of what can't wait: one being looked at, one to go on with. */
const ASKED = 2;
/** What can wait (a finer one, the next tick) waits so many times as long as the last look took: a small machine draws its own pictures more slowly while its helper is at work, so the helper rests more than it works; and as you fly, when a picture costs the most, longer. */
const REST = 3;
const REST_FLYING = 6;
/** A need from here on can't wait. */
const AT_ONCE = 40;
/** While the sky stands still (moves by less than `still` cells a picture) its rows are gone over in four turns; by less than `moved` in three, up to `more` in two, and past that every other row stands for two. */
const ROWS = { still: 0.05, moved: 0.5, more: 1.4 };
/** Cells a picture from which on a change of the dots is not seen for the movement. */
const HIDES = 6;
/** Its dots may be laid where they were so many pictures ago that nothing has moved by more than this since (cells; `kept.ts` `Net`). */
const LAGS = 0.3;
/** Seconds a cloud out of sight keeps its picture. */
const FORGET = 20;

/** A picture kept: from where, at what tick, how fine, and (`word`) of which clouds with which suns in which inks. */
type Shot = { tiles: Tile[]; /** The frames it is in (the same as another's: the two are looked up as one). */ frames: readonly Frame[]; x: number; y: number; z: number; tick: number; fine: number; dots: number; word: string; names: readonly string[]; round: boolean; /** The nearest cloud in it, and how far off its middle was (its own sizes). */ near: string; off: number; /** THE SAME AT A LATER HOUR (`laterFor`), looked at with it: what it turns into as that comes; and how far its own dots have (`kept.ts` `turnSlowly`: whoever shows it goes on from there). */ later?: Shot; gone?: number; /** (The later one's: the tick of the look it was told by; by that it grows old.) */ asked?: number };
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
};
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
  /** What `shown` comes up over is two skies by one's place between them, and no one of them: the first, and how much of `old` there is over it. */
  under: { one: Pair; much: number } | null;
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
type Held = { /** The last picture was in big dots; and those four rows high. */ coarse: boolean; tall: boolean; /** How many pictures there were, and how far all has moved in them (cells). */ pictures: number; slidAll: number; /** How much of the dots the sky round you may have (`shareOf`). */ share: number; /** How many times the helper had been lost, with all its blocks. */ losses: number; /** THE SKY ROUND YOUR STAR, kept ready while you stand off from its cloud: of the clouds that will be round you there. */ home: View; /** ...and one from a little before it, where a dead sun lights that cloud (`BEFORE_STAR`). */ before: View; /** Whether the helper was told to rest. */ quiet: boolean; /** Whether nothing was laid in the last picture (`gone`). */ bare: boolean; /** Till when you count as rolling (seconds). */ rolls: number; /** How far off your star was in the last picture. */ away: number; /** Whether you are coming nearer to it. */ nears: boolean; /** Your star; the few clouds that matter most; and of those the ones you head for. */ goal: { x: number; y: number; z: number } | null; few: readonly Cloud[]; firsts: readonly Cloud[]; sky: object; clouds: Map<string, Cloud>; round: View; at: number; tick: number; pace: number; /** The clouds as they lie on the screen, whose rows are gone over in turn, `row` next; and the camera at the last picture. */ sheet: Int32Array; wide: number; row: number; /** ...in rounds of so many. */ turns: number; was: From; swing: number; /** Flying from star to star, by the last picture; and the clouds a sun may be behind, as they lie on the screen now. */ flies: boolean; /** How many of its four bands still have the big dots of a flight. */ fines: number; dusty: Dusty[]; /** How far off each cloud was a picture ago; those the sky round you has let go, with the farthest off they have been since; and how fast the camera goes (units a second), evened out. */ offs: Map<string, number>; left: Map<string, number>; speed: { x: number; y: number; z: number } };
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
export const NEBULAE_SEEN = { /** What last became of its helper, and why (nothing: it has done its work); and how much is asked of it. */ why: '', less: 1, clouds: 0, drawn: 0, cells: 0, bytes: 0, looks: 0, waited: 0, within: 0, /** (Whether the sky round you is up.) */ sky: false };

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
const whichNow = (c: Cloud): number => (1 / Math.max(LEAD, c.off) > (1 / FROM[0] + 1 / FROM[1]) / 2 ? 0 : 1);

const newView = (now: number): View => ({ members: [], here: true, shown: null, old: null, waits: null, ready: [null, null], swapped: 1, under: null, risen: 0, asked: false, took: 0.3, out: 0, drift: 0, moved: 0, of: null, gave: 0, seenAt: now });
/** The camera, in the build every eye has (`kept.ts`). */
const HERE = new Stand();
function newCloud(stood: Stood, now: number): Cloud {
  const c: Cloud = { stood, side: 0, e: new Stand(), off: 0, cells: 0, before: 0, ahead: false, view: newView(now) };
  c.view.members.push(c);
  return c;
}
const forget = (v: View): void => void Object.assign(v, { shown: null, old: null, waits: null, ready: [null, null], swapped: 1, under: null, risen: 0 });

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
/** How far you are on the way from where one sky was looked at to where another was, 0 to 1. */
function between(from: Shot, to: Shot, at: Camera): number {
  const [x, y, z] = [to.x - from.x, to.y - from.y, to.z - from.z];
  const long = x * x + y * y + z * z;
  return long <= 0 ? 1 : Math.max(0, Math.min(1, ((at.x - from.x) * x + (at.y - from.y) * y + (at.z - from.z) * z) / long));
}
/** Whether the sky before the star was looked at from your side of it (by the star itself: from the side the wheel takes you out to). */
function onSide(shot: Shot, now: Now): boolean {
  const goal = held?.goal ?? null;
  const size = held?.before.members[0]?.stood.size ?? 0;
  if (goal === null || size <= 0) return true;
  let [x, y, z] = [now.camera.x - goal.x, now.camera.y - goal.y, now.camera.z - goal.z];
  if (Math.hypot(x, y, z) < 0.03 * size) [x, y, z] = [-now.camera.fx, -now.camera.fy, -now.camera.fz];
  const [bx, by, bz] = [shot.x - goal.x, shot.y - goal.y, shot.z - goal.z];
  return x * bx + y * by + z * bz > 0.75 * Math.hypot(x, y, z) * Math.hypot(bx, by, bz);
}
/** Whether you go nearer to your star or farther off, however slowly (a roll's last bit is no roll any more by `rolling`, and a quick turn on the spot is one): so many hundredths of the cloud a second. (Not turning round it: as far off, the glow is as bright, and what is up is right still.) */
function goes(now: Now): boolean {
  if (held === null) return false;
  const { goal, speed } = held;
  if (goal === null) return false;
  const [x, y, z] = [now.camera.x - goal.x, now.camera.y - goal.y, now.camera.z - goal.z];
  return Math.abs(x * speed.x + y * speed.y + z * speed.z) > 0.01 * (held.before.members[0]?.stood.size ?? Infinity) * Math.max(1e-9, Math.hypot(x, y, z));
}
/** BETWEEN A DEAD SUN'S OWN SKY (or the one from where you rested by it) AND THE ONE BEFORE IT: how much of the newer there is, by where you are between the two places, coming and going alike (null: no such going over). So the glow is as bright as it is from there: brightest a little before the star, and calmer at it, where one looks through half the gas and not through all of it. */
function starLeft(v: View, now: Now): number | null {
  const before = held?.before.shown?.a;
  if (held === null || v !== held.round || v.under !== null || v.old === null || v.shown === null || before === undefined || (v.shown.a !== before && v.old.a !== before)) return null;
  const other = v.old.a === before ? v.shown.a : v.old.a;
  // (Gone round the star, that one is on another side than you: each stays as much as it is till a sky from your own place comes.)
  if (!onSide(before, now)) return v.swapped;
  // (From the star itself its sky has next to nothing of the glow, and seen from beside it even less: so there is less of the other than the way alone would have it. By the truth, claim TRUE; from where you rested, just by the way.)
  const { size } = held.before.members[0].stood;
  const from = held.goal === null ? 1 : Math.min(1, Math.hypot(other.x - held.goal.x, other.y - held.goal.y, other.z - held.goal.z) / (0.12 * size));
  const much = between(other, before, now.camera) ** (1.3 - 0.3 * from);
  return v.shown.a === before ? much : 1 - much;
}
/** How much of a cloud lit by a dead sun the sky round you may have where you are, the rest being its own picture's from outside (1: all; every other cloud: all). */
function shareIn(c: Cloud): number {
  if (!litNow(c)) return 1;
  const left = (at: number, { from, to }: { from: number; to: number }): number => Math.max(0, Math.min(1, (to - at) / (to - from)));
  const far = holdsGoal(c) && held !== null ? held.away / c.stood.size : null;
  if (far === null) return left(c.off, EDGE);
  if (far < ALONE && c.off < 1) return 1;
  return Math.min(left(c.off, RIM), Math.max(left(c.off, { from: Math.min(EDGE.from, EDGE.to - TURNS * far), to: EDGE.to }), left(far, ROUND_STAR)));
}
/** Whether the sky round you still shows a lit cloud you have come out of. (With only unlit ones left round you it had all the dots again: it rose once more, that cloud still in it, and lay as a red fog over half the picture to four sizes off; NEBULA LOOK, 2026-12-25.) */
const showsLeft = (round: View): boolean => held !== null && [round.shown, round.old].some((p) => p !== null && p.a.names.some((n) => { const c = held?.clouds.get(n); return c !== undefined && litNow(c) && held?.left.has(n) === true; }));
/** ...and of all those round you together: not before each of them on the screen has its own picture to share it with. (One at your back had none, and held it all up till you were out.) */
const shareOf = (round: View): number => (showsLeft(round) ? 0 : round.members.every((c) => !c.ahead || (c.view.shown !== null && c.view.risen >= 1)) ? round.members.reduce((least, c) => Math.min(least, shareIn(c)), 1) : 1);
/** One picture's worth of time for what a view shows. */
function goOn(v: View, now: Now, dt: number, up: boolean, quick = 1, most = 1): void {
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
  const by = v.old === null ? null : starLeft(v, now);
  // (Gone back all the way to the older of the two: that is what is up.)
  if (by !== null && by <= 0 && goes(now) && v.swapped <= dt / SWAP) Object.assign(v, { shown: v.old, old: null, swapped: 1 });
  // (Between the two at rest both stay, each as much as it is by one's place, till a sky from that very place has come, and that comes up over the both of them. Till 2026-12-26, on trial, it went on to the second of the two meanwhile, which is right in one place only: the glow by the star went out in five seconds and flared up again.)
  else if (by !== null && v.waits !== null && v.old !== null && v.shown !== null) {
    // (One asked for on the way and come late is from another place: seen from here it flared.)
    const { waits } = v;
    const [size, g] = [held?.before.members[0]?.stood.size ?? 0, held?.goal ?? now.camera];
    const far = (p: { x: number; y: number; z: number }, q: { x: number; y: number; z: number }): number => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
    const near = far(waits, now.camera) < 0.15 * size && Math.abs(far(waits, g) - far(now.camera, g)) < 0.03 * size;
    if (!near) v.waits = null;
    else Object.assign(v, { under: { one: v.old, much: v.swapped }, old: v.shown, shown: { a: waits, b: null, part: 0, turned: 0 }, waits: null, swapped: 0 });
  }
  if (v.old !== null && (v.swapped = by === null || v.under !== null ? Math.min(1, v.swapped + (dt / SWAP) * (1 + Math.min(4, v.drift / OUT.rough))) : Math.max(v.swapped - dt / SWAP, Math.min(by, v.swapped + dt / SWAP))) >= 1) {
    v.old = null;
    v.under = null;
    const { waits } = v;
    v.waits = null;
    if (waits !== null) newer(v, waits);
  }
  const goal = up ? most : 0;
  v.risen = v.risen < goal ? Math.min(goal, v.risen + (quick * dt) / RISE) : Math.max(goal, v.risen - (quick * dt) / RISE);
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
  if (c === undefined || c.off >= 1.6 || holdsGoal(c)) return 1;
  const t = c.off / 1.6;
  return 0.08 + 0.92 * t * t * (3 - 2 * t);
};
const paleBy = (c: Cloud | undefined): number => {
  if (c === undefined || c.stood.making.kind !== 'dark') return 1;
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
export const dustStands = (w: number, h: number): Int32Array | null => (held === null || held.bare || held.sheet.length !== w * h ? null : held.sheet);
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
const holds = (v: View, name: string, share = 1): boolean => v.shown !== null && v.risen > 0 && v.risen >= share && v.shown.a.names.includes(name) && (v.old === null || v.old.a.names.includes(name));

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
    held = { coarse: false, tall: false, pictures: 0, slidAll: 0, share: 1, losses: thread.losses(), sky, clouds: new Map(), home: newView(how.now), before: newView(how.now), round: newView(how.now), at: how.now, tick: Number.NaN, pace: 0, sheet: new Int32Array(0), wide: 0, row: 3, turns: 4, was: { ...camera }, swing: 0, flies: false, quiet: false, bare: false, rolls: 0, away: 0, nears: false, goal: null, few: [], firsts: [], fines: 0, dusty: [], offs: new Map(), left: new Map(), speed: { x: 0, y: 0, z: 0 } };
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
  const now: Now = { ...how, less: thread.less(), camera, tick, pace: held.pace, cone: Math.atan(Math.hypot(w, h) / 2 / focal), wide: Math.atan(w / 2 / focal), high: Math.atan(h / 2 / focal), turning: held.swing > ROWS.moved * 0.4, flies: held.flies };
  for (const c of clouds.values()) c.view.here = false;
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
  // (One lit by a dead sun is let go of dot by dot, `shareIn`.)
  for (const [name, c] of clouds) {
    const most = gone.get(name);
    if (most !== undefined) {
      if (c.off < most - BACK_IN || c.view.shown === null) gone.delete(name);
      else gone.set(name, Math.max(most, c.off));
    } else if ((litNow(c) ? shareIn(c) <= 0 : c.off >= TOO) && c.off > (offs.get(name) ?? c.off) + 1e-6 && c.view.shown !== null && c.view.risen >= 1 && round.members.includes(c)) gone.set(name, c.off);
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
  const due = round.members.some((c) => shareIn(c) < 1);
  for (const [name, c] of clouds) {
    const v = c.view;
    if (c.ahead) v.seenAt = how.now;
    // (Its own pictures go once the sky round you has it whole.)
    const mine = v.here && c.cells > SPECK && !(round.members.includes(c) && c.off < LEAVE && !due && holds(round, name));
    // (Or a share of it is due, `shareIn`: under the sky round you, which has it whole still, it is up at once.)
    if (due && v.shown !== null && round.members.includes(c) && holds(round, name)) v.risen = 1;
    // (A dark one that comes to its end while you stand in it goes with the sky round you, and not by way of its own picture from outside: with a dead sun by it that has the light of an hour long gone, and flared up once more.)
    const within_ = !v.here && c.stood.making.kind === 'dark' && round.shown !== null && round.shown.a.names.includes(name);
    if (within_) v.risen = 0;
    goOn(v, now, dt, mine, round.members.includes(c) ? 30 : 1);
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
  const share = (held.share = shareOf(round));
  // (Where the sharing could begin only late, for want of a picture to share with, it catches up in a third of a second and not in one picture: a jump, and every row at once.)
  goOn(round, now, dt, round.here, round.here && share > 0 && share < round.risen ? GOES : share < round.risen || into === undefined ? GOES * leaves : into.view.shown === null || into.view.risen <= 0 ? 1 : 1 + QUICKER * Math.max(0, Math.min(1, (1 - into.off) / 0.3)), share);
  if (!round.here && round.risen <= 0) forget(round);
  if (round.risen <= 0 && showsLeft(round)) forget(round);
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
    if (v === round || !c.ahead || c.before === 0) return v.moved;
    return Math.max(v.moved, c.off < ROUND ? (step / (0.35 * c.stood.size)) * focal : Math.abs(c.cells - c.before));
  };
  const slide = views.reduce((most, v) => Math.max(most, v.shown === null ? 0 : slid(v)), 0);
  // (Where one gives way to another quickly, every row at once: with some rows still the old one's it was drawn in level hairs.)
  const gives = views.some((v) => v.gave > 0.12);
  // (Two skies sharing the dots by a dead sun, and all next to still: six, so both together are no more work than the one.)
  const two = share < 1 || (round.old !== null && (round.under !== null || starLeft(round, now) !== null));
  const wants = swing + slide > ROWS.moved ? 2 : swing + slide > ROWS.still ? 3 : two ? 6 : 4;
  // (A round of rows once begun is gone through to its end, the next begins with its first, and where it now moves quicker all that are left of it are gone over at once: turning just between two of these, some rows had their turn in neither for as long as it lasted, every sixth of them, and stood
  // there as the cloud had long gone by: level stripes far out beside it, 2026-12-24.)
  const begun = held.row + 1 < held.turns;
  const behind = begun && wants < held.turns;
  const whole = gives || held.bare || held.sheet.length !== w * h || held.wide !== w || swing + slide > ROWS.more || dt >= 0.1;
  const turns = begun && !whole ? held.turns : wants;
  const from = begun ? held.row + 1 : 0;
  if (held.sheet.length !== w * h) held.sheet = new Int32Array(w * h);
  Object.assign(held, { wide: w, swing, was: { ...camera }, turns, row: whole || behind ? turns - 1 : from });
  const { sheet } = held;
  const flies = whole && swing + slide > ROWS.more;
  // (One gives way to another as you move: all of it every picture, in big dots: with every other row still as it was a picture ago, there and in how far it had given way, the cloud was combed in level hairs as you left it. Not where the view only turns on its place, by less than half a cell a picture, as it does by itself at a star: there are no hairs to see, and big dots are.)
  // (And once the dots have gone fine they stay so, but for a new roll or a quick move: in the last of a turn of the wheel all this was true once more for one picture, and what stood fine already blinked in big dots; NEBULA LOOK, 2026-12-26.)
  const again = held.coarse || flies || rolling(now) || slide > ROWS.moved || swing > ROWS.moved;
  const big = flies || (again && (slide > ROWS.still || swing > ROWS.moved) && views.some((v) => v.gave > 0));
  const begins = big && !held.coarse;
  held.coarse = big;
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
  held.away = away;
  if (rolls && !rolling(now)) thread.drop();
  if (rolls) held.rolls = how.now + AFTER;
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
  let rows = how.gone === true ? [] : big ? [[0, 2]] : whole ? [[0, 1]] : bands > 0 ? Array.from({ length: bands * 4 }, (_, n) => [(left - 1 - (n >> 2)) * 4 + (n & 3), 16]) : Array.from({ length: held.row - from + 1 }, (_, n) => [from + n, turns]);
  for (const [first, every] of rows) for (let j = first; j < h; j += every) sheet.fill(0, j * w, j * w + w);
  for (const s of new Set([...views, held.home, held.before].flatMap((v) => [v.shown?.a, v.shown?.b, v.old?.a, v.old?.b, ...v.ready]))) for (const t of [...(s?.tiles ?? []), ...(s?.later?.tiles ?? [])]) bytes += t.under.byteLength * 2;
  held.pictures += 1;
  held.slidAll += cut ? 1e3 : swing + slide;
  // (The sky round you in one picture and the clouds' own in the others.)
  const lasting = whole || big ? 1 : Math.min(turns, Math.floor(LAGS / Math.max(1e-6, swing + slide)));
  // (In a cloud lit by a dead sun both skies are up over many turns of the wheel, and two whole ones in a picture were two milliseconds more: so there, as you fly, all in big dots, only every other of the big rows is gone over, and the next is its double, 2026-12-26.)
  // (They begin with the turn of the wheel, where the two skies will share the dots in it, or while all moves so fast that nobody sees it; and once four rows high they stay so till they go fine: where the sharing begins or ends the camera may stand next to still, and there the change was seen by itself.)
  held.tall = big && (held.tall || (begins && ((share > 0 && share < 0.97) || round.members.some((c) => litNow(c) && holdsGoal(c) && away < BEFORE_STAR * 1.2 * c.stood.size) || (share >= 0.97 && !held.nears && round.members.some((c) => litNow(c) && c.off > EDGE.from - 0.06)))) || (two && share > 0 && swing + slide > HIDES));
  const halves = held.tall && how.gone !== true;
  if (halves) rows = [[0, 4]];
  /** One picture laid whole over what is on a sheet. */
  const put = (to: Int32Array, v: View, p: Pair): void => {
    const near = clouds.get(p.a.near);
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
    const how: Laid = { tall: halves, net: lasting < 2 ? undefined : { now: held?.pictures ?? 0, holds: lasting, moved: held?.slidAll ?? 0, lags: LAGS, turn: v === round ? 0 : 1 + (views.indexOf(v) % (lasting - 1)) }, light: thinned(p.a, clouds) * body * thereYet(near) * nightAt(near?.off ?? Infinity, now.night ?? 0), hides: thinned(p.a, clouds, hidesAt) * thereYet(near) * outs * (v === round ? 1 : passedBy(near) * paleBy(near)), scattered: true, ground: now.ground, big: big ? 1 : 0, floor: v === round ? 0 : FAINTEST * (1 - blackThere(near)), full: v === round ? standsIn(round) || (p.a.off < 1 && [...clouds.values()].some((c) => c.off < LEAD && p.a.names.includes(c.stood.name))) : v.members[0].off < 1 };
    for (const [first, every] of rows) cells += layPair(to, w, h, v === round ? HERE : v.members[0].e, p, 0, 256, first, every, how);
  };
  /** `one`, going over into `two` by so much of it: each laid over what is on the sheet now. */
  const over = (to: Int32Array, much: number, one: (to: Int32Array) => void, two: (to: Int32Array) => void, deep: number, box: Box = [0, w, 0, h]): void => {
    if (much >= 1) return two(to);
    if (much <= 0) return one(to);
    const other = spare(deep, w * h);
    for (const [first, every] of rows) for (let j = first; j < box[3]; j += every) if (j >= box[2]) other.set(to.subarray(j * w + box[0], j * w + box[1]), j * w + box[0]);
    one(to);
    two(other);
    // (Evenly, and not slow at its ends: it would be half as quick again in the middle.)
    for (const [first, every] of rows) crossOver(to, other, w, h, much, first, every, now.ground, box, halves);
  };
  const seen = views.filter((v) => v !== round && v.shown !== null && v.risen > 0 && v.members[0].ahead);
  const lone = (to: Int32Array, v: View, deep: number, box = boxOf(w, h, v.members[0].e)): void =>
    over(to, v.risen, () => undefined, (sheet_) => over(sheet_, v.old === null ? 1 : v.swapped, (q) => put(q, v, v.old as Pair), (q) => put(q, v, v.shown as Pair), deep + 1, box), deep, box);
  // THE SKY ROUND YOU AND EACH CLOUD'S OWN PICTURE: no cloud is ever there twice. One the sky round you has is drawn by it, and its own picture only in the sky as it was before that came.
  const names = (p: Pair | null): readonly string[] => p?.a.names ?? [];
  const has = (p: Pair | null, v: View): boolean => names(p).includes(v.members[0].stood.name);
  const { shown: roundNow, old: roundWas } = round;
  const up = roundNow === null ? 0 : round.risen;
  const inRound = seen.filter((v) => up > 0 && (has(roundNow, v) || has(roundWas, v)));
  for (const v of seen) if (!inRound.includes(v)) lone(sheet, v, 0);
  if (up > 0 && roundNow !== null) {
    const with_ = (p: Pair) => (to: Int32Array): void => {
      for (const v of inRound) if (!has(p, v)) lone(to, v, 2);
      put(to, round, p);
    };
    over(sheet, up, (to) => inRound.forEach((v) => lone(to, v, 1)), (to) => over(to, roundWas === null ? 1 : round.swapped, round.under === null || roundWas === null ? with_(roundWas ?? roundNow) : (q) => over(q, round.under?.much ?? 1, with_(round.under?.one ?? roundWas), with_(roundWas), 4), with_(roundNow), 1), 0);
  }
  if (halves) for (let j = 0; j + 2 < h; j += 4) sheet.copyWithin((j + 2) * w, j * w, j * w + w);
  drawn = seen.length + (up > 0 ? 1 : 0);
  held.bare = how.gone === true;
  if (big) for (let j = 0; j + 1 < h; j += 2) sheet.copyWithin((j + 1) * w, j * w, j * w + w);
  if (drawn > 0 && !held.bare) putSheet(pixels, sheet);
  held.dusty = dustyNow(views, round, camera, w, h);
  // (In its pause after a silence it is asked nothing: what is up stays up.)
  if (thread.ready()) ask([...clouds.values()], round, thread, now);
  NEBULAE_SEEN.less = now.less.dots;
  Object.assign(NEBULAE_SEEN, { clouds: clouds.size, drawn, cells, bytes, within: round.members.length, sky: round.shown !== null && round.risen > 0.5, waited: [...clouds.values()].filter((c) => c.ahead && c.view.here && c.cells > SPECK && c.view.shown === null && !(round.shown?.a.names.includes(c.stood.name) ?? false)).length });
  tell([...clouds.values()], tick);
  return true;
}

/** Sheets to lay a second picture on while one gives way to another. */
const SPARES: Int32Array[] = [];
const spare = (n: number, size: number): Int32Array => (SPARES[n]?.length === size ? SPARES[n] : (SPARES[n] = new Int32Array(size)));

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
const hidesThere = (d: Dusty, { a }: Pair, w: number, h: number, sx: number, sy: number): number => (a.tiles.length === 0 || held === null ? 0 : hiddenAt(w, h, d.from, a.tiles, a.x, a.y, a.z, sx, sy, d.v === held.round ? standsIn(held.round) : d.v.members[0].off < 1) * thinned(a, held.clouds, hidesAt) * thereYet(held.clouds.get(a.near)) * (d.v === held.round ? 1 : passedBy(held.clouds.get(a.near)) * paleBy(held.clouds.get(a.near))));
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
    left *= 1 - front * d.part * v.risen * (v.old === null ? now : now * v.swapped + hidesThere(d, v.old, w, h, sx, sy) * (1 - v.swapped));
  }
  return left;
}

/** The drive's window (as STARFIELDPLUS's `__debaserDriveSeen`): what the last picture did, and where the largest cloud lies (radians to the right, and up). Nothing without the drive. */
function tell(clouds: readonly Cloud[], tick: number): void {
  const seen = (globalThis as Record<string, unknown>).__debaserDriveSeen as Record<string, unknown> | undefined;
  if (seen === undefined || held === null) return;
  const most = clouds.reduce<Cloud | null>((best, c) => (c.stood.making.kind !== 'dark' && c.view.here && (best === null || c.cells > best.cells || (c.cells === best.cells && c.off < best.off)) ? c : best), null);
  if (most === null) return void (seen.nebulae = { ...NEBULAE_SEEN, most: null });
  const { e, view, stood } = most;
  const shot = (holds(held.round, stood.name) ? held.round : view).shown?.a;
  seen.nebulae = { ...NEBULAE_SEEN, tick, most: { name: stood.name, age: stood.ageAt(tick / TICKS), off: most.off, cells: most.cells, side: most.side, dots: shot?.dots ?? 0, behind: shot === undefined ? null : tick - shot.tick, took: (held.round.members.includes(most) ? held.round : view).took, right: Math.atan2(-(e.x * e.rx + e.y * e.ry + e.z * e.rz), -(e.x * e.fx + e.y * e.fy + e.z * e.fz)), up: Math.asin(Math.max(-1, Math.min(1, -e.y / Math.max(1e-6, most.off)))) - Math.asin(e.fy) } };
}

function layPair(sheet: Int32Array, w: number, h: number, from: From, p: Pair, least: number, most: number, row: number, every: number, how: Laid): number {
  const { a, b } = p;
  if (b !== null && b === a.later) {
    const gone = a.gone ?? 0;
    if (p.part > gone) {
      a.tiles.forEach((t, n) => turnSlowly(t, b.tiles[n], b.tick - a.tick, gone, p.part, how.ground));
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
  return b === null ? first : first + lay(sheet, w, h, from, b.tiles, b.x, b.y, b.z, least, at, row, every, how);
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
    // (With a dead sun by it the one that was up as you came in still has the light of then, while the two kept ready are made again as it fades: going out it was half as bright again as the sky you had stood in. At once while the sky round you hides it.)
    if (litNow(c) && round.members.includes(c) && v.swapped >= 1 && ageOf(a, now) > ageOf(shot, now) + 1) {
      if (holds(round, c.stood.name)) Object.assign(v, { shown: { a: shot, b: null, part: 0, turned: 0 }, old: null, waits: null, swapped: 1 });
      else newer(v, shot);
      continue;
    }
    if (v.swapped >= 1 && !round.members.includes(c) && (aside || (rolling(now) ? !faces(c, a) || bent(c, a) || a.dots < dotsFor(v, false, now, false) * 0.7 : a.dots >= shot.dots * 0.5 && !faces(c, a)))) newer(v, shot);
  }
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
  const off = Math.hypot(a.x - x, a.y - y, a.z - z) / least;
  return (home === held.before ? off > BEFORE_STAR * 0.6 && off < BEFORE_STAR * 1.4 && onSide(a, now) : off < 0.05) && a.word === wordOf(home, now) && (ageOf(a, now) <= OLD || (any && home.members.every((c) => !c.stood.changes || c.stood.making.kind === 'dark'))) ? a : null;
}
/**
 * A CLOUD LIT BY A DEAD SUN has its light round that very star: from the star itself what glows is right before your eye and counts for little (`march.ts` NEAR), less than half as bright as from half a cloud off, and hardly red. A sky made there and shown on the way in put the glow out
 * in one turn of the wheel (NEBULA LOOK, 2026-12-25). So for such a cloud another is made so far before the star, on your side of it (sizes of the smallest cloud), and before the one from the star itself:
 * whichever is the nearer to you is up, on the way out as well.
 */
const BEFORE_STAR = 0.25;
const litNow = (c: Cloud): boolean => c.stood.making.kind === 'dark' && (c.stood.guests ?? '') !== '';
const litByGuest = (v: View): boolean => v.members.some(litNow);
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
/** At rest by your star, the one you stand in is that one, for when you come again. (True: it was saved.) */
function saveHome(round: View, has: boolean, now: Now): boolean {
  if (held === null) return false;
  const { home, before } = held;
  if (!(has && round.shown !== null && !home.asked && (before.members.length === 0 || (held.goal !== null && Math.hypot(round.shown.a.x - held.goal.x, round.shown.a.y - held.goal.y, round.shown.a.z - held.goal.z) < 0.05 * home.members[0].stood.size)) && !rolling(now) && round.out < OUT.round && round.swapped >= 1 && homeReady(now) === null)) return false;
  home.shown = { a: round.shown.a, b: null, part: 0, turned: 0 };
  return true;
}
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
  // (Between the two both are up: how much of each you see goes by where you are, `starLeft`.)
  const up = round.shown?.a ?? null;
  if (here !== null && up !== null && has) {
    const { size } = before.members[0].stood;
    const byStar = up !== here && held.goal !== null && Math.hypot(up.x - held.goal.x, up.y - held.goal.y, up.z - held.goal.z) < 0.6 * BEFORE_STAR * size;
    const other = up === here ? there : byStar ? here : null;
    if (other !== null && goes(now) && round.old === null && round.swapped >= 1 && between(up, other, now.camera) > 0.02) return newer(round, other);
    // (Which of them is the nearer has no say then: at rest it had them take turns.)
    if ((up === here && there !== null) || byStar) return void saveHome(round, has, now);
  }
  const ready = there === null || (here !== null && off_(here) < off_(there)) ? here : there;
  if (saveHome(round, has, now)) return;
  if (ready !== null && round.here && round.waits !== ready && (held.nears || !rolling(now)) && round.members.some((c) => holdsGoal(c) && (litNow(c) ? shareIn(c) > 0 : c.off < OUTER))) {
    // (Nor another place's kept up when you are nearer to this one.)
    const least = round.members.reduce((m, c) => Math.min(m, c.stood.size), Infinity);
    const far = (s: Shot): number => Math.hypot(s.x - now.camera.x, s.y - now.camera.y, s.z - now.camera.z) / least;
    const from = far(ready);
    // (A dead sun's own sky, seen from beside the star, is next to dark: any other that is up is better.)
    if (before.members.length > 0 && ready === there && has && from > 0.05) return;
    if (from < AT_HOME && (!has || (round.shown !== null && round.shown.a !== ready && far(round.shown.a) > from + (before.members.length === 0 ? 0.15 : 0.02)))) newer(round, ready);
  }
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
  // (The good one after a rough one as early: it is made a piece at a time, so it keeps nothing else waiting.)
  const coarse = round.shown !== null && round.waits === null && round.swapped >= 1 && round.drift < 2 && round.shown.a.dots < dotsFor(round, true, now, false) * 0.6;
  if (!all && round.here && (none || (coarse && !now.turning)) && !round.asked && thread.looks() <= ASKED && round.members.some((c) => stillIn(c, round.took))) lookAt(round, true, thread, now, 0);
  // (The two kept ready: a quick one of each first, then from the finest block; for the clouds you head for before all else, for the others at rest and while nothing else is asked.)
  const lacks = (c: Cloud): number => (c.view.asked || !c.view.here ? -1 : [0, 1].find((n) => (c.off > FROM[n] || round.members.includes(c)) && (!isReady(c, n, now, OLD) || (c.side >= FINEST && (c.view.ready[n] as Shot).fine < FINEST))) ?? -1);
  for (const { view } of left) if (thread.looks() < ASKED && !isReady(view.members[0], 0, now, litNow(view.members[0]) ? OLD : Infinity) && !view.asked && view.waits === null) lookAt(view, false, thread, now, NEAR);
  // (But the sky round you, where there is none yet, before those.)
  if (!now.turning && !(round.here && none)) for (const c of held?.firsts ?? []) if (thread.looks() < ASKED && lacks(c) >= 0) lookAt(c.view, false, thread, now, NEAR + lacks(c));
  // (And the sky round your star: a rough one, made a piece at a time so it keeps no other waiting; then, with nothing else to do, a good one.)
  if (held !== null && !round.here && !now.turning && held.firsts.some(holdsGoal)) for (const home of [held.before, held.home]) {
    if (home.asked || home.members.length === 0) continue;
    const ready = homeReady(now, false, home);
    if (ready === null ? thread.looks() <= ASKED : thread.looks() === 0 && now.now >= restTill && ready.dots < dotsFor(home, true, now, false) * 0.5) lookAt(home, true, thread, now, 0);
  }
  // (Resting by the star itself: the one before it, for the way out.)
  if (held !== null && round.here && !now.turning && thread.looks() === 0 && now.now >= restTill && !round.asked && round.risen >= held.share && round.swapped >= 1 && round.out < OUT.round && !held.before.asked && held.before.members.length > 0 && round.members.some(holdsGoal) && homeReady(now, false, held.before) === null) lookAt(held.before, true, thread, now, 0);
  if (!now.turning && thread.looks() === 0 && now.now >= restTill && (!round.here || (round.shown !== null && round.risen >= (held?.share ?? 1) && round.drift < 2))) {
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
    for (const c of clouds) if (c.off >= LEAVE && (!holds(round, c.stood.name, held?.share) || c.off >= ROUND)) weigh(c.view, c.cells * wanted(c));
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
const blockOf = (c: Cloud, side: number): Block => ({ name: `${c.stood.name} ${c.stood.made}`, side, making: c.stood.making });
const wordOf = (v: View, now: Now): string => `${now.inks}|${v.members.map(({ stood }) => `${stood.name} ${stood.made} ${stood.on.map(Number).join('')}${stood.guests ?? ''}`).join('|')}`;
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
  // (At rest between a dead sun's two skies: one from this very place, so not both are laid for as long as you stay.)
  if (round && !goes(now) && starLeft(v, now) !== null) return [60, 0];
  // (Come so near that what was a few dots is a blur across the screen: a rough one at once, however you fly.)
  // (Or so much nearer or farther than it was seen from that its near side and its far side no longer lie as they did.)
  if (!round && (a.dots < dotsFor(v, false, now, true) * 0.5 || (a.fine < v.members[0].side && heading(v.members[0])) || bent(v.members[0], a))) return [AT_ONCE + 2, 0];
  // (While you fly it is stretched to where the cloud is, and a new one waits its turn; the moment you slow down it comes at once.)
  if (v.out > OUT.rough) return [(v.drift > OUT.rough || now.flies) && !(round && v.out > OUT.rough * 3) ? 35 : 60, 0];
  // (From within: a part you have turned to that was only roughly looked at. While you still turn it can wait: it would be behind you again.)
  if (a.round && a.tiles.some((t) => t.w < a.dots * 0.6 && facing(t, now))) return [now.turning ? 22 : 40, 0];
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
/** Dots across a tile, for a fine picture of it from here. */
function dotsFor(v: View, round: boolean, { camera: { focal }, less }: Now, rough: boolean): number {
  const c = v.members[0];
  if (round) return Math.max(6, Math.round(Math.min(MOST.within, focal * 0.54) * (rough ? ROUGH : 1) * less.dots));
  const all = (2 * BALL * focal) / Math.sqrt(Math.max(1.1, c.off) ** 2 - BALL * BALL);
  return Math.max(6, Math.round((rough ? Math.min(180, all * 0.6) : Math.min(MOST.outside, all)) * less.dots));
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
  const rough = home ? homeReady(now, false, v) === null : kept >= 0 || (!all && c.off < LEAVE && (held?.round.drift ?? 0) < 2) ? false : v.shown === null ? all || c.cells > 20 : v.drift > OUT.rough || v.out > OUT.rough || (!all && (round || hurry(c)));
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
  const dots = kept >= 0 ? Math.round(((2 * BALL * camera.focal) / Math.sqrt(HOLDS[kept] ** 2 - BALL * BALL)) * ENOUGH * (c.side < FINEST ? QUICK : 1) * now.less.dots) : like?.dots ?? (end !== null ? Math.round(dotsFor(v, true, now, false) * (rough ? ALL_ROUND.rough : ALL_ROUND.good)) : dotsFor(v, all, now, rough));
  // (A rough one, that has to come soon, is whole only where you look, half as fine round about: on a small machine it is a second's work, and four with all of it whole.)
  // (Looked at from a place before you, what is at the edge of your screen now lies farther round from there: more of the sky is wanted fine, or it ends at a straight edge.)
  const inTime = all ? Math.min(0.7, (1.5 * Math.hypot(x - camera.x, y - camera.y, z - camera.z)) / least) : 0;
  const frames: readonly Frame[] = like?.frames ?? (round ? within((dx, dy, dz) => (end !== null || seenWay(dx, dy, dz, now, rough ? 0 : inTime) ? dots : Math.max(6, Math.round(dots * (!rough ? 0.25 : seenWay(dx, dy, dz, now, inTime) ? 0.5 : 0.15))))) : [outside(x, y, z, dots)]);
  // (The one round your star of the blocks you will stand among, however few dots the clouds are from here: from coarser ones it was another cloud's inside.)
  const sideOf = (m: Cloud): number => (kept >= 0 ? Math.max(FIRST, m.side) : home ? Math.max(INSIDE, m.side) : sideNow(m, all));
  const nearest = v.members[v.members.length - 1];
  const shot: Shot = { tiles: [], frames, x, y, z, tick, fine: v.members.reduce((sum, m) => sum + sideOf(m), 0), dots, word: wordOf(v, now), names: v.members.map((m) => m.stood.name), round, near: nearest.stood.name, off: like?.off ?? (end !== null ? Math.hypot(x - nearest.stood.x, y - nearest.stood.y, z - nearest.stood.z) / nearest.stood.size : all ? nearest.off : Math.hypot(x, y, z)) };
  const had = v.members.map((m) => ({ m, side: m.side }));
  const parts = v.members.map((m, n) => {
    const side = sideOf(m);
    m.side = Math.max(m.side, side);
    // (Where the camera is in its block; from the place the last was looked at from, for the next tick.)
    const [dx, dy, dz] = all ? [(x - camera.x) / m.stood.size, (y - camera.y) / m.stood.size, (z - camera.z) / m.stood.size] : [x - m.e.x, y - m.e.y, z - m.e.z];
    return { block: blockOf(m, side), age: m.stood.ageAt(tick / TICKS), on: [...m.stood.on], ...(m.stood.guestsAt === undefined ? {} : { guests: m.stood.guestsAt(tick / TICKS) }), ...(then?.times[n] === undefined ? {} : { later: then.times[n] }), x: m.e.x + dx, y: m.e.y + dy, z: m.e.z + dz, size: all ? m.stood.size : 1 };
  });
  v.asked = true;
  // (Every sky round you asked for at rest, the first rough one as you arrive too: that one alone held the helper for the first half of a roll.)
  const patient = round && !rolling(now);
  const mine = held;
  const from = now.now;
  // (Long steps only for the rough one: in a fine one they missed thin veils of dust at one dot and caught them at the next, and smooth smoke broke into dark crumbs.)
  thread.look({ parts, frames: [...frames], inks: { eye: now.eye, ground: now.ground, expose: now.expose }, long: round && rough ? 1.4 : 1, patient }, (tiles) => {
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
/** Till when the helper rests. */
let restTill = 0;
/** What is up now, in a word (the clocks and the checks read it). */
export const upNow = (): string => (held === null ? '' : [...held.clouds.values()].filter((c) => c.view.risen > 0 && c.view.shown !== null).map((c) => `I ${c.stood.name.slice(-3)} ${c.view.risen.toFixed(2)} of ${(held?.tick ?? 0).toFixed(1)} ${pairWord(c.view)}`).concat(held.round.shown === null ? [] : [`O ${held.round.risen.toFixed(2)} ${pairWord(held.round)}`]).join('; '));
const pairWord = (v: View): string => `${v.shown?.a.tick}${v.shown?.b == null ? '' : `>${v.shown.b.tick} ${v.shown.part.toFixed(2)}`}${v.old === null ? '' : ` over ${v.old.a.tick} ${v.swapped.toFixed(2)}`}`;
