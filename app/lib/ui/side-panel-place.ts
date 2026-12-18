/**
 * Where the side panel is (PANEL-1, Luke 2026-12-17: "it can be dragged and pop out like a window and stick to the side of the os
 * window too, also being collapsable from there ... if dragged back to its spot or closed it goes back to its spot collapsed").
 *
 * Five places: HOME open (inside the window on the right, as it always was), HOME collapsed (the > key's rail), ATTACHED open
 * (outside, flush to the window's left or right edge), ATTACHED collapsed (a slim tab on that edge) and FLOATING (a window of its
 * own). This file is the rules, as plain functions a check can ask without a browser, and the one small store the panel and its
 * neighbours read.
 *
 * Two answers are kept apart. Whether the panel is folded at HOME stays `debaser.shell.sidebar.v1` in DesktopSidebar.tsx, so what
 * a reader already chose is still understood. Where it is, when it is anywhere else, is `PLACE_KEY` here. Both stay in this browser.
 *
 * What is kept is not always what is drawn: an ATTACHED panel needs room for its whole width between the window and the screen's
 * edge. With none (a smaller browser, FILL WINDOW) it is drawn HOME collapsed by itself and the kept answer is left alone, so it
 * comes back out when there is room again (`settle`).
 */
import { TITLE_BAR, type WindowRect, type WindowSize } from './window-layout';

export type Side = 'left' | 'right';
/** What the stylesheet and the panel see: the place the panel is drawn in. */
export type Where = 'home' | 'attached-left' | 'attached-right' | 'floating';

/** What this browser keeps. `collapsed` is the ATTACHED tab's or the FLOATING window's own fold; HOME's is the older key. */
export type Kept = { place: 'home' | 'attached' | 'floating'; side: Side; collapsed: boolean; box: WindowRect | null };
/** Whether the panel fits whole beside the window on each side. */
export type Room = { left: boolean; right: boolean };
export type Settled = { where: Where; collapsed: boolean; homeFolded: boolean };

export const PLACE_KEY = 'debaser.shell.sidebar.place.v1';
export const HOME_KEPT: Kept = { place: 'home', side: 'right', collapsed: false, box: null };
/** How far past an edge's own strip a drop still sticks to it. */
export const DROP_GROW = 40;
/** A press that travels less than this is a press, not a drag. */
export const DRAG_START = 4;

/** The panel's width: `lg:w-72` from 1024 up, `w-60` below it (DesktopSidebar.tsx). */
export function panelWidth(viewportWidth: number): number {
  return viewportWidth >= 1024 ? 288 : 240;
}

/** Whether the panel fits whole beside the window on each side; null when the window cannot be measured (it is hidden). */
export function roomFor(frame: WindowRect | null, viewport: WindowSize, width: number): Room | null {
  if (frame === null || frame.w <= 0 || frame.h <= 0) return null;
  return { left: frame.x >= width, right: viewport.w - (frame.x + frame.w) >= width };
}

/** Where the panel stands when it is stuck to `side`: flush to the window's edge, with its top and its height. */
export function attachTarget(frame: WindowRect, side: Side, width: number): WindowRect {
  return { x: side === 'right' ? frame.x + frame.w : frame.x - width, y: frame.y, w: width, h: frame.h };
}

/** What is drawn, from what is kept and what room there is. `forcedOpen`: the reader pressed the key on the HOME strip meanwhile. */
export function settle(kept: Kept, room: Room | null, forcedOpen = false): Settled {
  if (kept.place === 'floating') return { where: 'floating', collapsed: kept.collapsed, homeFolded: false };
  if (kept.place === 'attached') {
    if (room === null || room[kept.side]) return { where: kept.side === 'left' ? 'attached-left' : 'attached-right', collapsed: kept.collapsed, homeFolded: false };
    return { where: 'home', collapsed: false, homeFolded: !forcedOpen };
  }
  return { where: 'home', collapsed: false, homeFolded: false };
}

const inside = (rect: WindowRect, x: number, y: number) => x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
const grown = (rect: WindowRect, by: number): WindowRect => ({ x: rect.x - by, y: rect.y - by, w: rect.w + 2 * by, h: rect.h + 2 * by });

/** Where a panel let go at `pointer` lands: its own spot, an edge that has room, or nowhere in particular (floating). */
export function dropWhere(input: { pointer: { x: number; y: number }; slot: WindowRect | null; frame: WindowRect | null; room: Room | null; width: number }): Where {
  const { pointer, slot, frame, room, width } = input;
  if (slot !== null && inside(slot, pointer.x, pointer.y)) return 'home';
  if (frame !== null && room !== null) {
    for (const side of ['right', 'left'] as const) {
      if (room[side] && inside(grown(attachTarget(frame, side, width), DROP_GROW), pointer.x, pointer.y)) return side === 'right' ? 'attached-right' : 'attached-left';
    }
  }
  return 'floating';
}

/** x, and a drop on its own spot: HOME, folded, every time. */
export function whenClosed(_kept: Kept): { kept: Kept; homeOpen: boolean | null } {
  return { kept: HOME_KEPT, homeOpen: false };
}

/**
 * What a drop does to what is kept. `homeOpen` is what HOME's own answer becomes (null: leave it). A drag that began at HOME
 * and ends on its own spot is not a move, so nothing changes; from anywhere else it ends HOME folded.
 */
export function afterDrop(kept: Kept, where: Where, box: WindowRect | null, startedAtHome = false): { kept: Kept; homeOpen: boolean | null } {
  if (where === 'home') return startedAtHome ? { kept, homeOpen: null } : whenClosed(kept);
  if (where === 'floating') {
    const collapsed = kept.place === 'floating' ? kept.collapsed : false;
    // A folded floating panel is its title line alone, so what was measured is not its height: keep the height it had unfolded.
    const whole = collapsed && box && kept.box ? { ...box, h: kept.box.h } : box;
    return { kept: { place: 'floating', side: kept.side, collapsed, box: whole }, homeOpen: null };
  }
  return { kept: { place: 'attached', side: where === 'attached-left' ? 'left' : 'right', collapsed: false, box: kept.box }, homeOpen: null };
}

/**
 * A floating box kept on screen, as the other windows are: across the screen, its title line below `top`, its foot above `floor`
 * (the player bars). A foot under the bar lifts the whole window; only one taller than all the room is shortened.
 */
export function pulledIn(box: WindowRect, viewport: WindowSize, top: number, floor: number): WindowRect {
  const w = Math.min(box.w, viewport.w);
  const h = Math.max(Math.min(box.h, floor - top), Math.min(TITLE_BAR, box.h));
  const x = Math.max(0, Math.min(box.x, viewport.w - w));
  const y = Math.max(top, Math.min(box.y, floor - h));
  return { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) };
}

/** The box a panel floats out in: where it stood. */
export function firstBox(from: WindowRect, viewport: WindowSize, top: number, floor: number): WindowRect {
  return pulledIn(from, viewport, top, floor);
}

export type Choice = { where: Where; enabled: boolean };

/** The places the MOVE key offers, in order. An edge with no room is not a choice. */
export function movesTo(room: Room | null): Choice[] {
  return [
    { where: 'home', enabled: true },
    { where: 'attached-left', enabled: room?.left === true },
    { where: 'attached-right', enabled: room?.right === true },
    { where: 'floating', enabled: true },
  ];
}

/** What the MOVE key does. HOME there opens the panel (the key pressed would otherwise vanish with the panel and take focus along). */
export function menuMove(kept: Kept, where: Where, from: WindowRect, viewport: WindowSize, top: number, floor: number): { kept: Kept; homeOpen: boolean | null } {
  if (where === 'home') return { kept: HOME_KEPT, homeOpen: true };
  return afterDrop(kept, where, where === 'floating' ? firstBox(from, viewport, top, floor) : null);
}

function isBox(value: unknown): value is WindowRect {
  if (typeof value !== 'object' || value === null) return false;
  const box = value as Record<string, unknown>;
  return [box.x, box.y, box.w, box.h].every((n) => typeof n === 'number' && Number.isFinite(n));
}

/** What the browser kept, read tolerantly: whatever cannot be drawn is HOME. */
export function keptFrom(raw: string | null): Kept {
  if (raw === null) return HOME_KEPT;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return HOME_KEPT;
    const value = parsed as Record<string, unknown>;
    const collapsed = value.collapsed === true;
    if (value.place === 'attached' && (value.side === 'left' || value.side === 'right')) {
      return { place: 'attached', side: value.side, collapsed, box: isBox(value.box) ? value.box : null };
    }
    if (value.place === 'floating' && isBox(value.box)) {
      return { place: 'floating', side: value.side === 'left' ? 'left' : 'right', collapsed, box: value.box };
    }
  } catch {
    // Not a thing this wrote: HOME.
  }
  return HOME_KEPT;
}

/** What is written on `<html>` for the stylesheet: the place (null at HOME) and whether the tab or window is folded. */
export function marksFor(settled: Settled, kept: Kept): { place: Where | null; collapsed: boolean; box: WindowRect | null } {
  if (settled.where === 'home') return { place: null, collapsed: false, box: null };
  return { place: settled.where, collapsed: settled.collapsed, box: settled.where === 'floating' ? kept.box : null };
}

/**
 * Run in `<head>` before anything is painted (app/layout.tsx, with the other boot scripts): puts the place on `<html>` so a
 * reload draws the panel where it was left from the first frame, as FILL WINDOW's does. It reads one key and swallows every
 * error. Whether there is room is not known yet; the stylesheet only draws an edge where the screen is wide enough, and the
 * panel corrects what is left once the window is measured.
 */
export function sidePanelBootScript(): string {
  return `(function(){try{var k=JSON.parse(localStorage.getItem(${JSON.stringify(PLACE_KEY)})||'null');if(!k)return;var d=document.documentElement,p=null,b=k.box;`
    + `if(k.place==='attached'&&(k.side==='left'||k.side==='right'))p='attached-'+k.side;`
    + `else if(k.place==='floating'&&b&&typeof b.x==='number'&&typeof b.y==='number'&&typeof b.w==='number'&&typeof b.h==='number'){p='floating';var s=d.style;s.setProperty('--sp-x',b.x+'px');s.setProperty('--sp-y',b.y+'px');s.setProperty('--sp-w',b.w+'px');s.setProperty('--sp-h',b.h+'px');}`
    + `if(!p)return;d.setAttribute('data-panel-place',p);if(k.collapsed===true)d.setAttribute('data-panel-collapsed','');}catch(e){}})();`;
}

/* -------------------------------------------------------------------------------------------------
 * The store: what is kept, and what is known about room. Read through `useSyncExternalStore`, as the panel's other answers are.
 * ---------------------------------------------------------------------------------------------- */

export type PlaceSnapshot = { kept: Kept; room: Room | null; settled: Settled };

const listeners = new Set<() => void>();
let kept: Kept | null = null;
let room: Room | null = null;
let forcedOpen = false;
let snapshot: PlaceSnapshot | null = null;

const SERVER: PlaceSnapshot = { kept: HOME_KEPT, room: null, settled: { where: 'home', collapsed: false, homeFolded: false } };

function readKept(): Kept {
  try {
    return keptFrom(window.localStorage.getItem(PLACE_KEY));
  } catch {
    return HOME_KEPT;
  }
}

function changed(): void {
  snapshot = null;
  for (const listener of listeners) listener();
}

export function subscribeToPlace(listener: () => void): () => void {
  if (listeners.size === 0) window.addEventListener('storage', otherTabChanged);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener('storage', otherTabChanged);
  };
}

// Another tab moved the panel: this one follows.
function otherTabChanged(event: StorageEvent): void {
  if (event.key !== PLACE_KEY && event.key !== null) return;
  kept = readKept();
  changed();
}

export function placeSnapshot(): PlaceSnapshot {
  if (snapshot === null) {
    kept ??= readKept();
    snapshot = { kept, room, settled: settle(kept, room, forcedOpen) };
  }
  return snapshot;
}

export function placeServerSnapshot(): PlaceSnapshot {
  return SERVER;
}

/** Keeps where the panel is. HOME is kept as nothing at all. */
export function setKept(next: Kept): void {
  kept = next;
  try {
    if (next.place === 'home') window.localStorage.removeItem(PLACE_KEY);
    else window.localStorage.setItem(PLACE_KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable: it stays where it is put for this visit.
  }
  if (next.place !== 'attached') forcedOpen = false;
  changed();
}

/** What the window's measure says about room. Room coming back ends a reader's opening of the HOME strip. */
export function setRoom(next: Room | null): void {
  if (next === null) return;
  const same = room !== null && room.left === next.left && room.right === next.right;
  if (same) return;
  room = next;
  if (forcedOpen && kept !== null && kept.place === 'attached' && next[kept.side]) forcedOpen = false;
  changed();
}

/** The reader pressed the key on the HOME strip that stands where an ATTACHED panel has no room: open there for now, kept as it was. */
export function openHomeForNow(): void {
  forcedOpen = true;
  changed();
}

export function roomNow(): Room | null {
  return room;
}

/** Test seam: a fresh store. */
export function resetPlaceStore(): void {
  kept = null;
  room = null;
  forcedOpen = false;
  snapshot = null;
}
