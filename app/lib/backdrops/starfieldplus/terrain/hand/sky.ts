/**
 * THE HAND in the sky's thread: which place lies under the pointer, the ring and the drops drawn there, the helper told, and what it tells laid on the ground.
 * What falls and flies is only drawn (plain dots, by any dice): nothing true hangs on it.
 */
import { dye, pixel, type EngineEnv } from '../../../engine';
import { footprintAt, handOn, FA, faceOf, type WorldTiles } from '../tiles';
import { heightAt } from '../heights';
import { handDoor, type HandView } from './door';
import { HANDS, NARROW, WIDE, WIDTH, type Hand } from './hands';
import { makeHand, type FromHand, type HeldHand, type ToHand } from './helper';
import type { Look } from './look';
import { eyeAt, pickGround } from './pick';
import { AT, LEVEL, placeAt } from './places';
import { came, lay, makeShown, take, type Shown } from './shown';

/** A picture's share for laying the difference on its tiles (ms). */
const LAY_MS = 2;
const now = (): number => performance.now();

type Helper = { tell: (m: ToHand) => void };
/** Every world a hand was on, by its key, as the picture knows it. */
const shown = new Map<string, Shown>();
let inbox: { world: string; list: Look[] }[] = [];
let helper: Helper | null = null;
let failed = false;
let holds: string | null = null;

const hear = (m: FromHand): void => {
  if (m.type === 'failed') {
    failed = true;
    console.error(`THE HAND FAILED: ${m.message}`);
    return;
  }
  TOLD.awake = m.awake;
  TOLD.ms = m.ms;
  TOLD.t = m.t;
  const list: Look[] = [];
  for (let n = 0; n < m.keys.length; n += 1) list.push({ key: m.keys[n], rise: m.rise.subarray(n * 256, n * 256 + 256), kind: m.kind.subarray(n * 256, n * 256 + 256) });
  inbox.push({ world: m.world, list });
};
/** What the helper last said of itself, and the work laid on the pictures so far (tiles made again), for the drives that watch. */
export const TOLD = { awake: 0, ms: 0, t: 0 };

function begin(): void {
  if (helper !== null) return;
  // (No threads here: it runs between the pictures, on this one.)
  const alone = (): Helper => ({ tell: makeHand((m) => hear(m), ownTime?.now, ownTime?.wait) });
  if (typeof Worker === 'undefined' || ownTime !== null) {
    helper = alone();
    return;
  }
  const early: ToHand[] = [];
  helper = { tell: (m) => void early.push(m) };
  import('./hand-boot')
    .then(({ startHand }) => {
      const w = startHand();
      w.onmessage = (e: MessageEvent<FromHand>) => hear(e.data);
      w.onerror = (e: ErrorEvent) => {
        e.preventDefault?.();
        hear({ type: 'failed', message: e.message || 'its file did not load' });
      };
      const tell = (m: ToHand): void => w.postMessage(m);
      for (const m of early) tell(m);
      helper = { tell };
    })
    .catch(() => {
      const h = alone();
      for (const m of early) h.tell(m);
      helper = h;
    });
}

/** The helper is on this world, if its rivers are there yet. */
function onWorld(wt: WorldTiles): boolean {
  if (holds === wt.world.key) return true;
  if (!wt.rivers.baked || helper === null || failed) return false;
  const data: Record<string, unknown> = { ...wt.rivers };
  delete data.world;
  delete data.noise;
  helper.tell({ type: 'world', world: wt.world, net: data as Extract<ToHand, { type: 'world' }>['net'] });
  holds = wt.world.key;
  if (!shown.has(holds)) shown.set(holds, makeShown());
  return true;
}

const tool = { on: false, what: 'rain' as Hand, width: WIDTH, down: null as 'give' | 'take' | null, pointer: null as EngineEnv['pointer'], near: -1, sent: '' };

function act(word: string): void {
  if (word === 'on') {
    tool.on = true;
    begin();
  } else if (word === 'off') Object.assign(tool, { on: false, down: null });
  else if (word === 'give' || word === 'take') tool.down = word;
  else if (word === 'lift') tool.down = null;
  else if (word === 'view') handDoor.view = true;
  else if (word === 'drop') handDoor.view = false;
  else if (word.startsWith('width ')) tool.width = Math.max(NARROW, Math.min(WIDE, Math.round(Number(word.slice(6))) || WIDTH));
  else if ((HANDS as readonly string[]).includes(word)) tool.what = word as Hand;
  handDoor.steady = tool.on;
  if (!tool.on) {
    handDoor.view = false;
    hold(null);
  }
}
/** The helper told of the hand, when that is news. */
function hold(hand: HeldHand | null): void {
  const word = hand === null ? '' : JSON.stringify(hand);
  if (word === tool.sent) return;
  tool.sent = word;
  helper?.tell({ type: 'hold', hand });
}

/** What falls and what flies up, by hand: its dye, how many a picture, and how fast it goes (places a picture; up is over 0). */
const DROPS: Record<Hand, readonly [Parameters<typeof dye>[1], number, number]> = {
  rain: ['light-blue', 5, -2.2], sand: ['sepia-paper', 4, -1.5], raise: ['sepia-ink', 3, 0.7], lower: ['sepia-ink', 3, 0.7], lava: ['tangerine', 4, -1.7], frost: ['white', 3, -0.6], seeds: ['lime', 3, -0.8], fire: ['flavine', 4, 0.8],
};
type Drop = { x: number; y: number; z: number; up: number; by: number; ink: number; left: number };
let drops: Drop[] = [];
const HIT = new Float64Array(3);
const EYE = new Float64Array(3);
const SPOT = new Float64Array(2);
const DROPS_MOST = 260;

function draw(pixels: Uint32Array, w: number, h: number, view: HandView): void {
  const { tiles, basis: b, fovHalf, frame, clock, palette } = view;
  if (tool.on && !onWorld(tiles)) return;
  if (!tool.on && drops.length === 0) return;
  const half = h / 2;
  const k = Math.tan(fovHalf);
  const p = tool.pointer;
  const over = tool.on && !handDoor.view && p !== null && pickGround(tiles, b, fovHalf, (p.x - w / 2) / half, (p.y - half) / half, frame, clock, HIT);
  const lift = eyeAt(tiles, b, frame, clock, EYE);
  /** A point `up` radii over the ground at a unit vector, on the screen: into SPOT. */
  const seen = (x: number, y: number, z: number, up: number): boolean => {
    const r = 1 + up;
    const dx = x * r - EYE[0];
    const dy = y * r - EYE[1];
    const dz = z * r - EYE[2];
    const deep = dx * b.fx + dy * b.fy + dz * b.fz;
    if (deep <= 1e-7) return false;
    SPOT[0] = w / 2 + ((dx * b.rx + dy * b.ry + dz * b.rz) / deep / k) * half;
    SPOT[1] = half + ((dx * b.dx + dy * b.dy + dz * b.dz) / deep / k) * half;
    return true;
  };
  const fill = (cx: number, cy: number, wide: number, tall: number, ink: number): void => {
    for (let y = Math.round(cy); y < Math.round(cy) + tall; y += 1) for (let x = Math.round(cx); x < Math.round(cx) + wide; x += 1) if (x >= 0 && y >= 0 && x < w && y < h) pixels[y * w + x] = ink;
  };
  if (!over) hold(null);
  else {
    faceOf(HIT[0], HIT[1], HIT[2]);
    const place = footprintAt(LEVEL, FA[1], FA[2]);
    placeAt(HIT[0], HIT[1], HIT[2]);
    if (AT[0] !== tool.near) {
      tool.near = AT[0];
      helper?.tell({ type: 'near', key: AT[0] });
    }
    hold(tool.down === null ? null : { what: tool.what, key: AT[0], x: AT[1], y: AT[2], width: tool.width, take: tool.down === 'take' });
    // Two ways along the ground there.
    const ax = Math.abs(HIT[0]) < 0.8 ? 1 : 0;
    const ay = 1 - ax;
    let ex = -ay * HIT[2];
    let ey = ax * HIT[2];
    let ez = ay * HIT[0] - ax * HIT[1];
    const el = Math.hypot(ex, ey, ez);
    ex /= el;
    ey /= el;
    ez /= el;
    const nx = HIT[1] * ez - HIT[2] * ey;
    const ny = HIT[2] * ex - HIT[0] * ez;
    const nz = HIT[0] * ey - HIT[1] * ex;
    const round = (angle: number, far: number): [number, number, number] => {
      const [c, s] = [Math.cos(angle) * far * place, Math.sin(angle) * far * place];
      const [x, y, z] = [HIT[0] + ex * c + nx * s, HIT[1] + ey * c + ny * s, HIT[2] + ez * c + nz * s];
      const l = Math.hypot(x, y, z);
      return [x / l, y / l, z / l];
    };
    const ground = (x: number, y: number, z: number): number => (lift === 0 ? 0 : heightAt(tiles, x, y, z, place, frame, clock, false) * lift);
    // THE RING: dots two cells wide, four or five cells apart on the screen.
    const ink = dye(palette, 'white');
    const shade = pixel(0, 0, 0);
    let [lx, ly] = [-99, -99];
    for (let n = 0; n < 360; n += 1) {
      const [x, y, z] = round((n / 360) * Math.PI * 2, tool.width);
      if (!seen(x, y, z, ground(x, y, z)) || Math.hypot(SPOT[0] - lx, SPOT[1] - ly) < 4.5) continue;
      [lx, ly] = SPOT;
      fill(lx - 1, ly, 2, 2, shade);
      fill(lx - 1, ly - 1, 2, 2, ink);
    }
    if (tool.down !== null) {
      const [name, many, by] = DROPS[tool.what];
      const up = by > 0 || tool.down === 'take';
      for (let n = 0; n < many && drops.length < DROPS_MOST; n += 1) {
        const [x, y, z] = round(Math.random() * Math.PI * 2, Math.sqrt(Math.random()) * tool.width);
        const high = 26 + Math.random() * 22;
        drops.push({ x, y, z, up: up ? 0 : high * place, by: (up ? Math.abs(by) : by) * place, ink: dye(palette, name), left: up ? 16 + Math.random() * 14 : 60 });
      }
      // (The first of them are down already: a press is answered in the very next picture.)
      if (drops.length === many) for (const d of drops) if (d.by < 0) d.up *= Math.random();
    }
  }
  const still: Drop[] = [];
  for (const d of drops) {
    const floor = lift === 0 ? 0 : heightAt(tiles, d.x, d.y, d.z, 1e-4, frame, clock, false) * lift;
    if (seen(d.x, d.y, d.z, floor + d.up)) fill(SPOT[0], SPOT[1], 2, d.by < 0 ? 3 : 2, d.ink);
    d.up += d.by;
    d.left -= 1;
    if (d.up > 0 && d.left > 0) still.push(d);
  }
  drops = still;
}

/** A clock and a timer of somebody's own (the films': so many steps to a picture, however long one takes to draw). */
type OwnTime = { now: () => number; wait: (f: () => void, ms: number) => void };
let ownTime: OwnTime | null = null;

/** The door opened: from here on the ground's tiles come by here. */
export function openHand(time: OwnTime | null = null): void {
  ownTime = time;
  handDoor.act = act;
  handDoor.point = (pointer) => (tool.pointer = pointer);
  handDoor.draw = draw;
  handOn.came = (wt, t) => {
    const s = shown.get(wt.world.key);
    if (s !== undefined) came(s, t);
  };
  handOn.before = (wt, frame) => {
    const s = shown.get(wt.world.key);
    if (inbox.length > 0) {
      const got = inbox;
      inbox = [];
      for (const m of got) {
        if (m.world === wt.world.key && s !== undefined) take(s, wt, m.list);
        else elsewhere(m.world, m.list);
      }
      helper?.tell({ type: 'seen' });
    }
    if (s !== undefined && later.has(wt.world.key)) {
      take(s, wt, [...(later.get(wt.world.key) as Map<number, Look>).values()]);
      later.delete(wt.world.key);
    }
    return s === undefined ? false : lay(s, frame, LAY_MS, now);
  };
}
/** Told of a world that is not in the picture: kept for when it is again. */
const later = new Map<string, Map<number, Look>>();
function elsewhere(world: string, list: Look[]): void {
  const kept = later.get(world) ?? new Map<number, Look>();
  for (const l of list) kept.set(l.key, l);
  later.set(world, kept);
}
