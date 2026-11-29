/**
 * Letting the visualiser and the sound graph hear what plays (Luke, 2026-11-11; the research's "two technical gotchas").
 * A browser lets a page analyse a sound only when the sound's host allows it (CORS), and only when the page asked for it
 * that way before loading (`crossOrigin="anonymous"`). So:
 *
 *   - hosts known to allow it are always asked that way (`analysableSrc`): this site's own files, archive.org (checked
 *     2026-11-11: `Access-Control-Allow-Origin: *` on its file servers), and the site's Supabase storage; MEDIA audio
 *     through /api/web/audio for the platforms whose files are archive.org's (the Archive, LibriVox);
 *   - any other outside file (a podcast, Openverse, a direct link) is **tried once** that way (`mayAskForAnalysis`; Luke,
 *     2026-11-29: "anything playing through the site"). Its host decides. Should it refuse, the element drops the request,
 *     loads the same address again plainly and plays on (`loadPlainly`), so nothing stops for the sake of a picture, and
 *     that host (or show) is not asked again this visit;
 *   - a stream the page feeds itself (HLS, DASH: the element's address is a `blob:`) needs no asking: the page already
 *     holds its bytes;
 *   - the listening is through a copy of the element's sound (`captureStream`), never by re-routing the element
 *     itself, so nothing anyone hears passes through it;
 *   - **one copy for each element, taken once and kept** (`tapSound`). Measured in Chrome and Edge on 2026-11-14
 *     (`Temp/probe-tap.cjs`): taking a second copy of an element silences the first, and when the element starts a
 *     new song the kept copy gains a new track while the old track stays "live" and silent. So the copy is never
 *     taken again, and whoever listens follows its newest live track (`soundTrack`). Before this the visualiser took
 *     a fresh copy every two seconds, which dropped the sound each time.
 *
 * Nothing here records, keeps or sends sound: a copy is only ever measured, in the page, while the picture is drawn.
 */

const ARCHIVE_HOST = /^(?:www\.)?archive\.org$|^(?:ia|dn)\d{1,8}\.(?:[a-z]{2}\.)?archive\.org$/;
const ANALYSABLE_AUDIO_ROUTE = /^\/api\/web\/audio\/(internet_archive|audiobooks)\//;
const AUDIO_ROUTE = '/api/web/audio/';

function storageHost(): string | null {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').hostname || null;
  } catch {
    return null;
  }
}

function addressOf(src: string | undefined | null, origin: string): URL | null {
  if (!src) return null;
  try {
    return new URL(src, origin);
  } catch {
    return null;
  }
}

/** Whether an address's host is known to let the page analyse its sound. `origin` is this page's own (`window.location.origin`). */
export function analysableSrc(src: string | undefined | null, origin: string): boolean {
  const url = addressOf(src, origin);
  if (url === null) return false;
  if (url.origin === origin) return !url.pathname.startsWith(AUDIO_ROUTE) || ANALYSABLE_AUDIO_ROUTE.test(url.pathname);
  if (url.protocol !== 'https:') return false;
  return ARCHIVE_HOST.test(url.hostname) || url.hostname === storageHost();
}

/** Who refused being asked the analysable way, this visit: not asked again, so their next file loads once. */
const refused = new Set<string>();

/** A host; or, for the site's own address that stands for an outside file (`/api/web/audio/<platform>/<id>/<n>`), the show. */
function refusalKey(url: URL, origin: string): string {
  if (url.origin === origin && url.pathname.startsWith(AUDIO_ROUTE)) return `item:${url.pathname.split('/').slice(4, 6).join('/')}`;
  return `host:${url.host}`;
}

/**
 * Whether to ask for an address the analysable way: a host known to allow it, or any other secure address that has not
 * refused yet this visit (plain http only from a plain-http page, a local server).
 */
export function mayAskForAnalysis(src: string | undefined | null, origin: string): boolean {
  if (analysableSrc(src, origin)) return true;
  const url = addressOf(src, origin);
  if (url === null) return false;
  if (url.origin !== origin && url.protocol !== 'https:' && !(url.protocol === 'http:' && origin.startsWith('http:'))) return false;
  return !refused.has(refusalKey(url, origin));
}

/** What an element was last asked for the analysable way, and how to start it playing again if that is refused. */
const asked = new WeakMap<HTMLMediaElement, { src: string; replay?: () => void }>();
const listening = new WeakSet<HTMLMediaElement>();
const reloading = new WeakSet<HTMLMediaElement>();
/** Takes an unfinished plain reload's listeners off its element, so they can't answer for the next file. */
const unfinished = new WeakMap<HTMLMediaElement, () => void>();

function dropUnfinished(element: HTMLMediaElement): void {
  unfinished.get(element)?.();
  unfinished.delete(element);
  reloading.delete(element);
}

/** The element's load has just failed and is about to be tried again plainly: not yet a file that can't be played. */
export function willReloadPlainly(element: HTMLMediaElement): boolean {
  return asked.has(element) && element.getAttribute('crossorigin') !== null && element.currentSrc !== '' && element.error !== null;
}

/** The element is loading again plainly: a pause or a refused play now is that reload's, not the reader's. */
export function reloadingPlainly(element: HTMLMediaElement): boolean {
  return reloading.has(element);
}

/**
 * The same file once more, without asking to analyse it, from where it was. If it fails only the analysable way (refused
 * before anything was read, and the plain load then arrives), who refused is remembered. A dead link fails both ways and
 * is held against no one. `src` is the address as it was given to the element. The caller starts it playing.
 */
export function loadPlainly(element: HTMLMediaElement, src: string): void {
  const early = element.readyState === 0;
  const at = element.currentTime;
  const address = element.currentSrc;
  element.removeAttribute('crossorigin');
  dropUnfinished(element);
  reloading.add(element);
  const done = (came: boolean) => {
    dropUnfinished(element);
    if (!came || !early || element.currentSrc !== address) return;
    const url = addressOf(src, window.location.origin);
    if (url !== null) refused.add(refusalKey(url, window.location.origin));
  };
  const arrived = () => done(true);
  const failed = () => done(false);
  unfinished.set(element, () => {
    element.removeEventListener('loadedmetadata', arrived);
    element.removeEventListener('error', failed);
  });
  element.addEventListener('loadedmetadata', arrived);
  element.addEventListener('error', failed);
  element.load();
  if (at > 0) element.currentTime = at;
}

/**
 * Called just before an element is given a new address: asks for it the analysable way where it may. If that load fails,
 * the same address is loaded once more the plain way and `replay` is called to play it on (the graph then moves gently).
 * Returns whether it was asked the analysable way. For an element React does not draw; a drawn `<video>` sets
 * `crossOrigin` itself and calls `loadPlainly` from its own `onError`.
 */
export function prepareForAnalysis(element: HTMLMediaElement, src: string, replay?: () => void): boolean {
  dropUnfinished(element);
  if (typeof window === 'undefined' || !mayAskForAnalysis(src, window.location.origin)) {
    asked.delete(element);
    element.removeAttribute('crossorigin');
    return false;
  }
  element.crossOrigin = 'anonymous';
  asked.set(element, { src, replay });
  if (!listening.has(element)) {
    listening.add(element);
    element.addEventListener('error', () => {
      const now = asked.get(element);
      if (now === undefined || !willReloadPlainly(element)) return;
      asked.delete(element);
      loadPlainly(element, now.src);
      now.replay?.();
    });
  }
  return true;
}

type Capturable = HTMLMediaElement & { captureStream?: () => MediaStream };

/** An element the page feeds itself (HLS, DASH): its bytes are the page's own, so nothing has to allow it. */
function fedByPage(element: HTMLMediaElement): boolean {
  return typeof element.currentSrc === 'string' && element.currentSrc.startsWith('blob:');
}

/** The one copy kept for each element: a second copy would silence the first (see the note at the top). */
const taps = new WeakMap<HTMLMediaElement, MediaStream>();

/**
 * The copy of an element's sound to listen to, or null where the browser can't give one or the host didn't allow it.
 * Taken once for each element and kept; ask as often as you like. Only the standard `captureStream` (Chrome, Edge):
 * Firefox's own `mozCaptureStream` takes the sound away from the speakers, and Safari has neither, so there the
 * visualiser moves on its own rhythm (`whyDeaf` says which).
 */
export function tapSound(element: HTMLMediaElement | null): MediaStream | null {
  if (element === null || (element.getAttribute('crossorigin') === null && !fedByPage(element))) return null;
  const kept = taps.get(element);
  if (kept !== undefined) return kept;
  const capturable = element as Capturable;
  try {
    const stream = capturable.captureStream?.() ?? null;
    if (stream === null) return null;
    taps.set(element, stream);
    return stream;
  } catch {
    return null;
  }
}

/**
 * The track of a kept copy that carries the sound now: its newest live one. Each new song adds a track and leaves the
 * one before it live and silent, so the first track is the wrong one from the second song on. Null before the first
 * song has loaded.
 */
export function soundTrack(stream: MediaStream | null): MediaStreamTrack | null {
  if (stream === null) return null;
  const live = stream.getAudioTracks().filter((track) => track.readyState === 'live');
  return live.length > 0 ? live[live.length - 1] : null;
}

/**
 * Why the visualiser can't hear what plays, for the line that says so: an outside `player` (YouTube, Vimeo, PeerTube)
 * that never shares its sound, a `browser` with no way to copy a sound without taking it from the speakers (Firefox,
 * Safari), or a `host` that doesn't allow its files to be analysed. Null when it can hear.
 */
export function whyDeaf(element: HTMLMediaElement | null): 'player' | 'browser' | 'host' | null {
  if (element === null) return 'player';
  if (typeof (element as Capturable).captureStream !== 'function') return 'browser';
  if (element.getAttribute('crossorigin') === null && !fedByPage(element)) return 'host';
  return null;
}
