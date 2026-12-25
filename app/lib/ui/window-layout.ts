/**
 * Where the docked windows sit on a desktop: their boxes, their groups, their stacking - and the rules
 * that move them.
 *
 * Every `DockWindow` reads its own entry out of this one module-level store with
 * `useSyncExternalStore`, the arrangement `window-slot.ts` explains: a window being dragged re-renders
 * the windows that moved and nothing else, and above all not the board underneath. Nothing here is a
 * React context.
 *
 * **Desktop only.** Below the `sm` breakpoint the windows are bottom sheets and none of this applies;
 * `DockWindow` does not even ask. A saved layout is never read on a phone.
 *
 * The behaviour, in the order SPEC-windows.md lists it:
 *
 *   SNAP     while a window (or its group) is dragged, an edge within `SNAP` px of another window's edge
 *            jumps flush to it, and tops and sides line up. Only other windows attract; the screen edges
 *            do not, and there are no half-screen zones.
 *   GROUP    dropped flush against another window, the two become a group: one `group` id on both. A
 *            group moves as one and comes to the front as one.
 *   SHAKE    side to side while dragging, fast enough (`isShake`), and the dragged window leaves its group
 *            and carries on alone. `detachWindow` is the same thing from a key, for a hand that cannot
 *            shake a mouse.
 *   RESIZE   any edge or corner. An edge shared with neighbours in the group is a *splitter*: moving it
 *            grows one side and shrinks the other, so the group stays flush with no gap and no overlap,
 *            and it stops at the first window's minimum.
 *   MAXIMISE fills the area under the top bar; the second press puts it back - into its group, if it is
 *            still flush with it. Filled, it has no edges to size it by; pulled by its title line, it takes its old
 *            size under the pointer. The old size is never lost to anything but the reader moving or sizing it.
 *   REMEMBER one layout per screen shape (`bucketFor`), handed to the saver at most once a second, after a
 *            drag or resize finishes rather than on every pixel.
 *
 * The geometry is exported as plain functions so a check can hold it without a browser.
 */

export type WindowRect = { x: number; y: number; w: number; h: number };
export type WindowSize = { w: number; h: number };

/** Screen shapes, by width ÷ height. Each keeps its own layout. */
export type ScreenBucket = 'tall' | 'standard' | 'wide';

/** What a window says about itself when it opens. */
export type WindowSpec = {
  /** Below this the window's contents break, so a resize stops here. */
  min: WindowSize;
  /** Its size before anybody has touched it. Clipped to the screen. */
  size: WindowSize;
  /** Which corner it starts in: the upper right, or the lower right over the player bar. */
  dock: 'top' | 'bottom';
  /** Opens filling the usable screen (the stream room, whose video wants all of it), rather than 78% of it. */
  fill?: boolean;
  /**
   * Opens as tall as `size` asks, up to all the room between the top bar and the player bar, rather than 78% of the screen
   * (PREFERENCES and a background's settings, Luke 2026-11-17: taller by default, no scrolling). It starts just under the top
   * bar whichever corner it docks in.
   */
  tall?: boolean;
  /**
   * Kept above the bar along the foot (the stream room, `DockWindow`'s `aboveBottomBar`). It is drawn no lower than
   * that bar whatever its box says, lifted whole rather than shortened, so picked up or resized it is first made the box
   * it is drawn in (`rectAboveBar`) and then moves as one piece, its foot stopping at the bar (SPEC-rooms-your-room.md,
   * part 2; Luke, 2026-11-16: it must not shrink against the bar).
   */
  aboveBar?: boolean;
};

/** One window, as stored: enough to put it back. */
export type SavedWindow = {
  rect: WindowRect;
  group: string | null;
  open: boolean;
  /** Set while maximised: where it was, and which group it was in. */
  restore: { rect: WindowRect; group: string | null } | null;
};

/** One screen shape's layout. `screen` is the viewport it was saved on, which `fitLayout` reads. */
export type SavedBucket = {
  screen: WindowSize;
  windows: Record<string, SavedWindow>;
  /** Back to front. */
  order: string[];
  /** The pop-up windows' sizes and places (`PopoutWindow`), by name, oldest first; absent while there are none. */
  popouts?: Record<string, PopoutMemory>;
};

/**
 * Where a pop-up window (`PopoutWindow`, the dialogues) was left: `x`/`y` how far it was dragged from where it opens, `w`/`h`
 * the size it was resized to, or `null` for the size it comes in (R1202-12 THE DOCK step 3; Luke, 2026-12-02: "windows
 * remember how they are resized by the user"). Kept per screen shape, beside the docked windows, so it follows an account to
 * any computer and a guest's stays in the browser.
 */
export type PopoutMemory = { x: number; y: number; w: number | null; h: number | null };

/** How many pop-ups one screen shape remembers: the latest used win, so a title with a name in it cannot fill the row. */
export const POPOUT_MEMORY_MAX = 40;
/** The longest name a pop-up is remembered by (titles are a few words); a longer one is not kept, so the row stays small. */
export const POPOUT_NAME_MAX = 80;

/** Everything one person (or one guest browser) has saved: one layout per screen shape. */
export type SavedLayouts = Partial<Record<ScreenBucket, SavedBucket>>;

/** A window as `DockWindow` draws it. Identity-stable between writes that do not touch it. */
export type LiveWindow = SavedWindow & {
  /** Stacking order above the base: 0 is the back. */
  z: number;
  /** In a group with at least one other *open* window - which is what lights the detach key. */
  grouped: boolean;
  /** Bumped when it detaches, so the frame can flicker once. */
  flash: number;
};

type LayoutState = {
  /** False until the saved layouts have been read (or have failed to be). Windows wait for it. */
  ready: boolean;
  bucket: ScreenBucket;
  viewport: WindowSize;
  /** Where the usable area starts: the bottom of the guest strip, or 0. */
  top: number;
  windows: Record<string, LiveWindow>;
};

/* -------------------------------------------------------------------------------------------------
 * Numbers worth tuning
 * ---------------------------------------------------------------------------------------------- */

/** How close, in px, an edge has to come before it jumps flush. */
export const SNAP = 10;
/** The title bar's height: the part of a window that must stay on screen. */
export const TITLE_BAR = 28;
/** Two edges this close count as touching. Positions are whole pixels, so this is only rounding. */
const TOUCH = 1;
/**
 * A shake: this many changes of direction, each after a swing of at least `SHAKE_SWING` px, all inside
 * `SHAKE_WINDOW` ms. Four turns in 0.7s is two full wiggles - a straight drag, however fast, never turns
 * at all, so it never trips it. It was 0.5s, which a quick deliberate shake could miss (measured: a
 * six-swing shake takes 350-400ms of pointer events, and a busy machine stretched it past the limit), and
 * which the spec already warned would be awkward on a trackpad.
 */
export const SHAKE_TURNS = 4;
export const SHAKE_SWING = 14;
export const SHAKE_WINDOW = 700;
/** The `sm` breakpoint: narrower than this is a phone, and has no layout. */
export const PHONE_BELOW = 640;
/** The least time between two saves. */
export const SAVE_EVERY = 1000;
/** How far a filled window's title line is pulled before it gives up the fill: past the tremble of a double press. */
export const PULL_FREE = 16;

/** Width ÷ height: below 1.45 is tall/square (4:3, 5:4), up to 1.95 is standard (16:10, 16:9), above is wide. */
export function bucketFor(width: number, height: number): ScreenBucket {
  const ratio = width / Math.max(1, height);
  if (ratio < 1.45) return 'tall';
  if (ratio < 1.95) return 'standard';
  return 'wide';
}

/* -------------------------------------------------------------------------------------------------
 * Geometry
 * ---------------------------------------------------------------------------------------------- */

function overlaps(a0: number, a1: number, b0: number, b1: number): boolean {
  return a0 < b1 - TOUCH && b0 < a1 - TOUCH;
}

/** Edge to edge, with some length of the edge actually shared - a corner touching a corner is not flush. */
export function areFlush(a: WindowRect, b: WindowRect): boolean {
  const sideBySide =
    (Math.abs(a.x + a.w - b.x) <= TOUCH || Math.abs(b.x + b.w - a.x) <= TOUCH) && overlaps(a.y, a.y + a.h, b.y, b.y + b.h);
  const stacked =
    (Math.abs(a.y + a.h - b.y) <= TOUCH || Math.abs(b.y + b.h - a.y) <= TOUCH) && overlaps(a.x, a.x + a.w, b.x, b.x + b.w);

  return sideBySide || stacked;
}

/**
 * The nudge that makes a dragged set of windows snap, given how far the pointer moved them.
 *
 * Each axis is settled on its own: the nearest candidate within `SNAP` wins, and none means the drag is
 * left alone. On the x axis a candidate is either *flush* (my left to your right, my right to your left,
 * when we share some height) or *aligned* (left to left, right to right, when one of us sits on top of the
 * other). The y axis is the same turned through ninety degrees.
 */
export function snapOffset(moving: WindowRect[], others: WindowRect[], dx: number, dy: number): { dx: number; dy: number } {
  let bestX: number | null = null;
  let bestY: number | null = null;
  const consider = (best: number | null, candidate: number) =>
    Math.abs(candidate) <= SNAP && (best === null || Math.abs(candidate) < Math.abs(best)) ? candidate : best;

  for (const start of moving) {
    const m = { x: start.x + dx, y: start.y + dy, w: start.w, h: start.h };

    for (const o of others) {
      const shareHeight = m.y < o.y + o.h && o.y < m.y + m.h;
      const shareWidth = m.x < o.x + o.w && o.x < m.x + m.w;
      const nearVertically = Math.abs(m.y - (o.y + o.h)) <= SNAP || Math.abs(o.y - (m.y + m.h)) <= SNAP;
      const nearHorizontally = Math.abs(m.x - (o.x + o.w)) <= SNAP || Math.abs(o.x - (m.x + m.w)) <= SNAP;

      if (shareHeight) {
        bestX = consider(bestX, o.x + o.w - m.x);
        bestX = consider(bestX, o.x - (m.x + m.w));
      }
      if (nearVertically && (shareWidth || nearHorizontally)) {
        bestX = consider(bestX, o.x - m.x);
        bestX = consider(bestX, o.x + o.w - (m.x + m.w));
      }
      if (shareWidth) {
        bestY = consider(bestY, o.y + o.h - m.y);
        bestY = consider(bestY, o.y - (m.y + m.h));
      }
      if (nearHorizontally && (shareHeight || nearVertically)) {
        bestY = consider(bestY, o.y - m.y);
        bestY = consider(bestY, o.y + o.h - (m.y + m.h));
      }
    }
  }

  return { dx: dx + (bestX ?? 0), dy: dy + (bestY ?? 0) };
}

/**
 * A window kept above the bar along the foot (`WindowSpec.aboveBar`), as it is drawn. `floor` is how far down the screen
 * its foot may reach, `top` how far up its top may go. A foot under the bar (the bar grew, or the box was saved that way)
 * is lifted to it whole: the window moves up, keeping its height (Luke, 2026-11-16: dragged against the panel at the
 * bottom it "must not shrink"). Only a window taller than all the room between `top` and the bar is shortened, from the
 * top down to the bar. Never under its own least height. `DockWindow` draws it by the same sum.
 */
export function rectAboveBar(rect: WindowRect, floor: number, min: WindowSize, top = 0): WindowRect {
  if (rect.y + rect.h <= floor) return rect;
  const y = Math.max(top, Math.min(rect.y, floor - rect.h));
  const h = Math.max(Math.min(rect.h, floor - y), Math.min(min.h, rect.h));
  return y === rect.y && h === rect.h ? rect : { ...rect, y, h };
}

/**
 * The furthest a set of windows may travel: every one stays wholly across the screen, title bar below `top`.
 * `floors`, one per window or null: that window's foot goes no lower than this (the bar along the foot).
 */
export function clampOffset(
  moving: WindowRect[],
  dx: number,
  dy: number,
  viewport: WindowSize,
  top: number,
  floors: readonly (number | null)[] = [],
): { dx: number; dy: number } {
  let minDx = -Infinity;
  let maxDx = Infinity;
  let minDy = -Infinity;
  let maxDy = Infinity;

  moving.forEach((r, index) => {
    minDx = Math.max(minDx, -r.x);
    maxDx = Math.min(maxDx, viewport.w - (r.x + r.w));
    minDy = Math.max(minDy, top - r.y);
    maxDy = Math.min(maxDy, viewport.h - TITLE_BAR - r.y);
    const floor = floors[index] ?? null;
    if (floor !== null) maxDy = Math.min(maxDy, floor - (r.y + r.h));
  });

  // A set already wider than the screen cannot satisfy both sides; the left edge wins, so the title
  // bar's text is the part that stays reachable.
  const clamp = (value: number, lo: number, hi: number) => (lo > hi ? lo : Math.min(hi, Math.max(lo, value)));

  return { dx: clamp(dx, minDx, maxDx), dy: clamp(dy, minDy, maxDy) };
}

/**
 * Tracks the pointer's x while a drag runs, and says when it has been shaken.
 *
 * A change of direction only counts after a real swing (`SHAKE_SWING`), so the jitter of a hand holding
 * still - a pixel either way - never adds up to a shake.
 */
export function createShakeTracker() {
  let lastX: number | null = null;
  let anchorX = 0;
  let direction = 0;
  let turns: number[] = [];

  return {
    /** Feeds one pointer position; true once the drag has been shaken. */
    feed(x: number, time: number): boolean {
      if (lastX === null) {
        lastX = x;
        anchorX = x;
        return false;
      }

      const step = x - lastX;
      if (Math.abs(step) < 1) return false;

      const heading = Math.sign(step);
      if (direction !== 0 && heading !== direction) {
        if (Math.abs(lastX - anchorX) >= SHAKE_SWING) turns.push(time);
        anchorX = lastX;
      }
      direction = heading;
      lastX = x;
      turns = turns.filter((t) => time - t <= SHAKE_WINDOW);

      return turns.length >= SHAKE_TURNS;
    },
    reset() {
      lastX = null;
      direction = 0;
      turns = [];
    },
  };
}

/** Which edges a resize grip moves. */
export type ResizeEdges = { left?: boolean; right?: boolean; top?: boolean; bottom?: boolean };

type Sized = { id: string; rect: WindowRect; min: WindowSize };

/**
 * Moves one shared edge, as a splitter: the windows before the line grow, the ones after it shrink (or
 * the other way round), so whatever was flush stays flush.
 *
 * `line` is the edge's current position, `axis` says whether it is a vertical line (x) or a horizontal one
 * (y), and `side` says which side of it the grabbed window is on. The windows on the line are found by
 * walking from the grabbed window across to its flush neighbours and back, so a window that merely
 * happens to share the coordinate, elsewhere on the screen, is not dragged along.
 *
 * The move is clamped so nobody goes below their minimum and nothing crosses the screen's edge.
 */
export function moveLine(
  windows: Sized[],
  grabbed: string,
  axis: 'x' | 'y',
  side: 'before' | 'after',
  delta: number,
  bounds: { lo: number; hi: number },
): { rects: Record<string, WindowRect>; applied: number } {
  const pos = (r: WindowRect) => (axis === 'x' ? r.x : r.y);
  const len = (r: WindowRect) => (axis === 'x' ? r.w : r.h);
  const crossStart = (r: WindowRect) => (axis === 'x' ? r.y : r.x);
  const crossLen = (r: WindowRect) => (axis === 'x' ? r.h : r.w);
  const minLen = (s: Sized) => (axis === 'x' ? s.min.w : s.min.h);

  const self = windows.find((s) => s.id === grabbed);
  if (self === undefined) return { rects: {}, applied: 0 };

  const line = side === 'before' ? pos(self.rect) + len(self.rect) : pos(self.rect);
  const before = new Map<string, Sized>(); // windows whose far edge is the line
  const after = new Map<string, Sized>(); // windows whose near edge is the line
  (side === 'before' ? before : after).set(self.id, self);

  const touchesAcross = (a: WindowRect, b: WindowRect) =>
    overlaps(crossStart(a), crossStart(a) + crossLen(a), crossStart(b), crossStart(b) + crossLen(b));

  // Walk the line: a window on one side pulls in every window on the other side that shares some of its
  // length, and so on until nothing new is found.
  let grew = true;
  while (grew) {
    grew = false;
    for (const s of windows) {
      if (before.has(s.id) || after.has(s.id)) continue;
      const endsHere = Math.abs(pos(s.rect) + len(s.rect) - line) <= TOUCH;
      const startsHere = Math.abs(pos(s.rect) - line) <= TOUCH;
      if (startsHere && [...before.values()].some((b) => touchesAcross(b.rect, s.rect))) {
        after.set(s.id, s);
        grew = true;
      } else if (endsHere && [...after.values()].some((a) => touchesAcross(a.rect, s.rect))) {
        before.set(s.id, s);
        grew = true;
      }
    }
  }

  // How far the line may go: windows before it can shrink to their minimum, windows after it likewise,
  // and neither may be pushed off the screen.
  let lo = bounds.lo - line;
  let hi = bounds.hi - line;
  for (const b of before.values()) lo = Math.max(lo, minLen(b) - len(b.rect));
  for (const a of after.values()) hi = Math.min(hi, len(a.rect) - minLen(a));

  const applied = lo > hi ? 0 : Math.round(Math.min(hi, Math.max(lo, delta)));
  const rects: Record<string, WindowRect> = {};

  for (const b of before.values()) {
    rects[b.id] = axis === 'x' ? { ...b.rect, w: b.rect.w + applied } : { ...b.rect, h: b.rect.h + applied };
  }
  for (const a of after.values()) {
    rects[a.id] =
      axis === 'x'
        ? { ...a.rect, x: a.rect.x + applied, w: a.rect.w - applied }
        : { ...a.rect, y: a.rect.y + applied, h: a.rect.h - applied };
  }

  return { rects, applied };
}

/** Splits a set of windows into the pieces that are actually touching. */
export function connectedPieces(rects: { id: string; rect: WindowRect }[]): string[][] {
  const seen = new Set<string>();
  const pieces: string[][] = [];

  for (const start of rects) {
    if (seen.has(start.id)) continue;
    const piece: string[] = [];
    const stack = [start];
    seen.add(start.id);
    while (stack.length > 0) {
      const next = stack.pop()!;
      piece.push(next.id);
      for (const other of rects) {
        if (!seen.has(other.id) && areFlush(next.rect, other.rect)) {
          seen.add(other.id);
          stack.push(other);
        }
      }
    }
    pieces.push(piece);
  }

  return pieces;
}

/**
 * Brings a layout saved on one screen onto another of the same shape.
 *
 * A group is moved and shrunk as one block, so it arrives together: shrunk only when it really does not
 * fit (and never below a window's minimum), then slid back on screen. A layout saved on a smaller screen is
 * left exactly where it was.
 */
export function fitWindows(
  windows: Record<string, SavedWindow>,
  specs: Record<string, WindowSpec>,
  viewport: WindowSize,
  top: number,
): Record<string, SavedWindow> {
  const out: Record<string, SavedWindow> = { ...windows };
  const blocks = new Map<string, string[]>();

  for (const id of Object.keys(windows)) {
    const key = windows[id].group ?? `solo:${id}`;
    blocks.set(key, [...(blocks.get(key) ?? []), id]);
  }

  const areaH = Math.max(TITLE_BAR, viewport.h - top);

  for (const ids of blocks.values()) {
    const rects = ids.map((id) => windows[id].rect);
    const bx = Math.min(...rects.map((r) => r.x));
    const by = Math.min(...rects.map((r) => r.y));
    const bw = Math.max(...rects.map((r) => r.x + r.w)) - bx;
    const bh = Math.max(...rects.map((r) => r.y + r.h)) - by;
    const scale = Math.min(1, viewport.w / bw, areaH / bh);

    const scaled = ids.map((id) => {
      const r = windows[id].rect;
      if (scale >= 1) return { id, rect: r };
      const min = specs[id]?.min ?? { w: 160, h: 120 };
      return {
        id,
        rect: {
          x: Math.round(bx + (r.x - bx) * scale),
          y: Math.round(by + (r.y - by) * scale),
          w: Math.max(Math.min(min.w, viewport.w), Math.round(r.w * scale)),
          h: Math.max(Math.min(min.h, areaH), Math.round(r.h * scale)),
        },
      };
    });

    const nx = Math.min(...scaled.map((s) => s.rect.x));
    const ny = Math.min(...scaled.map((s) => s.rect.y));
    const nr = Math.max(...scaled.map((s) => s.rect.x + s.rect.w));
    const nb = Math.max(...scaled.map((s) => s.rect.y + s.rect.h));
    let dx = 0;
    let dy = 0;
    if (nr > viewport.w) dx = viewport.w - nr;
    if (nx + dx < 0) dx = -nx;
    if (nb > viewport.h) dy = viewport.h - nb;
    if (ny + dy < top) dy = top - ny;

    for (const s of scaled) {
      out[s.id] = { ...windows[s.id], rect: { ...s.rect, x: s.rect.x + dx, y: s.rect.y + dy } };
    }
  }

  // A maximised window fills whatever screen it is on now.
  for (const id of Object.keys(out)) {
    if (out[id].restore !== null) out[id] = { ...out[id], rect: { x: 0, y: top, w: viewport.w, h: viewport.h - top } };
  }

  return out;
}

/**
 * The old box of a filled window, ready to go back to. As it was, wherever a hand could have left it (it may hang off the foot
 * of the screen, its title line still on it). `was` is the screen it was filled on: on a smaller one it is brought wholly on
 * screen, shortened or narrowed only if it really does not fit.
 */
export function boxToReturnTo(rect: WindowRect, viewport: WindowSize, top: number, was: WindowSize | undefined): WindowRect {
  const w = Math.min(rect.w, viewport.w);
  const h = Math.min(rect.h, Math.max(TITLE_BAR, viewport.h - top));
  const smaller = was !== undefined && (viewport.w < was.w || viewport.h < was.h);
  const x = Math.max(0, Math.min(viewport.w - w, rect.x));
  const y = Math.max(top, Math.min(viewport.h - (smaller ? h : TITLE_BAR), rect.y));
  return { x, y, w, h };
}

/** Where a window goes when nobody has put it anywhere: the corner it always used. */
export function defaultRect(spec: WindowSpec, viewport: WindowSize, top: number): WindowRect {
  const w = Math.min(spec.size.w, viewport.w - 24);
  const areaH = viewport.h - top;
  if (spec.fill === true) {
    const y = top + 8;
    return { x: Math.max(0, viewport.w - 8 - w), y, w, h: Math.max(Math.min(spec.min.h, areaH), viewport.h - y - 8) };
  }
  const x = viewport.w - 8 - w;
  if (spec.tall === true) {
    // Its foot no lower than the one a lower-corner window keeps, clear of the player bar (112px).
    const y = top + 8;
    const h = Math.max(Math.min(spec.min.h, areaH), Math.min(spec.size.h, viewport.h - 112 - y));
    return { x: Math.max(0, x), y: spec.dock === 'top' ? y : Math.max(y, viewport.h - 112 - h), w, h };
  }
  const h = Math.max(Math.min(spec.min.h, areaH), Math.min(spec.size.h, Math.round(areaH * 0.78)));
  // The upper corner sits 64px down, as the docked windows always have; the lower one sits clear of the
  // player bar (112px), and never above the usable area.
  const y = spec.dock === 'top' ? Math.max(top + 8, 64) : Math.max(top + 8, viewport.h - 112 - h);

  return { x: Math.max(0, x), y, w, h };
}

/* -------------------------------------------------------------------------------------------------
 * The store
 * ---------------------------------------------------------------------------------------------- */

const specs: Record<string, WindowSpec> = {};
let saved: SavedLayouts = {};
let order: string[] = [];
/**
 * The windows folded away just now (`setWindowAway`): still open, but out of sight - no part of a group's drag or resize,
 * nothing to snap to, no box set on them from outside, and saved as shut, so that none pops up by itself after a reload.
 */
const away = new Set<string>();
/** The screen each filled window was filled on (`boxToReturnTo`). */
const filledOn = new Map<string, WindowSize>();
/** The current screen shape's pop-up memory (`PopoutMemory`), oldest first. */
let popouts: Record<string, PopoutMemory> = {};
let saver:((layouts: SavedLayouts) => void) | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let lastSave = 0;

let state: LayoutState = {
  ready: false,
  bucket: 'standard',
  viewport: { w: 1440, h: 900 },
  top: 0,
  windows: {},
};
const listeners = new Set<() => void>();

export function subscribeToWindowLayout(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function windowLayoutState(): LayoutState {
  return state;
}

/** One window's entry, for its own `useSyncExternalStore`. `undefined` until it has opened once. */
export function liveWindow(id: string): LiveWindow | undefined {
  return state.windows[id];
}

export function layoutReady(): boolean {
  return state.ready;
}

function sameRect(a: WindowRect, b: WindowRect): boolean {
  return a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
}

function sameRestore(a: SavedWindow['restore'], b: SavedWindow['restore']): boolean {
  if (a === null || b === null) return a === b;
  return a.group === b.group && sameRect(a.rect, b.rect);
}

/**
 * Writes the windows, working out the derived fields (stacking, grouped) and keeping every entry that did
 * not change the *same object*, which is what lets an unmoved window skip its render.
 */
function write(next: Record<string, SavedWindow>, patch: Partial<Omit<LayoutState, 'windows'>> = {}, flashed?: string) {
  order = [...order.filter((id) => id in next), ...Object.keys(next).filter((id) => !order.includes(id))];

  const openPerGroup = new Map<string, number>();
  for (const [id, w] of Object.entries(next)) {
    if (w.open && w.group !== null && !away.has(id)) openPerGroup.set(w.group, (openPerGroup.get(w.group) ?? 0) + 1);
  }

  const windows: Record<string, LiveWindow> = {};
  for (const id of Object.keys(next)) {
    const w = next[id];
    const prev = state.windows[id];
    const z = order.indexOf(id);
    const grouped = w.open && !away.has(id) && w.group !== null && (openPerGroup.get(w.group) ?? 0) >= 2;
    const flash = (prev?.flash ?? 0) + (flashed === id ? 1 : 0);
    const unchanged =
      prev !== undefined &&
      sameRect(prev.rect, w.rect) &&
      prev.group === w.group &&
      prev.open === w.open &&
      sameRestore(prev.restore, w.restore) &&
      prev.z === z &&
      prev.grouped === grouped &&
      prev.flash === flash;
    windows[id] = unchanged ? prev : { rect: w.rect, group: w.group, open: w.open, restore: w.restore, z, grouped, flash };
  }

  state = { ...state, ...patch, windows };
  for (const listener of listeners) listener();
}

function plain(): Record<string, SavedWindow> {
  const out: Record<string, SavedWindow> = {};
  for (const [id, w] of Object.entries(state.windows)) {
    out[id] = { rect: w.rect, group: w.group, open: w.open, restore: w.restore };
  }
  return out;
}

/** The current bucket, as it would be saved. */
function snapshotBucket(): SavedBucket {
  const windows = plain();
  for (const id of away) if (windows[id] !== undefined) windows[id] = { ...windows[id], open: false };
  const bucket: SavedBucket = { screen: { ...state.viewport }, windows, order: [...order] };
  if (Object.keys(popouts).length > 0) bucket.popouts = { ...popouts };
  return bucket;
}

/** Where the pop-up called `name` was left on this screen shape, if it was moved or resized before. */
export function popoutMemory(name: string): PopoutMemory | undefined {
  // Its own names only: a pop-up called "constructor" must not find the object's inherited function.
  return Object.prototype.hasOwnProperty.call(popouts, name) ? popouts[name] : undefined;
}

/**
 * A pop-up was moved or resized: remember it (the latest at the end, the oldest dropped past `POPOUT_MEMORY_MAX`) and save
 * with the windows. Nothing is kept from a phone-width screen, where pop-ups fill the width (`saveNow` refuses those too).
 */
export function rememberPopout(name: string, memory: PopoutMemory): void {
  if (phoneWidthNow() || name.length === 0 || name.length > POPOUT_NAME_MAX) return;
  const rest = { ...popouts };
  delete rest[name];
  const names = Object.keys(rest);
  for (const old of names.slice(0, Math.max(0, names.length - (POPOUT_MEMORY_MAX - 1)))) delete rest[old];
  popouts = { ...rest, [name]: { ...memory } };
  scheduleSave();
}

/** Everything saved, with the current bucket brought up to date. */
export function currentLayouts(): SavedLayouts {
  return { ...saved, [state.bucket]: snapshotBucket() };
}

/**
 * Whether the screen is phone-width right now. A desktop browser narrowed below `sm` turns its windows
 * into bottom sheets, which unmount and close - and none of that may be saved into a desktop layout.
 */
function phoneWidthNow(): boolean {
  return typeof window !== 'undefined' && window.innerWidth < PHONE_BELOW;
}

function saveNow() {
  if (phoneWidthNow()) return;
  lastSave = Date.now();
  saved = currentLayouts();
  saver?.(saved);
}

/** Hands the layouts to the saver - at most once per `SAVE_EVERY`, and never before they were read. */
function scheduleSave() {
  if (!state.ready || saver === null || phoneWidthNow()) return;
  if (saveTimer !== null) return;

  const wait = Math.max(0, lastSave + SAVE_EVERY - Date.now());
  saveTimer = setTimeout(() => {
    saveTimer = null;
    saveNow();
  }, wait);
}

/** Saves now, if a save is waiting: called as the page goes away. */
export function flushLayoutSave(): void {
  if (saveTimer === null) return;
  clearTimeout(saveTimer);
  saveTimer = null;
  saveNow();
}

export function setLayoutSaver(next: ((layouts: SavedLayouts) => void) | null): void {
  if (saveTimer !== null) clearTimeout(saveTimer);
  saveTimer = null;
  saver = next;
}

/** A group id nobody else has: it is saved, so it has to survive between visits. */
function newGroupId(): string {
  return `g${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

/** The window plus everyone open in its group: what a drag moves and a click raises. */
function members(id: string, windows = state.windows): string[] {
  const group = windows[id]?.group ?? null;
  if (group === null) return [id];
  // The grabbed window first: a drag treats `ids[0]` as the one in the hand.
  return [id, ...Object.keys(windows).filter((other) => other !== id && windows[other].open && !away.has(other) && windows[other].group === group)];
}

/** Rejoins a window to its saved group only if it still sits flush against an open member of it. */
function settleGroup(id: string, windows: Record<string, SavedWindow>): string | null {
  const w = windows[id];
  if (w.group === null) return null;
  const flushWithGroup = Object.keys(windows).some(
    (other) => other !== id && windows[other].open && windows[other].group === w.group && areFlush(w.rect, windows[other].rect),
  );
  return flushWithGroup ? w.group : null;
}

/** A window describes itself. Called on every open; the latest description wins. */
export function registerWindow(id: string, spec: WindowSpec): void {
  specs[id] = spec;
}

/** The windows actually drawn right now, as opposed to the ones the store merely believes open. */
const mounted = new Set<string>();

/** A window opened: put it where it was saved, or in its corner, and bring it to the front. */
export function windowOpened(id: string): void {
  const spec = specs[id];
  if (spec === undefined) return;
  mounted.add(id);

  const next = plain();
  const known = next[id];
  if (known === undefined) {
    next[id] = { rect: defaultRect(spec, state.viewport, state.top), group: null, open: true, restore: null };
  } else {
    next[id] = { ...known, open: true };
    next[id] = { ...next[id], group: settleGroup(id, next) };
  }

  order = [...order.filter((other) => other !== id), id];
  write(next);
  scheduleSave();
}

/** A window closed. The rest of its group stays put; it keeps its group id so it can rejoin. */
export function windowClosed(id: string): void {
  mounted.delete(id);
  away.delete(id);
  const known = state.windows[id];
  if (known === undefined || !known.open) return;

  write({ ...plain(), [id]: { ...plain()[id], open: false } });
  scheduleSave();
}

/** A window folded away, or brought back. Back again, it rejoins its group only if it still sits flush against it. */
export function setWindowAway(id: string, on: boolean): void {
  if (away.has(id) === on) return;
  if (on) away.add(id);
  else away.delete(id);
  if (state.windows[id] === undefined) return;

  const next = plain();
  if (!on) next[id] = { ...next[id], group: settleGroup(id, next) };
  write(next);
  scheduleSave();
}

/** Raises the window and everyone in its group, keeping their order among themselves. */
export function bringToFront(id: string): void {
  const raise = members(id);
  const nextOrder = [...order.filter((other) => !raise.includes(other)), ...order.filter((other) => raise.includes(other))];
  if (nextOrder.every((other, index) => other === order[index])) return;
  order = nextOrder;
  write(plain());
}

/** Takes a window out of its group. The ones left behind regroup by what still touches. */
export function detachWindow(id: string, flash = true): void {
  const known = state.windows[id];
  if (known === undefined || known.group === null) return;

  const next = plain();
  const oldGroup = known.group;
  next[id] = { ...next[id], group: null };

  const rest = Object.keys(next).filter((other) => next[other].open && !away.has(other) && next[other].group === oldGroup);
  const pieces = connectedPieces(rest.map((other) => ({ id: other, rect: next[other].rect })));
  pieces.forEach((piece, index) => {
    const group = piece.length < 2 ? null : index === 0 ? oldGroup : newGroupId();
    for (const other of piece) next[other] = { ...next[other], group };
  });

  write(next, {}, flash ? id : undefined);
  scheduleSave();
}

/* --- dragging ------------------------------------------------------------------------------------ */

type Drag = {
  ids: string[];
  starts: Record<string, WindowRect>;
  pointerX: number;
  pointerY: number;
  shake: ReturnType<typeof createShakeTracker>;
  /** Whether anything actually moved. A click on a title bar is a press with no move, and joins nothing. */
  moved: boolean;
  /** How far down a window kept above the bar may reach (`WindowSpec.aboveBar`), or null when nobody said. */
  floor: number | null;
  /** The window in the hand fills the page: it stands until pulled `PULL_FREE`, then takes its old size (`pullFree`). */
  filled?: boolean;
};
let drag: Drag | null = null;

/** The floor for this window, if it is one kept above the bar and a floor was given. */
function floorFor(id: string, floor: number | null): number | null {
  return floor !== null && specs[id]?.aboveBar === true ? floor : null;
}

/** Where a press finds a window: its box, or for one kept above the bar the box it is drawn in. */
function startRect(id: string, floor: number | null): WindowRect {
  const rect = state.windows[id].rect;
  const mine = floorFor(id, floor);
  return mine === null ? rect : rectAboveBar(rect, mine, specs[id].min, state.top);
}

/** How far up the screen a window's top may go (under the top bar), for a window drawn by `rectAboveBar`'s sum. */
export function layoutTop(): number {
  return state.top;
}

function startDragOf(ids: string[], x: number, y: number, floor: number | null): Drag {
  const starts: Record<string, WindowRect> = {};
  for (const id of ids) starts[id] = startRect(id, floor);
  return { ids, starts, pointerX: x, pointerY: y, shake: createShakeTracker(), moved: false, floor };
}

/** `floor`: how far down the screen a window kept above the bar may reach just now (its foot stops there). */
export function beginMove(id: string, x: number, y: number, floor: number | null = null): void {
  // Nothing moves until the saved layout has arrived, or the arrival would throw the move away.
  if (state.windows[id] === undefined || !state.ready) return;
  bringToFront(id);
  // A filled window is picked up alone, and only comes away once it is really pulled: a click or a double press leaves it.
  if (state.windows[id].restore !== null) {
    drag = { ...startDragOf([id], x, y, null), floor, filled: true };
    return;
  }
  drag = startDragOf(members(id), x, y, floor);
  drag.shake.feed(x, performance.now());
}

/**
 * A filled window pulled by its title line: its old size, out of any group, with the pointer as far along the title line as
 * it was along the wide one. The drag then carries on with it as with any window.
 */
function pullFree(id: string, from: Drag): Drag {
  const full = state.windows[id].rect;
  const old = boxToReturnTo(state.windows[id].restore!.rect, state.viewport, state.top, filledOn.get(id));
  const along = Math.max(0, Math.min(1, (from.pointerX - full.x) / Math.max(1, full.w)));
  const next = plain();
  next[id] = { ...next[id], rect: { ...old, x: Math.round(from.pointerX - old.w * along), y: full.y }, group: null, restore: null };
  write(next);
  return { ...startDragOf([id], from.pointerX, from.pointerY, from.floor), moved: true };
}

export function moveTo(x: number, y: number, time = performance.now()): void {
  if (drag === null) return;
  const lead = drag.ids[0];

  if (drag.filled) {
    // Already brought back by something else (the key, from the keyboard): the press has nothing left to pull.
    if (state.windows[lead].restore === null) {
      drag = null;
      return;
    }
    if (Math.hypot(x - drag.pointerX, y - drag.pointerY) < PULL_FREE) return;
    drag = pullFree(lead, drag);
  }

  // Shaken loose: the grabbed window carries on alone, from where it is now.
  if (drag.ids.length > 1 && drag.shake.feed(x, time)) {
    detachWindow(lead);
    drag = { ...startDragOf([lead], x, y, drag.floor), moved: true };
    return;
  }

  const moving = drag.ids.map((id) => drag!.starts[id]);
  const others = Object.keys(state.windows)
    .filter((id) => !drag!.ids.includes(id) && state.windows[id].open && !away.has(id))
    .map((id) => state.windows[id].rect);
  const snapped = snapOffset(moving, others, x - drag.pointerX, y - drag.pointerY);
  const floors = drag.ids.map((id) => floorFor(id, drag!.floor));
  const { dx, dy } = clampOffset(moving, snapped.dx, snapped.dy, state.viewport, state.top, floors);
  // A drag, as opposed to a click, is a pointer that travelled. The window itself may not have moved at
  // all - it can snap straight back to where it was - and that still counts as a drop.
  if (!drag.moved && Math.hypot(x - drag.pointerX, y - drag.pointerY) < 3) return;
  drag.moved = true;

  const next = plain();
  for (const id of drag.ids) {
    const s = drag.starts[id];
    next[id] = { ...next[id], rect: { ...s, x: Math.round(s.x + dx), y: Math.round(s.y + dy) }, restore: null };
  }
  write(next);
}

/** The drop: anything now flush with the moved windows joins their group. */
export function endMove(): void {
  if (drag === null) return;
  const { ids, moved } = drag;
  drag = null;
  // Only a real drop joins anything: a click must not undo a detach by regrouping what still touches.
  if (!moved) return;

  const next = plain();
  const touching = new Set<string>();
  for (const other of Object.keys(next)) {
    if (ids.includes(other) || !next[other].open || away.has(other)) continue;
    if (ids.some((id) => areFlush(next[id].rect, next[other].rect))) touching.add(other);
  }

  if (touching.size > 0) {
    const absorbed = new Set<string>([...ids.map((id) => next[id].group), ...[...touching].map((id) => next[id].group)].filter((g): g is string => g !== null));
    const group = next[ids[0]].group ?? [...absorbed][0] ?? newGroupId();
    for (const id of Object.keys(next)) {
      if (ids.includes(id) || touching.has(id) || (next[id].group !== null && absorbed.has(next[id].group!))) {
        next[id] = { ...next[id], group };
      }
    }
  }

  write(next);
  scheduleSave();
}

/* --- resizing ------------------------------------------------------------------------------------ */

type Resize = {
  id: string;
  edges: ResizeEdges;
  starts: Record<string, WindowRect>;
  pointerX: number;
  pointerY: number;
  /** As a drag's: how far down a window kept above the bar may reach, or null. */
  floor: number | null;
};
let resize: Resize | null = null;

/** `floor`: as `beginMove`'s. A window kept above the bar is resized from the box it is drawn in, and no lower than the bar. */
export function beginResize(id: string, edges: ResizeEdges, x: number, y: number, floor: number | null = null): void {
  if (state.windows[id] === undefined || !state.ready) return;
  bringToFront(id);
  // A filled window has no size of its own to change: sizing it would throw the old one away (a slip at the screen's edge).
  if (state.windows[id].restore !== null) return;
  const starts: Record<string, WindowRect> = {};
  for (const other of Object.keys(state.windows)) starts[other] = startRect(other, floor);
  resize = { id, edges, starts, pointerX: x, pointerY: y, floor };
}

export function resizeTo(x: number, y: number): void {
  if (resize === null) return;
  const { id, edges, starts } = resize;
  const group = state.windows[id].group;

  // The windows a shared edge can move: open members of the same group (and the grabbed one).
  const pool = Object.keys(state.windows).filter(
    (other) => other === id || (group !== null && state.windows[other].open && !away.has(other) && state.windows[other].group === group),
  );
  let rects: Record<string, WindowRect> = {};
  for (const other of pool) rects[other] = starts[other];

  const sized = () => pool.map((other) => ({ id: other, rect: rects[other], min: specs[other]?.min ?? { w: 160, h: 120 } }));
  const apply = (axis: 'x' | 'y', side: 'before' | 'after', delta: number) => {
    const foot = floorFor(id, resize!.floor);
    const bounds = axis === 'x' ? { lo: 0, hi: state.viewport.w } : { lo: state.top, hi: foot === null ? state.viewport.h : Math.min(state.viewport.h, foot) };
    const moved = moveLine(sized(), id, axis, side, delta, bounds);
    rects = { ...rects, ...moved.rects };
  };

  const dx = x - resize.pointerX;
  const dy = y - resize.pointerY;
  if (edges.right) apply('x', 'before', dx);
  if (edges.left) apply('x', 'after', dx);
  if (edges.bottom) apply('y', 'before', dy);
  if (edges.top) apply('y', 'after', dy);

  const next = plain();
  for (const other of pool) {
    if (!sameRect(next[other].rect, rects[other])) next[other] = { ...next[other], rect: rects[other], restore: null };
  }
  write(next);
}

export function endResize(): void {
  if (resize === null) return;
  resize = null;
  scheduleSave();
}

/* --- a box set from outside (the room's FIT, list 4) ----------------------------------------------- */

/** A window is being dragged or resized by hand just now: nothing else moves it meanwhile. */
export function handMoving(): boolean {
  return drag !== null || resize !== null;
}

/** A window's least size, as it described itself; null for one never drawn. */
export function windowMinSize(id: string): WindowSize | null {
  return specs[id]?.min ?? null;
}

/**
 * Puts a window in a new box (the room's FIT and its automatic fit, list 4): kept on screen and no smaller than its least
 * size, out of any maximise, rejoining its group only if it still sits flush. Not a hand resize.
 */
export function setWindowRect(id: string, rect: WindowRect): void {
  const known = state.windows[id];
  if (known === undefined || !state.ready || away.has(id)) return;
  const min = specs[id]?.min ?? { w: 160, h: 120 };
  const w = Math.round(Math.min(state.viewport.w, Math.max(min.w, rect.w)));
  const h = Math.round(Math.min(state.viewport.h - state.top, Math.max(min.h, rect.h)));
  const x = Math.round(Math.max(0, Math.min(state.viewport.w - w, rect.x)));
  const y = Math.round(Math.max(state.top, Math.min(state.viewport.h - h, rect.y)));
  const next = plain();
  if (sameRect(known.rect, { x, y, w, h }) && known.restore === null) return;
  next[id] = { ...next[id], rect: { x, y, w, h }, restore: null };
  next[id] = { ...next[id], group: settleGroup(id, next) };
  write(next);
  scheduleSave();
}

/* --- maximise ------------------------------------------------------------------------------------ */

export function toggleMaximise(id: string): void {
  const known = state.windows[id];
  if (known === undefined) return;

  const next = plain();
  if (known.restore === null) {
    filledOn.set(id, { ...state.viewport });
    next[id] = {
      ...next[id],
      restore: { rect: known.rect, group: known.group },
      rect: { x: 0, y: state.top, w: state.viewport.w, h: state.viewport.h - state.top },
      group: null,
    };
    order = [...order.filter((other) => other !== id), id];
  } else {
    const rect = boxToReturnTo(known.restore.rect, state.viewport, state.top, filledOn.get(id));
    next[id] = { ...next[id], rect, group: known.restore.group, restore: null };
    next[id] = { ...next[id], group: settleGroup(id, next) };
  }

  write(next);
  scheduleSave();
}

/* --- the screen ---------------------------------------------------------------------------------- */

/** Opens one bucket's saved layout over whatever is open now; windows not in it fall back to their corners. */
function loadBucket(
  bucket: ScreenBucket,
  viewport: WindowSize,
  top: number,
  keepOpen: Record<string, boolean>,
  filled: Record<string, NonNullable<SavedWindow['restore']>> = {},
) {
  const layout = saved[bucket];
  const next: Record<string, SavedWindow> = {};
  popouts = { ...(layout?.popouts ?? {}) };
  const savedOn = layout !== undefined && layout.screen.w > 0 ? layout.screen : undefined;

  if (layout !== undefined) {
    for (const [id, w] of Object.entries(layout.windows)) {
      next[id] = { ...w, open: keepOpen[id] ?? false };
      if (w.restore !== null && savedOn !== undefined) filledOn.set(id, { ...savedOn });
    }
    order = [...layout.order];
  }
  // A window filling the page goes on filling it on the new shape. Its way back is the box this shape has for it, or, where
  // this shape has never had it, the one it was filled from.
  for (const [id, was] of Object.entries(filled)) {
    const here = next[id];
    if (here === undefined) next[id] = { rect: was.rect, group: null, open: true, restore: was };
    else if (here.restore === null) {
      next[id] = { ...here, group: null, restore: { rect: here.rect, group: here.group } };
      if (savedOn !== undefined) filledOn.set(id, { ...savedOn });
    }
  }
  for (const [id, open] of Object.entries(keepOpen)) {
    if (next[id] === undefined && specs[id] !== undefined) {
      next[id] = { rect: defaultRect(specs[id], viewport, top), group: null, open, restore: null };
    }
  }

  return fitWindows(next, specs, viewport, top);
}

/**
 * The screen changed size, or the top bar did.
 *
 * Same shape: everything is nudged back on screen. A different shape (dragged to another monitor, or a
 * browser window made much narrower): the old shape's layout is kept, and this shape's is laid out in its
 * place. Which windows are open does not change - only where they are.
 */
export function setViewport(viewport: WindowSize, top: number): void {
  const bucket = bucketFor(viewport.w, viewport.h);
  const sameShape = bucket === state.bucket;
  if (sameShape && viewport.w === state.viewport.w && viewport.h === state.viewport.h && top === state.top) return;

  if (!sameShape) {
    if (state.ready) saved = currentLayouts();
    const open: Record<string, boolean> = {};
    const filled: Record<string, NonNullable<SavedWindow['restore']>> = {};
    for (const [id, w] of Object.entries(state.windows)) {
      if (!w.open) continue;
      open[id] = true;
      if (w.restore !== null) filled[id] = w.restore;
    }
    const next = state.ready ? loadBucket(bucket, viewport, top, open, filled) : fitWindows(plain(), specs, viewport, top);
    write(next, { bucket, viewport, top });
    return;
  }

  write(fitWindows(plain(), specs, viewport, top), { viewport, top });
}

/**
 * The saved layouts arrived (or there were none). Returns the windows the layout had open, so the host
 * can open the ones that are not open already.
 */
export function adoptLayouts(layouts: SavedLayouts | null, canOpen: (id: string) => boolean = () => true): string[] {
  saved = layouts ?? {};
  const open: Record<string, boolean> = {};
  for (const [id, w] of Object.entries(state.windows)) if (w.open) open[id] = true;

  const wanted = saved[state.bucket]?.windows ?? {};
  const reopen = Object.keys(wanted).filter((id) => wanted[id].open && !open[id] && canOpen(id));

  // The windows about to be reopened count as open already. They mount one at a time, and the first to
  // arrive would otherwise find its partner shut and drop out of the group it was saved in.
  const next = loadBucket(state.bucket, state.viewport, state.top, { ...open, ...Object.fromEntries(reopen.map((id) => [id, true])) });
  write(next, { ready: true });

  return reopen;
}

/**
 * Closes every window the store thinks is open but that never actually drew - an opener that did nothing,
 * or a window that refused. Otherwise it would count towards its group, be dragged along invisibly, and
 * be saved as open for good. The host calls it a moment after reopening a saved layout.
 */
export function closeUndrawnWindows(): void {
  const next = plain();
  let changed = false;
  for (const id of Object.keys(next)) {
    if (next[id].open && !mounted.has(id)) {
      next[id] = { ...next[id], open: false };
      changed = true;
    }
  }
  if (changed) write(next);
}

/** Back to the corners, for this screen shape only - and this shape's saved layout goes with it. */
export function resetLayout(): void {
  const next: Record<string, SavedWindow> = {};
  for (const [id, w] of Object.entries(state.windows)) {
    if (!w.open || specs[id] === undefined) continue;
    next[id] = { rect: defaultRect(specs[id], state.viewport, state.top), group: null, open: true, restore: null };
  }
  const rest = { ...saved };
  delete rest[state.bucket];
  saved = rest;
  popouts = {};
  write(next);
  scheduleSave();
}

/** Forgets everything: a different person signed in, or a check starting over. */
export function resetLayoutStore(): void {
  if (saveTimer !== null) clearTimeout(saveTimer);
  saveTimer = null;
  drag = null;
  resize = null;
  saved = {};
  order = [];
  popouts = {};
  filledOn.clear();
  away.clear();
  mounted.clear();
  state = { ...state, ready: false, windows: {} };
  for (const listener of listeners) listener();
}

/** Marks the store as not yet read, keeping the open windows where they are: a session is changing. */
export function awaitLayouts(): void {
  if (saveTimer !== null) clearTimeout(saveTimer);
  saveTimer = null;
  state = { ...state, ready: false };
  for (const listener of listeners) listener();
}

/** The layouts as they would be saved now - read by the checks. */
export function savedLayoutsForTest(): SavedLayouts {
  return currentLayouts();
}

/** Turns a value read from storage or the database into layouts, dropping anything the wrong shape. */
export function readSavedLayouts(value: unknown): SavedLayouts | null {
  if (typeof value !== 'object' || value === null) return null;
  const out: SavedLayouts = {};
  const isNum = (n: unknown) => typeof n === 'number' && Number.isFinite(n);
  const isRect = (r: unknown): r is WindowRect =>
    typeof r === 'object' && r !== null && ['x', 'y', 'w', 'h'].every((k) => isNum((r as Record<string, unknown>)[k]));

  for (const bucket of ['tall', 'standard', 'wide'] as const) {
    const raw = (value as Record<string, unknown>)[bucket] as Partial<SavedBucket> | undefined;
    if (typeof raw !== 'object' || raw === null || typeof raw.windows !== 'object' || raw.windows === null) continue;
    const windows: Record<string, SavedWindow> = {};
    for (const [id, w] of Object.entries(raw.windows as Record<string, Partial<SavedWindow>>)) {
      if (typeof w !== 'object' || w === null || !isRect(w.rect)) continue;
      const restore =
        typeof w.restore === 'object' && w.restore !== null && isRect(w.restore.rect)
          ? { rect: w.restore.rect, group: typeof w.restore.group === 'string' ? w.restore.group : null }
          : null;
      windows[id] = { rect: w.rect, group: typeof w.group === 'string' ? w.group : null, open: w.open === true, restore };
    }
    const screen = raw.screen && isNum(raw.screen.w) && isNum(raw.screen.h) ? raw.screen : { w: 0, h: 0 };
    const order = Array.isArray(raw.order) ? raw.order.filter((id): id is string => typeof id === 'string') : [];
    out[bucket] = { screen, windows, order };
    const size = (n: unknown) => (isNum(n) && (n as number) > 0 ? (n as number) : null);
    const popouts: Record<string, PopoutMemory> = {};
    if (typeof raw.popouts === 'object' && raw.popouts !== null) {
      for (const [name, p] of Object.entries(raw.popouts as Record<string, Partial<PopoutMemory>>)) {
        if (name.length > POPOUT_NAME_MAX || typeof p !== 'object' || p === null || !isNum(p.x) || !isNum(p.y)) continue;
        popouts[name] = { x: p.x as number, y: p.y as number, w: size(p.w), h: size(p.h) };
      }
    }
    const names = Object.keys(popouts);
    for (const old of names.slice(0, Math.max(0, names.length - POPOUT_MEMORY_MAX))) delete popouts[old];
    if (names.length > 0) out[bucket].popouts = popouts;
  }

  return out;
}
