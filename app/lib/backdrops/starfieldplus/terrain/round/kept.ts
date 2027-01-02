/**
 * KEPT: a store of the land with a limit in BYTES (docs/lanes/fly-the-land/FEEDBACK.md, 25 December, the memory). A square is 0.1 to 1.3 MB, so a limit in number says nothing about how much is held: the land came to 2.2 GB in one tab.
 * What has not been asked for the longest goes first. What went is made again when somebody asks.
 */
import type { Square } from './squares';

/** What a square weighs: every row of numbers that hangs on it. */
export function weigh(S: Square): number {
  const L = S.layers; let n = 0;
  for (const row of [S.h, S.kind, S.wet, S.cover, S.lines, S.paper, S.courses, S.calm, S.cuts, S.small, S.cut, S.up, S.side?.both, S.side?.lay0, S.side?.lay1, S.ready?.kind, S.ready?.lays?.[0], S.ready?.lays?.[1], L?.top, L?.soil, L?.sand, L?.gravel, L?.sun, L?.wet, L?.worn, L?.knots]) n += row?.byteLength ?? 0;
  return n;
}

export class Kept {
  private readonly all = new Map<string, { S: Square; bytes: number }>();
  /** How much it holds now. */
  bytes = 0;
  /**
   * `most`: bytes. `gone`: told of each that is let go for want of room. `needed`: what the work in hand can't do without; it stays, limit or not. (With a limit alone, squares pushed one another out before they were used, and no land came at all.)
   */
  constructor(readonly most: number, private readonly gone: ((name: string) => void) | null = null, private readonly needed: ((name: string) => boolean) | null = null) {}
  get size(): number { return this.all.size; }
  has(name: string): boolean { return this.all.has(name); }
  /** How many bytes one of them holds (0: it isn't here). */
  weight(name: string): number { return this.all.get(name)?.bytes ?? 0; }
  /** Asked for: it is the last to go now. */
  get(name: string): Square | null { const k = this.all.get(name); if (k === undefined) return null; this.all.delete(name); this.all.set(name, k); return k.S; }
  delete(name: string): boolean { const k = this.all.get(name); if (k === undefined) return false; this.bytes -= k.bytes; return this.all.delete(name); }
  /** (The one just put in stays, however large.) */
  set(name: string, S: Square): Square {
    this.delete(name); const bytes = weigh(S); this.all.set(name, { S, bytes }); this.bytes += bytes;
    for (const old of this.all.keys()) { if (this.bytes <= this.most || old === name) break; if (this.needed?.(old) === true) continue; this.delete(old); this.gone?.(old); }
    return S;
  }
  clear(): void { this.all.clear(); this.bytes = 0; }
}
