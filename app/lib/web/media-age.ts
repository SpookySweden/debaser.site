/**
 * How old a result is, in two short words for a card's one line (Luke, 2026-12-17: "2 yr"): the full date stays on hover and in
 * DETAILS. Rounded down, never in the future; an unreadable date says nothing.
 */
export function ageWords(publishedAt: string, now: number = Date.now()): string | null {
  const then = Date.parse(publishedAt);
  if (Number.isNaN(then)) return null;
  // A date still to come (a scheduled stream, a premiere) has no age; a minute or so ahead is only a clock a little fast, and reads as now.
  if (then - now > 60_000) return null;
  const minutes = Math.max(0, Math.floor((now - then) / 60000));
  if (minutes < 60) return `${Math.max(1, minutes)} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} d`;
  const months = Math.floor(days / 30.4375);
  if (months < 12) return `${Math.max(1, months)} mo`;
  return `${Math.floor(days / 365.25)} yr`;
}

/**
 * YouTube's "3 years ago" given back in its own units (a year of 365 days, a month of 30), which is how its dates are made
 * (youtube-innertube.ts `relativeDate`): read in the calendar's units, "12 months ago" said 11 mo and "2 years ago" 1 yr.
 */
export function youtubeAge(publishedAt: string, now: number = Date.now()): string | null {
  const days = Math.floor((now - Date.parse(publishedAt)) / 86_400_000);
  if (days >= 365) return `${Math.floor(days / 365)} yr`;
  if (days >= 30) return `${Math.floor(days / 30)} mo`;
  return ageWords(publishedAt, now);
}

/** The age a result says, by where it is from: one rule for MEDIA's cards, the dock's and SEARCH's rows. */
export function ageFor(platform: string, publishedAt: string, now: number = Date.now()): string | null {
  return platform === 'youtube' ? youtubeAge(publishedAt, now) : ageWords(publishedAt, now);
}
