/**
 * What the scratch needs of a YouTube video (docs/disc.md, "The scratch"): its sound, fetched through the site's relay
 * (`app/lib/audio/youtube-relay.ts`) a slice at a time and joined, and where its player is between two of its words. No DOM.
 */

/** The smallest sound YouTube has is about 0.4 MB a minute; a file larger than this is not that. */
const LARGEST = 12_000_000;
const MOST_SLICES = 14;

/** The whole sound of a video, or null: refused, live, too large, or not in one piece. Asks no second time. */
export async function fetchVideoSong(address: string, stop: AbortSignal, ask: typeof fetch = fetch): Promise<ArrayBuffer | null> {
  const slices: Uint8Array[] = [];
  let at = 0;
  let total = Infinity;
  while (at < total) {
    if (slices.length >= MOST_SLICES) return null;
    const answer = await ask(address, { headers: { Range: `bytes=${at}-` }, signal: stop });
    if (answer.status !== 206) return null;
    const said = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(answer.headers.get('content-range') ?? '');
    // (Asked afresh in the middle, YouTube may name another file: its rest does not belong to this beginning.)
    if (said === null || Number(said[1]) !== at || Number(said[3]) > LARGEST || (slices.length > 0 && Number(said[3]) !== total)) return null;
    total = Number(said[3]);
    const slice = new Uint8Array(await answer.arrayBuffer());
    if (slice.length === 0 || at + slice.length > total) return null;
    slices.push(slice);
    at += slice.length;
  }
  const whole = new Uint8Array(at);
  let to = 0;
  for (const slice of slices) {
    whole.set(slice, to);
    to += slice.length;
  }
  return whole.buffer;
}

type Word = { seconds: number; at: number };
/** A word this far from what the clock expected is a jump, or a wait for more of the video. */
const JUMP = 0.2;

/**
 * Where a player in a frame is. It says so a few times a second, each word a little late on its way here, so the one that took the
 * least counts until a word does not fit any more. Seconds throughout.
 */
export class VideoClock {
  private best: Word | null = null;
  private last: Word | null = null;
  private steps = 0;

  hear(seconds: number, at: number) {
    const { best, last } = this;
    if (last !== null && last.seconds === seconds) return;
    const on = last !== null && Math.abs(seconds - last.seconds - (at - last.at)) < JUMP;
    this.steps = on ? this.steps + 1 : 0;
    this.last = { seconds, at };
    if (!on || best === null || seconds - at > best.seconds - best.at) this.best = this.last;
  }

  /** Sent elsewhere: what it said before says nothing now. */
  forget() {
    this.best = null;
    this.last = null;
    this.steps = 0;
  }

  /** It was heard to play on, not only to stand somewhere. */
  get runs(): boolean {
    return this.steps >= 1;
  }

  now(at: number): number | null {
    return this.best === null ? null : this.best.seconds + at - this.best.at;
  }
}
