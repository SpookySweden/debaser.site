/**
 * SKY SOUND (R1205-18, SPEC-starfield-descent.md "SKY SOUND"; Luke, 2026-12-05: "Build it, off by default (Recommended)"):
 * the sound of a planet's air, made on the page from what the sky's thread hears as it draws (the meters WIND HERE, STORM
 * HERE, FLASHES and LAST FLASH NEAR, `sim.ts` skySoundMeters). Plain Web Audio on the page's one shared engine
 * (`app/lib/audio/shared-audio.ts`), no library (scout R1205-18's REUSE CARD):
 * - WIND: noise through a band-pass whose middle rises with the wind (a low sigh to a high hiss), gusting slowly.
 * - STORM: the same noise through a low-pass, a rumble as strong as the storm where you are.
 * - THUNDER: for each new flash, a burst of noise through a low-pass, later and duller the farther the flash was.
 * Every level ramps (no clicks). `stop` stops and disconnects every node this made; the shared engine is never closed or
 * paused, as others use it. Browser only: made by `app/components/backdrops/SkySound.tsx`.
 */

/** What the sky hears, 0 to 1 (as the meters carry it, over 100). */
export type SkyLevels = { wind: number; storm: number };

/** Seconds of noise made once and looped (long enough that its repeat isn't heard under the filters). */
export const NOISE_SECONDS = 4;
/** The wind's band: its middle at no wind and at full wind (Hz). */
const WIND_LOW = 260;
const WIND_HIGH = 900;
/** The storm's rumble: under this (Hz). */
const RUMBLE = 140;
/** How fast a level follows (the time constant, seconds): a half-second reading never steps. */
const FOLLOW = 0.35;
/** How fast everything goes quiet on leaving the air (the time constant, seconds): silent well inside a second. */
const HUSH = 0.08;
/**
 * What is heard. LUKE'S QUESTION 2 (not yet answered), on its recommended answer "Wind, storm rumble and thunder after each
 * flash" ('all'); his other answers: 'no-thunder' ("Wind and storm only, no thunder") and 'wind' ("Wind only").
 */
export const HEARD = 'all' as 'all' | 'no-thunder' | 'wind';
/** Loudness at full volume: wind, storm, the loudest thunder (the whole stays well under clipping); 0, not heard. */
const WIND_GAIN = 0.35;
const STORM_GAIN = HEARD === 'wind' ? 0 : 0.55;
const THUNDER_GAIN = HEARD === 'all' ? 0.7 : 0;
/** How many thunder rolls may sound at once (a storm's flurry doesn't stack into a roar). */
const THUNDER_AT_ONCE = 3;

let noise: AudioBuffer | null = null;

export function noiseFor(context: BaseAudioContext): AudioBuffer {
  if (noise !== null && noise.sampleRate === context.sampleRate) return noise;
  const length = Math.floor(context.sampleRate * NOISE_SECONDS);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  // Pinkish noise (Paul Kellet's economy filter, public domain): softer than white, more like air.
  let [b0, b1, b2] = [0, 0, 0];
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + white * 0.099046;
    b1 = 0.963 * b1 + white * 0.2965164;
    b2 = 0.57 * b2 + white * 1.0526913;
    data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.2;
  }
  // The loop's seam faded over 50 ms each side.
  const seam = Math.floor(context.sampleRate * 0.05);
  for (let i = 0; i < seam; i += 1) {
    const f = i / seam;
    data[i] *= f;
    data[length - 1 - i] *= f;
  }
  noise = buffer;
  return buffer;
}

export class SkySound {
  private readonly context: AudioContext;
  private readonly out: GainNode;
  private readonly meter: AnalyserNode;
  private readonly sample: Float32Array<ArrayBuffer>;
  private source: AudioBufferSourceNode | null = null;
  private windBand: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private stormGain: GainNode | null = null;
  private rolls: AudioBufferSourceNode[] = [];

  constructor(context: AudioContext) {
    this.context = context;
    this.out = context.createGain();
    this.meter = context.createAnalyser();
    this.meter.fftSize = 1024;
    this.sample = new Float32Array(this.meter.fftSize);
    this.out.connect(this.meter);
    this.meter.connect(context.destination);
  }

  /** Whether the wind and storm are sounding (nodes made and started). */
  get running(): boolean {
    return this.source !== null;
  }

  /** Thunder rolls still sounding. */
  get rolling(): number {
    return this.rolls.length;
  }

  private begin(): void {
    const c = this.context;
    const source = c.createBufferSource();
    source.buffer = noiseFor(c);
    source.loop = true;
    const windBand = c.createBiquadFilter();
    windBand.type = 'bandpass';
    windBand.frequency.value = WIND_LOW;
    windBand.Q.value = 0.8;
    const windGain = c.createGain();
    windGain.gain.value = 0;
    const rumble = c.createBiquadFilter();
    rumble.type = 'lowpass';
    rumble.frequency.value = RUMBLE;
    const stormGain = c.createGain();
    stormGain.gain.value = 0;
    source.connect(windBand).connect(windGain).connect(this.out);
    source.connect(rumble).connect(stormGain).connect(this.out);
    source.start(0, Math.random() * NOISE_SECONDS);
    Object.assign(this, { source, windBand, windGain, stormGain });
  }

  /**
   * The levels heard now, `volume` the knob (0 to 1) and `duck` how much of it is left under the music (1: none playing).
   * Starts the nodes the first time something is to be heard.
   */
  set(levels: SkyLevels, volume: number, duck: number): void {
    const loud = volume * duck;
    if (loud > 0 && (levels.wind > 0 || levels.storm > 0)) this.wake();
    if (!this.running) {
      if (loud <= 0 || (levels.wind <= 0 && levels.storm <= 0)) return;
      this.begin();
    }
    const now = this.context.currentTime;
    // Slow gusts: two slow waves, so the wind rises and falls without a beat you can count.
    const gust = 0.72 + 0.28 * Math.sin(now * 0.9) * Math.sin(now * 0.37 + 1);
    this.windGain!.gain.setTargetAtTime(loud * WIND_GAIN * levels.wind ** 1.2 * gust, now, FOLLOW);
    this.windBand!.frequency.setTargetAtTime(WIND_LOW + (WIND_HIGH - WIND_LOW) * levels.wind * gust, now, FOLLOW);
    this.stormGain!.gain.setTargetAtTime(loud * STORM_GAIN * levels.storm, now, FOLLOW);
  }

  /** A thunder roll for a flash: `strength` 0 to 1 (its storm), `close` 0 at the horizon to 1 nearest, at `volume`. */
  thunder(strength: number, close: number, volume: number): void {
    if (volume <= 0 || THUNDER_GAIN <= 0 || this.rolls.length >= THUNDER_AT_ONCE) return;
    const c = this.context;
    this.wake();
    // Sound is slower than light: a near flash rolls in at once, one at the horizon a couple of seconds after.
    const at = c.currentTime + 0.25 + 2.2 * (1 - close);
    const roll = c.createBufferSource();
    roll.buffer = noiseFor(c);
    const dull = c.createBiquadFilter();
    dull.type = 'lowpass';
    dull.frequency.value = 90 + 520 * close * close;
    const gain = c.createGain();
    const peak = volume * THUNDER_GAIN * (0.35 + 0.65 * strength) * (0.4 + 0.6 * close);
    const rise = 0.04 + 0.25 * (1 - close);
    const fall = 1.6 + 2.4 * (1 - close);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(peak, at + rise);
    gain.gain.setTargetAtTime(0, at + rise, fall / 4);
    roll.connect(dull).connect(gain).connect(this.out);
    roll.start(at, Math.random() * (NOISE_SECONDS - 1), rise + fall + 0.2);
    this.rolls.push(roll);
    roll.onended = () => {
      this.rolls = this.rolls.filter((one) => one !== roll);
      roll.disconnect();
      dull.disconnect();
      gain.disconnect();
    };
  }

  /** Everything this makes, thunder still rolling too, fades out at once (nothing stopped yet: `stop` after). */
  hush(): void {
    this.out.gain.setTargetAtTime(0, this.context.currentTime, HUSH);
  }

  /** Back up after a hush. */
  private wake(): void {
    if (this.out.gain.value < 1) this.out.gain.setTargetAtTime(1, this.context.currentTime, 0.02);
  }

  /** How loud what this makes is right now (the output's RMS, 0 to about 1). */
  level(): number {
    this.meter.getFloatTimeDomainData(this.sample);
    let sum = 0;
    for (let i = 0; i < this.sample.length; i += 1) sum += this.sample[i] * this.sample[i];
    return Math.sqrt(sum / this.sample.length);
  }

  /** Stops the wind and the storm (and, with `rolls`, the thunder still sounding): every node stopped and let go. */
  stop(rolls = false): void {
    if (this.source !== null) {
      this.source.stop();
      this.source.disconnect();
      this.windBand?.disconnect();
      this.windGain?.disconnect();
      this.stormGain?.disconnect();
    }
    Object.assign(this, { source: null, windBand: null, windGain: null, stormGain: null });
    if (rolls) {
      for (const roll of this.rolls) roll.stop();
      this.rolls = [];
    }
  }

  /** Done for good: everything stopped and this one's own output let go (the shared engine stays). */
  close(): void {
    this.stop(true);
    this.out.disconnect();
    this.meter.disconnect();
  }
}
