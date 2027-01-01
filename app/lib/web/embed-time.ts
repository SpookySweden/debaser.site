import type { WebPlatform } from './types';

/**
 * Where an embedded player has got to, so a closed video can start again from there (SPEC-floating-player.md).
 *
 * YouTube and Vimeo answer messages sent to their frame. VidLink and VidSrc (KINO's sources) send theirs unasked (seen in a
 * real browser, 2027-01-01): that is how a series knows an episode ended; they take no orders. NontonGo says nothing. The
 * frame stays the platform's own embed and no script of theirs runs in our page. An Internet Archive or PeerTube embed, or a
 * media server's own player, cannot be asked, so those start from the top when played again.
 *
 * YouTube's messages are what its own script sends, not a documented API (the risk is said once, in core.md's "forever
 * project"). If they ever change nothing breaks: no time arrives, and a video played again starts from the top.
 */

export type TimeSource = 'youtube' | 'vimeo' | 'vidlink' | 'vidsrc';

const YOUTUBE_FRAME_ORIGINS: readonly string[] = ['https://www.youtube-nocookie.com', 'https://www.youtube.com'];
const VIMEO_FRAME_ORIGINS: readonly string[] = ['https://player.vimeo.com'];
export const FRAME_ORIGINS: Readonly<Record<TimeSource, readonly string[]>> = {
  youtube: YOUTUBE_FRAME_ORIGINS,
  vimeo: VIMEO_FRAME_ORIGINS,
  vidlink: ['https://vidlink.pro'],
  vidsrc: ['https://vidsrc.sh'],
};
/** VidLink says no `ended`: its time stops within this of the length (3500.2 of 3500.3 seen). */
const VIDLINK_END_SECONDS = 2;
/** Anything shorter than this is not an episode that reached its end. */
const SHORTEST_ENDED_SECONDS = 60;

/** The time source of a KINO source's frame address, or null (NontonGo says nothing). */
export function embedTimeSource(url: string): 'vidlink' | 'vidsrc' | null {
  let origin: string;
  try {
    origin = new URL(url).origin;
  } catch {
    return null;
  }
  return FRAME_ORIGINS.vidlink.includes(origin) ? 'vidlink' : FRAME_ORIGINS.vidsrc.includes(origin) ? 'vidsrc' : null;
}

/** VidLink's and VidSrc's `PLAYER_EVENT`: where it is, how long, and whether it reached the end. */
function readSourceEvent(source: 'vidlink' | 'vidsrc', message: unknown): { seconds: number; duration: number; ended: boolean } | null {
  const said = message as { type?: unknown; data?: unknown };
  if (said.type !== 'PLAYER_EVENT' || typeof said.data !== 'object' || said.data === null) return null;
  const data = said.data as { currentTime?: unknown; duration?: unknown; player_progress?: unknown; player_duration?: unknown; player_status?: unknown };
  const seconds = source === 'vidlink' ? data.currentTime : data.player_progress;
  const duration = source === 'vidlink' ? data.duration : data.player_duration;
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || typeof duration !== 'number' || !Number.isFinite(duration)) return null;
  const long = duration >= SHORTEST_ENDED_SECONDS;
  const ended = long && (source === 'vidlink' ? seconds >= duration - VIDLINK_END_SECONDS : data.player_status === 'completed');
  return { seconds, duration, ended };
}
/** How often to say we are listening until the player answers: it ignores anything sent before it has loaded. */
const HELLO_MS = 1000;

/** Which players can tell us their time. */
export function timeSourceOf(platform: WebPlatform): TimeSource | null {
  return platform === 'youtube' ? 'youtube' : platform === 'vimeo' ? 'vimeo' : null;
}

/**
 * A checked player address, set up to say its time and to start from `seconds` when there is a place to go back to.
 * Runs after `rowAddresses` has checked the address and `startingEmbed` has added its flags.
 */
export function embedWithPlace(address: string, source: TimeSource | null, seconds: number | null, origin: string): string {
  const from = seconds !== null && seconds >= 1 ? Math.floor(seconds) : null;
  if (source === 'youtube') {
    const url = new URL(address);
    url.searchParams.set('enablejsapi', '1');
    // YouTube answers only a page it has been told about.
    url.searchParams.set('origin', origin);
    if (from !== null) url.searchParams.set('start', String(from));
    return url.toString();
  }
  if (source === 'vimeo' && from !== null) return `${address}#t=${from}s`;
  return address;
}

/** What a player's message said: its time, the end, or nothing we use. Third-party text, so nothing is assumed of it. */
export function readTimeMessage(source: TimeSource, data: unknown): { seconds: number } | 'ended' | null {
  let message: unknown = data;
  if (typeof data === 'string') {
    try {
      message = JSON.parse(data);
    } catch {
      return null;
    }
  }
  if (typeof message !== 'object' || message === null) return null;
  if (source === 'vidlink' || source === 'vidsrc') {
    const heard = readSourceEvent(source, message);
    return heard === null ? null : heard.ended ? 'ended' : { seconds: heard.seconds };
  }
  const said = message as { event?: unknown; info?: unknown; data?: unknown };
  if (source === 'youtube') {
    if (said.event !== 'infoDelivery' && said.event !== 'initialDelivery') return null;
    const info = said.info as { currentTime?: unknown; playerState?: unknown } | null | undefined;
    if (info?.playerState === 0) return 'ended';
    return typeof info?.currentTime === 'number' && Number.isFinite(info.currentTime) ? { seconds: info.currentTime } : null;
  }
  if (said.event === 'ended') return 'ended';
  if (said.event !== 'timeupdate' && said.event !== 'playProgress') return null;
  const seconds = (said.data as { seconds?: unknown } | null | undefined)?.seconds;
  return typeof seconds === 'number' && Number.isFinite(seconds) ? { seconds } : null;
}

/** YouTube's own numbers for what its player is doing. */
const YOUTUBE_UNSTARTED = -1;
const YOUTUBE_ENDED = 0;
const YOUTUBE_CUED = 5;
const YOUTUBE_PLAYING = 1;
const YOUTUBE_PAUSED = 2;
const YOUTUBE_BUFFERING = 3;
/** Paused and playing again within this long is two presses, not somebody pausing to look. Measured: about 400ms. */
export const DOUBLE_PRESS_MS = 800;

/** What YouTube's player says it is doing, or null. Third-party text, so nothing is assumed of it. */
export function readYouTubeState(data: unknown): number | null {
  let message: unknown = data;
  if (typeof data === 'string') {
    try {
      message = JSON.parse(data);
    } catch {
      return null;
    }
  }
  if (typeof message !== 'object' || message === null) return null;
  const said = message as { event?: unknown; info?: unknown };
  if (said.event !== 'infoDelivery' && said.event !== 'initialDelivery') return null;
  const state = (said.info as { playerState?: unknown } | null | undefined)?.playerState;
  return typeof state === 'number' ? state : null;
}

/**
 * A double press on YouTube's picture, seen from outside. Its embed doesn't go fullscreen on a double press (checked in a
 * real Chrome, 2026-11-05): each press pauses and plays, and a press inside its frame never reaches our page. But the frame
 * says when it pauses and plays, so paused and straight back to playing is the double press. Feed it each state; it answers
 * true on the play that finishes one.
 */
export function doublePressWatcher(now: () => number): (state: number) => boolean {
  let pausedAt: number | null = null;
  let last: number | null = null;
  return (state) => {
    if (state === last) return false;
    last = state;
    if (state === YOUTUBE_PAUSED) {
      pausedAt = now();
      return false;
    }
    if (state === YOUTUBE_BUFFERING) return false;
    const pressed = state === YOUTUBE_PLAYING && pausedAt !== null && now() - pausedAt <= DOUBLE_PRESS_MS;
    pausedAt = null;
    return pressed;
  };
}

/** What a player's message says of its clock: where it is, how long it is, whether it is paused, its sound (0 to 1). Only what it said. */
export type ClockSaid = { seconds?: number; duration?: number; paused?: boolean; volume?: number; muted?: boolean };

/**
 * A player's message as a clock, for the keys under your room's screen (SPEC-rooms-your-room.md, part 1): the same
 * messages `readTimeMessage` reads, kept for what else they say. Third-party text, so nothing is assumed of it; null
 * when it says nothing of the clock.
 */
export function readClockMessage(source: TimeSource, data: unknown): ClockSaid | null {
  let message: unknown = data;
  if (typeof data === 'string') {
    try {
      message = JSON.parse(data);
    } catch {
      return null;
    }
  }
  if (typeof message !== 'object' || message === null) return null;
  const said = message as { event?: unknown; info?: unknown; data?: unknown };
  const clock: ClockSaid = {};
  const number = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
  // Only where it is and how long: these players take no orders, so no PAUSE or PLAY is offered for them.
  if (source === 'vidlink' || source === 'vidsrc') {
    const heard = readSourceEvent(source, message);
    return heard === null || heard.duration <= 0 ? null : { seconds: heard.seconds, duration: heard.duration };
  }
  if (source === 'youtube') {
    if (said.event !== 'infoDelivery' && said.event !== 'initialDelivery') return null;
    const info = said.info as { currentTime?: unknown; duration?: unknown; playerState?: unknown; volume?: unknown; muted?: unknown } | null | undefined;
    if (typeof info !== 'object' || info === null) return null;
    if (number(info.currentTime)) clock.seconds = info.currentTime;
    if (number(info.duration) && info.duration > 0) clock.duration = info.duration;
    // YouTube counts its volume to a hundred.
    if (number(info.volume)) clock.volume = Math.min(1, Math.max(0, info.volume / 100));
    if (typeof info.muted === 'boolean') clock.muted = info.muted;
    // Not started, cued, paused and ended are all "not playing": the key offers PLAY. Buffering says nothing either way
    // (it happens on the way to playing and in the middle of it), so the key keeps what it last heard.
    if (info.playerState === YOUTUBE_PLAYING) clock.paused = false;
    else if (info.playerState === YOUTUBE_PAUSED || info.playerState === YOUTUBE_ENDED || info.playerState === YOUTUBE_UNSTARTED || info.playerState === YOUTUBE_CUED) clock.paused = true;
  } else {
    if (said.event === 'play') clock.paused = false;
    else if (said.event === 'pause' || said.event === 'ended') clock.paused = true;
    else if (said.event !== 'timeupdate' && said.event !== 'playProgress') return null;
    const at = said.data as { seconds?: unknown; duration?: unknown } | null | undefined;
    if (number(at?.seconds)) clock.seconds = at.seconds;
    if (number(at?.duration) && at.duration > 0) clock.duration = at.duration;
  }
  return Object.keys(clock).length === 0 ? null : clock;
}

/** A KINO source's player must be seen playing this long before its end counts. */
const PLAYED_BEFORE_END_SECONDS = 10;

/**
 * Counts what a player was seen to play, in small steps (a jump is not playing); true once it is enough to believe its end.
 * VidLink keeps where you stopped (seen 2027-01-01): an episode watched before opens on its last frame and says it is at the
 * end at once, which would run through a whole season in seconds.
 */
export function playedEnough(): (seconds: number) => boolean {
  let last: number | null = null;
  let played = 0;
  return (seconds) => {
    const step = last === null ? 0 : seconds - last;
    if (step > 0 && step <= 6) played += step;
    last = seconds;
    return played >= PLAYED_BEFORE_END_SECONDS;
  };
}

/**
 * Listens to a frame's player. `onTime(null)`: it reached the end. `onClock`: everything it says of its clock, for
 * whoever draws keys for it. Returns the way to stop listening.
 */
export function listenForTime(
  frame: HTMLIFrameElement,
  source: TimeSource,
  onTime: (seconds: number | null) => void,
  onDoublePress?: () => void,
  onClock?: (said: ClockSaid) => void,
): () => void {
  const origins = FRAME_ORIGINS[source];
  const target = () => {
    try {
      return new URL(frame.src).origin;
    } catch {
      return null;
    }
  };
  const hello = () => {
    const origin = target();
    if (origin === null || !origins.includes(origin)) return;
    if (source === 'youtube') {
      frame.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), origin);
    } else if (source === 'vimeo') {
      // Vimeo says only what it is asked to: when it plays and pauses too, for the clock.
      for (const value of ['timeupdate', 'ended', 'play', 'pause']) frame.contentWindow?.postMessage(JSON.stringify({ method: 'addEventListener', value }), origin);
    }
  };
  let answered = false;
  const counted = source === 'vidlink' || source === 'vidsrc' ? playedEnough() : null;
  let believed = false;
  const watcher = doublePressWatcher(() => performance.now());
  const heard = (event: MessageEvent) => {
    if (event.source !== frame.contentWindow || !origins.includes(event.origin)) return;
    if (source === 'youtube' && onDoublePress !== undefined) {
      const state = readYouTubeState(event.data);
      if (state !== null && watcher(state)) onDoublePress();
    }
    if (onClock !== undefined) {
      const clock = readClockMessage(source, event.data);
      if (clock !== null) onClock(clock);
    }
    const said = readTimeMessage(source, event.data);
    if (source === 'vimeo' && !answered && typeof event.data === 'string' && event.data.includes('"ready"')) hello();
    if (said === null) return;
    answered = true;
    if (counted !== null) {
      if (said !== 'ended') believed = counted(said.seconds);
      else if (!believed) return;
    }
    onTime(said === 'ended' ? null : said.seconds);
  };
  window.addEventListener('message', heard);
  frame.addEventListener('load', hello);
  const timer = window.setInterval(() => {
    if (answered) window.clearInterval(timer);
    else hello();
  }, HELLO_MS);
  return () => {
    window.clearInterval(timer);
    window.removeEventListener('message', heard);
    frame.removeEventListener('load', hello);
  };
}
