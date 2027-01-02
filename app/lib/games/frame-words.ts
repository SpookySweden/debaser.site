import type { FrameSetting } from './background-game';

/**
 * What a framed game and the site say to each other about its settings (`../../components/games/GameFrame.tsx` holds the frame,
 * `public/rounds/host.js` is the other side). It names its settings itself, so a new one of its needs nothing here.
 */
export type SetTo = string | number | undefined;

const listeners = new Set<(id: string, value: SetTo) => void>();

export function onFrameSetting(listener: (id: string, value: SetTo) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setFrameSetting(id: string, value?: SetTo): void {
  for (const listener of listeners) listener(id, value);
}

const MOST = 24;
const words = (value: unknown, most: number): string => (typeof value === 'string' ? value.slice(0, most) : '');
const figure = (value: unknown, otherwise: number): number => (typeof value === 'number' && Number.isFinite(value) ? value : otherwise);

/** The list as it came, with everything that is not one of the kinds we can draw left out. */
export function readSettings(list: unknown): FrameSetting[] {
  if (!Array.isArray(list)) return [];
  return list.slice(0, MOST).flatMap((each: Record<string, unknown> | null): FrameSetting[] => {
    const id = words(each?.id, 40);
    const label = words(each?.label, 40);
    if (each === null || id === '' || label === '') return [];
    const own = { id, label, locked: each.locked === true, restarts: each.restarts === true };
    if (each.kind === 'press') return [{ ...own, kind: 'press' }];
    if (each.kind === 'switch') return [{ ...own, kind: 'switch', on: each.on === true }];
    if (each.kind === 'range') return [{ ...own, kind: 'range', value: figure(each.value, 0), from: figure(each.from, 0), to: figure(each.to, 100), step: figure(each.step, 1) }];
    if (each.kind === 'text') return [{ ...own, kind: 'text', value: words(each.value, 80), most: figure(each.most, 40) }];
    if (each.kind !== 'choice' || !Array.isArray(each.options)) return [];
    const options = each.options.flatMap((one: unknown): [string, string][] => (Array.isArray(one) && typeof one[0] === 'string' && typeof one[1] === 'string' ? [[one[0], one[1].slice(0, 40)]] : []));
    return [{ ...own, kind: 'choice', value: words(each.value, 40), options }];
  });
}
