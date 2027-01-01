/**
 * An episode VidLink doesn't have (SPEC-stream-series.md): its page says so inside the frame and sends nothing, so a series
 * would wait on it for ever. The sign is silence. Seen 2027-01-01 in a real browser: a working episode's page says
 * MEDIA_DATA (what it has kept of where you stopped) within seconds, playing or not, once it has kept anything; the page of a
 * missing one (two shows, three addresses) never says MEDIA_DATA or PLAYER_EVENT.
 *
 * Silence is only counted where a working player would have spoken: VidLink has already spoken on this page, somebody
 * has pressed inside this player, or it said `play`. A viewer who simply hasn't pressed play is never told anything.
 *
 * A `play` is not proof: measured on 2027-01-01, VidLink said it and stayed at 0:00. Only a time that moves, or a pause
 * (whoever paused has a player), ends the count for good. What it has kept (MEDIA_DATA) quiets it only until somebody
 * presses or it says `play`. It is a good sign and not a certain one, so the room only says so and offers keys: it never
 * moves on by itself.
 */

export const VIDLINK_ORIGIN = 'https://vidlink.pro';
/** How long a player may say nothing, while the page is looked at, before the room says so. */
export const SILENT_SECONDS = 45;

/** What VidLink's player said: what it has kept, or an event with its name and where it was. Null for anything else. */
export type VidlinkSaid = { kept: true } | { kept: false; event: string | null; time: number | null };

export function vidlinkSaid(data: unknown): VidlinkSaid | null {
  let message: unknown = data;
  if (typeof data === 'string') {
    try {
      message = JSON.parse(data);
    } catch {
      return null;
    }
  }
  if (typeof message !== 'object' || message === null) return null;
  const { type, data: body } = message as { type?: unknown; data?: unknown };
  if (type === 'MEDIA_DATA') return { kept: true };
  if (type !== 'PLAYER_EVENT') return null;
  const { event, currentTime } = (typeof body === 'object' && body !== null ? body : {}) as { event?: unknown; currentTime?: unknown };
  return { kept: false, event: typeof event === 'string' ? event : null, time: typeof currentTime === 'number' && Number.isFinite(currentTime) ? currentTime : null };
}

/** VidLink has spoken on this page, so the next working episode will too. */
let heardHere = false;

/**
 * One frame's silence. `second` is a second gone by with the page looked at; true the once it has been too long.
 * `heard` takes what the player said and answers whether the room's words should go.
 */
export function silenceCount(spokenBefore: () => boolean = () => heardHere): { second: () => boolean; pressed: () => void; heard: (said: VidlinkSaid) => boolean } {
  let waited = 0;
  let pressed = false;
  let claimed = false;
  let quiet = false;
  let running = false;
  let last: number | null = null;
  return {
    second: () => {
      if (running || quiet || (!pressed && !claimed && !spokenBefore())) return false;
      waited += 1;
      return waited === SILENT_SECONDS;
    },
    // A first press often only opens an advert: the count starts over from it.
    pressed: () => {
      pressed = true;
      quiet = false;
      waited = 0;
    },
    heard: (said) => {
      if (said.kept) {
        if (!pressed && !claimed) quiet = true;
      } else {
        // A seek can be the player putting back a kept place, with nothing running: it moves no clock.
        const moved = said.event !== 'seeked' && said.time !== null && last !== null && said.time !== last;
        if (moved || said.event === 'pause' || said.event === 'ended') running = true;
        if (said.event === 'play') {
          claimed = true;
          quiet = false;
        }
        if (said.time !== null) last = said.time;
      }
      return running || quiet;
    },
  };
}

/** Watches a VidLink frame; `onSilent(true)` when nothing has started for too long, `false` if it does after all. */
export function watchForSilence(frame: HTMLIFrameElement, onSilent: (silent: boolean) => void): () => void {
  const count = silenceCount();
  const heard = (event: MessageEvent) => {
    if (event.source !== frame.contentWindow || event.origin !== VIDLINK_ORIGIN) return;
    const said = vidlinkSaid(event.data);
    if (said === null) return;
    heardHere = true;
    if (count.heard(said)) onSilent(false);
  };
  // A press inside another site's frame is only seen as the page losing the keyboard to it.
  let pressing: number | undefined;
  const left = () => {
    pressing = window.setTimeout(() => {
      if (document.activeElement === frame) count.pressed();
    }, 0);
  };
  const timer = window.setInterval(() => {
    if (document.visibilityState === 'visible' && count.second()) onSilent(true);
  }, 1000);
  window.addEventListener('message', heard);
  window.addEventListener('blur', left);
  return () => {
    window.clearInterval(timer);
    window.clearTimeout(pressing);
    window.removeEventListener('message', heard);
    window.removeEventListener('blur', left);
  };
}
