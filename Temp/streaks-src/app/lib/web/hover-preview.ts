import type { WebItem } from './types';

/**
 * THE HOVER PREVIEW of the MEDIA window's cards (R1205-10 stage 1, SPEC-media-window.md; Luke, 2026-12-05: "when hovering a
 * video it can follow the design themes of the site and expand a bit and even autoplay", and his answers "All, no switch"
 * and "Whole card, YouTube-style"). Pure, so `Temp/check-hover-preview.cjs` holds it:
 *   - which item can preview, and the muted address each platform's own player is asked for;
 *   - the rest before it starts (0.6 s) and the longest it plays (30 s);
 *   - when nothing previews or grows: reduced motion (neither), save-data and a pointer that can't hover (no preview);
 *   - none while a video plays (stage 6): on the floating player (your room's screen) or a room's own stage;
 *   - one card at a time: the card the pointer last rested on owns the grow and the preview, and leaving gives it up.
 * The preview is the one exception to "a video is never drawn in its row" (SPEC-floating-player.md): a throwaway muted
 * frame that never moves and is removed when the pointer leaves, so its restarting doesn't matter.
 */

/** How long the pointer (or keyboard focus) rests on a card before it grows and its preview starts. */
export const PREVIEW_REST_MS = 600;
/** The longest a preview plays before the still comes back. */
export const PREVIEW_LONGEST_MS = 30_000;

/**
 * What a card's preview is: the platform's own player, muted, from a checked embed address (`frame`); an Internet Archive
 * video, whose file is looked up through the site's own series route and played in a plain muted `<video>` (`archive`);
 * or nothing, and the still stays (`none`).
 */
export type HoverPreview = { kind: 'frame'; src: string } | { kind: 'archive'; id: string } | { kind: 'none' };

const NONE: HoverPreview = { kind: 'none' };

/**
 * Each platform's documented words for a muted player that starts by itself with no controls. Nothing else of the
 * address changes: it is the row's own checked embed (`rowAddresses`), never a new one.
 */
const MUTED: Partial<Record<WebItem['platform'], readonly [string, string][]>> = {
  // youtube-nocookie.com/embed/<id>: the IFrame player's parameters.
  youtube: [
    ['autoplay', '1'],
    ['mute', '1'],
    ['controls', '0'],
    ['playsinline', '1'],
    ['disablekb', '1'],
    ['fs', '0'],
    ['rel', '0'],
    ['iv_load_policy', '3'],
  ],
  // <instance>/videos/embed/<uuid>: PeerTube's embed options.
  peertube: [
    ['autoplay', '1'],
    ['muted', '1'],
    ['controls', '0'],
    ['warningTitle', '0'],
    ['title', '0'],
    ['peertubeLink', '0'],
    ['p2p', '0'],
  ],
  // player.vimeo.com/video/<id>: background mode is muted, looped and bare; the rest ask the same where it is not allowed.
  vimeo: [
    ['autoplay', '1'],
    ['muted', '1'],
    ['background', '1'],
    ['controls', '0'],
    ['title', '0'],
    ['byline', '0'],
    ['portrait', '0'],
  ],
  // player.twitch.tv/?channel=<name>: Twitch's own flags; `parent` (its rule) is added from the page's host below.
  twitch: [
    ['autoplay', 'true'],
    ['muted', 'true'],
  ],
};

/** The platforms whose own player previews. */
export const FRAME_PREVIEW_PLATFORMS = Object.keys(MUTED) as readonly WebItem['platform'][];

/**
 * A card's preview. `embed`: the row's checked player address (`rowAddresses(item).embed`), or null. `host`: the page's own
 * host name, which Twitch's player must be told. Only a video previews: a muted song shows nothing, and a picture, a book
 * or a reading row has nothing to play. The Archive's embed page is not used (it shows its own controls and can't be
 * muted from the address); its file plays instead.
 */
export function previewFor(item: Pick<WebItem, 'platform' | 'kind' | 'externalId'>, embed: string | null | undefined, host: string): HoverPreview {
  if (item.kind !== 'video') return NONE;
  if (item.platform === 'internet_archive') return /^[A-Za-z0-9._-]{1,100}$/.test(item.externalId) ? { kind: 'archive', id: item.externalId } : NONE;
  const words = MUTED[item.platform];
  if (words === undefined || embed === null || embed === undefined) return NONE;
  let url: URL;
  try {
    url = new URL(embed);
  } catch {
    return NONE;
  }
  if (url.protocol !== 'https:') return NONE;
  for (const [name, value] of words) url.searchParams.set(name, value);
  if (item.platform === 'twitch') url.searchParams.set('parent', host.length > 0 ? host : 'debaser.site');
  return { kind: 'frame', src: url.toString() };
}

/** What the reader's own browser says about motion, data and pointing. */
export type ReaderSettings = { reducedMotion: boolean; saveData: boolean; canHover: boolean };

/** Whether a card may grow: not under reduced motion (Luke's rule: motion stops there). */
export function growAllowed(settings: Pick<ReaderSettings, 'reducedMotion'>): boolean {
  return !settings.reducedMotion;
}

/** Whether a card may preview: never under reduced motion, when the browser asks to save data, or with no hover (touch). */
export function previewAllowed(settings: ReaderSettings): boolean {
  return !settings.reducedMotion && !settings.saveData && settings.canHover;
}

/**
 * What is playing, as far as a card's preview needs to know (R1205-10 stage 6; coordinator-1206's GO, (1): "No preview while a
 * video plays anywhere: floating player or own room"). `screen`: what the site's one floating player holds (your room's screen,
 * and any row's video): a video, something else (a song's strip, a picture), or nothing. `screenPaused`: what its player last
 * said, or null when it has said nothing (most outside players never do). `room`: the room the stream window shows, which plays
 * on its own stage when it is live: whether it plays, and whether what is on is a video.
 */
export type PlayingNow = { screen: 'video' | 'other' | null; screenPaused: boolean | null; room: { playing: boolean; video: boolean } | null };

/** Whether a video plays: one on the floating player, unless its player has said it is paused; else the shown room's video, playing. */
export function videoPlaying(now: PlayingNow): boolean {
  if (now.screen === 'video') return now.screenPaused !== true;
  return now.room !== null && now.room.playing && now.room.video;
}

/** The muted picture an Archive item's files offer first: an mp4 or webm file of its own, on archive.org, else null. */
export function archivePreviewFile(episodes: readonly { url: string; kind: string }[]): string | null {
  for (const episode of episodes) {
    if (episode.kind !== 'file') continue;
    try {
      const url = new URL(episode.url);
      if (url.protocol === 'https:' && url.hostname === 'archive.org' && /\.(mp4|webm|m4v|ogv)$/i.test(url.pathname)) return url.toString();
    } catch {
      continue;
    }
  }
  return null;
}

/* --- one card at a time ------------------------------------------------------------------------------------------ */

let resting: string | null = null;
const listeners = new Set<() => void>();

function tell(): void {
  for (const listener of listeners) listener();
}

/** The card that owns the grow and the preview now, or null. */
export function restingCard(): string | null {
  return resting;
}

/** The server draws no card resting. */
export function restingCardOnServer(): string | null {
  return null;
}

export function subscribeToResting(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** A card has been rested on long enough: it takes the grow and the preview, and whichever card had them gives them up. */
export function restOn(card: string): void {
  if (resting === card) return;
  resting = card;
  tell();
}

/** The pointer (or focus) has left a card: it gives them up, unless another card already took them. */
export function leaveCard(card: string): void {
  if (resting !== card) return;
  resting = null;
  tell();
}
