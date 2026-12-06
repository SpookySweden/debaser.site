/**
 * Where a match starts and ends in Power.log (SPEC-cardbot.md, push 2: just enough to say "in a match" and to count
 * finished ones; push 3 reads everything between). Only the `GameState.DebugPrintPower()` lines count: the game writes
 * the same events again as `PowerTaskList` lines, and counting both would see every match twice.
 * - start: `CREATE_GAME`
 * - end: `TAG_CHANGE Entity=GameEntity tag=STATE value=COMPLETE`
 * A new CREATE_GAME while a match is open means that match was never finished in this log (the game was closed): it
 * isn't counted as finished.
 */

const START = /GameState\.DebugPrintPower\(\) - CREATE_GAME\s*$/;
const END = /GameState\.DebugPrintPower\(\) -\s+TAG_CHANGE Entity=GameEntity tag=STATE value=COMPLETE\b/;

export type MatchEdge = 'start' | 'end';

export function matchEdge(line: string): MatchEdge | null {
  if (!line.includes('GameState.DebugPrintPower()')) return null;
  if (START.test(line)) return 'start';
  if (END.test(line)) return 'end';
  return null;
}

export class MatchEdges {
  inMatch = false;
  started = 0;
  finished = 0;

  seen(line: string): MatchEdge | null {
    const edge = matchEdge(line);
    if (edge === 'start') {
      this.inMatch = true;
      this.started += 1;
    } else if (edge === 'end' && this.inMatch) {
      this.inMatch = false;
      this.finished += 1;
    }
    return edge;
  }

  /** The log is being read again from its first byte: whatever was open belongs to a file that is gone. */
  restart(): void {
    this.inMatch = false;
    this.started = 0;
    this.finished = 0;
  }
}
