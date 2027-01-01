/**
 * An episode VidLink doesn't have (SPEC-stream-series.md): its page says so inside the frame and sends nothing, so a series
 * would wait on it for ever. The sign is silence. Seen 2027-01-01 in a real browser: a working episode's page says
 * MEDIA_DATA (what it has kept of where you stopped) within seconds, playing or not, once it has kept anything; the page of a
 * missing one (two shows, three addresses) never says MEDIA_DATA or PLAYER_EVENT.
 *
 * Silence is only counted where a working player would have spoken: VidLink has already spoken on this page, or somebody
 * has pressed inside this player. A viewer who simply hasn't pressed play is never told anything. It is a good sign and not
 * a certain one, so the room only says so and offers keys: it never moves on by itself.
 */

export const VIDLINK_ORIGIN = 'https://vidlink.pro';
/** How long a player may say nothing, while the page is looked at, before the room says so. */
export const SILENT_SECONDS = 45;

/** Whether a message from VidLink's frame shows its player loaded an episode. */
export function vidlinkSpoke(data: unknown): boolean {
  let message: unknown = data;
  if (typeof data === 'string') {
    try {
      message = JSON.parse(data);
    } catch {
      return false;
    }
  }
  if (typeof message !== 'object' || message === null) return false;
  const { type } = message as { type?: unknown };
  return type === 'MEDIA_DATA' || type === 'PLAYER_EVENT';
}

/** VidLink has spoken on this page, so the next working episode will too. */
let heardHere = false;

/** One frame's silence. `second` is a second gone by with the page looked at; true the once it has been too long. */
export function silenceCount(spokenBefore: () => boolean = () => heardHere): { second: () => boolean; pressed: () => void; spoke: () => void } {
  let waited = 0;
  let pressed = false;
  let spoken = false;
  return {
    second: () => {
      if (spoken || (!pressed && !spokenBefore())) return false;
      waited += 1;
      return waited === SILENT_SECONDS;
    },
    // A first press often only opens an advert: the count starts over from it.
    pressed: () => {
      pressed = true;
      waited = 0;
    },
    spoke: () => {
      spoken = true;
    },
  };
}

/** Watches a VidLink frame; `onSilent(true)` when it has said nothing for too long, `false` if it speaks after all. */
export function watchForSilence(frame: HTMLIFrameElement, onSilent: (silent: boolean) => void): () => void {
  const count = silenceCount();
  const heard = (event: MessageEvent) => {
    if (event.source !== frame.contentWindow || event.origin !== VIDLINK_ORIGIN || !vidlinkSpoke(event.data)) return;
    heardHere = true;
    count.spoke();
    onSilent(false);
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
