// The brain's sums (Brain.ts), on their own so npm test can check them (tools/check-minds.ts): no game imports.

// A curve of [x, y] points, straight lines in between, flat beyond the ends (brain.json needs).
export function curve(points: [number, number][], x: number): number {
  if (!points.length) return 0;
  if (x <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i];
    if (x <= x1) {
      const [x0, y0] = points[i - 1];
      return x1 === x0 ? y1 : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
  }
  return points[points.length - 1][1];
}

// An action's score: its weight times each consideration (0-1), each softened by how many there are (Dave Mark's
// compensation factor: with n considerations, c' = c + (1 - c) x (1 - 1/n) x c), so that many middling ones don't
// drag a good choice to nothing (two 0.5s make 0.39, not 0.25). Any 0 still vetoes it.
export function score(weight: number, considerations: number[]): number {
  const n = considerations.length;
  if (!n) return weight;
  const mod = 1 - 1 / n;
  let s = weight;
  for (const raw of considerations) {
    const c = Math.min(1, Math.max(0, raw));
    s *= c + (1 - c) * mod * c;
  }
  return s;
}

// Picks one of `options` (already scored): at random among those within `window` (a share) of the best, at most
// `most` of them, with `roll` (0-1, from the minds' seeded random numbers). Ties keep the order given. null = none
// scores above 0.
export function pickBest<T extends { score: number }>(options: T[], window: number, most: number, roll: number): T | null {
  const ranked = options.filter((o) => o.score > 0).sort((a, b) => b.score - a.score);
  if (!ranked.length) return null;
  const top = ranked.filter((o) => o.score >= ranked[0].score * (1 - window)).slice(0, Math.max(1, most));
  return top[Math.min(top.length - 1, Math.floor(roll * top.length))];
}

// Moves `from` towards `to` by at most `up` (going up) or `down` (going down).
export function approach(from: number, to: number, up: number, down: number): number {
  return to > from ? Math.min(to, from + up) : Math.max(to, from - down);
}

// A hard-times choice's score (hardtimes.json, MINDS.md 4.5): what it's worth (score: weight x each consideration)
// minus guilt x (1 - desperation), never below 0. Guilt = how much the act goes against its own values; the more
// desperate it is (0-1), the less that holds it back: starving (0.8), a theft worth 0.72 with guilt 0.7 scores
// 0.72 - 0.14 and it steals; well fed (0.3), 0.27 - 0.49: it doesn't.
export function hardScore(weight: number, considerations: number[], guilt: number, desperation: number): number {
  const d = Math.min(1, Math.max(0, desperation));
  return Math.max(0, score(weight, considerations) - Math.max(0, guilt) * (1 - d));
}
