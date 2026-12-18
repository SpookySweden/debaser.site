// CYCLICAL GL2b wiring, step 1: great.ts's search runs in slices (a generator, one yield a step), `meetingsSoon` builds it under
// a time budget and caches it as findMeetings does, and `meetingWords` says a galaxy's meeting for the hover. Run once.
const fs = require('fs');
const f = 'app/lib/backdrops/cyclical/great.ts';
const raw = fs.readFileSync(f, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const r = (a, b) => {
  if (s.split(a).length !== 2) throw new Error('not once: ' + a.slice(0, 80));
  s = s.replace(a, b);
};

r(`  const kept = byReach.get(reach);
  if (kept) return kept;
  const found = search(cycle, reach);
  byReach.set(reach, found);
  return found;
}
`, `  const kept = byReach.get(reach);
  if (kept) return kept;
  const run = searching(cycle, reach);
  let step = run.next();
  while (!step.done) step = run.next();
  byReach.set(reach, step.value);
  BUILDING.delete(cycle.ripples);
  return step.value;
}

/** The searches under way, one a cycle at the reach it was asked for (a sliced one, \`meetingsSoon\`). */
const BUILDING = new WeakMap<Float64Array, { reach: number; run: Generator<void, Meetings, void> }>();

/**
 * The true meetings of a cycle if they are ready, else null, building them a slice at a time (GL2b's card: "made in slices
 * under budget"): each call goes on with the search for up to \`budgetMs\` (by \`now\`), at least one step, and the finished
 * list is cached as \`findMeetings\` caches it. The same list as \`meetingsOf\`, whatever the slices.
 */
export function meetingsSoon(cycle: Cycle & HolePlaces, budgetMs: number, now: () => number, reach: number = GREAT.reach): readonly Meeting[] | null {
  const done = CACHE.get(cycle.ripples)?.get(reach);
  if (done) return done.meetings;
  let building = BUILDING.get(cycle.ripples);
  if (!building || building.reach !== reach) {
    building = { reach, run: searching(cycle, reach) };
    BUILDING.set(cycle.ripples, building);
  }
  const until = now() + budgetMs;
  for (;;) {
    const step = building.run.next();
    if (step.done) {
      let byReach = CACHE.get(cycle.ripples);
      if (!byReach) {
        byReach = new Map();
        CACHE.set(cycle.ripples, byReach);
      }
      byReach.set(reach, step.value);
      BUILDING.delete(cycle.ripples);
      return step.value.meetings;
    }
    if (now() >= until) return null;
  }
}
`);
r(`function search(cycle: Cycle & HolePlaces, reach: number): Meetings {`, `function* searching(cycle: Cycle & HolePlaces, reach: number): Generator<void, Meetings, void> {`);
r(`    havePrev = true;
  }
`, `    havePrev = true;
    yield;
  }
`);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
