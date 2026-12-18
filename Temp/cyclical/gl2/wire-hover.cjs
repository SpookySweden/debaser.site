// CYCLICAL GL2b wiring, step 2: sim.ts's galaxy hover says the galaxy's meeting and its taking (great.ts meetingWords), from the
// great list built in idle time (never in a frame). Run once.
const fs = require('fs');
const f = 'app/lib/backdrops/cyclical/sim.ts';
const raw = fs.readFileSync(f, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const r = (a, b) => {
  if (s.split(a).length !== 2) throw new Error('not once: ' + a.slice(0, 80));
  s = s.replace(a, b);
};

r(`import { AFTER, glowAt, SETTLE, waveRun, waveStrength } from './momentum';\n`,
  `import { AFTER, glowAt, SETTLE, waveRun, waveStrength } from './momentum';\nimport { keptOf, meetingsOf, meetingsSoon, meetingWords, type Meeting } from './great';\n`);

r(`/** X4's web marks: whose hole a galaxy falls to`, `/**
 * GL2b: the great list of a cycle (every true meeting, and the ones the hour shows: \`great.ts\`), or null while it is being made.
 * In a page it is made in idle time, a slice at a time, never inside a frame (one cycle is about a second of work); where there
 * is no idle time to wait for (a check in node) it is made at once. The hover asks again until it is there.
 */
const GREAT_LISTS = new WeakMap<Float64Array, { all: readonly Meeting[]; kept: ReadonlySet<Meeting> }>();
let greatBuilding: (Cycle & HolePlaces) | null = null;
function greatListOf(cycle: Cycle & HolePlaces): { all: readonly Meeting[]; kept: ReadonlySet<Meeting> } | null {
  const have = GREAT_LISTS.get(cycle.ripples);
  if (have) return have;
  const made = (all: readonly Meeting[]): { all: readonly Meeting[]; kept: ReadonlySet<Meeting> } => {
    const list = { all, kept: new Set(keptOf(all)) };
    GREAT_LISTS.set(cycle.ripples, list);
    return list;
  };
  if (typeof window === 'undefined') return made(meetingsOf(cycle));
  if (greatBuilding !== cycle) {
    greatBuilding = cycle;
    const later = (go: (left: number) => void): void => {
      if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback((d) => go(d.timeRemaining()));
      else window.setTimeout(() => go(8), 50);
    };
    const go = (left: number): void => {
      if (greatBuilding !== cycle) return;
      const all = meetingsSoon(cycle, Math.max(1, left - 1), () => performance.now());
      if (all === null) later(go);
      else {
        made(all);
        greatBuilding = null;
      }
    };
    later(go);
  }
  return null;
}

/** GL2b's hover line for a galaxy: its meeting and its taking (\`MEETS A SPIRAL AT MINUTE 41 · A GREAT COLLISION · TAKEN BY ...\`), or null. */
function greatLine(state: CyclicalState, patch: number): string | null {
  const cycle = state.cycle;
  const list = greatListOf(cycle);
  if (list === null) return null;
  const places = placesOf(cycle);
  const words = meetingWords(list.all, list.kept, patch, state.rails.f, state.minutes, (p) => KIND_IDS[places.kind[p]], patchRailsOf(cycle).swallow[patch], \`KNOT \${knotNumber(cycle, patch)}'S HOLE\`);
  return words === '' ? null : words;
}

/** X4's web marks: whose hole a galaxy falls to`);

r("  return `${home ? 'HOME · ' : ''}GALAXY · ${kind} · ${place}${stage} · ${heartLine(state, dot, home)}\\n${second}${near === null ? '' : `\\n${near}`}`;",
  "  // GL2b: its meeting and its taking (not HOME's: its meeting is by decree, GALAXY-LIFE 13.1, and HOME is never taken).\n" +
  "  const great = home ? null : greatLine(state, patch);\n" +
  "  return `${home ? 'HOME · ' : ''}GALAXY · ${kind} · ${place}${stage} · ${heartLine(state, dot, home)}\\n${second}${near === null ? '' : `\\n${near}`}${great === null ? '' : `\\n${great}`}`;");
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
