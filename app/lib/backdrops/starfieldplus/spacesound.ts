/**
 * SPACE SOUND (LIVING SKY's "Sound following the place"; Luke, 2026-12-13: "Separate knob, off (Recommended)"): outer space
 * heard from the gas where the camera is, as loud as the SPACE SOUND knob, silent with it at 0. Three voices from the same
 * noise as SKY SOUND (`skysound.ts`; no recordings, no library): a low WASH inside a gas cloud, slowly surging; a faint HISS
 * in the gaps; a little SHIMMER where the old stars crowd. The levels come from `cyclical/placesound.ts` through the sky's
 * meters. Every level ramps (no clicks). Browser only: made by `app/components/backdrops/SkySound.tsx`.
 */
import type { PlaceLevels } from '../cyclical/placesound';
import { noiseFor, NOISE_SECONDS } from './skysound';

/** Loudness at the knob's top: all three together stay well under clipping, and under the planet wind. */
export const SPACE_GAIN = { wash: 0.3, hiss: 0.07, shimmer: 0.05 } as const;
/** The wash's cut (Hz), the hiss's floor (Hz), the shimmer's middle (Hz) and how narrow it is. */
const WASH_CUT = 190;
const HISS_FLOOR = 4500;
const SHIMMER_AT = 2600;
const SHIMMER_Q = 7;
/** How fast a level follows (the time constant, seconds), and how fast everything goes quiet. */
const FOLLOW = 0.35;
const HUSH = 0.08;

export class SpaceSound {
  private readonly context: AudioContext;
  private readonly out: GainNode;
  private readonly meter: AnalyserNode;
  private readonly sample: Float32Array<ArrayBuffer>;
  private source: AudioBufferSourceNode | null = null;
  private nodes: AudioNode[] = [];
  private gains: { wash: GainNode; hiss: GainNode; shimmer: GainNode } | null = null;

  constructor(context: AudioContext) {
    this.context = context;
    this.out = context.createGain();
    this.meter = context.createAnalyser();
    this.meter.fftSize = 1024;
    this.sample = new Float32Array(this.meter.fftSize);
    this.out.connect(this.meter);
    this.meter.connect(context.destination);
  }

  /** Whether the voices are sounding (nodes made and started). */
  get running(): boolean {
    return this.source !== null;
  }

  private begin(): void {
    const c = this.context;
    const source = c.createBufferSource();
    source.buffer = noiseFor(c);
    source.loop = true;
    const voice = (type: BiquadFilterType, at: number, q: number): GainNode => {
      const filter = c.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = at;
      filter.Q.value = q;
      const gain = c.createGain();
      gain.gain.value = 0;
      source.connect(filter).connect(gain).connect(this.out);
      this.nodes.push(filter, gain);
      return gain;
    };
    this.gains = { wash: voice('lowpass', WASH_CUT, 0.7), hiss: voice('highpass', HISS_FLOOR, 0.5), shimmer: voice('bandpass', SHIMMER_AT, SHIMMER_Q) };
    source.start(0, Math.random() * NOISE_SECONDS);
    this.source = source;
  }

  /**
   * The levels heard now, `volume` the knob (0 to 1) and `duck` how much of it is left under the music (1: none playing).
   * Starts the nodes the first time something is to be heard.
   */
  set(levels: PlaceLevels, volume: number, duck: number): void {
    const loud = volume * duck;
    const any = levels.wash > 0 || levels.hiss > 0 || levels.shimmer > 0;
    if (!this.running) {
      if (loud <= 0 || !any) return;
      this.begin();
    }
    const now = this.context.currentTime;
    if (loud > 0 && any && this.out.gain.value < 1) this.out.gain.setTargetAtTime(1, now, 0.02);
    // The wash surges slowly and the shimmer comes and goes, so neither is a flat drone.
    const surge = 0.75 + 0.25 * Math.sin(now * 0.23) * Math.sin(now * 0.11 + 2);
    const glint = 0.6 + 0.4 * Math.sin(now * 1.7) * Math.sin(now * 0.53 + 1);
    this.gains!.wash.gain.setTargetAtTime(loud * SPACE_GAIN.wash * levels.wash * surge, now, FOLLOW);
    this.gains!.hiss.gain.setTargetAtTime(loud * SPACE_GAIN.hiss * levels.hiss, now, FOLLOW);
    this.gains!.shimmer.gain.setTargetAtTime(loud * SPACE_GAIN.shimmer * levels.shimmer * glint, now, FOLLOW);
  }

  /** Everything fades out at once (nothing stopped yet: `stop` after). */
  hush(): void {
    this.out.gain.setTargetAtTime(0, this.context.currentTime, HUSH);
  }

  /** How loud what this makes is right now (the output's RMS, 0 to about 1). */
  level(): number {
    this.meter.getFloatTimeDomainData(this.sample);
    let sum = 0;
    for (let i = 0; i < this.sample.length; i += 1) sum += this.sample[i] * this.sample[i];
    return Math.sqrt(sum / this.sample.length);
  }

  /** Every node stopped and let go. */
  stop(): void {
    this.source?.stop();
    this.source?.disconnect();
    for (const node of this.nodes) node.disconnect();
    this.source = null;
    this.nodes = [];
    this.gains = null;
  }

  /** Done for good: everything stopped and this one's own output let go (the shared engine stays). */
  close(): void {
    this.stop();
    this.out.disconnect();
    this.meter.disconnect();
  }
}
