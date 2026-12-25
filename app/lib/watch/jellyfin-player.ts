import { normaliseLanguage, type LanguageTag } from '../web/language';
import { EmbedPlayer } from './embed-player';
import type { ListedSubtitle, ServerBarControl, SubtitleControl } from './playable';

/**
 * LUKE'S SERVER (his Jellyfin, through the bridge at media.debaser.site) kept in step in a room (Luke, 2026-11-27, 3A "full sync").
 *
 * The site can't reach inside the server's frame (another address), so the bridge on SERVER adds a small script to Jellyfin's
 * own page (`G:\MEDIA-HOST\debaser-bridge\bridge.cjs`, `/debaser/remote.js`). It takes play, pause, a jump, the speed and the
 * volume from debaser.site only, and says where Jellyfin's player is. This wraps that conversation to act as the stage's
 * `<video>`, as the YouTube and Vimeo players do, so the room's host writes it and its followers follow it.
 *
 * It is made only once the frame's script has said hello (`isJellyfinHello`): a server without the script, or a Jellyfin whose
 * page changed under it, never says it, and the room keeps today's way (the host's PLAY FOR ALL starts everyone's from the top).
 *
 * **Subtitles and its own bar** (Luke, 2026-12-25: one bar in a room, ours) are a second conversation with a second script
 * (`scripts/host/jellyfin-subs.js`, served by the bridge as `/debaser/subs.js`). Once it lists the film's subtitle tracks,
 * our SUBS key has them, and once the film is playing Jellyfin's bottom bar is asked away; `[ SERVER BAR ]` brings it back
 * (its audio language and quality are there). A bridge without that script never answers: its bar stays and ours says where
 * the subtitles are. Each viewer's own: every order goes to this browser's frame and no other.
 */

/** The word every message of this conversation carries, both ways. */
export const JELLYFIN_REMOTE = 'debaser-jellyfin';

/** What the frame's script says: an event, and where its player is. */
type RemoteState = {
  debaser: typeof JELLYFIN_REMOTE;
  event: string;
  ready: boolean;
  time: number;
  duration: number;
  paused: boolean;
  ended: boolean;
};

function asState(data: unknown): RemoteState | null {
  if (typeof data !== 'object' || data === null) return null;
  const said = data as Partial<RemoteState>;
  if (said.debaser !== JELLYFIN_REMOTE || typeof said.event !== 'string') return null;
  const number = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : 0);
  return {
    debaser: JELLYFIN_REMOTE,
    event: said.event,
    ready: said.ready === true,
    time: Math.max(0, number(said.time)),
    duration: Math.max(0, number(said.duration)),
    paused: said.paused !== false,
    ended: said.ended === true,
  };
}

/** The word of the subtitles' conversation (`scripts/host/jellyfin-subs.js`), kept apart from the remote's. */
export const JELLYFIN_SUBS = 'debaser-jellyfin-subs';

type ServerSubtitles = {
  tracks: ListedSubtitle[];
  current: string | null;
  audio: LanguageTag | null;
  series: string | null;
  barHidden: boolean;
};

/** The order a film's tracks are listed in, which is also which of two in one language the rule takes first. */
const rank = (track: ListedSubtitle & { sdh: boolean }) => (track.picture ? 3 : track.forced ? 2 : track.sdh ? 1 : 0);

/** What the frame says of its film's subtitles, every value checked; null for anything else. */
function asSubtitles(data: unknown): ServerSubtitles | null {
  if (typeof data !== 'object' || data === null) return null;
  const said = data as Record<string, unknown>;
  if (said.debaser !== JELLYFIN_SUBS || !Array.isArray(said.tracks) || said.tracks.length > 100) return null;
  const words = (value: unknown, most: number) => (typeof value === 'string' ? value.slice(0, most).trim() : '');
  const index = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < 10000;
  const tracks: (ListedSubtitle & { sdh: boolean })[] = [];
  for (const raw of said.tracks) {
    if (typeof raw !== 'object' || raw === null) continue;
    const one = raw as Record<string, unknown>;
    if (!index(one.index)) continue;
    const language = normaliseLanguage(words(one.language, 40));
    const picture = one.text !== true;
    const forced = one.forced === true;
    const sdh = one.sdh === true;
    const note = [sdh ? 'SDH' : '', forced ? 'FORCED' : '', picture ? 'PICTURE' : ''].filter(Boolean).join(' ');
    // Its own title; with none, the server's word for a language the site can't read (a code we can name adds nothing).
    tracks.push({ id: String(one.index), language, label: words(one.title, 120) || (language === null ? words(one.language, 40) : ''), auto: false, note, picture, forced, sdh });
  }
  tracks.sort((a, b) => rank(a) - rank(b));
  const series = words(said.series, 64);
  return {
    tracks,
    current: index(said.current) && tracks.some((track) => track.id === String(said.current)) ? String(said.current) : null,
    audio: normaliseLanguage(words(said.audio, 40)),
    series: /^[0-9a-f-]+$/i.test(series) ? series : null,
    barHidden: said.barHidden === true,
  };
}

/** This viewer asked for the server's own bar (`[ SERVER BAR ]`): kept for this tab, film after film. */
let barWanted = false;

/** Whether a message is the server's frame saying it can be driven (any word of the conversation counts). */
export function isJellyfinHello(event: MessageEvent, frame: HTMLIFrameElement, origin: string): boolean {
  return event.source === frame.contentWindow && event.origin === origin && asState(event.data) !== null;
}

/** How long a start may take before the frame has a player (its play key pressed, the film loading) and still count as on its way. */
const START_WAIT_MS = 12000;
/** The frame says where it is about four times a second; its time is counted on from that word, no further than this. */
const COUNT_ON_MS = 500;

export class JellyfinPlayable extends EmbedPlayer implements SubtitleControl, ServerBarControl {
  /** What the frame last said of its film's subtitles; null until it has, and again when its page loads anew. */
  private film: ServerSubtitles | null = null;
  /** The film has played here, so our bar may take the place of the server's. */
  private hasPlayed = false;
  /** The last order about its bar, and when. */
  private barAsked = { hide: false, at: -Infinity };
  private readonly subtitleListeners = new Set<() => void>();
  private time = 0;
  /** When that time was said. */
  private heardAt = 0;
  private speed = 1;
  private length = 0;
  private playingHere = false;
  private startingSince: number | null = null;
  private readonly heard = (event: MessageEvent) => this.hear(event);

  constructor(
    private readonly frame: HTMLIFrameElement,
    private readonly origin: string,
    autoPlay: boolean,
  ) {
    super(autoPlay);
    window.addEventListener('message', this.heard);
    this.send({ cmd: 'state' });
    this.sendSubs({ cmd: 'state' });
    // The frame has spoken already (that is why this exists): it can take orders now, before its own player is made.
    window.setTimeout(() => this.becameReady(), 0);
  }

  private send(order: Record<string, unknown>) {
    this.frame.contentWindow?.postMessage({ debaser: JELLYFIN_REMOTE, ...order }, this.origin);
  }

  private sendSubs(order: Record<string, unknown>) {
    this.frame.contentWindow?.postMessage({ debaser: JELLYFIN_SUBS, ...order }, this.origin);
  }

  /** Jellyfin's bar away once ours has its subtitles and the film has played; back when the viewer asks for it. */
  private keepBar() {
    if (this.film === null || !this.hasPlayed) return;
    const hide = !barWanted;
    if (this.film.barHidden === hide) return;
    // The frame answers an order at once: one that didn't take is not asked again for a second, so it can never spin.
    if (this.barAsked.hide === hide && performance.now() - this.barAsked.at < 1000) return;
    this.barAsked = { hide, at: performance.now() };
    this.sendSubs({ cmd: 'bar', hidden: hide });
  }

  private toldSubtitles() {
    this.subtitleListeners.forEach((listener) => listener());
  }

  get subtitlesKnown(): boolean {
    return this.film !== null;
  }

  subtitles(): ListedSubtitle[] {
    return this.film?.tracks ?? [];
  }

  get subtitle(): string | null {
    return this.film?.current ?? null;
  }

  setSubtitle(id: string | null): void {
    if (this.film === null || (id !== null && !this.film.tracks.some((track) => track.id === id))) return;
    this.film = { ...this.film, current: id };
    this.sendSubs({ cmd: 'subtitle', index: id === null ? -1 : Number(id) });
    this.toldSubtitles();
  }

  onSubtitles(listener: () => void): () => void {
    this.subtitleListeners.add(listener);
    return () => this.subtitleListeners.delete(listener);
  }

  /** The film's audio as the server's own file says (better than a title's guess); null when it doesn't say. */
  get spokenLanguage(): LanguageTag | null {
    return this.film?.audio ?? null;
  }

  /** The show this episode belongs to, so a SUBS pick carries to its next one. */
  get seriesKey(): string | null {
    return this.film?.series ? `jellyfin:${this.film.series}` : null;
  }

  get barCanHide(): boolean {
    return this.film !== null;
  }

  /** The frame says its bottom bar is away: the picture's foot is free. */
  get barHidden(): boolean {
    return this.film?.barHidden === true;
  }

  get barShown(): boolean {
    return barWanted;
  }

  showBar(shown: boolean): void {
    barWanted = shown;
    this.keepBar();
    this.toldSubtitles();
  }

  private hear(event: MessageEvent) {
    if (this.destroyed || event.source !== this.frame.contentWindow || event.origin !== this.origin) return;
    const film = asSubtitles(event.data);
    if (film !== null) {
      this.film = film;
      this.keepBar();
      this.toldSubtitles();
      return;
    }
    const state = asState(event.data);
    if (state === null) return;
    // A page loaded anew knows nothing of us, and has its bar; a new film in the frame is asked about.
    if (state.event === 'hello' && this.film !== null) {
      this.film = null;
      this.toldSubtitles();
    }
    if (state.event === 'hello' || state.event === 'player' || state.event === 'loadedmetadata' || state.event === 'playing') this.sendSubs({ cmd: 'state' });
    this.time = state.time;
    this.heardAt = performance.now();
    this.length = state.duration;
    // A new video element in the frame comes up with its own sound: it is told this device's volume and mute again.
    if (state.event === 'player' || state.event === 'loadedmetadata') this.siteVolume(this.volume, this.muted);
    if (state.event === 'blocked') {
      this.startingSince = null;
      this.blockedByBrowser();
      return;
    }
    if (state.event === 'starting') {
      // Its play key was pressed; the film is on its way (a server converting it takes a moment).
      this.startingSince = Date.now();
      this.bufferingNow = true;
      return;
    }
    if (state.event === 'waiting') this.bufferingNow = true;
    if (state.ended && state.event === 'ended') {
      this.playingHere = false;
      this.becameEnded();
      return;
    }
    if (state.event === 'seeked') this.becameSeeked();
    const playing = state.ready && !state.paused && !state.ended;
    if (playing && !this.playingHere) {
      this.playingHere = true;
      this.startingSince = null;
      this.hasPlayed = true;
      this.keepBar();
      this.becamePlaying();
    } else if (!playing && this.playingHere && state.ready) {
      this.playingHere = false;
      this.becamePaused();
    }
    if (this.startingSince !== null && Date.now() - this.startingSince > START_WAIT_MS) {
      this.startingSince = null;
      this.bufferingNow = false;
    }
  }

  protected siteTime(): number {
    if (!this.playingHere || this.bufferingNow) return this.time;
    return this.time + (Math.min(COUNT_ON_MS, performance.now() - this.heardAt) / 1000) * this.speed;
  }

  protected siteDuration(): number {
    return this.length;
  }

  protected sitePlay(): void {
    this.send({ cmd: 'play' });
  }

  protected sitePause(): void {
    this.send({ cmd: 'pause' });
  }

  protected siteSeek(seconds: number): void {
    this.time = seconds;
    this.heardAt = performance.now();
    this.send({ cmd: 'seek', seconds });
  }

  protected siteVolume(volume: number, muted: boolean): void {
    this.send({ cmd: 'volume', volume, muted });
  }

  protected siteRate(rate: number): void {
    this.speed = rate;
    this.send({ cmd: 'rate', rate });
  }

  protected siteDestroy(): void {
    window.removeEventListener('message', this.heard);
    // The frame may live on for a moment (the room stops driving it): it gets its bar back.
    if (this.film?.barHidden) this.sendSubs({ cmd: 'bar', hidden: false });
    this.subtitleListeners.clear();
  }

  get isLive(): boolean {
    return false;
  }
}
