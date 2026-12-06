'use client';

import { keptSessionAccount, readKept, writeKept } from '../kept/kept';
import { rowAddresses } from './row-addresses';
import type { WebItem } from './types';

/**
 * MEDIA's first screen of pictures, fetched before the press (R1130-64 C). Luke, 2026-12-05, to "MEDIA opens fast: should
 * the warm-up also fetch the first screen's pictures before you press MEDIA?": "Yes (Recommended)".
 *
 * When MEDIA's default feed draws its first screen it keeps the addresses of that screen's pictures in this browser
 * (`media.first`, app/lib/kept/kept.ts), exactly as the rows ask for them (`rowAddresses(item).thumb`). The warm-up
 * (media-warm.ts), once FORUM's own read has landed and the browser is idle, asks the browser for those pictures at low
 * priority, so the next MEDIA opens with them already in the browser's cache. The ranking can differ a little from visit to
 * visit; a picture fetched for nothing costs one small hotlinked image. A first ever visit has nothing kept and fetches none.
 */
export const FIRST_KEPT = 'media.first';
const FIRST_KEPT_VERSION = 1;
/** One screen of the feed (feed-rank.ts BLOCK_SIZE). */
export const FIRST_PICTURES = 12;

/** The pictures the first screen asks for, in order, each once, at most a screen's worth. */
export function firstPictures(items: readonly WebItem[]): string[] {
  const out: string[] = [];
  for (const item of items) {
    const thumb = rowAddresses(item).thumb;
    if (thumb !== null && !out.includes(thumb)) out.push(thumb);
    if (out.length >= FIRST_PICTURES) break;
  }
  return out;
}

/** Keeps the first screen's pictures for this browser's account (nothing when it can't tell who is signed in). */
export async function keepFirstPictures(items: readonly WebItem[]): Promise<void> {
  const account = keptSessionAccount();
  const pictures = firstPictures(items);
  if (account === null || pictures.length === 0) return;
  await writeKept<string[]>(account, FIRST_KEPT, FIRST_KEPT_VERSION, pictures);
}

/** The pictures kept for that account: https addresses only, at most a screen's worth. */
export async function keptFirstPictures(account: string): Promise<string[]> {
  const kept = await readKept<unknown>(account, FIRST_KEPT, FIRST_KEPT_VERSION);
  if (kept === null || !Array.isArray(kept.data)) return [];
  return kept.data.filter((each): each is string => typeof each === 'string' && each.startsWith('https://')).slice(0, FIRST_PICTURES);
}

/**
 * Asks the browser for each picture at low priority, the way the rows will (no referrer), so the row's own request finds
 * it in the cache. Answers how many were asked for. A picture that fails is simply not there yet; nothing throws.
 */
export function fetchPictures(pictures: readonly string[]): number {
  if (typeof Image === 'undefined') return 0;
  for (const src of pictures) {
    const image = new Image();
    // Held until it answers, so the browser never drops a fetch whose image nothing points at any more.
    fetching.add(image);
    const done = () => fetching.delete(image);
    image.onload = done;
    image.onerror = done;
    image.referrerPolicy = 'no-referrer';
    image.decoding = 'async';
    image.fetchPriority = 'low';
    image.src = src;
  }
  return pictures.length;
}

const fetching = new Set<HTMLImageElement>();
