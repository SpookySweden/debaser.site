/**
 * The EDIT card the background sends (CYCLICAL OMEGA, SPEC-starfield-3 push 5, `Engine.card`): plain data, as it came from the
 * sky's thread (or the page's own step). The hookup (`../../components/backdrops/CanvasBackdrop.tsx`) writes it; the card's
 * mount (`OmegaInspect.tsx`) reads it and casts it to what its engine sends.
 */
let current: unknown = null;
const listeners = new Set<() => void>();

export function backdropCard(): unknown {
  return current;
}

export function setBackdropCard(next: unknown): void {
  if (next === current) return;
  current = next;
  for (const listener of listeners) listener();
}

export function subscribeToBackdropCard(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
