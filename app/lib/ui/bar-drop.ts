/**
 * **Drag to the bar** (SPEC-player-bars.md, step 1; Luke, 2026-12-16: "you should also be able to drag any media directly to
 * the bar to recieve a prompt to either queue it or play now").
 *
 * An item that can be sent to a bar describes itself as a `BarSend`: for each bar, what its QUEUE and its PLAY NOW do (the
 * item's own, existing calls: the music player's `enqueue` / `playList`, the room's queue key; never a second playback path)
 * or why that bar cannot take it. This file holds the rules that pick the call, and the small store the one prompt and the
 * drag's picture read. The drawing is `BarDropLayer.tsx`; the card side is `bar-send.ts` and `useBarSend.ts`.
 */

export type BarId = 'music' | 'stream';
export type BarChoice = 'queue' | 'play';

/** What one bar does with one item. A call returns `null` when it worked, or the words for why it did not. */
export type BarSide = {
  queue?: () => Promise<string | null>;
  play?: () => Promise<string | null>;
  /** Said plainly in the prompt for whichever of the two is missing. */
  note?: string;
};

export type BarSend = { title: string; music: BarSide; stream: BarSide };

export const BAR_NAMES: Record<BarId, string> = { music: 'MUSIC BAR', stream: 'STREAM BAR' };

/** The call a choice on a bar runs, or the words for why there is none. The one place that maps a choice to a call. */
export function barCall(send: BarSend, bar: BarId, choice: BarChoice): (() => Promise<string | null>) | string {
  const side = send[bar];
  const call = choice === 'queue' ? side.queue : side.play;
  if (call !== undefined) return call;
  return side.note ?? `THE ${BAR_NAMES[bar]} CANNOT TAKE THIS.`;
}

/** True when a bar can take the item at all (the prompt says so plainly when it cannot). */
export function barTakes(send: BarSend, bar: BarId): boolean {
  return send[bar].queue !== undefined || send[bar].play !== undefined;
}

type Box = { left: number; top: number; right: number; bottom: number };

/** Which bar a point on the screen is over, given each present bar's box. */
export function barAt(x: number, y: number, boxes: Partial<Record<BarId, Box>>): BarId | null {
  for (const bar of ['stream', 'music'] as const) {
    const box = boxes[bar];
    if (box !== undefined && x >= box.left && x <= box.right && y >= box.top && y <= box.bottom) return bar;
  }
  return null;
}

/** The bars on screen now: the music bar's strip, the stream bar's strip. */
export function barsOnScreen(): Partial<Record<BarId, Box>> {
  if (typeof document === 'undefined') return {};
  const found: Partial<Record<BarId, Box>> = {};
  const music = document.querySelector('[data-music-bar]');
  const stream = document.querySelector('[data-stream-bar]');
  if (music !== null) found.music = music.getBoundingClientRect();
  if (stream !== null) found.stream = stream.getBoundingClientRect();
  return found;
}

/* ------------------------------------------------------------------------------------------------------ the store */

export type BarDropState = {
  /** Being dragged now: the item, where the pointer is and which bar it is over. */
  drag: { send: BarSend; x: number; y: number; over: BarId | null; boxes: Partial<Record<BarId, Box>> } | null;
  /** The open prompt: the item and the bars it may be sent to (one for a drop, every one on offer for the key). */
  prompt: { send: BarSend; targets: BarId[]; opener: HTMLElement | null } | null;
};

let state: BarDropState = { drag: null, prompt: null };
const listeners = new Set<() => void>();
const set = (next: BarDropState) => {
  state = next;
  listeners.forEach((listener) => listener());
};

export const barDropState = (): BarDropState => state;
export function subscribeToBarDrop(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function moveBarDrag(send: BarSend, x: number, y: number): void {
  const boxes = barsOnScreen();
  set({ ...state, drag: { send, x, y, over: barAt(x, y, boxes), boxes } });
}

/** The pointer let go: over a bar, the prompt opens for that bar; anywhere else, nothing happens. */
export function endBarDrag(): void {
  const drag = state.drag;
  if (drag === null) return;
  set({ drag: null, prompt: drag.over === null ? state.prompt : { send: drag.send, targets: [drag.over], opener: null } });
}

export function cancelBarDrag(): void {
  if (state.drag !== null) set({ ...state, drag: null });
}

/** The "send to bar" key: the same prompt, for every bar that is on screen (the music bar always has a place). */
export function openBarPrompt(send: BarSend, opener: HTMLElement | null): void {
  const targets: BarId[] = ['music'];
  if (typeof document !== 'undefined' && document.querySelector('[data-stream-bar]') !== null) targets.unshift('stream');
  set({ ...state, prompt: { send, targets, opener } });
}

export function closeBarPrompt(): void {
  const opener = state.prompt?.opener ?? null;
  set({ ...state, prompt: null });
  if (opener !== null && opener.isConnected) opener.focus();
}
