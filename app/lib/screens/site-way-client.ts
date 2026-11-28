import type { ConnectionHooks, StreamStats } from './connection';
import { sessionHeaders } from './host-client';
import { avcCodecOf, pictureRule, placeInTime, readSiteMessage, siteControlMessage, siteSocketUrl, SITE_KIND, soundStart, SOUND_LEAD_S, type SiteMessage } from './site-way-wire';

/**
 * REMOTE's slowest way, THROUGH THE SITE: the browser's side (SPEC-screens.md, "Away from home with no setup").
 * The same job as `ScreenConnection` (connection.ts), for networks where nothing direct gets through:
 *
 *   this browser  <-- one websocket, at the address the site's pass names -->  the gateway on SERVER
 *   (scripts/host/screens-site-gateway.cjs)  <-- the engine's site line -->  the gaming PC's engine (engine/src/site.rs)
 *
 * The engine's H.264 pictures and Opus sound arrive as websocket messages and are decoded HERE, by the browser's own
 * decoders (WebCodecs), then handed to the viewer as an ordinary video track and sound track, so everything after
 * (the drawing, SMOOTH and SHARP, the sound's element and volume, CONTROL) is the same as on the direct way.
 *
 * NEVER QUEUEING, the browser's part: a picture that cannot be decoded at once (the decoder still has frames waiting,
 * or one before it was skipped) is dropped, and nothing more is decoded until a full picture comes; the engine is
 * asked for one. Sound more than a little ahead of what is playing is dropped. Several times a second this browser
 * tells the gateway which frame it has reached, also when nothing is coming, so the gateway knows it is still there.
 *
 * HIDDEN (Luke, 2026-11-28: "Wait until sound works too"): only a local drive's server can choose this way
 * (`driveWantsSiteWay` in host-client.ts) until picture, control and sound all work.
 *
 * The messages (the gateway's header says the same): from the gateway, binary: 1 byte what it is, 4 bytes its number,
 * 8 bytes when it left the gateway (ms), then the engine's contents (pictures and sound: 8 bytes of place in time, then
 * the H.264 or Opus); text: {"ok", "viewer", "month"}, {"month"}, {"ended"}. To the gateway: text {"pass"} first, then
 * {"got", "sent", "at", "now"}; binary: 16 + "keys" bytes, 17 + "pointer" bytes, 18 "send a full picture".
 */

/** How often this browser says where it has got to (the gateway lets a browser silent for 10 s go). */
export const SITE_ACK_EVERY_MS = 200;
/** "Send a full picture" is asked at most this often. */
const FULL_PICTURE_ASK_GAP_MS = 500;
const PICTURE_RATE = 90_000;
const SOUND_RATE = 48_000;

export type SiteMonth = { name: string; usedBytes: number; limitBytes: number };

/** Whether this browser can decode the picture and the sound itself. */
export function siteWaySupported(): boolean {
  return typeof window !== 'undefined' && 'VideoDecoder' in window && 'AudioDecoder' in window && 'WebSocket' in window;
}

/** A pass for the websocket from the site (owner only), good for 60 seconds, once. Rejects with the site's words. */
export async function askSitePass(): Promise<{ pass: string; socket: string; month: SiteMonth | null }> {
  const headers = await sessionHeaders();
  if (headers === null) throw new Error('not signed in');
  const response = await fetch('/api/screens/site-way', { method: 'POST', headers, cache: 'no-store' });
  let body: { pass?: unknown; socket?: unknown; month?: unknown; error?: unknown } = {};
  try {
    body = await response.json();
  } catch {
    /* said in words below */
  }
  if (!response.ok || typeof body.pass !== 'string' || typeof body.socket !== 'string') {
    throw new Error(typeof body.error === 'string' && body.error ? body.error : `the site said ${response.status}`);
  }
  return { pass: body.pass, socket: body.socket, month: monthOf(body.month) };
}

function monthOf(value: unknown): SiteMonth | null {
  if (typeof value !== 'object' || value === null) return null;
  const m = value as Record<string, unknown>;
  return typeof m.name === 'string' && typeof m.usedBytes === 'number' && typeof m.limitBytes === 'number' ? { name: m.name, usedBytes: m.usedBytes, limitBytes: m.limitBytes } : null;
}

const clock = () => performance.timeOrigin + performance.now();

type GeneratorTrack = MediaStreamTrack & { writable: WritableStream<VideoFrame> };
type GeneratorMaker = new (init: { kind: 'video' }) => GeneratorTrack;

/** Where decoded pictures go: a video track the viewer takes like any other. */
type PictureOut = { track: MediaStreamTrack; stream: MediaStream; write: (frame: VideoFrame) => void; close: () => void };

function pictureOut(): PictureOut {
  // Chrome and Edge make a track straight from frames, with no copy and no drawing in between.
  const Maker = (window as unknown as { MediaStreamTrackGenerator?: GeneratorMaker }).MediaStreamTrackGenerator;
  if (typeof Maker === 'function') {
    const track = new Maker({ kind: 'video' });
    const writer = track.writable.getWriter();
    return {
      track,
      stream: new MediaStream([track]),
      write: (frame) => {
        // A track that is not taking frames as fast as they come is not given more to hold.
        if (writer.desiredSize !== null && writer.desiredSize <= 0) return frame.close();
        writer.write(frame).catch(() => frame.close());
      },
      close: () => {
        writer.close().catch(() => undefined);
        track.stop();
      },
    };
  }
  // Elsewhere: each frame drawn on a canvas the browser films, one picture per frame.
  const canvas = document.createElement('canvas');
  const drawing = canvas.getContext('2d');
  const stream = canvas.captureStream(0);
  const track = stream.getVideoTracks()[0] as MediaStreamTrack & { requestFrame?: () => void };
  return {
    track,
    stream,
    write: (frame) => {
      if (canvas.width !== frame.displayWidth || canvas.height !== frame.displayHeight) {
        canvas.width = frame.displayWidth;
        canvas.height = frame.displayHeight;
      }
      drawing?.drawImage(frame, 0, 0);
      frame.close();
      track.requestFrame?.();
    },
    close: () => track.stop(),
  };
}

export class SiteWayConnection {
  /** The number the PC gave this viewer. */
  viewer: string | null = null;
  connected = false;
  /** The month's allowance, as the gateway last said it. */
  month: SiteMonth | null = null;

  private socket: WebSocket | null = null;
  private stopped = false;
  private ended = '';
  private ackTimer: number | null = null;

  private picture: PictureOut | null = null;
  private decoder: VideoDecoder | null = null;
  private codec = '';
  private waitingForFull = true;
  private lastNumber = 0;
  private askedFullAt = 0;

  private soundOut: { context: AudioContext; destination: MediaStreamAudioDestinationNode; decoder: AudioDecoder; next: number } | null = null;

  // Where it has got to, for the gateway.
  private got = 0;
  private gotSent = 0;
  private gotAt = 0;

  // The readout's numbers.
  private decoded = 0;
  private dropped = 0;
  private fullAsked = 0;
  private soundHeard = 0;
  private soundDropped = 0;
  private decodeMsTotal = 0;
  private width: number | null = null;
  private height: number | null = null;
  private decodingSince = new Map<number, number>();
  private recentDecoded: { at: number; decoded: number; decodeMs: number }[] = [];

  constructor(private readonly hooks: ConnectionHooks) {}

  /** Connects. Rejects with the reason in plain words when it could not begin. */
  async start(): Promise<void> {
    if (!siteWaySupported()) throw new Error('this browser cannot decode the picture itself (it has no WebCodecs)');
    const { pass, socket: address, month } = await askSitePass();
    if (this.stopped) return;
    this.month = month;

    const picture = pictureOut();
    this.picture = picture;
    this.hooks.onTrack(picture.track, picture.stream);
    this.startSound();

    const socket = new WebSocket(siteSocketUrl(address, window.location.href));
    socket.binaryType = 'arraybuffer';
    this.socket = socket;
    socket.onopen = () => socket.send(JSON.stringify({ pass }));
    socket.onmessage = (event: MessageEvent) => {
      if (this.stopped) return;
      if (typeof event.data === 'string') this.heardWords(event.data);
      else if (event.data instanceof ArrayBuffer) this.heard(event.data);
    };
    socket.onclose = () => {
      if (this.stopped) return;
      this.connected = false;
      this.hooks.onKeysClosed();
      this.hooks.onProblem(this.ended ? this.ended.toLowerCase() : 'the way through the site closed');
    };
    this.ackTimer = window.setInterval(() => this.ack(), SITE_ACK_EVERY_MS);
  }

  /** Closes everything. `lastWordsMs` gives a message just sent ("I am letting go") that long to leave. */
  stop(lastWordsMs = 0): void {
    if (this.stopped) return;
    this.stopped = true;
    this.connected = false;
    if (this.ackTimer !== null) window.clearInterval(this.ackTimer);
    this.ackTimer = null;
    if (lastWordsMs > 0) window.setTimeout(() => this.close(), lastWordsMs);
    else this.close();
  }

  private close(): void {
    const socket = this.socket;
    this.socket = null;
    if (socket !== null) {
      socket.onmessage = null;
      socket.onclose = null;
      try {
        socket.close();
      } catch {
        /* already closed */
      }
    }
    for (const decoder of [this.decoder, this.soundOut?.decoder]) {
      try {
        if (decoder && decoder.state !== 'closed') decoder.close();
      } catch {
        /* already closed */
      }
    }
    this.decoder = null;
    this.picture?.close();
    this.picture = null;
    void this.soundOut?.context.close().catch(() => undefined);
    this.soundOut = null;
  }

  private send(bytes: Uint8Array<ArrayBuffer>): boolean {
    const socket = this.socket;
    if (socket === null || socket.readyState !== WebSocket.OPEN) return false;
    try {
      socket.send(bytes);
      return true;
    } catch {
      return false;
    }
  }

  /** "keys": in order and never lost (a websocket loses nothing). False when it is not open. */
  sendKeys(bytes: Uint8Array<ArrayBuffer>): boolean {
    return this.viewer !== null && this.send(siteControlMessage(SITE_KIND.keys, bytes));
  }

  /** "pointer": the newest only. A line already backed up is not given more. */
  sendPointer(bytes: Uint8Array<ArrayBuffer>): boolean {
    if (this.viewer === null || (this.socket?.bufferedAmount ?? 0) > 64 * 1024) return false;
    return this.send(siteControlMessage(SITE_KIND.pointer, bytes));
  }

  /* --- what the gateway says ------------------------------------------------------------------- */

  private heardWords(text: string): void {
    let said: Record<string, unknown>;
    try {
      said = JSON.parse(text);
    } catch {
      return;
    }
    const month = monthOf(said.month);
    if (month !== null) this.month = month;
    if (said.ok === true && this.viewer === null) {
      this.viewer = typeof said.viewer === 'number' || typeof said.viewer === 'string' ? String(said.viewer) : '';
      this.hooks.onKeysOpen();
    }
    if (typeof said.ended === 'string') this.ended = said.ended;
  }

  private heard(data: ArrayBuffer): void {
    const message = readSiteMessage(data);
    if (message === null) return;
    if (message.kind === SITE_KIND.frame || message.kind === SITE_KIND.fullPicture) this.pictureArrived(message);
    else if (message.kind === SITE_KIND.sound) this.soundArrived(message.contents);
    else if (message.kind === SITE_KIND.says) this.hooks.onPcSays(message.contents);
  }

  private askForFull(): void {
    const now = performance.now();
    if (now - this.askedFullAt < FULL_PICTURE_ASK_GAP_MS) return;
    this.askedFullAt = now;
    this.fullAsked += 1;
    this.send(siteControlMessage(SITE_KIND.fullPicturePlease));
  }

  private pictureArrived({ kind, number, leftAt, contents }: SiteMessage): void {
    this.got = number;
    this.gotSent = leftAt;
    this.gotAt = clock();
    const full = kind === SITE_KIND.fullPicture;
    const stamp = placeInTime(contents);
    if (stamp === null) return;
    const h264 = contents.subarray(8);
    if (full) this.readyDecoder(h264);
    const decoder = this.decoder;
    const rule = decoder === null || decoder.state !== 'configured' ? 'drop' : pictureRule(full, number, this.lastNumber, this.waitingForFull, decoder.decodeQueueSize);
    this.lastNumber = number;
    if (rule === 'drop' || decoder === null) {
      this.dropped += 1;
      this.waitingForFull = true;
      this.askForFull();
      return;
    }
    this.waitingForFull = false;
    const timestamp = Math.round((stamp * 1_000_000) / PICTURE_RATE);
    this.decodingSince.set(timestamp, performance.now());
    if (this.decodingSince.size > 64) this.decodingSince.clear();
    try {
      decoder.decode(new EncodedVideoChunk({ type: full ? 'key' : 'delta', timestamp, data: h264 }));
    } catch {
      this.waitingForFull = true;
      this.askForFull();
    }
  }

  /** A full picture carries the stream's settings: the decoder is (re)made for them when they are new. */
  private readyDecoder(h264: Uint8Array): void {
    const codec = avcCodecOf(h264);
    if (codec === null) return;
    if (this.decoder !== null && this.decoder.state === 'configured' && codec === this.codec) return;
    try {
      if (this.decoder !== null && this.decoder.state !== 'closed') this.decoder.close();
    } catch {
      /* already closed */
    }
    this.codec = codec;
    const decoder = new VideoDecoder({
      output: (frame) => this.pictureDecoded(frame),
      error: () => {
        // A broken decoder is made again at the next full picture.
        if (this.stopped) return;
        this.decoder = null;
        this.waitingForFull = true;
        this.askForFull();
      },
    });
    // No `description`: the pictures arrive in Annex B form, with their settings in every full picture.
    decoder.configure({ codec, optimizeForLatency: true });
    this.decoder = decoder;
  }

  private pictureDecoded(frame: VideoFrame): void {
    if (this.stopped || this.picture === null) return frame.close();
    const began = this.decodingSince.get(frame.timestamp);
    if (began !== undefined) {
      this.decodeMsTotal += performance.now() - began;
      this.decodingSince.delete(frame.timestamp);
    }
    this.decoded += 1;
    this.width = frame.displayWidth;
    this.height = frame.displayHeight;
    this.picture.write(frame);
    if (!this.connected) {
      this.connected = true;
      this.hooks.onProblem('');
      this.hooks.onConnected();
    }
  }

  /* --- sound ----------------------------------------------------------------------------------- */

  private startSound(): void {
    try {
      const context = new AudioContext({ sampleRate: SOUND_RATE, latencyHint: 'interactive' });
      const destination = context.createMediaStreamDestination();
      const decoder = new AudioDecoder({
        output: (data) => this.soundDecoded(data),
        error: () => {
          this.soundOut = null;
        },
      });
      decoder.configure({ codec: 'opus', sampleRate: SOUND_RATE, numberOfChannels: 2 });
      this.soundOut = { context, destination, decoder, next: 0 };
      const track = destination.stream.getAudioTracks()[0];
      if (track) this.hooks.onSound(track, destination.stream);
    } catch {
      this.soundOut = null; // no sound this way on this browser; the picture carries on
    }
  }

  private soundArrived(contents: Uint8Array): void {
    const out = this.soundOut;
    const stamp = placeInTime(contents);
    if (out === null || stamp === null || out.decoder.state !== 'configured') return;
    this.soundHeard += 1;
    // A queue of sound waiting to be decoded is sound arriving faster than it can play: drop it.
    if (out.decoder.decodeQueueSize > 4) {
      this.soundDropped += 1;
      return;
    }
    try {
      out.decoder.decode(new EncodedAudioChunk({ type: 'key', timestamp: Math.round((stamp * 1_000_000) / SOUND_RATE), data: contents.subarray(8) }));
    } catch {
      this.soundDropped += 1;
    }
  }

  private soundDecoded(data: AudioData): void {
    const out = this.soundOut;
    if (this.stopped || out === null) return data.close();
    const { context, destination } = out;
    if (context.state === 'suspended') void context.resume().catch(() => undefined);
    const at = soundStart(out.next, context.currentTime);
    if (at === null) {
      this.soundDropped += 1;
      return data.close();
    }
    const buffer = context.createBuffer(data.numberOfChannels, data.numberOfFrames, data.sampleRate);
    for (let channel = 0; channel < data.numberOfChannels; channel += 1) {
      const samples = new Float32Array(data.numberOfFrames);
      data.copyTo(samples, { planeIndex: channel, format: 'f32-planar' });
      buffer.copyToChannel(samples, channel);
    }
    data.close();
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(destination);
    source.start(at);
    out.next = at + buffer.duration;
  }

  /* --- where it has got to, and the readout ------------------------------------------------------ */

  private ack(): void {
    const socket = this.socket;
    if (socket === null || socket.readyState !== WebSocket.OPEN) return;
    try {
      socket.send(JSON.stringify({ got: this.got, sent: this.gotSent, at: this.gotAt, now: clock() }));
    } catch {
      /* the close says why */
    }
  }

  async stats(): Promise<StreamStats> {
    const now = performance.now();
    this.recentDecoded.push({ at: now, decoded: this.decoded, decodeMs: this.decodeMsTotal });
    while (this.recentDecoded.length > 2 && now - this.recentDecoded[0].at > 3000) this.recentDecoded.shift();
    const first = this.recentDecoded[0];
    const seconds = (now - first.at) / 1000;
    const frames = this.decoded - first.decoded;
    const state = this.socket === null ? 'none' : ['connecting', 'open', 'closing', 'closed'][this.socket.readyState] ?? 'none';
    return {
      connectionState: this.connected ? 'connected' : state,
      framesDecoded: this.decoded,
      framesDropped: this.dropped,
      packetsLost: 0,
      nackCount: 0,
      pliCount: this.fullAsked,
      framesPerSecond: seconds > 0.5 ? frames / seconds : null,
      frameWidth: this.width,
      frameHeight: this.height,
      jitterBufferDelayMsPerFrame: null,
      arrivingMsPerFrame: null,
      heldMsPerFrame: null,
      processingDelayMsPerFrame: null,
      decodeMsPerFrame: frames > 0 ? (this.decodeMsTotal - first.decodeMs) / frames : null,
      roundTripMs: null,
      decoderImplementation: 'WebCodecs',
      mimeType: this.codec ? `video/H264 (${this.codec})` : null,
      sound: { packetsReceived: this.soundHeard, packetsLost: this.soundDropped, jitterBufferDelayMsPerSample: this.soundOut ? SOUND_LEAD_S * 1000 : null, mimeType: this.soundOut ? 'audio/opus' : null },
      reachedOnThisMachine: false,
      route: 'site',
      farPort: null,
    };
  }
}
