/**
 * THE HAND's helper thread: it holds the land and runs its laws, 90 steps a second whatever the picture does, and tells the picture what looks another way.
 * With no hand down and nothing awake it has no timer at all: it sleeps till the next word.
 */
import { groundsOf } from './ground';
import { act, type Hand } from './hands';
import { makeLand, type Land } from './land';
import { forget, looks, makeEye, type Eye, type Look } from './look';
import { step } from './step';
import type { World } from '../planet';
import type { NetData } from '../bake-thread';
import { makeRivers } from '../rivers';

export const STEPS_A_SECOND = 90;
/** The longest one go of steps may take (ms), and the most it catches up. */
const GO_MS = 14;
const BEHIND = 18;
/** How often the picture is told, at most (ms). */
const TELL_MS = 28;

export type HeldHand = { what: Hand; key: number; x: number; y: number; width: number; take: boolean };
export type ToHand =
  | { type: 'world'; world: World; net: NetData }
  /** The hand held down there (null: lifted). */
  | { type: 'hold'; hand: HeldHand | null }
  /** The pointer rests or goes there: that ground is wanted soon. */
  | { type: 'near'; key: number }
  /** The last looks are in the picture: more may come. */
  | { type: 'seen' };
export type FromHand = { type: 'looks'; world: string; keys: Int32Array; rise: Int16Array; kind: Uint8Array; awake: number; t: number; ms: number } | { type: 'failed'; message: string };

type Held = { key: string; land: Land; eye: Eye };

export function makeHand(say: (m: FromHand, transfer: ArrayBuffer[]) => void, now: () => number = () => performance.now(), wait: (f: () => void, ms: number) => void = (f, ms) => void setTimeout(f, ms)): (m: ToHand) => void {
  const worlds = new Map<string, Held>();
  let at: Held | null = null;
  let hand: HeldHand | null = null;
  let going = false;
  let owed = 0;
  let last = 0;
  let told = true;
  let seenAt = -Infinity;
  let spent = 0;
  let steps = 0;
  /** Looks the picture has not been told of yet, the newest of each tile. */
  const waiting = new Map<number, Look>();

  /** Looked at in time, whether the picture has room for it or not: a tile that sleeps meanwhile is gone from the pool, and how it was left would never be told. */
  const see = (last = false): void => {
    if (at === null || (!last && now() - seenAt < TELL_MS)) return;
    seenAt = now();
    for (const l of looks(at.land, at.eye, [])) waiting.set(l.key, l);
  };
  const tell = (): void => {
    if (at === null || !told || waiting.size === 0) return;
    told = false;
    const keys = new Int32Array(waiting.size);
    const rise = new Int16Array(waiting.size * 256);
    const kind = new Uint8Array(waiting.size * 256);
    let n = 0;
    for (const l of waiting.values()) {
      keys[n] = l.key;
      rise.set(l.rise, n * 256);
      kind.set(l.kind, n * 256);
      n += 1;
    }
    waiting.clear();
    say({ type: 'looks', world: at.key, keys, rise, kind, awake: at.land.awake.length, t: at.land.t, ms: steps === 0 ? 0 : spent / steps }, [keys.buffer, rise.buffer, kind.buffer]);
    spent = 0;
    steps = 0;
  };
  /** Anything there still easing for the eye. */
  const easing = (): boolean => {
    if (at === null) return false;
    for (const [key, c] of at.eye.calm) if (!c.still && at.land.slotOf.has(key)) return true;
    return false;
  };

  const go = (): void => {
    if (at === null) {
      going = false;
      return;
    }
    const from = now();
    owed = Math.min(BEHIND, owed + ((from - last) * STEPS_A_SECOND) / 1000);
    last = from;
    const { land } = at;
    if (hand !== null || land.awake.length > 0) {
      while (owed >= 1 && now() - from < GO_MS) {
        if (hand !== null) act(land, hand.what, hand.key, hand.x, hand.y, hand.width, hand.take);
        step(land);
        owed -= 1;
        steps += 1;
      }
      spent += now() - from;
    } else owed = 0;
    see();
    tell();
    if (hand !== null || land.awake.length > 0 || easing()) return wait(go, 9);
    see(true);
    tell();
    forget(land, at.eye);
    going = false;
  };
  const start = (): void => {
    if (going) return;
    going = true;
    last = now() - 1000 / STEPS_A_SECOND;
    owed = 0;
    go();
  };

  return (m) => {
    if (m.type === 'world') {
      let held = worlds.get(m.world.key);
      if (held === undefined) {
        const net = Object.assign(makeRivers(m.world), m.net);
        held = { key: m.world.key, land: makeLand(groundsOf(m.world, net), m.world.seed | 0), eye: makeEye() };
        worlds.set(m.world.key, held);
      }
      // (What was still to be told of the world before it goes now, and that world rests as it is till it is back.)
      if (at !== null && at !== held) {
        see(true);
        told = true;
        tell();
      }
      at = held;
      hand = null;
      start();
    } else if (m.type === 'hold') {
      hand = m.hand;
      if (hand !== null) start();
    } else if (m.type === 'near') at?.land.grounds(m.key);
    else {
      told = true;
      tell();
    }
  };
}
