/**
 * THE HAND in the sky's thread: which place lies under the pointer, the ring and the drops drawn there, the helper told, and what it tells laid on the ground.
 * What falls and flies is only drawn (plain dots, by any dice): nothing true hangs on it.
 */
import { dye, pixel, type EngineEnv } from '../../../engine';
import { footprintAt, handOn, FA, faceOf, type WorldTiles } from '../tiles';
import { heightAt } from '../heights';
import { RAYCAST_FROM } from '../globe';
import { handDoor, type HandView } from './door';
import { HANDS, NARROW, WIDE, WIDTH, type Hand } from './hands';
import { makeHand, type FromHand, type HeldHand, type HelperTime, type ToHand } from './helper';
import type { Look } from './look';
import type { CameraBasis } from '../camera';
import { eyeAt, liftAt, pickGround } from './pick';
import { AT, LEVEL, placeAt } from './places';
import { came, lay, makeShown, take, wear, type Shown, type Where } from './shown';
import { HAND_STORE, type HandStore } from './store';

/** A picture's share for laying the difference on its tiles (ms). */
const LAY_MS = 2;
const now = (): number => performance.now();

type Helper = { tell: (m: ToHand) => void };
/** Every world a hand was on, by its key, as the picture knows it. */
const shown = new Map<string, Shown>();
let inbox: { world: string; list: Look[]; eased: boolean[] }[] = [];
let helper: Helper | null = null;
let failed = false;
let holds: string | null = null;

const hear = (m: FromHand): void => {
  if (m.type === 'failed') {
    failed = true;
    console.error(`THE HAND FAILED: ${m.message}`);
    return;
  }
  if (m.type === 'state') {
    if (m.world === holds) Object.assign(handDoor.state, { well: m.well, mine: m.mine, works: m.works });
    return;
  }
  TOLD.awake = m.awake;
  TOLD.ms = m.ms;
  TOLD.t = m.t;
  const list: Look[] = [];
  for (let n = 0; n < m.keys.length; n += 1) list.push({ key: m.keys[n], rise: m.rise.subarray(n * 256, n * 256 + 256), kind: m.kind.subarray(n * 256, n * 256 + 256) });
  inbox.push({ world: m.world, list, eased: Array.from(m.eased, (e) => e === 1) });
};
/** What the helper last said of itself, and the work laid on the pictures so far (tiles made again), for the drives that watch. */
export const TOLD = { awake: 0, ms: 0, t: 0 };

function begin(): void {
  if (helper !== null) return;
  // (No threads here: it runs between the pictures, on this one.)
  const alone = (): Helper => ({ tell: makeHand((m) => hear(m), ownTime ?? {}, ownTime?.store ?? HAND_STORE.of()) });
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
  else if (word === 'lift') {
    // (At once, not with the next picture: the tab may be gone from sight, and then there is none.)
    tool.down = null;
    hold(null);
  }
  else if (word === 'back last' || word === 'back all') helper?.tell({ type: 'back', all: word === 'back all' });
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

/** Where he is, as the last picture had it, and since how many pictures he has not moved. */
const LAST = { world: '', x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: 0, cone: 0, still: 0, pours: false };
const FOOT = new Float64Array(3);
const POURS = new Float64Array(3);
/** So little (of a place) in a picture is no moving; and so many pictures without it are standing still. */
const STIRS = 0.02 * 6.1e-5;
const STOOD = 6;
/** How far about him ground carries the camera (radii: 48 places). */
const FEET = 48 * 6.1e-5;
function standing(world: string, b: CameraBasis, fovHalf: number, wide: number): void {
  const moved = Math.hypot(b.px - LAST.x, b.py - LAST.y, b.pz - LAST.z);
  LAST.still = world === LAST.world && moved < STIRS ? LAST.still + 1 : 0;
  // (The widest angle from the middle of the view to a corner of it.)
  const cone = Math.atan(Math.tan(fovHalf) * Math.hypot(1, wide));
  Object.assign(LAST, { world, x: b.px, y: b.py, z: b.pz, fx: b.fx, fy: b.fy, fz: b.fz, cone, pours: false });
}
function sees(p: Float64Array, round: number): boolean {
  const { x, y, z, fx, fy, fz, cone } = LAST;
  const far = Math.hypot(x, y, z);
  // (Over the edge of the world, whatever stands on it: three heights up.)
  const up = 1 + round + 3 * liftAt(0);
  if (Math.acos(Math.max(-1, Math.min(1, (p[0] * x + p[1] * y + p[2] * z) / far))) > Math.acos(Math.min(1, 1 / far)) + Math.acos(1 / up)) return false;
  // (What lies about his feet carries the camera: it never moves at once, in the picture or not.)
  if (far - 1 < RAYCAST_FROM && Math.hypot(p[0] - x / far, p[1] - y / far, p[2] - z / far) < FEET + round) return true;
  const [dx, dy, dz] = [p[0] - x, p[1] - y, p[2] - z];
  const d = Math.hypot(dx, dy, dz);
  if (d < round * 2) return true;
  return Math.acos(Math.max(-1, Math.min(1, (dx * fx + dy * fy + dz * fz) / d))) < cone + Math.atan((round + 3 * liftAt(0)) / d) + 0.02;
}
function whereNow(world: string): Where {
  if (LAST.world !== world) return { stands: null, pours: null, sees: () => false };
  const far = Math.hypot(LAST.x, LAST.y, LAST.z);
  FOOT[0] = LAST.x / far;
  FOOT[1] = LAST.y / far;
  FOOT[2] = LAST.z / far;
  return { stands: LAST.still >= STOOD && far - 1 < RAYCAST_FROM ? FOOT : null, pours: LAST.pours ? POURS : null, sees };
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
  // (A world somebody has shaped is worked out as soon as he comes near it, whether he has a hand out or not.)
  if (tool.on || handDoor.shaped.has(tiles.world.key)) {
    begin();
    if (!onWorld(tiles) && tool.on) return hold(null);
  }
  standing(tiles.world.key, b, fovHalf, w / h);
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
      LAST.pours = true;
      POURS.set(HIT);
    }
    if (tool.down !== null && handDoor.state.well > 0) {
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
type OwnTime = Partial<HelperTime> & { store?: HandStore };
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
  handOn.before = (wt, frame, clock) => {
    const s = shown.get(wt.world.key);
    const where = whereNow(wt.world.key);
    // (What was told while he was elsewhere is older than what comes now.)
    if (s !== undefined && later.has(wt.world.key)) {
      take(s, wt, [...(later.get(wt.world.key) as Map<number, Look>).values()]);
      later.delete(wt.world.key);
    }
    if (inbox.length > 0) {
      const got = inbox;
      inbox = [];
      for (const m of got) {
        if (m.world === wt.world.key && s !== undefined) take(s, wt, m.list, m.eased, where);
        else elsewhere(m.world, m.list);
      }
      helper?.tell({ type: 'seen' });
    }
    if (s === undefined) return false;
    wear(s, wt, clock, where);
    return lay(s, frame, LAY_MS, now);
  };
}
/** Told of a world that is not in the picture: kept for when it is again. */
const later = new Map<string, Map<number, Look>>();
function elsewhere(world: string, list: Look[]): void {
  const kept = later.get(world) ?? new Map<number, Look>();
  for (const l of list) kept.set(l.key, l);
  later.set(world, kept);
}
