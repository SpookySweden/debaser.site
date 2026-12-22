// The real world's clock, given to the simulation from outside it (docs/MASTER_PLAN.md rule 2: simulation code never
// reads the clock itself). main.ts points it at the browser's clock for live play; the engine (src/dev/Engine.ts) at a
// fixed time, so a run is the same whenever and wherever it's run.
export const realClock = {
  now: (): number => 0, // the real date and time, in ms since 1970 (as the browser's clock gives it)
  zoneOffsetMs: (): number => 0, // the real local time zone's offset from UTC right now, in ms (getTimezoneOffset)
};
