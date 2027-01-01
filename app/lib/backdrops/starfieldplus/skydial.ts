/**
 * LIVING SKY part 9, THE SKY DIAL and THE GOVERNOR (`LIVING-SKY.md`, PART 9). Pure arithmetic: no clock, no Math.random, no engine.
 *
 * THE DIAL (Luke, 2026-12-11: "One SKY dial"): SPARSE (0) to RICH (100), 50 by default, saved like any knob. It scales HOW MUCH of
 * the sky there is, never WHERE: everything it governs is dealt once with a RANK, and the dial only moves the line on that rank,
 * so what shows at 30 shows at 70 in the same place, and the place still decides the rest. The functions here turn the dial into
 * each thing's amount (`clouds`, `wisps`, `depth`, `suns`), the line on a rank (`lineOf`, `shownAt`), and the easing that makes
 * turning it fade things in and out over half a second with nothing moving (`easeDial`).
 *
 * THE GOVERNOR: one place that watches the picture's time (as `CARE` does for the heart) and sheds, in the order the design gives:
 * wisps to half, then none; the gas's flow and wake (part 7) off; the clouds' samples down a third; far stars over rank 0.7 out.
 * It takes them back slower than it sheds. Suns, planets and the heart are never in it.
 */

export const SKYDIAL = { least: 0, dflt: 50, most: 100, step: 5 } as const;

/** The dial 0 to 100 as a share 0 to 1 (anything else is clamped; not a number: the default). */
export const dialShare = (dial: number | undefined): number => {
  const d = typeof dial === 'number' && Number.isFinite(dial) ? dial : SKYDIAL.dflt;
  return Math.max(0, Math.min(1, d / SKYDIAL.most));
};

/** A thing that runs `low` at 0, `mid` at 50, `high` at 100, straight between. */
const threeStops = (dial: number | undefined, low: number, mid: number, high: number): number => {
  const s = dialShare(dial);
  return s <= 0.5 ? low + (mid - low) * (s / 0.5) : mid + (high - mid) * ((s - 0.5) / 0.5);
};

/** Clouds kept (part 2): 0.6 times at SPARSE, as designed at 50, 1.3 times at RICH, of the 400 candidates in their own order. */
export const cloudsFactor = (dial: number | undefined): number => threeStops(dial, 0.6, 1, 1.3);

/** Wisp places (part 4): 48, 96, 144. The 14,000-cell cap stays. */
export const wispPlaces = (dial: number | undefined): number => Math.round(threeStops(dial, 48, 96, 144));

/** Far stars' depth (part 3): 0.6 times, 1, 1.4 times; the same 7,200 directions and ranks. */
export const starDepth = (dial: number | undefined): number => threeStops(dial, 0.6, 1, 1.4);

/** What a galaxy of each kind has at RICH (`MOST_SYSTEMS = 320`, `universe.ts`: a giant has no more to give). */
export const RICH_SUNS = { dwarf: 144, spiral: 320, giant: 320 } as const;

/** Suns (part 5): 0.6 times today's count at SPARSE, today's at 50, the RICH count at 100. Whole, and never above the RICH count. */
export const sunCount = (kind: keyof typeof RICH_SUNS, today: number, dial: number | undefined): number => {
  const rich = Math.max(today, RICH_SUNS[kind]);
  return Math.round(threeStops(dial, today * 0.6, today, rich));
};

/**
 * The suns on show (LIVING SKY part 9, SKY). A galaxy's `systems` come in rank order (the layout's own seeded shuffle, then the
 * extra suns only RICH shows, dealt last), so the suns shown are simply the first N: the dial moves a line along that order and
 * never a place. `core` is how many the galaxy has of its own (HOME: all 320), `pool` how many it was dealt (core and the extras),
 * `laid` what the phase's layer already asks (its youth and ash thin it). At 50 this is `laid` itself (as it was); the phase's
 * thinning scales all three stops alike. Whole, at least 1, at most `pool`. The suns the dial must not hide are NOT in this
 * count: they are a set beside it (`pinsFor`), shown as extras, so a visit to a far sun never fills the sky.
 */
export const sunsShown = (kind: keyof typeof RICH_SUNS, core: number, pool: number, laid: number, dial: number | undefined): number => {
  const c = Math.max(1, core);
  const f = Math.max(0, Math.min(c, laid)) / c;
  return Math.min(Math.max(1, pool), Math.max(1, Math.round(f * sunCount(kind, c, dial))));
};

/**
 * The suns the dial must not hide, written into `out` (1 each; `out` is cleared first) and the highest index (-1: none): the system
 * visited (`visit`, -1: none), `always` (HOME's five), any whose `how` is not `whole` (pushed, dwarfed or gone: the crash marks
 * of today), and any that is `moving`. Beyond `n` systems nothing is pinned. Returns the top; a set, never a prefix.
 */
export function pinsFor(out: Uint8Array, n: number, visit: number, always: ReadonlyArray<number>, how: ArrayLike<number>, whole: number, moving: ReadonlyArray<number>): number {
  out.fill(0);
  let top = -1;
  const pin = (k: number): void => {
    if (k >= 0 && k < n && out[k] === 0) out[k] = 1;
    if (k >= 0 && k < n && k > top) top = k;
  };
  pin(visit);
  for (const k of always) pin(k);
  for (let k = 0; k < n; k += 1) if (how[k] !== whole) pin(k);
  for (const k of moving) pin(k);
  return top;
}

/** How many of a galaxy's `systems` are its own (the first ones; the rest are RICH's extras): set when it is built, keyed by the array. */
const CORES = new WeakMap<object, number>();
export const setCore = (systems: object, core: number): void => {
  CORES.set(systems, core);
};
export const coreOf = (systems: ReadonlyArray<unknown>): number => CORES.get(systems) ?? systems.length;

/**
 * The line on a rank: a thing of rank `rank` (0 to 1: lower is richer, shown first) is shown while its rank is under the line.
 * `have` of `total` things shown: the line is `have / total`. A rank is dealt once and never again when the dial moves.
 */
export const lineOf = (have: number, total: number): number => (total <= 0 ? 0 : Math.max(0, Math.min(1, have / total)));

/** How shown a thing of this rank is under `line`, 0 to 1, soft over `soft` of rank (so the edge of the line is a fade, not a cut). */
export const shownAt = (rank: number, line: number, soft = 0.04): number => Math.max(0, Math.min(1, (line - rank) / soft + 0.5));

/** The dial's eased value: moves toward `target` so the whole range takes `over` seconds (0.5), and arrives exactly. */
export const easeDial = (cur: number, target: number, dt: number, over = 0.5): number => {
  const step = (SKYDIAL.most - SKYDIAL.least) * (dt / over);
  return Math.abs(target - cur) <= step ? target : cur + Math.sign(target - cur) * step;
};

/* ------------------------------------------------------------------ the governor */

/** What the governor holds: how long a picture takes (smoothed), how long it has been slow or quick, and how far it has shed. */
export type Governor = { took: number; slowFor: number; quickFor: number; level: number; ground: number; groundSlowFor: number; groundQuickFor: number; groundAway: number; groundTook: number; /** AUTO EVERYWHERE (OMEGA's, `cyclical/auto-near.ts`): how much of the night sky's faintest specks is kept (unset: all). */ night?: number };
export const newGovernor = (): Governor => ({ took: 0, slowFor: 0, quickFor: 0, level: 0, ground: 0, groundSlowFor: 0, groundQuickFor: 0, groundAway: 0, groundTook: 0 });

/** Milliseconds a picture may take (`slow`) before it sheds, and under which (`quick`) it takes back; and for how long (seconds). */
export const GOVERN = { slow: 22, quick: 15, shedAfter: 0.4, backAfter: 4, most: 5, smooth: 0.15 } as const;

/**
 * ROUND EIGHT's ground steps down on its own counters, in this same governor and at its thresholds (22 ms, 15 ms: measured on the gaming PC at 1920x1080 with round
 * eight on, the whole picture takes 16 to 19 ms over the ground, so a lower trigger would take the PC's own ground away): over `slow` for `shedAfter` seconds while the
 * camera is in the wide cell-by-cell band, the ground goes one step (0 as judged, 1 today's narrow band, 2 none; most 2); under `quick` for `backAfter` seconds, one step
 * back (the climb costs about 3 ms, so it ends well under `slow`). The sky's own levels move on the same time, separately.
 * It steps down only when the ground's OWN draw is at least `share` of the picture's time (smoothed like it): a picture slow because of other work on the machine
 * (a build beside it) or because of the sky, not the ground, gains nothing from a plainer ground.
 * EVERY WORLD BEGINS WHOLE: once the camera has been out of the band for `leaves` seconds the step is let go, all at once (up there the ground looks the same at every step). It could only climb
 * back over the ground, 4 s a step, so after one heavy world all the later ones were drawn plainer. A second, not at once: whoever hovers at the band's edge would see the ground change to and fro.
 */
export const GROUND_GOVERN = { slow: GOVERN.slow, quick: GOVERN.quick, most: 2, share: 0.4, leaves: 1 } as const;

/** What each level sheds: wisps to half (1), none (2); part 7 off (3); the clouds' samples down a third (4); far stars over rank 0.7 out (5). */
export type Shed = { wisps: number; flow: boolean; samples: number; starRank: number };
export const shedOf = (level: number): Shed => ({
  wisps: level >= 2 ? 0 : level >= 1 ? 0.5 : 1,
  flow: level < 3,
  samples: level >= 4 ? 2 / 3 : 1,
  starRank: level >= 5 ? 0.7 : 1,
});

/**
 * One picture that took `ms` milliseconds, `dt` seconds after the last. Level goes up one when the smoothed time has been over
 * `slow` for `shedAfter` seconds, and down one when it has been under `quick` for `backAfter` (slower than it sheds). Returns the level.
 * `near`: the terrain's camera is in round eight's wide band this picture (DrawStats.near); the ground's step moves only then.
 * `groundMs`: how long the terrain's draw alone took in this picture (-1: not told, the whole picture's time is judged).
 */
export function stepGovernor(g: Governor, ms: number, dt: number, near = false, groundMs = -1): number {
  g.took += (Math.min(ms, 4 * GOVERN.slow) - g.took) * (g.took === 0 ? 0.5 : GOVERN.smooth);
  if (groundMs >= 0) g.groundTook += (Math.min(groundMs, 4 * GOVERN.slow) - g.groundTook) * (g.groundTook === 0 ? 0.5 : GOVERN.smooth);
  if (near) {
    g.groundAway = 0;
    const groundIsIt = groundMs < 0 || g.groundTook >= GROUND_GOVERN.share * g.took;
    if (g.took > GROUND_GOVERN.slow && groundIsIt) {
      g.groundSlowFor += dt;
      g.groundQuickFor = 0;
      if (g.groundSlowFor >= GOVERN.shedAfter && g.ground < GROUND_GOVERN.most) {
        g.ground += 1;
        g.groundSlowFor = 0;
      }
    } else if (g.took < GROUND_GOVERN.quick) {
      g.groundQuickFor += dt;
      g.groundSlowFor = 0;
      if (g.groundQuickFor >= GOVERN.backAfter && g.ground > 0) {
        g.ground -= 1;
        g.groundQuickFor = 0;
      }
    } else {
      g.groundSlowFor = 0;
      g.groundQuickFor = 0;
    }
  } else {
    g.groundAway += dt;
    if (g.groundAway >= GROUND_GOVERN.leaves) {
      g.ground = 0;
      g.groundSlowFor = 0;
      g.groundQuickFor = 0;
    }
  }
  if (g.took > GOVERN.slow) {
    g.slowFor += dt;
    g.quickFor = 0;
    if (g.slowFor >= GOVERN.shedAfter && g.level < GOVERN.most) {
      g.level += 1;
      g.slowFor = 0;
    }
  } else if (g.took < GOVERN.quick) {
    g.quickFor += dt;
    g.slowFor = 0;
    if (g.quickFor >= GOVERN.backAfter && g.level > 0) {
      g.level -= 1;
      g.quickFor = 0;
    }
  } else {
    g.slowFor = 0;
    g.quickFor = 0;
  }
  return g.level;
}
