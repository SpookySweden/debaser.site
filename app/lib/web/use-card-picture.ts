'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { isReadingKind } from './brief/feeds';
import { useResting } from '../ui/resting';
import { ownPicture } from './pictures/address';
import type { WebItem } from './types';

/**
 * A card's picture when its source gave none, or gave one that broke: the copy SERVER has found (pictures/helper.ts). Cards ask
 * together, one request for everything on the screen, again after a few seconds and once more later, then no more this visit. The
 * picture turns up inside the box that was already there, so nothing moves and no order changes. A card in a folded window, or
 * gone from the page, waits: its next asking is put by until it is seen again.
 */
const AGAIN_MS = [0, 6_000, 25_000] as const;
/** The cards of one drawing ask as one. */
const TOGETHER_MS = 120;
const AT_ONCE = 200;

const found = new Map<string, string>();
/** How many times each item has been asked for. */
const asked = new Map<string, number>();
/** How many cards in sight want each item's picture, and the items whose next asking was put by because none did. */
const wanted = new Map<string, number>();
const putBy = new Set<string>();
const listeners = new Set<() => void>();
let next = new Set<string>();

function send(): void {
  const ids = [...next].slice(0, AT_ONCE);
  next = new Set([...next].slice(AT_ONCE));
  if (next.size > 0) window.setTimeout(send, TOGETHER_MS);
  void fetch('/api/web/picture', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids }) })
    .then((response) => (response.ok ? response.json() : null))
    .catch(() => null)
    .then((body: { pictures?: Record<string, unknown> } | null) => {
      let more = false;
      for (const id of ids) {
        const address = ownPicture(body?.pictures?.[id]);
        if (address !== null) {
          found.set(id, address);
          more = true;
        } else look(id);
      }
      if (more) for (const tell of listeners) tell();
    });
}

function look(id: string): void {
  const times = asked.get(id) ?? 0;
  if (times >= AGAIN_MS.length) return;
  asked.set(id, times + 1);
  window.setTimeout(() => {
    if (!wanted.has(id)) {
      asked.set(id, times);
      putBy.add(id);
      return;
    }
    if (next.size === 0) window.setTimeout(send, TOGETHER_MS);
    next.add(id);
  }, AGAIN_MS[times]);
}

const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => void listeners.delete(tell);
};

/** The platforms SERVER finds a picture for by the item's own id (pictures/sources.ts): a PeerTube video, a TVmaze show, a Wikidata film, a book. */
const BY_ID: ReadonlySet<string> = new Set(['peertube', 'tvmaze', 'wikidata', 'books']);

/** The items SERVER looks for: stories, Openverse's sounds (their wave), and what has an id of its own at its source. Papers have none to find yet. */
const canLook = (item: WebItem): boolean => (isReadingKind(item.platform) ? item.platform !== 'paper' : BY_ID.has(item.platform) || (item.platform === 'openverse' && item.kind === 'audio'));

export function useCardPicture(item: WebItem, own: string | null): { src: string | null; failed: () => void } {
  const [broken, setBroken] = useState<string | null>(null);
  const id = (own === null || own === broken) && canLook(item) ? item.id : null;
  const late = useSyncExternalStore(
    subscribe,
    () => (id === null ? null : (found.get(id) ?? null)),
    () => null,
  );
  const resting = useResting();
  useEffect(() => {
    if (id === null || resting) return;
    wanted.set(id, (wanted.get(id) ?? 0) + 1);
    if (putBy.delete(id) || !asked.has(id)) look(id);
    return () => {
      const left = (wanted.get(id) ?? 1) - 1;
      if (left > 0) wanted.set(id, left);
      else wanted.delete(id);
    };
  }, [id, resting]);
  const failed = useCallback(() => setBroken(own), [own]);
  return { src: late ?? own, failed };
}
