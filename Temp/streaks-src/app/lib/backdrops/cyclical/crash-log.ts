import { GONE, HOLE, PLANET, SUN, type CrashEvent, type CrashWho, type Free, type Sandbox } from '../starfieldplus/powers';
import type { StarSystem } from '../starfieldplus/universe';

/**
 * CRASH MARKS (TURNS-AND-CRASHES.md, X1 and X7; Luke, 2026-12-11: "a subtle red x in thin text or purple to represent future
 * or past collisions, hover over to see the time to and from the collision ticking actively and the bodies involved, click to
 * see"; and "in more empty systems it shows more freely and in denser systems like the core, it only shows for the most
 * significant collisions or for the collision of the planet you are currently looking at"): the galaxy's record of its crashes,
 * and the pure rule for which of them are marked. PORTABLE: no browser, no clock of its own (the caller says what time it is),
 * no engine: what it reads is plain numbers and the sandbox's own types.
 *
 * A crash is written down when it happens (the sandbox tells `sb.onCrash`, STARFIELDPLUS's `collide`, the systems' collision
 * and the heart's swallow each in one line). Free bodies have a number (`Free.id`, handed out by `addFree`): a record names its
 * two by a key that stays good (`f12`, a free body; `s3`, a system's sun; `h`, the galaxy's heart).
 */

/** One of the two that met. */
export type Body = { key: string; word: string; kind: number; m: number };

export type CrashRecord = {
  n: number;
  /** The galaxy's time at the crash (sim seconds), and its own count of real seconds (what the rewind counts in). */
  t: number;
  ls: number;
  x: number;
  y: number;
  z: number;
  heavy: Body;
  light: Body;
  fast: boolean;
  outcome: CrashEvent['outcome'];
  /** The keys of the lumps the crash made. */
  made: string[];
  /** The system nearest it, for how crowded the place was. */
  system: number;
  /** How much of a crash it was (X7's weight, 0 to 1), by the lighter body. */
  weight: number;
};

/** What a mark, red (coming) or purple (past), is judged on: one shape for both, so X2's foresight uses the same rule. */
export type Candidate = {
  key: string;
  soon: boolean;
  weight: number;
  x: number;
  y: number;
  z: number;
  system: number;
  /** The keys of the two bodies, and of what it made. */
  who: [string, string];
  made: string[];
  /** The galaxy's time of the crash (past) or when it will be (coming). */
  t: number;
  /** Their words: the lighter, then the heavier. */
  words: [string, string];
  fast: boolean;
  outcome: CrashEvent['outcome'];
  /** The record's number (a past crash's order), for newest first. */
  n: number;
  /** Foresight's partial flight (not every body was flown): the mark says ABOUT and is drawn weaker. */
  about?: boolean;
};

export type Memory = Map<string, { on: boolean; level: number; hold: number; last?: Candidate }>;

export type CrashLog = {
  records: CrashRecord[];
  serial: number;
  /** The keys of every lump a crash has made (a lump is the lightest thing there is, 0.15). */
  lumps: Set<string>;
  /** The galaxy's count of real seconds, set by the caller each step (the rewind's own clock). */
  ls: number;
  memory: Memory;
};

/** The most records kept (the oldest go; the marks themselves are at most a few dozen). */
export const LOG_MOST = 400;

export const newCrashLog = (): CrashLog => ({ records: [], serial: 0, lumps: new Set(), ls: 0, memory: new Map() });

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

/** A free body's key, and a system's, and the heart's. */
export const freeKey = (id: number): string => `f${id}`;
export const systemKey = (k: number): string => `s${k}`;
export const HEART_KEY = 'h';

/** How much of a crash it is: by the LIGHTER body (a lump 0.15, a planet 0.5, a sun or a whole system 0.85), 0.15 more if it was fast, 0.1 more if the heavier is a black hole or the heart. */
export function weightOf(light: { kind: number; lump: boolean }, heavy: { kind: number; heart?: boolean }, fast: boolean): number {
  const base = light.lump ? 0.15 : light.kind === PLANET ? 0.5 : 0.85;
  return Math.min(1, base + (fast ? 0.15 : 0) + (heavy.kind === HOLE || heavy.heart === true ? 0.1 : 0));
}

function bodyOf(lumps: ReadonlySet<string>, systems: readonly StarSystem[], w: CrashWho): Body {
  if (w.heart === true) return { key: HEART_KEY, word: 'HEART', kind: HOLE, m: w.m };
  if (w.body !== null) {
    const key = freeKey(w.body.id ?? -1);
    const from = w.body.from;
    const word =
      w.body.kind === HOLE ? 'BLACK HOLE' : w.body.kind === SUN ? 'SUN' : lumps.has(key) ? 'LUMP' : from !== undefined && systems[from.k] !== undefined ? `${systems[from.k].name} ${ROMAN[from.p] ?? from.p + 1}` : 'PLANET';
    return { key, word, kind: w.body.kind, m: w.m };
  }
  return { key: systemKey(w.system), word: systems[w.system]?.name ?? 'SYSTEM', kind: SUN, m: w.m };
}

/** The system whose sun is nearest a place (-1: none). */
export function nearestSystem(sb: Sandbox, systems: readonly StarSystem[], x: number, y: number, z: number): number {
  let best = -1;
  let far = Infinity;
  for (let k = 0; k < systems.length; k += 1) {
    const d = (systems[k].x + sb.off[k * 3] - x) ** 2 + (systems[k].y + sb.off[k * 3 + 1] - y) ** 2 + (systems[k].z + sb.off[k * 3 + 2] - z) ** 2;
    if (d < far) [best, far] = [k, d];
  }
  return best;
}

/**
 * Writes a crash down. `time`: the galaxy's time now. The sandbox's `onCrash` calls this (`watchCrashes`); a check calls it
 * straight with a hand-made event.
 */
export function record(log: CrashLog, sb: Sandbox, systems: readonly StarSystem[], time: number, e: CrashEvent): CrashRecord {
  const rec = describe(log.lumps, sb, systems, time, log.ls, (log.serial += 1), e);
  for (const key of rec.made) log.lumps.add(key);
  log.records.push(rec);
  if (log.records.length > LOG_MOST) log.records.splice(0, log.records.length - LOG_MOST);
  return rec;
}

/** A crash as a record, written down or not: `lumps` are the lumps known so far (a lump's weight is the least), `n` its number. Used by the log and by foresight (a crash that has not happened yet). */
export function describe(lumps: ReadonlySet<string>, sb: Sandbox, systems: readonly StarSystem[], time: number, ls: number, n: number, e: CrashEvent): CrashRecord {
  const [a, b] = [bodyOf(lumps, systems, e.a), bodyOf(lumps, systems, e.b)];
  // The heavier is a black hole or the heart if either is one (they are what they are), else by mass.
  const holeA = e.a.heart === true || e.a.kind === HOLE;
  const holeB = e.b.heart === true || e.b.kind === HOLE;
  const aHeavy = holeA !== holeB ? holeA : e.a.m >= e.b.m;
  const [heavy, light, heavyWho, lightWho] = aHeavy ? [a, b, e.a, e.b] : [b, a, e.b, e.a];
  const made = e.lumps.map((f) => freeKey(f.id ?? -1));
  const rec: CrashRecord = {
    n,
    t: time,
    ls,
    x: e.x,
    y: e.y,
    z: e.z,
    heavy,
    light,
    fast: e.fast,
    outcome: e.outcome,
    made,
    system: nearestSystem(sb, systems, e.x, e.y, e.z),
    weight: weightOf({ kind: lightWho.kind, lump: lumps.has(light.key) }, { kind: heavyWho.kind, heart: heavyWho.heart }, e.fast),
  };
  return rec;
}

/** The sandbox tells the log of every crash (one line in `collide`, in the systems' collision and in the heart's swallow). `now`: the galaxy's time. */
export function watchCrashes(log: CrashLog, sb: Sandbox, systems: readonly StarSystem[], now: () => number): void {
  sb.onCrash = (e) => void record(log, sb, systems, now(), e);
}

/** A rewind has put the galaxy back: the crashes after that moment (the log's own real seconds, `ls`) did not happen. */
export function trimAfter(log: CrashLog, ls: number): void {
  let keep = log.records.length;
  while (keep > 0 && log.records[keep - 1].ls > ls) keep -= 1;
  log.records.length = keep;
}

/** The record as the rule judges it. */
export const candidateOf = (r: CrashRecord): Candidate => ({
  key: `c${r.n}`,
  soon: false,
  weight: r.weight,
  x: r.x,
  y: r.y,
  z: r.z,
  system: r.system,
  who: [r.light.key, r.heavy.key],
  made: r.made,
  t: r.t,
  words: [r.light.word, r.heavy.word],
  fast: r.fast,
  outcome: r.outcome,
  n: r.n,
});

// ---- X7: which marks show ----

/** How many suns round a place make it crowded (over this, 1), and how far round counts. Tuned 2026-12-11 on the home galaxy's 320 systems: at 400 units a system has 0 to 15 neighbours, the middle one 8 (the thinker's 600 over 12 put nearly every system at 1). */
export const CROWD_SUNS = 14;
export const CROWD_REACH = 400;
/** The bodies in a system's reach that make its own crowding 1. */
export const LOCAL_FULL = 40;

/**
 * How crowded a system's place is, 0 to 1: `0.6 x place + 0.4 x local`. `place`: the suns round it (until LIVING SKY's
 * `field.ts` lands, then its `stars`: this is the one function to change); `local`: what is in its own reach (its planets, and
 * the free bodies), over LOCAL_FULL, because a lone system filled with wreckage is crowded too.
 */
export function crowdOf(sb: Sandbox, systems: readonly StarSystem[], k: number): number {
  const s = systems[k];
  if (s === undefined) return 0;
  const [cx, cy, cz] = [s.x + sb.off[k * 3], s.y + sb.off[k * 3 + 1], s.z + sb.off[k * 3 + 2]];
  let near = 0;
  for (let j = 0; j < systems.length; j += 1) {
    if (j === k || sb.how[j] === GONE) continue;
    const d = Math.hypot(systems[j].x + sb.off[j * 3] - cx, systems[j].y + sb.off[j * 3 + 1] - cy, systems[j].z + sb.off[j * 3 + 2] - cz);
    if (d < CROWD_REACH) near += 1;
  }
  let local = s.planets.length;
  for (const f of sb.free) if (f.alive && Math.hypot(f.x - cx, f.y - cy, f.z - cz) < s.reach) local += 1;
  return Math.min(1, 0.6 * Math.min(1, near / CROWD_SUNS) + 0.4 * Math.min(1, local / LOCAL_FULL));
}

/** A purple mark's weight falls to half over this many seconds of the galaxy's time, so the old small ones give way first where it is busy. */
export const HALF_LIFE_S = 300;
/** A mark shown stays until its weight is this far under the floor. */
export const GIVE = 0.1;
/** Marks come and go over this long; the looked-at ones stay this long after he looks away. */
export const FADE_S = 0.3;
export const HOLD_S = 1;
/** Of everything the looked-at body brings: the most, and how strong it is drawn (others are 0.7). */
export const LOOKED_MOST = 24;
export const STRONG = 0.9;
export const PLAIN = 0.7;
/** A mark from a partial flight (some bodies left out) is drawn this strong. */
export const ABOUT = 0.4;
/** On the screen in all, besides the looked-at ones. */
export const SCREEN_MOST = 12;

export type Mode = 'smart' | 'all' | 'off';
export const MODES: readonly Mode[] = ['smart', 'all', 'off'];
/** The strip's key `[X] CRASHES`: each press goes SMART, ALL, OFF and round. */
export const CRASHES_ACTION = 'crashes';
export const nextMode = (mode: Mode): Mode => MODES[(MODES.indexOf(mode) + 1) % MODES.length];

export type Shown = Candidate & { strength: number; looked: boolean };

export type Rule = {
  mode: Mode;
  /** The galaxy's time now (sim seconds), the real seconds since the last call, and the real clock (ms). */
  now: number;
  dt: number;
  real: number;
  /** How crowded the place of a system is (`crowdOf`). */
  crowd: (system: number) => number;
  /** The keys of what is looked at: the body followed, else the inspector's, else the one held. */
  looked: readonly string[];
  memory: Memory;
};

/** A mark's weight now: a past one has aged, a coming one has not. */
export const weightNow = (c: Candidate, now: number): number => (c.soon ? c.weight : c.weight * 0.5 ** (Math.max(0, now - c.t) / HALF_LIFE_S));

/**
 * Which marks show, and how strongly (X7). SMART: a mark shows if its weight is at least 0.8 x its place's crowding (an empty
 * system shows everything, the core only the great ones); a system keeps `round(8 - 7 x crowding)` of each colour, the heaviest
 * first; what is looked at always shows ALL of its own (its coming crash, every crash it was in, and one step back: the other
 * body's earlier crashes and the one that made it) up to 24, at 0.9. ALL: every mark, at most 12 of each colour. OFF: none.
 * No flicker: a mark shown stays until its weight is 0.1 under the floor, and marks fade in and out over 0.3 s.
 */
export function showOf(cands: readonly Candidate[], rule: Rule): Shown[] {
  const mem = rule.memory;
  if (rule.mode === 'off') {
    mem.clear();
    return [];
  }
  const looked = new Set(rule.looked);
  const strong = new Set<string>();
  if (looked.size > 0) {
    const direct: Candidate[] = [];
    for (const c of cands) if (c.who.some((k) => looked.has(k)) || c.made.some((k) => looked.has(k))) direct.push(c);
    const others = new Set<string>();
    for (const c of direct) for (const k of c.who) if (!looked.has(k)) others.add(k);
    const back = cands.filter((c) => !c.soon && !direct.includes(c) && (c.who.some((k) => others.has(k)) || c.made.some((k) => others.has(k))));
    // The coming first (all of them), then the past, the latest first.
    const all = [...direct.filter((c) => c.soon), ...[...direct.filter((c) => !c.soon), ...back].sort((p, q) => q.n - p.n)].slice(0, LOOKED_MOST);
    for (const c of all) strong.add(c.key);
  }
  for (const c of cands) {
    const m = mem.get(c.key);
    if (strong.has(c.key)) mem.set(c.key, { on: true, level: m?.level ?? 0, hold: rule.real + HOLD_S * 1000 });
    else if (m !== undefined && m.hold > rule.real) strong.add(c.key);
  }
  const chosen = new Set<string>(strong);
  const rest = cands.filter((c) => !strong.has(c.key));
  const byColour: Candidate[][] = [rest.filter((c) => c.soon), rest.filter((c) => !c.soon)];
  const onScreen = [0, 0];
  for (const group of byColour) {
    const colour = group.length > 0 && group[0].soon ? 0 : 1;
    const ranked = group
      .map((c) => ({ c, w: weightNow(c, rule.now), crowd: rule.crowd(c.system) }))
      .filter(({ c, w, crowd }) => {
        if (rule.mode === 'all') return true;
        const floor = 0.8 * crowd;
        return mem.get(c.key)?.on === true ? w >= floor - GIVE : w >= floor;
      })
      .sort((p, q) => q.w - p.w || (p.c.soon ? p.c.t - q.c.t : q.c.t - p.c.t));
    const rooms = new Map<number, number>();
    for (const { c, crowd } of ranked) {
      if (onScreen[colour] >= SCREEN_MOST) break;
      const room = rule.mode === 'all' ? Infinity : Math.round(8 - 7 * crowd);
      const used = rooms.get(c.system) ?? 0;
      if (used >= room) continue;
      rooms.set(c.system, used + 1);
      onScreen[colour] += 1;
      chosen.add(c.key);
    }
  }
  const out: Shown[] = [];
  const step = rule.dt / FADE_S;
  const live = new Set<string>();
  for (const c of cands) {
    const m = mem.get(c.key) ?? { on: false, level: 0, hold: 0 };
    m.on = chosen.has(c.key);
    m.level = Math.max(0, Math.min(1, m.level + (m.on ? step : -step)));
    if (m.level > 0 || m.on) {
      mem.set(c.key, m);
      live.add(c.key);
    }
    m.last = c;
    if (m.level > 0.01) out.push({ ...c, strength: m.level * (c.about === true ? ABOUT : strong.has(c.key) ? STRONG : PLAIN), looked: strong.has(c.key) });
  }
  // What has gone from the list (a coming crash that changed, a crash a rewind took back) fades out over the same 0.3 s.
  for (const [key, m] of [...mem.entries()]) {
    if (live.has(key)) continue;
    m.on = false;
    m.level -= step;
    if (m.level <= 0 || m.last === undefined) mem.delete(key);
    else out.push({ ...m.last, strength: m.level * PLAIN, looked: false });
  }
  return out;
}

/** What a free body is known by to a record (`f12`), or null for one with no number yet (a saved scene's). */
export const keyOfFree = (f: Free): string | null => (f.id === undefined ? null : freeKey(f.id));
