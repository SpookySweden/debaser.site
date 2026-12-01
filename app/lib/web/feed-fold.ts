/**
 * MEDIA's default feed with BROWSER folded in (R1201-19; Luke, 2026-12-01: "the browser recents take up way too much space and
 * impede from the results, they should be included amongst the feed to a reasonable degree"). What the signed-in person watched,
 * heard and kept in BROWSER (FROM YOUR BROWSING), and the pages people kept in BROWSER (KEPT IN BROWSER), no longer stand as rows
 * above the feed: they are laid among its own cards, in small measure. Pure: `Temp/check-media-feed-rank.cjs` holds it.
 *
 * Each screen of the feed (its 12 ranked places) takes at most 2 browsed cards and 1 kept page, at fixed places:
 * - the feed's own first five, then a browsed card (the 6th place);
 * - three more of the feed's, then a kept page (the 10th);
 * - two more, then the second browsed card (the 13th); then the rest of the screen.
 * So the first two places of the first screen are always the feed's own, and two browsed cards are never side by side. At most 6
 * browsed cards and 6 kept pages in the whole feed, in the order they come (newest first). A card already in the feed (the same
 * link, or the same video by its own id) is not folded in again (`notInFeed`).
 *
 * **It holds still,** as the ranker does: a lane that arrives late joins from block `fromBlock` (the screen after the last one
 * drawn), so nothing already on screen moves.
 */

export const BROWSED_A_SCREEN = 2;
export const BROWSED_IN_ALL = 6;
export const KEPT_IN_ALL = 6;
/** Before which of a screen's own places (0-based) each folded card goes: the two browsed cards, and the kept page. */
export const FOLD_BEFORE: { browsed: readonly number[]; kept: number } = { browsed: [5, 10], kept: 8 };

export type FoldLane<C> = { cards: readonly C[]; fromBlock: number };
export type Folded<R, B, K> = { kind: 'feed'; row: R } | { kind: 'browsed'; card: B; block: number } | { kind: 'kept'; card: K; block: number };

/** A video's own id wherever it was seen: YouTube (watch, youtu.be, music, shorts, embed, live), Vimeo; else null. */
export function videoKey(link: string): string | null {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|music)\./, '');
  if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const v = url.searchParams.get('v');
    if (v !== null && /^[\w-]{11}$/.test(v)) return `youtube:${v}`;
    const path = /^\/(?:shorts|embed|live)\/([\w-]{11})/.exec(url.pathname);
    return path === null ? null : `youtube:${path[1]}`;
  }
  if (host === 'youtu.be') {
    const id = /^\/([\w-]{11})/.exec(url.pathname);
    return id === null ? null : `youtube:${id[1]}`;
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = /\/(\d{5,})/.exec(url.pathname);
    return id === null ? null : `vimeo:${id[1]}`;
  }
  return null;
}

/** A link as plain as it can be put: no scheme, no `www.`, no fragment, no closing slash, one case. */
export function linkKey(link: string): string {
  return link
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/#.*$/, '')
    .replace(/\/+$/, '');
}

/** Every name a feed row is known by here: its link, its id, and its video's own id. */
export function feedKeys(items: readonly { url: string; platform: string; externalId: string }[]): Set<string> {
  const keys = new Set<string>();
  for (const item of items) {
    keys.add(linkKey(item.url));
    keys.add(`${item.platform}:${item.externalId}`);
    const video = videoKey(item.url);
    if (video !== null) keys.add(video);
  }
  return keys;
}

/** The cards not already in the feed, by any of their links (`linksOf`: what the card opens and what it names). */
export function notInFeed<C>(cards: readonly C[], keys: ReadonlySet<string>, linksOf: (card: C) => readonly string[]): C[] {
  return cards.filter(
    (card) =>
      !linksOf(card).some((link) => {
        const video = videoKey(link);
        return keys.has(linkKey(link)) || (video !== null && keys.has(video));
      }),
  );
}

/** A screen of the feed: the ranker's BLOCK_SIZE (feed-rank.ts), kept here so this file stays free of the ranker. */
const A_SCREEN = 12;

/**
 * The feed's rows with the folded cards laid among them, screen by screen (`rows` in the ranker's order, each with its block).
 * A short last screen takes the folded cards it is owed at its end.
 */
export function foldFeed<R extends { block: number }, B, K>(rows: readonly R[], browsed: FoldLane<B> | null, kept: FoldLane<K> | null): Folded<R, B, K>[] {
  const out: Folded<R, B, K>[] = [];
  const browsedMost = browsed === null ? 0 : Math.min(BROWSED_IN_ALL, browsed.cards.length);
  const keptMost = kept === null ? 0 : Math.min(KEPT_IN_ALL, kept.cards.length);
  let browsedNext = 0;
  let keptNext = 0;
  let at = 0;
  while (at < rows.length) {
    const block = rows[at].block;
    let end = at;
    while (end < rows.length && rows[end].block === block) end += 1;
    let browsedHere = 0;
    /** The folded cards owed before this screen's place `place`. */
    const fold = (place: number) => {
      if (browsed !== null && block >= browsed.fromBlock && FOLD_BEFORE.browsed.includes(place) && browsedHere < BROWSED_A_SCREEN && browsedNext < browsedMost) {
        out.push({ kind: 'browsed', card: browsed.cards[browsedNext], block });
        browsedNext += 1;
        browsedHere += 1;
      }
      if (kept !== null && block >= kept.fromBlock && place === FOLD_BEFORE.kept && keptNext < keptMost) {
        out.push({ kind: 'kept', card: kept.cards[keptNext], block });
        keptNext += 1;
      }
    };
    for (let place = 0; at + place < end; place += 1) {
      fold(place);
      out.push({ kind: 'feed', row: rows[at + place] });
    }
    // The feed ran out on this screen (a new reader, a thin day): the places it never reached are owed at its end, in their
    // order, so a short feed still shows what you browsed. Only the last screen can be short, so nothing above it moves.
    if (end === rows.length) for (let place = end - at; place < A_SCREEN; place += 1) fold(place);
    at = end;
  }
  return out;
}
