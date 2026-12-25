/**
 * THE HAND'S KEYS ON THE PAGE (docs/lanes/hand-keys/REPORT.md): what `terrain/round/hand-keys.ts` needs of a page, in one place. It comes with the land (`./fly-the-land-on.ts`) and nowhere else.
 *
 * AT REST AND LOW over the land the hand is there: a ring on the ground under the mouse, as wide as a rock would be, and the page's line of words (`HandSays`). Whoever flies has neither. THE WORDS PROMISE THAT R WORKS, so they come only when the ring and all that
 * rocks are drawn with are there. Those are made from orbit on, in small bites (`Round.readyRocks`). R pressed before that isn't lost: it is kept (`early`), and the rock begins with the first picture that can have one, for as long as the key was held.
 *
 * A ROCK IS AS WIDE AS ONE IS HIGH, about: from far up a wall, from close by a boulder, so no key is needed for its width; with the hand out (the mouse) the wheel changes it.
 */
import type { HandAsk, HandSays } from './fly-the-land';
import { HandKeys, type HandKey } from './starfieldplus/terrain/round/hand-keys';
import { browserHandStore } from './starfieldplus/terrain/round/hand-store';
import { CELLS } from './starfieldplus/terrain/round/lake';
import { AWAKE } from './starfieldplus/terrain/round/lake-words';
import { ROCK, rockAt, seedOf } from './starfieldplus/terrain/round/raise';
import type { Round, Source } from './starfieldplus/terrain/round/round';
import { RADIUS, dot, type Eye, type Three } from './starfieldplus/terrain/round/squares';
import { WaterThread, type Thread } from './starfieldplus/terrain/round/water-helper';

/** Up to how high over the ground the hand reaches (metres); how long one must have stood still (seconds), and what still is: so much of one's height, or of a turn, in a second. */
export const REACH = 6000;
/** ...and up to how high it can still take back and hurry time, where there is a rock or a pit: a lake is seen on the map, and may go from there. */
const SEES = 40_000;
const RESTS = 0.35, STILL = 0.08;
/** A rock's half width against how high one is. */
const WIDE = 0.4;
/** TIME RUNS FASTER, the longer the key is held: an hour in a second at first (`hand-keys.ts`), twice as much each second, eight days a second at the most. A valley fills in some ten seconds so, and its first water is still seen to come. */
const HOUR = 3600, FASTEST = 192;
/** A key pressed and let go before any picture came between counts as held for so long at the least; one let go while one still flew is forgotten after so long; and so long is waited for ground under the mouse. All seconds. */
const /** How long it is said where the lake is, once. */ NOTED = 9, TAPPED = 0.15, FORGOTTEN = 3, AIMS = 1;

/** Where the strokes are told, and under what name they are kept in this browser ('': not at all). */
export type HandPlace = { at: Three; high: number; name: string };

export class LandKeys {
  /** Null until a land is there with all that stands on it. (What was done on it before comes back at once, so that it is seen from far off too.) */
  keys: HandKeys | null = null;
  private round: Round | null = null;
  private water: WaterThread | null = null;
  private readonly held = new Set<HandKey>();
  private out = false;
  private turned = 1;
  private rest = 0;
  private high = false;
  private was: { at: Three; ahead: Three } | null = null;
  private hurried = 0;
  private from = 0;
  private said = '';
  private waits = false;
  /** R, pressed before the hand was there: when, and for how long it was held (null: it still is); how long one has flown since. */
  private early: { from: number; held: number | null; flown: number } | null = null;
  /** R, let go before its rock had begun: so many seconds it still rises; how long it has waited for ground to rise from. */
  private owed: { left: number; waited: number } | null = null;
  private since = 0;
  /** F has just been let go; where the lake is, in words, how long that still stands there, and whether it has been said. */
  private ended = false;
  private note = '';
  private noted = 0;
  private told = false;
  constructor(private readonly line: (says: HandSays) => void, private readonly start: () => (() => Thread) | null, private readonly clock = (): number => Date.now() / 1000) {}

  /** Another land, or none. What was done here is kept, and comes back with it. */
  end(): void { this.water?.end(); this.water = null; this.keys = null; this.round = null; this.held.clear(); this.out = false; this.rest = 0; this.was = null; this.early = this.owed = null; this.waits = this.ended = false; this.note = ''; this.tell(false); }
  private tell(shown: boolean): void { const says: HandSays = { shown, waits: this.waits, high: this.high, out: this.out, doing: !shown || this.keys === null ? null : this.keys.rises !== null ? 'raise' : this.held.has('hurry') ? 'hurry' : this.held.has('back') && this.keys.taken > 1 ? 'back' : null, busy: shown ? this.busy() : '', stands: this.keys?.stands ?? 0, note: shown ? this.note : '' }, text = JSON.stringify(says); if (text === this.said) return; this.said = text; this.line(says); }
  private busy(): string {
    const K = this.keys; if (K === null) return ''; if (K.rises !== null) return `THE ROCK IS ${K.rises.toFixed(0)} M HIGH, ${Math.round(K.half * 2)} M WIDE`;
    if (!this.held.has('hurry') && this.held.has('back') && K.taken > 1) return `${K.taken} TAKEN BACK · ${K.stands === 0 ? 'NOTHING IS LEFT' : `${K.stands} STILL STAND`}`;
    if (!this.held.has('hurry')) return ''; const hours = Math.floor((K.ahead - this.from) / HOUR), days = Math.floor(hours / 24), gone = days > 0 ? `${days} ${days === 1 ? 'DAY' : 'DAYS'}` : `${hours} ${hours === 1 ? 'HOUR' : 'HOURS'}`, lake = K.lake(); return `${gone} LATER${lake === '' ? '' : ` · ${lake}`}`;
  }

  hear(ask: HandAsk): void {
    const K = this.keys, now = performance.now() / 1000;
    if ('drop' in ask) this.early = this.owed = null;
    if ('up' in ask && ask.up === 'raise' && this.early?.held === null) this.early.held = Math.max(TAPPED, now - this.early.from);
    if ('down' in ask && ask.down === 'raise') { this.since = now; this.owed = null; this.early = this.waits ? { from: now, held: null, flown: 0 } : null; }
    if (K === null || !K.on) { if ('up' in ask) this.held.delete(ask.up); if ('drop' in ask) this.held.clear(); return; }
    if (this.high && (('down' in ask && (ask.down === 'raise' || ask.down === 'lower')) || 'out' in ask || 'roll' in ask)) return;
    if ('down' in ask) { if (ask.down === 'hurry' && !this.held.has('hurry')) { this.hurried = 0; this.from = K.ahead; } this.held.add(ask.down); K.down(ask.down); }
    else if ('up' in ask && ask.up === 'raise' && this.held.has('raise') && K.rises === null) this.owed = { left: Math.max(TAPPED, now - this.since), waited: 0 }; // (No picture has come yet since it was pressed.)
    else if ('up' in ask) { if (ask.up === 'hurry' && this.held.has('hurry')) this.ended = true; this.held.delete(ask.up); K.up(ask.up); }
    else if ('all' in ask) { this.held.clear(); this.owed = null; K.drop(); K.takeAll(); }
    else if ('drop' in ask) { this.held.clear(); K.drop(); }
    else if ('out' in ask) { this.out = ask.out; if (!ask.out) this.turned = 1; }
    else if (this.out && K.rises === null) { const own = K.half; K.wheel(ask.roll); this.turned *= K.half / own; }
  }

  /** Before a picture is made ready. `near`: whether what stands on this land is there already (or never will be): the hand must know it from the first rock on. `pointer`: the cell pointed at. */
  step(gl: WebGL2RenderingContext, round: Round, raw: Source, eye: Eye, dt: number, place: HandPlace, near: boolean, pointer: { x: number; y: number } | null): void {
    if (this.round !== round) { if (this.round !== null) this.end(); this.round = round; }
    this.waits = false; if (!near) return; const up = eye.up ?? 0, { was } = this, far = (a: Three, b: Three): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), still = was !== null && dt > 0 && far(was.at, eye.at) <= STILL * Math.max(2, up) * dt && far(was.ahead, eye.ahead) <= STILL * dt;
    this.was = { at: [...eye.at], ahead: [...eye.ahead] }; this.rest = still ? this.rest + dt : 0;
    // (Low, but not at rest: a key that is held goes on, or a rock that lifts the ground under one would let itself go.)
    const done = (round.hand?.strokes.length ?? 0) > 0, low = up <= REACH || (done && up <= SEES), wanted = low && (this.rest >= RESTS || this.held.size > 0);
    if (this.keys === null) {
      const K = (this.keys = new HandKeys(round, (l, f, i, j) => raw.get(l, f, i, j), place.at, place.high, place.name === '' ? null : browserHandStore(), place.name)); void K.back(this.clock());
    }
    this.high = up > REACH; if (this.high && this.out) { this.out = false; this.turned = 1; }
    const K = this.keys, able = K.ready(gl) && round.rocksReady, here = wanted && able; this.waits = up <= REACH && !here; if (!here && K.on) { this.held.clear(); this.owed = null; K.drop(); } K.on = here;
    if (this.early !== null) {
      const e = this.early; if (!still) e.flown += dt;
      if (up > REACH || (e.held !== null && e.flown > FORGOTTEN)) this.early = null; else if (here) { this.early = null; this.held.add('raise'); K.down('raise'); this.since = e.from; if (e.held !== null) this.owed = { left: e.held, waited: 0 }; }
    }
    if (here && K.rises === null) K.half = Math.min(ROCK.most, Math.max(ROCK.least, up * WIDE * this.turned));
    if (here && this.held.has('hurry')) { this.hurried += dt; K.ahead += dt * HOUR * (Math.min(FASTEST, 2 ** this.hurried) - 1); }
    K.step(gl, eye, dt, this.clock(), pointer?.x ?? eye.w / 2, pointer?.y ?? eye.h * 0.6);
    if (this.owed !== null) { const o = this.owed; if (K.rises !== null) o.left -= dt; else o.waited += dt; if (o.left <= 0 || o.waited > AIMS) { this.owed = null; this.held.delete('raise'); K.up('raise'); } }
    // WHERE THE LAKE IS, once: whoever let time run looks at the back of the wall, as often as not, and hardly sees the water.
    if (this.ended) { this.ended = false; if (here && !this.told) { const h = K.hides(eye); if (h !== null) { this.told = true; this.noted = NOTED; this.note = h === 'back' ? 'THE LAKE IS BEHIND YOU · ROLL OUT TO SEE IT' : 'THE LAKE IS BEHIND YOUR ROCK · ROLL OUT TO SEE IT'; } } }
    if (this.note !== '') { this.noted -= dt; if (this.noted <= 0 || !here || this.held.size > 0) this.note = ''; }
    // (The water in a thread of its own, from the first rock on.)
    if (this.water === null && round.hand !== null && (round.hand.live !== null || round.hand.strokes.length > 0)) { const start = this.start(); if (start !== null) this.water = new WaterThread(round.hand, round.near?.things.water ?? null, start).on(); }
    this.tell(here);
  }
  draw(gl: WebGL2RenderingContext, eye: Eye): void { if (this.high) return; if (!this.out && !this.held.has('raise') && !this.held.has('lower') && this.rest < RESTS) return; this.keys?.draw(gl, eye); }

  /** How much higher than the bare land one stands at a place (a unit way) for what hands have done there: on a rock, on a lake's water, in a pit. */
  over(p: Three, raw: Source): number {
    const hand = this.keys === null ? null : (this.round?.hand ?? null); if (hand === null || (hand.strokes.length === 0 && hand.live === null)) return 0; const [e, n, u] = hand.frame, k = dot(p, u); if (k <= 0.5) return 0;
    const x = (dot(p, e) / k) * RADIUS, y = (dot(p, n) / k) * RADIUS, g = hand.heightAt(x, y, (l, f, i, j) => (l > 8 ? null : raw.get(l, f, i, j)), 2); if (g === null) return 0; let z = g.z; const v = hand.live, high = this.keys?.rises ?? 0;
    if (v !== null) z += rockAt(x - v.x, y - v.y, v.r, high, seedOf(v.x, v.y), 0);
    const T = hand.lakes?.table ?? null; if (T !== null && hand.lakes !== null) for (let m = 0; m < T.at.length; m += 1) { const [x0, y0, one] = T.at[m], c = Math.floor((x - x0) / one), r = Math.floor((y - y0) / one); if (c < 0 || r < 0 || c >= CELLS || r >= CELLS) continue; const o = (r * CELLS + c) * 4, from = T.maps[m][o], id = T.maps[m][o + 1] % AWAKE; if (from < 1e8 && hand.lakes.list[id] !== undefined) { const { level } = hand.lakes.stands(id); if (level > from) z = Math.max(z, level); } break; }
    return z - g.was;
  }
}
