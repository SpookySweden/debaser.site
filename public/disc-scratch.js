/*
 * The needle of THE DISC (docs/disc.md, "The scratch"): it reads a song forwards and backwards at whatever speed the hand gives
 * the record. An audio worklet, so it runs beside the page and a busy page never makes it stutter. Served as it is from here
 * because a worklet is loaded by its address. `app/lib/disc/scratch.ts` is the only one that talks to it.
 *
 * What it can read from:
 *   song   the whole song's samples, handed over by the page (16 bit, one channel);
 *   ring   the last seconds of what has just been heard, kept here as it plays (nothing is stored or sent);
 *   plate  a record of our own, one turn long, made below from noise: for songs whose player gives nobody its samples.
 */
const RING_SECONDS = 24;
/** The finger's moves come 60 to 120 times a second; the needle goes in a straight line from one to the next, then is eased. */
const CHASE_SECONDS = 0.008;
/** Let go, the platter takes the record up to its own speed again in about this time. */
const PICK_UP_SECONDS = 0.11;
const PLATE_SECONDS = 1.8;
const FASTEST = 12;

/** One turn of band-passed noise: a quiet hiss with seven louder strokes, each in its own pitch. Read to and fro it is a scratch. */
function makePlate(rate) {
  const length = Math.round(PLATE_SECONDS * rate);
  const out = new Float32Array(length);
  const strokes = [620, 1450, 900, 2100, 760, 1750, 1150];
  // The same noise every time, so that a check hears what a reader hears.
  let seed = 20270101;
  const noise = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  };
  let low = 0;
  let band = 0;
  let most = 0;
  for (let i = 0; i < length; i += 1) {
    const along = (i / length) * strokes.length;
    const stroke = Math.floor(along);
    const part = along - stroke;
    const f = 2 * Math.sin((Math.PI * strokes[stroke]) / rate);
    const high = noise() - low - 0.28 * band;
    band += f * high;
    low += f * band;
    const loud = 0.16 + 0.84 * Math.min(1, part / 0.06) * Math.max(0, 1 - part) ** 1.6;
    out[i] = band * loud;
    most = Math.max(most, Math.abs(out[i]));
  }
  for (let i = 0; i < length; i += 1) out[i] /= most;
  return out;
}

class Needle extends AudioWorkletProcessor {
  constructor() {
    super();
    this.plate = { data: makePlate(sampleRate), rate: sampleRate, scale: 0.8, loop: true };
    this.song = null;
    this.ring = null;
    this.ringHead = 0;
    this.ringFrom = 0;
    /** The song's second at the ring's first ever sample. */
    this.ringZero = 0;
    this.on = null;
    this.down = false;
    this.gate = 0;
    this.gain = 0;
    this.pos = 0;
    this.rate = 1;
    this.wanted = 1;
    this.held = false;
    this.base = 0;
    this.line = { from: 0, to: 0, length: 1, done: 1 };
    this.loud = 1;
    this.hiss = 0;
    this.fade = 0.004;
    this.sinceWord = 0;
    this.port.onmessage = (event) => this.hear(event.data);
  }

  hear(word) {
    if (word.do === 'song') this.song = word.data === null ? null : { data: word.data, rate: word.rate, scale: 1 / 32768, loop: false };
    else if (word.do === 'ring') {
      if (word.keep && this.ring === null) this.ring = new Float32Array(Math.ceil(RING_SECONDS * sampleRate));
      if (!word.keep) this.ring = null;
      this.ringFrom = this.ringHead;
    } else if (word.do === 'take') {
      this.on = word.from;
      if (word.from === 'ring') this.ringZero = word.at - this.ringHead / sampleRate;
      this.pos = word.at;
      this.rate = 1;
      this.wanted = 1;
      this.held = false;
      this.gain = word.gain;
      this.down = true;
      this.fade = 0.004;
      this.loud = word.from === 'plate' ? 0 : 1;
      this.sinceWord = 1e9;
    } else if (word.do === 'bend') {
      this.held = false;
      this.wanted = word.rate;
    } else if (word.do === 'grip') {
      this.held = true;
      this.base = word.at;
      this.line = { from: word.at, to: word.at, length: 1, done: 1 };
    } else if (word.do === 'to') {
      const { from, to, length, done } = this.line;
      const now = from + (to - from) * Math.min(1, done / length);
      this.line = { from: now, to: this.base + word.by, length: Math.max(1, word.over * sampleRate), done: 0 };
    } else if (word.do === 'go') {
      this.held = false;
      this.rate = Math.max(-FASTEST, Math.min(FASTEST, word.rate));
      this.wanted = 1;
    } else if (word.do === 'up') {
      this.down = false;
      this.fade = word.fade;
    }
  }

  sampleOf(of, seconds) {
    const at = seconds * of.rate;
    const { data } = of;
    const length = data.length;
    let i = Math.floor(at);
    const t = at - i;
    if (of.loop) i = ((i % length) + length) % length;
    else if (i < 1 || i > length - 3) return 0;
    const a = data[of.loop ? (i + length - 1) % length : i - 1];
    const b = data[i];
    const c = data[of.loop ? (i + 1) % length : i + 1];
    const d = data[of.loop ? (i + 2) % length : i + 2];
    return (b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))) * of.scale;
  }

  ringSample(seconds) {
    const at = (seconds - this.ringZero) * sampleRate;
    const i = Math.floor(at);
    if (i < this.ringFrom || i < this.ringHead - this.ring.length + 256 || i + 1 >= this.ringHead) return 0;
    const n = this.ring.length;
    const a = this.ring[i % n];
    return a + (this.ring[(i + 1) % n] - a) * (at - i);
  }

  process(inputs, outputs) {
    const input = inputs[0];
    const out = outputs[0][0];
    const many = outputs[0].length;
    if (this.ring !== null && input.length > 0) {
      const n = this.ring.length;
      const [left] = input;
      const right = input[1] ?? left;
      for (let i = 0; i < left.length; i += 1) this.ring[(this.ringHead + i) % n] = (left[i] + right[i]) / 2;
      this.ringHead += left.length;
    }
    if (this.on === null || (!this.down && this.gate < 0.0005)) {
      this.on = null;
      this.gate = 0;
      return true;
    }

    const of = this.on === 'song' ? this.song : this.on === 'plate' ? this.plate : null;
    const step = 1 / sampleRate;
    const chase = 1 - Math.exp(-step / 0.003);
    const pickUp = 1 - Math.exp(-step / PICK_UP_SECONDS);
    const gateBy = 1 - Math.exp(-step / this.fade);
    const loudBy = 1 - Math.exp(-step / 0.005);
    const end = this.on === 'song' && of !== null ? of.data.length / of.rate : Infinity;
    for (let i = 0; i < out.length; i += 1) {
      if (this.held) {
        const { from, to, length, done } = this.line;
        const along = done >= length ? to : from + ((to - from) * done) / length;
        // The line's own speed, and a pull that closes what is left between the needle and it.
        const speed = done >= length ? 0 : (to - from) / (length * step);
        this.line.done = done + 1;
        const asked = speed + (along - this.pos) / CHASE_SECONDS;
        this.rate += (Math.max(-FASTEST, Math.min(FASTEST, asked)) - this.rate) * chase;
      } else this.rate += (this.wanted - this.rate) * pickUp;

      this.pos += this.rate * step;
      if (this.on !== 'plate') {
        if (this.pos < 0) this.pos = 0;
        if (this.pos > end) this.pos = end;
      }
      if (this.on === 'ring') this.pos = Math.min(this.pos, this.ringZero + (this.ringHead - 2) * step);

      const fast = Math.abs(this.rate);
      // Quicker than the song's own speed several of its samples go by in one of ours: they are averaged, not skipped.
      const taps = Math.min(6, Math.max(1, Math.ceil(fast)));
      let sound = 0;
      for (let k = 0; k < taps; k += 1) {
        const at = this.pos - (this.rate * step * k) / taps;
        sound += this.on === 'ring' ? this.ringSample(at) : of === null ? 0 : this.sampleOf(of, at);
      }
      sound /= taps;
      // A needle is moved by the groove: a record lying still makes no sound, and a quick one is a little louder.
      const wanted = this.on === 'plate' && !this.held ? 0 : Math.min(1.2, fast < 1 ? Math.min(1, fast / 0.25) : 1 + (fast - 1) * 0.06);
      this.loud += (wanted - this.loud) * loudBy;
      this.hiss += (Math.random() * 2 - 1 - this.hiss) * 0.5;
      if (this.held && this.on !== 'plate') sound += this.hiss * 0.018 * Math.min(2, fast);
      this.gate += ((this.down ? 1 : 0) - this.gate) * gateBy;
      const said = sound * this.loud * this.gate * this.gain;
      out[i] = said > 0.95 || said < -0.95 ? Math.sign(said) * (0.95 + 0.05 * Math.tanh((Math.abs(said) - 0.95) * 20)) : said;
    }
    for (let c = 1; c < many; c += 1) outputs[0][c].set(out);

    this.sinceWord += out.length;
    if (this.sinceWord > sampleRate * 0.012) {
      this.sinceWord = 0;
      this.port.postMessage({ pos: this.pos, rate: this.rate, at: currentTime + out.length / sampleRate, gate: this.gate });
    }
    return true;
  }
}

registerProcessor('disc-needle', Needle);
