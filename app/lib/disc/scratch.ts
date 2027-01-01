import { isFollowing } from '../audio/follow';
import { sharedAudioContext } from '../audio/shared-audio';
import { soundTrack, tapSound } from '../watch/audio-tap';
import { Hand, songPlace } from './hand';

/**
 * The scratch (docs/disc.md): what a hand on the record does to what is playing. `hand.ts` says what the hand means, the needle
 * (`public/disc-scratch.js`, an audio worklet) makes the sound; this is the part between them and the site's one player.
 *
 * The song's own element is never paused and never re-routed. While a hand has the song the element is muted and held where it is
 * (its speed 0), the needle sounds in its place, and afterwards the element is moved to where the hand let go, comes up under
 * the needle and is faded in once the two are in step. So the player, the room and the history never see a pause.
 *
 * What the needle reads, the best there is:
 *   song   the whole song's samples: a file whose host lets the page read it, up to `LONGEST` seconds, not on a metered line;
 *   ring   the last seconds heard, copied as they play: longer files, metered lines, and until the samples have come;
 *   plate  our own record of noise: a player or a host that gives nobody its samples. The song waits meanwhile; a video goes low.
 */
export type ScratchState = 'off' | 'scratch' | 'settle';
/** The whole record, which is for whatever plays, or the song's own in MUSIC. */
export type HandOn = 'deck' | 'song';
export type ScratchFrom = 'song' | 'ring' | 'plate';

export type Playing = {
  audio: HTMLAudioElement | null;
  src: string | null;
  playing: boolean;
  volume: number;
  length: number;
  /** In somebody else's room: their song is never moved from here. */
  guest: boolean;
  seek: (seconds: number) => void;
};

/** A video that is on and takes orders, with its sound now. */
export type VideoSound = { volume: number; muted: boolean; order: (volume: number, muted: boolean) => void };

const KEY = 'debaser.disc.scratch.v1';
const NEEDLE = '/disc-scratch.js';
/** A longer song's samples would take too much of a phone's memory: the ring does for it. */
const LONGEST = 8 * 60;
const LARGEST = 30_000_000;
/** Enough for what is heard while a hand is on the record, in half the room. */
const KEPT_RATE = 32_000;
const SLICE = 1 << 17;
/** The samples are asked for once the song itself has had this long to get going. */
const ASK_AFTER_MS = 1800;
/** The element is sent this far ahead of the needle, and waits there for it. */
const LEAD = 0.22;
/** As the needle does, let go (`PICK_UP_SECONDS`). */
const PICK_UP = 0.11;
const TOGETHER = 0.012;
const SETTLE_MS = 24;
const SETTLE_LONGEST_MS = 2600;
/** With the ring, the element runs on this long under the hand, so that there is something to push forward into. */
const RING_AHEAD_MS = 1600;
const RESTS_AFTER_MS = 70;
const VIDEO_LOW = 0.2;
/** Flicked away, the song is heard running out for about this long; if no other has come by then, it goes on itself. */
const AWAY_FADE = 0.1;
const AWAY_MS = 320;

let on: boolean | null = null;
const hearing = new Set<() => void>();

export function scratchOn(): boolean {
  if (on !== null) return on;
  try {
    on = window.localStorage.getItem(KEY) !== 'off';
  } catch {
    on = true;
  }
  return on;
}

export function setScratch(next: boolean) {
  on = next;
  try {
    window.localStorage.setItem(KEY, next ? 'on' : 'off');
  } catch {
    // Kept for this visit only.
  }
  if (!next) scratch.drop();
  hearing.forEach((tell) => tell());
}

export function subscribeToScratch(tell: () => void): () => void {
  hearing.add(tell);
  return () => hearing.delete(tell);
}

type Line = { saveData?: boolean; type?: string; effectiveType?: string };
function metered(): boolean {
  const line = (navigator as Navigator & { connection?: Line }).connection;
  return line?.saveData === true || line?.type === 'cellular' || (line?.effectiveType !== undefined && line.effectiveType !== '4g');
}

const clamp = (value: number, most: number) => Math.max(-most, Math.min(most, value));

class Scratch {
  /** Told at each change, for the record's picture and for a check to read. */
  onSay: (state: ScratchState, from: ScratchFrom | null) => void = () => undefined;
  /** The hand turned round while it had the song. */
  onRound: () => void = () => undefined;

  private now: Playing = { audio: null, src: null, playing: false, volume: 1, length: 0, guest: false, seek: () => undefined };
  private video: VideoSound | null = null;
  private state: ScratchState = 'off';
  private from: ScratchFrom | null = null;
  private context: AudioContext | null = null;
  private needle: AudioWorkletNode | null = null;
  private making: Promise<void> | null = null;
  private word = { pos: 0, rate: 1, at: 0 };

  private samplesOf: string | null = null;
  private refusedOf: string | null = null;
  private asking: { src: string; stop: AbortController } | null = null;
  private askTimer = 0;
  private tap: { node: MediaStreamAudioSourceNode; track: string; since: number } | null = null;

  private hand: Hand | null = null;
  private rounds = 0;
  private base = 0;
  private lastMove = 0;
  private gap = 0.016;
  private restTimer = 0;
  private aheadTimer = 0;
  private settleTimer = 0;
  private awayTimer = 0;
  private fadeTimer = 0;
  private sent: { to: number; arrived: boolean } | null = null;
  private held: HTMLAudioElement | null = null;
  private ours = 0;
  private lowered: VideoSound | null = null;

  /** What is playing now; called at every change of it. */
  follow(now: Playing, video: VideoSound | null) {
    const before = this.now;
    this.now = now;
    this.video = video;
    if (this.state !== 'off' && (before.src !== now.src || (before.playing && !now.playing))) this.drop();
    if (before.src !== now.src) this.forget();
    if (now.playing && scratchOn()) this.prepare();
    else if (!now.playing) this.untap();
    if (video !== null && scratchOn()) void this.make();
  }

  /** Where in the song the hand is, while it has it. */
  get place(): number | null {
    return this.hand !== null && this.from !== null ? songPlace(this.base, this.hand.by, this.now.length) : null;
  }

  // ------------------------------------------------------------------------------------------ made ready

  private make(): Promise<void> {
    if (this.making !== null) return this.making;
    const context = sharedAudioContext();
    if (context === null || context.audioWorklet === undefined) return (this.making = Promise.resolve());
    this.context = context;
    this.making = context.audioWorklet
      .addModule(NEEDLE)
      .then(() => {
        const needle = new AudioWorkletNode(context, 'disc-needle', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2] });
        needle.port.onmessage = (event: MessageEvent<{ pos: number; rate: number; at: number }>) => {
          this.word = event.data;
        };
        needle.connect(context.destination);
        this.needle = needle;
      })
      .catch(() => undefined);
    return this.making;
  }

  private prepare() {
    const { src } = this.now;
    void this.make().then(() => {
      if (this.now.src === src && this.now.playing && this.samplesOf !== src) this.listen();
    });
    if (src === null || this.samplesOf === src || this.refusedOf === src || this.asking?.src === src || this.askTimer !== 0) return;
    this.askTimer = window.setTimeout(() => {
      this.askTimer = 0;
      if (this.now.src === src && this.now.playing) void this.ask(src);
    }, ASK_AFTER_MS);
  }

  /** The ring: the element's one shared copy (`audio-tap.ts`), into the needle, which keeps only its last seconds. */
  private listen() {
    const { context, needle } = this;
    const track = soundTrack(tapSound(this.now.audio));
    if (context === null || needle === null || track === null || this.tap?.track === track.id) return;
    this.untap();
    try {
      const node = context.createMediaStreamSource(new MediaStream([track]));
      needle.port.postMessage({ do: 'ring', keep: true });
      node.connect(needle);
      this.tap = { node, track: track.id, since: performance.now() };
      this.now.audio?.addEventListener('seeking', this.onJump);
    } catch {
      this.tap = null;
    }
  }

  private untap() {
    if (this.tap === null || this.from === 'ring') return;
    this.tap.node.disconnect();
    this.tap = null;
    this.now.audio?.removeEventListener('seeking', this.onJump);
    this.needle?.port.postMessage({ do: 'ring', keep: false });
  }

  /** The song was moved by somebody: what was heard before is no longer what lies behind it. */
  private onJump = () => {
    if (this.held === null) this.tell({ do: 'ring', keep: true });
  };

  private forget() {
    window.clearTimeout(this.askTimer);
    this.askTimer = 0;
    this.asking?.stop.abort();
    this.asking = null;
    if (this.samplesOf !== null) this.needle?.port.postMessage({ do: 'song', data: null });
    this.samplesOf = null;
    this.refusedOf = null;
    this.untap();
  }

  private async ask(src: string) {
    const { audio, length } = this.now;
    if (audio === null || metered() || !(length > 0) || length > LONGEST) return;
    // Its host was asked already, and lets no page read it.
    if (audio.getAttribute('crossorigin') === null && !audio.currentSrc.startsWith('blob:')) return;
    const stop = new AbortController();
    this.asking = { src, stop };
    try {
      const answer = await fetch(audio.currentSrc || src, { signal: stop.signal });
      if (!answer.ok || Number(answer.headers.get('content-length') ?? 0) > LARGEST) {
        this.refusedOf = src;
        stop.abort();
        return;
      }
      const bytes = await answer.arrayBuffer();
      if (stop.signal.aborted || bytes.byteLength > LARGEST) return;
      const heard = await new OfflineAudioContext(1, 1, KEPT_RATE).decodeAudioData(bytes);
      const left = heard.getChannelData(0);
      const right = heard.numberOfChannels > 1 ? heard.getChannelData(1) : left;
      const data = new Int16Array(left.length);
      // In slices, with a breath between them, so that the record never misses a picture for it.
      for (let at = 0; at < data.length; at += SLICE) {
        const end = Math.min(data.length, at + SLICE);
        for (let i = at; i < end; i += 1) data[i] = Math.max(-32767, Math.min(32767, (left[i] + right[i]) * 16383.5));
        await new Promise((done) => window.setTimeout(done, 0));
        if (stop.signal.aborted) return;
      }
      await this.make();
      if (this.needle === null || this.now.src !== src) return;
      this.needle.port.postMessage({ do: 'song', data, rate: heard.sampleRate }, [data.buffer]);
      this.samplesOf = src;
      this.untap();
    } catch {
      // Its host gives a page nothing to read, or it is no file at all: the ring or the plate does for it.
      if (!stop.signal.aborted) this.refusedOf = src;
    } finally {
      if (this.asking?.stop === stop) this.asking = null;
    }
  }

  private best(): ScratchFrom {
    if (this.samplesOf !== null && this.samplesOf === this.now.src) return 'song';
    if (this.tap !== null && performance.now() - this.tap.since > 400) return 'ring';
    return 'plate';
  }

  // ------------------------------------------------------------------------------------------ the hand

  /** A hand has begun to turn the record, and has what plays. False: there is nothing to scratch, and the record only turns. */
  hold(hand: HandOn, angle: number, at: number): boolean {
    const { context, needle, now } = this;
    if (!scratchOn()) return false;
    const song = now.playing && now.audio !== null && !now.audio.paused && (!now.audio.muted || this.held === now.audio);
    if (!song && (this.video === null || this.video.muted || hand === 'song')) return false;
    if (context === null || needle === null) return false;
    if (context.state !== 'running') {
      void context.resume().catch(() => undefined);
      return false;
    }
    window.clearInterval(this.settleTimer);
    this.stopAway();
    this.hand = new Hand(angle, at);
    this.rounds = 0;
    this.lastMove = at;
    if (!song) {
      this.from = 'plate';
      this.grip();
      return true;
    }
    const audio = now.audio as HTMLAudioElement;
    if (this.fadeTimer !== 0) this.fadeOver();
    if (this.held === null || this.from === 'plate') {
      this.from = this.best();
      this.hear(audio);
      if (this.from !== 'plate') this.take(audio.currentTime + this.late);
    }
    this.grip();
    return true;
  }

  turn(angle: number, at: number) {
    const { hand } = this;
    if (hand === null) return;
    const ms = at - this.lastMove;
    if (ms > 0) this.gap += (Math.max(0.006, Math.min(0.034, ms / 1000)) - this.gap) * 0.3;
    this.lastMove = at;
    hand.move(angle, at);
    this.tell({ do: 'to', by: hand.by, over: this.gap });
    if (hand.turns !== this.rounds) this.onRound();
    this.rounds = hand.turns;
    window.clearTimeout(this.restTimer);
    this.restTimer = window.setTimeout(() => hand.rest(), RESTS_AFTER_MS);
  }

  /** The hand is off. `away`: it was a flick, and another song is about to come. */
  letGo(at: number, away = false) {
    const { hand, now, from } = this;
    if (hand === null) return;
    if (at - this.lastMove > RESTS_AFTER_MS) hand.rest();
    window.clearTimeout(this.restTimer);
    window.clearTimeout(this.aheadTimer);
    this.hand = null;
    const audio = this.held;
    if (audio === null) {
      // A video: its sound comes up again and our own record falls silent.
      this.raiseVideo();
      this.tell({ do: 'up', fade: 0.03 });
      this.end();
      return;
    }
    if (away) {
      // The needle runs out as the hand threw it, and the element stays silent until the next song is in it.
      if (from !== 'plate') this.tell({ do: 'go', rate: clamp(hand.rate, 12) });
      this.tell({ do: 'up', fade: AWAY_FADE });
      this.say('settle');
      this.awayTimer = window.setTimeout(() => {
        this.awayTimer = 0;
        if (this.held === audio) this.back(audio);
      }, AWAY_MS);
      return;
    }
    if (from === 'plate') {
      if (!this.slips) now.seek(songPlace(this.base, hand.by, now.length));
      this.tell({ do: 'up', fade: 0.03 });
      this.back(audio);
      return;
    }
    const rate = clamp(hand.rate, 12);
    const place = songPlace(this.base, hand.by, now.length);
    this.tell({ do: 'go', rate });
    // The needle's last word is from before the hand let go.
    this.word = { pos: place, rate, at: this.context?.currentTime ?? 0 };
    const known = from === 'song' || place + LEAD * 2 < this.base;
    if (this.slips || !known) {
      // Somebody else's song goes on where theirs is; and past what the ring has heard there is nothing to read: the song itself takes over.
      if (!this.slips) now.seek(place);
      this.tell({ do: 'up', fade: 0.05 });
      this.back(audio);
      return;
    }
    this.send(place + LEAD + (rate - 1) * PICK_UP);
    this.say('settle');
    this.settle(audio);
  }

  /** Everything as it was, at once: the page is hidden, the song was changed or paused, or the record has gone. */
  drop() {
    window.clearTimeout(this.restTimer);
    window.clearTimeout(this.aheadTimer);
    window.clearInterval(this.settleTimer);
    this.hand = null;
    this.raiseVideo();
    if (this.state === 'off') return;
    // (Flicked away it is running out already.)
    if (!this.stopAway()) this.tell({ do: 'up', fade: 0.02 });
    if (this.held !== null) this.back(this.held);
    else this.end();
  }

  // ------------------------------------------------------------------------------------------ between the element and the needle

  /** How much later than the engine's clock its sound is heard. */
  private get late(): number {
    return (this.context?.baseLatency ?? 0) + (this.context?.outputLatency ?? 0);
  }

  /** True when a song was on its way out. */
  private stopAway(): boolean {
    const was = this.awayTimer !== 0;
    window.clearTimeout(this.awayTimer);
    this.awayTimer = 0;
    return was;
  }

  /** Another's broadcast or room: the song is not ours to move. */
  get slips(): boolean {
    return this.now.guest || isFollowing();
  }

  private tell(word: Record<string, unknown>) {
    this.needle?.port.postMessage(word);
  }

  private say(state: ScratchState) {
    this.state = state;
    this.onSay(state, state === 'off' ? null : this.from);
  }

  /** Where the needle is now, from its last word. */
  private get needleAt(): number {
    return this.word.pos + this.word.rate * ((this.context?.currentTime ?? 0) - this.word.at);
  }

  /** The element is ours for a moment: its changes of speed are the hand's, and the player need not hear of them. */
  private hear(audio: HTMLAudioElement) {
    if (this.held === audio) return;
    this.held = audio;
    this.ours = 0;
    audio.addEventListener('ratechange', this.onRate, { capture: true });
    audio.addEventListener('seeked', this.onSeeked);
    audio.preservesPitch = false;
  }

  private onRate = (event: Event) => {
    if (this.ours <= 0) return;
    this.ours -= 1;
    event.stopImmediatePropagation();
  };

  private onSeeked = () => {
    if (this.sent !== null) this.sent.arrived = true;
  };

  private speed(audio: HTMLAudioElement, rate: number) {
    if (audio.playbackRate === rate) return;
    this.ours += 1;
    audio.playbackRate = rate;
  }

  private take(at: number) {
    this.tell({ do: 'take', from: this.from, at, gain: this.now.volume });
    this.word = { pos: at, rate: 1, at: this.context?.currentTime ?? 0 };
    if (this.held !== null) this.held.muted = true;
  }

  /** From here on the sound is the finger's. */
  private grip() {
    const audio = this.held;
    this.say('scratch');
    if (this.from === 'plate') {
      this.base = audio?.currentTime ?? 0;
      this.tell({ do: 'take', from: 'plate', at: this.base, gain: audio === null ? (this.video?.volume ?? 1) : this.now.volume });
      if (audio !== null) audio.muted = true;
      else this.lowerVideo();
    } else this.base = this.needleAt;
    this.tell({ do: 'grip', at: this.base });
    if (audio === null || this.slips) return;
    this.sent = null;
    if (this.from !== 'ring') this.speed(audio, 0);
    else this.aheadTimer = window.setTimeout(() => this.speed(audio, 0), RING_AHEAD_MS);
  }

  private lowerVideo() {
    if (this.video === null || this.lowered !== null) return;
    this.lowered = this.video;
    this.video.order(this.video.volume * VIDEO_LOW, false);
  }

  private raiseVideo() {
    this.lowered?.order(this.lowered.volume, this.lowered.muted);
    this.lowered = null;
  }

  /** The element goes ahead to a place and waits there for the needle. */
  private send(to: number) {
    const last = this.now.length > 0 ? this.now.length - 0.3 : to;
    const place = Math.max(0, Math.min(last, to));
    if (this.held !== null) this.speed(this.held, 0);
    this.sent = { to: place, arrived: false };
    this.now.seek(place);
  }

  /** The two are brought into step: the needle leans a little faster or slower until nobody can hear which of them it is. */
  private settle(audio: HTMLAudioElement) {
    window.clearInterval(this.settleTimer);
    const began = performance.now();
    let running = 0;
    let good = 0;
    this.settleTimer = window.setInterval(() => {
      const time = performance.now();
      const heard = this.needleAt - this.late;
      if (time - began > SETTLE_LONGEST_MS) {
        this.meet(audio);
        return;
      }
      if (audio.playbackRate === 0) {
        if (this.sent === null || !this.sent.arrived || heard < this.sent.to - 0.015) return;
        this.speed(audio, 1);
        this.sent = null;
        running = time;
        return;
      }
      if (time - running < 90) return;
      const off = audio.currentTime - heard;
      good = Math.abs(off) < TOGETHER ? good + 1 : 0;
      if (good >= 3 || Math.abs(off) > 1.2) this.meet(audio);
      else this.tell({ do: 'bend', rate: 1 + clamp(off * 3.2, 0.14) });
    }, SETTLE_MS);
  }

  private meet(audio: HTMLAudioElement) {
    window.clearInterval(this.settleTimer);
    this.tell({ do: 'up', fade: 0.03 });
    this.back(audio);
  }

  /** The element sounds again, faded in. */
  private back(audio: HTMLAudioElement) {
    this.speed(audio, 1);
    audio.preservesPitch = true;
    audio.muted = false;
    let step = 0;
    window.clearInterval(this.fadeTimer);
    audio.volume = this.now.volume * 0.2;
    this.fadeTimer = window.setInterval(() => {
      step += 1;
      audio.volume = this.now.volume * Math.min(1, 0.2 + step * 0.2);
      if (step >= 4) this.fadeOver();
    }, 14);
    this.end();
  }

  private fadeOver() {
    window.clearInterval(this.fadeTimer);
    this.fadeTimer = 0;
    if (this.now.audio !== null) this.now.audio.volume = this.now.volume;
  }

  private end() {
    const audio = this.held;
    if (audio !== null) {
      audio.removeEventListener('seeked', this.onSeeked);
      // Its last change of speed is told a moment later.
      window.setTimeout(() => {
        if (this.held !== audio) audio.removeEventListener('ratechange', this.onRate, { capture: true });
      }, 200);
    }
    const ring = this.from === 'ring';
    this.held = null;
    this.sent = null;
    this.from = null;
    this.say('off');
    // What the ring holds is no longer in one piece with what comes: it begins afresh.
    if (ring) {
      this.untap();
      if (this.now.playing && this.samplesOf !== this.now.src) this.listen();
    }
  }
}

/** One record, one hand, one needle. */
export const scratch = new Scratch();
