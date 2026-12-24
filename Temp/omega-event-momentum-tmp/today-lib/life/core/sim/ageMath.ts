// How fast children grow up (population.json age.childSpeed), with no game imports: npm test checks it in Node
// (tools/check-minds.ts). Population.ts uses it.
//
// The speed curve is a list of [from years, speed] points: from that age (in years of growing up) a character ages
// that many times as fast as the calendar, until the next point (RimWorld's children: 4x until 11). The last point's
// speed lasts for good (1: grown-ups age one day a day).

// Its age in ms of growing up after `realMs` more of the calendar, from `bioMs` now.
export function grownBy(bioMs: number, realMs: number, curve: [number, number][], yearMs: number): number {
  let bio = bioMs;
  let left = Math.max(0, realMs);
  while (left > 0) {
    const i = segment(curve, bio / yearMs);
    const speed = Math.max(0, curve[i]?.[1] ?? 1);
    const next = curve[i + 1];
    if (!next || speed === 0) return speed === 0 ? bio : bio + left * speed;
    const toNext = (next[0] * yearMs - bio) / speed; // calendar ms until the next point
    if (toNext >= left) return bio + left * speed;
    bio = next[0] * yearMs;
    left -= toNext;
  }
  return bio;
}

// The calendar ms it takes to grow from 0 to `years` (years of growing up).
export function calendarFor(years: number, curve: [number, number][], yearMs: number): number {
  let t = 0;
  for (let i = 0; i < curve.length; i++) {
    const from = curve[i][0];
    const to = i + 1 < curve.length ? Math.min(curve[i + 1][0], years) : years;
    if (to <= from) break;
    t += ((to - from) * yearMs) / Math.max(1e-9, curve[i][1]);
  }
  return t;
}

// Which point of the curve applies at `years`.
function segment(curve: [number, number][], years: number): number {
  let i = 0;
  for (let j = 0; j < curve.length; j++) if (years >= curve[j][0] - 1e-9) i = j;
  return i;
}
