/**
 * Words for the MEDIA screen that is already open (the SHARED sheet's FIND IN MEDIA). MEDIA reads its address only when
 * it is first drawn, and then writes the address itself, so a push to `/m/media?q=` while it is open would change the
 * address and not the list. The open screen listens here instead; with none open, the caller goes to the address.
 */
const listeners = new Set<(words: string) => void>();

export function onMediaAsk(take: (words: string) => void): () => void {
  listeners.add(take);
  return () => {
    listeners.delete(take);
  };
}

/** True when an open MEDIA screen took the words. */
export function askMedia(words: string): boolean {
  if (listeners.size === 0) return false;
  listeners.forEach((take) => take(words));
  return true;
}
