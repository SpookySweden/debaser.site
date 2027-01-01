import { sharedAudioContext } from '../audio/shared-audio';
import { loudness, SILENCE, usualLoudness } from '../watch/visualiser';
import { soundTrack, tapSound } from '../watch/audio-tap';
import { PLATTER_SPEED } from './hand';

/**
 * What the sky hears (docs/disc.md, "The sky"): the song's own sound, measured from the one copy the site already keeps of it
 * (`audio-tap.ts`). Nothing anyone hears passes through here. A player or a browser that lends nobody its sound leaves the sky to its
 * own slow time (`hears` false): nothing is made up.
 */
export type Heard = {
  /** Whether it is the song that is heard. */
  hears: boolean;
  /** 0 to 1, against how loud the last seconds were: a quiet song moves the sky as much as a loud one. */
  loud: number;
  bass: number;
  /** A beat has just come: 1, and dying away within a third of a second. */
  beat: number;
  /** True on the one frame it came. */
  struck: boolean;
};

const BASS_HZ = 160;
/** A hand slower than this, radians a second, goes neither way. */
const TURNS = 0.8;
/** Two beats are never nearer than this. */
const APART = 0.24;

/** A band's byte is its loudness in steps of decibels (-100 to -30): as an amount, or a drum would hardly stand out from what lies under it. */
const amount = (byte: number): number => 10 ** ((byte / 255) * 3.5 - 3.5);
/** Under this there is no bass to speak of. */
const QUIET = 0.01;

/**
 * Whether the sky goes by the hand, by what the record says of the scratch. Let go, a song still turns the record until the two are one; under a
 * video it stands still, and that may take seconds: the sky goes back to its own time at once.
 */
export const goesByHand = (scratch: string | undefined, playing: boolean): boolean => scratch === 'scratch' || (scratch === 'settle' && playing);

export class SkyEar {
  readonly heard: Heard = { hears: false, loud: 0, bass: 0, beat: 0, struck: false };
  private node: AnalyserNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private track: MediaStreamTrack | null = null;
  private wave = new Uint8Array(512);
  private bands = new Uint8Array(256);
  private usual = 0;
  private usualBass = 0;
  private since = 1;
  private lowWas = 0;
  private way = 0;

  /** Listens once more; `seconds` since the last time. */
  listen(element: HTMLMediaElement | null, playing: boolean, seconds: number): Heard {
    const { heard } = this;
    heard.struck = false;
    this.way = 0;
    this.since += seconds;
    const on = playing && this.follow(element);
    let now = 0;
    let low = 0;
    if (on && this.node !== null) {
      this.node.getByteTimeDomainData(this.wave);
      now = loudness(this.wave);
      this.node.getByteFrequencyData(this.bands);
      const top = Math.max(2, Math.round((BASS_HZ / this.node.context.sampleRate) * this.node.fftSize));
      for (let n = 0; n < top; n += 1) low += amount(this.bands[n + 1]) / top;
    }
    const sounds = now > SILENCE;
    // Its memory is in frames of a sixtieth.
    if (sounds) for (let n = 0; n < Math.max(1, Math.round(seconds * 60)); n += 1) [this.usual, this.usualBass] = [usualLoudness(this.usual, now), usualLoudness(this.usualBass, low)];
    const loud = sounds ? Math.min(1, (now / Math.max(SILENCE, this.usual)) * 0.5) : 0;
    const bass = sounds && this.usualBass > QUIET ? Math.min(1, (low / this.usualBass) * 0.5) : 0;
    if (sounds && low > this.usualBass * 1.35 && low > QUIET && low > this.lowWas * 1.15 && this.since > APART) {
      heard.struck = true;
      heard.beat = 1;
      this.since = 0;
    } else heard.beat = Math.max(0, heard.beat - seconds * 3.2);
    // Up at once, down slowly.
    this.lowWas = low;
    const ease = (was: number, to: number) => (to > was ? was + (to - was) * Math.min(1, seconds * 24) : was + (to - was) * Math.min(1, seconds * 3.5));
    heard.loud = ease(heard.loud, loud);
    heard.bass = ease(heard.bass, bass);
    heard.hears = sounds || (on && heard.hears);
    return heard;
  }

  /**
   * A hand has the song (the scratch): its own element is silent then, and what is heard is what the hand makes of it. So the sky goes by
   * the hand: as loud as it is quick (the record's own speed is half), and a beat each time it turns round.
   */
  byHand(speed: number, seconds: number): Heard {
    const { heard } = this;
    this.since += seconds;
    const way = Math.abs(speed) < TURNS ? 0 : Math.sign(speed);
    heard.struck = way !== 0 && this.way !== 0 && way !== this.way && this.since > APART / 2;
    if (way !== 0) this.way = way;
    if (heard.struck) this.since = 0;
    heard.beat = heard.struck ? 1 : Math.max(0, heard.beat - seconds * 3.2);
    const to = Math.min(1, (Math.abs(speed) / PLATTER_SPEED) * 0.5);
    const ease = Math.min(1, seconds * (to > heard.loud ? 24 : 6));
    heard.loud += (to - heard.loud) * ease;
    heard.bass += (to - heard.bass) * ease;
    heard.hears = true;
    return heard;
  }

  private follow(element: HTMLMediaElement | null): boolean {
    const copy = tapSound(element);
    const track = soundTrack(copy);
    if (track === null) return false;
    if (track === this.track && this.node !== null) return this.node.context.state === 'running';
    const audio = sharedAudioContext();
    if (audio === null) return false;
    if (audio.state !== 'running') {
      void audio.resume().catch(() => undefined);
      return false;
    }
    this.source?.disconnect();
    this.node ??= Object.assign(audio.createAnalyser(), { fftSize: 512, smoothingTimeConstant: 0.4 });
    this.source = audio.createMediaStreamSource(new MediaStream([track]));
    this.source.connect(this.node);
    this.track = track;
    return true;
  }

  stop(): void {
    this.source?.disconnect();
    this.node?.disconnect();
    this.source = this.node = this.track = null;
  }
}
