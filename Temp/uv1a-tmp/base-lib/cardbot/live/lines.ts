/**
 * Bytes of a growing log into whole lines (SPEC-cardbot.md, push 2). The log is read in pieces, wherever a piece happens
 * to end: in the middle of a line, or in the middle of one character's UTF-8 bytes. The streaming decoder keeps a split
 * character's first bytes until the rest come, and the half line after the last line break is carried to the next piece.
 * Nothing else is kept: each whole line goes straight to `onLine` and is forgotten here.
 *
 * NUL bytes are dropped (a log the game was writing when the computer went down can hold a run of them), and so is a
 * line left empty by that. A carried half line longer than `MAX_LINE` is thrown away rather than kept growing: no line
 * of Power.log is anywhere near that long, so it can only be a file that isn't one.
 */

/** Longer than any line Power.log writes (the longest seen are a few hundred characters). */
export const MAX_LINE = 64 * 1024;

export class LineSplitter {
  private decoder = new TextDecoder('utf-8');
  private carry = '';
  /** The longest string this splitter has held at once: a piece's text with the half line before it (the memory proof). */
  largestKept = 0;
  /** Half lines thrown away for being longer than MAX_LINE. */
  dropped = 0;

  constructor(private readonly onLine: (line: string) => void) {}

  /** One piece of the file, in order. */
  push(bytes: Uint8Array): void {
    this.take(this.decoder.decode(bytes, { stream: true }));
  }

  /** The file is done for now (never called while following: a half line may still be finished by the game). */
  end(): void {
    this.take(this.decoder.decode());
    if (this.carry.length > 0) this.emit(this.carry);
    this.carry = '';
  }

  /** The half line waiting for its end, as text (for the checks). */
  get waiting(): string {
    return this.carry;
  }

  private take(decoded: string): void {
    // Before anything is carried: a long run of NULs then a real line must not throw the real line away with them.
    const text = decoded.includes('\u0000') ? decoded.split('\u0000').join('') : decoded;
    if (text.length === 0) return;
    const all = this.carry + text;
    if (all.length > this.largestKept) this.largestKept = all.length;
    let start = 0;
    for (;;) {
      const at = all.indexOf('\n', start);
      if (at < 0) break;
      this.emit(all.slice(start, at));
      start = at + 1;
    }
    this.carry = all.slice(start);
    if (this.carry.length > MAX_LINE) {
      this.carry = '';
      this.dropped += 1;
    }
  }

  private emit(raw: string): void {
    const line = raw.endsWith('\r') ? raw.slice(0, -1) : raw;
    if (line.length > 0) this.onLine(line);
  }
}
