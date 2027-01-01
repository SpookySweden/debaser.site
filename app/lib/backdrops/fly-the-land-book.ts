/**
 * FLY THE LAND: a file of the land, open while somebody reads it. Unpacked the files are 109 MB, and some seconds after a fall nobody reads them any more: what was read lies in the store (`terrain/round/kept.ts`).
 * So a book closes when nobody has read in it for half a minute. Whoever asks a closed one gets nothing, as for land that is still on the way, and it opens again from its packed form (a quarter as large, in the browser's own keeping).
 */
const CLOSES = 30_000;

export class Book {
  private opening = false;
  private read: number;
  constructor(private bytes: ArrayBuffer | null, private readonly unpack: () => Promise<ArrayBuffer>, private readonly now: () => number = () => performance.now()) { this.read = this.now(); }
  get open(): boolean { return this.bytes !== null; }
  /** Its bytes, or null while it is closed: then it is opened. */
  page(): ArrayBuffer | null {
    this.read = this.now(); if (this.bytes !== null || this.opening) return this.bytes;
    this.opening = true; this.unpack().then((a) => { this.bytes = a; this.read = this.now(); }, () => undefined /* (asked for again, it is tried again) */).finally(() => { this.opening = false; });
    return null;
  }
  /** Closed, if nobody has read in it for so long. */
  tidy(after = CLOSES): void { if (this.bytes !== null && this.now() - this.read >= after) this.bytes = null; }
}
