/**
 * **Drag to the bar** (SPEC-player-bars.md, step 1): the store behind it. A card in MEDIA's page, the catalogue or the MEDIA window
 * hands its own play and queue calls (`BarChoice`) to `useBarDrag` (../../components/BarDrop.tsx); dropping it on a bar, or pressing
 * its TO BAR key, opens the prompt here, and the prompt calls those same functions. There is no playback path of its own.
 */

/** Which bar takes the drop: the music bar (your own music) or the stream bar (the room you are in). */
export type BarKind = 'music' | 'stream';

/** What a bar does with an item: the card's own queue half and its own play, exactly as its keys call them (`queue` null: this bar has no queue for it, as a video on the personal bar, so the prompt offers PLAY NOW only). */
export type BarChoice = { queue: (() => void) | null; playNow: () => void };

/** One draggable item: its words, and what each bar can do with it (`null`: that bar cannot play it). */
export type BarDropSpec = { title: string; music: BarChoice | null; stream: BarChoice | null };

export type BarPrompt = { spec: BarDropSpec; bar: BarKind; back: HTMLElement | null };
export type BarDrag = { title: string; x: number; y: number; over: BarKind | null };

let prompt: BarPrompt | null = null;
let drag: BarDrag | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

export const subscribeBarDrop = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
export const barPrompt = (): BarPrompt | null => prompt;
export const barDrag = (): BarDrag | null => drag;

export function openBarPrompt(spec: BarDropSpec, bar: BarKind, back: HTMLElement | null): void {
  prompt = { spec, bar, back };
  emit();
}
export function closeBarPrompt(): void {
  const back = prompt?.back ?? null;
  prompt = null;
  emit();
  back?.focus();
}
export function setBarDrag(next: BarDrag | null): void {
  drag = next;
  if (typeof document !== 'undefined') {
    if (next === null) delete document.documentElement.dataset.barDragging;
    else document.documentElement.dataset.barDragging = 'true';
  }
  emit();
}

/** The bar showing on the page now (one shows at a time: a room's stream, or the music player), for the TO BAR key. */
export function barOnScreen(): BarKind {
  if (typeof document === 'undefined') return 'music';
  const found = document.querySelector<HTMLElement>('[data-bar-drop]');
  return found?.dataset.barDrop === 'stream' ? 'stream' : 'music';
}

/** The bar under a point, for a drop. */
export function barAt(x: number, y: number): BarKind | null {
  if (typeof document === 'undefined') return null;
  for (const element of document.elementsFromPoint(x, y)) {
    const bar = element.closest<HTMLElement>('[data-bar-drop]')?.dataset.barDrop;
    if (bar === 'music' || bar === 'stream') return bar;
  }
  return null;
}

/** What the prompt says when a bar cannot play the item. */
export const CANNOT: Record<BarKind, string> = {
  music: 'THE PERSONAL BAR CANNOT PLAY THIS. IT GOES ON THE ROOM BAR, OR USE ITS OWN PLAY KEY.',
  stream: 'THE ROOM BAR TAKES WHAT YOUR ROOM CAN PLAY. THIS ONE OPENS AT ITS SOURCE, OR USE ITS OWN PLAY KEY.',
};

/** A card is being carried to the foot, or its prompt is open: the missing bar's space stands beside the one that is there. */
export function cardIsCarried(): boolean {
  return drag !== null || prompt !== null;
}
