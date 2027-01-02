/** A framed game's setting pressed in the site's own window: whoever holds the frame (`../../components/games/GameFrame.tsx`) hands it on. */
const listeners = new Set<(id: string) => void>();

export function onFrameSetting(listener: (id: string) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function pressFrameSetting(id: string): void {
  for (const listener of listeners) listener(id);
}
